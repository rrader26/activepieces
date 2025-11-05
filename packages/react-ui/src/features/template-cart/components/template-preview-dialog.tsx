import { t } from 'i18next';
import { 
  DollarSign, 
  CreditCard, 
  Gift, 
  User, 
  ShoppingCart,
  FileText,
  Workflow,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useMemo } from 'react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UserAvatar } from '@/components/ui/user-avatar';
import { useToast } from '@/components/ui/use-toast';
import { CustomFlowTemplate } from '@/features/custom-flow-templates/lib/custom-flow-template-api';
import { useTemplateCartStore } from '../lib/template-cart-store';
import { PieceIconList } from '@/features/pieces/components/piece-icon-list';
import { flowStructureUtil, FlowActionType, FlowTriggerType } from '@activepieces/shared';
import { stepsHooks } from '@/features/pieces/lib/steps-hooks';

interface TemplatePreviewDialogProps {
  template: CustomFlowTemplate | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TemplatePreviewDialog({
  template,
  open,
  onOpenChange,
}: TemplatePreviewDialogProps) {
  const { toast } = useToast();
  const addItem = useTemplateCartStore((state) => state.addItem);
  const isInCart = useTemplateCartStore((state) => state.isInCart);

  // Compute steps - always return an array to maintain hook consistency
  const steps = useMemo(() => {
    if (!template) return [];
    return flowStructureUtil.getAllSteps(template.template.trigger);
  }, [template?.template.trigger]);

  // Always call hooks with consistent parameters (empty array when no template)
  const stepsMetadataQueries = stepsHooks.useStepsMetadata(steps);
  const stepsMetadata = useMemo(() => {
    return stepsMetadataQueries
      .map((query) => query.data)
      .filter((data): data is NonNullable<typeof data> => !!data);
  }, [stepsMetadataQueries]);
  
  const isTemplateInCart = template ? isInCart(template.id) : false;

  const formatPrice = (amount: number | null): string => {
    if (!amount) return '';
    return amount.toFixed(2);
  };

  const getPriceDisplay = () => {
    if (!template) return null;
    if (template.monetizationType === 'FREE' || !template.monetizationType) {
      return (
        <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
          <Gift className="size-5" />
          <span className="text-lg font-semibold">{t('Free')}</span>
        </div>
      );
    }
    
    if (template.monetizationType === 'RENT' && template.costPerExecution) {
      return (
        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
          <CreditCard className="size-5" />
          <span className="text-lg font-semibold">${formatPrice(template.costPerExecution)}</span>
          <span className="text-sm text-muted-foreground">/{t('execution')}</span>
        </div>
      );
    }
    
    if (template.monetizationType === 'SELL' && template.oneTimePurchasePrice) {
      return (
        <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400">
          <DollarSign className="size-5" />
          <span className="text-lg font-semibold">${formatPrice(template.oneTimePurchasePrice)}</span>
          <span className="text-sm text-muted-foreground">/{t('one-time')}</span>
        </div>
      );
    }

    return null;
  };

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
    onOpenChange(false);
  };

  const triggerStep = steps.find(step => 
    flowStructureUtil.isTrigger(step.type)
  );
  const actionSteps = steps.filter(step => 
    !flowStructureUtil.isTrigger(step.type)
  );

  if (!template) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>{t('Template Preview')}</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <DialogTitle className="text-2xl mb-2">{template.name}</DialogTitle>
              <DialogDescription className="text-base">
                {template.description || t('No description available')}
              </DialogDescription>
            </div>
            <div className="flex-shrink-0">
              {getPriceDisplay()}
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4 -mr-4">
          <div className="space-y-6">
            {/* Author Info */}
            <div className="flex items-center gap-3">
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
                    <User className="size-4" />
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

            <Separator />

            {/* Pieces Used */}
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Workflow className="size-4" />
                {t('Pieces Used')} ({template.pieces.length})
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                <PieceIconList
                  trigger={template.template.trigger}
                  maxNumberOfIconsToShow={10}
                  size="lg"
                />
              </div>
            </div>

            <Separator />

            {/* Flow Structure Preview */}
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <FileText className="size-4" />
                {t('Flow Structure')}
              </h3>
              <div className="space-y-2">
                {/* Trigger */}
                {triggerStep && (() => {
                  const triggerIndex = steps.findIndex(s => s.name === triggerStep.name);
                  const triggerMeta = triggerIndex >= 0 ? stepsMetadata[triggerIndex] : null;
                  return (
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg border">
                      <div className="flex-shrink-0">
                        <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-xs font-semibold text-primary">T</span>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium">
                          {triggerStep.displayName || t('Trigger')}
                        </div>
                        {triggerMeta && (
                          <div className="text-xs text-muted-foreground">
                            {triggerMeta.displayName}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Actions */}
                {actionSteps.length > 0 && (
                  <>
                    {actionSteps.map((step, actionIndex) => {
                      const stepIndex = steps.findIndex(s => s.name === step.name);
                      const stepMeta = stepIndex >= 0 ? stepsMetadata[stepIndex] : null;
                      return (
                        <div key={step.name} className="flex items-center gap-3">
                          <ArrowRight className="size-4 text-muted-foreground flex-shrink-0" />
                          <div className="flex-1 flex items-center gap-3 p-3 bg-background rounded-lg border">
                            <div className="flex-shrink-0">
                              <div className="size-8 rounded-full bg-secondary/50 flex items-center justify-center">
                                <span className="text-xs font-semibold">{actionIndex + 1}</span>
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium">
                                {step.displayName || step.name}
                              </div>
                              {stepMeta && (
                                <div className="text-xs text-muted-foreground">
                                  {stepMeta.displayName}
                                </div>
                              )}
                              {step.type === FlowActionType.LOOP_ON_ITEMS && (
                                <Badge variant="outline" className="text-xs mt-1">
                                  {t('Loop')}
                                </Badge>
                              )}
                              {step.type === FlowActionType.ROUTER && (
                                <Badge variant="outline" className="text-xs mt-1">
                                  {t('Router')}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}

                {steps.length === 0 && (
                  <div className="text-sm text-muted-foreground text-center py-4">
                    {t('No steps configured')}
                  </div>
                )}
              </div>
            </div>

            {/* Tags */}
            {template.tags && template.tags.length > 0 && (
              <>
                <Separator />
                <div>
                  <h3 className="text-sm font-semibold mb-3">{t('Tags')}</h3>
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
          </div>
        </ScrollArea>

        <DialogFooter className="flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('Close')}
          </Button>
          <Button
            onClick={handleAddToCart}
            disabled={isTemplateInCart}
            className="gap-2"
          >
            {isTemplateInCart ? (
              <>
                <CheckCircle2 className="size-4" />
                {t('In Cart')}
              </>
            ) : (
              <>
                <ShoppingCart className="size-4" />
                {t('Add to Cart')}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

