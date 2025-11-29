/**
 * Block Manager
 * 
 * Manages block definitions and operations.
 */

import React from 'react'
import {
    BlockDefinition,
    BlockInstance,
    PageDefinition,
    IBlockManager,
} from './types'

class BlockManagerImpl implements IBlockManager {
    private blocks: Map<string, BlockDefinition> = new Map()

    registerBlock(definition: BlockDefinition): void {
        this.blocks.set(definition.type, definition)
    }

    getBlock(type: string): BlockDefinition | undefined {
        return this.blocks.get(type)
    }

    listBlocks(category?: string): BlockDefinition[] {
        const allBlocks = Array.from(this.blocks.values())
        if (category) {
            return allBlocks.filter(block => block.category === category)
        }
        return allBlocks
    }

    createBlock(type: string, props?: Record<string, any>): BlockInstance {
        const definition = this.getBlock(type)
        if (!definition) {
            throw new Error(`Block type "${type}" not found`)
        }

        const id = this.generateBlockId()
        const schema = { ...definition.defaultSchema, ...props }

        return {
            id,
            type,
            schema,
            order: 0,
        }
    }

    updateBlock(block: BlockInstance, updates: Partial<BlockInstance>): BlockInstance {
        return {
            ...block,
            ...updates,
            schema: updates.schema || block.schema,
        }
    }

    deleteBlock(blockId: string, page: PageDefinition): PageDefinition {
        // Find and remove block
        const blocks = page.blocks.filter(b => b.id !== blockId)
        
        // Remove from parent's children
        const updatedBlocks = blocks.map(block => {
            if (block.children?.includes(blockId)) {
                return {
                    ...block,
                    children: block.children.filter(id => id !== blockId),
                }
            }
            return block
        })

        return {
            ...page,
            blocks: updatedBlocks,
        }
    }

    moveBlock(blockId: string, newParentId: string | undefined, page: PageDefinition): PageDefinition {
        const block = page.blocks.find(b => b.id === blockId)
        if (!block) {
            throw new Error(`Block "${blockId}" not found`)
        }

        const updatedBlocks = page.blocks.map(b => {
            // Remove from old parent
            if (b.children?.includes(blockId)) {
                return {
                    ...b,
                    children: b.children.filter(id => id !== blockId),
                }
            }
            return b
        })

        // Add to new parent
        if (newParentId) {
            const parentIndex = updatedBlocks.findIndex(b => b.id === newParentId)
            if (parentIndex !== -1) {
                const parent = updatedBlocks[parentIndex]
                updatedBlocks[parentIndex] = {
                    ...parent,
                    children: [...(parent.children || []), blockId],
                }
            }
        }

        // Update block's parent
        const blockIndex = updatedBlocks.findIndex(b => b.id === blockId)
        if (blockIndex !== -1) {
            updatedBlocks[blockIndex] = {
                ...block,
                parentId: newParentId,
            }
        }

        return {
            ...page,
            blocks: updatedBlocks,
        }
    }

    duplicateBlock(blockId: string, page: PageDefinition): PageDefinition {
        const block = page.blocks.find(b => b.id === blockId)
        if (!block) {
            throw new Error(`Block "${blockId}" not found`)
        }

        const newBlock = this.createBlock(block.type, block.schema['x-component-props'])
        newBlock.parentId = block.parentId
        newBlock.order = (block.order || 0) + 1

        // Add to parent's children
        const updatedBlocks = page.blocks.map(b => {
            if (b.id === block.parentId) {
                return {
                    ...b,
                    children: [...(b.children || []), newBlock.id],
                }
            }
            return b
        })

        // Recursively duplicate children
        if (block.children && block.children.length > 0) {
            const childBlocks: BlockInstance[] = []
            
            for (const childId of block.children) {
                const child = page.blocks.find(b => b.id === childId)
                if (child) {
                    // Create duplicate of child block
                    const duplicatedChild = this.createBlock(child.type, child.schema['x-component-props'])
                    duplicatedChild.parentId = newBlock.id
                    duplicatedChild.order = child.order || 0
                    
                    // Recursively duplicate grandchildren
                    if (child.children && child.children.length > 0) {
                        const grandChildren: BlockInstance[] = []
                        for (const grandChildId of child.children) {
                            const grandChild = page.blocks.find(b => b.id === grandChildId)
                            if (grandChild) {
                                const duplicatedGrandChild = this.createBlock(grandChild.type, grandChild.schema['x-component-props'])
                                duplicatedGrandChild.parentId = duplicatedChild.id
                                duplicatedGrandChild.order = grandChild.order || 0
                                grandChildren.push(duplicatedGrandChild)
                            }
                        }
                        duplicatedChild.children = grandChildren.map(c => c.id)
                        childBlocks.push(...grandChildren)
                    }
                    
                    childBlocks.push(duplicatedChild)
                }
            }

            newBlock.children = childBlocks.map(c => c.id)
            updatedBlocks.push(...childBlocks)
        }

        updatedBlocks.push(newBlock)

        return {
            ...page,
            blocks: updatedBlocks,
        }
    }

    /**
     * Generate unique block ID
     */
    private generateBlockId(): string {
        return `block_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    }
}

// Global block manager instance
export const blockManager = new BlockManagerImpl()

// React context for block manager
export const BlockManagerContext = React.createContext<IBlockManager>(blockManager)

/**
 * Hook to access block manager
 */
export function useBlockManager(): IBlockManager {
    return React.useContext(BlockManagerContext)
}

