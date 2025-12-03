/**
 * Block Renderer
 * 
 * Renders a block instance using the appropriate block component.
 */

import React from 'react'
import { BlockInstance, BlockDefinition } from '../blocks/types'
import type { IBlockManager } from '../blocks/types'
import { SchemaRenderer } from '../schema-component/schema-renderer'
import { useResponsiveStyles } from '../lib/use-responsive-styles'
import { PageDefinition } from '../lib/pages-api'
import { DataBlock } from '../blocks/blocks/data-block'
import { FormBlock } from '../blocks/blocks/form-block'
import { EnhancedFormBlock } from '../blocks/blocks/enhanced-form-block'
import { FormViewBlock } from '../blocks/blocks/form-view-block'
import { LayoutBlock } from '../blocks/blocks/layout-block'
import { EnhancedLayoutBlock } from '../blocks/blocks/enhanced-layout-block'
import { CardBlock } from '../blocks/blocks/card-block'
import { TableBlock } from '../blocks/blocks/table-block'
import { EnhancedTableBlock } from '../blocks/blocks/enhanced-table-block'
import { ListBlock } from '../blocks/blocks/list-block'
import { DetailsBlock } from '../blocks/blocks/details-block'
import { EnhancedDetailsBlock } from '../blocks/blocks/enhanced-details-block'
import { GridCardBlock } from '../blocks/blocks/grid-card-block'
import { EnhancedGridCardBlock } from '../blocks/blocks/enhanced-grid-card-block'
import { MarkdownBlock } from '../blocks/blocks/markdown-block'
import { TextBlock } from '../blocks/blocks/text-block'
import { ImageBlock } from '../blocks/blocks/image-block'
import { ButtonBlock } from '../blocks/blocks/button-block'
import { MapBlock } from '../blocks/blocks/map-block'
import { IframeBlock } from '../blocks/blocks/iframe-block'
import { CollapseBlock } from '../blocks/blocks/collapse-block'
import { ActionPanelBlock } from '../blocks/blocks/action-panel-block'
import { CalendarBlock } from '../blocks/blocks/calendar-block'
import { ChartsBlock } from '../blocks/blocks/charts-block'
import { GanttBlock } from '../blocks/blocks/gantt-block'
import { KanbanBlock } from '../blocks/blocks/kanban-block'
import { NavigationBlock } from '../blocks/blocks/navigation-block'
import { PageLoginBlock } from '../blocks/blocks/page-login-block'
import { PageRegisterBlock } from '../blocks/blocks/page-register-block'
import { ProtectedBlock } from '../blocks/blocks/protected-block'

export interface BlockRendererProps {
    block: BlockInstance
    blockManager: IBlockManager
    readonly?: boolean
    onUpdate?: (updates: Partial<BlockInstance>) => void
}

export function BlockRenderer({
    block,
    blockManager,
    readonly = false,
    onUpdate,
    page,
    onBlockSelect,
    selectedBlockId,
    onBlockDelete,
    onBlockUpdate,
    pageDefinition,
}: BlockRendererProps & {
    page?: { blocks: BlockInstance[] }
    onBlockSelect?: (blockId: string | null) => void
    selectedBlockId?: string | null
    onBlockDelete?: (blockId: string) => void
    onBlockUpdate?: (blockId: string, updates: Partial<BlockInstance>) => void
    pageDefinition?: PageDefinition
}): React.ReactElement {
    const definition = blockManager.getBlock(block.type)
    
    if (!definition) {
        return (
            <div className="text-destructive">
                Unknown block type: {block.type}
            </div>
        )
    }
    
    // Get responsive styles for this block
    const blockStyles = block.schema?.['x-component-props']?.styles
    const { cssStyles, isVisible } = useResponsiveStyles(
        blockStyles,
        pageDefinition?.responsiveBreakpoints
    )
    
    // Get child blocks if this block has children
    // Check both block.children array and parentId relationships
    const childBlocks = page && block.children && block.children.length > 0
        ? page.blocks.filter(b => block.children?.includes(b.id))
        : page && block.id
        ? page.blocks.filter(b => b.parentId === block.id)
        : []
    
    // Use custom component if available, otherwise use schema renderer
    const CustomComponent = getBlockComponent(block.type)
    
    // Wrap block with responsive styles wrapper
    if (CustomComponent) {
        // Special handling for LayoutBlock - use enhanced version
        if (block.type === 'LayoutBlock') {
            return (
                <div style={cssStyles} className={!isVisible ? 'hidden' : ''}>
                    <EnhancedLayoutBlock
                        block={block}
                        blockManager={blockManager}
                        onUpdate={onUpdate}
                        readonly={readonly}
                        childBlocks={childBlocks}
                        allBlocks={page?.blocks || []}
                        onBlockSelect={onBlockSelect}
                        selectedBlockId={selectedBlockId}
                        onBlockDelete={onBlockDelete}
                        onBlockUpdate={onBlockUpdate}
                    />
                </div>
            )
        }

        // Special handling for ProtectedBlock - pass child blocks and callbacks
        if (block.type === 'ProtectedBlock') {
            return (
                <div style={cssStyles} className={!isVisible ? 'hidden' : ''}>
                    <ProtectedBlock
                        block={block}
                        onUpdate={onUpdate}
                        readonly={readonly}
                        childBlocks={childBlocks}
                        allBlocks={page?.blocks || []}
                        blockManager={blockManager}
                        onBlockSelect={onBlockSelect}
                        selectedBlockId={selectedBlockId}
                        onBlockDelete={onBlockDelete}
                        onBlockUpdate={onBlockUpdate}
                    />
                </div>
            )
        }

        // Special handling for CollapseBlock - pass child blocks and callbacks
        if (block.type === 'CollapseBlock') {
            return (
                <div style={cssStyles} className={!isVisible ? 'hidden' : ''}>
                    <CollapseBlock
                        block={block}
                        onUpdate={onUpdate}
                        readonly={readonly}
                        childBlocks={childBlocks}
                        allBlocks={page?.blocks || []}
                        blockManager={blockManager}
                        onBlockSelect={onBlockSelect}
                        selectedBlockId={selectedBlockId}
                        onBlockDelete={onBlockDelete}
                        onBlockUpdate={onBlockUpdate}
                    />
                </div>
            )
        }
        
        // Check if component accepts readonly prop
        const props: any = {
            block,
            onUpdate: onUpdate || (() => {}),
            readonly,
        }
        // Only add readonly if the component signature supports it
        // Most blocks don't need it, so we'll pass it conditionally
        return (
            <div style={cssStyles} className={!isVisible ? 'hidden' : ''}>
                <CustomComponent {...props} />
            </div>
        )
    }
    
    // Fallback to schema renderer
    return (
        <div style={cssStyles} className={!isVisible ? 'hidden' : ''}>
            <SchemaRenderer
                schema={block.schema}
                value={undefined}
                onChange={() => {}}
            />
        </div>
    )
}

function getBlockComponent(
    blockType: string
): React.ComponentType<any> | null {
    switch (blockType) {
        case 'DataBlock':
            return DataBlock
        case 'FormBlock':
            // Use enhanced form block for collection-aware forms
            return EnhancedFormBlock
        case 'FormViewBlock':
            return FormViewBlock
        case 'LayoutBlock':
            return LayoutBlock
        case 'CardBlock':
            return CardBlock
        case 'TableBlock':
            // Use enhanced table block for collection-aware tables
            return EnhancedTableBlock
        case 'ListBlock':
            return ListBlock
        case 'DetailsBlock':
            // Use enhanced details block for collection-aware details
            return EnhancedDetailsBlock
        case 'GridCardBlock':
            // Use enhanced grid card block for collection-aware grids
            return EnhancedGridCardBlock
        case 'MarkdownBlock':
            return MarkdownBlock
        case 'TextBlock':
            return TextBlock
        case 'HeadingBlock':
            return TextBlock // Heading uses TextBlock with different tag
        case 'ImageBlock':
            return ImageBlock
        case 'ButtonBlock':
            return ButtonBlock
        case 'MapBlock':
            return MapBlock
        case 'IframeBlock':
            return IframeBlock
        case 'CollapseBlock':
            return CollapseBlock
        case 'ActionPanelBlock':
            return ActionPanelBlock
        case 'CalendarBlock':
            return CalendarBlock
        case 'ChartsBlock':
            return ChartsBlock
        case 'GanttBlock':
            return GanttBlock
        case 'KanbanBlock':
            return KanbanBlock
        case 'NavigationBlock':
            return NavigationBlock
        case 'PageLoginBlock':
            return PageLoginBlock
        case 'PageRegisterBlock':
            return PageRegisterBlock
        case 'ProtectedBlock':
            return ProtectedBlock
        default:
            return null
    }
}

