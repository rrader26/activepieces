import { t } from 'i18next';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Separator } from '@/components/ui/separator';
import { SubscriptionPlan, CreateSubscriptionPlanRequest, SubscriptionPlanFeatures } from '../lib/subscription-plan-api';
import { subscriptionPlanHooks } from '../lib/subscription-plan-hooks';

// Helper to transform NaN/empty values to null for "unlimited"
// Accepts number, null, undefined, or NaN and converts NaN to null
const nullableNumber = z.preprocess(
    (val) => {
        // Convert NaN or empty string to null for "unlimited"
        if (val === '' || val === undefined || val === null || (typeof val === 'number' && isNaN(val))) {
            return null;
        }
        return val;
    },
    z.union([z.number(), z.null()]).optional()
);

const featuresSchema = z.object({
    tasksLimit: nullableNumber,
    activeFlowsLimit: nullableNumber,
    userSeatsLimit: nullableNumber,
    agentsLimit: nullableNumber,
    mcpLimit: nullableNumber,
    tablesLimit: nullableNumber,
    includedAiCredits: nullableNumber,
    aiCreditsOverageLimit: nullableNumber,
    environmentsEnabled: z.boolean().optional(),
    analyticsEnabled: z.boolean().optional(),
    showPoweredBy: z.boolean().optional(),
    auditLogEnabled: z.boolean().optional(),
    managePiecesEnabled: z.boolean().optional(),
    manageTemplatesEnabled: z.boolean().optional(),
    customAppearanceEnabled: z.boolean().optional(),
    manageProjectsEnabled: z.boolean().optional(),
    projectRolesEnabled: z.boolean().optional(),
    customDomainsEnabled: z.boolean().optional(),
    globalConnectionsEnabled: z.boolean().optional(),
    customRolesEnabled: z.boolean().optional(),
    apiKeysEnabled: z.boolean().optional(),
    ssoEnabled: z.boolean().optional(),
    tablesEnabled: z.boolean().optional(),
    todosEnabled: z.boolean().optional(),
    agentsEnabled: z.boolean().optional(),
    mcpsEnabled: z.boolean().optional(),
    pagesEnabled: z.boolean().optional(),
    collectionsEnabled: z.boolean().optional(),
});

const subscriptionPlanSchema = z.object({
    name: z.string().min(1, t('Name is required')),
    description: z.string().optional(),
    isActive: z.boolean().default(true),
    isDefault: z.boolean().default(false),
    monthlyPrice: z.number().min(0, t('Price must be non-negative')),
    annualPrice: z.number().min(0, t('Price must be non-negative')),
    stripeProductId: z.string().optional(),
    stripeMonthlyPriceId: z.string().optional(),
    stripeAnnualPriceId: z.string().optional(),
    features: featuresSchema,
    displayOrder: z.number().optional(),
    trialDays: z.number().min(0).optional(),
});

type SubscriptionPlanFormData = z.infer<typeof subscriptionPlanSchema>;

interface UpsertSubscriptionPlanDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialData?: SubscriptionPlan;
    onSuccess?: () => void;
}

export const UpsertSubscriptionPlanDialog = ({
    open,
    onOpenChange,
    initialData,
    onSuccess,
}: UpsertSubscriptionPlanDialogProps) => {
    const createMutation = subscriptionPlanHooks.useCreate();
    const updateMutation = subscriptionPlanHooks.useUpdate();
    const isEditMode = !!initialData;

    const form = useForm<SubscriptionPlanFormData>({
        resolver: zodResolver(subscriptionPlanSchema),
        defaultValues: {
            name: initialData?.name || '',
            description: initialData?.description || '',
            isActive: initialData?.isActive ?? true,
            isDefault: initialData?.isDefault ?? false,
            monthlyPrice: initialData?.monthlyPrice ? initialData.monthlyPrice / 100 : 0, // Convert cents to dollars
            annualPrice: initialData?.annualPrice ? initialData.annualPrice / 100 : 0, // Convert cents to dollars
            stripeProductId: initialData?.stripeProductId || '',
            stripeMonthlyPriceId: initialData?.stripeMonthlyPriceId || '',
            stripeAnnualPriceId: initialData?.stripeAnnualPriceId || '',
            features: initialData?.features || {},
            displayOrder: initialData?.displayOrder,
            trialDays: initialData?.trialDays,
        },
    });

    useEffect(() => {
        if (open && initialData) {
            form.reset({
                name: initialData.name,
                description: initialData.description || '',
                isActive: initialData.isActive,
                isDefault: initialData.isDefault,
                monthlyPrice: initialData.monthlyPrice / 100,
                annualPrice: initialData.annualPrice / 100,
                stripeProductId: initialData.stripeProductId || '',
                stripeMonthlyPriceId: initialData.stripeMonthlyPriceId || '',
                stripeAnnualPriceId: initialData.stripeAnnualPriceId || '',
                features: initialData.features || {},
                displayOrder: initialData.displayOrder,
                trialDays: initialData.trialDays,
            });
        } else if (open && !initialData) {
            form.reset({
                name: '',
                description: '',
                isActive: true,
                isDefault: false,
                monthlyPrice: 0,
                annualPrice: 0,
                stripeProductId: '',
                stripeMonthlyPriceId: '',
                stripeAnnualPriceId: '',
                features: {},
                displayOrder: undefined,
                trialDays: undefined,
            });
        }
    }, [open, initialData, form]);

    // Helper to clean up NaN/empty values to null for "unlimited"
    const cleanLimitValue = (value: number | null | undefined): number | null | undefined => {
        if (value === undefined || value === null || isNaN(value)) {
            return null;
        }
        return value;
    };

    const onSubmit = async (data: SubscriptionPlanFormData) => {
        try {
            // Clean up limit values - convert NaN to null for "unlimited"
            const cleanedFeatures: SubscriptionPlanFeatures = {
                tasksLimit: cleanLimitValue(data.features.tasksLimit),
                activeFlowsLimit: cleanLimitValue(data.features.activeFlowsLimit),
                userSeatsLimit: cleanLimitValue(data.features.userSeatsLimit),
                agentsLimit: cleanLimitValue(data.features.agentsLimit),
                mcpLimit: cleanLimitValue(data.features.mcpLimit),
                tablesLimit: cleanLimitValue(data.features.tablesLimit),
                includedAiCredits: cleanLimitValue(data.features.includedAiCredits),
                aiCreditsOverageLimit: cleanLimitValue(data.features.aiCreditsOverageLimit),
                environmentsEnabled: data.features.environmentsEnabled,
                analyticsEnabled: data.features.analyticsEnabled,
                showPoweredBy: data.features.showPoweredBy,
                auditLogEnabled: data.features.auditLogEnabled,
                managePiecesEnabled: data.features.managePiecesEnabled,
                manageTemplatesEnabled: data.features.manageTemplatesEnabled,
                customAppearanceEnabled: data.features.customAppearanceEnabled,
                manageProjectsEnabled: data.features.manageProjectsEnabled,
                projectRolesEnabled: data.features.projectRolesEnabled,
                customDomainsEnabled: data.features.customDomainsEnabled,
                globalConnectionsEnabled: data.features.globalConnectionsEnabled,
                customRolesEnabled: data.features.customRolesEnabled,
                apiKeysEnabled: data.features.apiKeysEnabled,
                ssoEnabled: data.features.ssoEnabled,
                tablesEnabled: data.features.tablesEnabled,
                todosEnabled: data.features.todosEnabled,
                agentsEnabled: data.features.agentsEnabled,
                mcpsEnabled: data.features.mcpsEnabled,
                pagesEnabled: data.features.pagesEnabled,
                collectionsEnabled: data.features.collectionsEnabled,
            };

            const request: CreateSubscriptionPlanRequest & { 
                stripeProductId?: string
                stripeMonthlyPriceId?: string
                stripeAnnualPriceId?: string
            } = {
                name: data.name,
                description: data.description || undefined,
                isActive: data.isActive,
                isDefault: data.isDefault,
                monthlyPrice: Math.round(data.monthlyPrice * 100), // Convert dollars to cents
                annualPrice: Math.round(data.annualPrice * 100), // Convert dollars to cents
                stripeProductId: data.stripeProductId || undefined,
                stripeMonthlyPriceId: data.stripeMonthlyPriceId || undefined,
                stripeAnnualPriceId: data.stripeAnnualPriceId || undefined,
                features: cleanedFeatures,
                displayOrder: data.displayOrder,
                trialDays: data.trialDays,
            };

            if (isEditMode) {
                await updateMutation.mutateAsync({ ...request, id: initialData!.id });
            } else {
                await createMutation.mutateAsync(request);
            }

            onSuccess?.();
            onOpenChange(false);
        } catch (error) {
            console.error('Failed to save subscription plan:', error);
        }
    };

    const isLoading = createMutation.isPending || updateMutation.isPending;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {isEditMode ? t('Edit Subscription Plan') : t('Create Subscription Plan')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('Define subscription plan details, pricing, and features. Stripe products and prices will be created automatically.')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">{t('Plan Name')} *</Label>
                            <Input
                                id="name"
                                {...form.register('name')}
                                placeholder={t('e.g., Professional, Enterprise')}
                            />
                            {form.formState.errors.name && (
                                <p className="text-sm text-destructive">
                                    {form.formState.errors.name.message}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="displayOrder">{t('Display Order')}</Label>
                            <Input
                                id="displayOrder"
                                type="number"
                                {...form.register('displayOrder', { valueAsNumber: true })}
                                placeholder={t('Order in list')}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">{t('Description')}</Label>
                        <Textarea
                            id="description"
                            {...form.register('description')}
                            placeholder={t('Plan description')}
                            rows={3}
                        />
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <h3 className="text-lg font-medium">{t('Pricing')}</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="monthlyPrice">{t('Monthly Price (USD)')} *</Label>
                                <Input
                                    id="monthlyPrice"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    {...form.register('monthlyPrice', { valueAsNumber: true })}
                                    placeholder="0.00"
                                />
                                {form.formState.errors.monthlyPrice && (
                                    <p className="text-sm text-destructive">
                                        {form.formState.errors.monthlyPrice.message}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="annualPrice">{t('Annual Price (USD)')} *</Label>
                                <Input
                                    id="annualPrice"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    {...form.register('annualPrice', { valueAsNumber: true })}
                                    placeholder="0.00"
                                />
                                {form.formState.errors.annualPrice && (
                                    <p className="text-sm text-destructive">
                                        {form.formState.errors.annualPrice.message}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="trialDays">{t('Trial Days')}</Label>
                            <Input
                                id="trialDays"
                                type="number"
                                min="0"
                                {...form.register('trialDays', { valueAsNumber: true })}
                                placeholder={t('Number of trial days')}
                            />
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <h3 className="text-lg font-medium">{t('Stripe Configuration')}</h3>
                        <p className="text-sm text-muted-foreground">
                            {t('Stripe product and price IDs. These are created automatically, but can be manually set if needed.')}
                        </p>
                        <div className="grid grid-cols-1 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="stripeProductId">{t('Stripe Product ID')}</Label>
                                <Input
                                    id="stripeProductId"
                                    {...form.register('stripeProductId')}
                                    placeholder={t('prod_...')}
                                    className="font-mono"
                                />
                                <p className="text-xs text-muted-foreground">
                                    {t('Stripe product ID (created automatically when plan is saved)')}
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="stripeMonthlyPriceId">{t('Stripe Monthly Price ID')}</Label>
                                    <Input
                                        id="stripeMonthlyPriceId"
                                        {...form.register('stripeMonthlyPriceId')}
                                        placeholder={t('price_...')}
                                        className="font-mono"
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        {t('Monthly subscription price ID')}
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="stripeAnnualPriceId">{t('Stripe Annual Price ID')}</Label>
                                    <Input
                                        id="stripeAnnualPriceId"
                                        {...form.register('stripeAnnualPriceId')}
                                        placeholder={t('price_...')}
                                        className="font-mono"
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        {t('Annual subscription price ID')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <h3 className="text-lg font-medium">{t('Features & Limits')}</h3>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="tasksLimit">{t('Tasks Limit')}</Label>
                                <Input
                                    id="tasksLimit"
                                    type="number"
                                    {...form.register('features.tasksLimit', { valueAsNumber: true })}
                                    placeholder={t('Leave empty for unlimited')}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="activeFlowsLimit">{t('Active Flows Limit')}</Label>
                                <Input
                                    id="activeFlowsLimit"
                                    type="number"
                                    {...form.register('features.activeFlowsLimit', { valueAsNumber: true })}
                                    placeholder={t('Leave empty for unlimited')}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="userSeatsLimit">{t('User Seats Limit')}</Label>
                                <Input
                                    id="userSeatsLimit"
                                    type="number"
                                    {...form.register('features.userSeatsLimit', { valueAsNumber: true })}
                                    placeholder={t('Leave empty for unlimited')}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="agentsLimit">{t('Agents Limit')}</Label>
                                <Input
                                    id="agentsLimit"
                                    type="number"
                                    {...form.register('features.agentsLimit', { valueAsNumber: true })}
                                    placeholder={t('Leave empty for unlimited')}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="mcpLimit">{t('MCP Limit')}</Label>
                                <Input
                                    id="mcpLimit"
                                    type="number"
                                    {...form.register('features.mcpLimit', { valueAsNumber: true })}
                                    placeholder={t('Leave empty for unlimited')}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="tablesLimit">{t('Tables Limit')}</Label>
                                <Input
                                    id="tablesLimit"
                                    type="number"
                                    {...form.register('features.tablesLimit', { valueAsNumber: true })}
                                    placeholder={t('Leave empty for unlimited')}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="includedAiCredits">{t('Included AI Credits')}</Label>
                                <Input
                                    id="includedAiCredits"
                                    type="number"
                                    {...form.register('features.includedAiCredits', { valueAsNumber: true })}
                                    placeholder={t('Default AI credits')}
                                />
                            </div>
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <h3 className="text-lg font-medium">{t('Feature Flags')}</h3>
                        <div className="grid grid-cols-2 gap-4">
                            {[
                                { key: 'environmentsEnabled', label: t('Environments') },
                                { key: 'analyticsEnabled', label: t('Analytics') },
                                { key: 'auditLogEnabled', label: t('Audit Log') },
                                { key: 'managePiecesEnabled', label: t('Manage Pieces') },
                                { key: 'manageTemplatesEnabled', label: t('Manage Templates') },
                                { key: 'customAppearanceEnabled', label: t('Branding') },
                                { key: 'manageProjectsEnabled', label: t('Manage Projects') },
                                { key: 'projectRolesEnabled', label: t('Project Roles') },
                                { key: 'customDomainsEnabled', label: t('Custom Domains') },
                                { key: 'globalConnectionsEnabled', label: t('Global Connections') },
                                { key: 'customRolesEnabled', label: t('Custom Roles') },
                                { key: 'apiKeysEnabled', label: t('API Keys') },
                                { key: 'ssoEnabled', label: t('SSO') },
                                { key: 'tablesEnabled', label: t('Tables') },
                                { key: 'todosEnabled', label: t('Todos') },
                                { key: 'agentsEnabled', label: t('Agents') },
                                { key: 'mcpsEnabled', label: t('MCPs') },
                            ].map(({ key, label }) => (
                                <div key={key} className="flex items-center justify-between">
                                    <Label htmlFor={key}>{label}</Label>
                                    <Switch
                                        id={key}
                                        checked={form.watch(`features.${key}` as any) || false}
                                        onCheckedChange={(checked) =>
                                            form.setValue(`features.${key}` as any, checked)
                                        }
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    <Separator />

                    <div className="flex items-center gap-4">
                        <div className="flex items-center space-x-2">
                            <Switch
                                id="isActive"
                                checked={form.watch('isActive')}
                                onCheckedChange={(checked) => form.setValue('isActive', checked)}
                            />
                            <Label htmlFor="isActive">{t('Active')}</Label>
                        </div>

                        <div className="flex items-center space-x-2">
                            <Switch
                                id="isDefault"
                                checked={form.watch('isDefault')}
                                onCheckedChange={(checked) => form.setValue('isDefault', checked)}
                            />
                            <Label htmlFor="isDefault">{t('Default Plan')}</Label>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={isLoading}
                        >
                            {t('Cancel')}
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading && <LoadingSpinner className="mr-2" />}
                            {isEditMode ? t('Update Plan') : t('Create Plan')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

