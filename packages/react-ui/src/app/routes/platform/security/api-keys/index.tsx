import { ColumnDef } from '@tanstack/react-table';
import { t } from 'i18next';
import { Key, Plus, Trash } from 'lucide-react';

import { SubscriptionFeatureGuard } from '@/app/components/subscription-feature-guard';
import { NewApiKeyDialog } from '@/app/routes/platform/security/api-keys/new-api-key-dialog';
import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { ConfirmationDeleteDialog } from '@/components/delete-dialog';
import { Button } from '@/components/ui/button';
import { DataTable, RowDataWithActions } from '@/components/ui/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import { INTERNAL_ERROR_TOAST, toast } from '@/components/ui/use-toast';
import { customApiKeyHooks } from '@/features/custom-api-keys/lib/custom-api-key-hooks';
import { CustomApiKey } from '@/features/custom-api-keys/lib/custom-api-key-api';
import { platformHooks } from '@/hooks/platform-hooks';
import { formatUtils } from '@/lib/utils';

const ApiKeysPage = () => {
  const { data, isLoading, refetch } = customApiKeyHooks.useList();
  const deleteMutation = customApiKeyHooks.useDelete();

  const columns: ColumnDef<RowDataWithActions<CustomApiKey>>[] = [
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Name')} />
      ),
      cell: ({ row }) => {
        return <div className="text-left">{row.original.name}</div>;
      },
    },
    {
      accessorKey: 'keyPrefix',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Key')} />
      ),
      cell: ({ row }) => {
        return <div className="text-left font-mono text-sm">{row.original.keyPrefix}</div>;
      },
    },
    {
      accessorKey: 'created',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Created')} />
      ),
      cell: ({ row }) => {
        return (
          <div className="text-left">
            {formatUtils.formatDate(new Date(row.original.created))}
          </div>
        );
      },
    },
    {
      accessorKey: 'lastUsedAt',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Last Used')} />
      ),
      cell: ({ row }) => {
        return (
          <div className="text-left">
            {row.original.lastUsedAt
              ? formatUtils.formatDate(new Date(row.original.lastUsedAt))
              : t('Never')}
          </div>
        );
      },
    },
  ];

  const { platform } = platformHooks.useCurrentPlatform();

  return (
    <SubscriptionFeatureGuard
      featureKey="API_KEYS"
      featureEnabled={platform.plan.apiKeysEnabled ?? false}
      lockTitle={t('API Keys')}
      lockDescription={t('Create and manage API keys for programmatic access')}
    >
      <div className="flex-col w-full">
        <DashboardPageHeader
          title={t('API Keys')}
          description={t('Manage API keys')}
        >
          <NewApiKeyDialog
            onCreate={() => {
              refetch();
            }}
          >
            <Button
              size="sm"
              className="flex items-center justify-center gap-2"
            >
              <Plus className="size-4" />
              {t('New API Key')}
            </Button>
          </NewApiKeyDialog>
        </DashboardPageHeader>
        <DataTable
          emptyStateTextTitle={t('No API keys found')}
          emptyStateTextDescription={t(
            'Start by creating an API key to communicate with Activepieces APIs',
          )}
          emptyStateIcon={<Key className="size-14" />}
          page={data}
          isLoading={isLoading}
          columns={columns}
          actions={[
          (row) => {
            return (
              <div className="flex items-end justify-end">
                <ConfirmationDeleteDialog
                  title={t('Delete API Key')}
                  message={t('Are you sure you want to delete this API key?')}
                  entityName={t('API Key')}
                  mutationFn={async () => {
                    await deleteMutation.mutateAsync(row.id);
                    refetch();
                  }}
                  onError={() => {
                    toast(INTERNAL_ERROR_TOAST);
                  }}
                >
                  <Button variant="ghost" className="size-8 p-0">
                    <Trash className="size-4 text-destructive" />
                  </Button>
                </ConfirmationDeleteDialog>
              </div>
            );
          },
        ]}
      />
      </div>
    </SubscriptionFeatureGuard>
  );
};

ApiKeysPage.displayName = 'ApiKeysPage';
export { ApiKeysPage };
