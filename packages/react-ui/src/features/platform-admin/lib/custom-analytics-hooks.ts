import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useContext } from 'react';

import { customAnalyticsApi } from '@/features/platform-admin/lib/custom-analytics-api';

import { RefreshAnalyticsContext } from '../components/refresh-analytics-provider';

const queryKey = ['custom-analytics'];
export const customAnalyticsHooks = {
  useAnalytics: () => {
    const { data, isLoading } = useQuery({
      queryKey,
      queryFn: () => customAnalyticsApi.get(),
    });
    return { data, isLoading };
  },
  useRefreshAnalytics: () => {
    const queryClient = useQueryClient();
    const { setIsRefreshing } = useContext(RefreshAnalyticsContext);
    return useMutation({
      mutationFn: async () => {
        setIsRefreshing(true);
        return customAnalyticsApi.refresh();
      },
      onSuccess: (result) => {
        setIsRefreshing(false);
        queryClient.setQueryData(queryKey, result);
      },
      onError: () => {
        setIsRefreshing(false);
      },
      retry: true,
      retryDelay: 1000,
    });
  },
};

