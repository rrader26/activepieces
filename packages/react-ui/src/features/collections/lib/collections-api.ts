/**
 * Collections API
 * 
 * API client for interacting with the collection system.
 */

import { api } from '@/lib/api'
import { ComponentSchema } from '@/features/page-builder/schema-component/types'

export interface CollectionDefinition {
    name: string
    label?: string
    description?: string
    fields: Array<{
        name: string
        type: string
        label?: string
        required?: boolean
        defaultValue?: any
    }>
}

export interface CollectionRecord {
    id: string
    [key: string]: any
}

export interface CollectionRecordsResponse {
    records: CollectionRecord[]
    total: number
    aggregations?: Record<string, any>
}

export interface CreateCollectionRequest {
    name: string
    label?: string
    description?: string
    fields: Array<{
        name: string
        type: string
        label?: string
        required?: boolean
        defaultValue?: any
    }>
}

export interface UpdateCollectionRequest extends Partial<CreateCollectionRequest> {
    removeFields?: string[]
    updateFields?: Array<{
        name: string
        type?: string
        label?: string
        required?: boolean
    }>
}

export interface CreateRecordRequest {
    [key: string]: any
}

export interface UpdateRecordRequest {
    [key: string]: any
}

export interface AggregationOption {
    field: string
    type: 'sum' | 'avg' | 'count' | 'min' | 'max'
    alias?: string
}

export interface FindRecordsOptions {
    limit?: number
    offset?: number
    where?: Record<string, any>
    order?: Record<string, 'ASC' | 'DESC'> | Array<{ field: string; direction: 'ASC' | 'DESC' }>
    search?: string
    filter?: FilterGroup | FilterCondition
    groupBy?: string | string[] // Group by field(s)
    aggregations?: AggregationOption[] // Aggregations to calculate
}

export interface FilterCondition {
    field: string
    operator: string
    value: any
}

export interface FilterGroup {
    type: 'AND' | 'OR'
    conditions: (FilterCondition | FilterGroup)[]
}

export const collectionsApi = {
    /**
     * List all collections
     */
    async listCollections(applicationId?: string): Promise<{ collections: CollectionDefinition[]; total: number }> {
        const params = new URLSearchParams()
        if (applicationId) {
            params.append('applicationId', applicationId)
        }
        const query = params.toString()
        return api.get(`/v1/collections${query ? `?${query}` : ''}`)
    },

    /**
     * Get collection details
     */
    async getCollection(name: string): Promise<CollectionDefinition> {
        return api.get(`/v1/collections/${name}`)
    },

    /**
     * Create a collection
     */
    async createCollection(data: CreateCollectionRequest): Promise<{ name: string; message: string }> {
        return api.post('/v1/collections', data)
    },

    /**
     * Update a collection
     */
    async updateCollection(name: string, data: UpdateCollectionRequest): Promise<{ name: string; message: string }> {
        return api.patch(`/v1/collections/${name}`, data)
    },

    /**
     * Delete a collection
     */
    async deleteCollection(name: string): Promise<{ message: string }> {
        return api.delete(`/v1/collections/${name}`)
    },

    /**
     * List records in a collection
     */
    async listRecords(collectionName: string, options?: FindRecordsOptions): Promise<CollectionRecordsResponse> {
        const params = new URLSearchParams()
        if (options?.limit) params.append('limit', options.limit.toString())
        if (options?.offset) params.append('offset', options.offset.toString())
        if (options?.search) params.append('search', options.search)
        if (options?.filter) params.append('filter', JSON.stringify(options.filter))
        if (options?.order) {
            if (Array.isArray(options.order)) {
                params.append('order', JSON.stringify(options.order))
            } else {
                params.append('order', JSON.stringify(options.order))
            }
        }
        if (options?.groupBy) {
            // Support both string and array formats
            if (Array.isArray(options.groupBy)) {
                params.append('groupBy', JSON.stringify(options.groupBy))
            } else {
                params.append('groupBy', options.groupBy)
            }
        }
        if (options?.aggregations && options.aggregations.length > 0) {
            params.append('aggregations', JSON.stringify(options.aggregations))
        }
        
        const queryString = params.toString()
        const url = `/v1/collections/${collectionName}/records${queryString ? `?${queryString}` : ''}`
        
        return api.get<{ records: CollectionRecord[]; total: number; aggregations?: Record<string, any> }>(url)
    },

    /**
     * Export collection records
     */
    async exportRecords(collectionName: string, format: 'csv' | 'xlsx' = 'csv'): Promise<Blob> {
        const response = await api.get<Blob>(`/v1/collections/${collectionName}/export?format=${format}`, undefined, {
            responseType: 'blob',
        })
        return response
    },

    /**
     * Get a single record
     */
    async getRecord(collectionName: string, recordId: string): Promise<CollectionRecord> {
        return api.get(`/v1/collections/${collectionName}/records/${recordId}`)
    },

    /**
     * Create a record
     */
    async createRecord(collectionName: string, data: CreateRecordRequest): Promise<CollectionRecord> {
        return api.post(`/v1/collections/${collectionName}/records`, data)
    },

    /**
     * Update a record
     */
    async updateRecord(collectionName: string, recordId: string, data: UpdateRecordRequest): Promise<CollectionRecord> {
        return api.patch(`/v1/collections/${collectionName}/records/${recordId}`, data)
    },

    /**
     * Delete a record
     */
    async deleteRecord(collectionName: string, recordId: string): Promise<{ message: string }> {
        return api.delete(`/v1/collections/${collectionName}/records/${recordId}`)
    },
}

// ============================================
// Form View Types and API
// ============================================

export interface FormFieldConfig {
    fieldName: string
    visible: boolean
    required: boolean
    label?: string
    placeholder?: string
    helpText?: string
    defaultValue?: any
    validation?: {
        min?: number
        max?: number
        pattern?: string
        customMessage?: string
    }
    conditionalVisibility?: {
        fieldName: string
        operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty'
        value: any
    }
    order: number
}

export interface FormView {
    id: string
    collectionName: string
    name: string
    title?: string
    description?: string
    platformId: string
    applicationId?: string
    projectId?: string
    publicToken?: string
    enabled: boolean
    fields: FormFieldConfig[]
    submitButtonText?: string
    successMessage?: string
    redirectUrl?: string
    metadata?: Record<string, any>
    submissionCount?: number
    created: Date
    updated: Date
}

export interface CreateFormViewRequest {
    name: string
    title?: string
    description?: string
    enabled?: boolean
    fields?: FormFieldConfig[]
    submitButtonText?: string
    successMessage?: string
    redirectUrl?: string
    metadata?: Record<string, any>
}

export interface UpdateFormViewRequest extends Partial<CreateFormViewRequest> {}

export const formViewsApi = {
    /**
     * List form views for a collection
     */
    async listFormViews(collectionName: string, applicationId?: string): Promise<{ formViews: FormView[] }> {
        const params = new URLSearchParams()
        if (applicationId) {
            params.append('applicationId', applicationId)
        }
        const query = params.toString()
        return api.get(`/v1/collections/${collectionName}/forms${query ? `?${query}` : ''}`)
    },

    /**
     * Get form view by ID
     */
    async getFormView(collectionName: string, formId: string): Promise<FormView> {
        return api.get(`/v1/collections/${collectionName}/forms/${formId}`)
    },

    /**
     * Create a form view
     */
    async createFormView(collectionName: string, data: CreateFormViewRequest, applicationId?: string): Promise<FormView> {
        const params = new URLSearchParams()
        if (applicationId) {
            params.append('applicationId', applicationId)
        }
        const query = params.toString()
        return api.post(`/v1/collections/${collectionName}/forms${query ? `?${query}` : ''}`, data)
    },

    /**
     * Update a form view
     */
    async updateFormView(collectionName: string, formId: string, data: UpdateFormViewRequest): Promise<FormView> {
        return api.patch(`/v1/collections/${collectionName}/forms/${formId}`, data)
    },

    /**
     * Delete a form view
     */
    async deleteFormView(collectionName: string, formId: string): Promise<void> {
        return api.delete(`/v1/collections/${collectionName}/forms/${formId}`)
    },

    /**
     * Regenerate public token
     */
    async regenerateToken(collectionName: string, formId: string): Promise<FormView> {
        return api.post(`/v1/collections/${collectionName}/forms/${formId}/regenerate-token`)
    },

    /**
     * Get public form by token (for rendering)
     */
    async getPublicForm(token: string): Promise<{
        id: string
        title?: string
        description?: string
        fields: FormFieldConfig[]
        submitButtonText?: string
        successMessage?: string
    }> {
        return api.get(`/v1/public/forms/${token}`)
    },

    /**
     * Submit form data (public endpoint)
     */
    async submitForm(token: string, data: Record<string, any>): Promise<{
        success: boolean
        message: string
        record: any
        redirectUrl?: string
    }> {
        return api.post(`/v1/public/forms/${token}/submit`, data)
    },
}

