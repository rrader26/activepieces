import React from 'react'
import { Handle, Position, NodeProps } from '@xyflow/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Trash2, Settings, Loader2, CheckCircle2, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Play } from 'lucide-react'

interface FlobyteTriggerNodeData {
    name: string
    label: string
    description?: string
    [key: string]: any
}

interface FlobyteTriggerNodeProps extends NodeProps {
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

export const FlobyteTriggerNode = React.memo(({ data, selected, id, onDelete, onConfigure, executionState, onNodeClick }: FlobyteTriggerNodeProps) => {
    const nodeData = data as FlobyteTriggerNodeData
    const execStatus = executionState?.status || 'idle'
    
    // Determine border color based on execution state (N8N style - green outline for success)
    const borderColor = execStatus === 'running' 
        ? 'border-blue-500' 
        : execStatus === 'success' 
        ? 'border-green-500' 
        : execStatus === 'error' 
        ? 'border-red-500' 
        : selected 
        ? 'ring-2 ring-primary' 
        : 'border-primary/50'

    return (
        <Card
            className={cn(
                'min-w-[180px] max-w-[250px] shadow-lg relative border-2 bg-primary/5 transition-all duration-300',
                borderColor,
                execStatus === 'running' && 'border-blue-500'
            )}
            onClick={onNodeClick}
            style={{ cursor: execStatus !== 'idle' ? 'pointer' : 'default' }}
        >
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
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                        <Play className="h-4 w-4 text-primary" />
                    </div>
                    <CardTitle className="text-sm font-semibold truncate">
                        {nodeData.label || nodeData.name || 'Trigger'}
                    </CardTitle>
                </div>
                {nodeData.description && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{nodeData.description}</p>
                )}
            </CardHeader>
            <CardContent className="pt-0">
                {/* Output Handle - triggers only have outputs */}
                <div className="flex justify-center mt-2">
                    <Handle
                        type="source"
                        position={Position.Bottom}
                        id="output"
                        className="!bg-primary !w-4 !h-4 !border-2 !border-white"
                        style={{ bottom: -8 }}
                    />
                </div>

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
        prevProps.executionState?.status === nextProps.executionState?.status
    )
})

