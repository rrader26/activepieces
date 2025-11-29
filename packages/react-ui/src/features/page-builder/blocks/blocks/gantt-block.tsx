/**
 * Gantt Block
 * 
 * Display project timeline/Gantt chart.
 */

import React from 'react'
import { BlockInstance } from '../types'
import { useCollectionRecords } from '@/features/collections/lib/collections-hooks'
import { Calendar } from 'lucide-react'

export interface GanttBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function GanttBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: GanttBlockProps): React.ReactElement {
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''
    const startDateField = block.schema?.['x-component-props']?.startDateField || 'startDate'
    const endDateField = block.schema?.['x-component-props']?.endDateField || 'endDate'
    const titleField = block.schema?.['x-component-props']?.titleField || 'title'
    const styles = block.schema?.['x-component-props']?.styles || {}
    
    const { data: recordsData } = useCollectionRecords(collectionName, {
        enabled: !!collectionName,
    })
    
    const records = recordsData?.records || []
    
    const renderGantt = () => {
        if (!collectionName) {
            return (
                <div className="p-8 text-center text-muted-foreground">
                    Configure collection and date fields in properties panel
                </div>
            )
        }
        
        if (records.length === 0) {
            return (
                <div className="p-8 text-center text-muted-foreground">
                    No data available
                </div>
            )
        }
        
        // Simple Gantt visualization
        const today = new Date()
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)
        const daysInMonth = endOfMonth.getDate()
        
        return (
            <div className="p-4">
                <div className="mb-4">
                    <div className="flex gap-1 mb-2">
                        {Array.from({ length: daysInMonth }).map((_, i) => {
                            const day = i + 1
                            const date = new Date(today.getFullYear(), today.getMonth(), day)
                            return (
                                <div 
                                    key={day}
                                    className="flex-1 text-xs text-center text-muted-foreground border-r"
                                    style={{ minWidth: '20px' }}
                                >
                                    {day}
                                </div>
                            )
                        })}
                    </div>
                </div>
                
                <div className="space-y-2">
                    {records.slice(0, 10).map((record: any, index: number) => {
                        const startDate = new Date(record[startDateField])
                        const endDate = new Date(record[endDateField])
                        const title = record[titleField] || `Task ${index + 1}`
                        
                        // Calculate position and width
                        const startDay = Math.max(1, startDate.getDate())
                        const endDay = Math.min(daysInMonth, endDate.getDate())
                        const duration = Math.max(1, endDay - startDay + 1)
                        const left = ((startDay - 1) / daysInMonth) * 100
                        const width = (duration / daysInMonth) * 100
                        
                        return (
                            <div key={index} className="relative h-8">
                                <div className="absolute left-0 right-0 top-0 bottom-0 flex items-center">
                                    <div
                                        className="bg-primary text-primary-foreground rounded px-2 py-1 text-xs h-6 flex items-center"
                                        style={{
                                            left: `${left}%`,
                                            width: `${width}%`,
                                            minWidth: '60px',
                                        }}
                                        title={title}
                                    >
                                        <span className="truncate">{title}</span>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        )
    }
    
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
                    <Calendar className="w-5 h-5" />
                    <h3 className="font-semibold">Gantt Chart</h3>
                </div>
                {renderGantt()}
            </div>
        )
    }
    
    // In edit mode, show preview if configured
    if (!collectionName) {
        return (
            <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
                <div className="text-sm font-medium mb-2 text-primary/70">Gantt Block</div>
                <div className="text-xs text-muted-foreground p-4 border rounded bg-background">
                    Select a collection and configure date fields in properties panel
                </div>
            </div>
        )
    }
    
    // Show preview in edit mode (same as readonly but with border)
    return (
        <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
            <div className="text-sm font-medium mb-2 text-primary/70">Gantt Block</div>
            <div className="border rounded-lg p-4 bg-background" style={styles}>
                <div className="flex items-center gap-2 mb-4">
                    <Calendar className="w-5 h-5" />
                    <h3 className="font-semibold">Gantt Chart</h3>
                </div>
                {renderGantt()}
            </div>
        </div>
    )
}

