/**
 * Table Column Selector Component
 * 
 * Allows selecting which columns from a collection should be displayed in a table.
 */

import React, { useState, useEffect } from 'react'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { ChevronUp, ChevronDown } from 'lucide-react'
import type { CollectionDefinition } from '@/features/collections/lib/collections-api'

export interface TableColumnSelectorProps {
    collection: CollectionDefinition | null
    selectedColumns: string[]
    onColumnsChange: (columnNames: string[]) => void
}

export function TableColumnSelector({
    collection,
    selectedColumns,
    onColumnsChange,
}: TableColumnSelectorProps): React.ReactElement {
    const [columnOrder, setColumnOrder] = useState<string[]>(selectedColumns)
    
    useEffect(() => {
        // Initialize column order with selected columns
        if (selectedColumns.length > 0) {
            setColumnOrder(selectedColumns)
        } else if (collection?.fields) {
            // If no columns selected, select all non-system fields by default
            const defaultColumns = collection.fields
                .filter(f => f.name !== 'id' && f.name !== 'created' && f.name !== 'updated')
                .map(f => f.name)
            setColumnOrder(defaultColumns)
            onColumnsChange(defaultColumns)
        }
    }, [collection, selectedColumns])
    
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
    
    const handleToggleColumn = (fieldName: string) => {
        if (selectedColumns.includes(fieldName)) {
            // Remove column
            const newColumns = selectedColumns.filter(f => f !== fieldName)
            const newOrder = columnOrder.filter(f => f !== fieldName)
            setColumnOrder(newOrder)
            onColumnsChange(newColumns)
        } else {
            // Add column
            const newColumns = [...selectedColumns, fieldName]
            const newOrder = [...columnOrder, fieldName]
            setColumnOrder(newOrder)
            onColumnsChange(newColumns)
        }
    }
    
    const moveColumn = (fieldName: string, direction: 'up' | 'down') => {
        const currentIndex = columnOrder.indexOf(fieldName)
        if (currentIndex === -1) return
        
        const newOrder = [...columnOrder]
        if (direction === 'up' && currentIndex > 0) {
            [newOrder[currentIndex - 1], newOrder[currentIndex]] = 
                [newOrder[currentIndex], newOrder[currentIndex - 1]]
        } else if (direction === 'down' && currentIndex < newOrder.length - 1) {
            [newOrder[currentIndex], newOrder[currentIndex + 1]] = 
                [newOrder[currentIndex + 1], newOrder[currentIndex]]
        }
        
        setColumnOrder(newOrder)
        // Update selected columns to match new order
        onColumnsChange(newOrder.filter(f => selectedColumns.includes(f)))
    }
    
    return (
        <div className="space-y-4">
            <div className="space-y-2">
                <Label>Select Columns to Display</Label>
                <p className="text-xs text-muted-foreground">
                    Choose which columns from the collection should appear in the table
                </p>
            </div>
            
            {/* Selected Columns (in order) */}
            {columnOrder.length > 0 && (
                <div className="space-y-2">
                    <Label className="text-xs font-semibold">Column Order</Label>
                    <div className="space-y-1 border rounded-lg p-2 bg-muted/30">
                        {columnOrder
                            .filter(columnName => selectedColumns.includes(columnName))
                            .map((columnName, index) => {
                                const field = availableFields.find(f => f.name === columnName)
                                if (!field) return null
                                
                                return (
                                    <div
                                        key={columnName}
                                        className="flex items-center gap-2 p-2 rounded bg-background border"
                                    >
                                        <div className="flex items-center gap-2 flex-1">
                                            <span className="text-xs text-muted-foreground w-6">
                                                {index + 1}
                                            </span>
                                            <div className="flex-1">
                                                <div className="text-sm font-medium">
                                                    {field.label || field.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {field.type} {field.required && '(required)'}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex gap-1">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 w-6 p-0"
                                                onClick={() => moveColumn(columnName, 'up')}
                                                disabled={index === 0}
                                            >
                                                <ChevronUp className="w-3 h-3" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 w-6 p-0"
                                                onClick={() => moveColumn(columnName, 'down')}
                                                disabled={index === columnOrder.filter(f => selectedColumns.includes(f)).length - 1}
                                            >
                                                <ChevronDown className="w-3 h-3" />
                                            </Button>
                                        </div>
                                    </div>
                                )
                            })}
                    </div>
                </div>
            )}
            
            {/* Available Columns */}
            <div className="space-y-2">
                <Label className="text-xs font-semibold">Available Columns</Label>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                    {availableFields.map((field) => (
                        <div
                            key={field.name}
                            className="flex items-start gap-3 p-2 rounded border hover:bg-muted/50 transition-colors"
                        >
                            <Checkbox
                                id={`column-${field.name}`}
                                checked={selectedColumns.includes(field.name)}
                                onCheckedChange={() => handleToggleColumn(field.name)}
                            />
                            <label
                                htmlFor={`column-${field.name}`}
                                className="flex-1 cursor-pointer"
                            >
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
        </div>
    )
}

