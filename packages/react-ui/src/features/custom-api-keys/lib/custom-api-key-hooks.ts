import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customApiKeyApi, CreateCustomApiKeyRequest } from './custom-api-key-api';
import { toast } from '@/components/ui/use-toast';
import { t } from 'i18next';

export const customApiKeyHooks = {
  queryKey: ['custom-api-keys'],
  useList: () => {
    return useQuery({
      queryKey: customApiKeyHooks.queryKey,
      queryFn: () => customApiKeyApi.list(),
      staleTime: 30 * 1000, // 30 seconds
    });
  },
  useCreate: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (request: CreateCustomApiKeyRequest) =>
        customApiKeyApi.create(request),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: customApiKeyHooks.queryKey });
        toast({
          title: t('Success'),
          description: t('API key created successfully.'),
        });
      },
      onError: (error) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: t('Failed to create API key.'),
          variant: 'destructive',
        });
      },
    });
  },
  useDelete: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (id: string) => customApiKeyApi.delete(id),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: customApiKeyHooks.queryKey });
        toast({
          title: t('Success'),
          description: t('API key deleted successfully.'),
        });
      },
      onError: (error) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: t('Failed to delete API key.'),
          variant: 'destructive',
        });
      },
    });
  },
  useToggleStatus: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (id: string) => customApiKeyApi.toggleStatus(id),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: customApiKeyHooks.queryKey });
        toast({
          title: t('Success'),
          description: t('API key status updated.'),
        });
      },
      onError: (error) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: t('Failed to update API key status.'),
          variant: 'destructive',
        });
      },
    });
  },
};

