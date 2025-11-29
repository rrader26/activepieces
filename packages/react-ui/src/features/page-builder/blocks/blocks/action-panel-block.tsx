/**
 * Action Panel Block
 * 
 * Action buttons/controls panel.
 */

import React from 'react'
import { BlockInstance } from '../types'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'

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
    
    const handleActionClick = (action: any) => {
        if (readonly && action.onClick) {
            // In readonly mode, execute the action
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
                        onClick={() => handleActionClick(action)}
                        className="flex items-center gap-2"
                    >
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

