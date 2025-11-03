import { t } from 'i18next';

import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { CustomBrandingPage } from '@/app/routes/custom/branding';

export const BrandingPage = () => {
  return (
    <div className="w-full flex flex-col gap-4">
      <DashboardPageHeader
        title={t('Branding')}
        description={t(
          'Configure the appearance and SMTP settings for your platform.',
        )}
      />
      <CustomBrandingPage />
    </div>
  );
};
