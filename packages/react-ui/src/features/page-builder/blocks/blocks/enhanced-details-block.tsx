/**
 * Enhanced Details Block Component
 * 
 * Displays a single record's details from a collection.
 * Can read recordId from URL query parameter or block props.
 * Supports field selection and custom display formats.
 */

import React, { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BlockInstance } from '../types'
import { useCollection, useCollectionRecord, useCollectionRecords } from '@/features/collections/lib/collections-hooks'
import { Loader2, Phone, Mail, DollarSign, Calendar, Clock, Link as LinkIcon } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
import { pagesApi } from '@/features/page-builder/lib/pages-api'
import { resolvePayload } from '@/features/page-builder/lib/payload-resolver'
import type { FieldDisplayConfig, FieldLayoutItem } from '../../editor/details-field-selector'

/**
 * Component to display dropdown values with labels from source collection
 */
function DropdownValueDisplay({
    value,
    dropdownCollection,
    labelField,
    valueField = 'id',
}: {
    value: any
    dropdownCollection: string
    labelField: string
    valueField?: string
}): React.ReactElement {
    const { data: recordsData, isLoading } = useCollectionRecords(
        dropdownCollection,
        { enabled: !!dropdownCollection }
    )
    
    const label = useMemo(() => {
        if (!recordsData?.records || !value) return String(value)
        const record = recordsData.records.find((r: any) => 
            String(r[valueField] || r.id) === String(value)
        )
        return record ? String(record[labelField] || record.id) : String(value)
    }, [recordsData, value, labelField, valueField])
    
    if (isLoading) {
        return <span className="text-muted-foreground">{String(value)}</span>
    }
    
    return <Badge variant="default">{label}</Badge>
}

export interface EnhancedDetailsBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
    /**
     * Optional sample record for preview mode (bypasses API call)
     */
    sampleRecord?: Record<string, any>
}

export function EnhancedDetailsBlock({ 
    block, 
    onUpdate,
    readonly = false,
    sampleRecord
}: EnhancedDetailsBlockProps): React.ReactElement {
    const { toast } = useToast()
    const [searchParams] = useSearchParams()
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''
    const flowId = block.schema?.['x-component-props']?.flowId
    const [isExecuting, setIsExecuting] = useState(false)
    // Get recordId from block props first, then fall back to URL query parameter
    // But skip if we have a sampleRecord (preview mode)
    const recordIdFromProps = sampleRecord ? '' : (block.schema?.['x-component-props']?.recordId || '')
    const recordIdFromUrl = sampleRecord ? '' : (searchParams.get('recordId') || searchParams.get('id') || '')
    // Don't use sample/preview IDs - they're only for preview mode
    const recordId = recordIdFromProps || recordIdFromUrl
    // Filter out sample/preview IDs
    const validRecordId = recordId && !recordId.startsWith('sample-') && !recordId.startsWith('preview-') ? recordId : ''
    const selectedFields = block.schema?.['x-component-props']?.selectedFields || []
    const fieldOrder = block.schema?.['x-component-props']?.fieldOrder || selectedFields
    const fieldConfigs = block.schema?.['x-component-props']?.fieldConfigs || {} as Record<string, FieldDisplayConfig>
    const fieldLayout = block.schema?.['x-component-props']?.fieldLayout || [] as Array<{ fieldName: string; columnIndex: number; order: number }>
    const columns = block.schema?.['x-component-props']?.columns || 1
    
    const { data: collection, isLoading: collectionLoading } = useCollection(collectionName)
    const { data: record, isLoading: recordLoading } = useCollectionRecord(
        collectionName, 
        validRecordId,
        { enabled: !sampleRecord && !!validRecordId }
    )
    
    // Generate sample record for preview in edit mode
    const generatedSampleRecord = useMemo(() => {
        // Only generate if in edit mode (not readonly), no recordId, and we have a collection
        if (readonly || validRecordId || sampleRecord || !collection) {
            return null
        }
        
        const sample: any = { id: 'preview-1' }
        if (collection?.fields) {
            collection.fields.forEach(field => {
                if (field.name === 'id' || field.name === 'created' || field.name === 'updated') return
                switch (field.type) {
                    case 'string':
                    case 'text':
                        sample[field.name] = `Sample ${field.label || field.name}`
                        break
                    case 'number':
                    case 'integer':
                        sample[field.name] = 123
                        break
                    case 'boolean':
                        sample[field.name] = true
                        break
                    case 'date':
                    case 'datetime':
                        sample[field.name] = new Date().toISOString()
                        break
                    case 'json':
                        sample[field.name] = { key: 'value', nested: 1 }
                        break
                    case 'belongsTo':
                    case 'hasOne':
                        sample[field.name] = { id: 'related-1', name: `Related ${field.label || field.name}` }
                        break
                    case 'hasMany':
                        sample[field.name] = [{ id: 'related-2', name: `Related ${field.label || field.name} 1` }, { id: 'related-3', name: `Related ${field.label || field.name} 2` }]
                        break
                    default:
                        sample[field.name] = `Sample ${field.name}`
                }
            })
        }
        return sample
    }, [readonly, validRecordId, sampleRecord, collection])
    
    // Use sample record if provided (for preview mode), or generated sample in edit mode
    const displayRecord = sampleRecord || generatedSampleRecord || record
    
    if (collectionLoading) {
        return (
            <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading details...</span>
                </div>
            </div>
        )
    }
    
    if (!collectionName) {
        return (
            <div className="p-4 border rounded-lg bg-muted/50">
                <div className="text-sm text-muted-foreground">
                    <p className="font-medium mb-1">No collection selected</p>
                    <p>Select a collection in the properties panel.</p>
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
    
    // If we have a sample record or generated sample, use it (for preview mode)
    if (sampleRecord || generatedSampleRecord) {
        // Skip the loading check and use sample record directly
    } else if (!recordId) {
        // Only show "No record selected" in readonly mode
        if (readonly) {
            return (
                <div className="p-4 border rounded-lg bg-muted/50">
                    <div className="text-sm text-muted-foreground">
                        <p className="font-medium mb-1">No record selected</p>
                        <p>This block will display a record when linked from a table or when a record ID is provided.</p>
                    </div>
                </div>
            )
        }
        // In edit mode, we'll use generatedSampleRecord if available
    }
    
    if (!sampleRecord && !generatedSampleRecord && recordLoading) {
        return (
            <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading record...</span>
                </div>
            </div>
        )
    }
    
    if (!displayRecord) {
        // In edit mode with no record, show empty state
        if (!readonly && !validRecordId) {
            return (
                <div className="p-4 border rounded-lg bg-muted/50">
                    <div className="text-sm text-muted-foreground">
                        <p className="font-medium mb-1">No fields selected</p>
                        <p>Select fields in the properties panel to display in the details view.</p>
                    </div>
                </div>
            )
        }
        return (
            <div className="p-4 border rounded-lg bg-destructive/10">
                <div className="text-sm text-destructive">
                    Record not found
                </div>
            </div>
        )
    }
    
    const formatValue = (value: any, fieldType: string, config?: FieldDisplayConfig): React.ReactNode => {
        if (value === null || value === undefined) return <span className="text-muted-foreground">-</span>
        
        const format = config?.format || 'default'
        
        // Format based on display format
        switch (format) {
            case 'phone':
                const phoneStr = String(value).replace(/\D/g, '')
                const formatted = phoneStr.length === 10 
                    ? `(${phoneStr.slice(0, 3)}) ${phoneStr.slice(3, 6)}-${phoneStr.slice(6)}`
                    : phoneStr.length === 11 && phoneStr[0] === '1'
                    ? `+1 (${phoneStr.slice(1, 4)}) ${phoneStr.slice(4, 7)}-${phoneStr.slice(7)}`
                    : String(value)
                return (
                    <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-muted-foreground" />
                        <a href={`tel:${phoneStr}`} className="text-primary hover:underline">
                            {formatted}
                        </a>
                    </div>
                )
            
            case 'email':
                return (
                    <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        <a href={`mailto:${value}`} className="text-primary hover:underline">
                            {String(value)}
                        </a>
                    </div>
                )
            
            case 'currency':
                const numValue = typeof value === 'number' ? value : parseFloat(String(value))
                if (isNaN(numValue)) return String(value)
                return (
                    <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        <span>{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(numValue)}</span>
                    </div>
                )
            
            case 'date':
                try {
                    const date = new Date(value)
                    return (
                        <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-muted-foreground" />
                            <span>{date.toLocaleDateString()}</span>
                        </div>
                    )
                } catch {
                    return String(value)
                }
            
            case 'datetime':
                try {
                    const date = new Date(value)
                    return (
                        <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-muted-foreground" />
                            <span>{date.toLocaleString()}</span>
                        </div>
                    )
                } catch {
                    return String(value)
                }
            
            case 'time':
                try {
                    const date = new Date(value)
                    return (
                        <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            <span>{date.toLocaleTimeString()}</span>
                        </div>
                    )
                } catch {
                    return String(value)
                }
            
            case 'link':
                const url = String(value)
                const isValidUrl = url.startsWith('http://') || url.startsWith('https://')
                return (
                    <div className="flex items-center gap-2">
                        <LinkIcon className="w-4 h-4 text-muted-foreground" />
                        <a 
                            href={isValidUrl ? url : `https://${url}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-primary hover:underline"
                        >
                            {url}
                        </a>
                    </div>
                )
            
            case 'dropdown':
                // For dropdown, show the value and indicate if it matches an option
                const options = config?.options || []
                const valueStr = String(value)
                const isOption = options.includes(valueStr)
                return (
                    <Badge variant={isOption ? 'default' : 'outline'}>
                        {valueStr}
                    </Badge>
                )
            
            default:
                // Default formatting
                if (fieldType === 'json') {
                    return (
                        <pre className="bg-muted p-3 rounded text-sm overflow-x-auto">
                            {JSON.stringify(value, null, 2)}
                        </pre>
                    )
                }
                if (fieldType === 'boolean') {
                    return (
                        <Badge variant={value ? 'default' : 'outline'}>
                            {value ? 'Yes' : 'No'}
                        </Badge>
                    )
                }
                return <span>{String(value)}</span>
        }
    }
    
    // Get fields organized by layout or fallback to ordered list
    let fieldsToDisplay: Array<{ name: string; label?: string; type: string; required?: boolean; config?: FieldDisplayConfig; columnIndex?: number; order?: number }>
    
    if (fieldLayout.length > 0) {
        // Use layout-based organization
        fieldsToDisplay = fieldLayout
            .filter((item: FieldLayoutItem) => selectedFields.includes(item.fieldName))
            .sort((a: FieldLayoutItem, b: FieldLayoutItem) => {
                if (a.columnIndex !== b.columnIndex) {
                    return a.columnIndex - b.columnIndex
                }
                return a.order - b.order
            })
            .map((item: FieldLayoutItem) => {
                const field = collection.fields.find(f => f.name === item.fieldName)
                if (!field) return null
                return {
                    ...field,
                    config: fieldConfigs[item.fieldName],
                    columnIndex: item.columnIndex,
                    order: item.order,
                }
            })
            .filter(Boolean) as Array<{ name: string; label?: string; type: string; required?: boolean; config?: FieldDisplayConfig; columnIndex?: number; order?: number }>
    } else {
        // Fallback to ordered list
        fieldsToDisplay = fieldOrder
            .filter((fieldName: string) => selectedFields.includes(fieldName))
            .map((fieldName: string) => {
                const field = collection.fields.find(f => f.name === fieldName)
                if (!field) return null
                return {
                    ...field,
                    config: fieldConfigs[fieldName],
                    columnIndex: 0,
                    order: fieldOrder.indexOf(fieldName),
                }
            })
            .filter(Boolean) as Array<{ name: string; label?: string; type: string; required?: boolean; config?: FieldDisplayConfig; columnIndex?: number; order?: number }>
    }
    
    if (fieldsToDisplay.length === 0) {
        return (
            <div className="p-4 border rounded-lg bg-muted/50">
                <div className="text-sm text-muted-foreground">
                    <p className="font-medium mb-1">No fields selected</p>
                    <p>Select fields in the properties panel to display in the details view.</p>
                </div>
            </div>
        )
    }
    
    // Group fields by column if using layout
    const fieldsByColumn: Record<number, typeof fieldsToDisplay> = {}
    if (fieldLayout.length > 0) {
        fieldsToDisplay.forEach(field => {
            const colIndex = field.columnIndex || 0
            if (!fieldsByColumn[colIndex]) {
                fieldsByColumn[colIndex] = []
            }
            fieldsByColumn[colIndex].push(field)
        })
    }

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Record Details</CardTitle>
                    {collection.label && (
                        <CardDescription>
                            {collection.label} - Record #{displayRecord.id}
                        </CardDescription>
                    )}
                </CardHeader>
                <CardContent>
                    {fieldLayout.length > 0 && columns > 1 ? (
                        // Multi-column layout
                        <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
                            {Array.from({ length: columns }).map((_, columnIndex) => {
                                const columnFields = fieldsByColumn[columnIndex] || []
                                return (
                                    <div key={columnIndex} className="space-y-4">
                                        {columnFields.map((field) => {
                                            const value = displayRecord[field.name]
                                            const config = field.config
                                            // Check if this field has dropdown configuration
                                            const fieldDef = collection?.fields.find(f => f.name === field.name)
                                            const dropdownConfig = (fieldDef as any)?.dropdownConfig
                                            
                                            // If it's a dropdown field, use a component that fetches the label
                                            let displayValue: React.ReactNode
                                            if (dropdownConfig?.enabled && dropdownConfig.collection && value) {
                                                displayValue = (
                                                    <DropdownValueDisplay
                                                        value={value}
                                                        dropdownCollection={dropdownConfig.collection}
                                                        labelField={dropdownConfig.labelField}
                                                        valueField={dropdownConfig.valueField || 'id'}
                                                    />
                                                )
                                            } else {
                                                displayValue = formatValue(value, field.type, config)
                                            }
                                            const showAs = config?.showAs || 'text'
                                            
                                            return (
                                                <div key={field.name} className="border-b pb-3 last:border-0">
                                                    <div className="text-sm font-medium text-muted-foreground mb-1">
                                                        {config?.label || field.label || field.name}
                                                        {field.required && <span className="text-destructive ml-1">*</span>}
                                                    </div>
                                                    <div className="text-base">
                                                        {showAs === 'badge' || showAs === 'chip' ? (
                                                            <Badge variant={showAs === 'badge' ? 'default' : 'outline'}>
                                                                {typeof displayValue === 'string' ? displayValue : String(value)}
                                                            </Badge>
                                                        ) : showAs === 'card' ? (
                                                            <Card className="mt-2">
                                                                <CardContent className="pt-4">
                                                                    {displayValue}
                                                                </CardContent>
                                                            </Card>
                                                        ) : (
                                                            displayValue
                                                        )}
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        // Single column layout (default)
                        <div className="space-y-4">
                            {fieldsToDisplay.map((field) => {
                                const value = displayRecord[field.name]
                                const config = field.config
                                const displayValue = formatValue(value, field.type, config)
                                const showAs = config?.showAs || 'text'
                                
                                return (
                                    <div key={field.name} className="border-b pb-3 last:border-0">
                                        <div className="text-sm font-medium text-muted-foreground mb-1">
                                            {config?.label || field.label || field.name}
                                            {field.required && <span className="text-destructive ml-1">*</span>}
                                        </div>
                                        <div className="text-base">
                                            {showAs === 'badge' || showAs === 'chip' ? (
                                                <Badge variant={showAs === 'badge' ? 'default' : 'outline'}>
                                                    {typeof displayValue === 'string' ? displayValue : String(value)}
                                                </Badge>
                                            ) : showAs === 'card' ? (
                                                <Card className="mt-2">
                                                    <CardContent className="pt-4">
                                                        {displayValue}
                                                    </CardContent>
                                                </Card>
                                            ) : (
                                                displayValue
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                    
                    {/* Action Buttons - Execute Flow on Submit */}
                    {readonly && flowId && displayRecord && (
                        <div className="mt-6 pt-6 border-t flex gap-2">
                            <Button
                                onClick={async () => {
                                    setIsExecuting(true)
                                    try {
                                        const flowPayloadConfig = block.schema?.['x-component-props']?.flowPayloadConfig
                                        
                                        // Resolve payload using configured mappings or default
                                        const payload = resolvePayload(flowPayloadConfig, {
                                            source: 'details',
                                            action: 'submit',
                                            record: displayRecord,
                                            recordId: displayRecord.id,
                                            collection: collectionName,
                                        })
                                        
                                        await pagesApi.executeFlow({
                                            flowId,
                                            payload,
                                            async: true,
                                        })
                                        toast({
                                            title: 'Flow triggered',
                                            description: 'Flow execution started successfully.',
                                        })
                                    } catch (error: any) {
                                        toast({
                                            title: 'Error',
                                            description: error?.message || 'Failed to execute flow. Please try again.',
                                            variant: 'destructive',
                                        })
                                    } finally {
                                        setIsExecuting(false)
                                    }
                                }}
                                disabled={isExecuting}
                                className="flex-1"
                            >
                                {isExecuting ? 'Executing...' : 'Submit'}
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}

