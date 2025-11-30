/**
 * Block Canvas
 * 
 * Main canvas area where blocks are arranged and displayed.
 */

import React from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { BlockInstance, PageDefinition } from '../blocks/types'
import type { IBlockManager } from '../blocks/types'
import { BlockRenderer } from './block-renderer'
import { Trash2, Copy, GripVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface SortableBlockItemProps {
    block: BlockInstance
    isSelected: boolean
    onSelect: () => void
    onDelete: () => void
    onDuplicate: () => void
    readonly: boolean
    blockManager: IBlockManager
    page?: { blocks: BlockInstance[] }
    onBlockSelect?: (blockId: string | null) => void
    selectedBlockId?: string | null
    onBlockDelete?: (blockId: string) => void
    onBlockUpdate?: (blockId: string, updates: Partial<BlockInstance>) => void
}

function SortableBlockItem({
    block,
    isSelected,
    onSelect,
    onDelete,
    onDuplicate,
    readonly,
    blockManager,
    page,
    onBlockSelect,
    selectedBlockId,
    onBlockDelete,
    onBlockUpdate,
}: SortableBlockItemProps): React.ReactElement {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: block.id,
    })
    
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    }
    
    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`
                relative group border-2 rounded-lg p-6 mb-4 bg-background
                ${isSelected ? 'ring-2 ring-primary border-primary shadow-lg' : 'border-border'}
                ${!readonly ? 'hover:border-primary/50 hover:shadow-md' : ''}
                transition-all cursor-pointer
            `}
            onClick={!readonly ? onSelect : undefined}
        >
            {/* Drag Handle - Make entire block draggable */}
            {!readonly && (
                <div
                    {...attributes}
                    {...listeners}
                    className="absolute left-3 top-3 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity bg-background rounded p-1.5 shadow-sm border border-border hover:border-primary"
                >
                    <GripVertical className="w-4 h-4 text-muted-foreground" />
                </div>
            )}
            
            {/* Block Actions */}
            {!readonly && isSelected && (
                <div className="absolute right-3 top-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-background rounded-lg shadow-lg border border-border p-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:bg-muted"
                        onClick={(e) => {
                            e.stopPropagation()
                            onDuplicate()
                        }}
                        title="Duplicate"
                    >
                        <Copy className="w-4 h-4 text-muted-foreground" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                        onClick={(e) => {
                            e.stopPropagation()
                            onDelete()
                        }}
                        title="Delete"
                    >
                        <Trash2 className="w-4 h-4" />
                    </Button>
                </div>
            )}
            
            {/* Block Content */}
            <BlockRenderer
                block={block}
                blockManager={blockManager}
                readonly={readonly}
                page={page}
                onBlockSelect={onBlockSelect}
                selectedBlockId={selectedBlockId}
                onBlockDelete={onBlockDelete}
                onBlockUpdate={onBlockUpdate}
            />
        </div>
    )
}

export interface BlockCanvasProps {
    blocks: BlockInstance[]
    selectedBlockId: string | null
    onBlockSelect: (blockId: string | null) => void
    onBlockDelete: (blockId: string) => void
    onBlockDuplicate: (blockId: string) => void
    onBlockAdd?: (blockType: string, index: number) => void
    onBlockUpdate?: (blockId: string, updates: Partial<BlockInstance>) => void
    readonly: boolean
    blockManager: IBlockManager
    dndKitHandledDrop?: boolean
    dndKitHandledDropRef?: React.MutableRefObject<boolean>
    previewMode?: 'desktop' | 'tablet' | 'mobile' | 'custom'
}

export function BlockCanvas({
    blocks,
    selectedBlockId,
    onBlockSelect,
    onBlockDelete,
    onBlockDuplicate,
    onBlockAdd,
    onBlockUpdate,
    readonly,
    blockManager,
    dndKitHandledDrop = false,
    dndKitHandledDropRef,
    previewMode = 'desktop',
}: BlockCanvasProps): React.ReactElement {
    // Make the canvas a droppable area using dnd-kit
    const { setNodeRef: setCanvasRef, isOver: isCanvasOver } = useDroppable({
        id: 'canvas-drop-zone',
        data: {
            type: 'canvas',
        },
    })
    
    // Keep native drag handlers as fallback for backwards compatibility
    const [isOver, setIsOver] = React.useState(false)
    const [dropIndex, setDropIndex] = React.useState<number | null>(null)
    
    // Combined ref callback for both dnd-kit and native drag handlers
    const canvasRefCallback = React.useCallback((node: HTMLDivElement | null) => {
        setCanvasRef(node)
        // Store reference for native drag handlers if needed
        if (node) {
            // Access node directly in handlers via event.currentTarget
        }
    }, [setCanvasRef])
    
    const handleDragOver = (e: React.DragEvent) => {
        // Check if we're over a dnd-kit droppable (containers, canvas, etc.)
        // If so, don't handle the native drag event - let dnd-kit handle it completely
        const target = e.target as HTMLElement
        
        // Check for all dnd-kit droppable elements
        const isOverDndKitDroppable = 
            target.closest('[data-rbd-droppable-id]') || 
            target.closest('[data-dnd-container]') ||
            target.closest('[id*="layout-"][id*="-column-"]') ||
            target.closest('[id*="protected-"]') ||
            target.closest('[id*="collapse-"]') ||
            target.closest('[id="canvas-drop-zone"]') ||
            (target.id && (
                (target.id.includes('layout-') && target.id.includes('-column-')) ||
                target.id.includes('protected-') ||
                target.id.includes('collapse-') ||
                target.id === 'canvas-drop-zone'
            )) ||
            (target.getAttribute && target.getAttribute('data-dnd-container'))
        
        if (isOverDndKitDroppable) {
            // Don't prevent default - let dnd-kit handle it completely
            // Don't set isOver or dropIndex - dnd-kit handles visual feedback
            return
        }
        
        // Only handle native drag over if NOT over any dnd-kit droppable
        e.preventDefault()
        e.stopPropagation()
        e.dataTransfer.dropEffect = 'copy'
        setIsOver(true)
        
        // Calculate drop index based on mouse position
        // Only consider root blocks (not child blocks) for positioning
        const canvasElement = e.currentTarget as HTMLDivElement
        if (canvasElement) {
            const rootBlocks = blocks.filter(block => !block.parentId)
            const rect = canvasElement.getBoundingClientRect()
            const y = e.clientY - rect.top
            const blockElements = canvasElement.querySelectorAll('[data-block-index]')
            
            let insertIndex = rootBlocks.length
            
            blockElements.forEach((el, idx) => {
                const elRect = el.getBoundingClientRect()
                const elTop = elRect.top - rect.top
                const elHeight = elRect.height
                
                if (y < elTop + elHeight / 2) {
                    insertIndex = idx
                    return
                }
            })
            
            setDropIndex(insertIndex)
        }
    }
    
    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault()
        setIsOver(false)
        setDropIndex(null)
    }
    
    const handleDrop = (e: React.DragEvent) => {
        // COMPLETELY DISABLE native drop when using dnd-kit
        // dnd-kit handles all drops, so we should never process native drops
        // This prevents duplicate blocks from being created
        
        // Check if dnd-kit already handled the drop
        if (dndKitHandledDropRef?.current || dndKitHandledDrop) {
            setIsOver(false)
            setDropIndex(null)
            e.preventDefault()
            e.stopPropagation()
            return
        }
        
        // Check if we're over ANY dnd-kit droppable (containers, canvas, etc.)
        // If so, let dnd-kit handle it completely
        const target = e.target as HTMLElement
        
        // Check for all container types and dnd-kit droppables
        const isOverDndKitDroppable = 
            target.closest('[data-rbd-droppable-id]') || 
            target.closest('[data-dnd-container]') ||
            target.closest('[id*="layout-"][id*="-column-"]') ||
            target.closest('[id*="protected-"]') ||
            target.closest('[id*="collapse-"]') ||
            target.closest('[id="canvas-drop-zone"]') ||
            (target.id && (
                (target.id.includes('layout-') && target.id.includes('-column-')) ||
                target.id.includes('protected-') ||
                target.id.includes('collapse-') ||
                target.id === 'canvas-drop-zone'
            )) ||
            (target.getAttribute && target.getAttribute('data-dnd-container'))
        
        // If over any dnd-kit droppable, let dnd-kit handle it
        // Don't process native drop at all
        if (isOverDndKitDroppable) {
            setIsOver(false)
            setDropIndex(null)
            e.preventDefault()
            e.stopPropagation()
            return
        }
        
        // Only handle native drop as absolute fallback (should rarely/never happen)
        // This is for backwards compatibility only
        e.preventDefault()
        e.stopPropagation()
        setIsOver(false)
        
        const blockType = e.dataTransfer.getData('blockType')
        if (!blockType) {
            return // No block type, nothing to do
        }
        
        const finalIndex = dropIndex ?? blocks.length
        setDropIndex(null)
        
        if (onBlockAdd) {
            // Small delay to ensure state is updated
            setTimeout(() => {
                onBlockAdd(blockType, finalIndex)
            }, 0)
        }
    }
    
    if (blocks.length === 0) {
        return (
            <div 
                ref={canvasRefCallback}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`
                    flex items-center justify-center h-full
                    ${isOver || isCanvasOver ? 'bg-primary/5 border-4 border-dashed border-primary rounded-lg' : 'bg-background'}
                    transition-all
                `}
            >
                <div className="text-center p-8">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                        <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </div>
                    <p className="text-xl font-semibold text-foreground mb-2">
                        {readonly ? 'No content yet' : 'Start Building'}
                    </p>
                    <p className="text-sm text-muted-foreground max-w-sm">
                        {readonly
                            ? 'This page has no content yet.'
                            : 'Drag elements from the left sidebar to start building your page.'}
                    </p>
                </div>
            </div>
        )
    }
    
    return (
        <div 
            ref={canvasRefCallback}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
                ${previewMode === 'desktop' ? 'p-8 max-w-5xl mx-auto' : 'p-4 w-full'}
                min-h-full bg-background relative
                ${isOver || isCanvasOver ? 'bg-primary/5' : ''}
                transition-all
            `}
        >
            {/* Drop indicator */}
            {isOver && dropIndex !== null && (
                <div
                    className="absolute left-0 right-0 h-1 bg-primary rounded-full z-10 transition-all"
                    style={{
                        top: dropIndex === 0 ? '2rem' : 'auto',
                        bottom: dropIndex === blocks.length ? '2rem' : 'auto',
                    }}
                />
            )}
            
            {/* Filter out child blocks - they should only be rendered inside their parent containers */}
            {(() => {
                const rootBlocks = blocks.filter(block => !block.parentId)
                
                return (
                    <SortableContext
                        items={rootBlocks.map(b => b.id)}
                        strategy={verticalListSortingStrategy}
                    >
                        {rootBlocks.map((block, index) => (
                    <div key={block.id} data-block-index={index}>
                        <SortableBlockItem
                            block={block}
                            isSelected={selectedBlockId === block.id}
                            onSelect={() => onBlockSelect(block.id)}
                            onDelete={() => onBlockDelete(block.id)}
                            onDuplicate={() => onBlockDuplicate(block.id)}
                            readonly={readonly}
                            blockManager={blockManager}
                            page={{ blocks }}
                            onBlockSelect={onBlockSelect}
                            selectedBlockId={selectedBlockId}
                            onBlockDelete={onBlockDelete}
                            onBlockUpdate={onBlockUpdate}
                        />
                    </div>
                        ))}
                    </SortableContext>
                )
            })()}
        </div>
    )
}

