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

export interface FindRecordsOptions {
    limit?: number
    offset?: number
    where?: Record<string, any>
    order?: Record<string, 'ASC' | 'DESC'>
}

export const collectionsApi = {
    /**
     * List all collections
     */
    async listCollections(): Promise<{ collections: CollectionDefinition[]; total: number }> {
        return api.get('/v1/collections')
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
    async listRecords(collectionName: string, options?: FindRecordsOptions): Promise<{ records: CollectionRecord[]; total: number }> {
        const params = new URLSearchParams()
        if (options?.limit) params.append('limit', options.limit.toString())
        if (options?.offset) params.append('offset', options.offset.toString())
        
        const queryString = params.toString()
        const url = `/v1/collections/${collectionName}/records${queryString ? `?${queryString}` : ''}`
        
        return api.get(url)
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

