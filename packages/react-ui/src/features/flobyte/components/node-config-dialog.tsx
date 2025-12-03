import React, { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useFlobyteNode } from '../lib/flobyte-hooks'

interface NodeConfigDialogProps {
    nodeId: string | null
    nodeData: any
    open: boolean
    onOpenChange: (open: boolean) => void
    onSave: (nodeId: string, data: any) => void
}

export const NodeConfigDialog: React.FC<NodeConfigDialogProps> = ({
    nodeId,
    nodeData,
    open,
    onOpenChange,
    onSave,
}) => {
    const { data: nodeDefinition } = useFlobyteNode(nodeData?.name)
    const [formData, setFormData] = useState<Record<string, any>>({})

    useEffect(() => {
        if (nodeData) {
            // Initialize form data from node data
            // Merge existing inputs with defaults from node definition
            const existingInputs = nodeData.inputs || {}
            const defaultInputs: Record<string, any> = {}
            
            if (nodeDefinition?.inputParams) {
                nodeDefinition.inputParams.forEach((param: any) => {
                    if (param.default !== undefined && !(param.name in existingInputs)) {
                        defaultInputs[param.name] = param.default
                    }
                })
            }
            
            setFormData({
                ...defaultInputs,
                ...existingInputs,
            })
        }
    }, [nodeData, nodeDefinition])

    const handleSave = () => {
        if (nodeId) {
            onSave(nodeId, formData)
            onOpenChange(false)
        }
    }

    const inputParams = nodeDefinition?.inputParams || []

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        Configure {nodeData?.label || nodeData?.name || 'Node'}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {inputParams.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            This node has no configurable parameters.
                        </p>
                    ) : (
                        inputParams.map((param: any) => {
                            const paramName = param.name
                            const paramLabel = param.label || paramName
                            const paramType = param.type || 'string'
                            const paramValue = formData[paramName] ?? param.default ?? ''

                            return (
                                <div key={paramName} className="space-y-2">
                                    <Label htmlFor={paramName}>
                                        {paramLabel}
                                        {param.required && <span className="text-destructive ml-1">*</span>}
                                    </Label>
                                    {paramType === 'textarea' || (paramType === 'string' && param.rows) ? (
                                        <Textarea
                                            id={paramName}
                                            value={typeof paramValue === 'string' ? paramValue : JSON.stringify(paramValue)}
                                            onChange={(e) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    [paramName]: e.target.value,
                                                }))
                                            }
                                            rows={param.rows || 4}
                                            placeholder={param.placeholder}
                                        />
                                    ) : paramType === 'number' ? (
                                        <Input
                                            id={paramName}
                                            type="number"
                                            value={typeof paramValue === 'number' ? paramValue : ''}
                                            onChange={(e) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    [paramName]: e.target.value ? Number(e.target.value) : '',
                                                }))
                                            }
                                            placeholder={param.placeholder}
                                        />
                                    ) : paramType === 'boolean' ? (
                                        <div className="flex items-center space-x-2">
                                            <input
                                                type="checkbox"
                                                id={paramName}
                                                checked={Boolean(paramValue)}
                                                onChange={(e) =>
                                                    setFormData((prev) => ({
                                                        ...prev,
                                                        [paramName]: e.target.checked,
                                                    }))
                                                }
                                                className="h-4 w-4"
                                            />
                                            <Label htmlFor={paramName} className="font-normal">
                                                {param.description || 'Enable'}
                                            </Label>
                                        </div>
                                    ) : paramType === 'json' || paramType === 'object' ? (
                                        <Textarea
                                            id={paramName}
                                            value={typeof paramValue === 'string' 
                                                ? paramValue 
                                                : JSON.stringify(paramValue, null, 2)}
                                            onChange={(e) => {
                                                try {
                                                    const parsed = JSON.parse(e.target.value)
                                                    setFormData((prev) => ({
                                                        ...prev,
                                                        [paramName]: parsed,
                                                    }))
                                                } catch {
                                                    setFormData((prev) => ({
                                                        ...prev,
                                                        [paramName]: e.target.value,
                                                    }))
                                                }
                                            }}
                                            rows={6}
                                            placeholder={param.placeholder || 'Enter JSON...'}
                                            className="font-mono text-xs"
                                        />
                                    ) : (
                                        <Input
                                            id={paramName}
                                            value={typeof paramValue === 'string' ? paramValue : String(paramValue || '')}
                                            onChange={(e) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    [paramName]: e.target.value,
                                                }))
                                            }
                                            placeholder={param.placeholder}
                                        />
                                    )}
                                    {param.description && (
                                        <p className="text-xs text-muted-foreground">{param.description}</p>
                                    )}
                                </div>
                            )
                        })
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handleSave}>Save</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

