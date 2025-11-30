/**
 * Action Panel Block
 * 
 * Action buttons/controls panel.
 */

import React, { useState } from 'react'
import { BlockInstance } from '../types'
import { Button } from '@/components/ui/button'
import { Plus, Loader2 } from 'lucide-react'
import { pagesApi } from '../../lib/pages-api'
import { authenticationSession } from '@/lib/authentication-session'
import { resolvePayload } from '../../lib/payload-resolver'
import { useToast } from '@/components/ui/use-toast'

export interface ActionPanelBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function ActionPanelBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: ActionPanelBlockProps): React.ReactElement {
    const actions = block.schema?.['x-component-props']?.actions || []
    const styles = block.schema?.['x-component-props']?.styles || {}
    const flowId = block.schema?.['x-component-props']?.flowId
    const flowPayloadConfig = block.schema?.['x-component-props']?.flowPayloadConfig
    const [isExecuting, setIsExecuting] = useState(false)
    const { toast } = useToast()
    
    const handleActionClick = async (action: any, index: number) => {
        if (!readonly) return
        
        // If flow is configured, execute it
        if (flowId) {
            setIsExecuting(true)
            try {
                // Resolve payload using configured mappings or default
                const payload = resolvePayload(flowPayloadConfig, {
                    source: 'actionPanel',
                    actionIndex: index,
                    actionLabel: action.label || `Action ${index + 1}`,
                    actionVariant: action.variant || 'default',
                    actionOnClick: action.onClick || '',
                    timestamp: new Date().toISOString(),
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
            return
        }
        
        // If no flow, execute the original action behavior
        if (action.onClick) {
            if (typeof action.onClick === 'string') {
                // Could be a URL or action identifier
                if (action.onClick.startsWith('http')) {
                    window.open(action.onClick, action.target || '_self')
                }
            }
        }
    }
    
    if (readonly) {
        if (actions.length === 0) {
            return (
                <div className="p-4 border rounded-lg bg-muted/50 text-center text-muted-foreground">
                    No actions configured
                </div>
            )
        }
        
        return (
            <div 
                className="flex flex-wrap gap-2 p-4 border rounded-lg"
                style={styles}
            >
                {actions.map((action: any, index: number) => (
                    <Button
                        key={index}
                        variant={action.variant || 'default'}
                        onClick={() => handleActionClick(action, index)}
                        disabled={isExecuting}
                        className="flex items-center gap-2"
                    >
                        {isExecuting && <Loader2 className="w-4 h-4 animate-spin" />}
                        {action.icon && <span>{action.icon}</span>}
                        {action.label || `Action ${index + 1}`}
                    </Button>
                ))}
            </div>
        )
    }
    
    // In edit mode, show preview if configured
    if (actions.length === 0) {
        return (
            <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
                <div className="text-sm font-medium mb-2 text-primary/70">Action Panel</div>
                <div className="text-xs text-muted-foreground p-4 border rounded bg-background">
                    Configure actions in properties panel
                </div>
            </div>
        )
    }
    
    // Show preview in edit mode (same as readonly but with border)
    return (
        <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
            <div className="text-sm font-medium mb-2 text-primary/70">Action Panel</div>
            <div 
                className="flex flex-wrap gap-2 p-4 border rounded-lg bg-background"
                style={styles}
            >
                {actions.map((action: any, index: number) => (
                    <Button
                        key={index}
                        variant={action.variant || 'default'}
                        className="flex items-center gap-2"
                    >
                        {action.icon && <span>{action.icon}</span>}
                        {action.label || `Action ${index + 1}`}
                    </Button>
                ))}
            </div>
        </div>
    )
}

