import { api } from '@/lib/api';

export interface CustomGitRepo {
  id: string;
  created: string;
  updated: string;
  projectId: string;
  remoteUrl: string;
  branch: string;
  branchType: string;
  slug: string;
}

export interface CustomGitRepoWithoutSensitiveData extends CustomGitRepo {}

export interface ConfigureRepoRequest {
  projectId: string;
  remoteUrl: string;
  branch: string;
  branchType: string;
  sshPrivateKey?: string | null;
  slug: string;
}

interface SeekPage<T> {
  data: T[];
  next: string | null;
  previous: string | null;
}

export const customGitSyncApi = {
  async get(projectId: string): Promise<CustomGitRepo | null> {
    // Try custom endpoint first, fallback to EE endpoint
    try {
      const response = await api.get<SeekPage<CustomGitRepo>>('/v1/custom-git-repos', {
        projectId,
      });
      if (response.data.length === 0) {
        return null;
      }
      return response.data[0];
    } catch (error: any) {
      // Fallback to EE endpoint if custom one doesn't exist
      if (error?.response?.status === 404) {
        try {
          const response = await api.get<SeekPage<CustomGitRepo>>('/v1/git-repos', {
            projectId,
          });
          if (response.data.length === 0) {
            return null;
          }
          return response.data[0];
        } catch (eeError) {
          return null;
        }
      }
      throw error;
    }
  },
  
  configure(request: ConfigureRepoRequest): Promise<CustomGitRepo> {
    // Try custom endpoint first, fallback to EE endpoint
    return api.post<CustomGitRepo>(`/v1/custom-git-repos`, request).catch((error: any) => {
      if (error?.response?.status === 404) {
        return api.post<CustomGitRepo>(`/v1/git-repos`, request);
      }
      throw error;
    });
  },
  
  disconnect(repoId: string): Promise<void> {
    // Try custom endpoint first, fallback to EE endpoint
    return api.delete<void>(`/v1/custom-git-repos/${repoId}`).catch((error: any) => {
      if (error?.response?.status === 404) {
        return api.delete<void>(`/v1/git-repos/${repoId}`);
      }
      throw error;
    });
  },
};

