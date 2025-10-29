import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customAuditLogApi, CreateCustomAuditLogRequest, CustomAuditLog, ListCustomAuditLogsRequest } from './custom-audit-log-api';
import { toast } from '@/components/ui/use-toast';
import { t } from 'i18next';

export const customAuditLogHooks = {
  useList: (params?: ListCustomAuditLogsRequest) => {
    return useQuery<CustomAuditLog[], Error>({
      queryKey: ['custom-audit-logs', params],
      queryFn: async () => {
        const res = await customAuditLogApi.list(params);
        return res.data;
      },
    });
  },
  
  useGetById: (id: string) => {
    return useQuery<CustomAuditLog, Error>({
      queryKey: ['custom-audit-logs', id],
      queryFn: () => customAuditLogApi.getById(id),
      enabled: !!id,
    });
  },
  
  useCreate: () => {
    const queryClient = useQueryClient();
    return useMutation<CustomAuditLog, Error, CreateCustomAuditLogRequest>({
      mutationFn: (request: CreateCustomAuditLogRequest) =>
        customAuditLogApi.create(request),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['custom-audit-logs'] });
        toast({
          title: t('Success'),
          description: t('Audit log created successfully.'),
        });
      },
      onError: (error) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: t('Failed to create audit log.'),
          variant: 'destructive',
        });
      },
    });
  },
};

