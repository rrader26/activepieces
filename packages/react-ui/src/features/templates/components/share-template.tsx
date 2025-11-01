import { useMutation, useQuery } from '@tanstack/react-query';
import { t } from 'i18next';
import React from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { flowsApi } from '@/features/flows/lib/flows-api';
import { customFlowTemplateApi, CustomFlowTemplate } from '@/features/custom-flow-templates/lib/custom-flow-template-api';
import { authenticationSession } from '@/lib/authentication-session';
import { FlowOperationType, FlowTemplate } from '@activepieces/shared';

import { LoadingSpinner } from '../../../components/ui/spinner';
import { PieceIconList } from '../../pieces/components/piece-icon-list';
import { templatesApi } from '../lib/templates-api';

const TemplateViewer = ({ template }: { template: FlowTemplate }) => {
  const navigate = useNavigate();
  const { mutate, isPending } = useMutation({
    mutationFn: async () => {
      const flow = await flowsApi.create({
        projectId: authenticationSession.getProjectId()!,
        displayName: template.name,
      });
      const updatedFlow = await flowsApi.update(flow.id, {
        type: FlowOperationType.IMPORT_FLOW,
        request: {
          displayName: template.template.displayName,
          trigger: template.template.trigger,
          schemaVersion: template.template.schemaVersion,
        },
      });
      return updatedFlow;
    },
    onSuccess: (data) => {
      navigate(`/flows/${data.id}`);
    },
  });

  return (
    <Card className="min-w-[500px]">
      <>
        <CardHeader>
          <span className="font-semibold">{template.name}</span>
          <Separator />
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-2 items-center justify-between mb-4">
              <div className="flex flex-row w-full justify-between items-center">
                <span>{t('Steps in this flow')}</span>
                <PieceIconList
                  trigger={template.template.trigger}
                  maxNumberOfIconsToShow={5}
                ></PieceIconList>
              </div>
              {template.description && (
                <>
                  <Separator className="my-2" />
                  <div className="flex flex-col w-full justify-start items-start">
                    <span className="font-semibold">{t('Description')}</span>
                    <span>{template.description}</span>
                  </div>
                </>
              )}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Button variant={'accent'} onClick={() => navigate('/flows')}>
                {t('Cancel')}
              </Button>
              <Button loading={isPending} onClick={() => mutate()}>
                {t('Import')}
              </Button>
            </div>
          </div>
        </CardContent>
      </>
    </Card>
  );
};

const ShareTemplate: React.FC<{ templateId: string }> = ({ templateId }) => {
  // Try custom templates first, then fallback to EE templates
  const { data, isLoading } = useQuery<FlowTemplate | null, Error>({
    queryKey: ['template', templateId],
    queryFn: async () => {
      try {
        // First try custom templates API
        const customTemplate = await customFlowTemplateApi.getTemplate(templateId);
        // Convert to FlowTemplate format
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
      } catch (error: any) {
        // If custom template not found (404), try EE templates API
        if (error?.response?.status === 404) {
          try {
            return await templatesApi.getTemplate(templateId);
          } catch (eeError) {
            // If both fail, return null
            return null;
          }
        }
        // For other errors, also try EE templates as fallback
        try {
          return await templatesApi.getTemplate(templateId);
        } catch (eeError) {
          return null;
        }
      }
    },
    staleTime: 0,
  });

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <LoadingSpinner isLarge={true}></LoadingSpinner>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <Card className="min-w-[500px]">
          <CardHeader>
            <span className="font-semibold">{t('Template not found')}</span>
          </CardHeader>
          <CardContent>
            <p>{t('The template you are looking for does not exist or is no longer available.')}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <TemplateViewer template={data}></TemplateViewer>;
};

export { ShareTemplate };
