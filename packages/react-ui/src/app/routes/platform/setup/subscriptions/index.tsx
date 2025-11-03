import { t } from 'i18next';
import { useState } from 'react';
import { Plus } from 'lucide-react';

import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/spinner';
import { subscriptionPlanHooks } from '@/features/subscription-plans/lib/subscription-plan-hooks';
import { SubscriptionPlansTable } from '@/features/subscription-plans/components/subscription-plans-table';
import { UpsertSubscriptionPlanDialog } from '@/features/subscription-plans/components/upsert-subscription-plan-dialog';
import { SubscriptionPlan } from '@/features/subscription-plans/lib/subscription-plan-api';

export const SubscriptionsPage = () => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | undefined>();
  const { data: plans, isLoading } = subscriptionPlanHooks.useGetAll();

  const handleCreate = () => {
    setEditingPlan(undefined);
    setDialogOpen(true);
  };

  const handleEdit = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setDialogOpen(true);
  };

  const handleClose = () => {
    setDialogOpen(false);
    setEditingPlan(undefined);
  };

  return (
    <div className="w-full flex flex-col gap-4">
      <DashboardPageHeader
        title={t('Subscription Plans')}
        description={t(
          'Define subscription plans with features and pricing. Plans will be created in Stripe automatically.',
        )}
      />

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{t('Subscription Plans')}</CardTitle>
              <CardDescription>
                {t('Manage subscription plans, features, and pricing')}
              </CardDescription>
            </div>
            <Button onClick={handleCreate} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              {t('Create Plan')}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner />
            </div>
          ) : (
            <SubscriptionPlansTable 
              plans={plans || []} 
              onEdit={handleEdit}
            />
          )}
        </CardContent>
      </Card>

      <UpsertSubscriptionPlanDialog
        open={dialogOpen}
        onOpenChange={handleClose}
        initialData={editingPlan}
        onSuccess={handleClose}
      />
    </div>
  );
};

