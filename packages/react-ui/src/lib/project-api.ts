import { api } from '@/lib/api';
import { authenticationSession } from '@/lib/authentication-session';
import {
  CreatePlatformProjectRequest,
  UpdateProjectPlatformRequest,
} from '@activepieces/ee-shared';
import {
  ListProjectRequestForUserQueryParams,
  ProjectWithLimits,
  ProjectWithLimitsWithPlatform,
  SeekPage,
} from '@activepieces/shared';

export const projectApi = {
  current: async () => {
    return projectApi.get(authenticationSession.getProjectId()!);
  },
  list(request: ListProjectRequestForUserQueryParams) {
    // Try custom endpoint first, fallback to EE endpoint
    return api.get<SeekPage<ProjectWithLimits>>('/v1/custom-projects', {
      cursor: request.cursor,
      limit: request.limit,
      displayName: request.displayName,
    }).catch((error: any) => {
      // Fallback to EE endpoint if custom one doesn't exist
      if (error?.response?.status === 404) {
        return api.get<SeekPage<ProjectWithLimits>>('/v1/users/projects', request);
      }
      throw error;
    });
  },
  get: async (projectId: string) => {
    // Try custom endpoint first, fallback to EE endpoint
    return api.get<ProjectWithLimits>(`/v1/custom-projects/${projectId}`).catch((error: any) => {
      if (error?.response?.status === 404) {
        return api.get<ProjectWithLimits>(`/v1/users/projects/${projectId}`);
      }
      throw error;
    });
  },
  async update(projectId: string, request: UpdateProjectPlatformRequest) {
    // Try custom endpoint first, fallback to EE endpoint
    return api.post<ProjectWithLimits>(`/v1/custom-projects/${projectId}`, {
      displayName: request.displayName,
      externalId: request.externalId,
    }).catch((error: any) => {
      if (error?.response?.status === 404) {
        return api.post<ProjectWithLimits>(`/v1/projects/${projectId}`, request);
      }
      throw error;
    });
  },
  async create(request: CreatePlatformProjectRequest) {
    // Try custom endpoint first, fallback to EE endpoint
    return api.post<ProjectWithLimits>('/v1/custom-projects', {
      displayName: request.displayName,
      externalId: request.externalId,
      metadata: request.metadata,
    }).catch((error: any) => {
      if (error?.response?.status === 404) {
        return api.post<ProjectWithLimits>('/v1/projects', request);
      }
      throw error;
    });
  },
  async delete(projectId: string) {
    // Try custom endpoint first, fallback to EE endpoint
    return api.delete<void>(`/v1/custom-projects/${projectId}`).catch((error: any) => {
      if (error?.response?.status === 404) {
        return api.delete<void>(`/v1/projects/${projectId}`);
      }
      throw error;
    });
  },
  listForPlatforms: async () => {
    // Try custom endpoint first, fallback to EE endpoint
    return api.get<ProjectWithLimitsWithPlatform[]>('/v1/custom-projects/platforms').catch((error: any) => {
      if (error?.response?.status === 404) {
        return api.get<ProjectWithLimitsWithPlatform[]>(
          '/v1/users/projects/platforms',
        );
      }
      throw error;
    });
  },
};
