/**
 * Page Builder Editor
 * 
 * WYSIWYG editor for building pages with drag-and-drop blocks.
 */

import React, { useState, useCallback, useEffect } from 'react'
import {
    DndContext,
    DragEndEvent,
    DragStartEvent,
    DragOverlay,
    PointerSensor,
    TouchSensor,
    useSensor,
    useSensors,
    closestCenter,
    rectIntersection,
    CollisionDetection,
} from '@dnd-kit/core'
import { Table, List, FileText, Grid3x3, Layout, Database, Square, Code } from 'lucide-react'
import {
    SortableContext,
    verticalListSortingStrategy,
    arrayMove,
} from '@dnd-kit/sortable'
import { PageDefinition as BlockPageDefinition, BlockInstance } from '../blocks/types'
import { PageDefinition } from '../lib/pages-api'
import { blockManager as defaultBlockManager } from '../blocks/block-manager'
import type { IBlockManager } from '../blocks/types'
// Ensure blocks are registered by importing the blocks module
import '../blocks'
// Ensure schema components are registered
import '../schema-component'
import { BlockPalette } from './block-palette'
import { BlockCanvas } from './block-canvas'
import { BlockPropertiesPanel } from './block-properties-panel'
import { EnhancedBlockPropertiesPanel } from './enhanced-block-properties-panel'
import { ResponsivePreviewToolbar, type PreviewMode, DEVICE_PRESETS } from './responsive-preview-toolbar'
import { useUpdatePage } from '../lib/pages-hooks'
import { useToast } from '@/components/ui/use-toast'

export interface PageBuilderEditorProps {
    /**
     * Initial page definition (can include responsive settings from pages-api)
     */
    page?: BlockPageDefinition | (BlockPageDefinition & { responsiveBreakpoints?: any })
    
    /**
     * Page ID (if editing existing page)
     */
    pageId?: string | null
    
    /**
     * Callback when page changes
     */
    onPageChange?: (page: BlockPageDefinition) => void
    
    /**
     * Whether editor is in read-only mode
     */
    readonly?: boolean
    
    /**
     * Block manager instance
     */
    blockManager?: IBlockManager
    
    /**
     * Auto-save enabled
     */
    autoSave?: boolean
    
    /**
     * Auto-save delay in milliseconds
     */
    autoSaveDelay?: number
}

export function PageBuilderEditor({
    page: initialPage,
    pageId,
    onPageChange,
    readonly = false,
    blockManager = defaultBlockManager,
    autoSave = false,
    autoSaveDelay = 2000,
}: PageBuilderEditorProps): React.ReactElement {
    const { toast } = useToast()
    const updatePageMutation = useUpdatePage()
    
    const [page, setPage] = useState<BlockPageDefinition & { responsiveBreakpoints?: any }>(
        (initialPage as BlockPageDefinition & { responsiveBreakpoints?: any }) || {
            id: pageId || 'new-page',
            title: 'New Page',
            blocks: [],
        }
    )
    
    // Auto-save functionality
    useEffect(() => {
        if (!autoSave || !pageId || readonly) {
            return
        }
        
        const timeoutId = setTimeout(() => {
            if (pageId && page.blocks) {
                updatePageMutation.mutate(
                    {
                        id: pageId,
                        data: {
                            blocks: page.blocks,
                            version: (page.version || 1) + 1,
                        },
                    },
                    {
                        onSuccess: () => {
                            // Silent save - no toast
                        },
                        onError: (error) => {
                            console.error('Auto-save failed:', error)
                        },
                    }
                )
            }
        }, autoSaveDelay)
        
        return () => clearTimeout(timeoutId)
    }, [page.blocks, pageId, autoSave, autoSaveDelay, readonly, updatePageMutation])
    
    const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)
    const [activeBlockId, setActiveBlockId] = useState<string | null>(null)
    const [draggedBlockType, setDraggedBlockType] = useState<string | null>(null)
    const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile' | 'custom'>('desktop')
    // Use ref for immediate synchronous access (state updates are async)
    const dndKitHandledDropRef = React.useRef(false)
    const [dndKitHandledDrop, setDndKitHandledDrop] = React.useState(false)
    
    // Block icons for drag overlay
    const blockIcons: Record<string, React.ComponentType<{ className?: string }>> = {
        LayoutBlock: Layout,
        DataBlock: Database,
        FormBlock: FileText,
        CardBlock: Square,
        TableBlock: Table,
        ListBlock: List,
        DetailsBlock: FileText,
        GridCardBlock: Grid3x3,
        MarkdownBlock: Code,
    }
    
    // Remove activation constraints for easier dragging (like Wix)
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(TouchSensor)
    )
    
    // Custom collision detection that prioritizes container blocks
    const collisionDetection: CollisionDetection = (args) => {
        // Get all collisions using rect intersection
        const allCollisions = rectIntersection(args)
        
        if (allCollisions.length === 0) {
            return closestCenter(args)
        }
        
        // Check if any collision is a container block by checking ID patterns
        const containerCollisions = allCollisions.filter(collision => {
            const id = String(collision.id)
            // Check for container block ID patterns
            return (
                id.startsWith('layout-') && id.includes('-column-') ||
                id.startsWith('protected-') ||
                id.startsWith('collapse-')
            )
        })
        
        // If we found container collisions, return them (prioritized)
        if (containerCollisions.length > 0) {
            return containerCollisions
        }
        
        // Otherwise return all collisions
        return allCollisions
    }
    
    const handlePageChange = useCallback((newPage: BlockPageDefinition | (BlockPageDefinition & { responsiveBreakpoints?: any })) => {
        // Convert to the internal page format, preserving responsive breakpoints if present
        const pageToSet: BlockPageDefinition & { responsiveBreakpoints?: any } = {
            id: newPage.id,
            title: newPage.title,
            description: newPage.description,
            blocks: newPage.blocks,
            version: newPage.version,
            ...(('responsiveBreakpoints' in newPage) && { responsiveBreakpoints: newPage.responsiveBreakpoints }),
        }
        setPage(pageToSet)
        // Call onPageChange with just the block page definition (without responsive settings)
        onPageChange?.({
            id: newPage.id,
            title: newPage.title,
            description: newPage.description,
            blocks: newPage.blocks,
            version: newPage.version,
        })
    }, [onPageChange])
    
    const handleDragStart = useCallback((event: DragStartEvent) => {
        const { active } = event
        
        // Check if dragging from palette (new block)
        if (active.data.current?.type === 'palette-block' && active.data.current?.blockType) {
            setDraggedBlockType(active.data.current.blockType as string)
            setActiveBlockId(null)
        } else {
            // Dragging existing block
            setActiveBlockId(active.id as string)
            setDraggedBlockType(null)
        }
    }, [])
    
    const handleDragEnd = useCallback((event: DragEndEvent) => {
        const { active, over } = event
        
        setActiveBlockId(null)
        setDraggedBlockType(null)
        
        if (!over) {
            return
        }
        
        // PRIORITY: Check if dropping into a container block FIRST (before canvas)
        // This ensures container blocks take precedence over the canvas drop zone
        const isLayoutColumn = over.data.current?.type === 'layout-column' || 
            (typeof over.id === 'string' && over.id.startsWith('layout-') && over.id.includes('-column-'))
        const isProtectedContainer = over.data.current?.type === 'protected-container' ||
            (typeof over.id === 'string' && over.id.startsWith('protected-'))
        const isCollapseContainer = over.data.current?.type === 'collapse-container' ||
            (typeof over.id === 'string' && over.id.startsWith('collapse-'))
        
        // Adding new block from palette
        if (active.data.current?.type === 'palette-block' && active.data.current?.blockType) {
            const blockType = active.data.current.blockType as string
            const newBlock = blockManager.createBlock(blockType)
            
            // Check if dropping into a collapse container
            const isCollapseContainer = over.data.current?.type === 'collapse-container' ||
                (typeof over.id === 'string' && over.id.startsWith('collapse-'))
            
            if (isCollapseContainer) {
                let parentBlockId: string
                
                if (over.data.current?.type === 'collapse-container') {
                    parentBlockId = over.data.current.parentBlockId as string
                } else {
                    // Parse from ID: collapse-{blockId}
                    parentBlockId = (over.id as string).replace('collapse-', '')
                }
                
                // Set the block's parent
                newBlock.parentId = parentBlockId
                
                // Add to parent's children
                const updatedBlocks = page.blocks.map(b => {
                    if (b.id === parentBlockId) {
                        return {
                            ...b,
                            children: [...(b.children || []), newBlock.id],
                        }
                    }
                    return b
                })
                
                const updatedPage = {
                    ...page,
                    blocks: [...updatedBlocks, newBlock],
                }
                
                handlePageChange(updatedPage)
                setSelectedBlockId(newBlock.id)
                setDndKitHandledDrop(true) // Mark that dnd-kit handled this drop
                return
            }
            
            // Check if dropping into a protected container
            const isProtectedContainer = over.data.current?.type === 'protected-container' ||
                (typeof over.id === 'string' && over.id.startsWith('protected-'))
            
            if (isProtectedContainer) {
                let parentBlockId: string
                
                if (over.data.current?.type === 'protected-container') {
                    parentBlockId = over.data.current.parentBlockId as string
                } else {
                    // Parse from ID: protected-{blockId}
                    parentBlockId = (over.id as string).replace('protected-', '')
                }
                
                // Set the block's parent
                newBlock.parentId = parentBlockId
                
                // Add to parent's children
                const updatedBlocks = page.blocks.map(b => {
                    if (b.id === parentBlockId) {
                        return {
                            ...b,
                            children: [...(b.children || []), newBlock.id],
                        }
                    }
                    return b
                })
                
                const updatedPage = {
                    ...page,
                    blocks: [...updatedBlocks, newBlock],
                }
                
                handlePageChange(updatedPage)
                setSelectedBlockId(newBlock.id)
                // Set both ref (immediate) and state (for React re-render)
                dndKitHandledDropRef.current = true
                setDndKitHandledDrop(true)
                // Reset after native handler would have checked it
                setTimeout(() => {
                    dndKitHandledDropRef.current = false
                    setDndKitHandledDrop(false)
                }, 100)
                return
            }
            
            // Check if dropping into a layout column
            // Check both data.current and the over.id pattern
            const isLayoutColumn = over.data.current?.type === 'layout-column' || 
                (typeof over.id === 'string' && over.id.startsWith('layout-') && over.id.includes('-column-'))
            
            if (isLayoutColumn) {
                let parentBlockId: string
                let columnIndex: number
                
                if (over.data.current?.type === 'layout-column') {
                    parentBlockId = over.data.current.parentBlockId as string
                    columnIndex = over.data.current.columnIndex as number
                } else {
                    // Parse from ID: layout-{blockId}-column-{columnIndex}
                    const idParts = (over.id as string).split('-column-')
                    if (idParts.length === 2) {
                        parentBlockId = idParts[0].replace('layout-', '')
                        columnIndex = parseInt(idParts[1])
                    } else {
                        return // Invalid format
                    }
                }
                
                // Set the block's parent and column index
                newBlock.parentId = parentBlockId
                newBlock.schema = {
                    ...newBlock.schema,
                    'x-component-props': {
                        ...newBlock.schema['x-component-props'],
                        columnIndex,
                    },
                }
                
                // Add to parent's children
                const updatedBlocks = page.blocks.map(b => {
                    if (b.id === parentBlockId) {
                        return {
                            ...b,
                            children: [...(b.children || []), newBlock.id],
                        }
                    }
                    return b
                })
                
                const updatedPage = {
                    ...page,
                    blocks: [...updatedBlocks, newBlock],
                }
                
                handlePageChange(updatedPage)
                setSelectedBlockId(newBlock.id)
                // Set both ref (immediate) and state (for React re-render)
                dndKitHandledDropRef.current = true
                setDndKitHandledDrop(true)
                // Reset after native handler would have checked it
                setTimeout(() => {
                    dndKitHandledDropRef.current = false
                    setDndKitHandledDrop(false)
                }, 100)
                return
            }
            
            // Check if dropping on canvas (not a layout column or existing block)
            if (over.id === 'canvas-drop-zone' || over.data.current?.type === 'canvas') {
                const updatedPage = {
                    ...page,
                    blocks: [...page.blocks, newBlock],
                }
                
                handlePageChange(updatedPage)
                setSelectedBlockId(newBlock.id)
                // Set both ref (immediate) and state (for React re-render)
                dndKitHandledDropRef.current = true
                setDndKitHandledDrop(true)
                // Reset after native handler would have checked it
                setTimeout(() => {
                    dndKitHandledDropRef.current = false
                    setDndKitHandledDrop(false)
                }, 100)
                return
            }
            
            // If dropped on an existing block, insert after it
            if (page.blocks.some(b => b.id === over.id)) {
                const targetIndex = page.blocks.findIndex(b => b.id === over.id)
                if (targetIndex !== -1) {
                    const updatedBlocks = [...page.blocks]
                    updatedBlocks.splice(targetIndex + 1, 0, newBlock)
                    const updatedPage = {
                        ...page,
                        blocks: updatedBlocks,
                    }
                    handlePageChange(updatedPage)
                    setSelectedBlockId(newBlock.id)
                    return
                }
            }
            
            // Fallback: add to end (shouldn't normally reach here)
            const updatedPage = {
                ...page,
                blocks: [...page.blocks, newBlock],
            }
            
            handlePageChange(updatedPage)
            setSelectedBlockId(newBlock.id)
            return
        }
        
        // Moving existing block
        if (active.id !== over.id) {
            const blockToMove = page.blocks.find(b => b.id === active.id)
            if (!blockToMove) return
            
            // Check if dropping into a collapse container
            const isCollapseContainer = over.data.current?.type === 'collapse-container' ||
                (typeof over.id === 'string' && over.id.startsWith('collapse-'))
            
            if (isCollapseContainer) {
                let parentBlockId: string
                
                if (over.data.current?.type === 'collapse-container') {
                    parentBlockId = over.data.current.parentBlockId as string
                } else {
                    // Parse from ID: collapse-{blockId}
                    parentBlockId = (over.id as string).replace('collapse-', '')
                }
                
                // Remove from old parent if it had one
                const updatedBlocks = page.blocks.map(b => {
                    if (b.children?.includes(blockToMove.id)) {
                        return {
                            ...b,
                            children: b.children.filter(id => id !== blockToMove.id),
                        }
                    }
                    return b
                })
                
                // Add to new parent
                const finalBlocks = updatedBlocks.map(b => {
                    if (b.id === parentBlockId) {
                        return {
                            ...b,
                            children: [...(b.children || []), blockToMove.id],
                        }
                    }
                    if (b.id === blockToMove.id) {
                        return {
                            ...b,
                            parentId: parentBlockId,
                        }
                    }
                    return b
                })
                
                const updatedPage = {
                    ...page,
                    blocks: finalBlocks,
                }
                
                handlePageChange(updatedPage)
                return
            }
            
            // Check if dropping into a protected container
            const isProtectedContainer = over.data.current?.type === 'protected-container' ||
                (typeof over.id === 'string' && over.id.startsWith('protected-'))
            
            if (isProtectedContainer) {
                let parentBlockId: string
                
                if (over.data.current?.type === 'protected-container') {
                    parentBlockId = over.data.current.parentBlockId as string
                } else {
                    // Parse from ID: protected-{blockId}
                    parentBlockId = (over.id as string).replace('protected-', '')
                }
                
                // Remove from old parent if it had one
                const updatedBlocks = page.blocks.map(b => {
                    if (b.children?.includes(blockToMove.id)) {
                        return {
                            ...b,
                            children: b.children.filter(id => id !== blockToMove.id),
                        }
                    }
                    return b
                })
                
                // Add to new parent
                const finalBlocks = updatedBlocks.map(b => {
                    if (b.id === parentBlockId) {
                        return {
                            ...b,
                            children: [...(b.children || []), blockToMove.id],
                        }
                    }
                    if (b.id === blockToMove.id) {
                        return {
                            ...b,
                            parentId: parentBlockId,
                        }
                    }
                    return b
                })
                
                const updatedPage = {
                    ...page,
                    blocks: finalBlocks,
                }
                
                handlePageChange(updatedPage)
                return
            }
            
            // Check if dropping into a layout column
            // Check both data.current and the over.id pattern
            const isLayoutColumn = over.data.current?.type === 'layout-column' || 
                (typeof over.id === 'string' && over.id.startsWith('layout-') && over.id.includes('-column-'))
            
            if (isLayoutColumn) {
                let parentBlockId: string
                let columnIndex: number
                
                if (over.data.current?.type === 'layout-column') {
                    parentBlockId = over.data.current.parentBlockId as string
                    columnIndex = over.data.current.columnIndex as number
                } else {
                    // Parse from ID: layout-{blockId}-column-{columnIndex}
                    const idParts = (over.id as string).split('-column-')
                    if (idParts.length === 2) {
                        parentBlockId = idParts[0].replace('layout-', '')
                        columnIndex = parseInt(idParts[1])
                    } else {
                        return // Invalid format
                    }
                }
                
                // Remove from old parent if it had one
                let updatedBlocks = page.blocks.map(b => {
                    if (b.children?.includes(blockToMove.id)) {
                        return {
                            ...b,
                            children: b.children.filter(id => id !== blockToMove.id),
                        }
                    }
                    return b
                })
                
                // Update the block's parent and column index
                updatedBlocks = updatedBlocks.map(b => {
                    if (b.id === blockToMove.id) {
                        return {
                            ...b,
                            parentId: parentBlockId,
                            schema: {
                                ...b.schema,
                                'x-component-props': {
                                    ...b.schema['x-component-props'],
                                    columnIndex,
                                },
                            },
                        }
                    }
                    if (b.id === parentBlockId) {
                        return {
                            ...b,
                            children: [...(b.children || []), blockToMove.id],
                        }
                    }
                    return b
                })
                
                const updatedPage = {
                    ...page,
                    blocks: updatedBlocks,
                }
                handlePageChange(updatedPage)
                return
            }
            
            // If dropping on canvas, remove from parent and move to end
            if (over.id === 'canvas-drop-zone') {
                let updatedBlocks = page.blocks.map(b => {
                    if (b.children?.includes(blockToMove.id)) {
                        return {
                            ...b,
                            children: b.children.filter(id => id !== blockToMove.id),
                        }
                    }
                    return b
                })
                
                updatedBlocks = updatedBlocks.filter(b => b.id !== active.id)
                updatedBlocks.push({
                    ...blockToMove,
                    parentId: undefined,
                })
                
                const updatedPage = {
                    ...page,
                    blocks: updatedBlocks,
                }
                handlePageChange(updatedPage)
                return
            }
            
            // Otherwise, move to new position
            const oldIndex = page.blocks.findIndex(b => b.id === active.id)
            const newIndex = page.blocks.findIndex(b => b.id === over.id)
            
            if (oldIndex !== -1 && newIndex !== -1) {
                const updatedBlocks = arrayMove(page.blocks, oldIndex, newIndex)
                const updatedPage = {
                    ...page,
                    blocks: updatedBlocks,
                }
                handlePageChange(updatedPage)
            }
        }
    }, [page, blockManager, handlePageChange])
    
    const handleBlockSelect = useCallback((blockId: string | null) => {
        setSelectedBlockId(blockId)
    }, [])
    
    const handleBlockUpdate = useCallback((blockId: string, updates: Partial<BlockInstance>) => {
        const updatedBlocks = page.blocks.map(block => {
            if (block.id === blockId) {
                return blockManager.updateBlock(block, updates)
            }
            return block
        })
        
        const updatedPage = {
            ...page,
            blocks: updatedBlocks,
        }
        
        handlePageChange(updatedPage)
    }, [page, blockManager, handlePageChange])
    
    const handleBlockDelete = useCallback((blockId: string) => {
        // Remove from parent's children if it has a parent
        const blockToDelete = page.blocks.find(b => b.id === blockId)
        let updatedBlocks = page.blocks.map(b => {
            if (b.children?.includes(blockId)) {
                return {
                    ...b,
                    children: b.children.filter(id => id !== blockId),
                }
            }
            return b
        })
        
        // Delete the block and its children recursively
        const updatedPage = blockManager.deleteBlock(blockId, { ...page, blocks: updatedBlocks })
        handlePageChange(updatedPage)
        
        if (selectedBlockId === blockId) {
            setSelectedBlockId(null)
        }
    }, [page, blockManager, handlePageChange, selectedBlockId])
    
    const handleBlockDuplicate = useCallback((blockId: string) => {
        const updatedPage = blockManager.duplicateBlock(blockId, page)
        handlePageChange(updatedPage)
    }, [page, blockManager, handlePageChange])
    
    const selectedBlock = selectedBlockId
        ? page.blocks.find(b => b.id === selectedBlockId)
        : null
    
    return (
        <div className="flex h-full w-full overflow-hidden bg-muted/30">
            <DndContext
                sensors={sensors}
                collisionDetection={collisionDetection}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => {
                    setActiveBlockId(null)
                    setDraggedBlockType(null)
                }}
            >
                {/* Block Palette (Left Sidebar) - must be inside DndContext to use useDraggable */}
                {!readonly && (
                    <div className="w-72 border-r border-border bg-background flex flex-col overflow-hidden shadow-lg">
                        <BlockPalette 
                            blockManager={blockManager}
                            onBlockAdd={(blockType) => {
                                const newBlock = blockManager.createBlock(blockType)
                                const updatedPage = {
                                    ...page,
                                    blocks: [...page.blocks, newBlock],
                                }
                                handlePageChange(updatedPage)
                                setSelectedBlockId(newBlock.id)
                            }}
                        />
                    </div>
                )}
            
            {/* Main Canvas Area */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Responsive Preview Toolbar */}
                {!readonly && (
                    <ResponsivePreviewToolbar
                        previewMode={previewMode}
                        onPreviewModeChange={setPreviewMode}
                        responsiveBreakpoints={page.responsiveBreakpoints}
                    />
                )}
                
                <div className="flex-1 overflow-auto bg-muted/30">
                    {(() => {
                        // Get device dimensions based on configured breakpoints
                        const getDeviceDimensions = () => {
                            const breakpoints = page.responsiveBreakpoints || {}
                            const mobileWidth = breakpoints.mobile || DEVICE_PRESETS.mobile.width
                            const tabletWidth = breakpoints.tablet || DEVICE_PRESETS.tablet.width
                            const desktopWidth = breakpoints.desktop || DEVICE_PRESETS.desktop.width
                            
                            switch (previewMode) {
                                case 'mobile':
                                    return { width: mobileWidth, height: DEVICE_PRESETS.mobile.height }
                                case 'tablet':
                                    return { width: tabletWidth, height: DEVICE_PRESETS.tablet.height }
                                case 'desktop':
                                    return { width: desktopWidth, height: DEVICE_PRESETS.desktop.height }
                                default:
                                    return { width: DEVICE_PRESETS[previewMode].width, height: DEVICE_PRESETS[previewMode].height }
                            }
                        }
                        
                        const deviceDimensions = getDeviceDimensions()
                        
                        return (
                            <div className={`
                                ${previewMode === 'desktop' ? 'w-full' : 'flex justify-center items-start min-h-full py-8'}
                            `}>
                                <div
                                    className={`
                                        ${previewMode === 'desktop' ? 'w-full' : 'bg-white shadow-2xl rounded-lg overflow-hidden'}
                                        ${previewMode === 'mobile' ? 'border-8 border-gray-800 rounded-[2.5rem]' : ''}
                                        ${previewMode === 'tablet' ? 'border-4 border-gray-700 rounded-xl' : ''}
                                    `}
                                    style={
                                        previewMode !== 'desktop'
                                            ? {
                                                  width: `${deviceDimensions.width}px`,
                                                  minHeight: `${deviceDimensions.height}px`,
                                                  maxHeight: '90vh',
                                              }
                                            : undefined
                                    }
                                >
                            <BlockCanvas
                                blocks={page.blocks}
                                selectedBlockId={selectedBlockId}
                                onBlockSelect={handleBlockSelect}
                                onBlockDelete={handleBlockDelete}
                                onBlockDuplicate={handleBlockDuplicate}
                                onBlockUpdate={handleBlockUpdate}
                                onBlockAdd={(blockType, index) => {
                                    const newBlock = blockManager.createBlock(blockType)
                                    const updatedBlocks = [...page.blocks]
                                    updatedBlocks.splice(index, 0, newBlock)
                                    const updatedPage = {
                                        ...page,
                                        blocks: updatedBlocks,
                                    }
                                    handlePageChange(updatedPage)
                                    setSelectedBlockId(newBlock.id)
                                }}
                                readonly={readonly}
                                blockManager={blockManager}
                                dndKitHandledDrop={dndKitHandledDrop}
                                dndKitHandledDropRef={dndKitHandledDropRef}
                                previewMode={previewMode}
                            />
                                </div>
                            </div>
                        )
                    })()}
                </div>
                
                <DragOverlay>
                    {draggedBlockType && (
                        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-background border-2 border-primary shadow-2xl">
                            {(() => {
                                const block = blockManager.getBlock(draggedBlockType)
                                const Icon = blockIcons[block?.type || ''] || Square
                                return (
                                    <>
                                        <div className="flex items-center justify-center w-8 h-8 rounded bg-primary/10 text-primary">
                                            <Icon className="w-4 h-4" />
                                        </div>
                                        <span className="text-sm font-medium text-foreground">{block?.title || draggedBlockType}</span>
                                    </>
                                )
                            })()}
                        </div>
                    )}
                </DragOverlay>
            </div>
            </DndContext>
            
            {/* Properties Panel (Right Sidebar) */}
            {!readonly && selectedBlock && (
                <div className="w-96 border-l border-border bg-background flex flex-col overflow-hidden shadow-lg">
                    <EnhancedBlockPropertiesPanel
                        block={selectedBlock}
                        blockManager={blockManager}
                        onUpdate={(updates) => handleBlockUpdate(selectedBlock.id, updates)}
                    />
                </div>
            )}
        </div>
    )
}

