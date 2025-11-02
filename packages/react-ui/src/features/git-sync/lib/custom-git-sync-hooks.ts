import { useQuery } from '@tanstack/react-query';

import { customGitSyncApi } from './custom-git-sync-api';

export const customGitSyncHooks = {
  useGitSync: (projectId: string, enabled: boolean = true) => {
    const query = useQuery({
      queryKey: ['custom-git-sync', projectId],
      queryFn: () => customGitSyncApi.get(projectId),
      staleTime: Infinity,
      enabled: enabled,
    });
    return {
      gitSync: query.data,
      isLoading: query.isLoading,
      refetch: query.refetch,
    };
  },
};

