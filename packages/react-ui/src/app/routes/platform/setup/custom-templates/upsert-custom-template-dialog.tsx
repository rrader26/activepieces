import { typeboxResolver } from '@hookform/resolvers/typebox';
import { Static, Type } from '@sinclair/typebox';
import { useMutation } from '@tanstack/react-query';
import { t } from 'i18next';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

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
    },
    resolver: typeboxResolver(UpsertCustomFlowTemplateSchema),
  });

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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {template ? t('Update Template') : t('Create New Template')}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form className="grid space-y-4" onSubmit={(e) => e.preventDefault()}>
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
                    className="rounded-sm"
                    placeholder={t('Template Description')}
                  />

                  <FormMessage />
                </FormItem>
              )}
            />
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
            <FormField
              name="template"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <Label htmlFor="template">
                    {t('Template')}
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
                    placeholder={t('Template')}
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="tags"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <Label htmlFor="tags">{t('Tags')}</Label>
                  <TagInput
                    onChange={(tags) => field.onChange(tags)}
                    value={field.value}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Marketplace Fields */}
            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-sm font-medium">{t('Marketplace Settings')}</h3>
              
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
                      value={field.value ?? 'null'}
                    >
                      <SelectTrigger id="monetizationType">
                        <SelectValue placeholder={t('Select monetization type')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="null">{t('Not Set')}</SelectItem>
                        <SelectItem value="FREE">{t('Free')}</SelectItem>
                        <SelectItem value="RENT">{t('Rent (Pay per Execution)')}</SelectItem>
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
              {form.watch('monetizationType') === 'RENT' && (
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
              {form.watch('monetizationType') === 'SELL' && (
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
        <DialogFooter>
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
};

