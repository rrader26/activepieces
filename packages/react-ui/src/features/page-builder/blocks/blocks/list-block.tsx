/**
 * List Block
 * 
 * Displays collection data in a list format.
 */

import React, { useMemo } from 'react'
import { BlockInstance } from '../types'
import { useCollection, useCollectionRecords } from '@/features/collections/lib/collections-hooks'
import { useFlowData } from '../../lib/pages-hooks'
import { Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

export interface ListBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function ListBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: ListBlockProps): React.ReactElement {
    const dataSource = block.schema?.['x-component-props']?.dataSource || 'collection' // 'collection' or 'flow'
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''
    const flowId = block.schema?.['x-component-props']?.flowId || ''
    const selectedFields = block.schema?.['x-component-props']?.selectedFields || []
    const fieldOrder = block.schema?.['x-component-props']?.fieldOrder || selectedFields
    const imageField = block.schema?.['x-component-props']?.imageField || ''
    const urlField = block.schema?.['x-component-props']?.urlField || ''
    const showImage = block.schema?.['x-component-props']?.showImage !== false
    const showUrl = block.schema?.['x-component-props']?.showUrl !== false
    
    // Collection data source
    const { data: collection, isLoading: collectionLoading } = useCollection(
        dataSource === 'collection' ? collectionName : ''
    )
    const { data: recordsData, isLoading: recordsLoading } = useCollectionRecords(
        dataSource === 'collection' ? collectionName : '',
        { enabled: dataSource === 'collection' && !!collectionName }
    )
    
    // Flow data source
    const { data: flowDataResponse, isLoading: flowDataLoading } = useFlowData(
        dataSource === 'flow' ? { flowId, limit: 100 } : undefined,
        { enabled: dataSource === 'flow' && !!flowId }
    )
    
    // Transform flow data into records format
    const flowRecords = useMemo(() => {
        if (dataSource !== 'flow' || !flowDataResponse?.data) return []
        
        return flowDataResponse.data.map((flowDataItem) => ({
            id: flowDataItem.id,
            flowRunId: flowDataItem.flowRunId,
            ...flowDataItem.data, // Spread the flow output data
            _metadata: flowDataItem.metadata, // Store metadata separately
            _createdAt: flowDataItem.createdAt,
        }))
    }, [dataSource, flowDataResponse])
    
    // Get records based on data source
    const records = dataSource === 'flow' ? flowRecords : (recordsData?.records || [])
    const isLoading = dataSource === 'flow' ? flowDataLoading : recordsLoading
    
    // Generate sample data for design mode when no real data exists
    const sampleRecords = useMemo(() => {
        if (!collection || records.length > 0) return []
        
        // Generate 3 sample records
        return Array.from({ length: 3 }).map((_, index) => {
            const sampleRecord: any = { id: `sample-${index + 1}` }
            if (collection.fields) {
                collection.fields.forEach(field => {
                    if (field.name === 'id' || field.name === 'created' || field.name === 'updated') return
                    switch (field.type) {
                        case 'string':
                        case 'text':
                            // If this might be an image field, use a sample image URL
                            const fieldNameLower = field.name.toLowerCase()
                            if (fieldNameLower.includes('image') || fieldNameLower.includes('photo') || fieldNameLower.includes('picture')) {
                                sampleRecord[field.name] = `https://picsum.photos/400/300?random=${index + 1}`
                            } else if (fieldNameLower.includes('url') || fieldNameLower.includes('link')) {
                                sampleRecord[field.name] = `https://example.com/item-${index + 1}`
                            } else {
                                sampleRecord[field.name] = `Sample ${field.label || field.name} ${index + 1}`
                            }
                            break
                        case 'number':
                        case 'integer':
                            sampleRecord[field.name] = 100 + index
                            break
                        case 'boolean':
                            sampleRecord[field.name] = index % 2 === 0
                            break
                        case 'date':
                        case 'datetime':
                            sampleRecord[field.name] = new Date().toISOString()
                            break
                        case 'json':
                            sampleRecord[field.name] = { key: 'value', index }
                            break
                        default:
                            sampleRecord[field.name] = `Sample ${field.name} ${index + 1}`
                    }
                })
            }
            return sampleRecord
        })
    }, [collection, records.length])
    
    // Use sample records in edit mode if no real data, otherwise use real records
    const displayRecords = (!readonly && records.length === 0 && sampleRecords.length > 0) 
        ? sampleRecords 
        : records
    
    if (isLoading && records.length === 0) {
        return (
            <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading list...</span>
                </div>
            </div>
        )
    }
    
    if (dataSource === 'collection') {
        if (!collectionName) {
            return (
                <div className="p-4 border rounded-lg bg-muted/50">
                    <div className="text-sm text-muted-foreground">
                        <p className="font-medium mb-1">No collection selected</p>
                        <p>Select a collection in the properties panel to display data.</p>
                    </div>
                </div>
            )
        }
        
        if (collectionLoading) {
            return (
                <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Loading collection...</span>
                    </div>
                </div>
            )
        }
        
        if (!collection) {
            return (
                <div className="p-4 border rounded-lg bg-destructive/10">
                    <div className="text-sm text-destructive">
                        Collection "{collectionName}" not found
                    </div>
                </div>
            )
        }
    } else if (dataSource === 'flow') {
        if (!flowId) {
            return (
                <div className="p-4 border rounded-lg bg-muted/50">
                    <div className="text-sm text-muted-foreground">
                        <p className="font-medium mb-1">No flow selected</p>
                        <p>Select a flow in the properties panel to display its output data.</p>
                    </div>
                </div>
            )
        }
    }
    
    // Get fields to display
    // For flow data, infer fields from the data structure
    // For collection data, use collection fields
    const availableFields = dataSource === 'flow' 
        ? (records.length > 0 
            ? Object.keys(records[0])
                .filter(key => !key.startsWith('_') && key !== 'id' && key !== 'flowRunId')
                .map(key => ({
                    name: key,
                    label: key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1'),
                    type: 'string' as const,
                }))
            : [])
        : (collection?.fields.filter(
            f => f.name !== 'id' && f.name !== 'created' && f.name !== 'updated'
        ) || [])
    
    // Determine which fields to show
    let fieldsToDisplay = availableFields
    if (selectedFields.length > 0) {
        const orderedFields = fieldOrder.filter((fieldName: string) => 
            selectedFields.includes(fieldName)
        )
        fieldsToDisplay = orderedFields
            .map((fieldName: string) => availableFields.find(f => f.name === fieldName))
            .filter(Boolean) as typeof availableFields
    }
    
    if (fieldsToDisplay.length === 0) {
        return (
            <div className="p-4 border rounded-lg bg-muted/50">
                <div className="text-sm text-muted-foreground">
                    <p className="font-medium mb-1">No fields to display</p>
                    <p>Select fields in the properties panel to display in the list.</p>
                </div>
            </div>
        )
    }
    
    if (displayRecords.length === 0) {
        return (
            <div className="p-4 border rounded-lg bg-muted/50">
                <div className="text-sm text-muted-foreground">
                    <p className="font-medium mb-1">No records found</p>
                    <p>This list will display records when data is added to the collection.</p>
                </div>
            </div>
        )
    }
    
    // Helper function to check if a string is a valid URL
    const isValidUrl = (str: string): boolean => {
        try {
            new URL(str)
            return true
        } catch {
            return false
        }
    }
    
    // Helper function to check if a string is a valid image URL
    const isValidImageUrl = (str: string): boolean => {
        if (!str || typeof str !== 'string') return false
        const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp']
        const lowerStr = str.toLowerCase()
        return isValidUrl(str) && imageExtensions.some(ext => lowerStr.includes(ext))
    }
    
    return (
        <div className="space-y-2">
            {displayRecords.map((record) => {
                const imageUrl = imageField && showImage ? record[imageField] : null
                const url = urlField && showUrl ? record[urlField] : null
                const hasImage = imageUrl && (isValidImageUrl(imageUrl) || imageUrl.startsWith('http'))
                
                return (
                    <Card key={record.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                            <div className="flex gap-4">
                                {/* Image on the left */}
                                {hasImage && (
                                    <div className="flex-shrink-0">
                                        <img 
                                            src={imageUrl} 
                                            alt={collection?.fields.find(f => f.name === imageField)?.label || 'Image'}
                                            className="w-24 h-24 object-cover rounded-lg"
                                            onError={(e) => {
                                                // Hide image if it fails to load
                                                e.currentTarget.style.display = 'none'
                                            }}
                                        />
                                    </div>
                                )}
                                
                                {/* Content */}
                                <div className="flex-1 space-y-2">
                                    {fieldsToDisplay.map((field) => {
                                        // Skip image and URL fields if they're displayed separately
                                        if (field.name === imageField && showImage) return null
                                        if (field.name === urlField && showUrl) return null
                                        
                                        const value = record[field.name]
                                        let displayValue: React.ReactNode = String(value || '-')
                                        
                                        // Format based on field type
                                        if (field.type === 'boolean') {
                                            displayValue = value ? 'Yes' : 'No'
                                        } else if (field.type === 'json') {
                                            displayValue = (
                                                <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
                                                    {JSON.stringify(value, null, 2)}
                                                </pre>
                                            )
                                        } else if (field.type === 'date' || field.type === 'datetime') {
                                            try {
                                                displayValue = new Date(value).toLocaleString()
                                            } catch {
                                                displayValue = String(value)
                                            }
                                        } else if (field.name === urlField && showUrl && value && isValidUrl(value)) {
                                            displayValue = (
                                                <a 
                                                    href={value} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer"
                                                    className="text-primary hover:underline"
                                                >
                                                    {value}
                                                </a>
                                            )
                                        }
                                        
                                        return (
                                            <div key={field.name} className="flex items-start gap-2">
                                                <span className="text-sm font-medium text-muted-foreground min-w-[100px]">
                                                    {field.label || field.name}:
                                                </span>
                                                <span className="text-sm flex-1">
                                                    {displayValue}
                                                </span>
                                            </div>
                                        )
                                    })}
                                    
                                    {/* URL link at the bottom if configured */}
                                    {url && isValidUrl(url) && (
                                        <div className="pt-2 border-t">
                                            <a 
                                                href={url} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="text-sm text-primary hover:underline inline-flex items-center gap-1"
                                            >
                                                <span>Visit Link</span>
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                </svg>
                                            </a>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )
            })}
        </div>
    )
}

