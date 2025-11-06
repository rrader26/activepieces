import { api } from '@/lib/api';

export interface TemplateCategory {
  id: string;
  created: string;
  updated: string;
  name: string;
  description: string | null;
  isActive: boolean;
  platformId: string | null;
}

export interface CreateTemplateCategoryRequest {
  name: string;
  description?: string | null;
  platformId?: string | null;
}

export interface UpdateTemplateCategoryRequest {
  name?: string;
  description?: string | null;
  isActive?: boolean;
}

export const templateCategoryApi = {
  /**
   * List all active template categories
   */
  list(includeInactive: boolean = false): Promise<TemplateCategory[]> {
    return api.get<TemplateCategory[]>('/v1/custom-flow-templates/categories', {
      includeInactive,
    });
  },

  /**
   * Get a category by ID
   */
  getById(id: string): Promise<TemplateCategory> {
    return api.get<TemplateCategory>(`/v1/custom-flow-templates/categories/${id}`);
  },

  /**
   * Create a new category (admin only)
   */
  create(request: CreateTemplateCategoryRequest): Promise<TemplateCategory> {
    return api.post<TemplateCategory>('/v1/custom-flow-templates/categories', request);
  },

  /**
   * Update a category (admin only)
   */
  update(id: string, request: UpdateTemplateCategoryRequest): Promise<TemplateCategory> {
    return api.any<TemplateCategory>(`/v1/custom-flow-templates/categories/${id}`, {
      method: 'PUT',
      data: request,
      headers: { 'Content-Type': 'application/json' },
    });
  },

  /**
   * Delete a category (admin only)
   */
  delete(id: string): Promise<void> {
    return api.delete<void>(`/v1/custom-flow-templates/categories/${id}`);
  },
};

