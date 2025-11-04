import { api } from '@/lib/api';
import {
  CreateProjectRoleRequestBody,
  UpdateProjectRoleRequestBody,
  ProjectRole,
  SeekPage,
  ListProjectMembersForProjectRoleRequestQuery,
} from '@activepieces/shared';

// Custom type for project member with user (matching our custom implementation)
export interface ProjectMemberWithUser {
  id: string;
  created: string;
  updated: string;
  projectId: string;
  platformId: string;
  userId: string;
  projectRoleId: string;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
  project: {
    id: string;
    displayName: string;
  };
  projectRole: {
    id: string;
    created?: string;
    updated?: string;
    name: string;
    permissions?: string[];
    type?: string;
    platformId?: string | null;
    userCount?: number;
  };
}

export const projectRoleApi = {
  async get(id: string) {
    return await api.get<ProjectRole>(`/v1/project-roles/${id}`);
  },
  async list() {
    return await api.get<SeekPage<ProjectRole>>(`/v1/project-roles`);
  },
  async create(requestBody: CreateProjectRoleRequestBody) {
    return await api.post<ProjectRole>('/v1/project-roles', requestBody);
  },
  async update(id: string, requestBody: UpdateProjectRoleRequestBody) {
    return await api.post<ProjectRole>(`/v1/project-roles/${id}`, requestBody);
  },
  async delete(id: string) {
    return await api.delete<void>(`/v1/project-roles/${id}`);
  },
  async listProjectMembers(
    id: string,
    requestQuery: ListProjectMembersForProjectRoleRequestQuery,
  ) {
    return await api.get<SeekPage<ProjectMemberWithUser>>(
      `/v1/project-roles/${id}/project-members`,
      requestQuery,
    );
  },
};
