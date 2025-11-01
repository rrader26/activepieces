import { t } from 'i18next';
import { Wand, Zap } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/use-toast';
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
import { SubscriptionPlansDialog } from '@/features/subscription-plans/components/subscription-plans-dialog';
import { SubscriptionManagement } from '@/features/subscription-plans/components/subscription-management';
import { subscriptionBillingHooks } from '@/features/subscription-plans/lib/subscription-billing-hooks';
import {
  billingMutations,
  billingQueries,
} from '@/features/billing/lib/billing-hooks';
import { flagsHooks } from '@/hooks/flags-hooks';
import { platformHooks } from '@/hooks/platform-hooks';
import { PlanName } from '@activepieces/ee-shared';
import { SubscriptionStatus } from '@/features/subscription-plans/lib/subscription-types';
import { ApEdition, ApFlagId, isNil, PlatformBillingInformation } from '@activepieces/shared';

export default function Billing() {
  const [isActivateLicenseKeyDialogOpen, setIsActivateLicenseKeyDialogOpen] =
    useState(false);
  const [isSubscriptionPlansDialogOpen, setIsSubscriptionPlansDialogOpen] = useState(false);
  const { platform } = platformHooks.useCurrentPlatform();
  const openDialog = useManagePlanDialogStore((state) => state.openDialog);
  const navigate = useNavigate();

  const {
    data: platformPlanInfo,
    isLoading: isPlatformSubscriptionLoading,
    isError,
    error,
    refetch: refetchBillingInfo,
  } = billingQueries.usePlatformSubscription(platform.id);

  // Helper to create default PlatformPlan with all required fields
  const createDefaultPlan = (platformId: string): PlatformBillingInformation['plan'] => ({
    id: '',
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
    platformId,
    plan: undefined,
    tasksLimit: undefined,
    includedAiCredits: 200,
    aiCreditsOverageLimit: undefined,
    aiCreditsOverageState: undefined,
    // Feature flags - default to false for free tier
    environmentsEnabled: false,
    analyticsEnabled: false,
    showPoweredBy: true,
    auditLogEnabled: false,
    managePiecesEnabled: false,
    manageTemplatesEnabled: false,
    customAppearanceEnabled: false,
    customDomainsEnabled: false,
    globalConnectionsEnabled: false,
    customRolesEnabled: false,
    apiKeysEnabled: false,
    ssoEnabled: false,
    tablesEnabled: false,
    todosEnabled: false,
    agentsEnabled: false,
    mcpsEnabled: false,
    embeddingEnabled: false, // Deprecated but still in type
    manageProjectsEnabled: false, // Deprecated but still in type
    projectRolesEnabled: false, // Deprecated but still in type
    eligibleForTrial: null,
    licenseKey: undefined,
    licenseExpiresAt: undefined,
    stripeCustomerId: undefined,
    stripeSubscriptionId: undefined,
    stripeSubscriptionStatus: undefined,
    stripeSubscriptionStartDate: undefined,
    stripeSubscriptionEndDate: undefined,
    stripeSubscriptionCancelDate: undefined,
    stripePaymentMethod: undefined,
    stripeBillingCycle: 'month', // Default to 'month' as required string
    userSeatsLimit: null,
    projectsLimit: null,
    tablesLimit: null,
    mcpLimit: null,
    activeFlowsLimit: null,
    agentsLimit: null,
  });

  // If the platform-billing endpoint doesn't exist (404), create a minimal plan info
  const effectivePlanInfo = platformPlanInfo || (error && (error as any)?.response?.status === 404 
    ? {
        plan: createDefaultPlan(platform.id),
        usage: {
          tasks: 0,
          aiCredits: 0,
          activeFlows: 0,
          mcps: 0,
          projects: 0,
          seats: 0,
          tables: 0,
          agents: 0,
        },
        nextBillingAmount: 0,
        nextBillingDate: Math.floor(Date.now() / 1000),
        cancelAt: undefined,
      }
    : null);
  
  // Use effective plan info (either from API or fallback)
  const planInfo: PlatformBillingInformation = effectivePlanInfo || {
    plan: createDefaultPlan(platform.id),
    usage: {
      tasks: 0,
      aiCredits: 0,
      activeFlows: 0,
      mcps: 0,
      projects: 0,
      seats: 0,
      tables: 0,
      agents: 0,
    },
    nextBillingAmount: 0,
    nextBillingDate: Math.floor(Date.now() / 1000),
    cancelAt: undefined,
  };

  const { mutate: startBusinessTrial, isPending: startingBusinessTrial } =
    billingMutations.useStartTrial();

  const { mutate: redirectToPortalSession } = billingMutations.usePortalLink();
  const { mutate: redirectToCustomPortalSession } = subscriptionBillingHooks.useCreatePortal();
  const { mutate: syncSubscription, isPending: isSyncing } = subscriptionBillingHooks.useSyncSubscription();

  const { data: edition } = flagsHooks.useFlag<ApEdition>(ApFlagId.EDITION);
  const status = planInfo?.plan?.stripeSubscriptionStatus;
  const isSubscriptionActive = [
    SubscriptionStatus.ACTIVE,
    SubscriptionStatus.TRIALING,
  ].includes(status as SubscriptionStatus);
  const isBusinessPlan = planInfo?.plan.plan === PlanName.BUSINESS;
  const isPlus = planInfo?.plan.plan === PlanName.PLUS;
  const isTrial = status === SubscriptionStatus.TRIALING;
  const isEnterprise =
    !isNil((planInfo?.plan as any)?.licenseKey) ||
    planInfo?.plan.plan === PlanName.ENTERPRISE ||
    edition === ApEdition.ENTERPRISE;

  const handleStartBusinessTrial = () => {
    startBusinessTrial(
      { plan: PlanName.BUSINESS },
      {
        onSuccess: () => {
          navigate('/platform/setup/billing/success');
          toast({
            title: t('Success'),
            description: t('Business trial started successfully'),
          });
        },
        onError: () => {
          navigate(`/platform/setup/billing/error`);
        },
      },
    );
  };

  if (isPlatformSubscriptionLoading || (isNil(effectivePlanInfo) && !error)) {
    return (
      <article className="h-full flex items-center justify-center w-full">
        <LoadingSpinner />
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
          {planInfo.plan.eligibleForTrial === PlanName.BUSINESS && (
            <Button
              variant="outline"
              onClick={handleStartBusinessTrial}
              disabled={startingBusinessTrial}
            >
              {startingBusinessTrial && <LoadingSpinner className="size-4" />}
              {t('Start Business Trial')}
            </Button>
          )}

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
                onClick={() => {
                  // Try custom subscription portal first, fallback to default
                  redirectToCustomPortalSession(undefined, {
                    onSuccess: (url) => {
                      window.open(url, '_blank');
                    },
                    onError: () => {
                      // Fallback to default portal
                      redirectToPortalSession();
                    },
                  });
                }}
              >
                {t('Access Billing Portal')}
              </Button>
            )
          )}
          {!isEnterprise && (
            <>
              <Button 
                variant="outline" 
                onClick={() => {
                  syncSubscription(undefined, {
                    onSuccess: (result) => {
                      toast({
                        title: result.success ? t('Success') : t('Info'),
                        description: result.message,
                        variant: result.success ? 'default' : 'destructive',
                      });
                      // Refetch billing info after sync if successful
                      if (result.success) {
                        refetchBillingInfo();
                      }
                    },
                    onError: (error: any) => {
                      const errorMessage = error?.response?.data?.error 
                        || error?.response?.data?.message
                        || error?.message 
                        || t('Failed to sync subscription');
                      toast({
                        title: t('Error'),
                        description: errorMessage,
                        variant: 'destructive',
                      });
                    },
                  });
                }}
                disabled={isSyncing}
              >
                {isSyncing && <LoadingSpinner className="size-4 mr-2" />}
                {t('Sync Subscription')}
              </Button>
              <Button variant="default" onClick={() => setIsSubscriptionPlansDialogOpen(true)}>
                {t('Upgrade Plan')}
              </Button>
            </>
          )}
        </div>
      </DashboardPageHeader>
      <section className="flex flex-col w-full gap-6">
        {/* Custom Subscription Management - Show if user has active subscription */}
        {!isEnterprise && isSubscriptionActive && (
          <SubscriptionManagement platformPlanInfo={planInfo} />
        )}

        {/* Standard Subscription Info */}
        {!isEnterprise && planInfo && <SubscriptionInfo info={planInfo} />}

        {planInfo && <UsageCards platformSubscription={planInfo} />}

        {planInfo && (isBusinessPlan || isPlus) && !isTrial && (
          <ActiveFlowAddon platformSubscription={planInfo} />
        )}

        {planInfo && isBusinessPlan && !isTrial && (
          <div className="grid grid-cols-2 gap-6">
            <ProjectAddon platformSubscription={planInfo} />
            <UserSeatAddon platformSubscription={planInfo} />
          </div>
        )}

        {planInfo && !isEnterprise && (
          <AICreditUsage platformSubscription={planInfo} />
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
              <FeatureStatus platformPlan={planInfo.plan} />
            </CardContent>
          </Card>
        )}
        <ActivateLicenseDialog
          isOpen={isActivateLicenseKeyDialogOpen}
          onOpenChange={setIsActivateLicenseKeyDialogOpen}
        />
        <SubscriptionPlansDialog
          open={isSubscriptionPlansDialogOpen}
          onOpenChange={setIsSubscriptionPlansDialogOpen}
        />
      </section>
    </>
  );
}
