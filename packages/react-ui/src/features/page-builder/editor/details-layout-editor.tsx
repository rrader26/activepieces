/**
 * Details Layout Editor Component
 * 
 * Allows arranging fields in a multi-column layout with drag-and-drop.
 * Provides a visual editor for creating custom app-like layouts.
 */

import React, { useState, useEffect, useMemo } from 'react'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Trash2, GripVertical, Columns, Eye } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { CollectionDefinition } from '@/features/collections/lib/collections-api'
import type { FieldDisplayConfig } from './details-field-selector'
import { EnhancedDetailsBlock } from '../blocks/blocks/enhanced-details-block'
import type { BlockInstance } from '../blocks/types'
import {
    DndContext,
    DragEndEvent,
    DragStartEvent,
    DragOverlay,
    closestCenter,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core'
import {
    SortableContext,
    verticalListSortingStrategy,
    useSortable,
    arrayMove,
} from '@dnd-kit/sortable'
import {
    useDroppable,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'

export interface FieldLayoutItem {
    fieldName: string
    columnIndex: number
    order: number
}

export interface DetailsLayoutEditorProps {
    collection: CollectionDefinition | null
    selectedFields: string[]
    fieldConfigs: Record<string, FieldDisplayConfig>
    fieldLayout: FieldLayoutItem[]
    columns: number
    onLayoutChange: (layout: FieldLayoutItem[]) => void
    onColumnsChange: (columns: number) => void
    onFieldsChange: (fieldNames: string[]) => void
    onFieldConfigsChange: (configs: Record<string, FieldDisplayConfig>) => void
}

interface SortableFieldItemProps {
    fieldName: string
    field: any
    config?: FieldDisplayConfig
    isDragging?: boolean
}

function SortableFieldItem({ fieldName, field, config, isDragging }: SortableFieldItemProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging: isSortableDragging,
    } = useSortable({ id: fieldName })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isSortableDragging ? 0.5 : 1,
    }

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`flex items-center gap-2 p-2 rounded border bg-background ${
                isSortableDragging ? 'shadow-lg' : ''
            }`}
        >
            <div
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground"
            >
                <GripVertical className="w-4 h-4" />
            </div>
            <div className="flex-1">
                <div className="text-sm font-medium">
                    {config?.label || field.label || field.name}
                    {config && (
                        <span className="ml-2 text-xs text-muted-foreground">
                            ({config.format || 'default'})
                        </span>
                    )}
                </div>
                <div className="text-xs text-muted-foreground">
                    {field.type} {field.required && '(required)'}
                </div>
            </div>
        </div>
    )
}

interface DroppableColumnProps {
    columnIndex: number
    columnFields: FieldLayoutItem[]
    availableFields: any[]
    fieldConfigs: Record<string, FieldDisplayConfig>
    columns: number
}

function DroppableColumn({
    columnIndex,
    columnFields,
    availableFields,
    fieldConfigs,
    columns,
}: DroppableColumnProps) {
    const { setNodeRef, isOver } = useDroppable({
        id: `column-${columnIndex}`,
        data: { columnIndex },
    })

    const columnFieldNames = columnFields.map(item => item.fieldName)

    return (
        <div
            ref={setNodeRef}
            className={`border-2 border-dashed rounded-lg p-4 min-h-[200px] bg-muted/20 transition-colors ${
                isOver ? 'border-primary bg-primary/5' : 'border-muted'
            }`}
        >
            <div className="flex items-center gap-2 mb-3 pb-2 border-b">
                <Columns className="w-4 h-4 text-muted-foreground" />
                <Label className="text-xs font-semibold">
                    Column {columnIndex + 1}
                </Label>
                <span className="text-xs text-muted-foreground ml-auto">
                    {columnFields.length} field{columnFields.length !== 1 ? 's' : ''}
                </span>
            </div>

            <SortableContext
                items={columnFieldNames}
                strategy={verticalListSortingStrategy}
            >
                <div className="space-y-2">
                    {columnFields.map((item) => {
                        const field = availableFields.find(f => f.name === item.fieldName)
                        if (!field) return null
                        return (
                            <SortableFieldItem
                                key={item.fieldName}
                                fieldName={item.fieldName}
                                field={field}
                                config={fieldConfigs[item.fieldName]}
                                isDragging={false}
                            />
                        )
                    })}
                    {columnFields.length === 0 && (
                        <div className="text-xs text-muted-foreground text-center py-8 border-2 border-dashed rounded">
                            Drop fields here
                        </div>
                    )}
                </div>
            </SortableContext>
        </div>
    )
}

export function DetailsLayoutEditor({
    collection,
    selectedFields,
    fieldConfigs,
    fieldLayout,
    columns,
    onLayoutChange,
    onColumnsChange,
    onFieldsChange,
    onFieldConfigsChange,
}: DetailsLayoutEditorProps): React.ReactElement {
    const [activeField, setActiveField] = useState<string | null>(null)
    const [draggedField, setDraggedField] = useState<string | null>(null)
    
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        })
    )

    // Initialize layout if empty
    useEffect(() => {
        if (fieldLayout.length === 0 && selectedFields.length > 0) {
            const initialLayout: FieldLayoutItem[] = selectedFields.map((fieldName, index) => ({
                fieldName,
                columnIndex: index % columns,
                order: Math.floor(index / columns),
            }))
            onLayoutChange(initialLayout)
        }
    }, [selectedFields, columns, fieldLayout.length, onLayoutChange])

    if (!collection || !collection.fields) {
        return (
            <div className="text-sm text-muted-foreground">
                Select a collection first
            </div>
        )
    }

    const availableFields = collection.fields.filter(
        f => f.name !== 'id' && f.name !== 'created' && f.name !== 'updated'
    )

    // Group fields by column - only show selected fields in the UI
    const fieldsByColumn: Record<number, FieldLayoutItem[]> = {}
    for (let i = 0; i < columns; i++) {
        fieldsByColumn[i] = fieldLayout
            .filter(item => item.columnIndex === i && selectedFields.includes(item.fieldName))
            .sort((a, b) => a.order - b.order)
    }

    const handleDragStart = (event: DragStartEvent) => {
        setActiveField(event.active.id as string)
        setDraggedField(event.active.id as string)
    }

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event
        
        if (!over) {
            setActiveField(null)
            setDraggedField(null)
            return
        }

        const activeId = active.id as string
        const overId = over.id as string

        // Check if dropping on a column
        if (typeof overId === 'string' && overId.startsWith('column-')) {
            const columnIndex = parseInt(overId.replace('column-', ''))
            const currentItem = fieldLayout.find(item => item.fieldName === activeId)
            
            if (currentItem) {
                // Move to new column
                const newLayout = fieldLayout.map(item => {
                    if (item.fieldName === activeId) {
                        return {
                            ...item,
                            columnIndex,
                            order: fieldsByColumn[columnIndex]?.length || 0,
                        }
                    }
                    return item
                })
                onLayoutChange(newLayout)
            } else if (selectedFields.includes(activeId)) {
                // Field is selected but not in layout, add it
                const newLayout = [
                    ...fieldLayout,
                    {
                        fieldName: activeId,
                        columnIndex,
                        order: fieldsByColumn[columnIndex]?.length || 0,
                    },
                ]
                onLayoutChange(newLayout)
            }
        } else {
            // Reordering within same column
            const activeItem = fieldLayout.find(item => item.fieldName === activeId)
            const overItem = fieldLayout.find(item => item.fieldName === overId)
            
            if (activeItem && overItem && activeItem.columnIndex === overItem.columnIndex) {
                const columnFields = fieldsByColumn[activeItem.columnIndex] || []
                const oldIndex = columnFields.findIndex(item => item.fieldName === activeId)
                const newIndex = columnFields.findIndex(item => item.fieldName === overId)
                
                if (oldIndex !== -1 && newIndex !== -1) {
                    const reordered = arrayMove(columnFields, oldIndex, newIndex)
                    const newLayout = fieldLayout.map(item => {
                        if (item.columnIndex === activeItem.columnIndex) {
                            const newItem = reordered.find(r => r.fieldName === item.fieldName)
                            return newItem ? { ...newItem, order: reordered.indexOf(newItem) } : item
                        }
                        return item
                    })
                    onLayoutChange(newLayout)
                }
            }
        }

        setActiveField(null)
        setDraggedField(null)
    }

    const addColumn = () => {
        onColumnsChange(columns + 1)
    }

    const removeColumn = () => {
        if (columns > 1) {
            // Move fields from last column to previous column
            const newLayout = fieldLayout.map(item => {
                if (item.columnIndex === columns - 1) {
                    return {
                        ...item,
                        columnIndex: columns - 2,
                        order: (fieldsByColumn[columns - 2]?.length || 0) + item.order,
                    }
                }
                return item
            })
            onLayoutChange(newLayout)
            onColumnsChange(columns - 1)
        }
    }

    const toggleField = (fieldName: string) => {
        if (selectedFields.includes(fieldName)) {
            // Remove field from selection but keep it in layout (so we can restore position later)
            const newFields = selectedFields.filter(f => f !== fieldName)
            onFieldsChange(newFields)
            // Note: We're NOT removing from fieldLayout here, so position is preserved
        } else {
            // Add field back - check if it exists in layout already
            const newFields = [...selectedFields, fieldName]
            const existingItem = fieldLayout.find(item => item.fieldName === fieldName)
            
            if (existingItem) {
                // Field was in layout before (just deselected), restore it
                // It should already be in the correct column, just need to update selectedFields
                onFieldsChange(newFields)
            } else {
                // New field, add to column with least fields (count all fields in layout, not just selected)
                let targetColumn = 0
                let minFields = fieldLayout.filter(item => item.columnIndex === 0).length
                for (let i = 1; i < columns; i++) {
                    const fieldCount = fieldLayout.filter(item => item.columnIndex === i).length
                    if (fieldCount < minFields) {
                        minFields = fieldCount
                        targetColumn = i
                    }
                }
                
                const newLayout = [
                    ...fieldLayout,
                    {
                        fieldName,
                        columnIndex: targetColumn,
                        order: minFields, // Use the count as the order
                    },
                ]
                onFieldsChange(newFields)
                onLayoutChange(newLayout)
            }
        }
    }

    // Generate sample record for preview
    const sampleRecord = useMemo(() => {
        const record: any = { id: 'preview-1' }
        if (collection?.fields) {
            collection.fields.forEach(field => {
                if (field.name === 'id') return
                switch (field.type) {
                    case 'string':
                    case 'text':
                        record[field.name] = `Sample ${field.label || field.name}`
                        break
                    case 'number':
                    case 'integer':
                        record[field.name] = 123
                        break
                    case 'boolean':
                        record[field.name] = true
                        break
                    case 'date':
                    case 'datetime':
                        record[field.name] = new Date().toISOString()
                        break
                    default:
                        record[field.name] = `Sample ${field.name}`
                }
            })
        }
        return record
    }, [collection])

    // Format value for preview (simplified version of the formatValue function)
    const formatPreviewValue = (value: any, fieldType: string, config?: FieldDisplayConfig): React.ReactNode => {
        if (value === null || value === undefined) return '-'
        const format = config?.format || fieldType
        const showAs = config?.showAs || 'text'
        
        let displayValue: React.ReactNode = String(value)
        
        switch (format) {
            case 'phone':
                displayValue = <a href={`tel:${value}`} className="underline">{value}</a>
                break
            case 'email':
                displayValue = <a href={`mailto:${value}`} className="underline">{value}</a>
                break
            case 'currency':
                displayValue = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
                break
            case 'date':
                displayValue = new Date(value).toLocaleDateString()
                break
            case 'datetime':
                displayValue = new Date(value).toLocaleString()
                break
            case 'time':
                displayValue = new Date(value).toLocaleTimeString()
                break
            case 'link':
                displayValue = <a href={String(value)} target="_blank" rel="noopener noreferrer" className="underline">{value}</a>
                break
            case 'boolean':
                return (
                    <Badge variant={value ? 'default' : 'outline'}>
                        {value ? 'Yes' : 'No'}
                    </Badge>
                )
            case 'json':
                displayValue = <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">{JSON.stringify(value, null, 2)}</pre>
                break
            default:
                displayValue = String(value)
        }

        if (showAs === 'badge' || showAs === 'chip') {
            return (
                <Badge variant={showAs === 'badge' ? 'default' : 'outline'}>
                    {displayValue}
                </Badge>
            )
        } else if (showAs === 'card') {
            return (
                <Card className="p-2">
                    <CardContent className="p-0">{displayValue}</CardContent>
                </Card>
            )
        }
        return <div>{displayValue}</div>
    }

    return (
        <div className="space-y-4">
            <Tabs defaultValue="layout" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="layout">Layout Editor</TabsTrigger>
                    <TabsTrigger value="preview">
                        <Eye className="w-4 h-4 mr-2" />
                        Preview
                    </TabsTrigger>
                </TabsList>
                
                <TabsContent value="layout" className="space-y-4 mt-4">
                    <div className="flex items-center justify-between gap-2">
                        <Label className="text-sm">Layout Configuration</Label>
                        <div className="flex gap-1.5 flex-shrink-0">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addColumn}
                                className="h-8 px-2 text-xs"
                            >
                                <Plus className="w-3.5 h-3.5 mr-1" />
                                Add
                            </Button>
                            {columns > 1 && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={removeColumn}
                                    className="h-8 px-2"
                                    title="Remove Column"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                            )}
                        </div>
                    </div>

            <div className="space-y-2">
                <Label className="text-xs">Number of Columns</Label>
                <Select
                    value={columns.toString()}
                    onValueChange={(value) => {
                        const newColumns = parseInt(value)
                        // Redistribute fields across new column count
                        const newLayout = fieldLayout.map((item, index) => ({
                            ...item,
                            columnIndex: index % newColumns,
                            order: Math.floor(index / newColumns),
                        }))
                        onColumnsChange(newColumns)
                        onLayoutChange(newLayout)
                    }}
                >
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {[1, 2, 3, 4].map(num => (
                            <SelectItem key={num} value={num.toString()}>
                                {num} Column{num > 1 ? 's' : ''}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
            >
                <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
                    {Array.from({ length: columns }).map((_, columnIndex) => {
                        const columnFields = fieldsByColumn[columnIndex] || []
                        return (
                            <DroppableColumn
                                key={columnIndex}
                                columnIndex={columnIndex}
                                columnFields={columnFields}
                                availableFields={availableFields}
                                fieldConfigs={fieldConfigs}
                                columns={columns}
                            />
                        )
                    })}
                </div>

                <DragOverlay>
                    {activeField && (() => {
                        const field = availableFields.find(f => f.name === activeField)
                        const config = fieldConfigs[activeField]
                        if (!field) return null
                        return (
                            <div className="opacity-90">
                                <SortableFieldItem
                                    fieldName={activeField}
                                    field={field}
                                    config={config}
                                    isDragging={true}
                                />
                            </div>
                        )
                    })()}
                </DragOverlay>
            </DndContext>

            {/* Available Fields */}
            <div className="space-y-2 pt-4 border-t">
                <Label className="text-xs font-semibold">Available Fields</Label>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                    {availableFields.map((field) => (
                        <div
                            key={field.name}
                            className="flex items-start gap-3 p-2 rounded border hover:bg-muted/50 transition-colors"
                        >
                            <input
                                type="checkbox"
                                checked={selectedFields.includes(field.name)}
                                onChange={() => toggleField(field.name)}
                                className="mt-1"
                            />
                            <label className="flex-1 cursor-pointer">
                                <div className="text-sm font-medium">
                                    {field.label || field.name}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {field.type} {field.required && '(required)'}
                                </div>
                            </label>
                        </div>
                    ))}
                </div>
                    </div>
                </TabsContent>
                
                <TabsContent value="preview" className="mt-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm">Preview</CardTitle>
                            <CardDescription className="text-xs">
                                This is how your details block will appear with sample data
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {selectedFields.length === 0 ? (
                                <div className="text-sm text-muted-foreground text-center py-8">
                                    Select fields to see preview
                                </div>
                            ) : collection ? (
                                <div className="border rounded-lg p-4 bg-background max-h-[600px] overflow-y-auto">
                                    <EnhancedDetailsBlock
                                        block={{
                                            id: 'preview-block',
                                            type: 'DetailsBlock',
                                            schema: {
                                                'x-component': 'Card',
                                                title: 'Record Details',
                                                'x-component-props': {
                                                    collectionName: collection.name,
                                                    selectedFields,
                                                    fieldConfigs,
                                                    fieldLayout,
                                                    columns,
                                                    // Don't set recordId at all - sampleRecord prop will be used instead
                                                },
                                            },
                                        } as BlockInstance}
                                        readonly={true}
                                        sampleRecord={sampleRecord}
                                    />
                                </div>
                            ) : (
                                <div className="text-sm text-muted-foreground text-center py-8">
                                    Collection not loaded
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}

