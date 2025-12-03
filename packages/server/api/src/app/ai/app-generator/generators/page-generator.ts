import { FastifyBaseLogger } from 'fastify'
import { ActivepiecesError, ErrorCode } from '@activepieces/shared'

/**
 * Block instance structure
 */
export interface BlockInstance {
    id: string
    type: string
    schema: any // ComponentSchema
    children?: BlockInstance[]
}

/**
 * Validates and normalizes a generated page
 */
export class PageGenerator {
    private readonly validBlockTypes = [
        'TableBlock',
        'FormBlock',
        'DetailsBlock',
        'ListBlock',
        'GridCardBlock',
        'LayoutBlock',
        'MarkdownBlock',
        'TextBlock',
        'HeadingBlock',
        'ImageBlock',
        'ButtonBlock',
        'MapBlock',
        'IframeBlock',
        'CollapseBlock',
        'ActionPanelBlock',
        'CalendarBlock',
        'ChartsBlock',
        'GanttBlock',
        'KanbanBlock',
        'NavigationBlock',
        'ProtectedBlock',
        'CardBlock', // Support card blocks for wrapping content
    ]

    constructor(private readonly log: FastifyBaseLogger) {}

    /**
     * Validate and normalize a generated page
     */
    validateAndNormalize(page: {
        title: string
        description?: string
        blocks: any[]
    }): {
        title: string
        description?: string
        blocks: BlockInstance[]
    } {
        // Validate page title
        if (!page.title || typeof page.title !== 'string') {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: 'Page title is required and must be a string',
                },
            })
        }

        // Validate and normalize blocks
        const normalizedBlocks = (page.blocks || []).map((block, index) => {
            return this.validateAndNormalizeBlock(block, index)
        })

        return {
            title: page.title.trim(),
            description: page.description?.trim(),
            blocks: normalizedBlocks,
        }
    }

    /**
     * Validate and normalize a block
     */
    private validateAndNormalizeBlock(block: any, index: number): BlockInstance {
        // Validate block type
        if (!block.type || typeof block.type !== 'string') {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Block at index ${index} is missing a type`,
                },
            })
        }

        if (!this.validBlockTypes.includes(block.type)) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Invalid block type "${block.type}" at index ${index}. Valid types: ${this.validBlockTypes.join(', ')}`,
                },
            })
        }

        // Generate block ID if not provided
        const blockId = block.id || `block_${index}_${Date.now()}`

        // Ensure schema exists
        const schema = block.schema || {
            'x-component': block.type,
            'x-component-props': {},
        }

        // Validate and normalize children if block can have children
        // Support deeply nested children (LayoutBlocks can contain other LayoutBlocks, etc.)
        let children: BlockInstance[] | undefined
        if (block.children && Array.isArray(block.children)) {
            children = block.children.map((child: any, childIndex: number) => {
                // Recursively validate nested blocks
                return this.validateAndNormalizeBlock(child, childIndex)
            })
        }

        return {
            id: blockId,
            type: block.type,
            schema,
            ...(children && children.length > 0 ? { children } : {}),
        }
    }

    /**
     * Generate a slug from a page title
     */
    generateSlug(title: string): string {
        return title
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '') // Remove special characters
            .replace(/\s+/g, '-') // Replace spaces with dashes
            .replace(/-+/g, '-') // Replace multiple dashes with single
            .replace(/^_+|_+$/g, '') // Remove leading/trailing underscores
    }
}

