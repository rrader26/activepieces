import React, { useState, useEffect, useRef } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { SearchableSelect } from '@/components/custom/searchable-select'
import { MultiSelectPieceProperty } from '@/components/custom/multi-select-piece-property'
import { JsonEditor } from '@/components/custom/json-editor'
import { X, Plus, Trash2 } from 'lucide-react'
import { useFlobyteNode, useTestFlobyteNode, useFlobyteConnections } from '../lib/flobyte-hooks'
import { flobyteApi } from '../lib/flobyte-api'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ReadMoreDescription } from '@/components/ui/read-more-description'
import { FlobyteTextInputWithMentions } from './flobyte-text-input-with-mentions'
import { Play, Loader2 } from 'lucide-react'
import { toast } from '@/components/ui/use-toast'

interface FlobyteNodeSettingsProps {
    nodeId: string | null
    nodeData: any
    onClose: () => void
    onSave: (nodeId: string, data: any) => void
    nodes?: any[] // All nodes in the flow for variable references
    edges?: any[] // All edges in the flow for variable references
}

export const FlobyteNodeSettings: React.FC<FlobyteNodeSettingsProps> = ({
    nodeId,
    nodeData,
    onClose,
    onSave,
    nodes = [],
    edges = [],
}) => {
    const { data: nodeDefinition, isLoading, error } = useFlobyteNode(nodeData?.name)
    const [formData, setFormData] = useState<Record<string, any>>({})
    const [asyncOptions, setAsyncOptions] = useState<Record<string, Array<{ label: string; value: string }>>>({})
    const [loadingOptions, setLoadingOptions] = useState<Record<string, boolean>>({})
    const { mutate: testNode, isPending: isTesting } = useTestFlobyteNode()
    const [testResult, setTestResult] = useState<{ success: boolean; output?: any; error?: string } | null>(null)

    // Get credential names that this node requires
    const credentialNames = nodeDefinition?.credential?.credentialNames || []
    
    // Load Activepieces connections for credential fields
    // Try to match by piece name or use all connections
    const { data: connectionsData } = useFlobyteConnections()
    const availableConnections = connectionsData || []

    // Debug logging
    useEffect(() => {
        if (nodeDefinition) {
            console.log('[FlobyteNodeSettings] Node definition loaded:', {
                name: nodeDefinition.name,
                inputParams: nodeDefinition.inputParams,
                inputParamsLength: nodeDefinition.inputParams?.length || 0,
            })
        }
        if (error) {
            console.error('[FlobyteNodeSettings] Error loading node:', error)
        }
    }, [nodeDefinition, error])

    useEffect(() => {
        if (nodeData && nodeDefinition) {
            // Initialize form data from node data
            // Merge existing inputs with defaults from node definition
            const existingInputs = nodeData.inputs || {}
            const defaultInputs: Record<string, any> = {}
            
            if (nodeDefinition.inputParams && Array.isArray(nodeDefinition.inputParams)) {
                nodeDefinition.inputParams.forEach((param: any) => {
                    const paramName = param.name
                    
                    // Handle array types - ensure they're arrays
                    if (param.type === 'array') {
                        if (existingInputs[paramName]) {
                            // Ensure existing value is an array
                            defaultInputs[paramName] = Array.isArray(existingInputs[paramName]) 
                                ? existingInputs[paramName] 
                                : (existingInputs[paramName] ? [existingInputs[paramName]] : (param.default || []))
                        } else if (param.default !== undefined) {
                            defaultInputs[paramName] = Array.isArray(param.default) ? param.default : (param.default ? [param.default] : [])
                        } else {
                            defaultInputs[paramName] = []
                        }
                    } else if (param.default !== undefined && !(paramName in existingInputs)) {
                        defaultInputs[paramName] = param.default
                    }
                })
            }
            
            setFormData({
                ...defaultInputs,
                ...existingInputs,
            })
        } else if (nodeData) {
            // Fallback if nodeDefinition not loaded yet
            // Also handle array types in existing data
            const processedInputs: Record<string, any> = {}
            Object.keys(nodeData.inputs || {}).forEach((key) => {
                const value = nodeData.inputs[key]
                // If value is an object but not an array, try to convert it
                if (value && typeof value === 'object' && !Array.isArray(value)) {
                    // This might be a single array item that should be wrapped
                    processedInputs[key] = [value]
                } else {
                    processedInputs[key] = value
                }
            })
            setFormData(processedInputs)
        }
    }, [nodeData, nodeDefinition])

    const inputParams = (nodeDefinition?.inputParams && Array.isArray(nodeDefinition.inputParams)) 
        ? nodeDefinition.inputParams 
        : []

    // Fetch asyncOptions for all parameters that need them
    useEffect(() => {
        if (!nodeDefinition || !nodeData?.name) return

        const fetchAsyncOptions = async () => {
            const asyncParams = inputParams.filter((param: any) => 
                param.type === 'asyncOptions' || param.type === 'asyncMultiOptions'
            )

            for (const param of asyncParams) {
                if (param.loadMethod && !asyncOptions[param.name] && !loadingOptions[param.name]) {
                    setLoadingOptions((prev) => ({ ...prev, [param.name]: true }))
                    try {
                        const options = await flobyteApi.getNodeOptions(nodeData.name, {
                            loadMethod: param.loadMethod,
                            nodeData: {
                                ...formData,
                            },
                            previousNodes: nodes.map((n: any) => ({
                                id: n.id,
                                data: n.data,
                            })),
                            currentNode: {
                                id: nodeId,
                                data: {
                                    ...nodeData,
                                    inputs: formData,
                                },
                            },
                        })
                        setAsyncOptions((prev) => ({
                            ...prev,
                            [param.name]: options.map((opt: any) => ({
                                value: opt.value || opt.name || opt,
                                label: opt.label || opt.name || opt.value || opt,
                            })),
                        }))
                    } catch (err) {
                        console.error(`[Flobyte] Error loading options for ${param.name}:`, err)
                        toast({
                            title: 'Error',
                            description: `Failed to load options for ${param.label || param.name}`,
                            variant: 'destructive',
                        })
                    } finally {
                        setLoadingOptions((prev) => ({ ...prev, [param.name]: false }))
                    }
                }
            }
        }

        fetchAsyncOptions()
    }, [nodeDefinition, nodeData?.name, inputParams, formData, nodes, nodeId])

    const handleSave = () => {
        if (nodeId) {
            onSave(nodeId, formData)
            onClose()
        }
    }

    // Debug: Log what we have
    if (nodeId && nodeData) {
        console.log('[FlobyteNodeSettings] Render state:', {
            nodeId,
            nodeDataName: nodeData?.name,
            nodeDefinition: nodeDefinition ? {
                name: nodeDefinition.name,
                hasInputParams: !!nodeDefinition.inputParams,
                inputParamsType: typeof nodeDefinition.inputParams,
                inputParamsLength: Array.isArray(nodeDefinition.inputParams) ? nodeDefinition.inputParams.length : 'not array',
                inputParams: nodeDefinition.inputParams,
            } : null,
            isLoading,
            error,
            inputParamsLength: inputParams.length,
        })
    }

    if (!nodeId || !nodeData) {
        return null
    }

    const renderInputField = (param: any) => {
        const paramName = param.name
        const paramLabel = param.label || paramName
        const paramType = param.type || 'string'
        const paramValue = formData[paramName] ?? param.default ?? ''

        // Handle hidden parameters
        if (param.hidden) {
            return null
        }

        // Check if this is a credential field - show Activepieces connections
        const isCredentialField = credentialNames.includes(paramName)

        // Handle credential fields - show Activepieces connections
        if (isCredentialField && availableConnections.length > 0) {
            const connectionOptions = availableConnections.map((conn) => ({
                label: conn.displayName || conn.externalId,
                value: conn.externalId,
            }))

            return (
                <div key={paramName} className="flex flex-col gap-1">
                    <Label>
                        <span>{paramLabel}</span>
                        {!param.optional && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    <SearchableSelect
                        options={connectionOptions}
                        value={typeof paramValue === 'string' ? paramValue : String(paramValue || '')}
                        onChange={(value) =>
                            setFormData((prev) => ({
                                ...prev,
                                [paramName]: value,
                            }))
                        }
                        placeholder={param.placeholder || 'Select a connection'}
                        showDeselect={param.optional}
                    />
                    {param.description && (
                        <ReadMoreDescription text={param.description || 'Select an Activepieces connection'} />
                    )}
                </div>
            )
        }

        // Handle array type - render array items with their fields
        if (paramType === 'array' && param.array && Array.isArray(param.array)) {
            const arrayItems = Array.isArray(paramValue) ? paramValue : (paramValue ? [paramValue] : (param.default || []))
            
            const handleArrayItemChange = (itemIndex: number, fieldName: string, value: any) => {
                const updatedItems = [...arrayItems]
                if (!updatedItems[itemIndex]) {
                    // Initialize new item with defaults
                    updatedItems[itemIndex] = {}
                    param.array.forEach((fieldDef: any) => {
                        updatedItems[itemIndex][fieldDef.name] = fieldDef.default || ''
                    })
                }
                updatedItems[itemIndex][fieldName] = value
                setFormData((prev) => ({
                    ...prev,
                    [paramName]: updatedItems,
                }))
            }

            const handleAddArrayItem = () => {
                const newItem: any = {}
                param.array.forEach((fieldDef: any) => {
                    newItem[fieldDef.name] = fieldDef.default || ''
                })
                const updatedItems = [...arrayItems, newItem]
                setFormData((prev) => ({
                    ...prev,
                    [paramName]: updatedItems,
                }))
            }

            const handleDeleteArrayItem = (index: number) => {
                const updatedItems = arrayItems.filter((_: any, i: number) => i !== index)
                setFormData((prev) => ({
                    ...prev,
                    [paramName]: updatedItems,
                }))
            }

            return (
                <div key={paramName} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                        <Label>
                            <span>{paramLabel}</span>
                            {!param.optional && <span className="text-destructive ml-1">*</span>}
                        </Label>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleAddArrayItem}
                        >
                            <Plus className="h-4 w-4 mr-1" />
                            Add
                        </Button>
                    </div>
                    {param.description && (
                        <ReadMoreDescription text={param.description} />
                    )}
                    <div className="space-y-4 mt-2">
                    
                    {arrayItems.map((item: any, itemIndex: number) => {
                        // Group fields by type for better organization
                        const typeField = param.array.find((f: any) => f.name === 'type')
                        const currentType = item.type || typeField?.default || 'string'
                        
                        // Filter fields based on show/hide logic
                        const visibleFields = param.array.filter((fieldDef: any) => {
                            // Handle show logic
                            if (fieldDef.show) {
                                const showCondition = Object.keys(fieldDef.show)[0]
                                if (showCondition.includes('$index')) {
                                    // Handle array index conditions
                                    const [fieldPath, expectedValue] = showCondition.split('=')
                                    const fieldName = fieldPath.split('.')[0]
                                    if (item[fieldName] !== expectedValue) {
                                        return false
                                    }
                                } else {
                                    const [fieldPath, expectedValue] = showCondition.split('=')
                                    const fieldName = fieldPath.split('.')[0]
                                    if (item[fieldName] !== expectedValue) {
                                        return false
                                    }
                                }
                            }
                            // Handle hide logic
                            if (fieldDef.hide) {
                                const hideCondition = Object.keys(fieldDef.hide)[0]
                                if (hideCondition.includes('$index')) {
                                    const [fieldPath, expectedValue] = hideCondition.split('=')
                                    const fieldName = fieldPath.split('.')[0]
                                    if (item[fieldName] === expectedValue) {
                                        return false
                                    }
                                } else {
                                    const [fieldPath, expectedValue] = hideCondition.split('=')
                                    const fieldName = fieldPath.split('.')[0]
                                    if (item[fieldName] === expectedValue) {
                                        return false
                                    }
                                }
                            }
                            return true
                        })

                        const renderField = (fieldDef: any) => {
                            const fieldValue = item[fieldDef.name] ?? fieldDef.default ?? ''
                            const isValueField = fieldDef.name === 'value1' || fieldDef.name === 'value2'
                            
                            return (
                                <div key={fieldDef.name} className="space-y-2">
                                    <Label htmlFor={`${paramName}-${itemIndex}-${fieldDef.name}`} className="text-sm">
                                        {fieldDef.label || fieldDef.name}
                                        {!fieldDef.optional && <span className="text-destructive ml-1">*</span>}
                                    </Label>
                                    
                                    {fieldDef.type === 'options' ? (
                                        <SearchableSelect
                                            options={(fieldDef.options || []).map((option: any) => {
                                                const optionValue = typeof option === 'string' ? option : option.value || option.name
                                                const optionLabel = typeof option === 'string' ? option : option.label || option.name || optionValue
                                                return {
                                                    value: optionValue,
                                                    label: optionLabel,
                                                }
                                            })}
                                            value={fieldValue}
                                            onChange={(value) => handleArrayItemChange(itemIndex, fieldDef.name, value)}
                                            placeholder={fieldDef.placeholder || 'Select an option'}
                                            showDeselect={fieldDef.optional}
                                        />
                                    ) : fieldDef.type === 'number' ? (
                                        <Input
                                            id={`${paramName}-${itemIndex}-${fieldDef.name}`}
                                            type="number"
                                            value={typeof fieldValue === 'number' ? fieldValue : fieldValue || ''}
                                            onChange={(e) => handleArrayItemChange(itemIndex, fieldDef.name, e.target.value ? Number(e.target.value) : '')}
                                            placeholder={fieldDef.placeholder}
                                            className="h-9"
                                        />
                                    ) : fieldDef.type === 'boolean' ? (
                                        <div className="flex items-center space-x-2">
                                            <Switch
                                                id={`${paramName}-${itemIndex}-${fieldDef.name}`}
                                                checked={Boolean(fieldValue)}
                                                onCheckedChange={(checked) => handleArrayItemChange(itemIndex, fieldDef.name, checked)}
                                            />
                                            <Label htmlFor={`${paramName}-${itemIndex}-${fieldDef.name}`} className="font-normal text-sm">
                                                {fieldDef.description || 'Enable'}
                                            </Label>
                                        </div>
                                    ) : isValueField ? (
                                        // Use mention input for value1 and value2 to enable data selector
                                        <FlobyteTextInputWithMentions
                                            initialValue={typeof fieldValue === 'string' ? fieldValue : String(fieldValue || '')}
                                            onChange={(value) => handleArrayItemChange(itemIndex, fieldDef.name, value)}
                                            placeholder="" // Empty placeholder - data selector will appear on focus
                                            disabled={false}
                                            nodes={nodes}
                                            currentNodeId={nodeId || undefined}
                                            className="min-h-[36px]"
                                        />
                                    ) : (
                                        <Input
                                            id={`${paramName}-${itemIndex}-${fieldDef.name}`}
                                            value={typeof fieldValue === 'string' ? fieldValue : String(fieldValue || '')}
                                            onChange={(e) => handleArrayItemChange(itemIndex, fieldDef.name, e.target.value)}
                                            placeholder={fieldDef.placeholder}
                                            className="h-9"
                                        />
                                    )}
                                    {fieldDef.description && (
                                        <p className="text-xs text-muted-foreground">{fieldDef.description}</p>
                                    )}
                                </div>
                            )
                        }

                        return (
                            <Card key={itemIndex} className="relative border-2">
                                <CardHeader className="pb-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className="font-semibold">
                                                Condition {itemIndex + 1}
                                            </Badge>
                                            {currentType && (
                                                <Badge variant="accent" className="text-xs">
                                                    {currentType}
                                                </Badge>
                                            )}
                                        </div>
                                        {arrayItems.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleDeleteArrayItem(itemIndex)}
                                                className="text-destructive hover:text-destructive h-8 w-8 p-0"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {/* Type field first */}
                                    {typeField && (
                                        <div className="pb-2 border-b">
                                            {renderField(typeField)}
                                        </div>
                                    )}
                                    
                                    {/* Organize condition fields in a logical flow */}
                                    {(() => {
                                        const value1Field = visibleFields.find((f: any) => f.name === 'value1')
                                        const operationField = visibleFields.find((f: any) => f.name === 'operation')
                                        const value2Field = visibleFields.find((f: any) => f.name === 'value2')
                                        const otherFields = visibleFields.filter((f: any) => 
                                            f.name !== 'type' && f.name !== 'value1' && f.name !== 'operation' && f.name !== 'value2'
                                        )

                                        return (
                                            <>
                                                {/* Value 1, Operation, Value 2 in a compact row layout */}
                                                {(value1Field || operationField || value2Field) && (
                                                    <div className="space-y-3">
                                                        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                                                            Condition Logic
                                                        </div>
                                                        <div className="grid grid-cols-12 gap-3 items-start">
                                                            {value1Field && (
                                                                <div className="col-span-4 flex flex-col">
                                                                    {renderField(value1Field)}
                                                                </div>
                                                            )}
                                                            {operationField && (
                                                                <div className="col-span-4 flex flex-col">
                                                                    {renderField(operationField)}
                                                                </div>
                                                            )}
                                                            {value2Field && (
                                                                <div className="col-span-4 flex flex-col">
                                                                    {renderField(value2Field)}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                                
                                                {/* Other fields in a grid */}
                                                {otherFields.length > 0 && (
                                                    <div className="grid grid-cols-2 gap-4 pt-2 border-t">
                                                        {otherFields.map((fieldDef: any) => (
                                                            <div key={fieldDef.name}>
                                                                {renderField(fieldDef)}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </>
                                        )
                                    })()}
                                </CardContent>
                            </Card>
                        )
                    })}
                    
                    {arrayItems.length === 0 && (
                        <div className="text-sm text-muted-foreground text-center py-4">
                            No items. Click "Add" to create one.
                        </div>
                    )}
                    </div>
                </div>
            )
        }

        // Handle options/select dropdown
        if (paramType === 'options' || paramType === 'asyncOptions') {
            const options = paramType === 'asyncOptions' 
                ? (asyncOptions[paramName] || [])
                : (param.options || [])

            return (
                <div key={paramName} className="flex flex-col gap-1">
                    <Label>
                        <span>{paramLabel}</span>
                        {!param.optional && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    <SearchableSelect
                        options={options.map((option: any) => {
                            const optionValue = typeof option === 'string' ? option : option.value || option.name
                            const optionLabel = typeof option === 'string' ? option : option.label || option.name || optionValue
                            return {
                                value: optionValue,
                                label: optionLabel,
                            }
                        })}
                        value={paramValue}
                        onChange={(value) =>
                            setFormData((prev) => ({
                                ...prev,
                                [paramName]: value,
                            }))
                        }
                        placeholder={
                            loadingOptions[paramName] 
                                ? 'Loading options...' 
                                : (param.placeholder || 'Select an option')
                        }
                        showDeselect={param.optional}
                        disabled={loadingOptions[paramName]}
                    />
                    {param.description && (
                        <ReadMoreDescription text={param.description} />
                    )}
                </div>
            )
        }

        // Handle multi-select
        if (paramType === 'multiOptions' || paramType === 'asyncMultiOptions') {
            const options = param.options || []
            const currentValues = Array.isArray(paramValue) ? paramValue : paramValue ? [paramValue] : []
            
            return (
                <div key={paramName} className="flex flex-col gap-1">
                    <Label>
                        <span>{paramLabel}</span>
                        {!param.optional && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    <MultiSelectPieceProperty
                        placeholder={param.placeholder || 'Select options'}
                        options={options.map((option: any) => {
                            const optionValue = typeof option === 'string' ? option : option.value || option.name
                            const optionLabel = typeof option === 'string' ? option : option.label || option.name || optionValue
                            return {
                                value: optionValue,
                                label: optionLabel,
                            }
                        })}
                        onChange={(values) =>
                            setFormData((prev) => ({
                                ...prev,
                                [paramName]: values,
                            }))
                        }
                        initialValues={currentValues}
                        showDeselect={param.optional}
                    />
                    {param.description && (
                        <ReadMoreDescription text={param.description} />
                    )}
                </div>
            )
        }

        // Handle boolean/switch
        if (paramType === 'boolean') {
            return (
                <div key={paramName} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                        <Label className="space-y-0.5">
                            <span>{paramLabel}</span>
                            {!param.optional && <span className="text-destructive ml-1">*</span>}
                        </Label>
                        <Switch
                            id={paramName}
                            checked={Boolean(paramValue)}
                            onCheckedChange={(checked) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    [paramName]: checked,
                                }))
                            }
                        />
                    </div>
                    {param.description && (
                        <ReadMoreDescription text={param.description} />
                    )}
                </div>
            )
        }

        // Handle JSON
        if (paramType === 'json' || paramType === 'object') {
            const jsonValue = typeof paramValue === 'string' 
                ? (() => {
                    try {
                        return JSON.parse(paramValue)
                    } catch {
                        return {}
                    }
                })()
                : paramValue || {}
            
            // Create a ref object without using useRef hook (to avoid hooks in render function)
            const jsonFieldRef = { current: null }
            
            return (
                <div key={paramName} className="flex flex-col gap-1">
                    <Label>
                        <span>{paramLabel}</span>
                        {!param.optional && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    <JsonEditor
                        field={{
                            value: jsonValue,
                            onChange: (value: any) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    [paramName]: value,
                                })),
                            onBlur: () => {},
                            name: paramName,
                            ref: jsonFieldRef,
                        } as any}
                        readonly={false}
                    />
                    {param.description && (
                        <ReadMoreDescription text={param.description} />
                    )}
                </div>
            )
        }

        // Handle code - use regular textarea (no data selector for code blocks)
        if (paramType === 'code') {
            return (
                <div key={paramName} className="flex flex-col gap-1" data-code-input="true">
                    <Label>
                        <span>{paramLabel}</span>
                        {!param.optional && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    <Textarea
                        id={paramName}
                        value={typeof paramValue === 'string' ? paramValue : String(paramValue || '')}
                        onChange={(e) =>
                            setFormData((prev) => ({
                                ...prev,
                                [paramName]: e.target.value,
                            }))
                        }
                        placeholder={param.placeholder || 'Enter code...'}
                        className="min-h-[200px] font-mono text-xs"
                    />
                    {param.description && (
                        <ReadMoreDescription text={param.description} />
                    )}
                </div>
            )
        }

        // Handle number
        if (paramType === 'number') {
            return (
                <div key={paramName} className="flex flex-col gap-1">
                    <Label>
                        <span>{paramLabel}</span>
                        {!param.optional && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    <Input
                        id={paramName}
                        type="number"
                        value={typeof paramValue === 'number' ? paramValue : paramValue || ''}
                        onChange={(e) =>
                            setFormData((prev) => ({
                                ...prev,
                                [paramName]: e.target.value ? Number(e.target.value) : '',
                            }))
                        }
                        placeholder={param.placeholder}
                    />
                    {param.description && (
                        <ReadMoreDescription text={param.description} />
                    )}
                </div>
            )
        }

        // Handle textarea (string with rows) - use mention input for variable references
        if (paramType === 'textarea' || (paramType === 'string' && param.rows)) {
            return (
                <div key={paramName} className="flex flex-col gap-1">
                    <Label>
                        <span>{paramLabel}</span>
                        {!param.optional && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    <FlobyteTextInputWithMentions
                        initialValue={paramValue}
                        onChange={(value) =>
                            setFormData((prev) => ({
                                ...prev,
                                [paramName]: value,
                            }))
                        }
                        placeholder={param.placeholder}
                        disabled={false}
                        nodes={nodes}
                        currentNodeId={nodeId || undefined}
                        className="min-h-[100px]"
                    />
                    {param.description && (
                        <ReadMoreDescription text={param.description} />
                    )}
                </div>
            )
        }

        // Handle password
        if (paramType === 'password') {
            return (
                <div key={paramName} className="flex flex-col gap-1">
                    <Label>
                        <span>{paramLabel}</span>
                        {!param.optional && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    <Input
                        id={paramName}
                        type="password"
                        value={typeof paramValue === 'string' ? paramValue : String(paramValue || '')}
                        onChange={(e) =>
                            setFormData((prev) => ({
                                ...prev,
                                [paramName]: e.target.value,
                            }))
                        }
                        placeholder={param.placeholder}
                    />
                    {param.description && (
                        <ReadMoreDescription text={param.description} />
                    )}
                </div>
            )
        }

        // Default: string input - use mention input for variable references
        return (
            <div key={paramName} className="flex flex-col gap-1">
                <Label>
                    <span>{paramLabel}</span>
                    {!param.optional && <span className="text-destructive ml-1">*</span>}
                </Label>
                <FlobyteTextInputWithMentions
                    initialValue={paramValue}
                    onChange={(value) =>
                        setFormData((prev) => ({
                            ...prev,
                            [paramName]: value,
                        }))
                    }
                    placeholder={param.placeholder}
                    disabled={false}
                    nodes={nodes}
                    currentNodeId={nodeId || undefined}
                />
                {param.description && (
                    <ReadMoreDescription text={param.description} />
                )}
            </div>
        )
    }

    return (
        <div className="h-full flex flex-col bg-background border-l">
            {/* Header */}
            <div className="border-b p-4 flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-semibold">
                        {nodeData.label || nodeData.name || 'Node Configuration'}
                    </h2>
                    {nodeData.description && (
                        <p className="text-sm text-muted-foreground mt-1">
                            {nodeData.description}
                        </p>
                    )}
                </div>
                <Button variant="ghost" size="sm" onClick={onClose}>
                    <X className="h-4 w-4" />
                </Button>
            </div>

            {/* Content */}
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-4">
                    {inputParams.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            This node has no configurable parameters.
                        </p>
                    ) : (
                        inputParams
                            .filter((param: any) => !param.hidden)
                            .map((param: any) => renderInputField(param))
                    )}
                </div>
            </ScrollArea>

            {/* Footer */}
            <div className="border-t p-4 flex flex-col gap-3">
                {/* Test Result */}
                {testResult && (
                    <div className={`p-3 rounded-md text-sm ${
                        testResult.success 
                            ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' 
                            : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                    }`}>
                        <div className="font-semibold mb-1">
                            {testResult.success ? 'Test Successful' : 'Test Failed'}
                        </div>
                        {testResult.success && testResult.output && (
                            <pre className="text-xs overflow-auto max-h-32">
                                {JSON.stringify(testResult.output, null, 2)}
                            </pre>
                        )}
                        {!testResult.success && testResult.error && (
                            <div className="text-red-600 dark:text-red-400">{testResult.error}</div>
                        )}
                    </div>
                )}
                
                {/* Action Buttons */}
                <div className="flex justify-between gap-2">
                    <Button
                        variant="outline"
                        onClick={() => {
                            setTestResult(null)
                            testNode(
                                {
                                    nodeName: nodeData.name,
                                    request: {
                                        inputs: formData,
                                        credentials: nodeData.credential || {},
                                    },
                                },
                                {
                                    onSuccess: (result) => {
                                        setTestResult(result)
                                        if (result.success) {
                                            toast({
                                                title: 'Test Successful',
                                                description: 'Node executed successfully',
                                            })
                                        } else {
                                            toast({
                                                title: 'Test Failed',
                                                description: result.error || 'Node execution failed',
                                                variant: 'destructive',
                                            })
                                        }
                                    },
                                    onError: (error: any) => {
                                        setTestResult({
                                            success: false,
                                            error: error.message || 'Failed to test node',
                                        })
                                        toast({
                                            title: 'Test Failed',
                                            description: error.message || 'Failed to test node',
                                            variant: 'destructive',
                                        })
                                    },
                                }
                            )
                        }}
                        disabled={isTesting || !nodeData?.name}
                    >
                        {isTesting ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Testing...
                            </>
                        ) : (
                            <>
                                <Play className="h-4 w-4 mr-2" />
                                Test Node
                            </>
                        )}
                    </Button>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button onClick={handleSave}>Save</Button>
                    </div>
                </div>
            </div>
        </div>
    )
}
