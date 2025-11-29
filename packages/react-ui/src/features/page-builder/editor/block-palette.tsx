/**
 * Block Palette
 * 
 * Wix-style sidebar showing available blocks that can be added to the page.
 * Uses dnd-kit for drag and drop to work with layout columns.
 */

import React, { useRef } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import type { IBlockManager } from '../blocks/types'
import { BlockDefinition } from '../blocks/types'
import { GripVertical, Layout, Database, FileText, Square, Table, List, FileText as DetailsIcon, Grid3x3, Code, Type, Image, MousePointerClick, MapPin, Monitor, ChevronDown, PanelTop, Calendar, BarChart3, GanttChart, Columns, Navigation } from 'lucide-react'

const blockIcons: Record<string, React.ComponentType<{ className?: string }>> = {
    LayoutBlock: Layout,
    DataBlock: Database,
    FormBlock: FileText,
    CardBlock: Square,
    TableBlock: Table,
    ListBlock: List,
    DetailsBlock: DetailsIcon,
    GridCardBlock: Grid3x3,
    MarkdownBlock: Code,
    TextBlock: Type,
    HeadingBlock: Type,
    ImageBlock: Image,
    ButtonBlock: MousePointerClick,
    MapBlock: MapPin,
    IframeBlock: Monitor,
    CollapseBlock: ChevronDown,
    ActionPanelBlock: PanelTop,
    CalendarBlock: Calendar,
    ChartsBlock: BarChart3,
    GanttBlock: GanttChart,
    KanbanBlock: Columns,
    NavigationBlock: Navigation,
}

interface DraggableBlockItemProps {
    block: BlockDefinition
    onDoubleClick: (blockType: string) => void
}

function DraggableBlockItem({ block, onDoubleClick }: DraggableBlockItemProps): React.ReactElement {
    const Icon = blockIcons[block.type] || Square
    
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        isDragging,
    } = useDraggable({
        id: `palette-${block.type}`,
        data: {
            type: 'palette-block',
            blockType: block.type,
        },
    })
    
    const style = {
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.5 : 1,
    }
    
    return (
        <div
            ref={setNodeRef}
            style={style}
            {...listeners}
            {...attributes}
            onDoubleClick={() => onDoubleClick(block.type)}
            className="flex items-center gap-3 px-4 py-3 rounded-lg cursor-grab active:cursor-grabbing bg-background hover:bg-muted/50 border border-border hover:border-primary/30 shadow-sm hover:shadow-md transition-all group"
        >
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 text-primary">
                <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-foreground">{block.title}</div>
                {block.description && (
                    <div className="text-xs text-muted-foreground mt-0.5 truncate">
                        {block.description}
                    </div>
                )}
            </div>
            <GripVertical className="w-4 h-4 text-muted-foreground flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
    )
}

export interface BlockPaletteProps {
    blockManager: IBlockManager
    onBlockAdd?: (blockType: string) => void
}

export function BlockPalette({ blockManager, onBlockAdd }: BlockPaletteProps): React.ReactElement {
    const blocks = blockManager.listBlocks()
    
    // Group blocks by category with Wix-style organization
    const categoryMap: Record<string, string> = {
        'data': 'Data blocks',
        'form': 'Data blocks',
        'layout': 'Layout blocks',
        'custom': 'Other blocks',
    }
    
    const blocksByCategory = blocks.reduce((acc, block) => {
        const category = categoryMap[block.category || 'custom'] || 'Other blocks'
        if (!acc[category]) {
            acc[category] = []
        }
        acc[category].push(block)
        return acc
    }, {} as Record<string, BlockDefinition[]>)
    
    // Order categories
    const categoryOrder = ['Data blocks', 'Layout blocks', 'Other blocks']
    const orderedCategories = categoryOrder.filter(cat => blocksByCategory[cat])
    
    if (blocks.length === 0) {
        return (
            <div className="p-4">
                <h2 className="text-lg font-semibold mb-4">Blocks</h2>
                <div className="text-sm text-muted-foreground">
                    No blocks available. Blocks may not be registered yet.
                </div>
            </div>
        )
    }
    
    return (
        <div className="flex flex-col h-full bg-muted/30">
            <div className="p-5 border-b border-border bg-background shadow-sm">
                <h2 className="text-xl font-bold text-foreground">Add Elements</h2>
                <p className="text-xs text-muted-foreground mt-1">Drag or double-click to add</p>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
                <div className="space-y-6">
                    {orderedCategories.map((category) => (
                        <div key={category}>
                            <div className="px-2 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                                {category}
                            </div>
                            <div className="space-y-2">
                                {blocksByCategory[category].map(block => (
                                    <DraggableBlockItem 
                                        key={block.type} 
                                        block={block}
                                        onDoubleClick={(blockType) => {
                                            if (onBlockAdd) {
                                                onBlockAdd(blockType)
                                            }
                                        }}
                                    />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
