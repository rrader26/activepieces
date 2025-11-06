import React from 'react';

import { useIsSystemAdmin } from '@/hooks/authorization-hooks';
import { platformHooks } from '@/hooks/platform-hooks';
import LockedFeatureGuard from './locked-feature-guard';

type SubscriptionFeatureGuardProps = {
  children: React.ReactNode;
  featureKey: string;
  featureEnabled: boolean;
  lockTitle: string;
  lockDescription: string;
  lockVideoUrl?: string;
};

/**
 * Guards a feature based on subscription plan.
 * System Admins always have access regardless of subscription.
 * Other users need the feature to be enabled in their subscription plan.
 */
export const SubscriptionFeatureGuard = ({
  children,
  featureKey,
  featureEnabled,
  lockTitle,
  lockDescription,
  lockVideoUrl,
}: SubscriptionFeatureGuardProps) => {
  const isSystemAdmin = useIsSystemAdmin();

  // System Admins always have access
  if (isSystemAdmin) {
    return <>{children}</>;
  }

  // For non-system admins, check subscription feature
  return (
    <LockedFeatureGuard
      featureKey={featureKey as any}
      locked={!featureEnabled}
      lockTitle={lockTitle}
      lockDescription={lockDescription}
      lockVideoUrl={lockVideoUrl}
    >
      {children}
    </LockedFeatureGuard>
  );
};

type SystemAdminGuardProps = {
  children: React.ReactNode;
  fallback?: React.ReactNode;
};

/**
 * Guards a feature to System Admins only.
 * Shows fallback content or nothing if user is not a System Admin.
 */
export const SystemAdminGuard = ({
  children,
  fallback = null,
}: SystemAdminGuardProps) => {
  const isSystemAdmin = useIsSystemAdmin();

  if (isSystemAdmin) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
};

