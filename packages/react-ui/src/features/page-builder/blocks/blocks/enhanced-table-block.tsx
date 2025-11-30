/**
 * Enhanced Table Block Component
 * 
 * Displays collection data in a table with column selection, search, and CRUD operations.
 */

import React, { useState, useMemo } from 'react'
import { BlockInstance } from '../types'
import { useCollection, useCollectionRecords, useDeleteRecord } from '@/features/collections/lib/collections-hooks'
import { useFlowData } from '../../lib/pages-hooks'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from '@/components/ui/table'
import { 
    Search, 
    Edit, 
    Trash2, 
    ExternalLink,
    Loader2 
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { usePage } from '../../lib/pages-hooks'
import { PageModal } from '../../components/page-modal'
import { useNavigate } from 'react-router-dom'

export interface EnhancedTableBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function EnhancedTableBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: EnhancedTableBlockProps): React.ReactElement {
    const { toast } = useToast()
    const dataSource = block.schema?.['x-component-props']?.dataSource || 'collection' // 'collection' or 'flow'
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''
    const flowId = block.schema?.['x-component-props']?.flowId || ''
    const selectedColumns = block.schema?.['x-component-props']?.selectedColumns || []
    const columnOrder = block.schema?.['x-component-props']?.columnOrder || selectedColumns
    const detailsPageId = block.schema?.['x-component-props']?.detailsPageId || ''
    const openMode = block.schema?.['x-component-props']?.openMode || 'page' // 'page' or 'modal'
    const enableSearch = block.schema?.['x-component-props']?.enableSearch !== false
    const enableEdit = block.schema?.['x-component-props']?.enableEdit !== false
    const enableDelete = block.schema?.['x-component-props']?.enableDelete !== false
    
    // Collection data source
    const { data: collection, isLoading: collectionLoading } = useCollection(
        dataSource === 'collection' ? collectionName : ''
    )
    const { data: recordsData, isLoading: recordsLoading } = useCollectionRecords(
        dataSource === 'collection' ? collectionName : '',
        { enabled: dataSource === 'collection' && !!collectionName }
    )
    const deleteRecord = useDeleteRecord(collectionName)
    
    // Flow data source
    const { data: flowDataResponse, isLoading: flowDataLoading } = useFlowData(
        dataSource === 'flow' ? { flowId, limit: 100 } : undefined,
        { enabled: dataSource === 'flow' && !!flowId }
    )
    
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set())
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [recordToDelete, setRecordToDelete] = useState<string | null>(null)
    const [modalOpen, setModalOpen] = useState(false)
    const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null)
    
    const navigate = useNavigate()
    const { data: detailsPage } = usePage(detailsPageId || '', { enabled: !!detailsPageId && openMode === 'modal' })
    
    // Transform flow data into records format
    const flowRecords = useMemo(() => {
        if (dataSource !== 'flow' || !flowDataResponse?.data) return []
        
        return flowDataResponse.data.map((flowDataItem) => ({
            id: flowDataItem.id,
            flowRunId: flowDataItem.flowRunId,
            ...flowDataItem.data, // Spread the flow output data
            _metadata: flowDataItem.metadata, // Store metadata separately
            _createdAt: flowDataItem.createdAt,
        }))
    }, [dataSource, flowDataResponse])
    
    // Get records based on data source
    const records = dataSource === 'flow' ? flowRecords : (recordsData?.records || [])
    const isLoading = dataSource === 'flow' ? flowDataLoading : recordsLoading
    
    // Generate sample data for design mode when no real data exists
    const sampleData = useMemo(() => {
        if (records.length > 0 || !collection?.fields) return []
        
        // Generate 3 sample rows
        return Array.from({ length: 3 }, (_, i) => {
            const sampleRecord: any = { id: `sample-${i + 1}` }
            selectedColumns.forEach((colName: string) => {
                const field = collection.fields.find(f => f.name === colName)
                if (field) {
                    switch (field.type) {
                        case 'string':
                            sampleRecord[colName] = `Sample ${field.label || colName} ${i + 1}`
                            break
                        case 'number':
                        case 'integer':
                            sampleRecord[colName] = (i + 1) * 10
                            break
                        case 'boolean':
                            sampleRecord[colName] = i % 2 === 0
                            break
                        case 'date':
                            sampleRecord[colName] = new Date().toISOString()
                            break
                        case 'json':
                            sampleRecord[colName] = { key: 'value' }
                            break
                        default:
                            sampleRecord[colName] = `Sample ${i + 1}`
                    }
                }
            })
            return sampleRecord
        })
    }, [collection, selectedColumns, records.length])
    
    // Use sample data if no real data exists (design mode)
    const displayRecords = records.length > 0 ? records : sampleData
    const isDesignMode = records.length === 0
    
    // Filter records based on search query
    const filteredRecords = useMemo(() => {
        if (!searchQuery.trim()) return displayRecords
        
        const query = searchQuery.toLowerCase()
        return displayRecords.filter((record: any) => {
            return selectedColumns.some((col: string) => {
                const value = record[col]
                return value && String(value).toLowerCase().includes(query)
            })
        })
    }, [displayRecords, searchQuery, selectedColumns])
    
    // Get ordered columns (only selected ones)
    const orderedColumns = useMemo(() => {
        if (!collection?.fields) return []
        return columnOrder.filter((colName: string) => 
            selectedColumns.includes(colName)
        ).map((colName: string) => {
            const field = collection.fields.find(f => f.name === colName)
            return field ? { name: colName, label: field.label || colName, type: field.type } : null
        }).filter(Boolean) as Array<{ name: string; label: string; type: string }>
    }, [collection, columnOrder, selectedColumns])
    
    const handleDelete = async (recordId: string) => {
        try {
            await deleteRecord.mutateAsync(recordId)
            toast({
                title: 'Success',
                description: 'Record deleted successfully',
            })
            setDeleteDialogOpen(false)
            setRecordToDelete(null)
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error?.message || 'Failed to delete record',
                variant: 'destructive',
            })
        }
    }
    
    const handleRowClick = (recordId: string) => {
        // Don't navigate if using sample/preview data
        if (recordId.startsWith('sample-') || recordId.startsWith('preview-')) {
            return
        }
        
        if (detailsPageId && !readonly) {
            if (openMode === 'modal') {
                // Open in modal
                setSelectedRecordId(recordId)
                setModalOpen(true)
            } else {
                // Navigate to details page
                navigate(`/pages/${detailsPageId}/view?recordId=${recordId}`)
            }
        }
    }
    
    const formatCellValue = (value: any, type: string): string => {
        if (value === null || value === undefined) return '-'
        
        if (type === 'json') {
            return JSON.stringify(value)
        }
        if (type === 'boolean') {
            return value ? 'Yes' : 'No'
        }
        if (type === 'date') {
            return new Date(value).toLocaleDateString()
        }
        
        return String(value)
    }
    
    if (collectionLoading) {
        return (
            <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading table...</span>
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
    
    if (selectedColumns.length === 0) {
        return (
            <div className="p-4 border rounded-lg bg-muted/50">
                <div className="text-sm text-muted-foreground">
                    <p className="font-medium mb-1">No columns selected</p>
                    <p>Select columns in the properties panel to display in the table.</p>
                </div>
            </div>
        )
    }
    
    return (
        <div className="p-4 border rounded-lg bg-background">
            {/* Search Bar */}
            {enableSearch && !readonly && (
                <div className="mb-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                        <Input
                            type="text"
                            placeholder="Search table..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </div>
            )}
            
            {/* Design Mode Notice */}
            {isDesignMode && (
                <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <p className="text-sm text-blue-900 dark:text-blue-100">
                        <strong>Design Mode:</strong> Showing sample data. Add records to your collection to see real data.
                    </p>
                </div>
            )}
            
            {/* Table */}
            <div className="border rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {!readonly && (enableEdit || enableDelete) && (
                                    <TableHead className="w-12">
                                        <input
                                            type="checkbox"
                                            checked={selectedRowIds.size === filteredRecords.length && filteredRecords.length > 0}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setSelectedRowIds(new Set(filteredRecords.map((r: any) => r.id)))
                                                } else {
                                                    setSelectedRowIds(new Set())
                                                }
                                            }}
                                            className="rounded"
                                        />
                                    </TableHead>
                                )}
                                {orderedColumns.map((col) => (
                                    <TableHead key={col.name}>
                                        {col.label}
                                    </TableHead>
                                ))}
                                {!readonly && (enableEdit || enableDelete || detailsPageId) && (
                                    <TableHead className="w-24">Actions</TableHead>
                                )}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {recordsLoading ? (
                                <TableRow>
                                    <TableCell 
                                        colSpan={orderedColumns.length + (readonly ? 0 : 2)} 
                                        className="text-center py-8"
                                    >
                                        <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                                    </TableCell>
                                </TableRow>
                            ) : filteredRecords.length === 0 ? (
                                <TableRow>
                                    <TableCell 
                                        colSpan={orderedColumns.length + (readonly ? 0 : 2)} 
                                        className="text-center py-8 text-muted-foreground"
                                    >
                                        {searchQuery ? 'No records match your search' : 'No records found'}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredRecords.map((record: any) => (
                                    <TableRow 
                                        key={record.id}
                                        className={detailsPageId && !readonly ? 'cursor-pointer hover:bg-muted/50' : ''}
                                        onClick={() => detailsPageId && !readonly && handleRowClick(record.id)}
                                    >
                                        {!readonly && (enableEdit || enableDelete) && (
                                            <TableCell>
                                                <input
                                                    type="checkbox"
                                                    checked={selectedRowIds.has(record.id)}
                                                    onChange={(e) => {
                                                        e.stopPropagation()
                                                        const newSet = new Set(selectedRowIds)
                                                        if (e.target.checked) {
                                                            newSet.add(record.id)
                                                        } else {
                                                            newSet.delete(record.id)
                                                        }
                                                        setSelectedRowIds(newSet)
                                                    }}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="rounded"
                                                />
                                            </TableCell>
                                        )}
                                        {orderedColumns.map((col) => (
                                            <TableCell key={col.name}>
                                                {formatCellValue(record[col.name], col.type)}
                                            </TableCell>
                                        ))}
                                        {!readonly && (enableEdit || enableDelete || detailsPageId) && (
                                            <TableCell onClick={(e) => e.stopPropagation()}>
                                                <div className="flex items-center gap-2">
                                                    {detailsPageId && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => !isDesignMode && handleRowClick(record.id)}
                                                            disabled={isDesignMode}
                                                            className="h-8 w-8 p-0"
                                                            title={isDesignMode ? 'Add records to enable' : 'View details'}
                                                        >
                                                            <ExternalLink className="w-4 h-4" />
                                                        </Button>
                                                    )}
                                                    {enableEdit && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => {
                                                                if (isDesignMode) {
                                                                    toast({
                                                                        title: 'Design Mode',
                                                                        description: 'Add records to your collection to enable editing',
                                                                    })
                                                                    return
                                                                }
                                                                // TODO: Implement edit functionality
                                                                toast({
                                                                    title: 'Edit',
                                                                    description: 'Edit functionality coming soon',
                                                                })
                                                            }}
                                                            className="h-8 w-8 p-0"
                                                            title={isDesignMode ? 'Add records to enable' : 'Edit record'}
                                                        >
                                                            <Edit className="w-4 h-4" />
                                                        </Button>
                                                    )}
                                                    {enableDelete && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => {
                                                                if (isDesignMode) {
                                                                    toast({
                                                                        title: 'Design Mode',
                                                                        description: 'Add records to your collection to enable deletion',
                                                                    })
                                                                    return
                                                                }
                                                                setRecordToDelete(record.id)
                                                                setDeleteDialogOpen(true)
                                                            }}
                                                            disabled={isDesignMode}
                                                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                                            title={isDesignMode ? 'Add records to enable' : 'Delete record'}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
            
            {/* Bulk Actions */}
            {!readonly && selectedRowIds.size > 0 && (
                <div className="mt-4 flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="text-sm text-muted-foreground">
                        {selectedRowIds.size} record(s) selected
                    </span>
                    <div className="flex gap-2">
                        {enableDelete && (
                            <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                    // TODO: Implement bulk delete
                                    toast({
                                        title: 'Bulk Delete',
                                        description: 'Bulk delete functionality coming soon',
                                    })
                                }}
                            >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Delete Selected
                            </Button>
                        )}
                    </div>
                </div>
            )}
            
            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Record</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete this record? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => {
                                setDeleteDialogOpen(false)
                                setRecordToDelete(null)
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => recordToDelete && handleDelete(recordToDelete)}
                        >
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            
            {/* Page Modal */}
            {detailsPage && openMode === 'modal' && (
                <PageModal
                    page={detailsPage}
                    open={modalOpen}
                    onOpenChange={setModalOpen}
                    recordId={selectedRecordId || undefined}
                    size="xl"
                />
            )}
        </div>
    )
}

