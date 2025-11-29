/**
 * Collections Test Page
 * 
 * Test page for interacting with collections and data from the frontend.
 */

import React, { useState } from 'react'
import { useCollections, useCreateCollection, useDeleteCollection } from '../lib/collections-hooks'
import { useCollectionRecords, useCreateRecord, useUpdateRecord, useDeleteRecord } from '../lib/collections-hooks'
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
import { toast } from '@/components/ui/use-toast'
import { Loader2, Plus, Trash2, Edit2 } from 'lucide-react'

export function CollectionsTestPage(): React.ReactElement {
    const [selectedCollection, setSelectedCollection] = useState<string | null>(null)
    const [showCreateCollection, setShowCreateCollection] = useState(false)
    const [showCreateRecord, setShowCreateRecord] = useState(false)

    const { data: collectionsData, isLoading: collectionsLoading } = useCollections()
    const createCollection = useCreateCollection()
    const deleteCollection = useDeleteCollection()

    const { data: recordsData, isLoading: recordsLoading } = useCollectionRecords(
        selectedCollection || '',
        { limit: 100 }
    )

    const createRecord = useCreateRecord(selectedCollection || '')
    const updateRecord = useUpdateRecord(selectedCollection || '')
    const deleteRecord = useDeleteRecord(selectedCollection || '')

    const handleCreateCollection = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        
        const collectionData = {
            name: formData.get('name') as string,
            label: formData.get('label') as string || undefined,
            description: formData.get('description') as string || undefined,
            fields: [
                {
                    name: 'title',
                    type: 'string',
                    required: true,
                },
                {
                    name: 'description',
                    type: 'text',
                },
            ],
        }

        try {
            await createCollection.mutateAsync(collectionData)
            toast({
                title: 'Success',
                description: 'Collection created successfully',
            })
            setShowCreateCollection(false)
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to create collection',
                variant: 'destructive',
            })
        }
    }

    const handleCreateRecord = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!selectedCollection) return

        const formData = new FormData(e.currentTarget)
        const recordData: Record<string, any> = {}
        
        formData.forEach((value, key) => {
            recordData[key] = value
        })

        try {
            await createRecord.mutateAsync(recordData)
            toast({
                title: 'Success',
                description: 'Record created successfully',
            })
            setShowCreateRecord(false)
            e.currentTarget.reset()
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to create record',
                variant: 'destructive',
            })
        }
    }

    const handleDeleteCollection = async (name: string) => {
        if (!confirm(`Are you sure you want to delete collection "${name}"?`)) {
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

    return (
        <div className="container mx-auto p-6 space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Collections Test Page</h1>
                <Button onClick={() => setShowCreateCollection(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Collection
                </Button>
            </div>

            {/* Create Collection Dialog */}
            {showCreateCollection && (
                <Card>
                    <CardHeader>
                        <CardTitle>Create Collection</CardTitle>
                        <CardDescription>Create a new collection with fields</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleCreateCollection} className="space-y-4">
                            <div>
                                <Label htmlFor="name">Collection Name</Label>
                                <Input
                                    id="name"
                                    name="name"
                                    required
                                    placeholder="my-collection"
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
                            <div className="flex gap-2">
                                <Button type="submit" disabled={createCollection.isPending}>
                                    {createCollection.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Create
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setShowCreateCollection(false)}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            <div className="grid grid-cols-2 gap-6">
                {/* Collections List */}
                <Card>
                    <CardHeader>
                        <CardTitle>Collections</CardTitle>
                        <CardDescription>Available collections</CardDescription>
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
                                        className={`p-3 border rounded cursor-pointer hover:bg-muted ${
                                            selectedCollection === collection.name ? 'bg-primary/10 border-primary' : ''
                                        }`}
                                        onClick={() => setSelectedCollection(collection.name)}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="font-semibold">{collection.label || collection.name}</h3>
                                                {collection.description && (
                                                    <p className="text-sm text-muted-foreground">{collection.description}</p>
                                                )}
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {collection.fields.length} field(s)
                                                </p>
                                            </div>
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

                {/* Records List */}
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle>
                                    {selectedCollection ? `Records: ${selectedCollection}` : 'Select a Collection'}
                                </CardTitle>
                                <CardDescription>
                                    {selectedCollection ? 'Records in this collection' : 'Select a collection to view records'}
                                </CardDescription>
                            </div>
                            {selectedCollection && (
                                <Button onClick={() => setShowCreateRecord(true)} size="sm">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Record
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent>
                        {!selectedCollection ? (
                            <p className="text-center text-muted-foreground p-4">
                                Select a collection from the left to view records
                            </p>
                        ) : recordsLoading ? (
                            <div className="flex justify-center p-4">
                                <Loader2 className="h-6 w-6 animate-spin" />
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {recordsData?.records && recordsData.records.length > 0 ? (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>ID</TableHead>
                                                <TableHead>Title</TableHead>
                                                <TableHead>Description</TableHead>
                                                <TableHead>Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {recordsData.records.map((record) => (
                                                <TableRow key={record.id}>
                                                    <TableCell className="font-mono text-xs">{record.id}</TableCell>
                                                    <TableCell>{record.title || '-'}</TableCell>
                                                    <TableCell className="max-w-xs truncate">
                                                        {record.description || '-'}
                                                    </TableCell>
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
                                ) : (
                                    <p className="text-center text-muted-foreground p-4">
                                        No records found. Create one to get started.
                                    </p>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Create Record Dialog */}
            {showCreateRecord && selectedCollection && (
                <Card>
                    <CardHeader>
                        <CardTitle>Create Record</CardTitle>
                        <CardDescription>Add a new record to {selectedCollection}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleCreateRecord} className="space-y-4">
                            <div>
                                <Label htmlFor="title">Title</Label>
                                <Input
                                    id="title"
                                    name="title"
                                    required
                                    placeholder="Record title"
                                />
                            </div>
                            <div>
                                <Label htmlFor="description">Description</Label>
                                <Textarea
                                    id="description"
                                    name="description"
                                    placeholder="Record description"
                                />
                            </div>
                            <div className="flex gap-2">
                                <Button type="submit" disabled={createRecord.isPending}>
                                    {createRecord.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Create
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setShowCreateRecord(false)}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}

