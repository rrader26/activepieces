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
    requiresAuth?: boolean // Whether this page requires authentication (page users only, not platform admins)
    showHeader?: boolean // Whether to show the page header (title and description) - defaults to true
    createdAt?: Date | string
    updatedAt?: Date | string
    // Responsive design settings
    containerWidth?: 'full' | 'container' | 'custom'
    customContainerWidth?: number // in pixels, used when containerWidth is 'custom'
    responsiveBreakpoints?: {
        mobile?: number // default: 768
        tablet?: number // default: 1024
        desktop?: number // default: 1280
    }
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
    requiresAuth?: boolean
    containerWidth?: 'full' | 'container' | 'custom'
    customContainerWidth?: number
    responsiveBreakpoints?: {
        mobile?: number
        tablet?: number
        desktop?: number
    }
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
    requiresAuth?: boolean
    showHeader?: boolean
    containerWidth?: 'full' | 'container' | 'custom'
    customContainerWidth?: number
    responsiveBreakpoints?: {
        mobile?: number
        tablet?: number
        desktop?: number
    }
}

export interface PagesListResponse {
    pages: PageSummary[]
    total: number
}

/**
 * Execute a flow from a page (form submit, button click, etc.)
 */
export interface ExecuteFlowRequest {
    flowId: string
    payload: Record<string, unknown>
    async?: boolean
}

export interface ExecuteFlowResponse {
    success: boolean
    flowRunId?: string
    status?: number
    error?: string
}

export interface FlowPageData {
    id: string
    pageId?: string
    flowId: string
    flowRunId?: string
    data: Record<string, any>
    metadata?: Record<string, any>
    createdAt: string | Date
    expiresAt?: string | Date
}

export interface FlowPageDataResponse {
    data: FlowPageData[]
    total: number
}

export interface GetFlowDataParams {
    pageId?: string
    flowId?: string
    limit?: number
    offset?: number
}

export const pagesApi = {
    /**
     * List all pages
     */
    async listPages(applicationId?: string): Promise<PagesListResponse> {
        const params = new URLSearchParams()
        if (applicationId) {
            params.append('applicationId', applicationId)
        }
        const query = params.toString()
        return api.get(`/v1/pages${query ? `?${query}` : ''}`)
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

    /**
     * Execute a flow from a page (form submit, button click, etc.)
     */
    async executeFlow(request: ExecuteFlowRequest): Promise<ExecuteFlowResponse> {
        return api.post('/v1/pages/execute-flow', request)
    },

    /**
     * Get flow data for a page or flow
     */
    async getFlowData(params?: GetFlowDataParams): Promise<FlowPageDataResponse> {
        const queryParams = new URLSearchParams()
        if (params?.pageId) queryParams.append('pageId', params.pageId)
        if (params?.flowId) queryParams.append('flowId', params.flowId)
        if (params?.limit) queryParams.append('limit', params.limit.toString())
        if (params?.offset) queryParams.append('offset', params.offset.toString())
        
        const queryString = queryParams.toString()
        return api.get(`/v1/pages/flow-data${queryString ? `?${queryString}` : ''}`)
    },

    /**
     * Delete flow data
     */
    async deleteFlowData(id: string): Promise<void> {
        return api.delete(`/v1/pages/flow-data/${id}`)
    },
}

