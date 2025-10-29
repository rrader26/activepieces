import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ColumnDef } from '@tanstack/react-table';
import { t } from 'i18next';
import { 
  Activity, 
  Filter, 
  Search, 
  Download, 
  Eye,
  Calendar,
  User,
  Globe
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTable, RowDataWithActions } from '@/components/ui/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { customAuditLogHooks } from '@/features/custom-audit-logs/lib/custom-audit-log-hooks';
import { CustomAuditLog } from '@/features/custom-audit-logs/lib/custom-audit-log-api';
import { formatUtils } from '@/lib/utils';
import { CustomAuditLogDetailsDialog } from '@/features/custom-audit-logs/components/custom-audit-log-details-dialog';

const CustomAuditLogsPage = () => {
  const [filters, setFilters] = useState({
    action: '',
    resource: '',
    userId: '',
    projectId: '',
  });
  const [selectedLog, setSelectedLog] = useState<CustomAuditLog | null>(null);

  const { data, isLoading, refetch } = customAuditLogHooks.useList({
    ...filters,
    limit: 50,
  });

  const columns: ColumnDef<RowDataWithActions<CustomAuditLog>>[] = [
    {
      accessorKey: 'action',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Action')} />
      ),
      cell: ({ row }) => {
        const action = row.original.action;
        return (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {action}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: 'resource',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Resource')} />
      ),
      cell: ({ row }) => {
        return (
          <div className="text-left font-medium">
            {row.original.resource}
          </div>
        );
      },
    },
    {
      accessorKey: 'userEmail',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('User')} />
      ),
      cell: ({ row }) => {
        const userEmail = row.original.userEmail;
        return (
          <div className="text-left">
            {userEmail ? (
              <div className="flex items-center gap-2">
                <User className="size-4 text-muted-foreground" />
                <span className="text-sm">{userEmail}</span>
              </div>
            ) : (
              <span className="text-muted-foreground text-sm">{t('System')}</span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'projectDisplayName',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Project')} />
      ),
      cell: ({ row }) => {
        const projectName = row.original.projectDisplayName;
        return (
          <div className="text-left">
            {projectName ? (
              <span className="text-sm">{projectName}</span>
            ) : (
              <span className="text-muted-foreground text-sm">{t('N/A')}</span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'created',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Date')} />
      ),
      cell: ({ row }) => {
        return (
          <div className="text-left">
            <div className="flex items-center gap-2">
              <Calendar className="size-4 text-muted-foreground" />
              <span className="text-sm">
                {formatUtils.formatDate(new Date(row.original.created))}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'ip',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('IP Address')} />
      ),
      cell: ({ row }) => {
        const ip = row.original.ip;
        return (
          <div className="text-left">
            {ip ? (
              <div className="flex items-center gap-2">
                <Globe className="size-4 text-muted-foreground" />
                <span className="text-sm font-mono">{ip}</span>
              </div>
            ) : (
              <span className="text-muted-foreground text-sm">{t('N/A')}</span>
            )}
          </div>
        );
      },
    },
    {
      id: 'actions',
      cell: ({ row }) => (
        <div className="flex items-end justify-end gap-2">
          <Button
            variant="ghost"
            className="size-8 p-0"
            onClick={() => setSelectedLog(row.original)}
            title={t('View Details')}
          >
            <Eye className="size-4" />
          </Button>
        </div>
      ),
    },
  ];

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      action: '',
      resource: '',
      userId: '',
      projectId: '',
    });
  };

  return (
    <div className="flex-col w-full">
      <DashboardPageHeader
        title={t('Custom Audit Logs')}
        description={t(
          'Monitor and track all system activities and user actions across your platform.',
        )}
      >
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="flex items-center gap-2"
          >
            <Search className="size-4" />
            {t('Refresh')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Download className="size-4" />
            {t('Export')}
          </Button>
        </div>
      </DashboardPageHeader>

      {/* Filters */}
      <div className="mb-6 p-4 border rounded-lg bg-card">
        <div className="flex items-center gap-4 mb-4">
          <Filter className="size-4 text-muted-foreground" />
          <span className="text-sm font-medium">{t('Filters')}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="ml-auto"
          >
            {t('Clear All')}
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="text-sm font-medium mb-2 block">{t('Action')}</label>
            <Input
              placeholder={t('Filter by action...')}
              value={filters.action}
              onChange={(e) => handleFilterChange('action', e.target.value)}
            />
          </div>
          
          <div>
            <label className="text-sm font-medium mb-2 block">{t('Resource')}</label>
            <Input
              placeholder={t('Filter by resource...')}
              value={filters.resource}
              onChange={(e) => handleFilterChange('resource', e.target.value)}
            />
          </div>
          
          <div>
            <label className="text-sm font-medium mb-2 block">{t('User Email')}</label>
            <Input
              placeholder={t('Filter by user...')}
              value={filters.userId}
              onChange={(e) => handleFilterChange('userId', e.target.value)}
            />
          </div>
          
          <div>
            <label className="text-sm font-medium mb-2 block">{t('Project')}</label>
            <Input
              placeholder={t('Filter by project...')}
              value={filters.projectId}
              onChange={(e) => handleFilterChange('projectId', e.target.value)}
            />
          </div>
        </div>
      </div>

      <DataTable
        emptyStateTextTitle={t('No audit logs found')}
        emptyStateTextDescription={t(
          'No audit logs match your current filters. Try adjusting your search criteria.',
        )}
        emptyStateIcon={<Activity className="size-14" />}
        columns={columns}
        page={{ data: data || [], next: null, previous: null }}
        isLoading={isLoading}
      />

      {selectedLog && (
        <CustomAuditLogDetailsDialog
          auditLog={selectedLog}
          open={!!selectedLog}
          onClose={() => setSelectedLog(null)}
        />
      )}
    </div>
  );
};

CustomAuditLogsPage.displayName = 'CustomAuditLogsPage';
export { CustomAuditLogsPage };
