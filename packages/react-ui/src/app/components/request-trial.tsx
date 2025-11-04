import { t } from 'i18next';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { useManagePlanDialogStore } from '@/features/billing/components/upgrade-dialog/store';
import { flagsHooks } from '@/hooks/flags-hooks';
import { ApEdition, ApFlagId } from '@activepieces/shared';

export type FeatureKey =
  | 'PROJECTS'
  | 'BRANDING'
  | 'PIECES'
  | 'TEMPLATES'
  | 'TEAM'
  | 'GLOBAL_CONNECTIONS'
  | 'USERS'
  | 'API'
  | 'SSO'
  | 'AUDIT_LOGS'
  | 'ENVIRONMENT'
  | 'ISSUES'
  | 'ANALYTICS'
  | 'ALERTS'
  | 'ENTERPRISE_PIECES'
  | 'UNIVERSAL_AI'
  | 'SIGNING_KEYS'
  | 'CUSTOM_ROLES'
  | 'AGENTS'
  | 'TABLES'
  | 'TODOS'
  | 'MCPS';

type RequestTrialProps = {
  featureKey: FeatureKey;
  customButton?: React.ReactNode;
  buttonVariant?: 'default' | 'outline-primary';
};

export const RequestTrial = ({
  featureKey,
  buttonVariant = 'default',
}: RequestTrialProps) => {
  const openDialog = useManagePlanDialogStore((state) => state.openDialog);
  const { data: edition } = flagsHooks.useFlag(ApFlagId.EDITION);
  const selfHosted = edition !== ApEdition.CLOUD;

  // For COMMUNITY edition (self-hosted), link to billing page
  // For CLOUD edition, open the upgrade dialog
  if (selfHosted) {
    return (
      <Button variant={buttonVariant} asChild>
        <Link to="/platform/setup/billing">
          {t('Upgrade Subscription')}
        </Link>
      </Button>
    );
  }

  return (
    <Button variant={buttonVariant} onClick={() => openDialog()}>
      {t('Upgrade Subscription')}
    </Button>
  );
};
