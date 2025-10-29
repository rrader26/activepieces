import { t } from 'i18next';
import { 
  Calendar, 
  User, 
  Globe, 
  Activity, 
  FileText,
  X
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CustomAuditLog } from '@/features/custom-audit-logs/lib/custom-audit-log-api';
import { formatUtils } from '@/lib/utils';

interface CustomAuditLogDetailsDialogProps {
  auditLog: CustomAuditLog;
  open: boolean;
  onClose: () => void;
}

export const CustomAuditLogDetailsDialog = ({
  auditLog,
  open,
  onClose,
}: CustomAuditLogDetailsDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Activity className="size-5" />
            {t('Audit Log Details')}
          </DialogTitle>
          <DialogDescription>
            {t('Detailed information about this audit log entry.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <FileText className="size-4" />
              {t('Basic Information')}
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">
                  {t('Action')}
                </label>
                <div className="mt-1">
                  <Badge variant="outline">{auditLog.action}</Badge>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-muted-foreground">
                  {t('Resource')}
                </label>
                <div className="mt-1 text-sm">{auditLog.resource}</div>
              </div>
              
              {auditLog.resourceId && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('Resource ID')}
                  </label>
                  <div className="mt-1 text-sm font-mono">{auditLog.resourceId}</div>
                </div>
              )}
              
              <div>
                <label className="text-sm font-medium text-muted-foreground">
                  {t('Created')}
                </label>
                <div className="mt-1 flex items-center gap-2 text-sm">
                  <Calendar className="size-4" />
                  {formatUtils.formatDate(new Date(auditLog.created))}
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* User Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <User className="size-4" />
              {t('User Information')}
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              {auditLog.userEmail && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('User Email')}
                  </label>
                  <div className="mt-1 text-sm">{auditLog.userEmail}</div>
                </div>
              )}
              
              {auditLog.userId && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('User ID')}
                  </label>
                  <div className="mt-1 text-sm font-mono">{auditLog.userId}</div>
                </div>
              )}
              
              {auditLog.projectDisplayName && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('Project')}
                  </label>
                  <div className="mt-1 text-sm">{auditLog.projectDisplayName}</div>
                </div>
              )}
              
              {auditLog.projectId && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('Project ID')}
                  </label>
                  <div className="mt-1 text-sm font-mono">{auditLog.projectId}</div>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Network Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Globe className="size-4" />
              {t('Network Information')}
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              {auditLog.ip && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('IP Address')}
                  </label>
                  <div className="mt-1 text-sm font-mono">{auditLog.ip}</div>
                </div>
              )}
              
              {auditLog.userAgent && (
                <div className="col-span-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('User Agent')}
                  </label>
                  <div className="mt-1 text-sm break-all">{auditLog.userAgent}</div>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Data */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">{t('Event Data')}</h3>
            <div className="bg-muted p-4 rounded-lg">
              <pre className="text-sm overflow-x-auto">
                {JSON.stringify(auditLog.data, null, 2)}
              </pre>
            </div>
          </div>

          {/* Metadata */}
          {Object.keys(auditLog.metadata).length > 0 && (
            <>
              <Separator />
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">{t('Metadata')}</h3>
                <div className="bg-muted p-4 rounded-lg">
                  <pre className="text-sm overflow-x-auto">
                    {JSON.stringify(auditLog.metadata, null, 2)}
                  </pre>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end pt-4">
          <Button onClick={onClose}>
            {t('Close')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

