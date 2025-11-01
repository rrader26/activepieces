import { t } from 'i18next';
import { Pencil, Trash2, CheckCircle2, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ConfirmationDeleteDialog } from '@/components/delete-dialog';
import { SubscriptionPlan } from '../lib/subscription-plan-api';
import { subscriptionPlanHooks } from '../lib/subscription-plan-hooks';

interface SubscriptionPlansTableProps {
    plans: SubscriptionPlan[];
    onEdit: (plan: SubscriptionPlan) => void;
}

export const SubscriptionPlansTable = ({ plans, onEdit }: SubscriptionPlansTableProps) => {
    const deleteMutation = subscriptionPlanHooks.useDelete();

    const formatPrice = (cents: number) => {
        return `$${(cents / 100).toFixed(2)}`;
    };

    if (plans.length === 0) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                {t('No subscription plans found. Create your first plan to get started.')}
            </div>
        );
    }

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('Name')}</TableHead>
                        <TableHead>{t('Description')}</TableHead>
                        <TableHead>{t('Monthly Price')}</TableHead>
                        <TableHead>{t('Annual Price')}</TableHead>
                        <TableHead>{t('Stripe Product ID')}</TableHead>
                        <TableHead>{t('Stripe Monthly Price')}</TableHead>
                        <TableHead>{t('Stripe Annual Price')}</TableHead>
                        <TableHead>{t('Status')}</TableHead>
                        <TableHead>{t('Default')}</TableHead>
                        <TableHead className="text-right">{t('Actions')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {plans.map((plan) => (
                        <TableRow key={plan.id}>
                            <TableCell className="font-medium">{plan.name}</TableCell>
                            <TableCell className="max-w-xs truncate">
                                {plan.description || '-'}
                            </TableCell>
                            <TableCell>{formatPrice(plan.monthlyPrice)}</TableCell>
                            <TableCell>{formatPrice(plan.annualPrice)}</TableCell>
                            <TableCell className="font-mono text-xs">
                                {plan.stripeProductId ? (
                                    <span className="text-blue-500" title={plan.stripeProductId}>
                                        {plan.stripeProductId.substring(0, 20)}...
                                    </span>
                                ) : (
                                    <span className="text-muted-foreground">{t('Not set')}</span>
                                )}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                                {plan.stripeMonthlyPriceId ? (
                                    <span className="text-blue-500" title={plan.stripeMonthlyPriceId}>
                                        {plan.stripeMonthlyPriceId.substring(0, 20)}...
                                    </span>
                                ) : (
                                    <span className="text-muted-foreground">{t('Not set')}</span>
                                )}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                                {plan.stripeAnnualPriceId ? (
                                    <span className="text-blue-500" title={plan.stripeAnnualPriceId}>
                                        {plan.stripeAnnualPriceId.substring(0, 20)}...
                                    </span>
                                ) : (
                                    <span className="text-muted-foreground">{t('Not set')}</span>
                                )}
                            </TableCell>
                            <TableCell>
                                {plan.isActive ? (
                                    <Badge variant="default" className="bg-green-500">
                                        <CheckCircle2 className="h-3 w-3 mr-1" />
                                        {t('Active')}
                                    </Badge>
                                ) : (
                                    <Badge variant="outline">
                                        <XCircle className="h-3 w-3 mr-1" />
                                        {t('Inactive')}
                                    </Badge>
                                )}
                            </TableCell>
                            <TableCell>
                                {plan.isDefault && (
                                    <Badge variant="outline">{t('Default')}</Badge>
                                )}
                            </TableCell>
                            <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-2">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => onEdit(plan)}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                    <ConfirmationDeleteDialog
                                        title={t('Delete Subscription Plan')}
                                        entityName={plan.name}
                                        message={t(
                                            'Are you sure you want to delete this subscription plan? This will deactivate it in Stripe.'
                                        )}
                                        mutationFn={() => deleteMutation.mutateAsync(plan.id)}
                                    >
                                        <Button variant="ghost" size="icon">
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </ConfirmationDeleteDialog>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
};

