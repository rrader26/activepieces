import { useQuery } from '@tanstack/react-query';
import { t } from 'i18next';
import {
  CheckIcon,
  Folder,
  History,
  Key,
  Link2,
  Logs,
  Users,
  Wand,
  Workflow,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';

import { SubscriptionFeatureGuard } from '@/app/components/subscription-feature-guard';
import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import {
  CURSOR_QUERY_PARAM,
  DataTable,
  DataTableFilters,
  LIMIT_QUERY_PARAM,
} from '@/components/ui/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { customAuditLogHooks } from '@/features/custom-audit-logs/lib/custom-audit-log-hooks';
import { CustomAuditLog } from '@/features/custom-audit-logs/lib/custom-audit-log-api';
import { CustomAuditEventName } from '@/features/custom-audit-logs/lib/custom-audit-log-types';
import { platformUserHooks } from '@/hooks/platform-user-hooks';
import { platformHooks } from '@/hooks/platform-hooks';
import { projectHooks } from '@/hooks/project-hooks';
import { formatUtils } from '@/lib/utils';
import { isNil } from '@activepieces/shared';

export default function AuditLogsPage() {
  const [searchParams] = useSearchParams();
  const { platform } = platformHooks.useCurrentPlatform();
  const { data: projects } = projectHooks.useProjects();
  const { data: users } = platformUserHooks.useUsers();

  const filters: DataTableFilters<keyof CustomAuditLog>[] = [
    {
      type: 'select',
      title: t('Action'),
      accessorKey: 'action',
      options: Object.values(CustomAuditEventName).map((action) => {
        return {
          label: formatUtils.convertEnumToHumanReadable(action),
          value: action,
        };
      }),
      icon: Wand,
    },
    {
      type: 'select',
      title: t('Performed By'),
      accessorKey: 'userId',
      options:
        users?.data?.map((user) => {
          return {
            label: user.email,
            value: user.id,
          };
        }) ?? [],
      icon: Users,
    },
    {
      type: 'select',
      title: t('Project'),
      accessorKey: 'projectId',
      options:
        projects?.map((project) => {
          return {
            label: project.displayName,
            value: project.id,
          };
        }) ?? [],
      icon: Folder,
    },
    {
      type: 'date',
      title: t('Created'),
      accessorKey: 'created',
      icon: CheckIcon,
    },
  ];

  const cursor = searchParams.get(CURSOR_QUERY_PARAM);
  const limit = searchParams.get(LIMIT_QUERY_PARAM);
  const action = searchParams.getAll('action');
  const projectId = searchParams.getAll('projectId');
  const userId = searchParams.get('userId');
  
  const listRequest = {
    cursor: cursor ?? undefined,
    limit: limit ? parseInt(limit) : undefined,
    action: action.length > 0 ? action[0] : undefined,
    projectId: projectId.length > 0 ? projectId[0] : undefined,
    userId: userId ?? undefined,
    createdBefore: searchParams.get('createdBefore') ?? undefined,
    createdAfter: searchParams.get('createdAfter') ?? undefined,
  };
  
  const { data: auditLogsData, isLoading } = customAuditLogHooks.useList(listRequest);

  return (
    <SubscriptionFeatureGuard
      featureKey="AUDIT_LOGS"
      featureEnabled={platform.plan.auditLogEnabled ?? false}
      lockTitle={t('Audit Logs')}
      lockDescription={t('Track and monitor all activities within your platform')}
    >
      <div className="flex flex-col w-full">
        <DashboardPageHeader
          description={t('Track activities done within your platform')}
          title={t('Audit Logs')}
        />
        <DataTable
        emptyStateTextTitle={t('No audit logs found')}
        emptyStateTextDescription={t(
          'Come back later when you have some activity to audit',
        )}
        emptyStateIcon={<History className="size-14" />}
        filters={filters}
        columns={[
          {
            accessorKey: 'resource',
            header: ({ column }) => (
              <DataTableColumnHeader column={column} title={t('Resource')} />
            ),
            cell: ({ row }) => {
              const icon = convertToIcon(row.original);
              if (isNil(icon?.icon)) {
                return <div className="text-left"></div>;
              }
              return (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-left flex items-center gap-2">
                      {icon.icon} {icon.tooltip}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    {icon.tooltip}
                  </TooltipContent>
                </Tooltip>
              );
            },
          },
          {
            accessorKey: 'details',
            header: ({ column }) => (
              <DataTableColumnHeader column={column} title={t('Details')} />
            ),
            cell: ({ row }) => {
              return (
                <div className="text-left">
                  {convertToDetails(row.original)}
                </div>
              );
            },
          },
          {
            accessorKey: 'userId',
            header: ({ column }) => (
              <DataTableColumnHeader
                column={column}
                title={t('Performed By')}
              />
            ),
            cell: ({ row }) => {
              return (
                <div className="text-left">{row.original.userEmail || t('N/A')}</div>
              );
            },
          },
          {
            accessorKey: 'action',
            header: ({ column }) => (
              <DataTableColumnHeader column={column} title={t('Action')} />
            ),
            cell: ({ row }) => {
              return (
                <div className="text-left">
                  {formatUtils.convertEnumToHumanReadable(
                    row.original.action,
                  )}
                </div>
              );
            },
          },
          {
            accessorKey: 'projectId',
            header: ({ column }) => (
              <DataTableColumnHeader column={column} title={t('Project')} />
            ),
            cell: ({ row }) => {
              return row.original.projectId ? (
                <Link to={`/projects/${row.original.projectId}`}>
                  <div className="text-left text-primary hover:underline">
                    {row.original.projectDisplayName || row.original.projectId}
                  </div>
                </Link>
              ) : (
                <div className="text-left">{t('N/A')}</div>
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
                <div className="text-left">
                  {formatUtils.formatDate(new Date(row.original.created))}
                </div>
              );
            },
          },
        ]}
        page={auditLogsData}
        isLoading={isLoading}
      />
      </div>
    </SubscriptionFeatureGuard>
  );
}

function convertToIcon(event: CustomAuditLog) {
  switch (event.action) {
    case CustomAuditEventName.FLOW_RUN_FINISHED:
    case CustomAuditEventName.FLOW_RUN_STARTED:
    case CustomAuditEventName.FLOW_RUN_FAILED:
    case CustomAuditEventName.FLOW_RUN_RESUMED:
      return {
        icon: <Logs className="size-4" />,
        tooltip: t('Flow Run'),
      };
    case CustomAuditEventName.FLOW_CREATED:
    case CustomAuditEventName.FLOW_DELETED:
    case CustomAuditEventName.FLOW_UPDATED:
    case CustomAuditEventName.FLOW_PUBLISHED:
    case CustomAuditEventName.FLOW_UNPUBLISHED:
      return {
        icon: <Workflow className="size-4" />,
        tooltip: t('Flow'),
      };
    case CustomAuditEventName.FOLDER_CREATED:
    case CustomAuditEventName.FOLDER_DELETED:
    case CustomAuditEventName.FOLDER_UPDATED:
      return {
        icon: <Folder className="size-4" />,
        tooltip: t('Folder'),
      };
    case CustomAuditEventName.CONNECTION_DELETED:
    case CustomAuditEventName.CONNECTION_CREATED:
    case CustomAuditEventName.CONNECTION_UPDATED:
      return {
        icon: <Link2 className="size-4" />,
        tooltip: t('Connection'),
      };
    case CustomAuditEventName.USER_SIGNED_UP:
    case CustomAuditEventName.USER_SIGNED_IN:
    case CustomAuditEventName.USER_SIGNED_OUT:
    case CustomAuditEventName.USER_PASSWORD_RESET:
    case CustomAuditEventName.USER_EMAIL_VERIFIED:
      return {
        icon: <Users className="size-4" />,
        tooltip: t('User'),
      };
    case CustomAuditEventName.API_KEY_CREATED:
    case CustomAuditEventName.API_KEY_UPDATED:
    case CustomAuditEventName.API_KEY_DELETED:
    case CustomAuditEventName.API_KEY_USED:
      return {
        icon: <Key className="size-4" />,
        tooltip: t('API Key'),
      };
    default:
      return undefined;
  }
}

function convertToDetails(event: CustomAuditLog): string {
  const resourceName = event.data?.resourceName || event.resourceId || event.resource;
  const action = formatUtils.convertEnumToHumanReadable(event.action);
  
  if (resourceName) {
    return `${action}: ${resourceName}`;
  }
  
  return action;
}
