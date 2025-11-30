/**
 * Enhanced Block Properties Panel
 * 
 * Enhanced properties panel with collection selection and field configuration
 * for building no-code forms and pages.
 */

import React, { useState, useEffect, useMemo } from 'react'
import { BlockInstance, BlockDefinition } from '../blocks/types'
import type { IBlockManager } from '../blocks/types'
import { useCollections, useCollection } from '@/features/collections/lib/collections-hooks'
import { usePages } from '@/features/page-builder/lib/pages-hooks'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { Plus, Trash2 } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { StylingPanel } from './styling-panel'
import { ImageSelector } from './image-selector'
import { FormFieldSelector } from './form-field-selector'
import { TableColumnSelector } from './table-column-selector'
import { DetailsFieldSelector } from './details-field-selector'
import { DetailsPagePreview } from './details-page-preview'
import { FlowSelector } from './flow-selector'
import { FlowPayloadConfig, type PayloadMapping } from './flow-payload-config'
import { CodeEditorField } from './code-editor-field'
import { Switch } from '@/components/ui/switch'

export interface EnhancedBlockPropertiesPanelProps {
    block: BlockInstance
    blockManager: IBlockManager
    onUpdate: (updates: Partial<BlockInstance>) => void
}

export function EnhancedBlockPropertiesPanel({
    block,
    blockManager,
    onUpdate,
}: EnhancedBlockPropertiesPanelProps): React.ReactElement {
    const definition = blockManager.getBlock(block.type)
    const { data: collectionsData } = useCollections()
    const collections = collectionsData?.collections || []
    const { data: pagesData } = usePages()
    const pages = pagesData?.pages || []
    
    const props = block.schema?.['x-component-props'] || {}
    const [localProps, setLocalProps] = useState(props)
    
    // Get collection for form field selector
    const collectionName = localProps.collectionName
    const { data: selectedCollection } = useCollection(collectionName || '')
    
    // Filter pages that have a DetailsBlock
    const detailsPages = useMemo(() => {
        return pages.filter(page => page.hasDetailsBlock === true)
    }, [pages])
    
    useEffect(() => {
        setLocalProps(block.schema?.['x-component-props'] || {})
    }, [block.id, block.schema])
    
    const handlePropChange = (key: string, value: any) => {
        const newProps = { ...localProps, [key]: value }
        setLocalProps(newProps)
        onUpdate({
            schema: {
                ...block.schema,
                'x-component-props': newProps,
            },
        })
    }
    
    if (!definition) {
        return (
            <div className="p-4 text-destructive">
                Unknown block type: {block.type}
            </div>
        )
    }
    
    return (
        <div className="flex flex-col h-full bg-background">
            <div className="p-5 border-b border-border bg-gradient-to-r from-muted/50 to-background">
                <h2 className="text-xl font-bold text-foreground">Properties</h2>
                <p className="text-sm text-muted-foreground mt-1">
                    {definition.title}
                </p>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {/* General Settings */}
                <div className="space-y-4">
                    <h3 className="text-sm font-semibold">General</h3>
                    
                    {(block.type === 'FormBlock' || block.type === 'EnhancedFormBlock' || 
                      block.type === 'DetailsBlock' || block.type === 'GridCardBlock') && (
                        <div className="space-y-2">
                            <Label htmlFor="collection">Collection</Label>
                            <Select
                                value={localProps.collectionName || ''}
                                onValueChange={(value) => handlePropChange('collectionName', value)}
                            >
                                <SelectTrigger id="collection">
                                    <SelectValue placeholder="Select a collection" />
                                </SelectTrigger>
                                <SelectContent>
                                    {collections.length === 0 ? (
                                        <div className="px-2 py-1.5 text-sm text-muted-foreground">
                                            No collections available
                                        </div>
                                    ) : (
                                        collections.map((collection) => (
                                            <SelectItem key={collection.name} value={collection.name}>
                                                {collection.label || collection.name}
                                            </SelectItem>
                                        ))
                                    )}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Select the collection this block will use for data
                            </p>
                        </div>
                    )}
                    
                    {/* Table/List Block - Data Source Selection */}
                    {(block.type === 'TableBlock' || block.type === 'ListBlock') && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="dataSource">Data Source</Label>
                                <Select
                                    value={localProps.dataSource || 'collection'}
                                    onValueChange={(value) => {
                                        const newProps = {
                                            ...localProps,
                                            dataSource: value,
                                            // Clear collection/flow when switching
                                            collectionName: value === 'collection' ? localProps.collectionName : '',
                                            flowId: value === 'flow' ? localProps.flowId : '',
                                        }
                                        setLocalProps(newProps)
                                        onUpdate({
                                            schema: {
                                                ...block.schema,
                                                'x-component-props': newProps,
                                            },
                                        })
                                    }}
                                >
                                    <SelectTrigger id="dataSource">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="collection">Collection</SelectItem>
                                        <SelectItem value="flow">Flow Output</SelectItem>
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-muted-foreground">
                                    Choose whether to display data from a collection or flow output
                                </p>
                            </div>
                            
                            {/* Collection Selector */}
                            {(localProps.dataSource === 'collection' || !localProps.dataSource) && (
                                <div className="space-y-2">
                                    <Label htmlFor="collection">Collection</Label>
                                    <Select
                                        value={localProps.collectionName || ''}
                                        onValueChange={(value) => handlePropChange('collectionName', value)}
                                    >
                                        <SelectTrigger id="collection">
                                            <SelectValue placeholder="Select a collection" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {collections.length === 0 ? (
                                                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                                                    No collections available
                                                </div>
                                            ) : (
                                                collections.map((collection) => (
                                                    <SelectItem key={collection.name} value={collection.name}>
                                                        {collection.label || collection.name}
                                                    </SelectItem>
                                                ))
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                            
                            {/* Flow Selector */}
                            {localProps.dataSource === 'flow' && (
                                <div className="space-y-2">
                                    <FlowSelector
                                        value={localProps.flowId}
                                        onChange={(flowId) => handlePropChange('flowId', flowId)}
                                        label="Flow"
                                        description="Select a flow to display its output data in this table"
                                        showStatus={true}
                                        showPreview={true}
                                        filterEnabled={true}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                    
                    {/* Details Block - Field Selection & Configuration */}
                    {block.type === 'DetailsBlock' && localProps.collectionName && selectedCollection && (
                        <div className="mt-4 pt-4 border-t">
                            <DetailsFieldSelector
                                collection={selectedCollection}
                                selectedFields={localProps.selectedFields || []}
                                fieldConfigs={localProps.fieldConfigs || {}}
                                fieldLayout={localProps.fieldLayout || []}
                                columns={localProps.columns || 1}
                                onFieldsChange={(fieldNames) => {
                                    const currentOrder = localProps.fieldOrder || localProps.selectedFields || []
                                    const newOrder = [
                                        ...currentOrder.filter((f: string) => fieldNames.includes(f)),
                                        ...fieldNames.filter((f: string) => !currentOrder.includes(f))
                                    ]
                                    const newProps = {
                                        ...localProps,
                                        selectedFields: fieldNames,
                                        fieldOrder: newOrder,
                                    }
                                    setLocalProps(newProps)
                                    onUpdate({
                                        schema: {
                                            ...block.schema,
                                            'x-component-props': newProps,
                                        },
                                    })
                                }}
                                onFieldConfigsChange={(configs) => {
                                    const newProps = {
                                        ...localProps,
                                        fieldConfigs: configs,
                                    }
                                    setLocalProps(newProps)
                                    onUpdate({
                                        schema: {
                                            ...block.schema,
                                            'x-component-props': newProps,
                                        },
                                    })
                                }}
                                onLayoutChange={(layout) => {
                                    const newProps = {
                                        ...localProps,
                                        fieldLayout: layout,
                                    }
                                    setLocalProps(newProps)
                                    onUpdate({
                                        schema: {
                                            ...block.schema,
                                            'x-component-props': newProps,
                                        },
                                    })
                                }}
                                onColumnsChange={(columns) => {
                                    const newProps = {
                                        ...localProps,
                                        columns,
                                    }
                                    setLocalProps(newProps)
                                    onUpdate({
                                        schema: {
                                            ...block.schema,
                                            'x-component-props': newProps,
                                        },
                                    })
                                }}
                            />
                            <div className="mt-4 pt-4 border-t space-y-4">
                                <FlowSelector
                                    value={localProps.flowId}
                                    onChange={(flowId) => handlePropChange('flowId', flowId)}
                                    label="Trigger Flow on Submit"
                                    description="Select a flow to execute when actions are performed on this details page. Record data will be passed to the flow."
                                    showStatus={true}
                                    showPreview={true}
                                    filterEnabled={true}
                                />
                                {localProps.flowId && (
                                    <FlowPayloadConfig
                                        value={localProps.flowPayloadConfig}
                                        onChange={(config) => handlePropChange('flowPayloadConfig', config)}
                                        collectionName={localProps.collectionName}
                                        recordContext={{
                                            id: '{{ record.id }}',
                                            ...(selectedCollection?.fields.reduce((acc, field) => {
                                                acc[field.name] = `{{ record.${field.name} }}`
                                                return acc
                                            }, {} as Record<string, string>) || {}),
                                        }}
                                    />
                                )}
                            </div>
                        </div>
                    )}
                    
                    {(block.type === 'FormBlock' || block.type === 'EnhancedFormBlock') && (
                        <>
                            <div className="space-y-2">
                                <Label htmlFor="form-title">Form Title</Label>
                                <Input
                                    id="form-title"
                                    value={localProps.title || ''}
                                    onChange={(e) => handlePropChange('title', e.target.value)}
                                    placeholder="Enter form title"
                                />
                            </div>
                            
                            <div className="space-y-2">
                                <Label htmlFor="form-description">Form Description</Label>
                                <Textarea
                                    id="form-description"
                                    value={localProps.description || ''}
                                    onChange={(e) => handlePropChange('description', e.target.value)}
                                    placeholder="Enter form description"
                                    rows={3}
                                />
                            </div>
                            
                            <div className="space-y-2">
                                <Label htmlFor="submit-label">Submit Button Label</Label>
                                <Input
                                    id="submit-label"
                                    value={localProps.submitLabel || 'Submit'}
                                    onChange={(e) => handlePropChange('submitLabel', e.target.value)}
                                    placeholder="Submit"
                                />
                            </div>
                        </>
                    )}
                    
                    {/* Enhanced Form Block - Field Selection */}
                    {(block.type === 'FormBlock' || block.type === 'EnhancedFormBlock') && localProps.collectionName && selectedCollection && (
                        <div className="mt-4 pt-4 border-t">
                            <FormFieldSelector
                                collection={selectedCollection}
                                selectedFields={localProps.selectedFields || []}
                                fieldLayout={localProps.fieldLayout || []}
                                columns={localProps.columns || 1}
                                fieldConfigs={localProps.fieldConfigs || {}}
                                onFieldsChange={(fieldNames) => {
                                    // Get current field order or use selected fields
                                    const currentOrder = localProps.fieldOrder || localProps.selectedFields || []
                                    // Maintain order for existing fields, add new ones at end
                                    const newOrder = [
                                        ...currentOrder.filter((f: string) => fieldNames.includes(f)),
                                        ...fieldNames.filter((f: string) => !currentOrder.includes(f))
                                    ]
                                    // Update both selectedFields and fieldOrder in a single call to avoid race conditions
                                    const newProps = {
                                        ...localProps,
                                        selectedFields: fieldNames,
                                        fieldOrder: newOrder,
                                    }
                                    setLocalProps(newProps)
                                    onUpdate({
                                        schema: {
                                            ...block.schema,
                                            'x-component-props': newProps,
                                        },
                                    })
                                }}
                                onLayoutChange={(layout) => {
                                    const newProps = {
                                        ...localProps,
                                        fieldLayout: layout,
                                    }
                                    setLocalProps(newProps)
                                    onUpdate({
                                        schema: {
                                            ...block.schema,
                                            'x-component-props': newProps,
                                        },
                                    })
                                }}
                                onColumnsChange={(cols) => {
                                    const newProps = {
                                        ...localProps,
                                        columns: cols,
                                    }
                                    setLocalProps(newProps)
                                    onUpdate({
                                        schema: {
                                            ...block.schema,
                                            'x-component-props': newProps,
                                        },
                                    })
                                }}
                                onFieldConfigsChange={(configs) => {
                                    const newProps = {
                                        ...localProps,
                                        fieldConfigs: configs,
                                    }
                                    setLocalProps(newProps)
                                    onUpdate({
                                        schema: {
                                            ...block.schema,
                                            'x-component-props': newProps,
                                        },
                                    })
                                }}
                            />
                            <div className="mt-4 pt-4 border-t space-y-4">
                                <FlowSelector
                                    value={localProps.flowId}
                                    onChange={(flowId) => handlePropChange('flowId', flowId)}
                                    label="Trigger Flow on Submit"
                                    description="Select a flow to execute when the form is submitted. Form data will be passed to the flow."
                                    showStatus={true}
                                    showPreview={true}
                                    filterEnabled={true}
                                />
                                {localProps.flowId && (
                                    <FlowPayloadConfig
                                        value={localProps.flowPayloadConfig}
                                        onChange={(config) => handlePropChange('flowPayloadConfig', config)}
                                        collectionName={localProps.collectionName}
                                        formFields={selectedCollection?.fields.map(f => ({
                                            name: f.name,
                                            label: f.label || f.name,
                                            type: f.type,
                                        })) || []}
                                    />
                                )}
                            </div>
                        </div>
                    )}
                    
                    {/* Table Block - Column Selection */}
                    {block.type === 'TableBlock' && localProps.collectionName && selectedCollection && (
                        <div className="mt-4 pt-4 border-t">
                            <TableColumnSelector
                                collection={selectedCollection}
                                selectedColumns={localProps.selectedColumns || []}
                                onColumnsChange={(columnNames) => {
                                    // Get current column order or use selected columns
                                    const currentOrder = localProps.columnOrder || localProps.selectedColumns || []
                                    // Maintain order for existing columns, add new ones at end
                                    const newOrder = [
                                        ...currentOrder.filter((f: string) => columnNames.includes(f)),
                                        ...columnNames.filter((f: string) => !currentOrder.includes(f))
                                    ]
                                    // Update both selectedColumns and columnOrder in a single call
                                    const newProps = {
                                        ...localProps,
                                        selectedColumns: columnNames,
                                        columnOrder: newOrder,
                                    }
                                    setLocalProps(newProps)
                                    onUpdate({
                                        schema: {
                                            ...block.schema,
                                            'x-component-props': newProps,
                                        },
                                    })
                                }}
                            />
                            
                            {/* Table Options */}
                            <div className="mt-4 space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold">Table Options</Label>
                                    
                                    <div className="space-y-2">
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="enable-search"
                                                checked={localProps.enableSearch !== false}
                                                onCheckedChange={(checked) => {
                                                    handlePropChange('enableSearch', checked)
                                                }}
                                            />
                                            <label htmlFor="enable-search" className="text-sm cursor-pointer">
                                                Enable Search
                                            </label>
                                        </div>
                                        
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="enable-edit"
                                                checked={localProps.enableEdit !== false}
                                                onCheckedChange={(checked) => {
                                                    handlePropChange('enableEdit', checked)
                                                }}
                                            />
                                            <label htmlFor="enable-edit" className="text-sm cursor-pointer">
                                                Enable Edit
                                            </label>
                                        </div>
                                        
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="enable-delete"
                                                checked={localProps.enableDelete !== false}
                                                onCheckedChange={(checked) => {
                                                    handlePropChange('enableDelete', checked)
                                                }}
                                            />
                                            <label htmlFor="enable-delete" className="text-sm cursor-pointer">
                                                Enable Delete
                                            </label>
                                        </div>
                                    </div>
                                </div>
                                
                                {/* Details Page Link */}
                                <div className="space-y-2">
                                    <Label htmlFor="details-page" className="text-xs font-semibold">
                                        Link to Details Page (Optional)
                                    </Label>
                                    {detailsPages.length > 0 ? (
                                        <Select
                                            value={localProps.detailsPageId || '__none__'}
                                            onValueChange={(value) => {
                                                // Handle clearing selection
                                                if (value === '__none__') {
                                                    handlePropChange('detailsPageId', '')
                                                } else {
                                                    handlePropChange('detailsPageId', value)
                                                }
                                            }}
                                        >
                                            <SelectTrigger id="details-page">
                                                <SelectValue placeholder="Select a details page" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="__none__">None (no link)</SelectItem>
                                                {detailsPages.map((page) => (
                                                    <SelectItem key={page.id} value={page.id}>
                                                        {page.title || `Page ${page.id}`}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    ) : (
                                        <div className="space-y-2">
                                            <Input
                                                id="details-page"
                                                value={localProps.detailsPageId || ''}
                                                onChange={(e) => handlePropChange('detailsPageId', e.target.value)}
                                                placeholder="Page ID (e.g., from /pages/{id}/edit)"
                                            />
                                            <p className="text-xs text-muted-foreground">
                                                No pages with Details Block found. Enter a page ID manually.
                                            </p>
                                        </div>
                                    )}
                                    {localProps.detailsPageId && (
                                        <div className="space-y-2 mt-2">
                                            <Label htmlFor="open-mode" className="text-xs font-semibold">
                                                Open Mode
                                            </Label>
                                            <Select
                                                value={localProps.openMode || 'page'}
                                                onValueChange={(value) => handlePropChange('openMode', value)}
                                            >
                                                <SelectTrigger id="open-mode">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="page">Open in New Page</SelectItem>
                                                    <SelectItem value="modal">Open in Modal</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <p className="text-xs text-muted-foreground">
                                                Choose whether the details page opens in a modal dialog or navigates to a new page.
                                            </p>
                                        </div>
                                    )}
                                    <p className="text-xs text-muted-foreground">
                                        Select a page that contains a Details Block. When users click a table row, they'll {localProps.openMode === 'modal' ? 'open it in a modal' : 'navigate to that page'} with the record ID. The details page should use the same collection as this table.
                                    </p>
                                    {detailsPages.length === 0 && (
                                        <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
                                            <strong>Tip:</strong> Create a page with a Details Block first, then it will appear in this dropdown.
                                        </div>
                                    )}
                                    
                                    {/* Details Page Preview */}
                                    {localProps.detailsPageId && (
                                        <div className="mt-4 pt-4 border-t">
                                            <DetailsPagePreview 
                                                pageId={localProps.detailsPageId}
                                                sampleRecordId="preview-record-1"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {block.type === 'CardBlock' && (
                        <>
                            <div className="space-y-2">
                                <Label htmlFor="card-title">Card Title</Label>
                                <Input
                                    id="card-title"
                                    value={localProps.title || ''}
                                    onChange={(e) => handlePropChange('title', e.target.value)}
                                    placeholder="Card title"
                                />
                            </div>
                            
                            <div className="space-y-2">
                                <Label htmlFor="card-description">Card Description</Label>
                                <Textarea
                                    id="card-description"
                                    value={localProps.description || ''}
                                    onChange={(e) => handlePropChange('description', e.target.value)}
                                    placeholder="Card description"
                                    rows={3}
                                />
                            </div>
                        </>
                    )}
                    
                    {block.type === 'MarkdownBlock' && (
                        <div className="space-y-2">
                            <Label htmlFor="markdown-content">Markdown Content</Label>
                            <Textarea
                                id="markdown-content"
                                value={localProps.content || ''}
                                onChange={(e) => handlePropChange('content', e.target.value)}
                                placeholder="Enter markdown content"
                                rows={10}
                            />
                        </div>
                    )}
                    
                    {/* List Block - Field Selection */}
                    {block.type === 'ListBlock' && localProps.collectionName && selectedCollection && (
                        <div className="mt-4 pt-4 border-t space-y-4">
                            <TableColumnSelector
                                collection={selectedCollection}
                                selectedColumns={localProps.selectedFields || []}
                                onColumnsChange={(fieldNames) => {
                                    // Get current field order or use selected fields
                                    const currentOrder = localProps.fieldOrder || localProps.selectedFields || []
                                    // Maintain order for existing fields, add new ones at end
                                    const newOrder = [
                                        ...currentOrder.filter((f: string) => fieldNames.includes(f)),
                                        ...fieldNames.filter((f: string) => !currentOrder.includes(f))
                                    ]
                                    // Update both selectedFields and fieldOrder in a single call
                                    const newProps = {
                                        ...localProps,
                                        selectedFields: fieldNames,
                                        fieldOrder: newOrder,
                                    }
                                    setLocalProps(newProps)
                                    onUpdate({
                                        schema: {
                                            ...block.schema,
                                            'x-component-props': newProps,
                                        },
                                    })
                                }}
                            />
                            
                            {/* Display Options */}
                            <div className="space-y-4 pt-4 border-t">
                                <Label className="text-xs font-semibold">Display Options</Label>
                                
                                {/* Image Field */}
                                <div className="space-y-2">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="list-show-image"
                                            checked={localProps.showImage !== false}
                                            onCheckedChange={(checked) => {
                                                handlePropChange('showImage', checked)
                                            }}
                                        />
                                        <label htmlFor="list-show-image" className="text-sm cursor-pointer">
                                            Show Image
                                        </label>
                                    </div>
                                    {localProps.showImage !== false && (
                                        <Select
                                            value={localProps.imageField || '__none__'}
                                            onValueChange={(value) => handlePropChange('imageField', value === '__none__' ? '' : value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select image field" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="__none__">None</SelectItem>
                                                {selectedCollection.fields
                                                    .filter(f => f.type === 'string' || f.type === 'text')
                                                    .map((field) => (
                                                        <SelectItem key={field.name} value={field.name}>
                                                            {field.label || field.name}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                </div>
                                
                                {/* URL Field */}
                                <div className="space-y-2">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="list-show-url"
                                            checked={localProps.showUrl !== false}
                                            onCheckedChange={(checked) => {
                                                handlePropChange('showUrl', checked)
                                            }}
                                        />
                                        <label htmlFor="list-show-url" className="text-sm cursor-pointer">
                                            Show URL Link
                                        </label>
                                    </div>
                                    {localProps.showUrl !== false && (
                                        <Select
                                            value={localProps.urlField || '__none__'}
                                            onValueChange={(value) => handlePropChange('urlField', value === '__none__' ? '' : value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select URL field" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="__none__">None</SelectItem>
                                                {selectedCollection.fields
                                                    .filter(f => f.type === 'string' || f.type === 'text')
                                                    .map((field) => (
                                                        <SelectItem key={field.name} value={field.name}>
                                                            {field.label || field.name}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {/* Grid Card Block - Configuration */}
                    {block.type === 'GridCardBlock' && localProps.collectionName && selectedCollection && (
                        <div className="mt-4 pt-4 border-t space-y-4">
                            {/* Card Title Field */}
                            <div className="space-y-2">
                                <Label htmlFor="card-title-field">Card Title Field</Label>
                                <Select
                                    value={localProps.cardTitleField || ''}
                                    onValueChange={(value) => handlePropChange('cardTitleField', value)}
                                >
                                    <SelectTrigger id="card-title-field">
                                        <SelectValue placeholder="Select title field" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {selectedCollection.fields
                                            .filter(f => f.name !== 'id' && f.name !== 'created' && f.name !== 'updated')
                                            .map((field) => (
                                                <SelectItem key={field.name} value={field.name}>
                                                    {field.label || field.name}
                                                </SelectItem>
                                            ))}
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-muted-foreground">
                                    Field to display as the card title
                                </p>
                            </div>
                            
                            {/* Card Description Field */}
                            <div className="space-y-2">
                                <Label htmlFor="card-description-field">Card Description Field</Label>
                                <Select
                                    value={localProps.cardDescriptionField || '__none__'}
                                    onValueChange={(value) => handlePropChange('cardDescriptionField', value === '__none__' ? '' : value)}
                                >
                                    <SelectTrigger id="card-description-field">
                                        <SelectValue placeholder="Select description field (optional)" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__none__">None</SelectItem>
                                        {selectedCollection.fields
                                            .filter(f => f.name !== 'id' && f.name !== 'created' && f.name !== 'updated')
                                            .map((field) => (
                                                <SelectItem key={field.name} value={field.name}>
                                                    {field.label || field.name}
                                                </SelectItem>
                                            ))}
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-muted-foreground">
                                    Field to display as the card description
                                </p>
                            </div>
                            
                            {/* Grid Columns */}
                            <div className="space-y-2">
                                <Label htmlFor="grid-columns">Columns</Label>
                                <Select
                                    value={String(localProps.columns || 3)}
                                    onValueChange={(value) => handlePropChange('columns', parseInt(value))}
                                >
                                    <SelectTrigger id="grid-columns">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="1">1 Column</SelectItem>
                                        <SelectItem value="2">2 Columns</SelectItem>
                                        <SelectItem value="3">3 Columns</SelectItem>
                                        <SelectItem value="4">4 Columns</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            
                            {/* Display Options */}
                            <div className="space-y-4 pt-4 border-t">
                                <Label className="text-xs font-semibold">Display Options</Label>
                                
                                {/* Image Field */}
                                <div className="space-y-2">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="grid-show-image"
                                            checked={localProps.showImage !== false}
                                            onCheckedChange={(checked) => {
                                                handlePropChange('showImage', checked)
                                            }}
                                        />
                                        <label htmlFor="grid-show-image" className="text-sm cursor-pointer">
                                            Show Image
                                        </label>
                                    </div>
                                    {localProps.showImage !== false && (
                                        <Select
                                            value={localProps.imageField || '__none__'}
                                            onValueChange={(value) => handlePropChange('imageField', value === '__none__' ? '' : value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select image field" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="__none__">None</SelectItem>
                                                {selectedCollection.fields
                                                    .filter(f => f.type === 'string' || f.type === 'text')
                                                    .map((field) => (
                                                        <SelectItem key={field.name} value={field.name}>
                                                            {field.label || field.name}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                </div>
                                
                                {/* URL Field */}
                                <div className="space-y-2">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="grid-show-url"
                                            checked={localProps.showUrl !== false}
                                            onCheckedChange={(checked) => {
                                                handlePropChange('showUrl', checked)
                                            }}
                                        />
                                        <label htmlFor="grid-show-url" className="text-sm cursor-pointer">
                                            Show URL Link
                                        </label>
                                    </div>
                                    {localProps.showUrl !== false && (
                                        <Select
                                            value={localProps.urlField || '__none__'}
                                            onValueChange={(value) => handlePropChange('urlField', value === '__none__' ? '' : value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select URL field" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="__none__">None</SelectItem>
                                                {selectedCollection.fields
                                                    .filter(f => f.type === 'string' || f.type === 'text')
                                                    .map((field) => (
                                                        <SelectItem key={field.name} value={field.name}>
                                                            {field.label || field.name}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {/* Text Block Settings */}
                    {(block.type === 'TextBlock' || block.type === 'HeadingBlock') && (
                        <>
                            <div className="space-y-2">
                                <Label htmlFor="text-content">Content</Label>
                                <Textarea
                                    id="text-content"
                                    value={localProps.content || ''}
                                    onChange={(e) => handlePropChange('content', e.target.value)}
                                    placeholder="Enter text content"
                                    rows={4}
                                />
                            </div>
                            {block.type === 'HeadingBlock' && (
                                <div className="space-y-2">
                                    <Label htmlFor="heading-tag">Heading Level</Label>
                                    <Select
                                        value={localProps.tag || 'h1'}
                                        onValueChange={(value) => handlePropChange('tag', value)}
                                    >
                                        <SelectTrigger id="heading-tag">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="h1">H1</SelectItem>
                                            <SelectItem value="h2">H2</SelectItem>
                                            <SelectItem value="h3">H3</SelectItem>
                                            <SelectItem value="h4">H4</SelectItem>
                                            <SelectItem value="h5">H5</SelectItem>
                                            <SelectItem value="h6">H6</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </>
                    )}
                    
                    {/* Image Block Settings */}
                    {block.type === 'ImageBlock' && (
                        <ImageSelector
                            value={localProps.src || ''}
                            onChange={(url) => handlePropChange('src', url)}
                            alt={localProps.alt || ''}
                            onAltChange={(alt) => handlePropChange('alt', alt)}
                        />
                    )}
                    
                    {/* Button Block Settings */}
                    {block.type === 'ButtonBlock' && (
                        <>
                            <div className="space-y-2">
                                <Label htmlFor="button-text">Button Text</Label>
                                <Input
                                    id="button-text"
                                    value={localProps.text || 'Button'}
                                    onChange={(e) => handlePropChange('text', e.target.value)}
                                    placeholder="Button"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="button-link">Link URL</Label>
                                <Input
                                    id="button-link"
                                    value={localProps.href || '#'}
                                    onChange={(e) => handlePropChange('href', e.target.value)}
                                    placeholder="https://example.com"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="button-target">Open In</Label>
                                <Select
                                    value={localProps.target || '_self'}
                                    onValueChange={(value) => handlePropChange('target', value)}
                                >
                                    <SelectTrigger id="button-target">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="_self">Same Window</SelectItem>
                                        <SelectItem value="_blank">New Window</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="mt-4 pt-4 border-t space-y-4">
                                <FlowSelector
                                    value={localProps.flowId}
                                    onChange={(flowId) => handlePropChange('flowId', flowId)}
                                    label="Trigger Flow"
                                    description="Select a flow to execute when this button is clicked"
                                    showStatus={true}
                                    showPreview={true}
                                    filterEnabled={true}
                                />
                                {localProps.flowId && (
                                    <FlowPayloadConfig
                                        value={localProps.flowPayloadConfig}
                                        onChange={(config) => handlePropChange('flowPayloadConfig', config)}
                                    />
                                )}
                            </div>
                        </>
                    )}
                </div>
                
                {/* Layout Block - Column Configuration */}
                {block.type === 'LayoutBlock' && (
                    <div className="mt-4 pt-4 border-t space-y-4">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <Label htmlFor="layout-columns">Number of Columns</Label>
                                <div className="flex gap-1.5 flex-shrink-0">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            const currentColumns = block.schema?.['x-decorator-props']?.columns || 2
                                            const newColumns = Math.min(currentColumns + 1, 6) // Max 6 columns
                                            
                                            const newSchema = {
                                                ...block.schema,
                                                'x-decorator-props': {
                                                    ...block.schema['x-decorator-props'],
                                                    columns: newColumns,
                                                },
                                            }
                                            onUpdate({
                                                schema: newSchema,
                                            })
                                        }}
                                        className="h-8 px-2 text-xs"
                                        disabled={(block.schema?.['x-decorator-props']?.columns || 2) >= 6}
                                    >
                                        <Plus className="w-3.5 h-3.5 mr-1" />
                                        Add
                                    </Button>
                                    {(block.schema?.['x-decorator-props']?.columns || 2) > 1 && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                const currentColumns = block.schema?.['x-decorator-props']?.columns || 2
                                                const newColumns = Math.max(currentColumns - 1, 1) // Min 1 column
                                                
                                                const newSchema = {
                                                    ...block.schema,
                                                    'x-decorator-props': {
                                                        ...block.schema['x-decorator-props'],
                                                        columns: newColumns,
                                                    },
                                                }
                                                
                                                onUpdate({
                                                    schema: newSchema,
                                                })
                                            }}
                                            className="h-8 px-2"
                                            title="Remove Column"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Select
                                    value={String(block.schema?.['x-decorator-props']?.columns || 2)}
                                    onValueChange={(value) => {
                                        const columns = parseInt(value)
                                        const newSchema = {
                                            ...block.schema,
                                            'x-decorator-props': {
                                                ...block.schema['x-decorator-props'],
                                                columns,
                                            },
                                        }
                                        onUpdate({
                                            schema: newSchema,
                                        })
                                    }}
                                >
                                    <SelectTrigger id="layout-columns" className="flex-1">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="1">1 Column</SelectItem>
                                        <SelectItem value="2">2 Columns</SelectItem>
                                        <SelectItem value="3">3 Columns</SelectItem>
                                        <SelectItem value="4">4 Columns</SelectItem>
                                        <SelectItem value="5">5 Columns</SelectItem>
                                        <SelectItem value="6">6 Columns</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Configure how many columns this layout should have. Use Add/Remove buttons or select from dropdown.
                            </p>
                        </div>
                        
                        <div className="space-y-2">
                            <Label htmlFor="layout-gap">Gap Between Columns</Label>
                            <Select
                                value={String(localProps.gap || block.schema?.['x-decorator-props']?.gap || 4)}
                                onValueChange={(value) => {
                                    const gap = parseInt(value)
                                    const newSchema = {
                                        ...block.schema,
                                        'x-decorator-props': {
                                            ...block.schema['x-decorator-props'],
                                            gap,
                                        },
                                    }
                                    onUpdate({
                                        schema: newSchema,
                                    })
                                }}
                            >
                                <SelectTrigger id="layout-gap">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="2">Small (2)</SelectItem>
                                    <SelectItem value="4">Medium (4)</SelectItem>
                                    <SelectItem value="6">Large (6)</SelectItem>
                                    <SelectItem value="8">Extra Large (8)</SelectItem>
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Set the spacing between columns
                            </p>
                        </div>
                    </div>
                )}
                
                {/* Navigation Block Configuration */}
                {block.type === 'NavigationBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="master-page">Master Page</Label>
                            {pages.filter(p => p.isMaster).length > 0 ? (
                                <Select
                                    value={localProps.masterPageId || ''}
                                    onValueChange={(value) => handlePropChange('masterPageId', value)}
                                >
                                    <SelectTrigger id="master-page">
                                        <SelectValue placeholder="Select master page" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {pages
                                            .filter(p => p.isMaster)
                                            .map(page => (
                                                <SelectItem key={page.id} value={page.id}>
                                                    {page.title}
                                                </SelectItem>
                                            ))}
                                    </SelectContent>
                                </Select>
                            ) : (
                                <div className="text-xs text-muted-foreground p-2 border rounded bg-muted/50">
                                    No master page found. Set a page as master in the pages list.
                                </div>
                            )}
                            <p className="text-xs text-muted-foreground">
                                Select the master page to use its navigation menu
                            </p>
                        </div>
                        
                        <div className="space-y-2">
                            <Label htmlFor="orientation">Orientation</Label>
                            <Select
                                value={localProps.orientation || 'horizontal'}
                                onValueChange={(value) => handlePropChange('orientation', value)}
                            >
                                <SelectTrigger id="orientation">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="horizontal">Horizontal</SelectItem>
                                    <SelectItem value="vertical">Vertical</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                )}
                
                {/* Iframe Block Configuration */}
                {block.type === 'IframeBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="iframe-src">Source URL</Label>
                            <Input
                                id="iframe-src"
                                value={localProps.src || ''}
                                onChange={(e) => handlePropChange('src', e.target.value)}
                                placeholder="https://example.com"
                            />
                            <p className="text-xs text-muted-foreground">
                                Enter the URL to embed in the iframe
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="iframe-width">Width</Label>
                                <Input
                                    id="iframe-width"
                                    value={localProps.width || '100%'}
                                    onChange={(e) => handlePropChange('width', e.target.value)}
                                    placeholder="100%"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="iframe-height">Height</Label>
                                <Input
                                    id="iframe-height"
                                    value={localProps.height || '600px'}
                                    onChange={(e) => handlePropChange('height', e.target.value)}
                                    placeholder="600px"
                                />
                            </div>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="iframe-fullscreen"
                                checked={localProps.allowFullScreen !== false}
                                onCheckedChange={(checked) => handlePropChange('allowFullScreen', checked)}
                            />
                            <Label htmlFor="iframe-fullscreen" className="cursor-pointer">
                                Allow fullscreen
                            </Label>
                        </div>
                    </div>
                )}
                
                {/* Kanban Block Configuration */}
                {block.type === 'KanbanBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="kanban-collection">Collection</Label>
                            <Select
                                value={localProps.collectionName || ''}
                                onValueChange={(value) => handlePropChange('collectionName', value)}
                            >
                                <SelectTrigger id="kanban-collection">
                                    <SelectValue placeholder="Select collection" />
                                </SelectTrigger>
                                <SelectContent>
                                    {collections.map((collection) => (
                                        <SelectItem key={collection.name} value={collection.name}>
                                            {collection.label || collection.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        {localProps.collectionName && selectedCollection && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="kanban-status-field">Status Field</Label>
                                    <Select
                                        value={localProps.statusField || 'status'}
                                        onValueChange={(value) => handlePropChange('statusField', value)}
                                    >
                                        <SelectTrigger id="kanban-status-field">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {selectedCollection.fields
                                                .filter(f => f.type === 'string')
                                                .map((field) => (
                                                    <SelectItem key={field.name} value={field.name}>
                                                        {field.label || field.name}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="kanban-title-field">Title Field</Label>
                                    <Select
                                        value={localProps.titleField || 'title'}
                                        onValueChange={(value) => handlePropChange('titleField', value)}
                                    >
                                        <SelectTrigger id="kanban-title-field">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {selectedCollection.fields
                                                .filter(f => f.type === 'string')
                                                .map((field) => (
                                                    <SelectItem key={field.name} value={field.name}>
                                                        {field.label || field.name}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Columns</Label>
                                    <div className="space-y-2">
                                        {(localProps.columns || ['To Do', 'In Progress', 'Done']).map((col: string, index: number) => (
                                            <div key={index} className="flex items-center gap-2">
                                                <Input
                                                    value={col}
                                                    onChange={(e) => {
                                                        const newColumns = [...(localProps.columns || ['To Do', 'In Progress', 'Done'])]
                                                        newColumns[index] = e.target.value
                                                        handlePropChange('columns', newColumns)
                                                    }}
                                                />
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => {
                                                        const newColumns = [...(localProps.columns || ['To Do', 'In Progress', 'Done'])]
                                                        newColumns.splice(index, 1)
                                                        handlePropChange('columns', newColumns)
                                                    }}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        ))}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                const newColumns = [...(localProps.columns || ['To Do', 'In Progress', 'Done']), 'New Column']
                                                handlePropChange('columns', newColumns)
                                            }}
                                        >
                                            <Plus className="w-4 h-4 mr-2" />
                                            Add Column
                                        </Button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}
                
                {/* Calendar Block Configuration */}
                {block.type === 'CalendarBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="calendar-collection">Collection</Label>
                            <Select
                                value={localProps.collectionName || ''}
                                onValueChange={(value) => handlePropChange('collectionName', value)}
                            >
                                <SelectTrigger id="calendar-collection">
                                    <SelectValue placeholder="Select collection" />
                                </SelectTrigger>
                                <SelectContent>
                                    {collections.map((collection) => (
                                        <SelectItem key={collection.name} value={collection.name}>
                                            {collection.label || collection.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        {localProps.collectionName && selectedCollection && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="calendar-date-field">Date Field</Label>
                                    <Select
                                        value={localProps.dateField || 'date'}
                                        onValueChange={(value) => handlePropChange('dateField', value)}
                                    >
                                        <SelectTrigger id="calendar-date-field">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {selectedCollection.fields
                                                .filter(f => f.type === 'date' || f.type === 'datetime')
                                                .map((field) => (
                                                    <SelectItem key={field.name} value={field.name}>
                                                        {field.label || field.name}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="calendar-title-field">Title Field</Label>
                                    <Select
                                        value={localProps.titleField || 'title'}
                                        onValueChange={(value) => handlePropChange('titleField', value)}
                                    >
                                        <SelectTrigger id="calendar-title-field">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {selectedCollection.fields
                                                .filter(f => f.type === 'string')
                                                .map((field) => (
                                                    <SelectItem key={field.name} value={field.name}>
                                                        {field.label || field.name}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </>
                        )}
                    </div>
                )}
                
                {/* Charts Block Configuration */}
                {block.type === 'ChartsBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="charts-collection">Collection</Label>
                            <Select
                                value={localProps.collectionName || ''}
                                onValueChange={(value) => handlePropChange('collectionName', value)}
                            >
                                <SelectTrigger id="charts-collection">
                                    <SelectValue placeholder="Select collection" />
                                </SelectTrigger>
                                <SelectContent>
                                    {collections.map((collection) => (
                                        <SelectItem key={collection.name} value={collection.name}>
                                            {collection.label || collection.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        {localProps.collectionName && selectedCollection && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="chart-type">Chart Type</Label>
                                    <Select
                                        value={localProps.chartType || 'bar'}
                                        onValueChange={(value) => handlePropChange('chartType', value)}
                                    >
                                        <SelectTrigger id="chart-type">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="bar">Bar Chart</SelectItem>
                                            <SelectItem value="line">Line Chart</SelectItem>
                                            <SelectItem value="pie">Pie Chart</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="chart-x-field">X-Axis Field</Label>
                                    <Select
                                        value={localProps.xField || ''}
                                        onValueChange={(value) => handlePropChange('xField', value)}
                                    >
                                        <SelectTrigger id="chart-x-field">
                                            <SelectValue placeholder="Select field" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {selectedCollection.fields
                                                .filter(f => f.type === 'string')
                                                .map((field) => (
                                                    <SelectItem key={field.name} value={field.name}>
                                                        {field.label || field.name}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="chart-y-field">Y-Axis Field</Label>
                                    <Select
                                        value={localProps.yField || ''}
                                        onValueChange={(value) => handlePropChange('yField', value)}
                                    >
                                        <SelectTrigger id="chart-y-field">
                                            <SelectValue placeholder="Select field" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {selectedCollection.fields
                                                .filter(f => f.type === 'number' || f.type === 'integer')
                                                .map((field) => (
                                                    <SelectItem key={field.name} value={field.name}>
                                                        {field.label || field.name}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </>
                        )}
                    </div>
                )}
                
                {/* Action Panel Block Configuration */}
                {block.type === 'ActionPanelBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label>Actions</Label>
                            <div className="space-y-2">
                                {(localProps.actions || []).map((action: any, index: number) => (
                                    <div key={index} className="border rounded-lg p-3 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium">Action {index + 1}</span>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                    const newActions = [...(localProps.actions || [])]
                                                    newActions.splice(index, 1)
                                                    handlePropChange('actions', newActions)
                                                }}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                        <Input
                                            placeholder="Label"
                                            value={action.label || ''}
                                            onChange={(e) => {
                                                const newActions = [...(localProps.actions || [])]
                                                newActions[index] = { ...action, label: e.target.value }
                                                handlePropChange('actions', newActions)
                                            }}
                                        />
                                        <Select
                                            value={action.variant || 'default'}
                                            onValueChange={(value) => {
                                                const newActions = [...(localProps.actions || [])]
                                                newActions[index] = { ...action, variant: value }
                                                handlePropChange('actions', newActions)
                                            }}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="default">Default</SelectItem>
                                                <SelectItem value="destructive">Destructive</SelectItem>
                                                <SelectItem value="outline">Outline</SelectItem>
                                                <SelectItem value="secondary">Secondary</SelectItem>
                                                <SelectItem value="ghost">Ghost</SelectItem>
                                                <SelectItem value="link">Link</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <Input
                                            placeholder="URL or action identifier"
                                            value={action.onClick || ''}
                                            onChange={(e) => {
                                                const newActions = [...(localProps.actions || [])]
                                                newActions[index] = { ...action, onClick: e.target.value }
                                                handlePropChange('actions', newActions)
                                            }}
                                        />
                                    </div>
                                ))}
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        const newActions = [...(localProps.actions || []), { label: '', variant: 'default', onClick: '' }]
                                        handlePropChange('actions', newActions)
                                    }}
                                >
                                    <Plus className="w-4 h-4 mr-2" />
                                    Add Action
                                </Button>
                            </div>
                        </div>
                        <div className="mt-4 pt-4 border-t space-y-4">
                            <FlowSelector
                                value={localProps.flowId}
                                onChange={(flowId) => handlePropChange('flowId', flowId)}
                                label="Trigger Flow on Action"
                                description="Select a flow to execute when any action button is clicked. Action data will be passed to the flow."
                                showStatus={true}
                                showPreview={true}
                                filterEnabled={true}
                            />
                            {localProps.flowId && (
                                <FlowPayloadConfig
                                    value={localProps.flowPayloadConfig}
                                    onChange={(config) => handlePropChange('flowPayloadConfig', config)}
                                />
                            )}
                        </div>
                    </div>
                )}
                
                {/* Collapse Block Configuration */}
                {block.type === 'CollapseBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="collapse-title">Title</Label>
                            <Input
                                id="collapse-title"
                                value={localProps.title || 'Collapse Title'}
                                onChange={(e) => handlePropChange('title', e.target.value)}
                                placeholder="Collapse Title"
                            />
                        </div>
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="collapse-default-open"
                                checked={localProps.defaultOpen === true}
                                onCheckedChange={(checked) => handlePropChange('defaultOpen', checked)}
                            />
                            <Label htmlFor="collapse-default-open" className="cursor-pointer">
                                Open by default
                            </Label>
                        </div>
                    </div>
                )}
                
                {/* Gantt Block Configuration */}
                {block.type === 'GanttBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="gantt-collection">Collection</Label>
                            <Select
                                value={localProps.collectionName || ''}
                                onValueChange={(value) => handlePropChange('collectionName', value)}
                            >
                                <SelectTrigger id="gantt-collection">
                                    <SelectValue placeholder="Select collection" />
                                </SelectTrigger>
                                <SelectContent>
                                    {collections.map((collection) => (
                                        <SelectItem key={collection.name} value={collection.name}>
                                            {collection.label || collection.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        {localProps.collectionName && selectedCollection && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="gantt-start-date">Start Date Field</Label>
                                    <Select
                                        value={localProps.startDateField || 'startDate'}
                                        onValueChange={(value) => handlePropChange('startDateField', value)}
                                    >
                                        <SelectTrigger id="gantt-start-date">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {selectedCollection.fields
                                                .filter(f => f.type === 'date' || f.type === 'datetime')
                                                .map((field) => (
                                                    <SelectItem key={field.name} value={field.name}>
                                                        {field.label || field.name}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="gantt-end-date">End Date Field</Label>
                                    <Select
                                        value={localProps.endDateField || 'endDate'}
                                        onValueChange={(value) => handlePropChange('endDateField', value)}
                                    >
                                        <SelectTrigger id="gantt-end-date">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {selectedCollection.fields
                                                .filter(f => f.type === 'date' || f.type === 'datetime')
                                                .map((field) => (
                                                    <SelectItem key={field.name} value={field.name}>
                                                        {field.label || field.name}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="gantt-title-field">Title Field</Label>
                                    <Select
                                        value={localProps.titleField || 'title'}
                                        onValueChange={(value) => handlePropChange('titleField', value)}
                                    >
                                        <SelectTrigger id="gantt-title-field">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {selectedCollection.fields
                                                .filter(f => f.type === 'string')
                                                .map((field) => (
                                                    <SelectItem key={field.name} value={field.name}>
                                                        {field.label || field.name}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </>
                        )}
                    </div>
                )}
                
                {/* Markdown Block Configuration */}
                {block.type === 'MarkdownBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="markdown-mode">Mode</Label>
                            <Select
                                value={localProps.mode || 'markdown'}
                                onValueChange={(value) => handlePropChange('mode', value)}
                            >
                                <SelectTrigger id="markdown-mode">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="markdown">Markdown</SelectItem>
                                    <SelectItem value="code">Custom HTML/JavaScript</SelectItem>
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Choose between markdown content or custom HTML/JavaScript code
                            </p>
                        </div>

                        {localProps.mode === 'code' ? (
                            <>
                                <CodeEditorField
                                    id="html-content"
                                    label="HTML Content"
                                    value={localProps.html || ''}
                                    onChange={(value) => handlePropChange('html', value)}
                                    language="html"
                                    placeholder="<div>Your HTML content here...</div>"
                                    description="Enter HTML content. Script tags and dangerous patterns are automatically filtered."
                                    minHeight="500px"
                                />

                                <CodeEditorField
                                    id="javascript-content"
                                    label="JavaScript Code"
                                    value={localProps.javascript || ''}
                                    onChange={(value) => handlePropChange('javascript', value)}
                                    language="javascript"
                                    placeholder="// Your JavaScript code here...\nconsole.log('Hello World');"
                                    description="Enter JavaScript code. Code is executed in a sandboxed environment with platform isolation. Dangerous patterns (eval, window.parent, etc.) are blocked."
                                    minHeight="500px"
                                />

                                <div className="p-3 border border-amber-500/50 rounded-lg bg-amber-500/10">
                                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">
                                        Security Notice
                                    </p>
                                    <p className="text-xs text-amber-600 dark:text-amber-500">
                                        Code is executed in a sandboxed iframe with platform isolation. 
                                        Access to parent window, cross-origin requests, and dangerous APIs are blocked.
                                    </p>
                                </div>
                            </>
                        ) : (
                            <div className="space-y-2">
                                <Label htmlFor="markdown-content">Markdown Content</Label>
                                <Textarea
                                    id="markdown-content"
                                    value={localProps.content || ''}
                                    onChange={(e) => handlePropChange('content', e.target.value)}
                                    placeholder="# Heading&#10;&#10;Your markdown content here..."
                                    rows={10}
                                    className="font-mono text-sm"
                                />
                                <p className="text-xs text-muted-foreground">
                                    Enter markdown formatted content. Supports headers, bold, lists, etc.
                                </p>
                            </div>
                        )}
                    </div>
                )}
                
                {/* Protected Block Configuration */}
                {block.type === 'ProtectedBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="p-3 border border-blue-500/50 rounded-lg bg-blue-50/50 dark:bg-blue-950/20">
                            <p className="text-sm font-semibold text-blue-700 dark:text-blue-400 mb-1">
                                Protected Content Block
                            </p>
                            <p className="text-xs text-blue-600 dark:text-blue-500">
                                Blocks placed inside this container will require authentication. 
                                Users will see a login/register form automatically if not authenticated.
                            </p>
                        </div>
                        
                        <div className="space-y-2">
                            <Label htmlFor="protected-mode">Authentication Form Mode</Label>
                            <Select
                                value={localProps.mode || 'both'}
                                onValueChange={(value) => handlePropChange('mode', value)}
                            >
                                <SelectTrigger id="protected-mode">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="login">Login Only</SelectItem>
                                    <SelectItem value="register">Register Only</SelectItem>
                                    <SelectItem value="both">Both (Switchable)</SelectItem>
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Choose which authentication form to show when user is not authenticated
                            </p>
                        </div>
                        
                        {(localProps.mode === 'login' || localProps.mode === 'both') && (
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="protected-show-register-link">Show Register Link</Label>
                                    <p className="text-xs text-muted-foreground">
                                        Show link to switch to registration form
                                    </p>
                                </div>
                                <Switch
                                    id="protected-show-register-link"
                                    checked={localProps.showRegisterLink !== false}
                                    onCheckedChange={(checked) => handlePropChange('showRegisterLink', checked)}
                                />
                            </div>
                        )}
                        
                        {(localProps.mode === 'register' || localProps.mode === 'both') && (
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="protected-show-login-link">Show Login Link</Label>
                                    <p className="text-xs text-muted-foreground">
                                        Show link to switch to login form
                                    </p>
                                </div>
                                <Switch
                                    id="protected-show-login-link"
                                    checked={localProps.showLoginLink !== false}
                                    onCheckedChange={(checked) => handlePropChange('showLoginLink', checked)}
                                />
                            </div>
                        )}
                    </div>
                )}
                
                {/* Page Login Block Configuration */}
                {block.type === 'PageLoginBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="login-mode">Form Mode</Label>
                            <Select
                                value={localProps.mode || 'login'}
                                onValueChange={(value) => handlePropChange('mode', value)}
                            >
                                <SelectTrigger id="login-mode">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="login">Login Only</SelectItem>
                                    <SelectItem value="register">Register Only</SelectItem>
                                    <SelectItem value="both">Both (Switchable)</SelectItem>
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Choose whether to show login, register, or both forms
                            </p>
                        </div>
                        
                        {localProps.mode === 'login' || localProps.mode === 'both' ? (
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="show-register-link">Show Register Link</Label>
                                    <p className="text-xs text-muted-foreground">
                                        Show link to switch to registration form
                                    </p>
                                </div>
                                <Switch
                                    id="show-register-link"
                                    checked={localProps.showRegisterLink !== false}
                                    onCheckedChange={(checked) => handlePropChange('showRegisterLink', checked)}
                                />
                            </div>
                        ) : null}
                        
                        {localProps.mode === 'register' || localProps.mode === 'both' ? (
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="show-login-link">Show Login Link</Label>
                                    <p className="text-xs text-muted-foreground">
                                        Show link to switch to login form
                                    </p>
                                </div>
                                <Switch
                                    id="show-login-link"
                                    checked={localProps.showLoginLink !== false}
                                    onCheckedChange={(checked) => handlePropChange('showLoginLink', checked)}
                                />
                            </div>
                        ) : null}
                    </div>
                )}
                
                {/* Page Register Block Configuration */}
                {block.type === 'PageRegisterBlock' && (
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label htmlFor="show-login-link-register">Show Login Link</Label>
                                <p className="text-xs text-muted-foreground">
                                    Show link to switch to login form
                                </p>
                            </div>
                            <Switch
                                id="show-login-link-register"
                                checked={localProps.showLoginLink !== false}
                                onCheckedChange={(checked) => handlePropChange('showLoginLink', checked)}
                            />
                        </div>
                    </div>
                )}
                
                {/* Styling Panel for visual elements */}
                {(block.type === 'TextBlock' || block.type === 'HeadingBlock' || 
                  block.type === 'ImageBlock' || block.type === 'ButtonBlock' ||
                  block.type === 'CardBlock' || block.type === 'LayoutBlock' ||
                  block.type === 'NavigationBlock' || block.type === 'IframeBlock' ||
                  block.type === 'KanbanBlock' || block.type === 'CalendarBlock' ||
                  block.type === 'ChartsBlock' || block.type === 'ActionPanelBlock' ||
                  block.type === 'CollapseBlock' || block.type === 'GanttBlock' ||
                  block.type === 'MarkdownBlock' || block.type === 'PageLoginBlock' ||
                  block.type === 'PageRegisterBlock' || block.type === 'ProtectedBlock') && (
                    <div className="mt-6 border-t pt-6">
                        <h3 className="text-sm font-semibold mb-4">Styling</h3>
                        <StylingPanel block={block} onUpdate={onUpdate} />
                    </div>
                )}
                
                {/* Collection Info */}
                {localProps.collectionName && (
                    <CollectionInfo collectionName={localProps.collectionName} />
                )}
            </div>
        </div>
    )
}

function CollectionInfo({ collectionName }: { collectionName: string }) {
    const { data: collection, isLoading } = useCollection(collectionName)
    
    if (isLoading) {
        return (
            <div className="space-y-4">
                <h3 className="text-sm font-semibold">Collection Info</h3>
                <div className="text-sm text-muted-foreground">Loading...</div>
            </div>
        )
    }
    
    if (!collection) {
        return null
    }
    
    return (
        <div className="space-y-4">
            <h3 className="text-sm font-semibold">Collection Info</h3>
            <div className="space-y-2 text-sm">
                <div>
                    <span className="font-medium">Name:</span> {collection.name}
                </div>
                {collection.label && (
                    <div>
                        <span className="font-medium">Label:</span> {collection.label}
                    </div>
                )}
                {collection.description && (
                    <div>
                        <span className="font-medium">Description:</span> {collection.description}
                    </div>
                )}
                <div>
                    <span className="font-medium">Fields:</span> {collection.fields?.length || 0}
                </div>
            </div>
            
            {collection.fields && collection.fields.length > 0 && (
                <div className="space-y-2">
                    <Label className="text-xs">Available Fields:</Label>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                        {collection.fields.map((field) => (
                            <div key={field.name} className="text-xs p-2 bg-muted rounded">
                                <div className="font-medium">{field.label || field.name}</div>
                                <div className="text-muted-foreground">
                                    {field.type} {field.required && '(required)'}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}

