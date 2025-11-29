/**
 * Collapse Block
 * 
 * Collapsible filter/accordion component.
 */

import React, { useState } from 'react'
import { BlockInstance } from '../types'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface CollapseBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function CollapseBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: CollapseBlockProps): React.ReactElement {
    const title = block.schema?.['x-component-props']?.title || 'Collapse Title'
    const defaultOpen = block.schema?.['x-component-props']?.defaultOpen ?? false
    const [isOpen, setIsOpen] = useState(defaultOpen)
    const styles = block.schema?.['x-component-props']?.styles || {}
    
    const toggle = () => {
        if (!readonly) {
            setIsOpen(!isOpen)
            if (onUpdate) {
                onUpdate({
                    schema: {
                        ...block.schema,
                        'x-component-props': {
                            ...block.schema?.['x-component-props'],
                            defaultOpen: !isOpen,
                        },
                    },
                })
            }
        }
    }
    
    return (
        <div 
            className={cn(
                "border rounded-lg overflow-hidden transition-all",
                isOpen && "shadow-sm"
            )}
            style={styles}
        >
            <button
                onClick={toggle}
                className={cn(
                    "w-full flex items-center justify-between p-4 text-left",
                    "hover:bg-muted/50 transition-colors",
                    !readonly && "cursor-pointer"
                )}
                disabled={readonly}
            >
                <span className="font-medium">{title}</span>
                {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                ) : (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                )}
            </button>
            {isOpen && (
                <div className="p-4 border-t bg-muted/30">
                    <div className="text-sm text-muted-foreground">
                        {readonly ? (
                            <div>Collapse content area - add child blocks in edit mode</div>
                        ) : (
                            <div>Add child blocks here to display when expanded</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

