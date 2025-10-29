import { useQuery } from '@tanstack/react-query';
import { ColumnDef } from '@tanstack/react-table';
import { t } from 'i18next';
import { Key, Plus, Trash, ToggleLeft, ToggleRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ConfirmationDeleteDialog } from '@/components/delete-dialog';
import { DataTable, RowDataWithActions } from '@/components/ui/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { Badge } from '@/components/ui/badge';
import { customApiKeyHooks } from '@/features/custom-api-keys/lib/custom-api-key-hooks';
import { CustomApiKey } from '@/features/custom-api-keys/lib/custom-api-key-api';
import { formatUtils } from '@/lib/utils';
import { CreateApiKeyDialog } from '@/features/custom-api-keys/components/create-api-key-dialog';

const CustomApiKeysPage = () => {
  const { data, isLoading, refetch } = customApiKeyHooks.useList();
  const createMutation = customApiKeyHooks.useCreate();
  const toggleMutation = customApiKeyHooks.useToggleStatus();
  const deleteMutation = customApiKeyHooks.useDelete();

  const columns: ColumnDef<RowDataWithActions<CustomApiKey>>[] = [
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Name')} />
      ),
      cell: ({ row }) => {
        return (
          <div className="flex flex-col">
            <div className="font-medium">{row.original.name}</div>
            {row.original.description && (
              <div className="text-sm text-muted-foreground">
                {row.original.description}
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'keyPrefix',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Key')} />
      ),
      cell: ({ row }) => {
        return (
          <div className="font-mono text-sm">
            ••••{row.original.keyPrefix}
          </div>
        );
      },
    },
    {
      accessorKey: 'permissions',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Permissions')} />
      ),
      cell: ({ row }) => {
        const permissions = row.original.permissions;
        return (
          <div className="flex flex-wrap gap-1">
            {permissions.map((permission) => (
              <Badge key={permission} variant="accent" className="text-xs">
                {permission}
              </Badge>
            ))}
          </div>
        );
      },
    },
    {
      accessorKey: 'isActive',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Status')} />
      ),
      cell: ({ row }) => {
        const isActive = row.original.isActive;
        return (
            <Badge variant={isActive ? 'success' : 'destructive'}>
            {isActive ? t('Active') : t('Inactive')}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'created',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Created')} />
      ),
      cell: ({ row }) => {
        return (
          <div className="text-sm">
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
        const lastUsed = row.original.lastUsedAt;
        return (
          <div className="text-sm">
            {lastUsed ? formatUtils.formatDate(new Date(lastUsed)) : t('Never')}
          </div>
        );
      },
    },
  ];

  return (
    <div className="flex-col w-full">
      <DashboardPageHeader
        title={t('Custom API Keys')}
        description={t(
          'Manage your custom API keys for programmatic access to your platform.'
        )}
      >
        <CreateApiKeyDialog onCreate={() => refetch()}>
          <Button size="sm" className="flex items-center gap-2">
            <Plus className="size-4" />
            {t('Create API Key')}
          </Button>
        </CreateApiKeyDialog>
      </DashboardPageHeader>

      <DataTable
        emptyStateTextTitle={t('No API keys found')}
        emptyStateTextDescription={t(
          'Create your first API key to get started with programmatic access.'
        )}
        emptyStateIcon={<Key className="size-14" />}
        columns={columns}
        page={data}
        isLoading={isLoading}
        actions={[
          (row) => (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  toggleMutation.mutate(row.id, {
                    onSuccess: () => refetch(),
                  });
                }}
                disabled={toggleMutation.isPending}
              >
                {row.isActive ? (
                  <ToggleRight className="size-4" />
                ) : (
                  <ToggleLeft className="size-4" />
                )}
              </Button>
              
              <ConfirmationDeleteDialog
                title={t('Delete API Key')}
                message={t(
                  'Are you sure you want to delete this API key? This action cannot be undone.'
                )}
                entityName={t('API Key')}
                mutationFn={async () => {
                  await deleteMutation.mutateAsync(row.id);
                }}
              >
                <Button variant="ghost" size="sm">
                  <Trash className="size-4 text-destructive" />
                </Button>
              </ConfirmationDeleteDialog>
            </div>
          ),
        ]}
      />
    </div>
  );
};

CustomApiKeysPage.displayName = 'CustomApiKeysPage';
export { CustomApiKeysPage };
