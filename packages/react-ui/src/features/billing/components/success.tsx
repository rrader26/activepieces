import { t } from 'i18next';
import { Check, TrendingUp, TrendingDown } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui/button';
import { CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/spinner';
import { subscriptionBillingHooks } from '@/features/subscription-plans/lib/subscription-billing-hooks';

export const Success = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [countdown, setCountdown] = useState(5);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const hasSyncedRef = useRef(false);

  const action = searchParams.get('action') || '';
  const sessionId = searchParams.get('session_id') || '';
  const syncMutation = subscriptionBillingHooks.useSyncCheckoutSession();

  // Sync subscription when component mounts if we have a session_id
  useEffect(() => {
    // Only sync once per sessionId
    if (sessionId && !hasSyncedRef.current) {
      hasSyncedRef.current = true;
      setIsSyncing(true);
      
      syncMutation.mutate(sessionId, {
        onSuccess: () => {
          setIsSyncing(false);
          // Invalidate billing queries to refresh the data
          queryClient.invalidateQueries({ queryKey: ['platform-billing-subscription'] });
          queryClient.invalidateQueries({ queryKey: ['subscription-plans'] });
        },
        onError: (error: any) => {
          setIsSyncing(false);
          const errorMessage = error?.response?.data?.error || error?.message || t('Failed to sync subscription');
          setSyncError(errorMessage);
          console.error('Failed to sync checkout session:', error);
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]); // Only sync when sessionId changes (once per page load)

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          navigate('/platform/setup/billing');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [navigate]);

  const getActionConfig = () => {
    switch (action) {
      case 'upgrade':
        return {
          icon: TrendingUp,
          iconBg: 'bg-emerald-50 dark:bg-emerald-950',
          iconColor: 'text-emerald-600 dark:text-emerald-400',
          title: t('Successfully Upgraded!'),
          description: t('Subscription updated successfully'),
        };
      case 'downgrade':
        return {
          icon: TrendingDown,
          iconBg: 'bg-orange-50 dark:bg-orange-950',
          iconColor: 'text-orange-600 dark:text-orange-400',
          title: t('Plan Downgraded'),
          description: t('Subscription updated successfully'),
        };
      case 'create':
        return {
          icon: Check,
          iconBg: 'bg-primary/10',
          iconColor: 'text-primary',
          title: t('Success!'),
          description: t('Subscription created successfully'),
        };
      default:
        return {
          icon: Check,
          iconBg: 'bg-primary/10',
          iconColor: 'text-primary',
          title: t('Success!'),
          description: t('Subscription updated successfully'),
        };
    }
  };

  const config = getActionConfig();
  const IconComponent = config.icon;

  // Show loading state while syncing
  if (sessionId && (isSyncing || syncMutation.isPending)) {
    return (
      <div className="h-full bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <CardContent className="pt-8 pb-6 px-6">
            <div className="text-center space-y-6">
              <div className="mx-auto w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
                <LoadingSpinner className="w-10 h-10 text-primary" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold text-foreground">
                  {t('Processing Your Subscription...')}
                </h1>
                <p className="text-lg text-muted-foreground">
                  {t('Please wait while we update your subscription.')}
                </p>
              </div>
            </div>
          </CardContent>
        </div>
      </div>
    );
  }

  // Show error state if sync failed
  if (syncError) {
    return (
      <div className="h-full bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <CardContent className="pt-8 pb-6 px-6">
            <div className="text-center space-y-6">
              <div className="mx-auto w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center">
                <Check className="w-10 h-10 text-destructive" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold text-foreground">
                  {t('Payment Successful')}
                </h1>
                <p className="text-lg text-muted-foreground">
                  {t('Your payment was processed, but we encountered an issue updating your subscription:')}
                </p>
                <p className="text-sm text-destructive">{syncError}</p>
                <p className="text-sm text-muted-foreground">
                  {t('Your subscription will be updated automatically. If you continue to see this message, please contact support.')}
                </p>
              </div>
              <div className="flex flex-col gap-3 pt-2">
                <Button onClick={() => navigate('/platform/setup/billing')} className="w-full">
                  {t('View Billing Details')}
                </Button>
                <Button onClick={() => navigate('/')} variant="outline" className="w-full">
                  {t('Go to Dashboard')}
                </Button>
              </div>
            </div>
          </CardContent>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <CardContent className="pt-8 pb-6 px-6">
          <div className="text-center space-y-6">
            <div
              className={`mx-auto w-20 h-20 ${config.iconBg} rounded-full flex items-center justify-center`}
            >
              <IconComponent className={`w-10 h-10 ${config.iconColor}`} />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-semibold text-foreground">
                {config.title}
              </h1>
              <p className="text-lg text-muted-foreground">
                {config.description}
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <Button onClick={() => navigate('/')} className="w-full">
                {t('Go to Dashboard')}
              </Button>

              <Button
                onClick={() => navigate('/platform/setup/billing')}
                variant="outline"
                className="w-full"
              >
                {t('View Billing Details')}
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              {t('Redirecting to billing in {countdown} seconds...', {
                countdown,
              })}
            </p>
          </div>
        </CardContent>
      </div>
    </div>
  );
};
