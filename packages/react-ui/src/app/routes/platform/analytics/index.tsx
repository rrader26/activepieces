import dayjs from 'dayjs';
import { t } from 'i18next';
import { RefreshCcwIcon } from 'lucide-react';
import { useContext } from 'react';
import { useEffectOnce } from 'react-use';

import { SubscriptionFeatureGuard } from '@/app/components/subscription-feature-guard';
import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Metrics } from '@/features/platform-admin/components/metrics';
import { RefreshAnalyticsContext } from '@/features/platform-admin/components/refresh-analytics-provider';
import { Reports } from '@/features/platform-admin/components/reports';
import { TaskUsage } from '@/features/platform-admin/components/task-usage';
import { customAnalyticsHooks } from '@/features/platform-admin/lib/custom-analytics-hooks';
import { platformHooks } from '@/hooks/platform-hooks';

const REPORT_TTL_MS = 1000 * 60 * 60 * 24;

export default function AnalyticsPage() {
  const { platform } = platformHooks.useCurrentPlatform();
  const { data, isLoading } = customAnalyticsHooks.useAnalytics();
  const showRefreshButton = !isLoading;

  const { mutate: refreshAnalytics } =
    customAnalyticsHooks.useRefreshAnalytics();
  const { isRefreshing } = useContext(RefreshAnalyticsContext);

  useEffectOnce(() => {
    // Optionally refresh on mount if data is stale
    const hasAnalyticsExpired = data?.updated
      ? dayjs(data.updated)
          .add(REPORT_TTL_MS, 'ms')
          .isBefore(dayjs())
      : true;
    if (hasAnalyticsExpired && !isRefreshing) {
      refreshAnalytics();
    }
  });

  return (
    <SubscriptionFeatureGuard
      featureKey="ANALYTICS"
      featureEnabled={platform.plan.analyticsEnabled ?? false}
      lockTitle={t('Analytics')}
      lockDescription={t('View detailed analytics and reports for your platform')}
    >
      <div className="flex flex-col gap-6 w-full">
        <DashboardPageHeader
          title={t('Analytics')}
          description={
            <span>
              {data?.updated ? (
                <>
                  {t('Last updated')}:{' '}
                  {dayjs(data.updated).format('MMM DD, hh:mm A')} —{' '}
                  {t('Analytics refresh automatically every day')}
                </>
              ) : (
                t('Loading analytics...')
              )}
            </span>
          }
        >
          {showRefreshButton && (
            <Button
              onClick={() => {
                refreshAnalytics();
              }}
              loading={isRefreshing}
              disabled={isRefreshing}
            >
              <RefreshCcwIcon className="w-4 h-4" />
              {t('Refresh')}
            </Button>
          )}
        </DashboardPageHeader>
        <Metrics report={isLoading ? undefined : data} />
        <Separator />
        <TaskUsage report={isLoading ? undefined : data} />
        <Separator />
        <Separator />
        <Reports report={isLoading ? undefined : data} />
      </div>
    </SubscriptionFeatureGuard>
  );
}
