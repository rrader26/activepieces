import { api } from '@/lib/api'
import { FlowVersionTemplate, TemplateType } from '@activepieces/shared'

export interface CustomFlowTemplate {
    id: string
    created: string
    updated: string
    name: string
    description: string
    type: TemplateType
    tags: string[]
    pieces: string[]
    schemaVersion?: string | null
    blogUrl?: string | null
    template: FlowVersionTemplate
    projectId?: string | null
    platformId: string
    metadata?: Record<string, unknown> | null
    // Marketplace fields
    isPublic: boolean
    monetizationType: 'FREE' | 'RENT' | 'SELL' | null
    costPerExecution: number | null
    oneTimePurchasePrice: number | null
    category?: string | null
    // Author fields
    authorName?: string | null
    authorEmail?: string | null
    authorVerified?: boolean
}

export interface CreateCustomFlowTemplateRequest {
    description?: string
    type: TemplateType
    template: FlowVersionTemplate
    blogUrl?: string
    tags?: string[]
    id?: string
    metadata?: Record<string, unknown> | null
    // Marketplace fields
    isPublic?: boolean
    monetizationType?: 'FREE' | 'RENT' | 'SELL' | null
    costPerExecution?: number | null
    oneTimePurchasePrice?: number | null
    category?: string | null
}

export interface ListCustomFlowTemplatesRequest {
    pieces?: string[]
    tags?: string[]
    search?: string
    category?: string
    publicOnly?: boolean
}

export interface SeekPage<T> {
    data: T[]
    next: string | null
    previous: string | null
}

export const customFlowTemplateApi = {
    getTemplate(templateId: string): Promise<CustomFlowTemplate> {
        return api.get<CustomFlowTemplate>(`/v1/custom-flow-templates/${templateId}`)
    },

    create(request: CreateCustomFlowTemplateRequest): Promise<CustomFlowTemplate> {
        return api.post<CustomFlowTemplate>('/v1/custom-flow-templates', request)
    },

    update(templateId: string, request: CreateCustomFlowTemplateRequest): Promise<CustomFlowTemplate> {
        return api.any<CustomFlowTemplate>(`/v1/custom-flow-templates/${templateId}`, {
            method: 'PUT',
            data: request,
            headers: { 'Content-Type': 'application/json' },
        })
    },

    list(request?: ListCustomFlowTemplatesRequest): Promise<SeekPage<CustomFlowTemplate>> {
        return api.get<SeekPage<CustomFlowTemplate>>('/v1/custom-flow-templates', request ?? {})
    },

    listPublic(request?: ListCustomFlowTemplatesRequest): Promise<SeekPage<CustomFlowTemplate>> {
        return api.get<SeekPage<CustomFlowTemplate>>('/v1/custom-flow-templates', {
            ...request,
            publicOnly: true,
        })
    },

    delete(templateId: string): Promise<void> {
        return api.delete<void>(`/v1/custom-flow-templates/${templateId}`)
    },
}

