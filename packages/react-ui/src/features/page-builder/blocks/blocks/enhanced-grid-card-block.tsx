/**
 * Enhanced Grid Card Block Component
 * 
 * Displays collection data in a grid of cards.
 * Supports clicking on cards to navigate to details pages.
 */

import React from 'react'
import { useNavigate } from 'react-router-dom'
import { BlockInstance } from '../types'
import { useCollection, useCollectionRecords } from '@/features/collections/lib/collections-hooks'
import { Loader2, ExternalLink } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { usePage } from '../../lib/pages-hooks'
import { PageModal } from '../../components/page-modal'

export interface EnhancedGridCardBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function EnhancedGridCardBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: EnhancedGridCardBlockProps): React.ReactElement {
    const navigate = useNavigate()
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''
    const detailsPageId = block.schema?.['x-component-props']?.detailsPageId || ''
    const openMode = block.schema?.['x-component-props']?.openMode || 'page' // 'page' or 'modal'
    const modalSize = block.schema?.['x-component-props']?.modalSize || 'xl'
    const selectedFields = block.schema?.['x-component-props']?.selectedFields || []
    const cardTitleField = block.schema?.['x-component-props']?.cardTitleField || selectedFields[0] || 'id'
    const cardDescriptionField = block.schema?.['x-component-props']?.cardDescriptionField || selectedFields[1] || ''
    const imageField = block.schema?.['x-component-props']?.imageField || ''
    const urlField = block.schema?.['x-component-props']?.urlField || ''
    const showImage = block.schema?.['x-component-props']?.showImage !== false
    const showUrl = block.schema?.['x-component-props']?.showUrl !== false
    const columns = block.schema?.['x-component-props']?.columns || 3
    
    const { data: collection, isLoading: collectionLoading } = useCollection(collectionName)
    const { data: recordsData, isLoading: recordsLoading } = useCollectionRecords(collectionName)
    const { data: detailsPage } = usePage(detailsPageId || '', { enabled: !!detailsPageId && openMode === 'modal' })
    
    const [modalOpen, setModalOpen] = React.useState(false)
    const [modalRecordId, setModalRecordId] = React.useState<string | undefined>(undefined)
    
    const records = recordsData?.records || []
    
    const handleCardClick = (recordId: string) => {
        // Don't navigate if using sample/preview data
        if (recordId.startsWith('sample-') || recordId.startsWith('preview-')) {
            return
        }
        
        if (detailsPageId && !readonly) {
            if (openMode === 'modal') {
                setModalRecordId(recordId)
                setModalOpen(true)
            } else {
                navigate(`/pages/${detailsPageId}/view?recordId=${recordId}`)
            }
        }
    }
    
    const formatValue = (value: any, type: string): string => {
        if (value === null || value === undefined) return '-'
        
        if (type === 'json') {
            return JSON.stringify(value)
        }
        if (type === 'boolean') {
            return value ? 'Yes' : 'No'
        }
        if (type === 'date' || type === 'datetime') {
            try {
                return new Date(value).toLocaleDateString()
            } catch {
                return String(value)
            }
        }
        
        return String(value)
    }
    
    // Helper function to check if a string is a valid URL
    const isValidUrl = (str: string): boolean => {
        try {
            new URL(str)
            return true
        } catch {
            return false
        }
    }
    
    // Helper function to check if a string is a valid image URL
    const isValidImageUrl = (str: string): boolean => {
        if (!str || typeof str !== 'string') return false
        const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp']
        const lowerStr = str.toLowerCase()
        return isValidUrl(str) && imageExtensions.some(ext => lowerStr.includes(ext))
    }
    
    if (collectionLoading) {
        return (
            <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading grid...</span>
                </div>
            </div>
        )
    }
    
    if (!collectionName) {
        return (
            <div className="p-4 border rounded-lg bg-muted/50">
                <div className="text-sm text-muted-foreground">
                    <p className="font-medium mb-1">No collection selected</p>
                    <p>Select a collection in the properties panel to display data.</p>
                </div>
            </div>
        )
    }
    
    if (!collection) {
        return (
            <div className="p-4 border rounded-lg bg-destructive/10">
                <div className="text-sm text-destructive">
                    Collection "{collectionName}" not found
                </div>
            </div>
        )
    }
    
    if (recordsLoading) {
        return (
            <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading records...</span>
                </div>
            </div>
        )
    }
    
    if (records.length === 0) {
        return (
            <div className="p-4 border rounded-lg bg-muted/50">
                <div className="text-sm text-muted-foreground text-center py-8">
                    <p className="font-medium mb-1">No records found</p>
                    <p>Add records to your collection to see them displayed here.</p>
                </div>
            </div>
        )
    }
    
    return (
        <>
            <div 
                className="grid gap-4"
                style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
            >
                {records.map((record: any) => {
                    const titleField = collection.fields.find(f => f.name === cardTitleField)
                    const descriptionField = collection.fields.find(f => f.name === cardDescriptionField)
                    
                    const title = titleField ? formatValue(record[cardTitleField], titleField.type) : `Record ${record.id}`
                    const description = descriptionField ? formatValue(record[cardDescriptionField], descriptionField.type) : ''
                    const imageUrl = imageField && showImage ? record[imageField] : null
                    const url = urlField && showUrl ? record[urlField] : null
                    const hasImage = imageUrl && (isValidImageUrl(imageUrl) || imageUrl.startsWith('http'))
                    
                    return (
                        <Card
                            key={record.id}
                            className={`cursor-pointer transition-all hover:shadow-lg ${
                                detailsPageId && !readonly ? 'hover:border-primary' : ''
                            }`}
                            onClick={() => handleCardClick(record.id)}
                        >
                            {/* Image at the top of the card */}
                            {hasImage && (
                                <div className="w-full h-48 overflow-hidden rounded-t-lg">
                                    <img 
                                        src={imageUrl} 
                                        alt={title}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            // Hide image if it fails to load
                                            e.currentTarget.style.display = 'none'
                                        }}
                                    />
                                </div>
                            )}
                            
                            <CardHeader>
                                <CardTitle className="text-lg">{title}</CardTitle>
                                {description && (
                                    <CardDescription>{description}</CardDescription>
                                )}
                            </CardHeader>
                            {selectedFields.length > 0 && (
                                <CardContent>
                                    <div className="space-y-2">
                                        {selectedFields
                                            .filter((fieldName: string) => 
                                                fieldName !== cardTitleField && 
                                                fieldName !== cardDescriptionField &&
                                                fieldName !== imageField &&
                                                fieldName !== urlField &&
                                                fieldName !== 'id'
                                            )
                                            .slice(0, 3) // Limit to 3 additional fields
                                            .map((fieldName: string) => {
                                                const field = collection.fields.find(f => f.name === fieldName)
                                                if (!field) return null
                                                
                                                const value = record[fieldName]
                                                let displayValue: React.ReactNode = formatValue(value, field.type)
                                                
                                                // If this is the URL field and it's a valid URL, make it a link
                                                if (fieldName === urlField && showUrl && value && isValidUrl(value)) {
                                                    displayValue = (
                                                        <a 
                                                            href={value} 
                                                            target="_blank" 
                                                            rel="noopener noreferrer"
                                                            className="text-primary hover:underline"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            {value}
                                                        </a>
                                                    )
                                                }
                                                
                                                return (
                                                    <div key={fieldName} className="text-sm">
                                                        <span className="font-medium text-muted-foreground">
                                                            {field.label || fieldName}:
                                                        </span>{' '}
                                                        <span>{displayValue}</span>
                                                    </div>
                                                )
                                            })}
                                    </div>
                                    
                                    {/* URL link button if configured */}
                                    {url && isValidUrl(url) && (
                                        <div className="mt-4 pt-4 border-t">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="w-full"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    window.open(url, '_blank', 'noopener,noreferrer')
                                                }}
                                            >
                                                <ExternalLink className="w-4 h-4 mr-2" />
                                                Visit Link
                                            </Button>
                                        </div>
                                    )}
                                    
                                    {detailsPageId && !readonly && (
                                        <div className="mt-4 pt-4 border-t">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="w-full"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handleCardClick(record.id)
                                                }}
                                            >
                                                <ExternalLink className="w-4 h-4 mr-2" />
                                                View Details
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            )}
                        </Card>
                    )
                })}
            </div>
            
            {/* Modal for details page */}
            {openMode === 'modal' && detailsPage && (
                <PageModal
                    page={detailsPage}
                    recordId={modalRecordId}
                    open={modalOpen}
                    onOpenChange={setModalOpen}
                    size={modalSize}
                />
            )}
        </>
    )
}

