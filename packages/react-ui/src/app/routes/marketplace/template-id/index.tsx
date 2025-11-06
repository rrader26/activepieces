import { useQuery } from '@tanstack/react-query';
import { ReactFlowProvider } from '@xyflow/react';
import { useParams, useNavigate } from 'react-router-dom';
import { t } from 'i18next';
import { ArrowLeft, ShoppingCart, CheckCircle2, ExternalLink } from 'lucide-react';

import { BuilderStateProvider } from '@/app/builder/builder-state-provider';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { UserAvatar } from '@/components/ui/user-avatar';
import { customFlowTemplateApi, CustomFlowTemplate } from '@/features/custom-flow-templates/lib/custom-flow-template-api';
import { useTemplateCartStore } from '@/features/template-cart/lib/template-cart-store';
import { useToast } from '@/components/ui/use-toast';
import { FlowVersion, FlowVersionState, PopulatedFlow, apId } from '@activepieces/shared';
import { PieceIconList } from '@/features/pieces/components/piece-icon-list';
import { TemplateCanvasPreview } from '@/features/template-cart/components/template-canvas-preview';

const TemplatePreviewPage = () => {
  const { templateId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const addItem = useTemplateCartStore((state) => state.addItem);
  const isInCart = useTemplateCartStore((state) => state.isInCart);

  const { data: template, isLoading } = useQuery<CustomFlowTemplate, Error>({
    queryKey: ['template-preview', templateId],
    queryFn: () => customFlowTemplateApi.getTemplate(templateId!),
    enabled: !!templateId,
    staleTime: 0,
  });

  // Convert template to FlowVersion and PopulatedFlow for the builder
  const flowVersion = template ? ({
    id: apId(), // Temporary ID for preview
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
    flowId: apId(), // Temporary ID
    displayName: template.name,
    trigger: template.template.trigger,
    valid: true,
    schemaVersion: template.template.schemaVersion || '1.0.0',
    state: FlowVersionState.LOCKED, // Locked for preview
    updatedBy: null,
    agentIds: [],
    connectionIds: [],
    backupFiles: null,
  } as FlowVersion) : null;

  const flow: PopulatedFlow | null = template && flowVersion ? {
    id: flowVersion.flowId,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
    projectId: '', // Not needed for preview
    externalId: '',
    folderId: null,
    status: 'ENABLED' as const,
    version: flowVersion,
    publishedVersionId: null,
    metadata: template.metadata || null,
  } as PopulatedFlow : null;

  const isTemplateInCart = template ? isInCart(template.id) : false;

  const handleAddToCart = () => {
    if (!template) return;
    
    if (isTemplateInCart) {
      toast({
        title: t('Already in cart'),
        description: t('This template is already in your shopping cart'),
      });
      return;
    }
    
    addItem(template);
    toast({
      title: t('Added to cart'),
      description: t('Template added to shopping cart'),
    });
  };

  const formatPrice = (amount: number | null): string => {
    if (!amount) return '';
    return amount.toFixed(2);
  };

  const getPriceDisplay = () => {
    if (!template) return null;
    if (template.monetizationType === 'FREE' || !template.monetizationType) {
      return (
        <Badge variant="outline" className="text-green-600 dark:text-green-400 border-green-600">
          {t('Free')}
        </Badge>
      );
    }
    
    if (template.monetizationType === 'RENT' && template.costPerExecution) {
      return (
        <Badge variant="outline" className="text-blue-600 dark:text-blue-400 border-blue-600">
          ${formatPrice(template.costPerExecution)}/{t('execution')}
        </Badge>
      );
    }
    
    if (template.monetizationType === 'SELL' && template.oneTimePurchasePrice) {
      return (
        <Badge variant="outline" className="text-purple-600 dark:text-purple-400 border-purple-600">
          ${formatPrice(template.oneTimePurchasePrice)}/{t('one-time')}
        </Badge>
      );
    }

    return null;
  };

  if (isLoading) {
    return (
      <div className="bg-background flex h-full w-full items-center justify-center">
        <LoadingSpinner isLarge={true} />
      </div>
    );
  }

  if (!template || !flow || !flowVersion) {
    return (
      <div className="bg-background flex h-full w-full items-center justify-center flex-col gap-4">
        <p className="text-muted-foreground">{t('Template not found')}</p>
        <Button variant="outline" onClick={() => navigate('/marketplace')}>
          <ArrowLeft className="mr-2 size-4" />
          {t('Back to Marketplace')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full">
      {/* Left Sidebar - Template Info */}
      <div className="w-80 border-r bg-muted/30 flex flex-col">
        <div className="p-6 space-y-4">
          {/* Back Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/marketplace')}
            className="w-full justify-start"
          >
            <ArrowLeft className="mr-2 size-4" />
            {t('Back to Templates')}
          </Button>

          <Separator />

          {/* Template Title */}
          <div>
            <h1 className="text-2xl font-bold mb-2">{template.name}</h1>
            <p className="text-sm text-muted-foreground mb-3">
              {template.description || t('No description available')}
            </p>
            
            {/* Category */}
            {template.category && (
              <div className="mb-3">
                <Badge variant="outline" className="text-sm font-medium">
                  {template.category}
                </Badge>
              </div>
            )}
          </div>

          {/* Price Badge */}
          <div>
            {getPriceDisplay()}
          </div>

          {/* Blog URL */}
          {template.blogUrl && (
            <div>
              <a
                href={template.blogUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
              >
                <ExternalLink className="size-4" />
                <span>{t('View Documentation')}</span>
              </a>
              <p className="text-xs text-muted-foreground mt-1">
                {template.blogUrl}
              </p>
            </div>
          )}

          {/* Pieces Used */}
          <div>
            <h3 className="text-sm font-semibold mb-2">{t('Pieces Used')}</h3>
            <PieceIconList
              trigger={template.template.trigger}
              maxNumberOfIconsToShow={10}
              size="lg"
            />
          </div>

          <Separator />

          {/* Author Info */}
          <div>
            <h3 className="text-sm font-semibold mb-2">{t('Created By')}</h3>
            <div className="flex items-center gap-2">
              {template.authorEmail ? (
                <UserAvatar
                  name={template.authorName || template.authorEmail || t('Community Member')}
                  email={template.authorEmail}
                  size={32}
                  disableTooltip={false}
                />
              ) : (
                <div className="size-8 rounded-lg bg-muted flex items-center justify-center">
                  <span className="text-xs">?</span>
                </div>
              )}
              <div className="flex flex-col">
                <span className="text-sm font-medium">
                  {template.authorName || template.authorEmail || t('Community Member')}
                </span>
                {template.authorVerified && (
                  <Badge variant="outline" className="text-xs w-fit mt-0.5">
                    <CheckCircle2 className="size-3 mr-1" />
                    {t('Verified')}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Tags */}
          {template.tags && template.tags.length > 0 && (
            <>
              <Separator />
              <div>
                <h3 className="text-sm font-semibold mb-2">{t('Tags')}</h3>
                <div className="flex flex-wrap gap-2">
                  {template.tags.map((tag, index) => (
                    <Badge key={index} variant="outline">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Add to Cart Button */}
          <div className="pt-4">
            <Button
              className="w-full"
              onClick={handleAddToCart}
              disabled={isTemplateInCart}
              size="lg"
            >
              {isTemplateInCart ? (
                <>
                  <CheckCircle2 className="mr-2 size-4" />
                  {t('In Cart')}
                </>
              ) : (
                <>
                  <ShoppingCart className="mr-2 size-4" />
                  {t('Add to Cart')}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Right Side - Canvas Preview */}
      <div className="flex-1 relative bg-background">
        {flowVersion && flow && (
          <ReactFlowProvider>
            <BuilderStateProvider
              flow={flow}
              flowVersion={flowVersion}
              readonly={true}
              run={null}
              sampleData={{}}
              sampleDataInput={{}}
            >
              <TemplateCanvasPreview />
            </BuilderStateProvider>
          </ReactFlowProvider>
        )}
      </div>
    </div>
  );
};

export { TemplatePreviewPage };

