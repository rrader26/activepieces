import { t } from 'i18next';
import { Calendar, CreditCard, ExternalLink, Info } from 'lucide-react';
import dayjs from 'dayjs';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { LoadingSpinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/use-toast';
import { subscriptionBillingHooks } from '../lib/subscription-billing-hooks';
import { ApSubscriptionStatus } from '@activepieces/ee-shared';
import { PlatformBillingInformation } from '@activepieces/shared';

interface SubscriptionManagementProps {
  platformPlanInfo: PlatformBillingInformation;
}

export const SubscriptionManagement = ({ platformPlanInfo }: SubscriptionManagementProps) => {
  const { mutate: createPortalSession, isPending: isLoadingPortal } = subscriptionBillingHooks.useCreatePortal();
  const status = platformPlanInfo?.plan?.stripeSubscriptionStatus;
  const isSubscriptionActive = status === ApSubscriptionStatus.ACTIVE;
  const hasSubscription = platformPlanInfo?.plan?.stripeSubscriptionId;

  const formatPrice = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const formatDate = (timestamp: number | undefined) => {
    if (!timestamp) return '-';
    return dayjs(dayjs.unix(timestamp).toISOString()).format('MMM D, YYYY');
  };

  const handleManageBilling = () => {
    createPortalSession(undefined, {
      onSuccess: (url) => {
        window.open(url, '_blank');
      },
      onError: (error: any) => {
        const errorMessage = error?.response?.data?.error 
          || error?.response?.data?.message
          || error?.message 
          || t('Failed to open billing portal');
        toast({
          title: t('Error'),
          description: errorMessage,
          variant: 'destructive',
        });
      },
    });
  };

  if (!hasSubscription && !isSubscriptionActive) {
    return null; // Don't show if no subscription
  }

  const subscriptionId = platformPlanInfo.plan.stripeSubscriptionId;
  // These properties might not be directly on the plan object, so we'll use optional chaining
  const subscriptionStartDate = (platformPlanInfo.plan as any).stripeSubscriptionStartDate;
  const subscriptionEndDate = (platformPlanInfo.plan as any).stripeSubscriptionEndDate;
  const subscriptionCancelDate = (platformPlanInfo.plan as any).stripeSubscriptionCancelDate;
  const paymentMethod = (platformPlanInfo.plan as any).stripePaymentMethod;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              {t('Subscription Management')}
              <Badge
                variant={
                  isSubscriptionActive
                    ? 'success'
                    : status === ApSubscriptionStatus.TRIALING
                      ? 'outline'
                      : status === ApSubscriptionStatus.CANCELED
                        ? 'destructive'
                        : 'outline'
                }
              >
                {isSubscriptionActive
                  ? t('Active')
                  : status === ApSubscriptionStatus.TRIALING
                    ? t('Trial')
                    : status === ApSubscriptionStatus.CANCELED
                      ? t('Canceled')
                      : t('Inactive')}
              </Badge>
            </CardTitle>
            <CardDescription>
              {t('Manage your subscription, payment methods, and billing history')}
            </CardDescription>
          </div>
          {isSubscriptionActive && (
            <Button
              variant="outline"
              onClick={handleManageBilling}
              disabled={isLoadingPortal}
              className="flex items-center gap-2"
            >
              {isLoadingPortal ? (
                <LoadingSpinner className="h-4 w-4" />
              ) : (
                <ExternalLink className="h-4 w-4" />
              )}
              {t('Manage Billing')}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Subscription Details */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Info className="h-4 w-4" />
              <span>{t('Subscription ID')}</span>
            </div>
            <span className="text-sm font-mono">{subscriptionId || '-'}</span>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>{t('Started')}</span>
              </div>
              <div className="text-sm font-medium">
                {formatDate(subscriptionStartDate)}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>{subscriptionCancelDate ? t('Ends') : t('Renews')}</span>
              </div>
              <div className="text-sm font-medium">
                {formatDate(subscriptionCancelDate || subscriptionEndDate)}
              </div>
            </div>
          </div>

          {subscriptionCancelDate && (
            <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-800 dark:bg-yellow-950">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-yellow-600 dark:text-yellow-400 mt-0.5" />
                <div className="text-sm text-yellow-800 dark:text-yellow-200">
                  {t('Your subscription will be canceled on {date}. You will continue to have access until then.', {
                    date: formatDate(subscriptionCancelDate),
                  })}
                </div>
              </div>
            </div>
          )}

          {paymentMethod && (
            <>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CreditCard className="h-4 w-4" />
                  <span>{t('Payment Method')}</span>
                </div>
                <span className="text-sm">
                  {t('Configured in Stripe')}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Billing Actions */}
        {isSubscriptionActive && (
          <>
            <Separator />
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                onClick={handleManageBilling}
                disabled={isLoadingPortal}
                className="w-full flex items-center justify-center gap-2"
              >
                {isLoadingPortal ? (
                  <>
                    <LoadingSpinner className="h-4 w-4" />
                    {t('Loading...')}
                  </>
                ) : (
                  <>
                    <ExternalLink className="h-4 w-4" />
                    {t('Open Stripe Customer Portal')}
                  </>
                )}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                {t('Update payment methods, view invoices, and manage your subscription')}
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

