/**
 * Collapse Block
 * 
 * Collapsible filter/accordion component that can contain child blocks.
 */

import React, { useState } from 'react'
import { BlockInstance } from '../types'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDroppable } from '@dnd-kit/core'
import { BlockRenderer } from '../../editor/block-renderer'
import { blockManager as defaultBlockManager } from '../block-manager'
import type { IBlockManager } from '../types'

export interface CollapseBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
    childBlocks?: BlockInstance[]
    allBlocks?: BlockInstance[]
    blockManager?: IBlockManager
    onBlockSelect?: (blockId: string | null) => void
    selectedBlockId?: string | null
    onBlockDelete?: (blockId: string) => void
    onBlockUpdate?: (blockId: string, updates: Partial<BlockInstance>) => void
}

export function CollapseBlock({ 
    block, 
    onUpdate,
    readonly = false,
    childBlocks = [],
    allBlocks = [],
    blockManager: blockManagerProp,
    onBlockSelect,
    selectedBlockId,
    onBlockDelete,
    onBlockUpdate,
}: CollapseBlockProps): React.ReactElement {
    const blockManager = blockManagerProp || defaultBlockManager
    const title = block.schema?.['x-component-props']?.title || 'Collapse Title'
    const defaultOpen = block.schema?.['x-component-props']?.defaultOpen ?? false
    
    // Determine if we have child blocks - check both childBlocks prop and block.children
    const hasChildBlocks = (childBlocks && childBlocks.length > 0) || (block.children && block.children.length > 0)
    
    // In edit mode, always show the content area so users can drag blocks into it
    // In readonly mode, use defaultOpen, but if there are child blocks and defaultOpen is false, open it anyway
    const [isOpen, setIsOpen] = useState(
        readonly 
            ? (defaultOpen || hasChildBlocks) // Open if defaultOpen is true OR if there are child blocks
            : true
    )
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
    
    // Droppable area for child blocks (only in edit mode)
    const { setNodeRef, isOver } = useDroppable({
        id: `collapse-${block.id}`,
        data: {
            type: 'collapse-container',
            parentBlockId: block.id,
        },
    })
    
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
                <div 
                    ref={setNodeRef}
                    data-dnd-container="collapse"
                    className={cn(
                        "p-4 border-t transition-colors relative",
                        readonly ? "bg-muted/30" : isOver ? "bg-primary/10 border-primary border-2 border-dashed" : "bg-muted/30 border-dashed border-transparent"
                    )}
                    style={{
                        minHeight: readonly ? 'auto' : '150px',
                        position: 'relative',
                        pointerEvents: 'auto',
                        zIndex: isOver ? 10 : 1,
                    }}
                    onClick={(e) => {
                        e.stopPropagation()
                    }}
                    onDragOver={(e) => {
                        // Prevent native drag over from bubbling
                        e.preventDefault()
                        e.stopPropagation()
                    }}
                    onDrop={(e) => {
                        // Prevent native drop from bubbling to canvas
                        e.preventDefault()
                        e.stopPropagation()
                    }}
                >
                    {readonly ? (
                        // Render mode - show child blocks
                        // Get child blocks from both childBlocks prop and by filtering allBlocks
                        (() => {
                            const effectiveChildBlocks = childBlocks && childBlocks.length > 0
                                ? childBlocks
                                : allBlocks.filter(b => b.parentId === block.id)
                            
                            return effectiveChildBlocks.length > 0 ? (
                                <div className="space-y-2">
                                    {effectiveChildBlocks.map((childBlock) => (
                                        <BlockRenderer
                                            key={childBlock.id}
                                            block={childBlock}
                                            blockManager={blockManager}
                                            readonly={readonly}
                                            page={{ blocks: allBlocks }}
                                            pageDefinition={undefined}
                                            onBlockSelect={onBlockSelect}
                                            selectedBlockId={selectedBlockId}
                                            onBlockDelete={onBlockDelete}
                                            onBlockUpdate={onBlockUpdate}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="text-sm text-muted-foreground py-2">
                                    No content
                                </div>
                            )
                        })()
                    ) : (
                        // Edit mode - show droppable area
                        childBlocks.length > 0 ? (
                            <div className="space-y-2">
                                {childBlocks.map((childBlock) => (
                                    <div
                                        key={childBlock.id}
                                        className={cn(
                                            "relative group border border-border rounded p-2 bg-background",
                                            selectedBlockId === childBlock.id && "ring-2 ring-primary"
                                        )}
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            onBlockSelect?.(childBlock.id)
                                        }}
                                    >
                                        <BlockRenderer
                                            block={childBlock}
                                            blockManager={blockManager}
                                            readonly={readonly}
                                            onUpdate={onBlockUpdate ? (updates) => onBlockUpdate(childBlock.id, updates) : undefined}
                                            page={{ blocks: allBlocks }}
                                            onBlockSelect={onBlockSelect}
                                            selectedBlockId={selectedBlockId}
                                            onBlockDelete={onBlockDelete}
                                            onBlockUpdate={onBlockUpdate}
                                        />
                                        {onBlockDelete && (
                                            <button
                                                className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-destructive text-destructive-foreground rounded p-1 text-xs"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onBlockDelete(childBlock.id)
                                                }}
                                            >
                                                ×
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className={cn(
                                "text-xs text-muted-foreground text-center py-8 transition-opacity",
                                isOver ? "opacity-100 text-primary font-medium" : "opacity-60"
                            )}>
                                {isOver ? "Drop block here" : "Drag blocks here to add to collapse"}
                            </div>
                        )
                    )}
                </div>
            )}
        </div>
    )
}

