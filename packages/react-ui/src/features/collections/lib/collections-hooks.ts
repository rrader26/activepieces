/**
 * Collections Hooks
 * 
 * React Query hooks for collections API.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { collectionsApi, CollectionDefinition, CollectionRecord, CreateCollectionRequest, CreateRecordRequest, UpdateRecordRequest, UpdateCollectionRequest, FindRecordsOptions } from './collections-api'

/**
 * Query keys for collections
 */
export const collectionsKeys = {
    all: ['collections'] as const,
    lists: () => [...collectionsKeys.all, 'list'] as const,
    list: (filters?: string) => [...collectionsKeys.lists(), { filters }] as const,
    details: () => [...collectionsKeys.all, 'detail'] as const,
    detail: (name: string) => [...collectionsKeys.details(), name] as const,
    records: (collectionName: string) => [...collectionsKeys.all, 'records', collectionName] as const,
    record: (collectionName: string, recordId: string) => [...collectionsKeys.records(collectionName), recordId] as const,
}

/**
 * Hook to list all collections
 */
export function useCollections() {
    return useQuery({
        queryKey: collectionsKeys.lists(),
        queryFn: () => collectionsApi.listCollections(),
    })
}

/**
 * Hook to get a collection
 */
export function useCollection(name: string, options?: { enabled?: boolean }) {
    return useQuery({
        queryKey: collectionsKeys.detail(name),
        queryFn: () => collectionsApi.getCollection(name),
        enabled: options?.enabled !== undefined ? options.enabled : !!name,
    })
}

/**
 * Hook to create a collection
 */
export function useCreateCollection() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (data: CreateCollectionRequest) => collectionsApi.createCollection(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: collectionsKeys.lists() })
        },
    })
}

/**
 * Hook to update a collection
 */
export function useUpdateCollection() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ name, data }: { name: string; data: UpdateCollectionRequest }) =>
            collectionsApi.updateCollection(name, data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: collectionsKeys.lists() })
            queryClient.invalidateQueries({ queryKey: collectionsKeys.detail(variables.name) })
        },
    })
}

/**
 * Hook to delete a collection
 */
export function useDeleteCollection() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (name: string) => collectionsApi.deleteCollection(name),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: collectionsKeys.lists() })
        },
    })
}

/**
 * Hook to list records in a collection
 */
export function useCollectionRecords(collectionName: string, options?: FindRecordsOptions & { enabled?: boolean }) {
    return useQuery({
        queryKey: [...collectionsKeys.records(collectionName), options],
        queryFn: () => collectionsApi.listRecords(collectionName, options),
        enabled: options?.enabled !== undefined ? options.enabled : !!collectionName,
    })
}

/**
 * Hook to get a single record
 */
export function useCollectionRecord(collectionName: string, recordId: string, options?: { enabled?: boolean }) {
    return useQuery({
        queryKey: collectionsKeys.record(collectionName, recordId),
        queryFn: () => collectionsApi.getRecord(collectionName, recordId),
        enabled: options?.enabled !== undefined ? options.enabled : (!!collectionName && !!recordId),
    })
}

/**
 * Hook to create a record
 */
export function useCreateRecord(collectionName: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (data: CreateRecordRequest) => collectionsApi.createRecord(collectionName, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: collectionsKeys.records(collectionName) })
        },
    })
}

/**
 * Hook to update a record
 */
export function useUpdateRecord(collectionName: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ recordId, data }: { recordId: string; data: UpdateRecordRequest }) =>
            collectionsApi.updateRecord(collectionName, recordId, data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: collectionsKeys.records(collectionName) })
            queryClient.invalidateQueries({ queryKey: collectionsKeys.record(collectionName, variables.recordId) })
        },
    })
}

/**
 * Hook to delete a record
 */
export function useDeleteRecord(collectionName: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (recordId: string) => collectionsApi.deleteRecord(collectionName, recordId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: collectionsKeys.records(collectionName) })
        },
    })
}

