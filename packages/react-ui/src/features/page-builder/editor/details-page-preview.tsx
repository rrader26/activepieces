/**
 * Details Page Preview Component
 * 
 * Shows a preview of what a details page will look like when rendered.
 * Used in the properties panel when configuring table blocks.
 */

import React from 'react'
import { usePage } from '../lib/pages-hooks'
import { useCollection } from '@/features/collections/lib/collections-hooks'
import { PageRenderer } from '../components/page-renderer'
import { Loader2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EnhancedDetailsBlock } from '../blocks/blocks/enhanced-details-block'
import type { BlockInstance } from '../blocks/types'

export interface DetailsPagePreviewProps {
    /**
     * Page ID to preview
     */
    pageId: string | null
    
    /**
     * Optional sample record ID for preview
     */
    sampleRecordId?: string
}

export function DetailsPagePreview({ 
    pageId, 
    sampleRecordId = 'preview-record-1' 
}: DetailsPagePreviewProps): React.ReactElement {
    const { data: page, isLoading, error } = usePage(pageId || '', { 
        enabled: !!pageId 
    })
    
    if (!pageId) {
        return (
            <div className="p-4 border rounded-lg bg-muted/30">
                <p className="text-sm text-muted-foreground text-center">
                    Select a details page to see a preview
                </p>
            </div>
        )
    }
    
    if (isLoading) {
        return (
            <div className="p-8 border rounded-lg bg-muted/30 flex items-center justify-center">
                <div className="flex flex-col items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Loading preview...</p>
                </div>
            </div>
        )
    }
    
    if (error || !page) {
        return (
            <div className="p-4 border rounded-lg bg-destructive/10">
                <p className="text-sm text-destructive">
                    Failed to load page preview. Make sure the page exists and contains a Details Block.
                </p>
            </div>
        )
    }
    
    // Find the details block in the page
    const detailsBlock = page.blocks?.find(block => 
        block.type === 'DetailsBlock' || block.schema?.['x-component'] === 'EnhancedDetailsBlock'
    )

    // Get collection name (must be at top level for hooks)
    const collectionName = detailsBlock?.schema?.['x-component-props']?.collectionName
    const { data: collection } = useCollection(collectionName || '', { enabled: !!collectionName })

    // If we have a details block, show a preview with sample data
    if (detailsBlock) {
        
        // Generate sample record based on collection fields
        const sampleRecord: any = { id: sampleRecordId }
        if (collection?.fields) {
            collection.fields.forEach(field => {
                if (field.name === 'id') return
                switch (field.type) {
                    case 'string':
                    case 'text':
                        sampleRecord[field.name] = `Sample ${field.label || field.name}`
                        break
                    case 'number':
                    case 'integer':
                        sampleRecord[field.name] = 123
                        break
                    case 'boolean':
                        sampleRecord[field.name] = true
                        break
                    case 'date':
                    case 'datetime':
                        sampleRecord[field.name] = new Date().toISOString()
                        break
                    default:
                        sampleRecord[field.name] = `Sample ${field.name}`
                }
            })
        }

        // Create a preview block with sample data
        const previewBlock: BlockInstance = {
            ...detailsBlock,
            schema: {
                ...detailsBlock.schema,
                'x-component-props': {
                    ...detailsBlock.schema?.['x-component-props'],
                    recordId: sampleRecordId,
                },
            },
        }

        return (
            <Card className="border-2">
                <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Preview: {page.title}</CardTitle>
                    <CardDescription className="text-xs">
                        This is how the details page will appear when opened (with sample data)
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="border-t bg-background">
                        <div className="max-h-96 overflow-y-auto p-4">
                            <div className="scale-90 origin-top-left">
                                {collection ? (
                                    <EnhancedDetailsBlock
                                        block={previewBlock}
                                        readonly={true}
                                        sampleRecord={sampleRecord}
                                    />
                                ) : (
                                    <div className="p-4 border rounded-lg">
                                        <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        )
    }

    // Fallback to full page renderer
    return (
        <Card className="border-2">
            <CardHeader className="pb-3">
                <CardTitle className="text-sm">Preview: {page.title}</CardTitle>
                <CardDescription className="text-xs">
                    This is how the details page will appear when opened
                </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <div className="border-t bg-background">
                    <div className="max-h-96 overflow-y-auto p-4">
                        <div className="scale-90 origin-top-left">
                            <PageRenderer 
                                page={page} 
                                readonly={true}
                                recordId={sampleRecordId}
                            />
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}

