import { useMutation, useQueryClient } from '@tanstack/react-query';
import { t } from 'i18next';
import { X, ShoppingCart, CreditCard, Gift, DollarSign, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { useTemplateCartStore } from '../lib/template-cart-store';
import { templateCartApi } from '../lib/template-cart-api';
import { PieceIconList } from '@/features/pieces/components/piece-icon-list';
import { projectHooks } from '@/hooks/project-hooks';
import { formatUtils } from '@/lib/utils';

interface CartDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CartDrawer({ open, onOpenChange }: CartDrawerProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { project: currentProject } = projectHooks.useCurrentProject();
  
  const items = useTemplateCartStore((state) => state.items);
  const removeItem = useTemplateCartStore((state) => state.removeItem);
  const clearCart = useTemplateCartStore((state) => state.clearCart);
  const getItemsByType = useTemplateCartStore((state) => state.getItemsByType);
  const getTotalPrice = useTemplateCartStore((state) => state.getTotalPrice);
  const updateProjectId = useTemplateCartStore((state) => state.updateProjectId);
  
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  
  const itemsByType = getItemsByType();
  const totalPrice = getTotalPrice();
  
  const checkoutMutation = useMutation({
    mutationFn: async () => {
      if (!currentProject?.id) {
        throw new Error('No project selected');
      }
      
      // Update all items with project ID
      items.forEach(item => {
        if (!item.projectId) {
          updateProjectId(item.templateId, currentProject.id);
        }
      });
      
      const request = {
        items: items.map(item => ({
          templateId: item.templateId,
          projectId: item.projectId || currentProject.id,
        })),
      };
      
      return templateCartApi.checkout(request);
    },
    onSuccess: (response) => {
      if (response.checkoutUrl) {
        // Redirect to Stripe checkout
        window.location.href = response.checkoutUrl;
      } else {
        // All items processed immediately (FREE/RENT)
        toast({
          title: t('Success'),
          description: t('Templates added to your account successfully'),
        });
        clearCart();
        onOpenChange(false);
        queryClient.invalidateQueries({ queryKey: ['templates'] });
        navigate('/platform/setup/templates');
      }
    },
    onError: (error: Error) => {
      toast({
        title: t('Error'),
        description: error.message || t('Failed to checkout'),
        variant: 'destructive',
      });
    },
    onSettled: () => {
      setIsCheckingOut(false);
    },
  });

  const handleCheckout = () => {
    if (!currentProject?.id) {
      toast({
        title: t('Error'),
        description: t('Please select a project first'),
        variant: 'destructive',
      });
      return;
    }
    
    if (items.length === 0) {
      toast({
        title: t('Cart is empty'),
        description: t('Add templates to cart before checkout'),
        variant: 'destructive',
      });
      return;
    }
    
    setIsCheckingOut(true);
    checkoutMutation.mutate();
  };

  const formatPrice = (amount: number | null): string => {
    if (!amount) return '';
    return amount.toFixed(2);
  };

  const getPriceDisplay = (template: typeof items[0]['template']) => {
    if (template.monetizationType === 'FREE' || !template.monetizationType) {
      return (
        <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
          <Gift className="size-4" />
          <span className="text-sm font-semibold">{t('Free')}</span>
        </div>
      );
    }
    
    if (template.monetizationType === 'RENT' && template.costPerExecution) {
      return (
        <div className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
          <CreditCard className="size-4" />
          <span className="text-sm font-semibold">${formatPrice(template.costPerExecution)}</span>
          <span className="text-xs text-muted-foreground">/{t('execution')}</span>
        </div>
      );
    }
    
    if (template.monetizationType === 'SELL' && template.oneTimePurchasePrice) {
      return (
        <div className="flex items-center gap-1 text-purple-600 dark:text-purple-400">
          <DollarSign className="size-4" />
          <span className="text-sm font-semibold">${formatPrice(template.oneTimePurchasePrice)}</span>
        </div>
      );
    }

    return null;
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingCart className="size-5" />
            {t('Shopping Cart')}
          </SheetTitle>
          <SheetDescription>
            {items.length > 0
              ? t('Review your templates before checkout')
              : t('Your cart is empty')}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <ShoppingCart className="size-16 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">{t('No templates in cart')}</p>
            </div>
          ) : (
            <>
              {/* Cart Items */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.templateId}
                    className="flex items-start gap-3 p-3 border rounded-lg"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h4 className="font-semibold text-sm line-clamp-2 flex-1">
                          {item.template.name}
                        </h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="size-6 p-0"
                          onClick={() => removeItem(item.templateId)}
                        >
                          <X className="size-4" />
                        </Button>
                      </div>
                      
                      <div className="flex items-center gap-2 mb-2">
                        <PieceIconList
                          trigger={item.template.template.trigger}
                          maxNumberOfIconsToShow={3}
                          size="sm"
                        />
                        {item.template.pieces.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{item.template.pieces.length - 3}
                          </Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-between">
                        {getPriceDisplay(item.template)}
                        <Badge variant="outline" className="text-xs">
                          {item.template.monetizationType || 'FREE'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary */}
              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t('Free templates')}:</span>
                  <span className="font-medium">{itemsByType.free.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t('Rental templates')}:</span>
                  <span className="font-medium">{itemsByType.rent.length}</span>
                </div>
                {itemsByType.sell.length > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{t('One-time purchase')}:</span>
                    <span className="font-medium">${formatPrice(totalPrice)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-semibold pt-2 border-t">
                  <span>{t('Total items')}:</span>
                  <span>{items.length}</span>
                </div>
              </div>

              {/* Checkout Button */}
              <Button
                className="w-full"
                onClick={handleCheckout}
                disabled={isCheckingOut || !currentProject?.id}
              >
                {isCheckingOut ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    {t('Processing...')}
                  </>
                ) : (
                  <>
                    {itemsByType.sell.length > 0 ? (
                      <>
                        <CreditCard className="mr-2 size-4" />
                        {t('Proceed to Payment')} (${formatPrice(totalPrice)})
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="mr-2 size-4" />
                        {t('Add Templates')}
                      </>
                    )}
                  </>
                )}
              </Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

