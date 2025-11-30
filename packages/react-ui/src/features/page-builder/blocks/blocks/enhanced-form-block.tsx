/**
 * Enhanced Form Block Component
 * 
 * Collection-aware form block that auto-generates fields from collection schema
 * and handles form submission to save data to collections.
 */

import React, { useState, useMemo } from 'react'
import { SchemaRenderer } from '../../schema-component/schema-renderer'
import { ComponentSchema } from '../../schema-component/types'
import { BlockInstance } from '../types'
import { useCollection, useCollectionRecords } from '@/features/collections/lib/collections-hooks'
import { useCreateRecord } from '@/features/collections/lib/collections-hooks'
import { useToast } from '@/components/ui/use-toast'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { pagesApi } from '@/features/page-builder/lib/pages-api'
import { resolvePayload } from '@/features/page-builder/lib/payload-resolver'

export interface EnhancedFormBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function EnhancedFormBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: EnhancedFormBlockProps): React.ReactElement {
    const { toast } = useToast()
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''
    const { data: collection, isLoading: collectionLoading } = useCollection(collectionName)
    const createRecord = useCreateRecord(collectionName)
    const [formData, setFormData] = useState<Record<string, any>>({})
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Generate form schema from collection fields
    const generateFormSchema = (): ComponentSchema => {
        if (!collection || !collection.fields) {
            return {
                'x-component': 'Card',
                title: 'Form',
                properties: {
                    form: {
                        'x-decorator': 'FormLayout',
                        'x-decorator-props': {
                            columns: 1,
                            gap: 4,
                        },
                        properties: {},
                    },
                },
            }
        }

        // Get selected fields from block props, or use all fields by default
        const selectedFieldNames = block.schema?.['x-component-props']?.selectedFields || 
            collection.fields
                .filter(f => f.name !== 'id' && f.name !== 'created' && f.name !== 'updated')
                .map(f => f.name)
        
        // Get field layout and columns for multi-column support
        const fieldLayout = block.schema?.['x-component-props']?.fieldLayout || [] as Array<{ fieldName: string; columnIndex: number; order: number }>
        const columns = block.schema?.['x-component-props']?.columns || 1
        
        // Get field order if specified, but only include selected fields
        const fieldOrder = block.schema?.['x-component-props']?.fieldOrder || selectedFieldNames
        
        // Get field configurations (component type overrides)
        const fieldConfigs = block.schema?.['x-component-props']?.fieldConfigs || {} as Record<string, { componentType?: string }>
        
        const formProperties: Record<string, any> = {}
        
        // Determine field order based on layout or fallback to fieldOrder
        let orderedSelectedFields: string[]
        
        if (fieldLayout.length > 0 && columns > 1) {
            // Use layout-based organization
            orderedSelectedFields = fieldLayout
                .filter((item: { fieldName: string; columnIndex: number; order: number }) => 
                    selectedFieldNames.includes(item.fieldName)
                )
                .sort((a: { fieldName: string; columnIndex: number; order: number }, b: { fieldName: string; columnIndex: number; order: number }) => {
                    if (a.columnIndex !== b.columnIndex) {
                        return a.columnIndex - b.columnIndex
                    }
                    return a.order - b.order
                })
                .map((item: { fieldName: string; columnIndex: number; order: number }) => item.fieldName)
        } else {
            // Fallback to ordered list
            orderedSelectedFields = fieldOrder.filter((fieldName: string) => 
                selectedFieldNames.includes(fieldName)
            )
        }
        
        orderedSelectedFields.forEach((fieldName: string) => {
            const field = collection.fields.find(f => f.name === fieldName)
            if (!field || field.name === 'id' || field.name === 'created' || field.name === 'updated') {
                return // Skip system fields or fields not in collection
            }

            let component = 'Input'
            let componentProps: Record<string, any> = {}
            let enumOptions: Array<{ label: string; value: any }> | undefined = undefined

            // Check if field has a configured component type
            const fieldConfig = fieldConfigs[fieldName]
            const configuredComponentType = fieldConfig?.componentType

            if (configuredComponentType) {
                // Use configured component type
                component = configuredComponentType
                
                // Map component types to actual schema component names
                if (configuredComponentType === 'InputNumber') {
                    component = 'Input'
                    componentProps.type = 'number'
                } else if (configuredComponentType === 'InputDate') {
                    component = 'Input'
                    componentProps.type = 'date'
                } else if (configuredComponentType === 'Textarea') {
                    component = 'Textarea'
                    componentProps.rows = 4
                } else if (configuredComponentType === 'Checkbox') {
                    component = 'Checkbox'
                } else if (configuredComponentType === 'Select') {
                    component = 'Select'
                } else {
                    component = configuredComponentType
                }
            } else {
                // Auto-detect based on field type and dropdown config
                const dropdownConfig = (field as any).dropdownConfig
                if (field.type === 'string' && dropdownConfig?.enabled) {
                    component = 'Select'
                    // Dropdown options will be handled by SchemaSelect component
                    // It will use either manual options or collection-based options
                } else {
                    switch (field.type) {
                        case 'string':
                            // Default to Input, can be overridden if needed
                            component = 'Input'
                            break
                        case 'number':
                            component = 'Input'
                            componentProps.type = 'number'
                            break
                        case 'boolean':
                            component = 'Checkbox'
                            break
                        case 'date':
                            component = 'Input'
                            componentProps.type = 'date'
                            break
                        case 'json':
                            component = 'Textarea'
                            componentProps.rows = 4
                            break
                        default:
                            component = 'Input'
                    }
                }
            }
            
            // If it's a Select component, check for dropdown config from fieldConfigs or field.dropdownConfig
            const dropdownConfig = (field as any).dropdownConfig
            
            if (component === 'Select') {
                // First check fieldConfigs (from form layout editor)
                if (fieldConfig?.dropdownSource === 'collection' && fieldConfig.dropdownCollection) {
                    componentProps = {
                        ...componentProps,
                        dropdownCollection: fieldConfig.dropdownCollection,
                        dropdownLabelField: fieldConfig.dropdownLabelField,
                        dropdownValueField: fieldConfig.dropdownValueField || 'id',
                    }
                } else if (fieldConfig?.dropdownSource === 'manual' && fieldConfig.dropdownOptions) {
                    enumOptions = fieldConfig.dropdownOptions.map((opt: any) => ({
                        label: opt.label || String(opt.value),
                        value: opt.value,
                    }))
                }
                // Fallback to field's dropdownConfig (from collection definition)
                else if (dropdownConfig?.enabled) {
                    if (dropdownConfig.source === 'collection' && dropdownConfig.collection) {
                        componentProps = {
                            ...componentProps,
                            dropdownCollection: dropdownConfig.collection,
                            dropdownLabelField: dropdownConfig.labelField,
                            dropdownValueField: dropdownConfig.valueField || 'id',
                        }
                    } else if (dropdownConfig.source === 'manual' && dropdownConfig.options) {
                        enumOptions = dropdownConfig.options.map((opt: any) => ({
                            label: opt.label || String(opt.value),
                            value: opt.value,
                        }))
                    }
                }
            }
            
            // Apply field format for validation and input type
            const fieldFormat = (field as any).format
            if (fieldFormat && component === 'Input') {
                switch (fieldFormat) {
                    case 'phone':
                        componentProps.type = 'tel'
                        componentProps.pattern = '[0-9\\s\\-\\(\\)\\+]*'
                        componentProps.placeholder = '(555) 123-4567'
                        break
                    case 'email':
                        componentProps.type = 'email'
                        break
                    case 'url':
                        componentProps.type = 'url'
                        break
                    case 'currency':
                    case 'number':
                        componentProps.type = 'number'
                        componentProps.step = fieldFormat === 'currency' ? '0.01' : '1'
                        break
                    case 'integer':
                        componentProps.type = 'number'
                        componentProps.step = '1'
                        break
                }
            }

            formProperties[field.name] = {
                'x-component': component,
                'x-decorator': 'FormItem',
                title: field.label || field.name,
                name: field.name,
                required: field.required || false,
                'x-component-props': {
                    ...componentProps,
                    // Add dropdown collection info for Select component (collection-based)
                    ...(component === 'Select' && dropdownConfig?.enabled && dropdownConfig.source === 'collection' ? {
                        dropdownCollection: dropdownConfig.collection,
                        dropdownLabelField: dropdownConfig.labelField,
                        dropdownValueField: dropdownConfig.valueField || 'id',
                    } : {}),
                    // Add manual options for Select component
                    ...(component === 'Select' && dropdownConfig?.enabled && dropdownConfig.source === 'manual' && enumOptions ? {
                        options: enumOptions,
                    } : {}),
                },
                // Add enum for Select if it's a dropdown with manual options
                ...(component === 'Select' && enumOptions ? { enum: enumOptions } : {}),
            }
        })

        return {
            'x-component': 'Card',
            title: block.schema?.['x-component-props']?.title || 'Form',
            description: block.schema?.['x-component-props']?.description || '',
            properties: {
                form: {
                    'x-decorator': 'FormLayout',
                    'x-decorator-props': {
                        columns: columns,
                        gap: 4,
                    },
                    properties: formProperties,
                },
            },
        }
    }

    const handleFormChange = (newValue: Record<string, any>) => {
        // SchemaRenderer passes nested values based on schema structure
        // The form schema has: properties.form.properties.{fieldName}
        // So changes come as: { form: { fieldName: value } }
        if (newValue && typeof newValue === 'object') {
            if (newValue.form) {
                // Nested form structure
                setFormData(newValue.form)
            } else {
                // Direct field updates (when field is at root level)
                setFormData(prev => ({ ...prev, ...newValue }))
            }
        }
    }

    const handleSubmit = async (e?: React.FormEvent) => {
        if (e) {
            e.preventDefault()
        }

        if (!collectionName) {
            toast({
                title: 'Configuration Error',
                description: 'Please select a collection in the block properties.',
                variant: 'destructive',
            })
            return
        }

        // Validate required fields
        if (collection && collection.fields) {
            const missingFields: string[] = []
            collection.fields.forEach(field => {
                if (field.required && !formData[field.name]) {
                    missingFields.push(field.label || field.name)
                }
            })
            
            if (missingFields.length > 0) {
                toast({
                    title: 'Validation Error',
                    description: `Please fill in required fields: ${missingFields.join(', ')}`,
                    variant: 'destructive',
                })
                return
            }
        }

        setIsSubmitting(true)
        try {
            // Create the record first
            const createdRecord = await createRecord.mutateAsync(formData)
            
            // Execute flow if configured
            const flowId = block.schema?.['x-component-props']?.flowId
            const flowPayloadConfig = block.schema?.['x-component-props']?.flowPayloadConfig
            
            if (flowId) {
                try {
                    // Resolve payload using configured mappings or default
                    const payload = resolvePayload(flowPayloadConfig, {
                        formData,
                        record: createdRecord,
                        recordId: createdRecord?.id,
                        collection: block.schema?.['x-component-props']?.collectionName,
                    })
                    
                    console.log('Executing flow:', { 
                        flowId, 
                        payload,
                        flowPayloadConfig,
                        formData,
                        createdRecord 
                    })
                    
                    const flowResponse = await pagesApi.executeFlow({
                        flowId,
                        payload,
                        async: true, // Execute asynchronously
                    })
                    
                    console.log('Flow execution response:', flowResponse)
                    
                    // Check if response indicates success
                    if (flowResponse && flowResponse.success !== false) {
                        toast({
                            title: 'Success',
                            description: `Form submitted and flow triggered successfully! Flow Run ID: ${flowResponse.flowRunId || 'N/A'}`,
                        })
                    } else {
                        const errorMsg = flowResponse?.error || 'Flow execution failed'
                        console.error('Flow execution returned error:', errorMsg)
                        toast({
                            title: 'Form submitted',
                            description: `Record created, but flow execution failed: ${errorMsg}. Please check that the flow is enabled.`,
                            variant: 'destructive',
                        })
                    }
                } catch (flowError: any) {
                    // Log flow execution error with full details
                    const errorMessage = flowError?.response?.data?.error || 
                                        flowError?.message || 
                                        flowError?.response?.data?.message ||
                                        'Unknown error'
                    
                    const responseData = flowError?.response?.data
                    
                    console.error('Flow execution error:', {
                        error: flowError,
                        flowId,
                        errorMessage,
                        status: flowError?.response?.status,
                        statusText: flowError?.response?.statusText,
                        responseData: responseData,
                        requestPayload: {
                            flowId,
                            payload: resolvePayload(flowPayloadConfig, {
                                formData,
                                record: createdRecord,
                                recordId: createdRecord?.id,
                                collection: block.schema?.['x-component-props']?.collectionName,
                            }),
                        },
                    })
                    
                    // Show detailed error message
                    let userFriendlyMessage = errorMessage
                    if (errorMessage.includes('Project ID is required')) {
                        userFriendlyMessage = 'Authentication error: Please ensure you are logged in and have a project selected.'
                    } else if (errorMessage.includes('Flow not found')) {
                        userFriendlyMessage = 'Flow not found. Please check that the flow ID is correct and the flow exists in your project.'
                    } else if (errorMessage.includes('Flow is not enabled')) {
                        userFriendlyMessage = 'Flow is not enabled. Please enable the flow in the flows list before using it in forms.'
                    }
                    
                    toast({
                        title: 'Form submitted',
                        description: `Record created, but flow execution failed: ${userFriendlyMessage}`,
                        variant: 'destructive',
                    })
                }
            } else {
                toast({
                    title: 'Success',
                    description: 'Form submitted successfully!',
                })
            }
            // Reset form
            setFormData({})
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error?.message || 'Failed to submit form. Please try again.',
                variant: 'destructive',
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    if (collectionLoading) {
        return (
            <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading form...</span>
                </div>
            </div>
        )
    }

    if (!collectionName) {
        return (
            <div className="p-4 border rounded-lg bg-muted/50">
                <div className="text-sm text-muted-foreground">
                    <p className="font-medium mb-1">No collection selected</p>
                    <p>Select a collection in the properties panel to generate form fields.</p>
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

    const formSchema = generateFormSchema()

    // Prepare value structure for SchemaRenderer
    const formValue = {
        form: formData,
    }

    return (
        <div className="p-4 border rounded-lg bg-background">
            <form onSubmit={handleSubmit} className="space-y-4">
                <SchemaRenderer
                    schema={formSchema}
                    value={formValue}
                    onChange={handleFormChange}
                />
                {/* Always show submit button - forms need submit buttons to be functional */}
                <div className="mt-6 flex justify-end">
                    <Button
                        type="submit"
                        disabled={isSubmitting || !collectionName}
                        size="lg"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Submitting...
                            </>
                        ) : (
                            block.schema?.['x-component-props']?.submitLabel || 'Submit'
                        )}
                    </Button>
                </div>
            </form>
        </div>
    )
}

