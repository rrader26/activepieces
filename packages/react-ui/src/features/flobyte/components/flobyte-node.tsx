import React from 'react'
import { Handle, Position, NodeProps } from '@xyflow/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Trash2, Settings, Loader2, CheckCircle2, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FlobyteNodeData {
    name: string
    label: string
    description?: string
    category?: string
    icon?: string
    inputs?: Record<string, any>
    inputAnchors?: Array<{ name: string; label: string; type: string }>
    outputAnchors?: Array<{ name: string; label: string; type: string }>
    selected?: boolean
    [key: string]: any
}

interface FlobyteAnchor {
    name: string
    label: string
    type: string
}

interface FlobyteNodeProps extends NodeProps {
    onDelete?: (nodeId: string) => void
    onConfigure?: (nodeId: string) => void
    executionState?: {
        status: 'idle' | 'running' | 'success' | 'error'
        output?: any
        error?: string
        duration?: number
    }
    onNodeClick?: () => void
}

export const FlobyteNode = React.memo(({ data, selected, id, onDelete, onConfigure, executionState, onNodeClick }: FlobyteNodeProps) => {
    const nodeData = data as FlobyteNodeData
    const inputAnchors: FlobyteAnchor[] = nodeData.inputAnchors || []
    const outputAnchors: FlobyteAnchor[] = nodeData.outputAnchors || []
    const execStatus = executionState?.status || 'idle'

    // If no explicit anchors, create default input/output handles
    const hasInputs = inputAnchors.length > 0
    const hasOutputs = outputAnchors.length > 0
    const isActivepiecesNode = nodeData.source === 'activepieces'
    const isActivepiecesTrigger = isActivepiecesNode && (!!nodeData.triggerName || !!nodeData.triggers)
    const isActivepiecesAction = isActivepiecesNode && (!!nodeData.actionName || (!!nodeData.actions && Array.isArray(nodeData.actions) && nodeData.actions.length > 0))
    
    // Debug: Log node data for troubleshooting
    if (isActivepiecesNode) {
        console.log('[FlobyteNode] Activepieces node:', {
            id,
            name: nodeData.name,
            source: nodeData.source,
            isTrigger: isActivepiecesTrigger,
            isAction: isActivepiecesAction,
            actionName: nodeData.actionName,
            actions: nodeData.actions,
            triggerName: nodeData.triggerName,
            triggers: nodeData.triggers,
            inputAnchors,
            outputAnchors,
            hasInputs,
            hasOutputs,
        })
    }

    // Determine border color based on execution state (N8N style - green outline for success)
    const borderColor = execStatus === 'running' 
        ? 'border-blue-500' 
        : execStatus === 'success' 
        ? 'border-green-500 border-2' 
        : execStatus === 'error' 
        ? 'border-red-500 border-2' 
        : selected 
        ? 'ring-2 ring-primary' 
        : ''

    return (
        <Card
            className={cn(
                'min-w-[200px] max-w-[300px] shadow-md relative transition-all duration-300',
                borderColor,
                execStatus === 'running' && 'border-blue-500 border-2'
            )}
            onClick={onNodeClick}
            style={{ cursor: execStatus !== 'idle' ? 'pointer' : 'default' }}
        >
            {/* Input Handles - Positioned on the left edge of the card */}
            {isActivepiecesAction ? (
                // Activepieces actions always have inputs - positioned on edge
                hasInputs ? (
                    inputAnchors.map((anchor: FlobyteAnchor, index: number) => (
                        <Handle
                            key={`input-${anchor.name}-${index}`}
                            type="target"
                            position={Position.Left}
                            id={anchor.name || `input-${index}`}
                            className="!bg-blue-500 !w-3 !h-3 !border-2 !border-white"
                            style={{ left: -6 }}
                        />
                    ))
                ) : (
                    // Default input handle for actions (even if inputAnchors is empty)
                    <Handle
                        type="target"
                        position={Position.Left}
                        id="input"
                        className="!bg-blue-500 !w-3 !h-3 !border-2 !border-white"
                        style={{ left: -6 }}
                    />
                )
            ) : !isActivepiecesNode ? (
                // Flobyte nodes - show inputs if defined
                hasInputs ? (
                    inputAnchors.map((anchor: FlobyteAnchor, index: number) => (
                        <Handle
                            key={`input-${anchor.name}-${index}`}
                            type="target"
                            position={Position.Left}
                            id={anchor.name || `input-${index}`}
                            className="!bg-blue-500 !w-3 !h-3 !border-2 !border-white"
                            style={{ left: -6 }}
                        />
                    ))
                ) : (
                    <Handle
                        type="target"
                        position={Position.Left}
                        id="input"
                        className="!bg-blue-500 !w-3 !h-3 !border-2 !border-white"
                        style={{ left: -6 }}
                    />
                )
            ) : null}

            {/* Output Handles - Always show at least one output for all nodes */}
            {hasOutputs ? (
                outputAnchors.map((anchor: FlobyteAnchor, index: number) => (
                    <Handle
                        key={`output-${anchor.name}-${index}`}
                        type="source"
                        position={Position.Right}
                        id={anchor.name || `output-${index}`}
                        className="!bg-green-500 !w-3 !h-3 !border-2 !border-white"
                        style={{ right: -6 }}
                    />
                ))
            ) : (
                // Default output handle - all nodes should have at least one output
                <Handle
                    type="source"
                    position={Position.Right}
                    id="output"
                    className="!bg-green-500 !w-3 !h-3 !border-2 !border-white"
                    style={{ right: -6 }}
                />
            )}

            {/* Execution status icon in bottom-right corner of card (N8N style) */}
            {execStatus === 'success' && (
                <div className="absolute -bottom-2 -right-2 bg-background rounded-full p-0.5 shadow-md border-2 border-green-500 z-10">
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                </div>
            )}
            {execStatus === 'error' && (
                <div className="absolute -bottom-2 -right-2 bg-background rounded-full p-0.5 shadow-md border-2 border-red-500 z-10">
                    <XCircle className="w-5 h-5 text-red-500" />
                </div>
            )}
            {execStatus === 'running' && (
                <div className="absolute -top-2 -right-2 bg-background rounded-full p-0.5 shadow-md border-2 border-blue-500 z-10">
                    <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                </div>
            )}
            
            <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                    {nodeData.icon ? (
                        <div className="flex-shrink-0">
                            <img
                                src={nodeData.icon.startsWith('http') || nodeData.icon.startsWith('data:') 
                                    ? nodeData.icon 
                                    : `/api/v1/flobyte/nodes/${nodeData.name}/icon`}
                                alt={nodeData.label}
                                className="w-6 h-6 object-contain dark:invert"
                                onError={(e) => {
                                    e.currentTarget.style.display = 'none'
                                }}
                            />
                        </div>
                    ) : (
                        <div className="w-6 h-6 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <span className="text-xs font-semibold text-primary">
                                {nodeData.label?.[0]?.toUpperCase() || nodeData.name?.[0]?.toUpperCase() || 'N'}
                            </span>
                        </div>
                    )}
                    <CardTitle className="text-sm font-medium truncate">{nodeData.label || nodeData.name}</CardTitle>
                </div>
                {nodeData.description && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{nodeData.description}</p>
                )}
            </CardHeader>
            {/* Input Handles - Positioned on the left edge of the card (outside CardContent) */}
            {isActivepiecesAction ? (
                // Activepieces actions always have inputs - positioned on edge
                hasInputs ? (
                    inputAnchors.map((anchor: FlobyteAnchor, index: number) => (
                        <Handle
                            key={`input-${anchor.name}-${index}`}
                            type="target"
                            position={Position.Left}
                            id={anchor.name || `input-${index}`}
                            className="!bg-blue-500 !w-3 !h-3 !border-2 !border-white"
                            style={{ left: -6 }}
                        />
                    ))
                ) : (
                    // Default input handle for actions (even if inputAnchors is empty)
                    <Handle
                        type="target"
                        position={Position.Left}
                        id="input"
                        className="!bg-blue-500 !w-3 !h-3 !border-2 !border-white"
                        style={{ left: -6 }}
                    />
                )
            ) : !isActivepiecesNode ? (
                // Flobyte nodes - show inputs if defined
                hasInputs ? (
                    inputAnchors.map((anchor: FlobyteAnchor, index: number) => (
                        <Handle
                            key={`input-${anchor.name}-${index}`}
                            type="target"
                            position={Position.Left}
                            id={anchor.name || `input-${index}`}
                            className="!bg-blue-500 !w-3 !h-3 !border-2 !border-white"
                            style={{ left: -6 }}
                        />
                    ))
                ) : (
                    <Handle
                        type="target"
                        position={Position.Left}
                        id="input"
                        className="!bg-blue-500 !w-3 !h-3 !border-2 !border-white"
                        style={{ left: -6 }}
                    />
                )
            ) : null}

            <CardContent className="pt-0">

                {/* Node Content */}
                {nodeData.category && (
                    <div className="text-xs text-muted-foreground py-1">
                        <span className="px-2 py-0.5 bg-muted rounded">{nodeData.category}</span>
                    </div>
                )}


                {/* Actions */}
                <div className="flex gap-1 mt-3 pt-2 border-t">
                    {onConfigure && (
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-6 px-2 flex-1"
                            onClick={(e) => {
                                e.stopPropagation()
                                onConfigure(id)
                            }}
                        >
                            <Settings className="h-3 w-3 mr-1" />
                            <span className="text-xs">Config</span>
                        </Button>
                    )}
                    {onDelete && (
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-6 px-2 text-destructive"
                            onClick={(e) => {
                                e.stopPropagation()
                                onDelete(id)
                            }}
                        >
                            <Trash2 className="h-3 w-3" />
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}, (prevProps, nextProps) => {
    // Custom comparison to prevent unnecessary re-renders
    return (
        prevProps.id === nextProps.id &&
        prevProps.selected === nextProps.selected &&
        prevProps.data?.name === nextProps.data?.name &&
        prevProps.data?.label === nextProps.data?.label &&
        JSON.stringify(prevProps.data?.inputs) === JSON.stringify(nextProps.data?.inputs) &&
        prevProps.executionState?.status === nextProps.executionState?.status
    )
})

