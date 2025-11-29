/**
 * Page Renderer
 * 
 * Renders a page from a stored page definition.
 * This is used for displaying published pages or previewing pages.
 */

import React from 'react'
import { PageDefinition } from '../lib/pages-api'
import { BlockRenderer } from '../editor/block-renderer'
import { blockManager } from '../blocks/block-manager'
// Ensure blocks are registered by importing the blocks module
import '../blocks'
// Ensure schema components are registered
import '../schema-component'

export interface PageRendererProps {
    /**
     * Page definition to render
     */
    page: PageDefinition
    
    /**
     * Whether to show in read-only mode
     */
    readonly?: boolean
    
    /**
     * Optional record ID to pass to blocks (e.g., for details pages)
     */
    recordId?: string
}

export function PageRenderer({ page, readonly = true, recordId }: PageRendererProps): React.ReactElement {
    if (!page.blocks || page.blocks.length === 0) {
        return (
            <div className="flex items-center justify-center min-h-screen text-muted-foreground">
                <div className="text-center">
                    <p className="text-lg mb-2">No content</p>
                    <p className="text-sm">This page has no blocks to display.</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-background">
            {/* Page Header */}
            <div className="border-b bg-muted/50 py-8">
                <div className="max-w-4xl mx-auto px-8">
                    <h1 className="text-3xl font-bold mb-2">{page.title}</h1>
                    {page.description && (
                        <p className="text-muted-foreground">{page.description}</p>
                    )}
                </div>
            </div>

            {/* Page Content */}
            <div className="py-8">
                <div className="max-w-4xl mx-auto px-8">
                    {page.blocks.map(block => {
                        // Pass recordId to blocks that need it (like DetailsBlock)
                        const blockWithRecordId = recordId ? {
                            ...block,
                            schema: {
                                ...block.schema,
                                'x-component-props': {
                                    ...block.schema?.['x-component-props'],
                                    recordId,
                                },
                            },
                        } : block
                        
                        return (
                            <div key={block.id} className="mb-4">
                                <BlockRenderer
                                    block={blockWithRecordId}
                                    blockManager={blockManager}
                                    readonly={readonly}
                                />
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}

