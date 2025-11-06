import { t } from 'i18next';
import { Wand, Zap } from 'lucide-react';
import { useState } from 'react';

import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/spinner';
import { ActivateLicenseDialog } from '@/features/billing/components/activate-license-dialog';
import { ActiveFlowAddon } from '@/features/billing/components/active-flow-addon';
import { AICreditUsage } from '@/features/billing/components/ai-credit-usage';
import { AiCreditsUsageTable } from '@/features/billing/components/ai-credits-usage-table';
import { FeatureStatus } from '@/features/billing/components/features-status';
import { LicenseKey } from '@/features/billing/components/lisence-key';
import { ProjectAddon } from '@/features/billing/components/project-addon';
import { SubscriptionInfo } from '@/features/billing/components/subscription-info';
import { useManagePlanDialogStore } from '@/features/billing/components/upgrade-dialog/store';
import { UsageCards } from '@/features/billing/components/usage-cards';
import { UserSeatAddon } from '@/features/billing/components/user-seat-addon';
import {
  billingMutations,
  billingQueries,
} from '@/features/billing/lib/billing-hooks';
import { SubscriptionPlansDialog } from '@/features/subscription-plans/components/subscription-plans-dialog';
import { flagsHooks } from '@/hooks/flags-hooks';
import { platformHooks } from '@/hooks/platform-hooks';
import { ApSubscriptionStatus } from '@activepieces/ee-shared';
import { ApEdition, ApFlagId, isNil, PlanName } from '@activepieces/shared';
import { subscriptionBillingHooks } from '@/features/subscription-plans/lib/subscription-billing-hooks';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/components/ui/use-toast';
import { RefreshCw } from 'lucide-react';

export default function Billing() {
  const [isActivateLicenseKeyDialogOpen, setIsActivateLicenseKeyDialogOpen] =
    useState(false);
  const [isUpgradeDialogOpen, setIsUpgradeDialogOpen] = useState(false);
  const { platform } = platformHooks.useCurrentPlatform();
  const openDialog = useManagePlanDialogStore((state) => state.openDialog);

  const {
    data: platformPlanInfo,
    isLoading: isPlatformSubscriptionLoading,
    isError,
  } = billingQueries.usePlatformSubscription(platform.id);

  const { mutate: redirectToPortalSession } = billingMutations.usePortalLink();
  const { mutate: syncFromPlan, isPending: isSyncing } = subscriptionBillingHooks.useSyncFromPlan();
  const { mutate: updatePlatformFeatures, isPending: isUpdatingFeatures } = subscriptionBillingHooks.useUpdatePlatformFeatures();
  const queryClient = useQueryClient();

  const { data: edition } = flagsHooks.useFlag<ApEdition>(ApFlagId.EDITION);
  const status = platformPlanInfo?.plan?.stripeSubscriptionStatus;
  const isSubscriptionActive = [ApSubscriptionStatus.ACTIVE].includes(
    status as ApSubscriptionStatus,
  );
  const isBusinessPlan = platformPlanInfo?.plan.plan === PlanName.BUSINESS;
  const isPlus = platformPlanInfo?.plan.plan === PlanName.PLUS;
  const isEnterprise =
    !isNil(platformPlanInfo?.plan.licenseKey) ||
    platformPlanInfo?.plan.plan === PlanName.ENTERPRISE ||
    edition === ApEdition.ENTERPRISE;

  if (isPlatformSubscriptionLoading || isNil(platformPlanInfo)) {
    return (
      <article className="h-full flex items-center justify-center w-full">
        <LoadingSpinner />
      </article>
    );
  }

  if (isError) {
    return (
      <article className="h-full flex items-center justify-center w-full">
        {t('Failed to load billing information')}
      </article>
    );
  }

  return (
    <>
      <DashboardPageHeader
        title={t('Billing')}
        description={t('Manage billing, usage and limits')}
        beta={true}
      >
        <div className="flex items-center gap-2">
          {isEnterprise ? (
            <Button
              variant="default"
              onClick={() => setIsActivateLicenseKeyDialogOpen(true)}
            >
              <Zap className="w-4 h-4" />
              {platform.plan.licenseKey
                ? t('Update License')
                : t('Activate License')}
            </Button>
          ) : (
            isSubscriptionActive && (
              <Button
                variant="outline"
                onClick={() => redirectToPortalSession()}
              >
                {t('Access Billing Portal')}
              </Button>
            )
          )}
          {!isEnterprise && (
            <>
              {edition === ApEdition.COMMUNITY && (
                <>
                  <Button
                    variant="outline"
                    onClick={() => {
                      syncFromPlan(undefined, {
                        onSuccess: (data) => {
                          toast({
                            title: t('Success'),
                            description: data.message || t('Subscription synced successfully'),
                          });
                          // Refresh platform data
                          queryClient.invalidateQueries({ queryKey: ['platform'] });
                          queryClient.invalidateQueries({ queryKey: ['platform-billing-subscription'] });
                        },
                        onError: (error: any) => {
                          toast({
                            title: t('Error'),
                            description: error?.response?.data?.error || error?.message || t('Failed to sync subscription'),
                            variant: 'destructive',
                          });
                        },
                      });
                    }}
                    disabled={isSyncing}
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
                    {t('Sync Subscription')}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      updatePlatformFeatures({ projectRolesEnabled: true, customRolesEnabled: true }, {
                        onSuccess: (data) => {
                          toast({
                            title: t('Success'),
                            description: data.message || t('Platform features updated successfully'),
                          });
                          // Refresh platform data
                          queryClient.invalidateQueries({ queryKey: ['platform'] });
                          queryClient.invalidateQueries({ queryKey: ['platform-billing-subscription'] });
                        },
                        onError: (error: any) => {
                          toast({
                            title: t('Error'),
                            description: error?.response?.data?.error || error?.message || t('Failed to update features'),
                            variant: 'destructive',
                          });
                        },
                      });
                    }}
                    disabled={isUpdatingFeatures}
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${isUpdatingFeatures ? 'animate-spin' : ''}`} />
                    {t('Enable Project Roles')}
                  </Button>
                </>
              )}
              <Button variant="default" onClick={() => {
                // In COMMUNITY edition, use our custom subscription plans dialog
                if (edition === ApEdition.COMMUNITY) {
                  setIsUpgradeDialogOpen(true);
                } else {
                  // In CLOUD edition, use the existing upgrade dialog
                  openDialog();
                }
              }}>
                {t('Upgrade Plan')}
              </Button>
            </>
          )}
        </div>
      </DashboardPageHeader>
      <section className="flex flex-col w-full gap-6">
        {!isEnterprise && <SubscriptionInfo info={platformPlanInfo} />}

        <UsageCards platformSubscription={platformPlanInfo} />

        {(isBusinessPlan || isPlus) && (
          <ActiveFlowAddon platformSubscription={platformPlanInfo} />
        )}

        {isBusinessPlan && (
          <div className="grid grid-cols-2 gap-6">
            <ProjectAddon platformSubscription={platformPlanInfo} />
            <UserSeatAddon platformSubscription={platformPlanInfo} />
          </div>
        )}

        {!isEnterprise && (
          <AICreditUsage platformSubscription={platformPlanInfo} />
        )}

        {isEnterprise && (
          <>
            <h3 className="text-lg font-semibold">{t('AI Credits')}</h3>
            <AiCreditsUsageTable />
          </>
        )}

        {isEnterprise ? (
          <LicenseKey platform={platform} />
        ) : (
          <Card>
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg border">
                    <Wand className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">
                      {t('Enabled Features')}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {t(
                        'The following features are currently enabled as part of your platform plan.',
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 p-6">
              <FeatureStatus 
                platform={{
                  ...platform,
                  plan: platformPlanInfo.plan
                }} 
              />
            </CardContent>
          </Card>
        )}
        <ActivateLicenseDialog
          isOpen={isActivateLicenseKeyDialogOpen}
          onOpenChange={setIsActivateLicenseKeyDialogOpen}
        />
        {/* Custom subscription plans dialog for COMMUNITY edition */}
        {edition === ApEdition.COMMUNITY && (
          <SubscriptionPlansDialog
            open={isUpgradeDialogOpen}
            onOpenChange={setIsUpgradeDialogOpen}
          />
        )}
      </section>
    </>
  );
}
