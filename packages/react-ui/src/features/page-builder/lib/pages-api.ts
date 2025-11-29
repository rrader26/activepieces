/**
 * Pages API
 * 
 * API client for interacting with the page builder system.
 */

import { api } from '@/lib/api'
import { BlockInstance } from '../blocks/types'

export interface NavigationMenuItem {
    pageId: string
    label: string
    order: number
    icon?: string
}

export interface PageDefinition {
    id: string
    title: string
    description?: string
    slug?: string
    url?: string
    blocks: BlockInstance[]
    metadata?: Record<string, any>
    version?: number
    published?: boolean
    publishedAt?: Date | string | null
    active?: boolean
    isMaster?: boolean
    navigationMenu?: NavigationMenuItem[]
    customDomain?: string
    createdAt?: Date | string
    updatedAt?: Date | string
}

export interface PageSummary {
    id: string
    title: string
    description?: string
    slug?: string
    url?: string
    version?: number
    published?: boolean
    publishedAt?: Date | string | null
    active?: boolean
    isMaster?: boolean
    navigationMenu?: NavigationMenuItem[]
    customDomain?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    hasDetailsBlock?: boolean // Flag indicating if page contains a DetailsBlock
}

export interface CreatePageRequest {
    title: string
    description?: string
    blocks?: BlockInstance[]
    metadata?: Record<string, any>
    projectId?: string
    active?: boolean
    isMaster?: boolean
    navigationMenu?: NavigationMenuItem[]
    slug?: string
    url?: string
    customDomain?: string
}

export interface UpdatePageRequest {
    title?: string
    description?: string
    blocks?: BlockInstance[]
    metadata?: Record<string, any>
    version?: number
    active?: boolean
    isMaster?: boolean
    navigationMenu?: NavigationMenuItem[]
    slug?: string
    url?: string
    customDomain?: string
}

export interface PagesListResponse {
    pages: PageSummary[]
    total: number
}

export const pagesApi = {
    /**
     * List all pages
     */
    async listPages(): Promise<PagesListResponse> {
        return api.get('/v1/pages')
    },

    /**
     * Get page by ID
     */
    async getPage(id: string): Promise<PageDefinition> {
        return api.get(`/v1/pages/${id}`)
    },

    /**
     * Create a new page
     */
    async createPage(data: CreatePageRequest): Promise<PageDefinition> {
        return api.post('/v1/pages', data)
    },

    /**
     * Update a page
     */
    async updatePage(id: string, data: UpdatePageRequest): Promise<PageDefinition> {
        return api.patch(`/v1/pages/${id}`, data)
    },

    /**
     * Delete a page
     */
    async deletePage(id: string): Promise<void> {
        return api.delete(`/v1/pages/${id}`)
    },

    /**
     * Publish a page
     */
    async publishPage(id: string): Promise<{ id: string; published: boolean; publishedAt: Date | string }> {
        return api.post(`/v1/pages/${id}/publish`)
    },

    /**
     * Unpublish a page
     */
    async unpublishPage(id: string): Promise<{ id: string; published: boolean }> {
        return api.post(`/v1/pages/${id}/unpublish`)
    },

    /**
     * Get published pages
     */
    async getPublishedPages(): Promise<PagesListResponse> {
        return api.get('/v1/pages/published')
    },
}

