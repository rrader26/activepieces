import React from 'react'
import { Handle, Position, NodeProps } from '@xyflow/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Trash2, Settings } from 'lucide-react'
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
}

export const FlobyteNode = React.memo(({ data, selected, id, onDelete, onConfigure }: FlobyteNodeProps) => {
    const nodeData = data as FlobyteNodeData
    const inputAnchors: FlobyteAnchor[] = nodeData.inputAnchors || []
    const outputAnchors: FlobyteAnchor[] = nodeData.outputAnchors || []

    // If no explicit anchors, create default input/output handles
    const hasInputs = inputAnchors.length > 0
    const hasOutputs = outputAnchors.length > 0

    return (
        <Card
            className={cn(
                'min-w-[200px] max-w-[300px] shadow-md relative',
                selected ? 'ring-2 ring-primary' : ''
            )}
        >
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
            <CardContent className="pt-0">
                {/* Input Handles */}
                {hasInputs ? (
                    <div className="mb-2 space-y-1">
                        {inputAnchors.map((anchor: FlobyteAnchor, index: number) => (
                            <div key={`input-${anchor.name}-${index}`} className="relative flex items-center">
                                <Handle
                                    type="target"
                                    position={Position.Left}
                                    id={anchor.name || `input-${index}`}
                                    className="!bg-blue-500 !w-3 !h-3 !border-2 !border-white"
                                    style={{ left: -6 }}
                                />
                                <span className="text-xs text-muted-foreground ml-2 truncate">
                                    {anchor.label || anchor.name}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <Handle
                        type="target"
                        position={Position.Left}
                        id="input"
                        className="!bg-blue-500 !w-3 !h-3 !border-2 !border-white"
                        style={{ left: -6 }}
                    />
                )}

                {/* Node Content */}
                {nodeData.category && (
                    <div className="text-xs text-muted-foreground py-1">
                        <span className="px-2 py-0.5 bg-muted rounded">{nodeData.category}</span>
                    </div>
                )}

                {/* Output Handles */}
                {hasOutputs ? (
                    <div className="mt-2 space-y-1">
                        {outputAnchors.map((anchor: FlobyteAnchor, index: number) => (
                            <div key={`output-${anchor.name}-${index}`} className="relative flex items-center justify-end">
                                <span className="text-xs text-muted-foreground mr-2 truncate">
                                    {anchor.label || anchor.name}
                                </span>
                                <Handle
                                    type="source"
                                    position={Position.Right}
                                    id={anchor.name || `output-${index}`}
                                    className="!bg-green-500 !w-3 !h-3 !border-2 !border-white"
                                    style={{ right: -6 }}
                                />
                            </div>
                        ))}
                    </div>
                ) : (
                    <Handle
                        type="source"
                        position={Position.Right}
                        id="output"
                        className="!bg-green-500 !w-3 !h-3 !border-2 !border-white"
                        style={{ right: -6 }}
                    />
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
        JSON.stringify(prevProps.data?.inputs) === JSON.stringify(nextProps.data?.inputs)
    )
})

