import { t } from 'i18next';

import { SubscriptionFeatureGuard } from '@/app/components/subscription-feature-guard';
import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { CustomBrandingPage } from '@/app/routes/custom/branding';
import { platformHooks } from '@/hooks/platform-hooks';

export const BrandingPage = () => {
  const { platform } = platformHooks.useCurrentPlatform();

  return (
    <SubscriptionFeatureGuard
      featureKey="BRANDING"
      featureEnabled={platform.plan.customAppearanceEnabled ?? false}
      lockTitle={t('Branding')}
      lockDescription={t(
        'Customize the appearance and branding of your platform',
      )}
    >
      <div className="w-full flex flex-col gap-4">
        <DashboardPageHeader
          title={t('Branding')}
          description={t(
            'Configure the appearance and SMTP settings for your platform.',
          )}
        />
        <CustomBrandingPage />
      </div>
    </SubscriptionFeatureGuard>
  );
};
