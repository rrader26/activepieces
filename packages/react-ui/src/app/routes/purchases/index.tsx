import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { t } from 'i18next';
import { Download, Package, Calendar, DollarSign, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/use-toast';
import { Badge } from '@/components/ui/badge';
import { templatePurchaseApi, TemplatePurchase } from '@/features/template-purchases/lib/template-purchase-api';
import { projectHooks } from '@/hooks/project-hooks';
import { authenticationSession } from '@/lib/authentication-session';

export default function PurchasesPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentProjectId = authenticationSession.getProjectId();

  const { data: purchases, isLoading, error } = useQuery({
    queryKey: ['template-purchases'],
    queryFn: () => templatePurchaseApi.getPurchaseHistory(),
  });

  const reinstallMutation = useMutation({
    mutationFn: async ({ purchaseId, projectId }: { purchaseId: string; projectId: string }) => {
      return await templatePurchaseApi.reinstallTemplate(purchaseId, { projectId });
    },
    onSuccess: (data) => {
      toast({
        title: t('Template Re-installed'),
        description: t('The template has been added to your flows. You can find it in the Flows page.'),
        variant: 'default',
      });
      queryClient.invalidateQueries({ queryKey: ['flows'] });
      navigate(`/flows/${data.flowId}/`);
    },
    onError: (error: any) => {
      toast({
        title: t('Re-installation Failed'),
        description: error?.response?.data?.error || error?.message || t('Failed to re-install template'),
        variant: 'destructive',
      });
    },
  });

  const handleReinstall = (purchaseId: string, projectId: string) => {
    reinstallMutation.mutate({ purchaseId, projectId });
  };

  const getStatusBadge = (status: TemplatePurchase['status']) => {
    switch (status) {
      case 'COMPLETED':
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300">
            <CheckCircle2 className="mr-1 size-3" />
            {t('Completed')}
          </Badge>
        );
      case 'PENDING':
        return (
          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300">
            <Clock className="mr-1 size-3" />
            {t('Pending')}
          </Badge>
        );
      case 'FAILED':
      case 'CANCELLED':
        return (
          <Badge variant="outline" className="bg-red-50 text-red-700 dark:bg-red-900 dark:text-red-300">
            <XCircle className="mr-1 size-3" />
            {status === 'FAILED' ? t('Failed') : t('Cancelled')}
          </Badge>
        );
      default:
        return null;
    }
  };

  const getMonetizationBadge = (type: TemplatePurchase['monetizationType'], price: number | null) => {
    switch (type) {
      case 'FREE':
        return (
          <Badge variant="outline" className="text-xs">
            {t('Free')}
          </Badge>
        );
      case 'SELL':
        return (
          <Badge variant="outline" className="text-xs">
            <DollarSign className="mr-1 size-3" />
            {price ? `$${price.toFixed(2)}` : t('One-time Purchase')}
          </Badge>
        );
      case 'RENT':
        return (
          <Badge variant="outline" className="text-xs">
            {t('Rental')}
          </Badge>
        );
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{t('Error Loading Purchases')}</CardTitle>
            <CardDescription>
              {error instanceof Error ? error.message : t('Failed to load purchase history')}
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['template-purchases'] })}>
              {t('Retry')}
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (!purchases || purchases.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Package className="mx-auto size-12 text-muted-foreground mb-4" />
            <CardTitle>{t('No Purchases Yet')}</CardTitle>
            <CardDescription>
              {t('You haven\'t purchased any templates yet. Browse the marketplace to find templates.')}
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button onClick={() => navigate('/marketplace')}>
              {t('Browse Marketplace')}
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('My Purchases')}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('View and re-install templates you\'ve purchased')}
          </p>
        </div>
        <Button onClick={() => navigate('/marketplace')} variant="outline">
          {t('Browse Marketplace')}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {purchases.map((purchase) => (
          <Card key={purchase.purchaseId} className="flex flex-col">
            <CardHeader>
              <div className="flex items-start justify-between mb-2">
                <CardTitle className="text-lg line-clamp-2">{purchase.templateName}</CardTitle>
                {getStatusBadge(purchase.status)}
              </div>
              <div className="flex items-center gap-2 mb-2">
                {getMonetizationBadge(purchase.monetizationType, purchase.purchasePrice)}
              </div>
              <CardDescription className="line-clamp-3">
                {purchase.templateDescription || t('No description available')}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 space-y-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="size-4" />
                <span>
                  {t('Purchased')}: {new Date(purchase.purchasedAt).toLocaleDateString()}
                </span>
              </div>
              {purchase.expiresAt && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="size-4" />
                  <span>
                    {t('Expires')}: {new Date(purchase.expiresAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex flex-col gap-2 pt-4 border-t">
              {purchase.status === 'COMPLETED' && (
                <Button
                  onClick={() => {
                    if (currentProjectId) {
                      handleReinstall(purchase.purchaseId, currentProjectId);
                    } else {
                      toast({
                        title: t('No Project Selected'),
                        description: t('Please select a project first'),
                        variant: 'destructive',
                      });
                    }
                  }}
                  disabled={!currentProjectId || reinstallMutation.isPending}
                  className="w-full"
                  size="sm"
                >
                  <Download className="mr-2 size-4" />
                  {reinstallMutation.isPending ? t('Installing...') : t('Re-install Template')}
                </Button>
              )}
              {(purchase.status === 'FAILED' || purchase.status === 'CANCELLED') && (
                <Button
                  onClick={() => navigate(`/marketplace/${purchase.templateId}`)}
                  variant="outline"
                  className="w-full"
                  size="sm"
                >
                  {t('View Template')}
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}

