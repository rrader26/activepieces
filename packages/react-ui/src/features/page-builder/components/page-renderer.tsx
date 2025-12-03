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
import { PageAuthGuard } from './page-auth-guard'
import { authenticationSession } from '@/lib/authentication-session'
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
    const platformId = authenticationSession.getPlatformId() || ''
    const requiresAuth = page.requiresAuth || false

    // Determine container width classes based on page settings
    const getContainerClasses = () => {
        const containerWidth = page.containerWidth || 'container'
        
        if (containerWidth === 'full') {
            return 'w-full'
        } else if (containerWidth === 'custom' && page.customContainerWidth) {
            return 'mx-auto'
        } else {
            // Default container with responsive max-width
            return 'w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'
        }
    }

    const getContainerStyle = () => {
        if (page.containerWidth === 'custom' && page.customContainerWidth) {
            return { maxWidth: `${page.customContainerWidth}px` }
        }
        return undefined
    }

    const containerClasses = getContainerClasses()
    const containerStyle = getContainerStyle()

    // Wrap content in auth guard if page requires authentication
    const renderContent = () => {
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

        const showHeader = page.showHeader !== undefined ? page.showHeader : true

        return (
            <div className="min-h-screen bg-background">
                {/* Page Header */}
                {showHeader && (
                    <div className="border-b bg-muted/50 py-4 sm:py-6 md:py-8">
                        <div className={containerClasses} style={containerStyle}>
                            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">{page.title}</h1>
                            {page.description && (
                                <p className="text-sm sm:text-base text-muted-foreground">{page.description}</p>
                            )}
                        </div>
                    </div>
                )}

                {/* Page Content */}
                <div className="py-4 sm:py-6 md:py-8">
                    <div className={containerClasses} style={containerStyle}>
                        {/* Filter out child blocks - they should only be rendered inside their parent containers */}
                        {page.blocks
                            .filter(block => !block.parentId)
                            .map(block => {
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
                                    <div key={block.id} className="mb-4 sm:mb-6">
                                        <BlockRenderer
                                            block={blockWithRecordId}
                                            blockManager={blockManager}
                                            readonly={readonly}
                                            page={{ blocks: page.blocks }}
                                            pageDefinition={page}
                                            onBlockSelect={undefined}
                                            selectedBlockId={undefined}
                                            onBlockDelete={undefined}
                                            onBlockUpdate={undefined}
                                        />
                                    </div>
                                )
                            })}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <PageAuthGuard platformId={platformId} requiresAuth={requiresAuth}>
            {renderContent()}
        </PageAuthGuard>
    )
}

