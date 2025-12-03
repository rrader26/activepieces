/**
 * Collections Page
 * 
 * Main page for managing collections and their fields.
 */

import React, { useState, useEffect } from 'react'
import { useCollections, useCollection, useCreateCollection, useUpdateCollection, useDeleteCollection } from '@/features/collections/lib/collections-hooks'
import { useCollectionRecords, useCreateRecord, useDeleteRecord } from '@/features/collections/lib/collections-hooks'
import { useApplicationContext } from '@/contexts/application-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/use-toast'
import { Loader2, Plus, Trash2, Edit2, Database, Settings } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RecordsToolbar } from './records-toolbar'
import { FormsTab } from './forms-tab'

export function CollectionsPage(): React.ReactElement {
    const [selectedCollection, setSelectedCollection] = useState<string | null>(null)
    const [showCreateCollection, setShowCreateCollection] = useState(false)
    const [showEditCollection, setShowEditCollection] = useState(false)
    const [showAddField, setShowAddField] = useState(false)
    const [showEditField, setShowEditField] = useState(false)
    const [editingField, setEditingField] = useState<any>(null)
    const [showCreateRecord, setShowCreateRecord] = useState(false)
    const [editingCollection, setEditingCollection] = useState<any>(null)

    const { selectedApplication } = useApplicationContext()
    const { data: collectionsData, isLoading: collectionsLoading, refetch: refetchCollections } = useCollections(selectedApplication?.id)
    const createCollection = useCreateCollection()
    const updateCollection = useUpdateCollection()
    const deleteCollection = useDeleteCollection()
    
    // Refetch collection details when selected collection changes
    const { data: selectedCollectionDetails, refetch: refetchCollectionDetails } = useCollection(selectedCollection || '')

    const [searchQuery, setSearchQuery] = useState('')
    const [sortOptions, setSortOptions] = useState<Array<{ field: string; direction: 'ASC' | 'DESC' }>>([])
    const [filterOptions, setFilterOptions] = useState<any>(null)
    const [groupBy, setGroupBy] = useState<string | string[] | undefined>(undefined)
    const [aggregations, setAggregations] = useState<Array<{ field: string; type: 'sum' | 'avg' | 'count' | 'min' | 'max'; alias?: string }>>([])

    const { data: recordsData, isLoading: recordsLoading, refetch: refetchRecords } = useCollectionRecords(
        selectedCollection || '',
        { 
            limit: 100,
            search: searchQuery || undefined,
            order: sortOptions.length > 0 ? sortOptions : undefined,
            filter: filterOptions,
            groupBy,
            aggregations: aggregations.length > 0 ? aggregations : undefined,
        }
    )

    const createRecord = useCreateRecord(selectedCollection || '')
    const deleteRecord = useDeleteRecord(selectedCollection || '')
    
    // Clear form data when collection changes or when collection fields are updated
    useEffect(() => {
        setRecordFormData({})
    }, [selectedCollection, selectedCollectionDetails?.fields])

    const handleCreateCollection = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        
        const name = formData.get('name') as string
        
        // Validate collection name
        if (!/^[a-z0-9_-]+$/.test(name)) {
            toast({
                title: 'Error',
                description: 'Collection name can only contain lowercase letters, numbers, hyphens, and underscores',
                variant: 'destructive',
            })
            return
        }
        
        const collectionData = {
            name,
            label: formData.get('label') as string || undefined,
            description: formData.get('description') as string || undefined,
            fields: [], // Start with no fields - user can add them
        }

        try {
            await createCollection.mutateAsync(collectionData)
            toast({
                title: 'Success',
                description: 'Collection created successfully',
            })
            setShowCreateCollection(false)
            const form = e.currentTarget
            if (form) {
                form.reset()
            }
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to create collection',
                variant: 'destructive',
            })
        }
    }

    const [fieldFormData, setFieldFormData] = useState({
        fieldName: '',
        fieldType: 'string',
        fieldLabel: '',
        required: 'false',
        // Relation field options
        targetCollection: '',
        foreignKey: '',
        sourceKey: '',
        relationType: 'many-to-many', // For linkRow
        // Formula field options
        formula: '',
        formulaType: 'text',
        // Dropdown options (for string fields)
        isDropdown: 'false',
        dropdownSource: 'manual', // 'manual' or 'collection'
        dropdownCollection: '',
        dropdownLabelField: '',
        dropdownValueField: 'id',
        dropdownOptions: '', // JSON string for manual options: [{"label":"Option 1","value":"opt1"},...]
        // Field format (for string fields)
        fieldFormat: '', // 'phone', 'email', 'url', 'currency', 'number', etc.
    })

    const handleEditField = (field: any) => {
        setEditingField(field)
        const dropdownConfig = (field as any).dropdownConfig || {}
        setFieldFormData({
            fieldName: field.name,
            fieldType: field.type,
            fieldLabel: field.label || '',
            required: field.required ? 'true' : 'false',
            targetCollection: (field as any).target || '',
            foreignKey: (field as any).foreignKey || '',
            sourceKey: (field as any).sourceKey || '',
            relationType: (field as any).relationType || 'many-to-many',
            formula: (field as any).formula || '',
            formulaType: (field as any).formulaType || 'text',
            isDropdown: dropdownConfig.enabled ? 'true' : 'false',
            dropdownSource: dropdownConfig.source || (dropdownConfig.collection ? 'collection' : 'manual'),
            dropdownCollection: dropdownConfig.collection || '',
            dropdownLabelField: dropdownConfig.labelField || '',
            dropdownValueField: dropdownConfig.valueField || 'id',
            dropdownOptions: dropdownConfig.options ? JSON.stringify(dropdownConfig.options, null, 2) : '',
            fieldFormat: (field as any).format || '',
        })
        setShowEditField(true)
    }

    const handleUpdateField = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!selectedCollection || !editingField) return

        // Get current collection data
        const currentCollection = selectedCollectionDetails || collectionsData?.collections.find(c => c.name === selectedCollection)
        if (!currentCollection) {
            toast({
                title: 'Error',
                description: 'Collection not found',
                variant: 'destructive',
            })
            return
        }

        const updatedField: any = {
            name: editingField.name,
            type: fieldFormData.fieldType,
            label: fieldFormData.fieldLabel || undefined,
            required: fieldFormData.required === 'true',
        }
        
        // Add linkRow field options
        if (fieldFormData.fieldType === 'linkRow') {
            updatedField.target = fieldFormData.targetCollection
            updatedField.relationType = fieldFormData.relationType || 'many-to-many'
            updatedField.createRelatedField = true
        }
        
        // Add formula field options
        if (fieldFormData.fieldType === 'formula') {
            updatedField.formula = fieldFormData.formula
            updatedField.formulaType = fieldFormData.formulaType || 'text'
        }
        
        // Add relation options if applicable (legacy belongsTo/hasMany/hasOne)
        if (['belongsTo', 'hasMany', 'hasOne'].includes(fieldFormData.fieldType)) {
            updatedField.target = fieldFormData.targetCollection
            if (fieldFormData.foreignKey) {
                updatedField.foreignKey = fieldFormData.foreignKey
            }
            if (fieldFormData.sourceKey) {
                updatedField.sourceKey = fieldFormData.sourceKey
            }
        }
        
        // Add dropdown configuration for string fields
        if (fieldFormData.fieldType === 'string' && fieldFormData.isDropdown === 'true') {
            const dropdownConfig: any = {
                enabled: true,
                source: fieldFormData.dropdownSource || 'manual',
            }
            
            if (fieldFormData.dropdownSource === 'collection') {
                dropdownConfig.collection = fieldFormData.dropdownCollection
                dropdownConfig.labelField = fieldFormData.dropdownLabelField
                dropdownConfig.valueField = fieldFormData.dropdownValueField || 'id'
            } else {
                // Manual options
                try {
                    const options = fieldFormData.dropdownOptions ? JSON.parse(fieldFormData.dropdownOptions) : []
                    dropdownConfig.options = Array.isArray(options) ? options : []
                } catch {
                    dropdownConfig.options = []
                }
            }
            
            updatedField.dropdownConfig = dropdownConfig
        } else if (fieldFormData.fieldType === 'string') {
            // Remove dropdown config if disabled
            updatedField.dropdownConfig = { enabled: false }
        }
        
        // Add or update format for string fields
        if (fieldFormData.fieldType === 'string') {
            if (fieldFormData.fieldFormat) {
                updatedField.format = fieldFormData.fieldFormat
            } else {
                // Remove format if empty
                updatedField.format = undefined
            }
        }
        
        try {
            await updateCollection.mutateAsync({
                name: selectedCollection,
                data: {
                    updateFields: [updatedField],
                },
            })
            toast({
                title: 'Success',
                description: 'Field updated successfully',
            })
            setShowEditField(false)
            setEditingField(null)
            setFieldFormData({
                fieldName: '',
                fieldType: 'string',
                fieldLabel: '',
                required: 'false',
                targetCollection: '',
                foreignKey: '',
                sourceKey: '',
                relationType: 'many-to-many',
                formula: '',
                formulaType: 'text',
                isDropdown: 'false',
                dropdownSource: 'manual',
                dropdownCollection: '',
                dropdownLabelField: '',
                dropdownValueField: 'id',
                dropdownOptions: '',
                fieldFormat: '',
            })
            // Refetch collections and collection details
            await refetchCollections()
            if (selectedCollection) {
                await refetchCollectionDetails()
            }
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to update field',
                variant: 'destructive',
            })
        }
    }

    const handleAddField = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!selectedCollection) return

        // Validate field name
        if (!/^[a-z0-9_-]+$/.test(fieldFormData.fieldName)) {
            toast({
                title: 'Error',
                description: 'Field name can only contain lowercase letters, numbers, hyphens, and underscores',
                variant: 'destructive',
            })
            return
        }

        // Get current collection data (use selectedCollectionDetails if available, otherwise use collectionsData)
        const currentCollection = selectedCollectionDetails || collectionsData?.collections.find(c => c.name === selectedCollection)
        if (!currentCollection) {
            toast({
                title: 'Error',
                description: 'Collection not found',
                variant: 'destructive',
            })
            return
        }

        // Check if field already exists
        if (currentCollection.fields.some((f: any) => f.name === fieldFormData.fieldName)) {
            toast({
                title: 'Error',
                description: 'A field with this name already exists',
                variant: 'destructive',
            })
            return
        }

        const newField: any = {
            name: fieldFormData.fieldName,
            type: fieldFormData.fieldType,
            required: fieldFormData.required === 'true',
            label: fieldFormData.fieldLabel || undefined,
        }
        
        // Add linkRow field options
        if (fieldFormData.fieldType === 'linkRow') {
            newField.target = fieldFormData.targetCollection
            newField.relationType = fieldFormData.relationType || 'many-to-many'
            newField.createRelatedField = true // Auto-create inverse field
        }
        
        // Add formula field options
        if (fieldFormData.fieldType === 'formula') {
            newField.formula = fieldFormData.formula
            newField.formulaType = fieldFormData.formulaType || 'text'
        }
        
        // Add relation options if applicable (legacy belongsTo/hasMany/hasOne)
        if (['belongsTo', 'hasMany', 'hasOne'].includes(fieldFormData.fieldType)) {
            newField.target = fieldFormData.targetCollection
            if (fieldFormData.foreignKey) {
                newField.foreignKey = fieldFormData.foreignKey
            }
            if (fieldFormData.sourceKey) {
                newField.sourceKey = fieldFormData.sourceKey
            }
        }
        
        // Add dropdown configuration for string fields
        if (fieldFormData.fieldType === 'string' && fieldFormData.isDropdown === 'true') {
            const dropdownConfig: any = {
                enabled: true,
                source: fieldFormData.dropdownSource || 'manual',
            }
            
            if (fieldFormData.dropdownSource === 'collection') {
                dropdownConfig.collection = fieldFormData.dropdownCollection
                dropdownConfig.labelField = fieldFormData.dropdownLabelField
                dropdownConfig.valueField = fieldFormData.dropdownValueField || 'id'
            } else {
                // Manual options
                try {
                    const options = fieldFormData.dropdownOptions ? JSON.parse(fieldFormData.dropdownOptions) : []
                    dropdownConfig.options = Array.isArray(options) ? options : []
                } catch {
                    dropdownConfig.options = []
                }
            }
            
            newField.dropdownConfig = dropdownConfig
        }
        
        // Add format for string fields
        if (fieldFormData.fieldType === 'string' && fieldFormData.fieldFormat) {
            newField.format = fieldFormData.fieldFormat
        }

        try {
            // Only send the new field - backend will merge it with existing fields
            await updateCollection.mutateAsync({
                name: selectedCollection,
                data: {
                    fields: [newField], // Only send the new field
                },
            })
            toast({
                title: 'Success',
                description: 'Field added successfully',
            })
            setShowAddField(false)
            setFieldFormData({
                fieldName: '',
                fieldType: 'string',
                fieldLabel: '',
                required: 'false',
                targetCollection: '',
                foreignKey: '',
                sourceKey: '',
                relationType: 'many-to-many',
                formula: '',
                formulaType: 'text',
                isDropdown: 'false',
                dropdownSource: 'manual',
                dropdownCollection: '',
                dropdownLabelField: '',
                dropdownValueField: 'id',
                dropdownOptions: '',
                fieldFormat: '',
            })
            // Refetch collections and collection details to show updated fields
            await refetchCollections()
            if (selectedCollection) {
                await refetchCollectionDetails()
            }
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to add field',
                variant: 'destructive',
            })
        }
    }

    const handleEditCollection = (collection: any) => {
        setEditingCollection(collection)
        setShowEditCollection(true)
    }

    const handleUpdateCollection = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!selectedCollection) return

        const formData = new FormData(e.currentTarget)
        const updatedData = {
            label: formData.get('label') as string || undefined,
            description: formData.get('description') as string || undefined,
        }

        try {
            await updateCollection.mutateAsync({
                name: selectedCollection,
                data: updatedData,
            })
            toast({
                title: 'Success',
                description: 'Collection updated successfully',
            })
            setShowEditCollection(false)
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to update collection',
                variant: 'destructive',
            })
        }
    }

    const [recordFormData, setRecordFormData] = useState<Record<string, any>>({})

    const handleCreateRecord = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!selectedCollection) return

        const recordData: Record<string, any> = {}
        
        // Get the collection to know which fields to expect
        const collection = collectionsData?.collections.find(c => c.name === selectedCollection)
        if (!collection) {
            toast({
                title: 'Error',
                description: 'Collection not found',
                variant: 'destructive',
            })
            return
        }
        
        // Create a set of valid field names for quick lookup
        const validFieldNames = new Set(
            collection.fields
                .map(f => f.name)
                .filter(name => name !== 'id' && name !== 'created' && name !== 'updated')
        )
        
        // Only process fields that exist in the collection definition
        collection.fields.forEach(field => {
            // Skip system fields (id, created, updated) - they're auto-generated
            if (field.name === 'id' || field.name === 'created' || field.name === 'updated') {
                return
            }
            
            // Only include if the field exists in the form data (user entered it)
            // This prevents sending fields that were deleted from the collection
            if (!(field.name in recordFormData)) {
                // Skip if not in form data and not required
                if (!field.required) {
                    return
                }
            }
            
            const value = recordFormData[field.name]
            
            // Skip empty values for optional fields (don't send them at all)
            // Only include if it has a value OR if it's required
            const hasValue = value !== null && value !== undefined && value !== ''
            
            if (hasValue) {
                // Convert types appropriately
                if (field.type === 'number' || field.type === 'integer') {
                    const numValue = Number(value)
                    if (!isNaN(numValue)) {
                        recordData[field.name] = numValue
                    } else {
                        // Invalid number - skip for optional fields, include for required (validation will catch it)
                        if (field.required) {
                            recordData[field.name] = value
                        }
                    }
                } else if (field.type === 'boolean') {
                    // Convert string "true"/"false" to boolean
                    // Skip if value is 'unset' (optional field not set)
                    if (value === 'unset') {
                        // Don't include in recordData for optional fields
                        return
                    }
                    if (typeof value === 'string') {
                        recordData[field.name] = value === 'true' || value === '1'
                    } else {
                        recordData[field.name] = Boolean(value)
                    }
                } else if (field.type === 'date' || field.type === 'datetime') {
                    // Try to parse date string, or use as-is if already a Date
                    try {
                        recordData[field.name] = value instanceof Date ? value : new Date(value)
                    } catch {
                        // Invalid date - skip for optional fields
                        if (field.required) {
                            recordData[field.name] = value
                        }
                    }
                } else if (field.type === 'json' || field.type === 'jsonb') {
                    // Try to parse JSON if it's a string
                    if (typeof value === 'string' && value.trim() !== '') {
                        try {
                            recordData[field.name] = JSON.parse(value)
                        } catch {
                            // Invalid JSON - skip for optional fields, include for required (validation will catch it)
                            if (field.required) {
                                recordData[field.name] = value
                            }
                        }
                    } else if (typeof value === 'object' || Array.isArray(value)) {
                        // Already an object/array
                        recordData[field.name] = value
                    }
                    // Empty string for JSON field - skip it (optional fields don't need to be sent)
                } else {
                    // String, text, and other types
                    recordData[field.name] = value
                }
            } else if (field.required) {
                // Required field is missing - send null so validation can catch it
                recordData[field.name] = null
            }
            // If field is optional and has no value, don't include it in recordData
        })
        
        // Filter out any fields that don't exist in the collection (safety check)
        const filteredRecordData: Record<string, any> = {}
        for (const [key, value] of Object.entries(recordData)) {
            if (validFieldNames.has(key)) {
                filteredRecordData[key] = value
            }
        }

        try {
            await createRecord.mutateAsync(filteredRecordData)
            toast({
                title: 'Success',
                description: 'Record created successfully',
            })
            setShowCreateRecord(false)
            setRecordFormData({})
        } catch (error: any) {
            const errorMessage = error.response?.data?.error || error.message || 'Failed to create record'
            const errorDetails = error.response?.data?.details
            const description = errorDetails 
                ? `${errorMessage}\n${JSON.stringify(errorDetails, null, 2)}`
                : errorMessage
            
            toast({
                title: 'Error',
                description,
                variant: 'destructive',
            })
            console.error('Failed to create record:', error.response?.data || error)
        }
    }

    const handleDeleteCollection = async (name: string) => {
        if (!confirm(`Are you sure you want to delete collection "${name}"? This will also delete all records.`)) {
            return
        }

        try {
            await deleteCollection.mutateAsync(name)
            toast({
                title: 'Success',
                description: 'Collection deleted successfully',
            })
            if (selectedCollection === name) {
                setSelectedCollection(null)
            }
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete collection',
                variant: 'destructive',
            })
        }
    }

    const handleDeleteRecord = async (recordId: string) => {
        if (!confirm('Are you sure you want to delete this record?')) {
            return
        }

        try {
            await deleteRecord.mutateAsync(recordId)
            toast({
                title: 'Success',
                description: 'Record deleted successfully',
            })
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete record',
                variant: 'destructive',
            })
        }
    }

    // Use selectedCollectionDetails if available, otherwise fall back to collectionsData
    const selectedCollectionData = selectedCollectionDetails || collectionsData?.collections.find(c => c.name === selectedCollection)

    return (
        <div className="container mx-auto p-6 space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-2">
                        <Database className="h-8 w-8" />
                        Collections
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Manage collections and their fields dynamically
                    </p>
                </div>
                <Button onClick={() => setShowCreateCollection(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Collection
                </Button>
            </div>

            {/* Create Collection Dialog */}
            <Dialog open={showCreateCollection} onOpenChange={setShowCreateCollection}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Create Collection</DialogTitle>
                        <DialogDescription>
                            Create a new collection with custom fields
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateCollection} className="space-y-4">
                        <div>
                            <Label htmlFor="name">Collection Name *</Label>
                            <Input
                                id="name"
                                name="name"
                                required
                                placeholder="my-collection"
                                title="Lowercase letters, numbers, hyphens, and underscores only"
                            />
                        </div>
                        <div>
                            <Label htmlFor="label">Label (optional)</Label>
                            <Input
                                id="label"
                                name="label"
                                placeholder="My Collection"
                            />
                        </div>
                        <div>
                            <Label htmlFor="description">Description (optional)</Label>
                            <Textarea
                                id="description"
                                name="description"
                                placeholder="Collection description"
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setShowCreateCollection(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={createCollection.isPending}>
                                {createCollection.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Create
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <div className="grid grid-cols-3 gap-6">
                {/* Collections List */}
                <Card className="col-span-1">
                    <CardHeader>
                        <CardTitle>Collections</CardTitle>
                        <CardDescription>Select a collection to manage</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {collectionsLoading ? (
                            <div className="flex justify-center p-4">
                                <Loader2 className="h-6 w-6 animate-spin" />
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {collectionsData?.collections.map((collection) => (
                                    <div
                                        key={collection.name}
                                        className={`p-3 border rounded cursor-pointer hover:bg-muted transition-colors ${
                                            selectedCollection === collection.name ? 'bg-primary/10 border-primary' : ''
                                        }`}
                                        onClick={() => {
                                            setSelectedCollection(collection.name)
                                        }}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div className="flex-1">
                                                <h3 className="font-semibold">{collection.label || collection.name}</h3>
                                                {collection.description && (
                                                    <p className="text-sm text-muted-foreground mt-1">{collection.description}</p>
                                                )}
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {collection.fields.length} field(s)
                                                </p>
                                            </div>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleEditCollection(collection)
                                                    }}
                                                >
                                                    <Settings className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleDeleteCollection(collection.name)
                                                    }}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {collectionsData?.collections.length === 0 && (
                                    <p className="text-center text-muted-foreground p-4">
                                        No collections found. Create one to get started.
                                    </p>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Collection Details and Records */}
                <Card className="col-span-2">
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle>
                                    {selectedCollection ? selectedCollectionData?.label || selectedCollection : 'Select a Collection'}
                                </CardTitle>
                                <CardDescription>
                                    {selectedCollection ? 'Manage fields and records' : 'Select a collection from the left'}
                                </CardDescription>
                            </div>
                            {selectedCollection && (
                                <div className="flex gap-2">
                                    <Button onClick={() => setShowAddField(true)} size="sm" variant="outline">
                                        <Plus className="mr-2 h-4 w-4" />
                                        Add Field
                                    </Button>
                                    <Button onClick={() => setShowCreateRecord(true)} size="sm">
                                        <Plus className="mr-2 h-4 w-4" />
                                        Add Record
                                    </Button>
                                </div>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent>
                        {!selectedCollection ? (
                            <p className="text-center text-muted-foreground p-8">
                                Select a collection from the left to view and manage its fields and records
                            </p>
                        ) : (
                            <Tabs defaultValue="fields" className="w-full">
                                <TabsList>
                                    <TabsTrigger value="fields">Fields</TabsTrigger>
                                    <TabsTrigger value="records">Records</TabsTrigger>
                                    <TabsTrigger value="forms">Forms</TabsTrigger>
                                </TabsList>
                                
                                <TabsContent value="fields" className="space-y-4">
                                    <div>
                                        <h3 className="font-semibold mb-3">Collection Fields</h3>
                                        {selectedCollectionData?.fields && selectedCollectionData.fields.length > 0 ? (
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Name</TableHead>
                                                        <TableHead>Type</TableHead>
                                                        <TableHead>Required</TableHead>
                                                        <TableHead>Label</TableHead>
                                                        <TableHead>Actions</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {selectedCollectionData.fields.map((field: any) => (
                                                        <TableRow key={field.name}>
                                                            <TableCell className="font-mono">{field.name}</TableCell>
                                                            <TableCell>{field.type}</TableCell>
                                                            <TableCell>{field.required ? 'Yes' : 'No'}</TableCell>
                                                            <TableCell>{field.label || '-'}</TableCell>
                                                            <TableCell>
                                                                <div className="flex gap-1">
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        onClick={() => handleEditField(field)}
                                                                    >
                                                                        <Edit2 className="h-4 w-4" />
                                                                    </Button>
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        onClick={async () => {
                                                                            if (!confirm(`Are you sure you want to delete field "${field.name}"?`)) {
                                                                                return
                                                                            }
                                                                            try {
                                                                                await updateCollection.mutateAsync({
                                                                                    name: selectedCollection,
                                                                                    data: {
                                                                                        removeFields: [field.name],
                                                                                    },
                                                                                })
                                                                                toast({
                                                                                    title: 'Success',
                                                                                    description: 'Field deleted successfully',
                                                                                })
                                                                                await refetchCollections()
                                                                                if (selectedCollection) {
                                                                                    await refetchCollectionDetails()
                                                                                }
                                                                            } catch (error: any) {
                                                                                toast({
                                                                                    title: 'Error',
                                                                                    description: error.message || 'Failed to delete field',
                                                                                    variant: 'destructive',
                                                                                })
                                                                            }
                                                                        }}
                                                                    >
                                                                        <Trash2 className="h-4 w-4" />
                                                                    </Button>
                                                                </div>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        ) : (
                                            <p className="text-muted-foreground">No fields defined. Add a field to get started.</p>
                                        )}
                                    </div>
                                </TabsContent>
                                
                                <TabsContent value="records" className="space-y-4">
                                    {/* Records Toolbar - Search, Filter, Sort, Export */}
                                    {selectedCollection && selectedCollectionData && (
                                        <RecordsToolbar
                                            collection={selectedCollectionData}
                                            onSearch={(search: string) => {
                                                setSearchQuery(search)
                                                // Records will refetch automatically via React Query
                                            }}
                                            onFilter={(filter: any) => {
                                                setFilterOptions(filter)
                                                // Records will refetch automatically via React Query
                                            }}
                                            onSort={(sort: Array<{ field: string; direction: 'ASC' | 'DESC' }>) => {
                                                setSortOptions(sort)
                                                // Records will refetch automatically via React Query
                                            }}
                                            onGroupBy={(groupBy: string | string[] | undefined) => {
                                                setGroupBy(groupBy)
                                                // Records will refetch automatically via React Query
                                            }}
                                            onAggregations={(aggs: Array<{ field: string; type: 'sum' | 'avg' | 'count' | 'min' | 'max'; alias?: string }> | undefined) => {
                                                setAggregations(aggs || [])
                                                // Records will refetch automatically via React Query
                                            }}
                                            onExport={async (format: 'csv' | 'xlsx') => {
                                                try {
                                                    const { collectionsApi } = await import('@/features/collections/lib/collections-api')
                                                    const blob = await collectionsApi.exportRecords(selectedCollection, format)
                                                    const url = window.URL.createObjectURL(blob)
                                                    const a = document.createElement('a')
                                                    a.href = url
                                                    a.download = `${selectedCollection}.${format === 'csv' ? 'csv' : 'xlsx'}`
                                                    document.body.appendChild(a)
                                                    a.click()
                                                    window.URL.revokeObjectURL(url)
                                                    document.body.removeChild(a)
                                                    toast({
                                                        title: 'Success',
                                                        description: `Exported as ${format.toUpperCase()}`,
                                                    })
                                                } catch (error: any) {
                                                    toast({
                                                        title: 'Error',
                                                        description: error.message || 'Failed to export',
                                                        variant: 'destructive',
                                                    })
                                                }
                                            }}
                                        />
                                    )}
                                    
                                    {recordsLoading ? (
                                        <div className="flex justify-center p-4">
                                            <Loader2 className="h-6 w-6 animate-spin" />
                                        </div>
                                    ) : recordsData?.records && recordsData.records.length > 0 ? (
                                        <div className="overflow-x-auto">
                                            {groupBy ? (
                                                // Render grouped records with aggregations
                                                <div className="space-y-4">
                                                    {recordsData.records.map((group: any, groupIndex: number) => {
                                                        // Check if this is a group structure
                                                        if (group.records) {
                                                            // This is a group with records
                                                            const groupField = Array.isArray(groupBy) ? groupBy[0] : groupBy
                                                            const groupFieldLabel = selectedCollectionData?.fields.find((f: any) => f.name === groupField)?.label || groupField
                                                            const groupAggregations = group.aggregations || {}
                                                            return (
                                                                <div key={groupIndex} className="border rounded-lg">
                                                                    <div className="bg-muted px-4 py-2 font-semibold flex items-center justify-between">
                                                                        <span>
                                                                            {groupFieldLabel}: {group.groupValue === null || group.groupValue === undefined ? 'null' : String(group.groupValue)} ({group.records.length} {group.records.length === 1 ? 'record' : 'records'})
                                                                        </span>
                                                                        {Object.keys(groupAggregations).length > 0 && (
                                                                            <div className="flex gap-4 text-sm font-normal">
                                                                                {aggregations.map((agg) => {
                                                                                    const key = agg.alias || `${agg.type}_${agg.field}`
                                                                                    const value = groupAggregations[key]
                                                                                    const field = selectedCollectionData?.fields.find((f: any) => f.name === agg.field)
                                                                                    return (
                                                                                        <span key={key}>
                                                                                            {field?.label || agg.field} ({agg.type}): {value !== null && value !== undefined ? (typeof value === 'number' ? value.toFixed(2) : String(value)) : '-'}
                                                                                        </span>
                                                                                    )
                                                                                })}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                    <Table>
                                                                        <TableHeader>
                                                                            <TableRow>
                                                                                <TableHead>ID</TableHead>
                                                                                {selectedCollectionData?.fields.map((field: any) => (
                                                                                    <TableHead key={field.name}>{field.label || field.name}</TableHead>
                                                                                ))}
                                                                                <TableHead>Actions</TableHead>
                                                                            </TableRow>
                                                                        </TableHeader>
                                                                        <TableBody>
                                                                            {group.records.map((record: any) => (
                                                                                <TableRow key={record.id}>
                                                                                    <TableCell className="font-mono text-xs">{record.id}</TableCell>
                                                                                    {selectedCollectionData?.fields.map((field: any) => (
                                                                                        <TableCell key={field.name}>
                                                                                            {typeof record[field.name] === 'object' 
                                                                                                ? JSON.stringify(record[field.name])
                                                                                                : String(record[field.name] || '-')}
                                                                                        </TableCell>
                                                                                    ))}
                                                                                    <TableCell>
                                                                                        <Button
                                                                                            variant="ghost"
                                                                                            size="sm"
                                                                                            onClick={() => handleDeleteRecord(record.id)}
                                                                                        >
                                                                                            <Trash2 className="h-4 w-4" />
                                                                                        </Button>
                                                                                    </TableCell>
                                                                                </TableRow>
                                                                            ))}
                                                                        </TableBody>
                                                                    </Table>
                                                                </div>
                                                            )
                                                        } else if (group.groups) {
                                                            // This is a nested group structure
                                                            return (
                                                                <div key={groupIndex} className="space-y-2">
                                                                    {group.groups.map((subGroup: any, subIndex: number) => {
                                                                        const subGroupAggregations = subGroup.aggregations || {}
                                                                        return (
                                                                            <div key={subIndex} className="border rounded-lg ml-4">
                                                                                <div className="bg-muted px-4 py-2 font-semibold flex items-center justify-between">
                                                                                    <span>
                                                                                        {subGroup.groupValue === null || subGroup.groupValue === undefined ? 'null' : String(subGroup.groupValue)} ({subGroup.records.length} {subGroup.records.length === 1 ? 'record' : 'records'})
                                                                                    </span>
                                                                                    {Object.keys(subGroupAggregations).length > 0 && (
                                                                                        <div className="flex gap-4 text-sm font-normal">
                                                                                            {aggregations.map((agg) => {
                                                                                                const key = agg.alias || `${agg.type}_${agg.field}`
                                                                                                const value = subGroupAggregations[key]
                                                                                                const field = selectedCollectionData?.fields.find((f: any) => f.name === agg.field)
                                                                                                return (
                                                                                                    <span key={key}>
                                                                                                        {field?.label || agg.field} ({agg.type}): {value !== null && value !== undefined ? (typeof value === 'number' ? value.toFixed(2) : String(value)) : '-'}
                                                                                                    </span>
                                                                                                )
                                                                                            })}
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                                <Table>
                                                                                    <TableHeader>
                                                                                        <TableRow>
                                                                                            <TableHead>ID</TableHead>
                                                                                            {selectedCollectionData?.fields.map((field: any) => (
                                                                                                <TableHead key={field.name}>{field.label || field.name}</TableHead>
                                                                                            ))}
                                                                                            <TableHead>Actions</TableHead>
                                                                                        </TableRow>
                                                                                    </TableHeader>
                                                                                    <TableBody>
                                                                                        {subGroup.records.map((record: any) => (
                                                                                            <TableRow key={record.id}>
                                                                                                <TableCell className="font-mono text-xs">{record.id}</TableCell>
                                                                                                {selectedCollectionData?.fields.map((field: any) => (
                                                                                                    <TableCell key={field.name}>
                                                                                                        {typeof record[field.name] === 'object' 
                                                                                                            ? JSON.stringify(record[field.name])
                                                                                                            : String(record[field.name] || '-')}
                                                                                                    </TableCell>
                                                                                                ))}
                                                                                                <TableCell>
                                                                                                    <Button
                                                                                                        variant="ghost"
                                                                                                        size="sm"
                                                                                                        onClick={() => handleDeleteRecord(record.id)}
                                                                                                    >
                                                                                                        <Trash2 className="h-4 w-4" />
                                                                                                    </Button>
                                                                                                </TableCell>
                                                                                            </TableRow>
                                                                                        ))}
                                                                                    </TableBody>
                                                                                </Table>
                                                                            </div>
                                                                        )
                                                                    })}
                                                                </div>
                                                            )
                                                        } else {
                                                            // Fallback: treat as regular record
                                                            return (
                                                                <TableRow key={group.id || groupIndex}>
                                                                    <TableCell className="font-mono text-xs">{group.id}</TableCell>
                                                                    {selectedCollectionData?.fields.map((field: any) => (
                                                                        <TableCell key={field.name}>
                                                                            {typeof group[field.name] === 'object' 
                                                                                ? JSON.stringify(group[field.name])
                                                                                : String(group[field.name] || '-')}
                                                                        </TableCell>
                                                                    ))}
                                                                    <TableCell>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            onClick={() => handleDeleteRecord(group.id)}
                                                                        >
                                                                            <Trash2 className="h-4 w-4" />
                                                                        </Button>
                                                                    </TableCell>
                                                                </TableRow>
                                                            )
                                                        }
                                                    })}
                                                </div>
                                            ) : (
                                                // Render regular table with aggregations footer
                                                <Table>
                                                    <TableHeader>
                                                        <TableRow>
                                                            <TableHead>ID</TableHead>
                                                            {selectedCollectionData?.fields.map((field: any) => (
                                                                <TableHead key={field.name}>{field.label || field.name}</TableHead>
                                                            ))}
                                                            <TableHead>Actions</TableHead>
                                                        </TableRow>
                                                    </TableHeader>
                                                    <TableBody>
                                                        {recordsData.records.map((record) => (
                                                            <TableRow key={record.id}>
                                                                <TableCell className="font-mono text-xs">{record.id}</TableCell>
                                                                {selectedCollectionData?.fields.map((field: any) => (
                                                                    <TableCell key={field.name}>
                                                                        {typeof record[field.name] === 'object' 
                                                                            ? JSON.stringify(record[field.name])
                                                                            : String(record[field.name] || '-')}
                                                                    </TableCell>
                                                                ))}
                                                                <TableCell>
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        onClick={() => handleDeleteRecord(record.id)}
                                                                    >
                                                                        <Trash2 className="h-4 w-4" />
                                                                    </Button>
                                                                </TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </TableBody>
                                                    {recordsData.aggregations && Object.keys(recordsData.aggregations).length > 0 && (
                                                        <tfoot>
                                                            <TableRow className="bg-muted font-semibold">
                                                                <TableCell colSpan={selectedCollectionData?.fields.length ? selectedCollectionData.fields.length + 2 : 2}>
                                                                    <div className="flex gap-4">
                                                                        {aggregations.map((agg) => {
                                                                            const key = agg.alias || `${agg.type}_${agg.field}`
                                                                            const value = recordsData.aggregations?.[key]
                                                                            const field = selectedCollectionData?.fields.find((f: any) => f.name === agg.field)
                                                                            return (
                                                                                <span key={key}>
                                                                                    {field?.label || agg.field} ({agg.type}): {value !== null && value !== undefined ? (typeof value === 'number' ? value.toFixed(2) : String(value)) : '-'}
                                                                                </span>
                                                                            )
                                                                        })}
                                                                    </div>
                                                                </TableCell>
                                                            </TableRow>
                                                        </tfoot>
                                                    )}
                                                </Table>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="text-center text-muted-foreground p-4">
                                            No records found. Create one to get started.
                                        </p>
                                    )}
                                </TabsContent>
                                
                                <TabsContent value="forms" className="space-y-4">
                                    {selectedCollection && selectedCollectionData ? (
                                        <FormsTab
                                            collectionName={selectedCollection}
                                            collectionData={selectedCollectionData}
                                        />
                                    ) : (
                                        <p className="text-muted-foreground">Please select a collection to manage forms.</p>
                                    )}
                                </TabsContent>
                            </Tabs>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Add Field Dialog */}
            <Dialog open={showAddField} onOpenChange={(open) => {
                setShowAddField(open)
                if (!open) {
                    setFieldFormData({
                        fieldName: '',
                        fieldType: 'string',
                        fieldLabel: '',
                        required: 'false',
                        targetCollection: '',
                        foreignKey: '',
                        sourceKey: '',
                        relationType: 'many-to-many',
                        formula: '',
                        formulaType: 'text',
                        isDropdown: 'false',
                        dropdownSource: 'manual',
                        dropdownCollection: '',
                        dropdownLabelField: '',
                        dropdownValueField: 'id',
                        dropdownOptions: '',
                        fieldFormat: '',
                    })
                }
            }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add Field to Collection</DialogTitle>
                        <DialogDescription>
                            Add a new field to {selectedCollection}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAddField} className="space-y-4">
                        <div>
                            <Label htmlFor="fieldName">Field Name *</Label>
                            <Input
                                id="fieldName"
                                value={fieldFormData.fieldName}
                                onChange={(e) => setFieldFormData({ ...fieldFormData, fieldName: e.target.value })}
                                required
                                placeholder="fieldName"
                                title="Lowercase letters, numbers, hyphens, and underscores only"
                            />
                        </div>
                        <div>
                            <Label htmlFor="fieldType">Field Type *</Label>
                            <Select 
                                value={fieldFormData.fieldType}
                                onValueChange={(value) => setFieldFormData({ ...fieldFormData, fieldType: value })}
                                required
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    {/* Basic Types */}
                                    <SelectItem value="string">String</SelectItem>
                                    <SelectItem value="text">Text</SelectItem>
                                    <SelectItem value="number">Number</SelectItem>
                                    <SelectItem value="integer">Integer</SelectItem>
                                    <SelectItem value="boolean">Boolean</SelectItem>
                                    <SelectItem value="date">Date</SelectItem>
                                    <SelectItem value="datetime">DateTime</SelectItem>
                                    <SelectItem value="json">JSON</SelectItem>
                                    <SelectItem value="array">Array</SelectItem>
                                    
                                    {/* Relationship Types */}
                                    <SelectItem value="linkRow">Link Row (Relationship)</SelectItem>
                                    <SelectItem value="belongsTo">Belongs To (Foreign Key)</SelectItem>
                                    <SelectItem value="hasMany">Has Many</SelectItem>
                                    <SelectItem value="hasOne">Has One</SelectItem>
                                    
                                    {/* Calculated Types */}
                                    <SelectItem value="formula">Formula (Calculated)</SelectItem>
                                    
                                    {/* Auto-Timestamp Types */}
                                    <SelectItem value="createdOn">Created On (Auto)</SelectItem>
                                    <SelectItem value="lastModified">Last Modified (Auto)</SelectItem>
                                    
                                    {/* User Tracking Types */}
                                    <SelectItem value="createdBy">Created By (Auto)</SelectItem>
                                    <SelectItem value="lastModifiedBy">Last Modified By (Auto)</SelectItem>
                                </SelectContent>
                            </Select>
                            
                            {/* Link Row field configuration */}
                            {fieldFormData.fieldType === 'linkRow' && (
                                <div className="space-y-4 pt-4 border-t mt-4">
                                    <div>
                                        <Label htmlFor="targetCollection">Target Collection *</Label>
                                        <Select
                                            value={fieldFormData.targetCollection}
                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, targetCollection: value })}
                                            required
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select target collection" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {collectionsData?.collections
                                                    .filter(c => c.name && c.name !== selectedCollection)
                                                    .map((collection) => (
                                                        <SelectItem key={collection.name} value={collection.name}>
                                                            {collection.label || collection.name}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            The collection this field links to
                                        </p>
                                    </div>
                                    <div>
                                        <Label htmlFor="relationType">Relation Type</Label>
                                        <Select
                                            value={fieldFormData.relationType || 'many-to-many'}
                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, relationType: value })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="many-to-many">Many-to-Many</SelectItem>
                                                <SelectItem value="one-to-many">One-to-Many</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            Many-to-Many: Multiple records can link to multiple records. One-to-Many: One record links to many records.
                                        </p>
                                    </div>
                                </div>
                            )}
                            
                            {/* Formula field configuration */}
                            {fieldFormData.fieldType === 'formula' && (
                                <div className="space-y-4 pt-4 border-t mt-4">
                                    <div>
                                        <Label htmlFor="formula">Formula Expression *</Label>
                                        <Textarea
                                            id="formula"
                                            value={fieldFormData.formula || ''}
                                            onChange={(e) => setFieldFormData({ ...fieldFormData, formula: e.target.value })}
                                            placeholder='e.g., CONCAT(firstName, " ", lastName) or price * quantity'
                                            required
                                            rows={3}
                                        />
                                        <p className="text-xs text-muted-foreground mt-1">
                                            Use field names directly (e.g., fieldName) or reference with {`{fieldName}`}. Supports functions like CONCAT, SUM, AVG, etc.
                                        </p>
                                    </div>
                                    <div>
                                        <Label htmlFor="formulaType">Result Type</Label>
                                        <Select
                                            value={fieldFormData.formulaType || 'text'}
                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, formulaType: value })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="text">Text</SelectItem>
                                                <SelectItem value="number">Number</SelectItem>
                                                <SelectItem value="boolean">Boolean</SelectItem>
                                                <SelectItem value="date">Date</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            The data type of the formula result
                                        </p>
                                    </div>
                                </div>
                            )}
                            
                            {/* Auto-field info messages */}
                            {['createdOn', 'lastModified', 'createdBy', 'lastModifiedBy'].includes(fieldFormData.fieldType) && (
                                <div className="pt-4 border-t mt-4">
                                    <div className="bg-muted p-3 rounded-md">
                                        <p className="text-sm text-muted-foreground">
                                            {fieldFormData.fieldType === 'createdOn' && 'This field will automatically be set to the current date/time when a record is created.'}
                                            {fieldFormData.fieldType === 'lastModified' && 'This field will automatically be updated to the current date/time whenever a record is modified.'}
                                            {fieldFormData.fieldType === 'createdBy' && 'This field will automatically be set to the current user ID when a record is created.'}
                                            {fieldFormData.fieldType === 'lastModifiedBy' && 'This field will automatically be updated to the current user ID whenever a record is modified.'}
                                        </p>
                                    </div>
                                </div>
                            )}
                            
                            {/* Relation field configuration */}
                            {['belongsTo', 'hasMany', 'hasOne'].includes(fieldFormData.fieldType) && (
                                <div className="space-y-4 pt-4 border-t mt-4">
                                    <div>
                                        <Label htmlFor="targetCollection">Target Collection *</Label>
                                        <Select
                                            value={fieldFormData.targetCollection}
                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, targetCollection: value })}
                                            required
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select target collection" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {collectionsData?.collections
                                                    .filter(c => c.name && c.name !== selectedCollection)
                                                    .map((collection) => (
                                                        <SelectItem key={collection.name} value={collection.name}>
                                                            {collection.label || collection.name}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            The collection this field relates to
                                        </p>
                                    </div>
                                    
                                    <div>
                                        <Label htmlFor="foreignKey">Foreign Key (optional)</Label>
                                        <Input
                                            id="foreignKey"
                                            value={fieldFormData.foreignKey}
                                            onChange={(e) => setFieldFormData({ ...fieldFormData, foreignKey: e.target.value })}
                                            placeholder={fieldFormData.fieldType === 'belongsTo' ? `${fieldFormData.fieldName}Id` : 'Auto-generated if empty'}
                                        />
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {fieldFormData.fieldType === 'belongsTo' 
                                                ? 'Column name storing the foreign key (defaults to fieldName + "Id")'
                                                : 'Column name in target collection (defaults to collection name + "Id")'}
                                        </p>
                                    </div>
                                    
                                    {fieldFormData.fieldType !== 'belongsTo' && (
                                        <div>
                                            <Label htmlFor="sourceKey">Source Key (optional)</Label>
                                            <Input
                                                id="sourceKey"
                                                value={fieldFormData.sourceKey}
                                                onChange={(e) => setFieldFormData({ ...fieldFormData, sourceKey: e.target.value })}
                                                placeholder="id"
                                            />
                                            <p className="text-xs text-muted-foreground mt-1">
                                                Primary key field in this collection (defaults to "id")
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                            
                            {/* Dropdown configuration for string fields */}
                            {fieldFormData.fieldType === 'string' && (
                                <div className="space-y-4 pt-4 border-t mt-4">
                                    <div>
                                        <Label htmlFor="isDropdown">Use Dropdown</Label>
                                        <Select
                                            value={fieldFormData.isDropdown}
                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, isDropdown: value })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="false">No</SelectItem>
                                                <SelectItem value="true">Yes</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            Use a dropdown populated from another collection
                                        </p>
                                    </div>
                                    
                                    {fieldFormData.isDropdown === 'true' && (
                                        <>
                                            <div>
                                                <Label htmlFor="dropdownSource">Dropdown Source</Label>
                                                <Select
                                                    value={fieldFormData.dropdownSource || 'manual'}
                                                    onValueChange={(value) => setFieldFormData({ ...fieldFormData, dropdownSource: value })}
                                                >
                                                    <SelectTrigger>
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
                                            
                                            {fieldFormData.dropdownSource === 'collection' ? (
                                                <>
                                                    <div>
                                                        <Label htmlFor="dropdownCollection">Source Collection *</Label>
                                                        <Select
                                                            value={fieldFormData.dropdownCollection}
                                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, dropdownCollection: value })}
                                                            required
                                                        >
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Select source collection" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {collectionsData?.collections
                                                                    .filter(c => c.name !== selectedCollection)
                                                                    .map((collection) => (
                                                                        <SelectItem key={collection.name} value={collection.name}>
                                                                            {collection.label || collection.name}
                                                                        </SelectItem>
                                                                    ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <p className="text-xs text-muted-foreground mt-1">
                                                            Collection to use for dropdown options
                                                        </p>
                                                    </div>
                                                    
                                                    {fieldFormData.dropdownCollection && (
                                                        <>
                                                            <div>
                                                                <Label htmlFor="dropdownLabelField">Label Field *</Label>
                                                                <Select
                                                                    value={fieldFormData.dropdownLabelField}
                                                                    onValueChange={(value) => setFieldFormData({ ...fieldFormData, dropdownLabelField: value })}
                                                                    required
                                                                >
                                                                    <SelectTrigger>
                                                                        <SelectValue placeholder="Select field to display" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {(() => {
                                                                            const sourceCollection = collectionsData?.collections.find(c => c.name === fieldFormData.dropdownCollection)
                                                                            return sourceCollection?.fields
                                                                                ?.filter((f: any) => f.name && (f.type === 'string' || f.type === 'text'))
                                                                                .map((field: any) => (
                                                                                    <SelectItem key={field.name} value={field.name}>
                                                                                        {field.label || field.name}
                                                                                    </SelectItem>
                                                                                ))
                                                                        })()}
                                                                    </SelectContent>
                                                                </Select>
                                                                <p className="text-xs text-muted-foreground mt-1">
                                                                    Field to display as the label in the dropdown
                                                                </p>
                                                            </div>
                                                            
                                                            <div>
                                                                <Label htmlFor="dropdownValueField">Value Field</Label>
                                                                <Select
                                                                    value={fieldFormData.dropdownValueField}
                                                                    onValueChange={(value) => setFieldFormData({ ...fieldFormData, dropdownValueField: value })}
                                                                >
                                                                    <SelectTrigger>
                                                                        <SelectValue />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {(() => {
                                                                            const sourceCollection = collectionsData?.collections.find(c => c.name === fieldFormData.dropdownCollection)
                                                                            return sourceCollection?.fields
                                                                                ?.filter((f: any) => f.name)
                                                                                .map((field: any) => (
                                                                                    <SelectItem key={field.name} value={field.name}>
                                                                                        {field.label || field.name}
                                                                                    </SelectItem>
                                                                                ))
                                                                        })()}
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
                                                        value={fieldFormData.dropdownOptions || ''}
                                                        onChange={(e) => setFieldFormData({ ...fieldFormData, dropdownOptions: e.target.value })}
                                                        placeholder='[{"label": "Option 1", "value": "opt1"}, {"label": "Option 2", "value": "opt2"}]'
                                                        rows={6}
                                                        className="font-mono text-sm"
                                                    />
                                                    <p className="text-xs text-muted-foreground mt-1">
                                                        Enter options as JSON array. Each option must have "label" and "value" properties.
                                                    </p>
                                                    {fieldFormData.dropdownOptions && (() => {
                                                        try {
                                                            const parsed = JSON.parse(fieldFormData.dropdownOptions)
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
                                        </>
                                    )}
                                    
                                    {/* Field Format configuration for string fields */}
                                    {fieldFormData.fieldType === 'string' && fieldFormData.isDropdown !== 'true' && (
                                        <div className="pt-4 border-t mt-4">
                                            <div>
                                                <Label htmlFor="fieldFormat">Field Format (optional)</Label>
                                                <Select
                                                    value={fieldFormData.fieldFormat || 'none'}
                                                    onValueChange={(value) => setFieldFormData({ ...fieldFormData, fieldFormat: value === 'none' ? '' : value })}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select format" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="none">None (Plain Text)</SelectItem>
                                                        <SelectItem value="phone">Phone Number</SelectItem>
                                                        <SelectItem value="email">Email Address</SelectItem>
                                                        <SelectItem value="url">URL</SelectItem>
                                                        <SelectItem value="currency">Currency</SelectItem>
                                                        <SelectItem value="number">Number</SelectItem>
                                                        <SelectItem value="integer">Integer</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    Select a format to enable validation and proper display
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        <div>
                            <Label htmlFor="fieldLabel">Label (optional)</Label>
                            <Input
                                id="fieldLabel"
                                value={fieldFormData.fieldLabel}
                                onChange={(e) => setFieldFormData({ ...fieldFormData, fieldLabel: e.target.value })}
                                placeholder="Field Label"
                            />
                        </div>
                        <div>
                            <Label htmlFor="required">Required</Label>
                            <Select 
                                value={fieldFormData.required}
                                onValueChange={(value) => setFieldFormData({ ...fieldFormData, required: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="false">No</SelectItem>
                                    <SelectItem value="true">Yes</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setShowAddField(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={updateCollection.isPending}>
                                {updateCollection.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Add Field
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit Field Dialog */}
            <Dialog open={showEditField} onOpenChange={(open) => {
                setShowEditField(open)
                if (!open) {
                    setEditingField(null)
                    setFieldFormData({
                        fieldName: '',
                        fieldType: 'string',
                        fieldLabel: '',
                        required: 'false',
                        targetCollection: '',
                        foreignKey: '',
                        sourceKey: '',
                        relationType: 'many-to-many',
                        formula: '',
                        formulaType: 'text',
                        isDropdown: 'false',
                        dropdownSource: 'manual',
                        dropdownCollection: '',
                        dropdownLabelField: '',
                        dropdownValueField: 'id',
                        dropdownOptions: '',
                        fieldFormat: '',
                    })
                }
            }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Field</DialogTitle>
                        <DialogDescription>
                            Update field properties in {selectedCollection}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleUpdateField} className="space-y-4">
                        <div>
                            <Label htmlFor="edit-fieldName">Field Name</Label>
                            <Input
                                id="edit-fieldName"
                                value={fieldFormData.fieldName}
                                disabled
                                className="bg-muted"
                            />
                            <p className="text-xs text-muted-foreground mt-1">Field name cannot be changed</p>
                        </div>
                        <div>
                            <Label htmlFor="edit-fieldType">Field Type *</Label>
                            <Select 
                                value={fieldFormData.fieldType}
                                onValueChange={(value) => setFieldFormData({ ...fieldFormData, fieldType: value })}
                                required
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    {/* Basic Types */}
                                    <SelectItem value="string">String</SelectItem>
                                    <SelectItem value="text">Text</SelectItem>
                                    <SelectItem value="number">Number</SelectItem>
                                    <SelectItem value="integer">Integer</SelectItem>
                                    <SelectItem value="boolean">Boolean</SelectItem>
                                    <SelectItem value="date">Date</SelectItem>
                                    <SelectItem value="datetime">DateTime</SelectItem>
                                    <SelectItem value="json">JSON</SelectItem>
                                    <SelectItem value="array">Array</SelectItem>
                                    
                                    {/* Relationship Types */}
                                    <SelectItem value="linkRow">Link Row (Relationship)</SelectItem>
                                    <SelectItem value="belongsTo">Belongs To (Foreign Key)</SelectItem>
                                    <SelectItem value="hasMany">Has Many</SelectItem>
                                    <SelectItem value="hasOne">Has One</SelectItem>
                                    
                                    {/* Calculated Types */}
                                    <SelectItem value="formula">Formula (Calculated)</SelectItem>
                                    
                                    {/* Auto-Timestamp Types */}
                                    <SelectItem value="createdOn">Created On (Auto)</SelectItem>
                                    <SelectItem value="lastModified">Last Modified (Auto)</SelectItem>
                                    
                                    {/* User Tracking Types */}
                                    <SelectItem value="createdBy">Created By (Auto)</SelectItem>
                                    <SelectItem value="lastModifiedBy">Last Modified By (Auto)</SelectItem>
                                </SelectContent>
                            </Select>
                            
                            {/* Link Row field configuration */}
                            {fieldFormData.fieldType === 'linkRow' && (
                                <div className="space-y-4 pt-4 border-t mt-4">
                                    <div>
                                        <Label htmlFor="targetCollection">Target Collection *</Label>
                                        <Select
                                            value={fieldFormData.targetCollection}
                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, targetCollection: value })}
                                            required
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select target collection" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {collectionsData?.collections
                                                    .filter(c => c.name && c.name !== selectedCollection)
                                                    .map((collection) => (
                                                        <SelectItem key={collection.name} value={collection.name}>
                                                            {collection.label || collection.name}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            The collection this field links to
                                        </p>
                                    </div>
                                    <div>
                                        <Label htmlFor="relationType">Relation Type</Label>
                                        <Select
                                            value={fieldFormData.relationType || 'many-to-many'}
                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, relationType: value })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="many-to-many">Many-to-Many</SelectItem>
                                                <SelectItem value="one-to-many">One-to-Many</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            Many-to-Many: Multiple records can link to multiple records. One-to-Many: One record links to many records.
                                        </p>
                                    </div>
                                </div>
                            )}
                            
                            {/* Formula field configuration */}
                            {fieldFormData.fieldType === 'formula' && (
                                <div className="space-y-4 pt-4 border-t mt-4">
                                    <div>
                                        <Label htmlFor="formula">Formula Expression *</Label>
                                        <Textarea
                                            id="formula"
                                            value={fieldFormData.formula || ''}
                                            onChange={(e) => setFieldFormData({ ...fieldFormData, formula: e.target.value })}
                                            placeholder='e.g., CONCAT(firstName, " ", lastName) or price * quantity'
                                            required
                                            rows={3}
                                        />
                                        <p className="text-xs text-muted-foreground mt-1">
                                            Use field names directly (e.g., fieldName) or reference with {`{fieldName}`}. Supports functions like CONCAT, SUM, AVG, etc.
                                        </p>
                                    </div>
                                    <div>
                                        <Label htmlFor="formulaType">Result Type</Label>
                                        <Select
                                            value={fieldFormData.formulaType || 'text'}
                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, formulaType: value })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="text">Text</SelectItem>
                                                <SelectItem value="number">Number</SelectItem>
                                                <SelectItem value="boolean">Boolean</SelectItem>
                                                <SelectItem value="date">Date</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            The data type of the formula result
                                        </p>
                                    </div>
                                </div>
                            )}
                            
                            {/* Auto-field info messages */}
                            {['createdOn', 'lastModified', 'createdBy', 'lastModifiedBy'].includes(fieldFormData.fieldType) && (
                                <div className="pt-4 border-t mt-4">
                                    <div className="bg-muted p-3 rounded-md">
                                        <p className="text-sm text-muted-foreground">
                                            {fieldFormData.fieldType === 'createdOn' && 'This field will automatically be set to the current date/time when a record is created.'}
                                            {fieldFormData.fieldType === 'lastModified' && 'This field will automatically be updated to the current date/time whenever a record is modified.'}
                                            {fieldFormData.fieldType === 'createdBy' && 'This field will automatically be set to the current user ID when a record is created.'}
                                            {fieldFormData.fieldType === 'lastModifiedBy' && 'This field will automatically be updated to the current user ID whenever a record is modified.'}
                                        </p>
                                    </div>
                                </div>
                            )}
                            
                            {/* Relation field configuration */}
                            {['belongsTo', 'hasMany', 'hasOne'].includes(fieldFormData.fieldType) && (
                                <div className="space-y-4 pt-4 border-t mt-4">
                                    <div>
                                        <Label htmlFor="edit-targetCollection">Target Collection *</Label>
                                        <Select
                                            value={fieldFormData.targetCollection}
                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, targetCollection: value })}
                                            required
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select target collection" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {collectionsData?.collections
                                                    .filter(c => c.name && c.name !== selectedCollection)
                                                    .map((collection) => (
                                                        <SelectItem key={collection.name} value={collection.name}>
                                                            {collection.label || collection.name}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            The collection this field relates to
                                        </p>
                                    </div>
                                    
                                    <div>
                                        <Label htmlFor="edit-foreignKey">Foreign Key (optional)</Label>
                                        <Input
                                            id="edit-foreignKey"
                                            value={fieldFormData.foreignKey}
                                            onChange={(e) => setFieldFormData({ ...fieldFormData, foreignKey: e.target.value })}
                                            placeholder={fieldFormData.fieldType === 'belongsTo' ? `${fieldFormData.fieldName}Id` : 'Auto-generated if empty'}
                                        />
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {fieldFormData.fieldType === 'belongsTo' 
                                                ? 'Column name storing the foreign key (defaults to fieldName + "Id")'
                                                : 'Column name in target collection (defaults to collection name + "Id")'}
                                        </p>
                                    </div>
                                    
                                    {fieldFormData.fieldType !== 'belongsTo' && (
                                        <div>
                                            <Label htmlFor="edit-sourceKey">Source Key (optional)</Label>
                                            <Input
                                                id="edit-sourceKey"
                                                value={fieldFormData.sourceKey}
                                                onChange={(e) => setFieldFormData({ ...fieldFormData, sourceKey: e.target.value })}
                                                placeholder="id"
                                            />
                                            <p className="text-xs text-muted-foreground mt-1">
                                                Primary key field in this collection (defaults to "id")
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                            
                            {/* Dropdown configuration for string fields */}
                            {fieldFormData.fieldType === 'string' && (
                                <div className="space-y-4 pt-4 border-t mt-4">
                                    <div>
                                        <Label htmlFor="edit-isDropdown">Use Dropdown</Label>
                                        <Select
                                            value={fieldFormData.isDropdown}
                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, isDropdown: value })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="false">No</SelectItem>
                                                <SelectItem value="true">Yes</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            Use a dropdown populated from another collection
                                        </p>
                                    </div>
                                    
                                    {fieldFormData.isDropdown === 'true' && (
                                        <>
                                            <div>
                                                <Label htmlFor="edit-dropdownSource">Dropdown Source</Label>
                                                <Select
                                                    value={fieldFormData.dropdownSource || 'manual'}
                                                    onValueChange={(value) => setFieldFormData({ ...fieldFormData, dropdownSource: value })}
                                                >
                                                    <SelectTrigger>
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
                                            
                                            {fieldFormData.dropdownSource === 'collection' ? (
                                                <>
                                                    <div>
                                                        <Label htmlFor="edit-dropdownCollection">Source Collection *</Label>
                                                        <Select
                                                            value={fieldFormData.dropdownCollection}
                                                            onValueChange={(value) => setFieldFormData({ ...fieldFormData, dropdownCollection: value })}
                                                            required
                                                        >
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Select source collection" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {collectionsData?.collections
                                                                    .filter(c => c.name !== selectedCollection)
                                                                    .map((collection) => (
                                                                        <SelectItem key={collection.name} value={collection.name}>
                                                                            {collection.label || collection.name}
                                                                        </SelectItem>
                                                                    ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <p className="text-xs text-muted-foreground mt-1">
                                                            Collection to use for dropdown options
                                                        </p>
                                                    </div>
                                                    
                                                    {fieldFormData.dropdownCollection && (
                                                        <>
                                                            <div>
                                                                <Label htmlFor="edit-dropdownLabelField">Label Field *</Label>
                                                                <Select
                                                                    value={fieldFormData.dropdownLabelField}
                                                                    onValueChange={(value) => setFieldFormData({ ...fieldFormData, dropdownLabelField: value })}
                                                                    required
                                                                >
                                                                    <SelectTrigger>
                                                                        <SelectValue placeholder="Select field to display" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {(() => {
                                                                            const sourceCollection = collectionsData?.collections.find(c => c.name === fieldFormData.dropdownCollection)
                                                                            return sourceCollection?.fields
                                                                                ?.filter((f: any) => f.name && (f.type === 'string' || f.type === 'text'))
                                                                                .map((field: any) => (
                                                                                    <SelectItem key={field.name} value={field.name}>
                                                                                        {field.label || field.name}
                                                                                    </SelectItem>
                                                                                ))
                                                                        })()}
                                                                    </SelectContent>
                                                                </Select>
                                                                <p className="text-xs text-muted-foreground mt-1">
                                                                    Field to display as the label in the dropdown
                                                                </p>
                                                            </div>
                                                            
                                                            <div>
                                                                <Label htmlFor="edit-dropdownValueField">Value Field</Label>
                                                                <Select
                                                                    value={fieldFormData.dropdownValueField}
                                                                    onValueChange={(value) => setFieldFormData({ ...fieldFormData, dropdownValueField: value })}
                                                                >
                                                                    <SelectTrigger>
                                                                        <SelectValue />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {(() => {
                                                                            const sourceCollection = collectionsData?.collections.find(c => c.name === fieldFormData.dropdownCollection)
                                                                            return sourceCollection?.fields
                                                                                ?.filter((f: any) => f.name)
                                                                                .map((field: any) => (
                                                                                    <SelectItem key={field.name} value={field.name}>
                                                                                        {field.label || field.name}
                                                                                    </SelectItem>
                                                                                ))
                                                                        })()}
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
                                                    <Label htmlFor="edit-dropdownOptions">Manual Options *</Label>
                                                    <Textarea
                                                        id="edit-dropdownOptions"
                                                        value={fieldFormData.dropdownOptions || ''}
                                                        onChange={(e) => setFieldFormData({ ...fieldFormData, dropdownOptions: e.target.value })}
                                                        placeholder='[{"label": "Option 1", "value": "opt1"}, {"label": "Option 2", "value": "opt2"}]'
                                                        rows={6}
                                                        className="font-mono text-sm"
                                                    />
                                                    <p className="text-xs text-muted-foreground mt-1">
                                                        Enter options as JSON array. Each option must have "label" and "value" properties.
                                                    </p>
                                                    {fieldFormData.dropdownOptions && (() => {
                                                        try {
                                                            const parsed = JSON.parse(fieldFormData.dropdownOptions)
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
                                        </>
                                    )}
                                    
                                    {/* Field Format configuration for string fields */}
                                    {fieldFormData.fieldType === 'string' && fieldFormData.isDropdown !== 'true' && (
                                        <div className="pt-4 border-t mt-4">
                                            <div>
                                                <Label htmlFor="edit-fieldFormat">Field Format (optional)</Label>
                                                <Select
                                                    value={fieldFormData.fieldFormat || 'none'}
                                                    onValueChange={(value) => setFieldFormData({ ...fieldFormData, fieldFormat: value === 'none' ? '' : value })}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select format" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="none">None (Plain Text)</SelectItem>
                                                        <SelectItem value="phone">Phone Number</SelectItem>
                                                        <SelectItem value="email">Email Address</SelectItem>
                                                        <SelectItem value="url">URL</SelectItem>
                                                        <SelectItem value="currency">Currency</SelectItem>
                                                        <SelectItem value="number">Number</SelectItem>
                                                        <SelectItem value="integer">Integer</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    Select a format to enable validation and proper display
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        <div>
                            <Label htmlFor="edit-fieldLabel">Label (optional)</Label>
                            <Input
                                id="edit-fieldLabel"
                                value={fieldFormData.fieldLabel}
                                onChange={(e) => setFieldFormData({ ...fieldFormData, fieldLabel: e.target.value })}
                                placeholder="Field Label"
                            />
                        </div>
                        <div>
                            <Label htmlFor="edit-required">Required</Label>
                            <Select 
                                value={fieldFormData.required}
                                onValueChange={(value) => setFieldFormData({ ...fieldFormData, required: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="false">No</SelectItem>
                                    <SelectItem value="true">Yes</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setShowEditField(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={updateCollection.isPending}>
                                {updateCollection.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Update Field
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit Collection Dialog */}
            <Dialog open={showEditCollection} onOpenChange={setShowEditCollection}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Collection</DialogTitle>
                        <DialogDescription>
                            Update collection details
                        </DialogDescription>
                    </DialogHeader>
                    {editingCollection && (
                        <form onSubmit={handleUpdateCollection} className="space-y-4">
                            <div>
                                <Label htmlFor="edit-label">Label</Label>
                                <Input
                                    id="edit-label"
                                    name="label"
                                    defaultValue={editingCollection.label}
                                    placeholder="Collection Label"
                                />
                            </div>
                            <div>
                                <Label htmlFor="edit-description">Description</Label>
                                <Textarea
                                    id="edit-description"
                                    name="description"
                                    defaultValue={editingCollection.description}
                                    placeholder="Collection description"
                                />
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setShowEditCollection(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={updateCollection.isPending}>
                                    {updateCollection.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Update
                                </Button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>

            {/* Create Record Dialog */}
            <Dialog open={showCreateRecord} onOpenChange={setShowCreateRecord}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Create Record</DialogTitle>
                        <DialogDescription>
                            Add a new record to {selectedCollection}
                        </DialogDescription>
                    </DialogHeader>
                    {selectedCollectionData && (
                        <form onSubmit={handleCreateRecord} className="space-y-4">
                            {selectedCollectionData.fields.map((field: any) => (
                                <div key={field.name}>
                                    <Label htmlFor={field.name}>
                                        {field.label || field.name}
                                        {field.required && <span className="text-destructive ml-1">*</span>}
                                    </Label>
                                    {field.type === 'text' ? (
                                        <Textarea
                                            id={field.name}
                                            value={recordFormData[field.name] || ''}
                                            onChange={(e) => setRecordFormData({ ...recordFormData, [field.name]: e.target.value })}
                                            required={field.required}
                                            placeholder={`Enter ${field.label || field.name}`}
                                        />
                                    ) : field.type === 'number' || field.type === 'integer' ? (
                                        <Input
                                            id={field.name}
                                            type="number"
                                            value={recordFormData[field.name] || ''}
                                            onChange={(e) => setRecordFormData({ ...recordFormData, [field.name]: e.target.value })}
                                            required={field.required}
                                            placeholder={`Enter ${field.label || field.name}`}
                                        />
                                    ) : field.type === 'boolean' ? (
                                        <div className="space-y-2">
                                            <Select 
                                                value={recordFormData[field.name]?.toString() || (field.required ? undefined : 'unset')}
                                                onValueChange={(value) => {
                                                    if (value === 'unset') {
                                                        const newData = { ...recordFormData }
                                                        delete newData[field.name]
                                                        setRecordFormData(newData)
                                                    } else {
                                                        setRecordFormData({ ...recordFormData, [field.name]: value })
                                                    }
                                                }}
                                                required={field.required}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder={field.required ? "Select value" : "Select value (optional)"} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {!field.required && (
                                                        <SelectItem value="unset">-- Not Set --</SelectItem>
                                                    )}
                                                    <SelectItem value="true">True</SelectItem>
                                                    <SelectItem value="false">False</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    ) : field.type === 'json' || field.type === 'jsonb' ? (
                                        <Textarea
                                            id={field.name}
                                            value={typeof recordFormData[field.name] === 'object' 
                                                ? JSON.stringify(recordFormData[field.name], null, 2)
                                                : (recordFormData[field.name] || '')}
                                            onChange={(e) => {
                                                const val = e.target.value
                                                if (val.trim() === '') {
                                                    setRecordFormData({ ...recordFormData, [field.name]: '' })
                                                } else {
                                                    try {
                                                        JSON.parse(val)
                                                        setRecordFormData({ ...recordFormData, [field.name]: val })
                                                    } catch {
                                                        // Invalid JSON, but let user continue typing
                                                        setRecordFormData({ ...recordFormData, [field.name]: val })
                                                    }
                                                }
                                            }}
                                            required={field.required}
                                            placeholder={field.required ? 'Enter valid JSON' : 'Enter valid JSON (optional)'}
                                            className="font-mono text-sm"
                                            rows={4}
                                        />
                                    ) : (
                                        <Input
                                            id={field.name}
                                            value={recordFormData[field.name] || ''}
                                            onChange={(e) => setRecordFormData({ ...recordFormData, [field.name]: e.target.value })}
                                            required={field.required}
                                            placeholder={`Enter ${field.label || field.name}`}
                                        />
                                    )}
                                </div>
                            ))}
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setShowCreateRecord(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={createRecord.isPending}>
                                    {createRecord.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Create
                                </Button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}

