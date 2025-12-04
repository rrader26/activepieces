import React from 'react'
import { Handle, Position, NodeProps } from '@xyflow/react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Trash2, Loader2, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CheckCircle2 } from 'lucide-react'

interface FlobyteEndNodeData {
    name?: string
    label?: string
    [key: string]: any
}

interface FlobyteEndNodeProps extends NodeProps {
    onDelete?: (nodeId: string) => void
    executionState?: {
        status: 'idle' | 'running' | 'success' | 'error'
        output?: any
        error?: string
        duration?: number
    }
}

export const FlobyteEndNode = React.memo(({ data, selected, id, onDelete, executionState }: FlobyteEndNodeProps) => {
    const nodeData = data as FlobyteEndNodeData
    const execStatus = executionState?.status || 'idle'
    
    // Determine border color based on execution state (N8N style - green outline for success)
    const borderColor = execStatus === 'running' 
        ? 'border-blue-500' 
        : execStatus === 'success' 
        ? 'border-green-500' 
        : execStatus === 'error' 
        ? 'border-red-500' 
        : selected 
        ? 'ring-2 ring-green-500' 
        : 'border-green-500/50'

    return (
        <Card
            className={cn(
                'min-w-[150px] max-w-[200px] shadow-lg relative border-2 bg-green-50 dark:bg-green-950/20 transition-all duration-300',
                borderColor,
                execStatus === 'running' && 'border-blue-500'
            )}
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
                <div className="flex items-center justify-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                        <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                    </div>
                </div>
            </CardHeader>
            <CardContent className="pt-0 pb-3">
                <div className="text-center">
                    <p className="text-sm font-semibold text-green-700 dark:text-green-300">
                        {nodeData.label || 'End'}
                    </p>
                </div>

                {/* Input Handle - end nodes only have inputs */}
                <Handle
                    type="target"
                    position={Position.Left}
                    id="input"
                    className="!bg-green-500 !w-4 !h-4 !border-2 !border-white"
                    style={{ left: -6 }}
                />

                {/* Actions */}
                {onDelete && (
                    <div className="flex justify-center mt-3 pt-2 border-t">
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
                    </div>
                )}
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

