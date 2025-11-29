/**
 * Charts Block
 * 
 * Display data visualizations (line, bar, pie charts).
 */

import React from 'react'
import { BlockInstance } from '../types'
import { useCollectionRecords } from '@/features/collections/lib/collections-hooks'
import { BarChart3, LineChart, PieChart } from 'lucide-react'

export interface ChartsBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function ChartsBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: ChartsBlockProps): React.ReactElement {
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''
    const chartType = block.schema?.['x-component-props']?.chartType || 'bar'
    const xField = block.schema?.['x-component-props']?.xField || ''
    const yField = block.schema?.['x-component-props']?.yField || ''
    const styles = block.schema?.['x-component-props']?.styles || {}
    
    const { data: recordsData } = useCollectionRecords(collectionName, {
        enabled: !!collectionName,
    })
    
    const records = recordsData?.records || []
    
    // Simple chart rendering (in a real implementation, you'd use a charting library like recharts)
    const renderChart = () => {
        if (!collectionName || !xField || !yField) {
            return (
                <div className="p-8 text-center text-muted-foreground">
                    Configure collection and fields in properties panel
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
        
        // Simple visualization (placeholder - would use proper charting library)
        const maxValue = Math.max(...records.map((r: any) => Number(r[yField]) || 0))
        
        return (
            <div className="p-4">
                {chartType === 'bar' && (
                    <div className="flex items-end justify-between gap-2 h-64">
                        {records.slice(0, 10).map((record: any, index: number) => {
                            const value = Number(record[yField]) || 0
                            const height = (value / maxValue) * 100
                            return (
                                <div key={index} className="flex-1 flex flex-col items-center">
                                    <div 
                                        className="w-full bg-primary rounded-t transition-all hover:bg-primary/80"
                                        style={{ height: `${height}%`, minHeight: '4px' }}
                                        title={`${record[xField]}: ${value}`}
                                    />
                                    <div className="text-xs text-muted-foreground mt-2 truncate w-full text-center">
                                        {String(record[xField] || '').substring(0, 10)}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
                
                {chartType === 'line' && (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">
                        <LineChart className="w-16 h-16 opacity-50" />
                        <span className="ml-2">Line chart visualization (use charting library)</span>
                    </div>
                )}
                
                {chartType === 'pie' && (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">
                        <PieChart className="w-16 h-16 opacity-50" />
                        <span className="ml-2">Pie chart visualization (use charting library)</span>
                    </div>
                )}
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
                    {chartType === 'bar' && <BarChart3 className="w-5 h-5" />}
                    {chartType === 'line' && <LineChart className="w-5 h-5" />}
                    {chartType === 'pie' && <PieChart className="w-5 h-5" />}
                    <h3 className="font-semibold capitalize">{chartType} Chart</h3>
                </div>
                {renderChart()}
            </div>
        )
    }
    
    // In edit mode, show preview if configured
    if (!collectionName) {
        return (
            <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
                <div className="text-sm font-medium mb-2 text-primary/70">Charts Block</div>
                <div className="text-xs text-muted-foreground p-4 border rounded bg-background">
                    Select a collection and configure fields in properties panel
                </div>
            </div>
        )
    }
    
    // Show preview in edit mode (same as readonly but with border)
    return (
        <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
            <div className="text-sm font-medium mb-2 text-primary/70">Charts Block</div>
            <div className="border rounded-lg p-4 bg-background" style={styles}>
                <div className="flex items-center gap-2 mb-4">
                    {chartType === 'bar' && <BarChart3 className="w-5 h-5" />}
                    {chartType === 'line' && <LineChart className="w-5 h-5" />}
                    {chartType === 'pie' && <PieChart className="w-5 h-5" />}
                    <h3 className="font-semibold capitalize">{chartType} Chart</h3>
                </div>
                {renderChart()}
            </div>
        </div>
    )
}

