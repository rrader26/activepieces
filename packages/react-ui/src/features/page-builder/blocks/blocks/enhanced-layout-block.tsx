/**
 * Enhanced Layout Block Component
 * 
 * A layout block that supports multiple columns and drag-and-drop of child blocks.
 */

import React from 'react'
import { BlockInstance } from '../types'
import { useDroppable } from '@dnd-kit/core'
import { BlockRenderer } from '../../editor/block-renderer'
import type { IBlockManager } from '../types'
import { cn } from '@/lib/utils'

export interface EnhancedLayoutBlockProps {
    block: BlockInstance
    blockManager: IBlockManager
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
    childBlocks?: BlockInstance[]
    allBlocks?: BlockInstance[]
    onBlockSelect?: (blockId: string | null) => void
    selectedBlockId?: string | null
    onBlockDelete?: (blockId: string) => void
    onBlockUpdate?: (blockId: string, updates: Partial<BlockInstance>) => void
}

export function EnhancedLayoutBlock({
    block,
    blockManager,
    onUpdate,
    readonly = false,
    childBlocks = [],
    allBlocks = [],
    onBlockSelect,
    selectedBlockId,
    onBlockDelete,
    onBlockUpdate,
}: EnhancedLayoutBlockProps): React.ReactElement {
    const columns = block.schema?.['x-decorator-props']?.columns || 2
    const gap = block.schema?.['x-decorator-props']?.gap || 4
    const styles = block.schema?.['x-component-props']?.styles || {}
    
    // Organize child blocks by column
    // Each child block should have a columnIndex in its schema
    const blocksByColumn: Record<number, BlockInstance[]> = {}
    
    for (let i = 0; i < columns; i++) {
        blocksByColumn[i] = []
    }
    
    childBlocks.forEach((childBlock) => {
        const columnIndex = childBlock.schema?.['x-component-props']?.columnIndex ?? 0
        // Ensure column index is within valid range (0 to columns-1)
        // If column was removed, move blocks to the last available column
        const validColumn = Math.max(0, Math.min(columnIndex, columns - 1))
        if (!blocksByColumn[validColumn]) {
            blocksByColumn[validColumn] = []
        }
        blocksByColumn[validColumn].push(childBlock)
    })
    
    // Sort blocks in each column by order
    Object.keys(blocksByColumn).forEach((colKey) => {
        const col = parseInt(colKey)
        blocksByColumn[col].sort((a, b) => {
            const orderA = a.order ?? 0
            const orderB = b.order ?? 0
            return orderA - orderB
        })
    })
    
    if (readonly) {
        // Render mode - just display the layout
        return (
            <div 
                className="grid gap-4"
                style={{
                    gridTemplateColumns: `repeat(${columns}, 1fr)`,
                    gap: `${gap * 0.25}rem`,
                    ...styles,
                }}
            >
                {Array.from({ length: columns }).map((_, columnIndex) => (
                    <div key={columnIndex} className="space-y-4">
                        {(blocksByColumn[columnIndex] || []).map((childBlock) => (
                            <BlockRenderer
                                key={childBlock.id}
                                block={childBlock}
                                blockManager={blockManager}
                                readonly={readonly}
                                onUpdate={onBlockUpdate ? (updates) => onBlockUpdate(childBlock.id, updates) : undefined}
                            />
                        ))}
                    </div>
                ))}
            </div>
        )
    }
    
    // Edit mode - show droppable columns
    return (
        <div 
            className="border-2 border-dashed border-primary/30 rounded-lg p-4 bg-primary/5"
            style={styles}
        >
            <div className="mb-2 text-xs font-medium text-primary/70">
                Layout ({columns} columns)
            </div>
            <div 
                className="grid gap-4"
                style={{
                    gridTemplateColumns: `repeat(${columns}, 1fr)`,
                    gap: `${gap * 0.25}rem`,
                }}
            >
                {Array.from({ length: columns }).map((_, columnIndex) => (
                    <DroppableColumn
                        key={columnIndex}
                        columnIndex={columnIndex}
                        blockId={block.id}
                        blocks={blocksByColumn[columnIndex] || []}
                        blockManager={blockManager}
                        allBlocks={allBlocks}
                        readonly={readonly}
                        onBlockSelect={onBlockSelect}
                        selectedBlockId={selectedBlockId}
                        onBlockDelete={onBlockDelete}
                        onBlockUpdate={onBlockUpdate}
                    />
                ))}
            </div>
        </div>
    )
}

interface DroppableColumnProps {
    columnIndex: number
    blockId: string
    blocks: BlockInstance[]
    blockManager: IBlockManager
    allBlocks?: BlockInstance[]
    readonly?: boolean
    onBlockSelect?: (blockId: string | null) => void
    selectedBlockId?: string | null
    onBlockDelete?: (blockId: string) => void
    onBlockUpdate?: (blockId: string, updates: Partial<BlockInstance>) => void
}

function DroppableColumn({
    columnIndex,
    blockId,
    blocks,
    blockManager,
    allBlocks = [],
    readonly = false,
    onBlockSelect,
    selectedBlockId,
    onBlockDelete,
    onBlockUpdate,
}: DroppableColumnProps): React.ReactElement {
    const { setNodeRef, isOver } = useDroppable({
        id: `layout-${blockId}-column-${columnIndex}`,
        data: {
            type: 'layout-column',
            columnIndex,
            parentBlockId: blockId,
        },
    })
    
    return (
        <div
            ref={setNodeRef}
            data-dnd-container="layout-column"
            className={cn(
                "min-h-[200px] rounded-lg p-3 transition-colors relative",
                isOver ? "bg-primary/20 border-2 border-primary border-dashed" : "bg-muted/30 border border-dashed border-muted"
            )}
            style={{
                // Ensure the droppable area is properly sized and clickable
                minHeight: '200px',
                position: 'relative',
                // Ensure pointer events work for drag and drop
                pointerEvents: 'auto',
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
            <div className="text-xs text-muted-foreground mb-2 font-medium">
                Column {columnIndex + 1}
            </div>
            <div className="space-y-2 min-h-[150px]">
                {blocks.map((childBlock) => (
                    <div
                        key={childBlock.id}
                        className={cn(
                            "relative group",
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
                {blocks.length === 0 && (
                    <div className={cn(
                        "text-xs text-muted-foreground text-center py-8 transition-opacity",
                        isOver ? "opacity-100 text-primary font-medium" : "opacity-60"
                    )}>
                        {isOver ? "Drop block here" : "Drop blocks here"}
                    </div>
                )}
            </div>
        </div>
    )
}

