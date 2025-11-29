/**
 * Block System Types
 * 
 * Types for the drag-and-drop block-based page builder.
 */

import { ComponentSchema } from '../schema-component/types'

/**
 * Block definition
 */
export interface BlockDefinition {
    /**
     * Block type/name (e.g., 'DataBlock', 'FormBlock', 'CardBlock')
     */
    type: string
    
    /**
     * Block title/label
     */
    title: string
    
    /**
     * Block description
     */
    description?: string
    
    /**
     * Block icon (component or string)
     */
    icon?: string | React.ComponentType
    
    /**
     * Block category
     */
    category?: 'data' | 'form' | 'layout' | 'chart' | 'custom'
    
    /**
     * Default schema for this block
     */
    defaultSchema: ComponentSchema
    
    /**
     * Block settings schema (for properties panel)
     */
    settingsSchema?: ComponentSchema
    
    /**
     * Default props
     */
    defaultProps?: Record<string, any>
    
    /**
     * Block template (pre-configured)
     */
    template?: BlockTemplate
    
    /**
     * Whether block can have children
     */
    canHaveChildren?: boolean
    
    /**
     * Maximum number of children
     */
    maxChildren?: number
    
    /**
     * Minimum number of children
     */
    minChildren?: number
}

/**
 * Block template
 */
export interface BlockTemplate {
    /**
     * Template name
     */
    name: string
    
    /**
     * Template description
     */
    description?: string
    
    /**
     * Template preview image
     */
    preview?: string
    
    /**
     * Template schema
     */
    schema: ComponentSchema
}

/**
 * Block instance (in a page)
 */
export interface BlockInstance {
    /**
     * Block ID (unique)
     */
    id: string
    
    /**
     * Block type
     */
    type: string
    
    /**
     * Block schema (current configuration)
     */
    schema: ComponentSchema
    
    /**
     * Block position (for layout)
     */
    position?: {
        x: number
        y: number
    }
    
    /**
     * Block size (for layout)
     */
    size?: {
        width: number
        height: number
    }
    
    /**
     * Child block IDs
     */
    children?: string[]
    
    /**
     * Parent block ID
     */
    parentId?: string
    
    /**
     * Block order (for sorting)
     */
    order?: number
}

/**
 * Block registry entry
 */
export interface BlockRegistryEntry extends BlockDefinition {
    /**
     * Block component (optional, can use schema renderer)
     */
    component?: React.ComponentType<any>
}

/**
 * Page definition
 */
export interface PageDefinition {
    /**
     * Page ID
     */
    id: string
    
    /**
     * Page title
     */
    title: string
    
    /**
     * Page description
     */
    description?: string
    
    /**
     * Root blocks
     */
    blocks: BlockInstance[]
    
    /**
     * Page metadata
     */
    metadata?: Record<string, any>
    
    /**
     * Page version
     */
    version?: number
    
    /**
     * Created date
     */
    createdAt?: Date
    
    /**
     * Updated date
     */
    updatedAt?: Date
}

/**
 * Block manager interface
 */
export interface IBlockManager {
    /**
     * Register a block type
     */
    registerBlock(definition: BlockDefinition): void
    
    /**
     * Get block definition
     */
    getBlock(type: string): BlockDefinition | undefined
    
    /**
     * List all registered blocks
     */
    listBlocks(category?: string): BlockDefinition[]
    
    /**
     * Create block instance
     */
    createBlock(type: string, props?: Record<string, any>): BlockInstance
    
    /**
     * Update block instance
     */
    updateBlock(block: BlockInstance, updates: Partial<BlockInstance>): BlockInstance
    
    /**
     * Delete block instance
     */
    deleteBlock(blockId: string, page: PageDefinition): PageDefinition
    
    /**
     * Move block
     */
    moveBlock(blockId: string, newParentId: string | undefined, page: PageDefinition): PageDefinition
    
    /**
     * Duplicate block
     */
    duplicateBlock(blockId: string, page: PageDefinition): PageDefinition
}

