import { useQuery, useQueryClient } from '@tanstack/react-query';
import { t } from 'i18next';
import { Search, FileText, DollarSign, CreditCard, Gift, User, ShoppingCart, CheckCircle2, Package } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { UserAvatar } from '@/components/ui/user-avatar';
import { customFlowTemplateApi, CustomFlowTemplate } from '@/features/custom-flow-templates/lib/custom-flow-template-api';
import { PieceIconList } from '@/features/pieces/components/piece-icon-list';
import { useTemplateCartStore } from '@/features/template-cart/lib/template-cart-store';
import { templatePurchaseApi } from '@/features/template-purchases/lib/template-purchase-api';
import { CartDrawer } from '@/features/template-cart/components/cart-drawer';
import { CartIcon } from '@/features/template-cart/components/cart-icon';
import { templateCategoryApi, TemplateCategory } from '@/features/template-categories/lib/template-category-api';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function MarketplacePage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  
  const addItem = useTemplateCartStore((state) => state.addItem);
  const isInCart = useTemplateCartStore((state) => state.isInCart);
  const clearCart = useTemplateCartStore((state) => state.clearCart);

  const { data, isLoading } = useQuery({
    queryKey: ['marketplace-templates', searchQuery, selectedCategory],
    queryFn: () => customFlowTemplateApi.listPublic({
      search: searchQuery || undefined,
      category: selectedCategory || undefined,
    }),
  });

  const templates = data?.data || [];

    // Handle purchase success redirect from Stripe
    useEffect(() => {
      const purchaseStatus = searchParams.get('purchaseStatus');
      const purchaseIds = searchParams.get('purchaseIds');
      const purchaseId = searchParams.get('purchaseId'); // Single purchase
      const status = searchParams.get('status'); // Single purchase status
      const sessionId = searchParams.get('session_id'); // Stripe session ID
      const canceled = searchParams.get('canceled');

      // Handle cart checkout success
      if (purchaseStatus === 'success' && purchaseIds) {
        // Clear the cart since purchase was successful
        clearCart();
        
        // Try to sync purchase from Stripe session if we have session_id (fallback if webhook failed)
        if (sessionId) {
          templatePurchaseApi.syncPurchaseFromCheckout(sessionId)
            .then((result) => {
              if (result.success) {
                console.log('Purchase synced successfully', result);
              }
            })
            .catch((error) => {
              console.error('Failed to sync purchase:', error);
              // Don't show error to user, webhook might have already processed it
            });
        }
        
        // Show success message
        toast({
          title: t('Purchase Successful!'),
          description: t('Your templates have been added to your flows. You can find them in the Flows page.'),
          variant: 'default',
        });

        // Remove query params from URL
        searchParams.delete('purchaseStatus');
        searchParams.delete('purchaseIds');
        searchParams.delete('session_id');
        setSearchParams(searchParams, { replace: true });

        // Poll for flows to appear (webhook may take a moment)
        let pollCount = 0;
        const maxPolls = 10;
        const pollInterval = setInterval(() => {
          pollCount++;
          queryClient.invalidateQueries({ queryKey: ['marketplace-templates'] });
          queryClient.invalidateQueries({ queryKey: ['flows'] });
          queryClient.invalidateQueries({ queryKey: ['template-purchases'] });
          
          if (pollCount >= maxPolls) {
            clearInterval(pollInterval);
          }
        }, 1000);
        
        // Redirect to flows page after a short delay
        setTimeout(() => {
          clearInterval(pollInterval);
          navigate('/flows');
        }, 2000);
      } 
      // Handle single purchase success
      else if (status === 'success' && purchaseId) {
        // Try to sync purchase from Stripe session if we have session_id (fallback if webhook failed)
        if (sessionId) {
          templatePurchaseApi.syncPurchaseFromCheckout(sessionId)
            .then((result) => {
              if (result.success) {
                console.log('Purchase synced successfully', result);
              }
            })
            .catch((error) => {
              console.error('Failed to sync purchase:', error);
              // Don't show error to user, webhook might have already processed it
            });
        }
        
        // Show success message
        toast({
          title: t('Purchase Successful!'),
          description: t('Your template has been added to your flows. You can find it in the Flows page.'),
          variant: 'default',
        });

        // Remove query params from URL
        searchParams.delete('purchaseId');
        searchParams.delete('status');
        searchParams.delete('session_id');
        setSearchParams(searchParams, { replace: true });

        // Poll for flows to appear (webhook may take a moment)
        let pollCount = 0;
        const maxPolls = 10;
        const pollInterval = setInterval(() => {
          pollCount++;
          queryClient.invalidateQueries({ queryKey: ['marketplace-templates'] });
          queryClient.invalidateQueries({ queryKey: ['flows'] });
          queryClient.invalidateQueries({ queryKey: ['template-purchases'] });
          
          if (pollCount >= maxPolls) {
            clearInterval(pollInterval);
          }
        }, 1000);
        
        // Redirect to flows page after a short delay
        setTimeout(() => {
          clearInterval(pollInterval);
          navigate('/flows');
        }, 2000);
      } 
      // Handle cancellation
      else if (canceled === 'true') {
        toast({
          title: t('Purchase Cancelled'),
          description: t('Your purchase was cancelled. You can try again anytime.'),
          variant: 'default',
        });

        // Remove query params
        searchParams.delete('canceled');
        setSearchParams(searchParams, { replace: true });
      }
    }, [searchParams, setSearchParams, clearCart, toast, navigate, queryClient]);

  const handleAddToCart = (template: CustomFlowTemplate, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (isInCart(template.id)) {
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

  const getPriceDisplay = (template: CustomFlowTemplate) => {
    if (template.monetizationType === 'FREE') {
      return (
        <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
          <Gift className="size-4" />
          <span className="font-semibold">{t('Free')}</span>
        </div>
      );
    }
    
    if (template.monetizationType === 'RENT' && template.costPerExecution) {
      return (
        <div className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
          <CreditCard className="size-4" />
          <span className="font-semibold">${formatPrice(template.costPerExecution)}</span>
          <span className="text-xs text-muted-foreground">/{t('execution')}</span>
        </div>
      );
    }
    
    if (template.monetizationType === 'SELL' && template.oneTimePurchasePrice) {
      return (
        <div className="flex items-center gap-1 text-purple-600 dark:text-purple-400">
          <span className="font-semibold">${formatPrice(template.oneTimePurchasePrice)}</span>
          <span className="text-xs text-muted-foreground">/{t('one-time')}</span>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="flex flex-col w-full">
      <DashboardPageHeader
        title={t('Template Marketplace')}
        description={t('Discover and use templates created by the community')}
      >
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/purchases')}
            className="flex items-center gap-2"
          >
            <Package className="size-4" />
            <span>{t('My Purchases')}</span>
          </Button>
          <CartIcon onClick={() => setCartOpen(true)} />
        </div>
      </DashboardPageHeader>
      
      <div className="flex flex-col gap-6 p-6">
        {/* Search and Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-4 max-w-4xl">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground size-4" />
            <Input
              placeholder={t('Search templates...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <CategoryFilter 
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
          />
        </div>

        {/* Templates Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-20 bg-muted rounded"></div>
                </CardContent>
                <CardFooter>
                  <div className="h-4 bg-muted rounded w-1/4"></div>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : templates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <FileText className="size-16 text-muted-foreground mb-4" />
            <p className="text-lg font-medium text-muted-foreground">
              {searchQuery ? t('No templates found matching your search') : t('No public templates available')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map((template) => (
              <Card
                key={template.id}
                className="hover:shadow-lg transition-shadow duration-200 flex flex-col cursor-pointer"
                onClick={() => navigate(`/marketplace/${template.id}`)}
              >
                <CardHeader className="pb-3">
                  {/* Piece Icons and Count */}
                  <div className="flex items-center gap-2 mb-3">
                    <PieceIconList
                      trigger={template.template.trigger}
                      maxNumberOfIconsToShow={4}
                      size="sm"
                    />
                    {template.pieces.length > 4 && (
                      <Badge variant="outline" className="text-xs">
                        +{template.pieces.length - 4}
                      </Badge>
                    )}
                  </div>
                  
                  {/* Template Title */}
                  <h3 className="text-lg font-semibold line-clamp-2 min-h-[3rem]">
                    {template.name}
                  </h3>
                </CardHeader>

                <CardContent className="flex-1">
                  {/* Category */}
                  {template.category && (
                    <div className="mb-2">
                      <Badge variant="outline" className="text-xs font-medium">
                        {template.category}
                      </Badge>
                    </div>
                  )}
                  
                  {/* Description */}
                  <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
                    {template.description || t('No description available')}
                  </p>

                  {/* Tags */}
                  {template.tags && template.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-4">
                      {template.tags.slice(0, 3).map((tag, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {template.tags.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{template.tags.length - 3}
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>

                    <CardFooter className="flex flex-col gap-3 pt-4 border-t">
                      {/* Author Info */}
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        {template.authorEmail ? (
                          <UserAvatar
                            name={template.authorName || template.authorEmail || t('Community Member')}
                            email={template.authorEmail}
                            size={24}
                            disableTooltip={false}
                          />
                        ) : (
                          <div className="size-6 rounded-lg bg-muted flex items-center justify-center">
                            <User className="size-3" />
                          </div>
                        )}
                        <span className="text-xs">
                          {template.authorName || template.authorEmail || t('Community Member')}
                        </span>
                        {template.authorVerified && (
                          <Badge variant="outline" className="text-xs px-1 py-0">
                            ✓
                          </Badge>
                        )}
                      </div>

                      {/* Price/Rent Info */}
                      <div className="flex items-center">
                        {getPriceDisplay(template)}
                      </div>
                      
                      {/* Add to Cart Button */}
                      <Button
                        size="sm"
                        variant={isInCart(template.id) ? "secondary" : "outline"}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddToCart(template, e);
                        }}
                        disabled={isInCart(template.id)}
                        className="w-full"
                      >
                        {isInCart(template.id) ? (
                          <>
                            <ShoppingCart className="mr-1 size-3" />
                            {t('In Cart')}
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="mr-1 size-3" />
                            {t('Add to Cart')}
                          </>
                        )}
                      </Button>
                    </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
      
      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
    </div>
  );
}

function CategoryFilter({ 
  selectedCategory, 
  onCategoryChange 
}: { 
  selectedCategory: string | null; 
  onCategoryChange: (category: string | null) => void;
}) {
  const { data: categories, isLoading } = useQuery({
    queryKey: ['template-categories'],
    queryFn: () => templateCategoryApi.list(),
  });

  return (
    <Select
      value={selectedCategory || 'all'}
      onValueChange={(value) => onCategoryChange(value === 'all' ? null : value)}
    >
      <SelectTrigger className="w-full sm:w-[200px]">
        <SelectValue placeholder={t('All Categories')} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{t('All Categories')}</SelectItem>
        {categories?.map((category) => (
          <SelectItem key={category.id} value={category.name}>
            {category.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

