import { typeboxResolver } from '@hookform/resolvers/typebox';
import { DialogDescription, DialogTrigger } from '@radix-ui/react-dialog';
import { Static, Type } from '@sinclair/typebox';
import { useMutation } from '@tanstack/react-query';
import { t } from 'i18next';
import React, { useState } from 'react';
import { SubmitHandler, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { flowsApi } from '@/features/flows/lib/flows-api';
import { templatesApi } from '@/features/templates/lib/templates-api';
import { customFlowTemplateApi } from '@/features/custom-flow-templates/lib/custom-flow-template-api';
import { useShowPlatformAdminDashboard } from '@/hooks/authorization-hooks';
import { useNewWindow } from '@/lib/navigation-utils';
import { FlowTemplate, TemplateType } from '@activepieces/shared';

const ShareTemplateSchema = Type.Object({
  description: Type.String(),
  blogUrl: Type.Optional(Type.String()),
  tags: Type.Optional(Type.Array(Type.String())),
  templateType: Type.Optional(Type.Union([Type.Literal('PROJECT'), Type.Literal('PLATFORM')])),
});

type ShareTemplateSchema = Static<typeof ShareTemplateSchema>;

const ShareTemplateDialog: React.FC<{
  children: React.ReactNode;
  flowId: string;
  flowVersionId: string;
}> = ({ children, flowId, flowVersionId }) => {
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const isPlatformAdmin = useShowPlatformAdminDashboard();
  const shareTemplateForm = useForm<ShareTemplateSchema>({
    resolver: typeboxResolver(ShareTemplateSchema),
    defaultValues: {
      templateType: 'PROJECT',
    },
  });
  const openNewIndow = useNewWindow();
  const { mutate, isPending } = useMutation<
    FlowTemplate,
    Error,
    { flowId: string; description: string }
  >({
    mutationFn: async () => {
      const template = await flowsApi.getTemplate(flowId, {
        versionId: flowVersionId,
      });

      const formValues = shareTemplateForm.getValues();
      const templateType = formValues.templateType || 'PROJECT';

      // If saving as platform template (and user is admin), use custom templates API
      if (templateType === 'PLATFORM' && isPlatformAdmin) {
        const customTemplate = await customFlowTemplateApi.create({
          template: template.template,
          type: TemplateType.PLATFORM,
          description: formValues.description,
          blogUrl: formValues.blogUrl,
          tags: formValues.tags,
        });

        // Convert to FlowTemplate format for compatibility
        return {
          id: customTemplate.id,
          created: customTemplate.created,
          updated: customTemplate.updated,
          name: customTemplate.name,
          description: customTemplate.description,
          type: customTemplate.type,
          tags: customTemplate.tags,
          pieces: customTemplate.pieces,
          schemaVersion: customTemplate.schemaVersion ?? undefined,
          blogUrl: customTemplate.blogUrl ?? undefined,
          template: customTemplate.template,
          projectId: customTemplate.projectId ?? undefined,
          platformId: customTemplate.platformId,
          metadata: customTemplate.metadata ?? undefined,
        } as FlowTemplate;
      }

      // Otherwise, use standard templates API (PROJECT template)
      const flowTemplate = await templatesApi.create({
        template: template.template,
        type: TemplateType.PROJECT,
        blogUrl: formValues.blogUrl,
        tags: formValues.tags,
        description: formValues.description,
      });

      return flowTemplate;
    },
    onSuccess: (data) => {
      openNewIndow(`/templates/${data.id}`);
      setIsShareDialogOpen(false);
    },
  });

  const onShareTemplateSubmit: SubmitHandler<{
    description: string;
  }> = (data) => {
    mutate({
      flowId,
      description: data.description,
    });
  };

  return (
    <Dialog
      open={isShareDialogOpen}
      onOpenChange={(open) => setIsShareDialogOpen(open)}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('Share Template')}</DialogTitle>
          <DialogDescription className="flex flex-col gap-2">
            <span>
              {t(
                'Generate or update a template link for the current flow to easily share it with others.',
              )}
            </span>
            <span>
              {t(
                'The template will not have any credentials in connection fields, keeping sensitive information secure.',
              )}
            </span>
          </DialogDescription>
        </DialogHeader>
        <Form {...shareTemplateForm}>
          <form
            className="grid space-y-4"
            onSubmit={shareTemplateForm.handleSubmit(onShareTemplateSubmit)}
          >
            <FormField
              control={shareTemplateForm.control}
              name="description"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <Label htmlFor="description">{t('Description')}</Label>
                  <Input
                    {...field}
                    required
                    id="description"
                    placeholder={t('A short description of the template')}
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            {isPlatformAdmin && (
              <FormField
                control={shareTemplateForm.control}
                name="templateType"
                render={({ field }) => (
                  <FormItem className="grid space-y-2">
                    <Label>{t('Template Type')}</Label>
                    <RadioGroup
                      value={field.value || 'PROJECT'}
                      onValueChange={field.onChange}
                      className="flex flex-col space-y-2"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="PROJECT" id="project" />
                        <Label htmlFor="project" className="cursor-pointer">
                          {t('Project Template')} <span className="text-xs text-muted-foreground">({t('Shared within project')})</span>
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="PLATFORM" id="platform" />
                        <Label htmlFor="platform" className="cursor-pointer">
                          {t('Platform Template')} <span className="text-xs text-muted-foreground">({t('Available to all users')})</span>
                        </Label>
                      </div>
                    </RadioGroup>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            {shareTemplateForm?.formState?.errors?.root?.serverError && (
              <FormMessage>
                {shareTemplateForm.formState.errors.root.serverError.message}
              </FormMessage>
            )}
            <Button loading={isPending}>{t('Confirm')}</Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export { ShareTemplateDialog };
