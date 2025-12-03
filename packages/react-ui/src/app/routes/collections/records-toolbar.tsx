/**
 * Records Toolbar
 * 
 * Toolbar for filtering, sorting, searching, and exporting collection records.
 */

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover'
import { Search, Filter, ArrowUpDown, Download, X, Layers, Calculator } from 'lucide-react'
import { CollectionDefinition } from '@/features/collections/lib/collections-api'
// FilterOperator is defined in the API file

export interface AggregationOption {
    field: string
    type: 'sum' | 'avg' | 'count' | 'min' | 'max'
    alias?: string
}

export interface RecordsToolbarProps {
    collection?: CollectionDefinition
    onSearch?: (search: string) => void
    onFilter?: (filter: any) => void
    onSort?: (sort: Array<{ field: string; direction: 'ASC' | 'DESC' }>) => void
    onGroupBy?: (groupBy: string | string[] | undefined) => void
    onAggregations?: (aggregations: AggregationOption[] | undefined) => void
    onExport?: (format: 'csv' | 'xlsx') => void
}

export function RecordsToolbar({
    collection,
    onSearch,
    onFilter,
    onSort,
    onGroupBy,
    onAggregations,
    onExport,
}: RecordsToolbarProps): React.ReactElement {
    const [searchQuery, setSearchQuery] = useState('')
    const [sortField, setSortField] = useState<string | undefined>(undefined)
    const [sortDirection, setSortDirection] = useState<'ASC' | 'DESC'>('ASC')
    const [filterField, setFilterField] = useState<string | undefined>(undefined)
    const [filterOperator, setFilterOperator] = useState<string>('equal')
    const [filterValue, setFilterValue] = useState<string>('')
    const [showFilter, setShowFilter] = useState(false)
    const [groupByField, setGroupByField] = useState<string | undefined>(undefined)
    const [showGroupBy, setShowGroupBy] = useState(false)
    const [aggregationField, setAggregationField] = useState<string | undefined>(undefined)
    const [aggregationType, setAggregationType] = useState<'sum' | 'avg' | 'count' | 'min' | 'max'>('sum')
    const [aggregations, setAggregations] = useState<AggregationOption[]>([])
    const [showAggregations, setShowAggregations] = useState(false)

    const handleSearch = (value: string) => {
        setSearchQuery(value)
        onSearch?.(value)
    }

    const handleSort = () => {
        if (sortField) {
            onSort?.([{ field: sortField, direction: sortDirection }])
        }
    }

    const handleAddFilter = () => {
        if (filterField && filterOperator && filterValue) {
            const filter = {
                field: filterField,
                operator: filterOperator,
                value: filterValue,
            }
            onFilter?.(filter)
            setShowFilter(false)
            // Reset filter form
            setFilterField(undefined)
            setFilterOperator('equal')
            setFilterValue('')
        }
    }

    const handleExport = (format: 'csv' | 'xlsx') => {
        onExport?.(format)
    }

    const handleGroupBy = () => {
        if (groupByField) {
            onGroupBy?.(groupByField)
        } else {
            onGroupBy?.(undefined)
        }
        setShowGroupBy(false)
    }

    const handleClearGroupBy = () => {
        setGroupByField(undefined)
        onGroupBy?.(undefined)
        setShowGroupBy(false)
    }

    const handleAddAggregation = () => {
        if (aggregationField && aggregationType) {
            const newAgg: AggregationOption = {
                field: aggregationField,
                type: aggregationType,
            }
            const updated = [...aggregations, newAgg]
            setAggregations(updated)
            onAggregations?.(updated)
            setAggregationField(undefined)
            setAggregationType('sum')
        }
    }

    const handleRemoveAggregation = (index: number) => {
        const updated = aggregations.filter((_, i) => i !== index)
        setAggregations(updated)
        onAggregations?.(updated.length > 0 ? updated : undefined)
    }

    const handleClearAggregations = () => {
        setAggregations([])
        onAggregations?.(undefined)
        setShowAggregations(false)
    }

    const fields = collection?.fields || []

    return (
        <div className="flex flex-wrap items-center gap-2 p-4 border-b">
            {/* Search */}
            <div className="flex-1 min-w-[200px]">
                <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search records..."
                        value={searchQuery}
                        onChange={(e) => handleSearch(e.target.value)}
                        className="pl-8"
                    />
                </div>
            </div>

            {/* Sort */}
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                        <ArrowUpDown className="mr-2 h-4 w-4" />
                        Sort
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80">
                    <div className="space-y-4">
                        <div>
                            <Label>Field</Label>
                            <Select value={sortField || undefined} onValueChange={setSortField}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select field" />
                                </SelectTrigger>
                                <SelectContent>
                                    {fields.map((field) => (
                                        field.name ? (
                                            <SelectItem key={field.name} value={field.name}>
                                                {field.label || field.name}
                                            </SelectItem>
                                        ) : null
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Direction</Label>
                            <Select value={sortDirection} onValueChange={(v: 'ASC' | 'DESC') => setSortDirection(v)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ASC">Ascending</SelectItem>
                                    <SelectItem value="DESC">Descending</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Button onClick={handleSort} className="w-full" size="sm">
                            Apply Sort
                        </Button>
                    </div>
                </PopoverContent>
            </Popover>

            {/* Filter */}
            <Popover open={showFilter} onOpenChange={setShowFilter}>
                <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                        <Filter className="mr-2 h-4 w-4" />
                        Filter
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80">
                    <div className="space-y-4">
                        <div>
                            <Label>Field</Label>
                            <Select value={filterField || undefined} onValueChange={setFilterField}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select field" />
                                </SelectTrigger>
                                <SelectContent>
                                    {fields.map((field) => (
                                        field.name ? (
                                            <SelectItem key={field.name} value={field.name}>
                                                {field.label || field.name}
                                            </SelectItem>
                                        ) : null
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Operator</Label>
                            <Select value={filterOperator} onValueChange={setFilterOperator}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="equal">Equals</SelectItem>
                                    <SelectItem value="not_equal">Not Equals</SelectItem>
                                    <SelectItem value="contains">Contains</SelectItem>
                                    <SelectItem value="not_contains">Not Contains</SelectItem>
                                    <SelectItem value="greater_than">Greater Than</SelectItem>
                                    <SelectItem value="less_than">Less Than</SelectItem>
                                    <SelectItem value="is_empty">Is Empty</SelectItem>
                                    <SelectItem value="is_not_empty">Is Not Empty</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Value</Label>
                            <Input
                                value={filterValue}
                                onChange={(e) => setFilterValue(e.target.value)}
                                placeholder="Filter value"
                            />
                        </div>
                        <Button onClick={handleAddFilter} className="w-full" size="sm">
                            Add Filter
                        </Button>
                    </div>
                </PopoverContent>
            </Popover>

            {/* Group By */}
            <Popover open={showGroupBy} onOpenChange={setShowGroupBy}>
                <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                        <Layers className="mr-2 h-4 w-4" />
                        {groupByField ? `Group: ${collection?.fields.find((f: any) => f.name === groupByField)?.label || groupByField}` : 'Group By'}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80">
                    <div className="space-y-4">
                        <div>
                            <Label>Group By Field</Label>
                            <Select value={groupByField || undefined} onValueChange={setGroupByField}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select field to group by" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="">None</SelectItem>
                                    {fields
                                        .filter((f: any) => f.name && (f.type === 'string' || f.type === 'text' || f.type === 'select' || f.type === 'number' || f.type === 'boolean' || f.type === 'date'))
                                        .map((field: any) => (
                                            <SelectItem key={field.name} value={field.name}>
                                                {field.label || field.name}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex gap-2">
                            <Button onClick={handleGroupBy} className="flex-1" size="sm">
                                Apply Grouping
                            </Button>
                            {groupByField && (
                                <Button onClick={handleClearGroupBy} variant="outline" size="sm">
                                    Clear
                                </Button>
                            )}
                        </div>
                    </div>
                </PopoverContent>
            </Popover>

            {/* Aggregations */}
            <Popover open={showAggregations} onOpenChange={setShowAggregations}>
                <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                        <Calculator className="mr-2 h-4 w-4" />
                        {aggregations.length > 0 ? `Aggregations (${aggregations.length})` : 'Aggregations'}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80">
                    <div className="space-y-4">
                        <div>
                            <Label>Field</Label>
                            <Select value={aggregationField || undefined} onValueChange={setAggregationField}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select field" />
                                </SelectTrigger>
                                <SelectContent>
                                    {fields
                                        .filter((f: any) => f.name && (f.type === 'number' || f.type === 'integer' || f.type === 'float' || f.type === 'date' || f.type === 'datetime'))
                                        .map((field: any) => (
                                            <SelectItem key={field.name} value={field.name}>
                                                {field.label || field.name}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Aggregation Type</Label>
                            <Select value={aggregationType} onValueChange={(v: 'sum' | 'avg' | 'count' | 'min' | 'max') => setAggregationType(v)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="sum">Sum</SelectItem>
                                    <SelectItem value="avg">Average</SelectItem>
                                    <SelectItem value="count">Count</SelectItem>
                                    <SelectItem value="min">Min</SelectItem>
                                    <SelectItem value="max">Max</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Button onClick={handleAddAggregation} className="w-full" size="sm" disabled={!aggregationField}>
                            Add Aggregation
                        </Button>
                        
                        {aggregations.length > 0 && (
                            <div className="space-y-2 border-t pt-4">
                                <Label>Active Aggregations</Label>
                                {aggregations.map((agg, index) => {
                                    const field = fields.find((f: any) => f.name === agg.field)
                                    return (
                                        <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                                            <span className="text-sm">
                                                {field?.label || agg.field}: {agg.type}
                                            </span>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleRemoveAggregation(index)}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    )
                                })}
                                <Button onClick={handleClearAggregations} variant="outline" className="w-full" size="sm">
                                    Clear All
                                </Button>
                            </div>
                        )}
                    </div>
                </PopoverContent>
            </Popover>

            {/* Export */}
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                        <Download className="mr-2 h-4 w-4" />
                        Export
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-48">
                    <div className="space-y-2">
                        <Button
                            variant="ghost"
                            className="w-full justify-start"
                            onClick={() => handleExport('csv')}
                        >
                            Export as CSV
                        </Button>
                        <Button
                            variant="ghost"
                            className="w-full justify-start"
                            onClick={() => handleExport('xlsx')}
                        >
                            Export as Excel
                        </Button>
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    )
}

