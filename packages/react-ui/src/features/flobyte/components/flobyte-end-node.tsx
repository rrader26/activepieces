import React from 'react'
import { Handle, Position, NodeProps } from '@xyflow/react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CheckCircle2 } from 'lucide-react'

interface FlobyteEndNodeData {
    name?: string
    label?: string
    [key: string]: any
}

interface FlobyteEndNodeProps extends NodeProps {
    onDelete?: (nodeId: string) => void
}

export const FlobyteEndNode = React.memo(({ data, selected, id, onDelete }: FlobyteEndNodeProps) => {
    const nodeData = data as FlobyteEndNodeData

    return (
        <Card
            className={cn(
                'min-w-[150px] max-w-[200px] shadow-lg relative border-2 border-green-500/50 bg-green-50 dark:bg-green-950/20',
                selected ? 'ring-2 ring-green-500' : ''
            )}
        >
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
                <div className="flex justify-center mt-2">
                    <Handle
                        type="target"
                        position={Position.Top}
                        id="input"
                        className="!bg-green-500 !w-4 !h-4 !border-2 !border-white"
                        style={{ top: -8 }}
                    />
                </div>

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
        prevProps.data?.label === nextProps.data?.label
    )
})

