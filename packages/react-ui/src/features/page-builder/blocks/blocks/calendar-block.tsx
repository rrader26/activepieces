/**
 * Calendar Block
 * 
 * Display collection data in calendar view.
 */

import React, { useState } from 'react'
import { BlockInstance } from '../types'
import { useCollectionRecords } from '@/features/collections/lib/collections-hooks'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface CalendarBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function CalendarBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: CalendarBlockProps): React.ReactElement {
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''
    const dateField = block.schema?.['x-component-props']?.dateField || 'date'
    const titleField = block.schema?.['x-component-props']?.titleField || 'title'
    const styles = block.schema?.['x-component-props']?.styles || {}
    
    const [currentDate, setCurrentDate] = useState(new Date())
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    
    const { data: recordsData } = useCollectionRecords(collectionName, {
        enabled: !!collectionName,
    })
    
    const records = recordsData?.records || []
    
    // Filter records for current month
    const monthRecords = records.filter((record: any) => {
        const recordDate = new Date(record[dateField])
        return recordDate.getFullYear() === year && recordDate.getMonth() === month
    })
    
    // Group records by day
    const recordsByDay: Record<number, any[]> = {}
    monthRecords.forEach((record: any) => {
        const day = new Date(record[dateField]).getDate()
        if (!recordsByDay[day]) {
            recordsByDay[day] = []
        }
        recordsByDay[day].push(record)
    })
    
    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ]
    
    const navigateMonth = (direction: 'prev' | 'next') => {
        setCurrentDate(new Date(year, month + (direction === 'next' ? 1 : -1), 1))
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
                <div className="flex items-center justify-between mb-4">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigateMonth('prev')}
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <h3 className="font-semibold text-lg">
                        {monthNames[month]} {year}
                    </h3>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigateMonth('next')}
                    >
                        <ChevronRight className="w-4 h-4" />
                    </Button>
                </div>
                
                <div className="grid grid-cols-7 gap-1">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="text-center text-xs font-medium text-muted-foreground p-2">
                            {day}
                        </div>
                    ))}
                    
                    {Array.from({ length: firstDay }).map((_, i) => (
                        <div key={`empty-${i}`} className="aspect-square" />
                    ))}
                    
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                        const day = i + 1
                        const dayRecords = recordsByDay[day] || []
                        return (
                            <div
                                key={day}
                                className={cn(
                                    "aspect-square border rounded p-1 text-sm",
                                    dayRecords.length > 0 && "bg-primary/10 border-primary/30"
                                )}
                            >
                                <div className="font-medium">{day}</div>
                                {dayRecords.length > 0 && (
                                    <div className="text-xs text-primary font-medium mt-1">
                                        {dayRecords.length} event{dayRecords.length > 1 ? 's' : ''}
                                    </div>
                                )}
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
                <div className="text-sm font-medium mb-2 text-primary/70">Calendar Block</div>
                <div className="text-xs text-muted-foreground p-4 border rounded bg-background">
                    Select a collection in properties panel
                </div>
            </div>
        )
    }
    
    // Show preview in edit mode (same as readonly but with border)
    return (
        <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
            <div className="text-sm font-medium mb-2 text-primary/70">Calendar Block</div>
            <div className="border rounded-lg p-4 bg-background" style={styles}>
                <div className="flex items-center justify-between mb-4">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigateMonth('prev')}
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <h3 className="font-semibold text-lg">
                        {monthNames[month]} {year}
                    </h3>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigateMonth('next')}
                    >
                        <ChevronRight className="w-4 h-4" />
                    </Button>
                </div>
                
                <div className="grid grid-cols-7 gap-1">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="text-center text-xs font-medium text-muted-foreground p-2">
                            {day}
                        </div>
                    ))}
                    
                    {Array.from({ length: firstDay }).map((_, i) => (
                        <div key={`empty-${i}`} className="aspect-square" />
                    ))}
                    
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                        const day = i + 1
                        const dayRecords = recordsByDay[day] || []
                        return (
                            <div
                                key={day}
                                className={cn(
                                    "aspect-square border rounded p-1 text-sm",
                                    dayRecords.length > 0 && "bg-primary/10 border-primary/30"
                                )}
                            >
                                <div className="font-medium">{day}</div>
                                {dayRecords.length > 0 && (
                                    <div className="text-xs text-primary font-medium mt-1">
                                        {dayRecords.length} event{dayRecords.length > 1 ? 's' : ''}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}

