/**
 * Kanban Block
 * 
 * Display collection data in Kanban board.
 */

import React, { useState } from 'react'
import { BlockInstance } from '../types'
import { useCollectionRecords } from '@/features/collections/lib/collections-hooks'
import { Columns } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export interface KanbanBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function KanbanBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: KanbanBlockProps): React.ReactElement {
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''
    const statusField = block.schema?.['x-component-props']?.statusField || 'status'
    const titleField = block.schema?.['x-component-props']?.titleField || 'title'
    const columns = block.schema?.['x-component-props']?.columns || ['To Do', 'In Progress', 'Done']
    const styles = block.schema?.['x-component-props']?.styles || {}
    
    const { data: recordsData } = useCollectionRecords(collectionName, {
        enabled: !!collectionName,
    })
    
    const records = recordsData?.records || []
    
    // Group records by status
    const recordsByStatus: Record<string, any[]> = {}
    columns.forEach((col: string) => {
        recordsByStatus[col] = []
    })
    
    records.forEach((record: any) => {
        const status = record[statusField] || columns[0]
        if (recordsByStatus[status]) {
            recordsByStatus[status].push(record)
        } else {
            // If status doesn't match any column, add to first column
            recordsByStatus[columns[0]].push(record)
        }
    })
    
    if (readonly) {
        if (!collectionName) {
            return (
                <div className="p-4 border rounded-lg bg-muted/50 text-center text-muted-foreground">
                    No collection selected
                </div>
            )
        }
        
        return (
            <div className="border rounded-lg p-4" style={styles}>
                <div className="flex items-center gap-2 mb-4">
                    <Columns className="w-5 h-5" />
                    <h3 className="font-semibold">Kanban Board</h3>
                </div>
                
                <div className="grid grid-cols-3 gap-4 overflow-x-auto">
                    {columns.map((column: string, colIndex: number) => {
                        const columnRecords = recordsByStatus[column] || []
                        return (
                            <div key={colIndex} className="flex flex-col min-w-[250px]">
                                <div className="mb-2">
                                    <h4 className="font-medium text-sm text-muted-foreground">
                                        {column} ({columnRecords.length})
                                    </h4>
                                </div>
                                <div className="space-y-2 flex-1 min-h-[200px]">
                                    {columnRecords.map((record: any, recordIndex: number) => (
                                        <Card 
                                            key={recordIndex}
                                            className="cursor-pointer hover:shadow-md transition-shadow"
                                        >
                                            <CardHeader className="p-3">
                                                <CardTitle className="text-sm">
                                                    {record[titleField] || `Item ${recordIndex + 1}`}
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="p-3 pt-0">
                                                <div className="text-xs text-muted-foreground">
                                                    {Object.keys(record)
                                                        .filter(key => key !== 'id' && key !== statusField && key !== titleField)
                                                        .slice(0, 2)
                                                        .map(key => `${key}: ${record[key]}`)
                                                        .join(', ')}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                    {columnRecords.length === 0 && (
                                        <div className="text-xs text-muted-foreground text-center py-8 border-2 border-dashed rounded">
                                            No items
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        )
    }
    
    // In edit mode, show preview if configured
    if (!collectionName) {
        return (
            <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
                <div className="text-sm font-medium mb-2 text-primary/70">Kanban Block</div>
                <div className="text-xs text-muted-foreground p-4 border rounded bg-background">
                    Select a collection and configure status field in properties panel
                </div>
            </div>
        )
    }
    
    // Show preview in edit mode (same as readonly but with border)
    return (
        <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
            <div className="text-sm font-medium mb-2 text-primary/70">Kanban Block</div>
            <div className="border rounded-lg p-4 bg-background">
                <div className="flex items-center gap-2 mb-4">
                    <Columns className="w-5 h-5" />
                    <h3 className="font-semibold">Kanban Board</h3>
                </div>
                
                <div className="grid grid-cols-3 gap-4 overflow-x-auto">
                    {columns.map((column: string, colIndex: number) => {
                        const columnRecords = recordsByStatus[column] || []
                        return (
                            <div key={colIndex} className="flex flex-col min-w-[250px]">
                                <div className="mb-2">
                                    <h4 className="font-medium text-sm text-muted-foreground">
                                        {column} ({columnRecords.length})
                                    </h4>
                                </div>
                                <div className="space-y-2 flex-1 min-h-[200px]">
                                    {columnRecords.slice(0, 3).map((record: any, recordIndex: number) => (
                                        <Card 
                                            key={recordIndex}
                                            className="cursor-pointer hover:shadow-md transition-shadow"
                                        >
                                            <CardHeader className="p-3">
                                                <CardTitle className="text-sm">
                                                    {record[titleField] || `Item ${recordIndex + 1}`}
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="p-3 pt-0">
                                                <div className="text-xs text-muted-foreground">
                                                    {Object.keys(record)
                                                        .filter(key => key !== 'id' && key !== statusField && key !== titleField)
                                                        .slice(0, 2)
                                                        .map(key => `${key}: ${record[key]}`)
                                                        .join(', ')}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                    {columnRecords.length === 0 && (
                                        <div className="text-xs text-muted-foreground text-center py-8 border-2 border-dashed rounded">
                                            No items
                                        </div>
                                    )}
                                    {columnRecords.length > 3 && (
                                        <div className="text-xs text-muted-foreground text-center py-2">
                                            +{columnRecords.length - 3} more
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}

