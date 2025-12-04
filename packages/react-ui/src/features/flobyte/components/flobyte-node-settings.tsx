import React, { useState, useEffect, useRef, createRef, useMemo } from 'react'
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
import { piecesApi } from '@/features/pieces/lib/pieces-api'
import { useQuery, useMutation } from '@tanstack/react-query'
import { PropertyType } from '@activepieces/pieces-framework'
import { triggerEventsApi } from '@/features/flows/lib/trigger-events-api'
import { FlowTriggerType, FlowActionType, PieceTrigger, PieceAction, apId, TriggerTestStrategy } from '@activepieces/shared'
import { ActivepiecesNodeForm } from './activepieces-node-form'

interface FlobyteNodeSettingsProps {
    nodeId: string | null
    nodeData: any
    onClose: () => void
    onSave: (nodeId: string, data: any) => void
    nodes?: any[] // All nodes in the flow for variable references
    edges?: any[] // All edges in the flow for variable references
    flowId?: string // Flow ID for testing triggers
    onTestResult?: (nodeId: string, result: any) => void // Callback when test completes
}

export const FlobyteNodeSettings: React.FC<FlobyteNodeSettingsProps> = ({
    nodeId,
    nodeData,
    onClose,
    onSave,
    nodes = [],
    edges = [],
    flowId,
    onTestResult,
}) => {
    // Check if this is an Activepieces trigger or action (can't use Flobyte node API)
    const isActivepiecesNode = nodeData?.source === 'activepieces' || nodeData?.pieceName
    const isActivepiecesTrigger = isActivepiecesNode && (!!nodeData?.triggers || !!nodeData?.triggerName)
    const isActivepiecesAction = isActivepiecesNode && (!!nodeData?.actions || !!nodeData?.actionName)
    
    // Fetch piece metadata for Activepieces nodes to get trigger/action properties
    const { data: pieceMetadata, isLoading: isLoadingPieceMetadata, isFetching: isFetchingPieceMetadata } = useQuery({
        queryKey: ['piece-metadata', nodeData?.pieceName, nodeData?.pieceVersion],
        queryFn: async () => {
            if (!nodeData?.pieceName || !nodeData?.pieceVersion) return null
            return await piecesApi.get({
                name: nodeData.pieceName,
                version: nodeData.pieceVersion,
            })
        },
        enabled: isActivepiecesNode && !!nodeData?.pieceName && !!nodeData?.pieceVersion,
    })
    
    const isPieceMetadataLoading = isLoadingPieceMetadata || isFetchingPieceMetadata
    
    // Get triggers from piece metadata if available
    // First try nodeData.triggers, then pieceMetadata.triggers, then empty array
    const availableTriggers = useMemo(() => {
        if (nodeData?.triggers && Array.isArray(nodeData.triggers) && nodeData.triggers.length > 0) {
            return nodeData.triggers
        }
        if (pieceMetadata?.triggers) {
            return Object.values(pieceMetadata.triggers)
        }
        return []
    }, [nodeData?.triggers, pieceMetadata?.triggers])
    
    // Get actions from piece metadata if available
    // First try nodeData.actions, then pieceMetadata.actions, then empty array
    const availableActions = useMemo(() => {
        if (nodeData?.actions && Array.isArray(nodeData.actions) && nodeData.actions.length > 0) {
            return nodeData.actions
        }
        if (pieceMetadata?.actions) {
            return Object.values(pieceMetadata.actions)
        }
        return []
    }, [nodeData?.actions, pieceMetadata?.actions])
    
    // Only fetch Flobyte node definition if it's not an Activepieces trigger or action
    const { data: nodeDefinition, isLoading, error } = useFlobyteNode(
        (isActivepiecesTrigger || isActivepiecesAction) ? null : nodeData?.name
    )
    const [formData, setFormData] = useState<Record<string, any>>({})
    const [asyncOptions, setAsyncOptions] = useState<Record<string, Array<{ label: string; value: string }>>>({})
    const [loadingOptions, setLoadingOptions] = useState<Record<string, boolean>>({})
    const { mutate: testNode, isPending: isTesting } = useTestFlobyteNode()
    const { mutate: testActivepiecesTrigger, isPending: isTestingAPTrigger } = useMutation({
        mutationFn: async (request: {
            pieceName: string
            pieceVersion: string
            triggerName: string
            inputs: Record<string, any>
            testStrategy?: TriggerTestStrategy
        }) => {
            return flobyteApi.testActivepiecesTrigger(request)
        },
    })
    const [testResult, setTestResult] = useState<{ success: boolean; output?: any; error?: string } | null>(null)

    // Clear test result when node changes (this also runs on mount when nodeId is first set)
    useEffect(() => {
        setTestResult(null)
    }, [nodeId])

    // Helper function to normalize property options to an array format
    const normalizePropertyOptions = (options: any): Array<{ label: string; value: string }> => {
        if (!options) return []
        
        // If it's already an array
        if (Array.isArray(options)) {
            return options.map((opt: any) => {
                if (typeof opt === 'string') {
                    return { label: opt, value: opt }
                }
                if (typeof opt === 'number') {
                    return { label: String(opt), value: String(opt) }
                }
                if (typeof opt === 'object' && opt !== null) {
                    // Handle object options with label/value properties
                    // Try multiple common property names
                    const label = opt.label || opt.name || opt.displayName || opt.title || opt.text || opt.value || String(opt)
                    const value = opt.value !== undefined && opt.value !== null 
                        ? String(opt.value) 
                        : (opt.id !== undefined && opt.id !== null 
                            ? String(opt.id) 
                            : (opt.name || opt.key || String(opt)))
                    
                    // Ensure we don't return "[object Object]"
                    const finalLabel = typeof label === 'object' ? JSON.stringify(label) : String(label)
                    const finalValue = typeof value === 'object' ? JSON.stringify(value) : String(value)
                    
                    return { label: finalLabel, value: finalValue }
                }
                // Fallback for other types
                return {
                    label: String(opt),
                    value: String(opt),
                }
            })
        }
        
        // If it's an object (key-value pairs), convert to array
        if (typeof options === 'object' && options !== null && !Array.isArray(options)) {
            try {
                return Object.entries(options).map(([key, value]) => {
                    // If value is an object, try to extract label
                    if (typeof value === 'object' && value !== null) {
                        const label = (value as any).label || (value as any).name || (value as any).displayName || (value as any).title || key
                        return { 
                            label: typeof label === 'object' ? JSON.stringify(label) : String(label), 
                            value: key 
                        }
                    }
                    // If value is a primitive, use it as label
                    const label = typeof value === 'string' ? value : (typeof value === 'number' ? String(value) : key)
                    return {
                        label: label || key,
                        value: key,
                    }
                })
            } catch (error) {
                console.warn('[FlobyteNodeSettings] Error normalizing options object:', error, options)
                return []
            }
        }
        
        // If it's a function, we can't call it here (would need context)
        // Return empty array for now
        if (typeof options === 'function') {
            console.warn('[FlobyteNodeSettings] Options is a function, cannot resolve without context')
            return []
        }
        
        console.warn('[FlobyteNodeSettings] Unknown options type:', typeof options, options)
        return []
    }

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
        const selectedTriggerName = formData.triggerName || nodeData?.triggerName
        const selectedActionName = formData.actionName || nodeData?.actionName
        const triggers = availableTriggers || []
        const actions = availableActions || []
        const selectedTrigger = selectedTriggerName ? triggers.find((t: any) => t.name === selectedTriggerName) : triggers[0]
        const selectedAction = selectedActionName ? actions.find((a: any) => a.name === selectedActionName) : actions[0]
        
        console.log('[FlobyteNodeSettings] Render state:', {
            nodeId,
            nodeDataName: nodeData?.name,
            pieceName: nodeData?.pieceName,
            pieceVersion: nodeData?.pieceVersion,
            isActivepiecesNode,
            isActivepiecesTrigger,
            isActivepiecesAction,
            isPieceMetadataLoading,
            pieceMetadata: pieceMetadata ? {
                hasTriggers: !!pieceMetadata.triggers,
                triggersKeys: pieceMetadata.triggers ? Object.keys(pieceMetadata.triggers) : [],
                hasActions: !!pieceMetadata.actions,
                actionsKeys: pieceMetadata.actions ? Object.keys(pieceMetadata.actions) : [],
            } : null,
            availableTriggers: availableTriggers?.length || 0,
            availableActions: availableActions?.length || 0,
            selectedTriggerName,
            selectedTrigger: selectedTrigger ? {
                name: selectedTrigger.name,
                displayName: selectedTrigger.displayName,
                hasProps: !!selectedTrigger.props,
                propsKeys: selectedTrigger.props ? Object.keys(selectedTrigger.props) : [],
                props: selectedTrigger.props,
            } : null,
            selectedActionName,
            selectedAction: selectedAction ? {
                name: selectedAction.name,
                displayName: selectedAction.displayName,
                hasProps: !!selectedAction.props,
                propsKeys: selectedAction.props ? Object.keys(selectedAction.props) : [],
                props: selectedAction.props,
            } : null,
        })
    }

    if (!nodeId || !nodeData) {
        return null
    }

    // Render action variant selector for Activepieces actions
    // Only show if action wasn't already selected via popup (no duplicate)
    const renderActionVariantSelector = () => {
        if (!isActivepiecesAction) {
            return null
        }

        // Use availableActions which includes actions from piece metadata
        const actions = availableActions || []
        
        // If no actions available, we can't show the selector
        if (!actions || actions.length === 0) {
            return null
        }

        // Get currently selected action
        const selectedActionName = formData.actionName || nodeData.actionName
        const selectedAction = selectedActionName 
            ? actions.find((a: any) => a.name === selectedActionName) 
            : actions[0]
        
        // If action is already selected via popup, skip the selector and go straight to configuration
        if (selectedActionName && selectedAction) {
            // Action already selected via popup - just show configuration (no action selector needed)
            // Try multiple ways to get props: direct props, or from pieceMetadata
            let actionProps = selectedAction?.props || {}
            if (!actionProps || Object.keys(actionProps).length === 0) {
                // Try getting from pieceMetadata directly
                if (pieceMetadata?.actions && selectedActionName) {
                    const actionFromMetadata = pieceMetadata.actions[selectedActionName]
                    actionProps = actionFromMetadata?.props || {}
                }
            }
            
            console.log('[FlobyteNodeSettings] Action props:', {
                selectedActionName,
                selectedAction: selectedAction ? { name: selectedAction.name, hasProps: !!selectedAction.props } : null,
                actionPropsKeys: Object.keys(actionProps),
                actionProps,
            })
            
            // Remove auth property from props (we'll handle it separately)
            const actionPropsWithoutAuth = Object.fromEntries(
                Object.entries(actionProps).filter(([key]) => key !== 'auth')
            )
            
            // Check if connection/auth is needed
            const showAuthForAction = selectedAction && (selectedAction.requireAuth ?? true)
            const hasAuth = pieceMetadata?.auth !== undefined && pieceMetadata.auth !== null
            
            // Only render if there are properties to configure or auth is needed
            if ((actionPropsWithoutAuth && typeof actionPropsWithoutAuth === 'object' && Object.keys(actionPropsWithoutAuth).length > 0) || (hasAuth && showAuthForAction)) {
                return (
                    <div className="flex flex-col gap-4 mb-4">
                        <ActivepiecesNodeForm
                            nodeData={nodeData}
                            pieceMetadata={pieceMetadata || null}
                            formData={formData}
                            setFormData={setFormData}
                            isAction={true}
                            selectedActionName={selectedActionName}
                            actionPropsWithoutAuth={actionPropsWithoutAuth}
                            flowId={flowId}
                        />
                    </div>
                )
            }
            // If no properties, return null (nothing to configure)
            return null
        }

        // No action selected yet - show selector (shouldn't happen if popup worked, but fallback)
        // This is a fallback in case the popup didn't set the actionName
        return (
            <div className="flex flex-col gap-4 mb-4">
                <div className="p-4 bg-muted rounded-lg">
                    <Label className="text-sm font-semibold">Action Type</Label>
                    <p className="text-sm text-muted-foreground mb-2">
                        Please select an action from the popup when adding the node, or select one below:
                    </p>
                    {actions.length > 1 ? (
                        <SearchableSelect
                            options={actions.map((action: any) => ({
                                label: action.displayName || action.name,
                                value: action.name,
                            }))}
                            value={selectedActionName || ''}
                            onChange={(value) => {
                                setFormData((prev) => ({
                                    ...prev,
                                    actionName: value,
                                }))
                            }}
                            placeholder="Select action type"
                        />
                    ) : (
                        <div className="text-sm text-muted-foreground p-2 bg-background rounded border mt-2">
                            {selectedAction?.displayName || selectedAction?.name || 'Default action'}
                        </div>
                    )}
                    {selectedAction?.description && (
                        <div className="mt-2">
                            <ReadMoreDescription text={selectedAction.description} />
                        </div>
                    )}
                </div>
            </div>
        )
    }

    // Render trigger variant selector for Activepieces triggers
    const renderTriggerVariantSelector = () => {
        if (!isActivepiecesTrigger) {
            return null
        }

        // Use availableTriggers which includes triggers from piece metadata
        const triggers = availableTriggers || []
        
        // If no triggers available, we can't show the selector
        if (!triggers || triggers.length === 0) {
            return null
        }

        // Always show selector if there are multiple variants, or show selected one if single
        const selectedTriggerName = formData.triggerName || nodeData.triggerName || triggers[0]?.name
        const selectedTrigger = triggers.find((t: any) => t.name === selectedTriggerName) || triggers[0]
        
        // Get trigger properties if we have the selected trigger
        // Try multiple ways to get props: direct props, or from pieceMetadata
        let triggerProps = selectedTrigger?.props || {}
        if (!triggerProps || Object.keys(triggerProps).length === 0) {
            // Try getting from pieceMetadata directly
            if (pieceMetadata?.triggers && selectedTriggerName) {
                const triggerFromMetadata = pieceMetadata.triggers[selectedTriggerName]
                triggerProps = triggerFromMetadata?.props || {}
            }
        }
        
        // Remove auth property from props (we'll handle it separately)
        const triggerPropsWithoutAuth = Object.fromEntries(
            Object.entries(triggerProps).filter(([key]) => key !== 'auth')
        )
        
        // Check if connection/auth is needed
        const showAuthForTrigger = selectedTrigger && (selectedTrigger.requireAuth ?? true)
        const hasAuth = pieceMetadata?.auth !== undefined && pieceMetadata.auth !== null
        
        console.log('[FlobyteNodeSettings] Trigger props:', {
            selectedTriggerName,
            selectedTrigger: selectedTrigger ? { name: selectedTrigger.name, hasProps: !!selectedTrigger.props } : null,
            triggerPropsKeys: Object.keys(triggerProps),
            triggerPropsWithoutAuthKeys: Object.keys(triggerPropsWithoutAuth),
            hasAuth,
            showAuthForTrigger,
        })

        // Trigger already selected via popup - go straight to configuration
        if (selectedTriggerName && selectedTrigger) {
            // Only render if there are properties to configure or auth is needed
            if ((triggerPropsWithoutAuth && typeof triggerPropsWithoutAuth === 'object' && Object.keys(triggerPropsWithoutAuth).length > 0) || (hasAuth && showAuthForTrigger)) {
                return (
                    <div className="flex flex-col gap-4 mb-4">
                        <ActivepiecesNodeForm
                            nodeData={nodeData}
                            pieceMetadata={pieceMetadata || null}
                            formData={formData}
                            setFormData={setFormData}
                            isAction={false}
                            selectedTriggerName={selectedTriggerName}
                            triggerPropsWithoutAuth={triggerPropsWithoutAuth}
                            flowId={flowId}
                        />
                    </div>
                )
            }
            // If no properties, return null (nothing to configure)
            return null
        }

        // Fallback if trigger not selected via popup (shouldn't happen, but just in case)
        return (
            <div className="flex flex-col gap-4 mb-4">
                <div className="p-4 bg-muted rounded-lg">
                    <Label className="text-sm font-semibold">Trigger Type</Label>
                    <p className="text-sm text-muted-foreground mb-2">
                        Please select a trigger from the popup when adding the node, or select one below:
                    </p>
                    {triggers.length > 1 ? (
                        <SearchableSelect
                            options={triggers.map((trigger: any) => ({
                                label: trigger.displayName || trigger.name,
                                value: trigger.name,
                            }))}
                            value={selectedTriggerName || ''}
                            onChange={(value) => {
                                setFormData((prev) => ({
                                    ...prev,
                                    triggerName: value,
                                }))
                            }}
                            placeholder="Select trigger type"
                        />
                    ) : (
                        <div className="text-sm text-muted-foreground p-2 bg-background rounded border mt-2">
                            {selectedTrigger?.displayName || selectedTrigger?.name || 'Default trigger'}
                        </div>
                    )}
                    {selectedTrigger?.description && (
                        <div className="mt-2">
                            <ReadMoreDescription text={selectedTrigger.description} />
                        </div>
                    )}
                </div>
            </div>
        )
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
                                            options={normalizePropertyOptions(fieldDef.options)}
                                            value={fieldValue}
                                            onChange={(value) => handleArrayItemChange(itemIndex, fieldDef.name, value)}
                                            placeholder={fieldDef.placeholder || 'Select an option'}
                                            showDeselect={fieldDef.optional}
                                        />
                                    ) : isValueField ? (
                                        // Use mention input for value1 and value2 to enable data selector
                                        // Check isValueField FIRST so it always uses FlobyteTextInputWithMentions
                                        // regardless of field type (string, number, etc.)
                                        <FlobyteTextInputWithMentions
                                            initialValue={typeof fieldValue === 'string' ? fieldValue : String(fieldValue || '')}
                                            onChange={(value) => handleArrayItemChange(itemIndex, fieldDef.name, value)}
                                            placeholder={fieldDef.placeholder || ""} // Empty placeholder - data selector will appear on focus
                                            disabled={false}
                                            nodes={nodes}
                                            currentNodeId={nodeId || undefined}
                                            className="min-h-[36px]"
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
                        options={normalizePropertyOptions(options)}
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
                        options={normalizePropertyOptions(options)}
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
                    {/* Trigger variant selector for Activepieces triggers */}
                    {renderTriggerVariantSelector()}
                    {renderActionVariantSelector()}
                    
                    {/* Show loading only when piece metadata is actually loading */}
                    {isActivepiecesTrigger && isPieceMetadataLoading ? (
                        <p className="text-sm text-muted-foreground">
                            Loading trigger configuration...
                        </p>
                    ) : isActivepiecesAction && isPieceMetadataLoading ? (
                        <p className="text-sm text-muted-foreground">
                            Loading action configuration...
                        </p>
                    ) : isActivepiecesTrigger && (!availableTriggers || availableTriggers.length === 0) && !isPieceMetadataLoading ? (
                        <p className="text-sm text-muted-foreground">
                            No triggers available for this piece.
                        </p>
                    ) : isActivepiecesAction && (!availableActions || availableActions.length === 0) && !isPieceMetadataLoading ? (
                        <p className="text-sm text-muted-foreground">
                            No actions available for this piece.
                        </p>
                    ) : (isActivepiecesTrigger && availableTriggers.length > 0) || (isActivepiecesAction && availableActions.length > 0) ? (
                        // Activepieces triggers/actions are configured via renderTriggerVariantSelector/renderActionVariantSelector
                        null // Already rendered above
                    ) : inputParams.length === 0 ? (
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
                            
                            if (isActivepiecesTrigger) {
                                // Test Activepieces trigger using Flobyte test trigger API
                                // Get the selected trigger configuration
                                const selectedTriggerName = formData.triggerName || nodeData.triggerName || availableTriggers[0]?.name
                                const selectedTrigger = availableTriggers.find((t: any) => t.name === selectedTriggerName) || availableTriggers[0]
                                
                                if (!selectedTrigger || !nodeData.pieceName || !nodeData.pieceVersion) {
                                    toast({
                                        title: 'Cannot Test Trigger',
                                        description: 'Trigger configuration is incomplete. Please configure the trigger first.',
                                        variant: 'destructive',
                                    })
                                    return
                                }
                                
                                // Use SIMULATION strategy which uses sample data
                                testActivepiecesTrigger(
                                    {
                                        pieceName: nodeData.pieceName,
                                        pieceVersion: nodeData.pieceVersion,
                                        triggerName: selectedTriggerName,
                                        inputs: formData, // Use form data as trigger inputs
                                        testStrategy: TriggerTestStrategy.SIMULATION,
                                    },
                                    {
                                        onSuccess: (result) => {
                                            const testResult = {
                                                success: result.success !== false,
                                                output: result.output || result.events || [],
                                            }
                                            setTestResult(testResult)
                                            // Notify parent component of test result
                                            if (nodeId && onTestResult) {
                                                onTestResult(nodeId, testResult)
                                            }
                                            if (result.success !== false) {
                                                toast({
                                                    title: 'Test Successful',
                                                    description: `Trigger executed successfully. Found ${(result.output || result.events || []).length} events.`,
                                                })
                                            } else {
                                                toast({
                                                    title: 'Test Failed',
                                                    description: result.error || 'Trigger test failed',
                                                    variant: 'destructive',
                                                })
                                            }
                                        },
                                        onError: (error: any) => {
                                            setTestResult({
                                                success: false,
                                                error: error.message || 'Failed to test trigger',
                                            })
                                            toast({
                                                title: 'Test Failed',
                                                description: error.message || 'Failed to test trigger',
                                                variant: 'destructive',
                                            })
                                        },
                                    }
                                )
                            } else {
                                // Test Flobyte node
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
                                            // Notify parent component of test result
                                            if (nodeId && onTestResult) {
                                                onTestResult(nodeId, result)
                                            }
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
                            }
                        }}
                        disabled={isTesting || isTestingAPTrigger || !nodeData?.name}
                    >
                        {(isTesting || isTestingAPTrigger) ? (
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
