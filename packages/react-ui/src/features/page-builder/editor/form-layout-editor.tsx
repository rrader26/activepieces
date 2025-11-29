/**
 * Form Layout Editor Component
 * 
 * Allows arranging form fields in a multi-column layout with drag-and-drop.
 * Provides a visual editor for creating custom form layouts.
 */

import React, { useState, useMemo, useEffect } from 'react'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, GripVertical, Columns, Eye, Settings } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import type { CollectionDefinition } from '@/features/collections/lib/collections-api'
import type { FieldLayoutItem } from './details-field-selector'
import { EnhancedFormBlock } from '../blocks/blocks/enhanced-form-block'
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
import { Textarea } from '@/components/ui/textarea'
import { useCollections } from '@/features/collections/lib/collections-hooks'

export interface FormFieldConfig {
    componentType?: 'Input' | 'Textarea' | 'Select' | 'Checkbox' | 'InputNumber' | 'InputDate'
    dropdownSource?: 'manual' | 'collection'
    dropdownOptions?: Array<{ label: string; value: string | number }>
    dropdownCollection?: string
    dropdownLabelField?: string
    dropdownValueField?: string
}

// Helper to get default component type based on field type
function getDefaultComponentType(field: any): string {
    const dropdownConfig = (field as any).dropdownConfig
    if (field.type === 'string' && dropdownConfig?.enabled && dropdownConfig.collection) {
        return 'Select'
    }
    switch (field.type) {
        case 'string':
        case 'text':
            return 'Input'
        case 'number':
        case 'integer':
        case 'float':
            return 'InputNumber'
        case 'boolean':
            return 'Checkbox'
        case 'date':
        case 'datetime':
            return 'InputDate'
        case 'json':
            return 'Textarea'
        default:
            return 'Input'
    }
}

export interface FormLayoutEditorProps {
    collection: CollectionDefinition | null
    selectedFields: string[]
    fieldLayout: FieldLayoutItem[]
    columns: number
    fieldConfigs?: Record<string, FormFieldConfig>
    onLayoutChange: (layout: FieldLayoutItem[]) => void
    onColumnsChange: (columns: number) => void
    onFieldsChange: (fieldNames: string[]) => void
    onFieldConfigsChange?: (configs: Record<string, FormFieldConfig>) => void
}

interface SortableFieldItemProps {
    fieldName: string
    field: any
    isDragging?: boolean
    componentType?: string
    onConfigClick?: () => void
}

function SortableFieldItem({ fieldName, field, isDragging, componentType, onConfigClick }: SortableFieldItemProps) {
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
                    {field.label || field.name}
                </div>
                <div className="text-xs text-muted-foreground">
                    {componentType || field.type} {field.required && '(required)'}
                </div>
            </div>
            {onConfigClick && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={(e) => {
                        e.stopPropagation()
                        onConfigClick()
                    }}
                    title="Configure field"
                >
                    <Settings className="w-4 h-4" />
                </Button>
            )}
        </div>
    )
}

interface DraggableAvailableFieldProps {
    field: any
    isSelected: boolean
    onToggle: () => void
}

function DraggableAvailableField({ field, isSelected, onToggle }: DraggableAvailableFieldProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: field.name })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    }

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="flex items-start gap-3 p-2 rounded border hover:bg-muted/50 transition-colors"
        >
            <input
                type="checkbox"
                checked={isSelected}
                onChange={onToggle}
                className="mt-1"
            />
            <div
                {...attributes}
                {...listeners}
                className={`flex-1 ${isSelected ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
            >
                <div className="flex items-center gap-2">
                    {isSelected && (
                        <GripVertical className="w-4 h-4 text-muted-foreground" />
                    )}
                    <div className="flex-1">
                        <div className="text-sm font-medium">
                            {field.label || field.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                            {field.type} {field.required && '(required)'}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

interface DroppableColumnProps {
    columnIndex: number
    columnFields: FieldLayoutItem[]
    availableFields: any[]
    columns: number
    fieldConfigs: Record<string, FormFieldConfig>
    onConfigClick: (fieldName: string) => void
}

// Memoize DroppableColumn to prevent hook order issues
const DroppableColumn = React.memo(function DroppableColumn({
    columnIndex,
    columnFields,
    availableFields,
    columns,
    fieldConfigs,
    onConfigClick,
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
                        const config = fieldConfigs[item.fieldName]
                        const componentType = config?.componentType || getDefaultComponentType(field)
                        return (
                            <SortableFieldItem
                                key={item.fieldName}
                                fieldName={item.fieldName}
                                field={field}
                                isDragging={false}
                                componentType={componentType}
                                onConfigClick={() => onConfigClick(item.fieldName)}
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
})

export function FormLayoutEditor({
    collection,
    selectedFields,
    fieldLayout,
    columns,
    fieldConfigs = {},
    onLayoutChange,
    onColumnsChange,
    onFieldsChange,
    onFieldConfigsChange,
}: FormLayoutEditorProps): React.ReactElement {
    const [activeField, setActiveField] = useState<string | null>(null)
    const [draggedField, setDraggedField] = useState<string | null>(null)
    const [configDialogOpen, setConfigDialogOpen] = useState(false)
    const [configuringField, setConfiguringField] = useState<string | null>(null)
    const [tempComponentType, setTempComponentType] = useState<string>('')
    const [tempDropdownSource, setTempDropdownSource] = useState<'manual' | 'collection'>('manual')
    const [tempDropdownOptions, setTempDropdownOptions] = useState<string>('')
    const [tempDropdownCollection, setTempDropdownCollection] = useState<string>('')
    const [tempDropdownLabelField, setTempDropdownLabelField] = useState<string>('')
    const [tempDropdownValueField, setTempDropdownValueField] = useState<string>('id')
    
    // Get collections for dropdown configuration - only fetch when dialog is open and Select is chosen
    // We still call the hook unconditionally to follow Rules of Hooks, but disable the query when not needed
    const { data: collectionsData } = useCollections()
    
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),
    )

    // Initialize layout if empty and we have selected fields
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

    // Group fields by column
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
            } else {
                // Field is not in layout - add it
                // First, ensure it's selected
                if (!selectedFields.includes(activeId)) {
                    onFieldsChange([...selectedFields, activeId])
                }
                // Then add it to the layout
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
                        order: (fieldLayout.filter(f => f.columnIndex === columns - 2).length || 0) + item.order,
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
        } else {
            // Add field back - check if it exists in layout already
            const newFields = [...selectedFields, fieldName]
            const existingItem = fieldLayout.find(item => item.fieldName === fieldName)

            if (existingItem) {
                // Field was in layout before (just deselected), restore it
                onFieldsChange(newFields)
            } else {
                // New field, add to column with least fields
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
                        order: minFields,
                    },
                ]
                onFieldsChange(newFields)
                onLayoutChange(newLayout)
            }
        }
    }


    const handleConfigClick = (fieldName: string) => {
        const field = collection?.fields.find(f => f.name === fieldName)
        if (!field) return
        
        const currentConfig = fieldConfigs[fieldName]
        const currentType = currentConfig?.componentType || getDefaultComponentType(field)
        setTempComponentType(currentType)
        
        // Initialize dropdown config if it's a Select component
        if (currentType === 'Select' && currentConfig) {
            setTempDropdownSource(currentConfig.dropdownSource || 'manual')
            setTempDropdownOptions(currentConfig.dropdownOptions ? JSON.stringify(currentConfig.dropdownOptions, null, 2) : '')
            setTempDropdownCollection(currentConfig.dropdownCollection || '')
            setTempDropdownLabelField(currentConfig.dropdownLabelField || '')
            setTempDropdownValueField(currentConfig.dropdownValueField || 'id')
        } else {
            // Reset to defaults
            setTempDropdownSource('manual')
            setTempDropdownOptions('')
            setTempDropdownCollection('')
            setTempDropdownLabelField('')
            setTempDropdownValueField('id')
        }
        
        setConfiguringField(fieldName)
        setConfigDialogOpen(true)
    }

    const handleSaveConfig = () => {
        if (!configuringField || !onFieldConfigsChange) return
        
        const newConfig: FormFieldConfig = {
            componentType: tempComponentType as FormFieldConfig['componentType'],
        }
        
        // Add dropdown configuration if it's a Select component
        if (tempComponentType === 'Select') {
            newConfig.dropdownSource = tempDropdownSource
            
            if (tempDropdownSource === 'manual') {
                try {
                    const options = tempDropdownOptions ? JSON.parse(tempDropdownOptions) : []
                    newConfig.dropdownOptions = Array.isArray(options) ? options : []
                } catch {
                    newConfig.dropdownOptions = []
                }
            } else {
                newConfig.dropdownCollection = tempDropdownCollection
                newConfig.dropdownLabelField = tempDropdownLabelField
                newConfig.dropdownValueField = tempDropdownValueField || 'id'
            }
        }
        
        const newConfigs = {
            ...fieldConfigs,
            [configuringField]: newConfig,
        }
        onFieldConfigsChange(newConfigs)
        setConfigDialogOpen(false)
        setConfiguringField(null)
    }

    const getAvailableComponentTypes = (field: any): string[] => {
        const types: string[] = ['Input', 'Textarea']
        
        // Add Select if it's a string field (can be used for dropdowns)
        if (field.type === 'string' || field.type === 'text') {
            types.push('Select')
        }
        
        // Add number input for numeric fields
        if (field.type === 'number' || field.type === 'integer' || field.type === 'float') {
            types.push('InputNumber')
        }
        
        // Add date input for date fields
        if (field.type === 'date' || field.type === 'datetime') {
            types.push('InputDate')
        }
        
        // Add checkbox for boolean fields
        if (field.type === 'boolean') {
            types.push('Checkbox')
        }
        
        return types
    }

    const availableFieldsList = collection?.fields.filter(
        f => f.name !== 'id' && f.name !== 'created' && f.name !== 'updated'
    ) || []

    // Generate sample form data for preview
    const sampleFormData = useMemo(() => {
        const data: any = {}
        if (collection?.fields) {
            collection.fields.forEach(field => {
                if (field.name === 'id' || field.name === 'created' || field.name === 'updated') return
                switch (field.type) {
                    case 'string':
                    case 'text':
                        data[field.name] = `Sample ${field.label || field.name}`
                        break
                    case 'number':
                    case 'integer':
                        data[field.name] = 123
                        break
                    case 'boolean':
                        data[field.name] = true
                        break
                    case 'date':
                    case 'datetime':
                        data[field.name] = new Date().toISOString().split('T')[0]
                        break
                    default:
                        data[field.name] = `Sample ${field.name}`
                }
            })
        }
        return data
    }, [collection])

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

                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragStart={handleDragStart}
                        onDragEnd={handleDragEnd}
                    >
                        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
                            {Array.from({ length: columns }).map((_, columnIndex) => (
                                <DroppableColumn
                                    key={columnIndex}
                                    columnIndex={columnIndex}
                                    columnFields={fieldsByColumn[columnIndex] || []}
                                    availableFields={availableFieldsList}
                                    columns={columns}
                                    fieldConfigs={fieldConfigs}
                                    onConfigClick={handleConfigClick}
                                />
                            ))}
                        </div>

                        {/* Available Fields - Make them draggable */}
                        <div className="space-y-2 pt-4 border-t">
                            <Label className="text-xs font-semibold">Available Fields</Label>
                            <p className="text-xs text-muted-foreground mb-2">
                                Check to select, then drag into columns above
                            </p>
                            <SortableContext
                                items={availableFieldsList.map(f => f.name)}
                                strategy={verticalListSortingStrategy}
                            >
                                <div className="space-y-2 max-h-64 overflow-y-auto">
                                    {availableFieldsList.map((field) => (
                                        <DraggableAvailableField
                                            key={field.name}
                                            field={field}
                                            isSelected={selectedFields.includes(field.name)}
                                            onToggle={() => toggleField(field.name)}
                                        />
                                    ))}
                                </div>
                            </SortableContext>
                        </div>

                        <DragOverlay>
                            {activeField && (() => {
                                const field = availableFieldsList.find(f => f.name === activeField)
                                if (!field) return null
                                return (
                                    <div className="opacity-90">
                                        <SortableFieldItem
                                            fieldName={activeField}
                                            field={field}
                                            isDragging={true}
                                        />
                                    </div>
                                )
                            })()}
                        </DragOverlay>
                    </DndContext>
                </TabsContent>
                
                <TabsContent value="preview" className="mt-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm">Preview</CardTitle>
                            <CardDescription className="text-xs">
                                This is how your form will appear with sample data
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {selectedFields.length === 0 ? (
                                <div className="text-sm text-muted-foreground text-center py-8">
                                    Select fields to see preview
                                </div>
                            ) : collection ? (
                                <div className="border rounded-lg p-4 bg-background max-h-[600px] overflow-y-auto">
                                    <EnhancedFormBlock
                                        block={{
                                            id: 'preview-block',
                                            type: 'EnhancedFormBlock',
                                            schema: {
                                                'x-component': 'Card',
                                                title: 'Form',
                                                'x-component-props': {
                                                    collectionName: collection.name,
                                                    selectedFields,
                                                    fieldLayout,
                                                    columns,
                                                    fieldConfigs,
                                                },
                                            },
                                        } as BlockInstance}
                                        readonly={true}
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
            
            {/* Field Configuration Dialog */}
            <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Configure Field</DialogTitle>
                        <DialogDescription>
                            {configuringField && (() => {
                                const field = collection?.fields.find(f => f.name === configuringField)
                                return field ? `Configure input type for "${field.label || field.name}"` : ''
                            })()}
                        </DialogDescription>
                    </DialogHeader>
                    {configuringField && (() => {
                        const field = collection?.fields.find(f => f.name === configuringField)
                        if (!field) return null
                        const availableTypes = getAvailableComponentTypes(field)
                        
                        return (
                            <div className="space-y-4 py-4">
                                <div>
                                    <Label htmlFor="componentType">Input Type</Label>
                                    <Select
                                        value={tempComponentType}
                                        onValueChange={setTempComponentType}
                                    >
                                        <SelectTrigger id="componentType">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {availableTypes.map((type) => (
                                                <SelectItem key={type} value={type}>
                                                    {type === 'Input' ? 'Text Input' :
                                                     type === 'Textarea' ? 'Text Area' :
                                                     type === 'Select' ? 'Dropdown/Select' :
                                                     type === 'InputNumber' ? 'Number Input' :
                                                     type === 'InputDate' ? 'Date Input' :
                                                     type === 'Checkbox' ? 'Checkbox' :
                                                     type}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Choose how this field should be displayed in the form
                                    </p>
                                </div>
                                
                                {/* Dropdown configuration when Select is chosen */}
                                {tempComponentType === 'Select' && (() => {
                                    const sourceCollection = collectionsData?.collections.find(c => c.name === tempDropdownCollection)
                                    
                                    return (
                                        <div className="space-y-4 pt-4 border-t">
                                            <div>
                                                <Label htmlFor="dropdownSource">Dropdown Source</Label>
                                                <Select
                                                    value={tempDropdownSource}
                                                    onValueChange={(value) => setTempDropdownSource(value as 'manual' | 'collection')}
                                                >
                                                    <SelectTrigger id="dropdownSource">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="manual">Manual Options</SelectItem>
                                                        <SelectItem value="collection">From Collection</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    Choose whether to use manual options or link to a collection
                                                </p>
                                            </div>
                                            
                                            {tempDropdownSource === 'collection' ? (
                                                <>
                                                    <div>
                                                        <Label htmlFor="dropdownCollection">Source Collection *</Label>
                                                        <Select
                                                            value={tempDropdownCollection}
                                                            onValueChange={setTempDropdownCollection}
                                                            required
                                                        >
                                                            <SelectTrigger id="dropdownCollection">
                                                                <SelectValue placeholder="Select source collection" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {collectionsData?.collections
                                                                    .filter(c => c.name !== collection?.name)
                                                                    .map((col) => (
                                                                        <SelectItem key={col.name} value={col.name}>
                                                                            {col.label || col.name}
                                                                        </SelectItem>
                                                                    ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                    
                                                    {tempDropdownCollection && sourceCollection && (
                                                        <>
                                                            <div>
                                                                <Label htmlFor="dropdownLabelField">Label Field *</Label>
                                                                <Select
                                                                    value={tempDropdownLabelField}
                                                                    onValueChange={setTempDropdownLabelField}
                                                                    required
                                                                >
                                                                    <SelectTrigger id="dropdownLabelField">
                                                                        <SelectValue placeholder="Select field to display" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {sourceCollection.fields
                                                                            ?.filter((f: any) => f.type === 'string' || f.type === 'text')
                                                                            .map((field: any) => (
                                                                                <SelectItem key={field.name} value={field.name}>
                                                                                    {field.label || field.name}
                                                                                </SelectItem>
                                                                            ))}
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                            
                                                            <div>
                                                                <Label htmlFor="dropdownValueField">Value Field</Label>
                                                                <Select
                                                                    value={tempDropdownValueField}
                                                                    onValueChange={setTempDropdownValueField}
                                                                >
                                                                    <SelectTrigger id="dropdownValueField">
                                                                        <SelectValue />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {sourceCollection.fields
                                                                            ?.map((field: any) => (
                                                                                <SelectItem key={field.name} value={field.name}>
                                                                                    {field.label || field.name}
                                                                                </SelectItem>
                                                                            ))}
                                                                    </SelectContent>
                                                                </Select>
                                                                <p className="text-xs text-muted-foreground mt-1">
                                                                    Field to use as the value (defaults to "id")
                                                                </p>
                                                            </div>
                                                        </>
                                                    )}
                                                </>
                                            ) : (
                                                <div>
                                                    <Label htmlFor="dropdownOptions">Manual Options *</Label>
                                                    <Textarea
                                                        id="dropdownOptions"
                                                        value={tempDropdownOptions}
                                                        onChange={(e) => setTempDropdownOptions(e.target.value)}
                                                        placeholder='[{"label": "Option 1", "value": "opt1"}, {"label": "Option 2", "value": "opt2"}]'
                                                        rows={6}
                                                        className="font-mono text-sm"
                                                    />
                                                    <p className="text-xs text-muted-foreground mt-1">
                                                        Enter options as JSON array. Each option must have "label" and "value" properties.
                                                    </p>
                                                    {tempDropdownOptions && (() => {
                                                        try {
                                                            const parsed = JSON.parse(tempDropdownOptions)
                                                            if (!Array.isArray(parsed)) {
                                                                return <p className="text-xs text-destructive mt-1">Must be a JSON array</p>
                                                            }
                                                            if (parsed.some((opt: any) => !opt.label || !opt.value)) {
                                                                return <p className="text-xs text-destructive mt-1">Each option must have "label" and "value"</p>
                                                            }
                                                            return <p className="text-xs text-green-600 dark:text-green-400 mt-1">✓ Valid JSON ({parsed.length} options)</p>
                                                        } catch {
                                                            return <p className="text-xs text-destructive mt-1">Invalid JSON format</p>
                                                        }
                                                    })()}
                                                </div>
                                            )}
                                        </div>
                                    )
                                })()}
                            </div>
                        )
                    })()}
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setConfigDialogOpen(false)
                                setConfiguringField(null)
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={handleSaveConfig}
                        >
                            Save
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

