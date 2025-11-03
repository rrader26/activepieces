import { api } from '@/lib/api';
import { SeekPage } from '@activepieces/shared';

export interface CustomAuditLog {
  id: string;
  created: string;
  action: string;
  resource: string;
  resourceId?: string;
  userId?: string;
  userEmail?: string;
  projectId?: string;
  projectDisplayName?: string;
  platformId: string;
  ip?: string;
  userAgent?: string;
  data: Record<string, any>;
  metadata: Record<string, any>;
}

export interface ListCustomAuditLogsRequest {
  projectId?: string;
  userId?: string;
  action?: string;
  resource?: string;
  limit?: number;
  cursor?: string;
  createdBefore?: string;
  createdAfter?: string;
}

export const customAuditLogApi = {
  list(request?: ListCustomAuditLogsRequest): Promise<SeekPage<CustomAuditLog>> {
    return api.get<SeekPage<CustomAuditLog>>('/v1/audit-events', request ?? {});
  },
  
  get(id: string): Promise<CustomAuditLog> {
    return api.get<CustomAuditLog>(`/v1/audit-events/${id}`);
  },
};

