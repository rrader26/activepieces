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

export interface CreateCustomAuditLogRequest {
  action: string;
  resource: string;
  resourceId?: string;
  data: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface ListCustomAuditLogsRequest {
  projectId?: string;
  userId?: string;
  action?: string;
  resource?: string;
  limit?: number;
  cursor?: string;
}

export const customAuditLogApi = {
  list: (params?: ListCustomAuditLogsRequest) => {
    const queryParams = new URLSearchParams();
    if (params?.projectId) queryParams.append('projectId', params.projectId);
    if (params?.userId) queryParams.append('userId', params.userId);
    if (params?.action) queryParams.append('action', params.action);
    if (params?.resource) queryParams.append('resource', params.resource);
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.cursor) queryParams.append('cursor', params.cursor);
    
    const queryString = queryParams.toString();
    const url = queryString ? `/v1/custom-audit-logs?${queryString}` : '/v1/custom-audit-logs';
    
    return api.get<SeekPage<CustomAuditLog>>(url);
  },
  
  getById: (id: string) => {
    return api.get<CustomAuditLog>(`/v1/custom-audit-logs/${id}`);
  },
  
  create: (request: CreateCustomAuditLogRequest) => {
    return api.post<CustomAuditLog, CreateCustomAuditLogRequest>(
      '/v1/custom-audit-logs',
      request,
    );
  },
};

