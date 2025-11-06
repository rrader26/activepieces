import { useQuery } from '@tanstack/react-query';
import { customAuditLogApi, ListCustomAuditLogsRequest } from './custom-audit-log-api';

export const customAuditLogHooks = {
  queryKey: ['custom-audit-logs'],
  
  useList: (request?: ListCustomAuditLogsRequest) => {
    return useQuery({
      queryKey: [...customAuditLogHooks.queryKey, 'list', request],
      queryFn: () => customAuditLogApi.list(request),
      staleTime: 0,
      gcTime: 0,
    });
  },
  
  useGet: (id: string) => {
    return useQuery({
      queryKey: [...customAuditLogHooks.queryKey, id],
      queryFn: () => customAuditLogApi.get(id),
      enabled: !!id,
    });
  },
};

