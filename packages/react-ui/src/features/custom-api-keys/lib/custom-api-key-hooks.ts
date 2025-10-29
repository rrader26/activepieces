import { useQuery, useMutation, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { t } from 'i18next';

import { customApiKeyApi, CreateCustomApiKeyRequest, CustomApiKey } from './custom-api-key-api';

export const customApiKeyHooks = {
  useList: () => {
    return useQuery({
      queryKey: ['custom-api-keys'],
      queryFn: () => customApiKeyApi.list(),
    });
  },

  useCreate: () => {
    return useMutation({
      mutationFn: (request: CreateCustomApiKeyRequest) => customApiKeyApi.create(request),
      onSuccess: () => {
        toast.success(t('API key created successfully'));
      },
      onError: (error) => {
        console.error('Failed to create API key:', error);
        toast.error(t('Failed to create API key'));
      },
    });
  },

  useToggleStatus: () => {
    return useMutation({
      mutationFn: (id: string) => customApiKeyApi.toggleStatus(id),
      onSuccess: () => {
        toast.success(t('API key status updated'));
      },
      onError: (error) => {
        console.error('Failed to toggle API key status:', error);
        toast.error(t('Failed to update API key status'));
      },
    });
  },

  useDelete: () => {
    return useMutation({
      mutationFn: (id: string) => customApiKeyApi.delete(id),
      onSuccess: () => {
        toast.success(t('API key deleted successfully'));
      },
      onError: (error) => {
        console.error('Failed to delete API key:', error);
        toast.error(t('Failed to delete API key'));
      },
    });
  },

  invalidateList: (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: ['custom-api-keys'] });
  },
};

