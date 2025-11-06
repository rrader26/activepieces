import { typeboxResolver } from '@hookform/resolvers/typebox';
import { Static, Type } from '@sinclair/typebox';
import { t } from 'i18next';
import React, { useState, useEffect } from 'react';
import { useForm, useWatch, useFormContext } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TagInput } from '@/components/ui/tag-input';
import { customFlowTemplateHooks } from '@/features/custom-flow-templates/lib/custom-flow-template-hooks';
import { CustomFlowTemplate, CreateCustomFlowTemplateRequest } from '@/features/custom-flow-templates/lib/custom-flow-template-api';
import {
  FlowVersionState,
  FlowVersionTemplate,
  TemplateType,
} from '@activepieces/shared';

import { Textarea } from '../../../../../components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { templateCategoryApi } from '@/features/template-categories/lib/template-category-api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const UpsertCustomFlowTemplateSchema = Type.Object({
  displayName: Type.String({
    minLength: 1,
    errorMessage: t('Name is required'),
  }),
  description: Type.String(),
  blogUrl: Type.String(),
  template: Type.Any(), // FlowVersionTemplate
  tags: Type.Optional(Type.Array(Type.String())),
  // Marketplace fields
  isPublic: Type.Optional(Type.Boolean()),
  monetizationType: Type.Optional(Type.Union([Type.Literal('FREE'), Type.Literal('RENT'), Type.Literal('SELL'), Type.Null()])),
  costPerExecution: Type.Optional(Type.Union([Type.Number({ minimum: 0 }), Type.Null()])),
  oneTimePurchasePrice: Type.Optional(Type.Union([Type.Number({ minimum: 0 }), Type.Null()])),
  category: Type.Optional(Type.String()),
});
type UpsertCustomFlowTemplateSchema = Static<typeof UpsertCustomFlowTemplateSchema>;

export const UpsertCustomTemplateDialog = ({
  children,
  onDone,
  template,
}: {
  children: React.ReactNode;
  onDone: () => void;
  template?: CustomFlowTemplate;
}) => {
  const [open, setOpen] = useState(false);
  const createMutation = customFlowTemplateHooks.useCreateTemplate();
  const updateMutation = customFlowTemplateHooks.useUpdateTemplate();

  const form = useForm<UpsertCustomFlowTemplateSchema>({
    defaultValues: {
      displayName: template?.name || '',
      blogUrl: template?.blogUrl || '',
      description: template?.description || '',
      tags: template?.tags || [],
      template: template?.template,
      isPublic: template?.isPublic ?? false,
      monetizationType: template?.monetizationType ?? null,
      costPerExecution: template?.costPerExecution ?? null,
      oneTimePurchasePrice: template?.oneTimePurchasePrice ?? null,
      category: template?.category ?? '',
    },
    resolver: typeboxResolver(UpsertCustomFlowTemplateSchema),
  });

  // Watch monetization type for conditional rendering
  const monetizationType = useWatch({
    control: form.control,
    name: 'monetizationType',
    defaultValue: template?.monetizationType ?? null,
  });

  // Also check template directly for initial render
  const currentMonetizationType = monetizationType ?? template?.monetizationType ?? null;

  const { mutate, isPending } = useMutation({
    mutationKey: ['create-custom-template'],
    mutationFn: () => {
      const formValue = form.getValues();
      const request: CreateCustomFlowTemplateRequest = {
        template: {
          ...formValue.template,
          displayName: formValue.displayName,
          valid: formValue.template?.valid ?? true,
        } as FlowVersionTemplate,
        type: TemplateType.PLATFORM,
        blogUrl: formValue.blogUrl,
        description: formValue.description,
        id: template?.id,
        tags: formValue.tags,
        metadata: template?.metadata,
        // Marketplace fields
        isPublic: formValue.isPublic ?? false,
        monetizationType: formValue.monetizationType ?? null,
        costPerExecution: formValue.costPerExecution ?? null,
        oneTimePurchasePrice: formValue.oneTimePurchasePrice ?? null,
        category: formValue.category || null,
      };

      if (template?.id) {
        return updateMutation.mutateAsync({ templateId: template.id, request });
      } else {
        return createMutation.mutateAsync(request);
      }
    },
    onSuccess: () => {
      onDone();
      setOpen(false);
      form.reset();
    },
  });

  const onSubmit = () => {
    if (!form.getValues().template) {
      form.setError('template', {
        message: t('Template is required'),
      });
      return;
    }

    mutate();
  };

  // Reset form when dialog opens/closes or template changes
  useEffect(() => {
    if (open) {
      const resetValues = {
        displayName: template?.name || '',
        blogUrl: template?.blogUrl || '',
        description: template?.description || '',
        tags: template?.tags || [],
        template: template?.template,
        isPublic: template?.isPublic ?? false,
        monetizationType: template?.monetizationType ?? null,
        costPerExecution: template?.costPerExecution ?? null,
        oneTimePurchasePrice: template?.oneTimePurchasePrice ?? null,
        category: template?.category ?? '',
      };
      form.reset(resetValues);
    }
  }, [open, template?.id, form]);

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        setOpen(open);
        if (!open) {
          form.reset();
        }
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-4xl h-[90vh] max-h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 flex-shrink-0">
          <DialogTitle>
            {template ? t('Update Template') : t('Create New Template')}
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="flex-1 px-6 min-h-0 overflow-y-auto">
          <Form {...form}>
            <form className="grid space-y-6 pb-8" onSubmit={(e) => e.preventDefault()}>
              {/* Basic Information Section */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-foreground">{t('Basic Information')}</h3>
                
                <FormField
                  name="displayName"
                  render={({ field }) => (
                    <FormItem className="grid space-y-2">
                      <Label htmlFor="name">
                        {t('Name')}{' '}
                        <span className="text-destructive-300">{'*'}</span>
                      </Label>
                      <Input
                        {...field}
                        required
                        id="name"
                        placeholder={t('Template Name')}
                        className="rounded-sm"
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  name="description"
                  render={({ field }) => (
                    <FormItem className="grid space-y-2">
                      <Label htmlFor="description">{t('Description')}</Label>
                      <Textarea
                        {...field}
                        required
                        id="description"
                        className="rounded-sm min-h-[140px] resize-y"
                        placeholder={t('Provide a detailed description of what this template does, what problems it solves, and how to use it. You can add as much detail as needed.')}
                        rows={7}
                      />
                      <div className="text-xs text-muted-foreground">
                        {t('A detailed description helps users understand and find your template')}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <CategorySelectField />
                  
                  <FormField
                    name="blogUrl"
                    render={({ field }) => (
                      <FormItem className="grid space-y-2">
                        <Label htmlFor="blogUrl">{t('Blog URL')}</Label>
                        <Input
                          {...field}
                          required
                          id="blogUrl"
                          placeholder={t('Template Blog URL')}
                          className="rounded-sm"
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <Separator />

              {/* Template File Section */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-foreground">{t('Template File')}</h3>
                
                <FormField
                  name="template"
                  render={({ field }) => (
                    <FormItem className="grid space-y-2">
                      <Label htmlFor="template">
                        {t('Template File')}
                        {!template && (
                          <span className="text-destructive-300">{' *'} </span>
                        )}
                      </Label>
                      <Input
                        type="file"
                        accept=".json"
                        onChange={(e) => {
                          e.target.files &&
                            e.target.files[0].text().then((text) => {
                              try {
                                const json = JSON.parse(text);
                                // Migration will be handled by backend when saving
                                const flowVersion = {
                                  agentIds: [],
                                  connectionIds: [],
                                  created: new Date().toISOString(),
                                  displayName: '',
                                  flowId: '',
                                  id: '',
                                  updated: new Date().toISOString(),
                                  updatedBy: '',
                                  valid: false,
                                  trigger: json.template?.trigger || json.trigger,
                                  state: FlowVersionState.DRAFT,
                                } as any; // Partial FlowVersion - backend will complete
                                const template: FlowVersionTemplate = {
                                  trigger: flowVersion.trigger,
                                  agentIds: flowVersion.agentIds || [],
                                  connectionIds: flowVersion.connectionIds || [],
                                  displayName: flowVersion.displayName || '',
                                  valid: flowVersion.valid || false,
                                  schemaVersion: flowVersion.schemaVersion || undefined,
                                };
                                field.onChange(template);
                              } catch (e) {
                                form.setError('template', {
                                  message: t('Invalid JSON'),
                                });
                              }
                            });
                        }}
                        required={!template}
                        id="template"
                        placeholder={t('Select template JSON file')}
                        className="rounded-sm"
                      />
                      <div className="text-xs text-muted-foreground">
                        {t('Upload a JSON file containing your flow template')}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Separator />

              {/* Organization Section */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-foreground">{t('Organization')}</h3>
                
                <FormField
                  name="tags"
                  render={({ field }) => (
                    <FormItem className="grid space-y-2">
                      <Label htmlFor="tags">{t('Tags')}</Label>
                      <TagInput
                        onChange={(tags) => field.onChange(tags)}
                        value={field.value}
                      />
                      <div className="text-xs text-muted-foreground">
                        {t('Add tags to help users find your template')}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Separator />
            
              {/* Marketplace Fields */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-foreground">{t('Marketplace Settings')}</h3>
              
              <FormField
                name="isPublic"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <Label htmlFor="isPublic" className="text-base">
                        {t('Public Template')}
                      </Label>
                      <div className="text-sm text-muted-foreground">
                        {t('Make this template visible to other users on the platform')}
                      </div>
                    </div>
                    <Checkbox
                      checked={field.value ?? false}
                      onCheckedChange={field.onChange}
                      id="isPublic"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="monetizationType"
                render={({ field }) => (
                  <FormItem className="grid space-y-2">
                    <Label htmlFor="monetizationType">{t('Monetization Type')}</Label>
                    <Select
                      onValueChange={(value) => {
                        field.onChange(value === 'null' || value === '' ? null : value);
                      }}
                      value={field.value === null || field.value === undefined ? 'null' : field.value}
                    >
                      <SelectTrigger id="monetizationType">
                        <SelectValue placeholder={t('Select monetization type')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="null">{t('Not Set')}</SelectItem>
                        <SelectItem value="FREE">{t('Free')}</SelectItem>
                        <SelectItem value="SELL">{t('Sell (One-time Purchase)')}</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="text-sm text-muted-foreground">
                      {t('Choose how this template can be monetized')}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Cost per Execution - Only for RENT */}
              {currentMonetizationType === 'RENT' && (
                <FormField
                  name="costPerExecution"
                  render={({ field }) => (
                    <FormItem className="grid space-y-2">
                      <Label htmlFor="costPerExecution">{t('Cost per Execution')}</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={field.value ?? ''}
                        onChange={(e) => {
                          const value = e.target.value;
                          field.onChange(value === '' || isNaN(parseFloat(value)) ? null : parseFloat(value));
                        }}
                        id="costPerExecution"
                        placeholder="0.00"
                        className="rounded-sm"
                      />
                      <div className="text-sm text-muted-foreground">
                        {t('Cost charged per successful execution (end-to-end)')}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* One-time Purchase Price - Only for SELL */}
              {currentMonetizationType === 'SELL' && (
                <FormField
                  name="oneTimePurchasePrice"
                  render={({ field }) => (
                    <FormItem className="grid space-y-2">
                      <Label htmlFor="oneTimePurchasePrice">{t('One-time Purchase Price')}</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={field.value ?? ''}
                        onChange={(e) => {
                          const value = e.target.value;
                          field.onChange(value === '' || isNaN(parseFloat(value)) ? null : parseFloat(value));
                        }}
                        id="oneTimePurchasePrice"
                        placeholder="0.00"
                        className="rounded-sm"
                      />
                      <div className="text-sm text-muted-foreground">
                        {t('One-time purchase price for this template')}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              </div>
            </form>
          </Form>
        </ScrollArea>
        <DialogFooter className="px-6 pb-6 pt-4 border-t flex-shrink-0">
          <Button
            variant={'outline'}
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setOpen(false);
            }}
          >
            {t('Cancel')}
          </Button>
          <Button
            disabled={isPending}
            loading={isPending}
            onClick={(e) => {
              form.handleSubmit(onSubmit)(e);
            }}
          >
            {t('Save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CategorySelectField() {
  const form = useFormContext<UpsertCustomFlowTemplateSchema>();
  const { data: categories, isLoading } = useQuery({
    queryKey: ['template-categories'],
    queryFn: () => templateCategoryApi.list(),
  });
  const [showRequestDialog, setShowRequestDialog] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createCategoryMutation = useMutation({
    mutationFn: (name: string) => templateCategoryApi.create({ name, description: null }),
    onSuccess: () => {
      toast({
        title: t('Category Requested'),
        description: t('Your category request has been submitted. An admin will review it.'),
        variant: 'default',
      });
      queryClient.invalidateQueries({ queryKey: ['template-categories'] });
      setShowRequestDialog(false);
      setNewCategoryName('');
    },
    onError: (error: any) => {
      toast({
        title: t('Error'),
        description: error?.response?.data?.error || error?.message || t('Failed to request category'),
        variant: 'destructive',
      });
    },
  });

  return (
    <>
      <FormField
        name="category"
        control={form.control}
        render={({ field }) => (
          <FormItem className="grid space-y-2">
            <Label htmlFor="category">{t('Category')}</Label>
            <div className="flex gap-2">
              <Select
                value={field.value || 'none'}
                onValueChange={(value) => field.onChange(value === 'none' ? null : value)}
              >
                <SelectTrigger id="category" className="flex-1">
                  <SelectValue placeholder={t('Select a category')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t('None')}</SelectItem>
                  {categories?.map((category) => (
                    <SelectItem key={category.id} value={category.name}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setShowRequestDialog(true)}
                title={t('Request new category')}
              >
                <Plus className="size-4" />
              </Button>
            </div>
            <div className="text-xs text-muted-foreground">
              {t('Organize your template by category for easier discovery')}
            </div>
            <FormMessage />
          </FormItem>
        )}
      />
      
      <Dialog open={showRequestDialog} onOpenChange={setShowRequestDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Request New Category')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="newCategoryName">{t('Category Name')}</Label>
              <Input
                id="newCategoryName"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder={t('e.g., E-commerce, Marketing')}
                className="mt-2"
              />
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowRequestDialog(false);
                  setNewCategoryName('');
                }}
              >
                {t('Cancel')}
              </Button>
              <Button
                onClick={() => {
                  if (newCategoryName.trim()) {
                    createCategoryMutation.mutate(newCategoryName.trim());
                  }
                }}
                disabled={!newCategoryName.trim() || createCategoryMutation.isPending}
              >
                {createCategoryMutation.isPending ? t('Submitting...') : t('Request Category')}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

