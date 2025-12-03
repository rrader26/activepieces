/**
 * Pages Management Page
 * 
 * Main page for managing pages created with the page builder.
 */

import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePages, useCreatePage, useDeletePage, usePublishPage, useUnpublishPage, useUpdatePage } from '@/features/page-builder/lib/pages-hooks'
import { useApplicationContext } from '@/contexts/application-context'
import { PageSummary, NavigationMenuItem } from '@/features/page-builder/lib/pages-api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
import { toast } from '@/components/ui/use-toast'
import { Loader2, Plus, Trash2, Edit2, Eye, Globe, EyeOff, FileText, ToggleLeft, ToggleRight, Crown, Menu, GripVertical, X } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import {
    DndContext,
    DragEndEvent,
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
import { CSS } from '@dnd-kit/utilities'
import { Badge } from '@/components/ui/badge'

export function PagesPage(): React.ReactElement {
    const navigate = useNavigate()
    const [showCreateDialog, setShowCreateDialog] = useState(false)
    const { selectedApplication } = useApplicationContext()
    
    const { data: pagesData, isLoading, refetch } = usePages(selectedApplication?.id)
    const createPage = useCreatePage()
    const deletePage = useDeletePage()
    const publishPage = usePublishPage()
    const unpublishPage = useUnpublishPage()
    const updatePage = useUpdatePage()
    const [showNavigationDialog, setShowNavigationDialog] = useState(false)
    const [selectedMasterPage, setSelectedMasterPage] = useState<string | null>(null)
    
    const pages = pagesData?.pages || []
    const masterPage = pages.find(p => p.isMaster)
    
    const handleCreatePage = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        
        const title = formData.get('title') as string
        const description = formData.get('description') as string
        
        if (!title.trim()) {
            toast({
                title: 'Error',
                description: 'Page title is required',
                variant: 'destructive',
            })
            return
        }
        
        createPage.mutate(
            {
                title: title.trim(),
                description: description?.trim() || undefined,
                blocks: [],
            },
            {
                onSuccess: (newPage) => {
                    toast({
                        title: 'Page created',
                        description: 'Your page has been created successfully.',
                    })
                    setShowCreateDialog(false)
                    navigate(`/pages/${newPage.id}/edit`)
                },
                onError: (error) => {
                    console.error('Create page error:', error)
                    toast({
                        title: 'Error',
                        description: 'Failed to create page. Please try again.',
                        variant: 'destructive',
                    })
                },
            }
        )
    }
    
    const handleDeletePage = (pageId: string, pageTitle: string) => {
        if (!confirm(`Are you sure you want to delete "${pageTitle}"? This action cannot be undone.`)) {
            return
        }
        
        deletePage.mutate(pageId, {
            onSuccess: () => {
                toast({
                    title: 'Page deleted',
                    description: 'The page has been deleted successfully.',
                })
                refetch()
            },
            onError: (error) => {
                console.error('Delete page error:', error)
                toast({
                    title: 'Error',
                    description: 'Failed to delete page. Please try again.',
                    variant: 'destructive',
                })
            },
        })
    }
    
    const handlePublishPage = (pageId: string) => {
        publishPage.mutate(pageId, {
            onSuccess: () => {
                toast({
                    title: 'Page published',
                    description: 'The page has been published successfully.',
                })
                refetch()
            },
            onError: (error) => {
                console.error('Publish page error:', error)
                toast({
                    title: 'Error',
                    description: 'Failed to publish page. Please try again.',
                    variant: 'destructive',
                })
            },
        })
    }
    
    const handleUnpublishPage = (pageId: string) => {
        unpublishPage.mutate(pageId, {
            onSuccess: () => {
                toast({
                    title: 'Page unpublished',
                    description: 'The page has been unpublished successfully.',
                })
                refetch()
            },
            onError: (error) => {
                console.error('Unpublish page error:', error)
                toast({
                    title: 'Error',
                    description: 'Failed to unpublish page. Please try again.',
                    variant: 'destructive',
                })
            },
        })
    }
    
    const handleToggleActive = (pageId: string, currentActive: boolean) => {
        updatePage.mutate(
            {
                id: pageId,
                data: { active: !currentActive },
            },
            {
                onSuccess: () => {
                    toast({
                        title: currentActive ? 'Page disabled' : 'Page enabled',
                        description: `The page has been ${currentActive ? 'disabled' : 'enabled'} successfully.`,
                    })
                    refetch()
                },
                onError: (error) => {
                    console.error('Toggle active error:', error)
                    toast({
                        title: 'Error',
                        description: 'Failed to update page status. Please try again.',
                        variant: 'destructive',
                    })
                },
            }
        )
    }
    
    const handleToggleMaster = (pageId: string, currentIsMaster: boolean) => {
        // If setting as master, unset any existing master page
        const updates: any[] = []
        if (!currentIsMaster && masterPage && masterPage.id !== pageId) {
            updates.push({
                id: masterPage.id,
                data: { isMaster: false },
            })
        }
        
        updates.push({
            id: pageId,
            data: { isMaster: !currentIsMaster },
        })
        
        // Execute updates sequentially
        const executeUpdates = async () => {
            for (const update of updates) {
                await updatePage.mutateAsync(update)
            }
        }
        
        executeUpdates().then(() => {
            toast({
                title: currentIsMaster ? 'Master page removed' : 'Master page set',
                description: currentIsMaster 
                    ? 'This page is no longer the master page.'
                    : 'This page is now the master page. You can manage navigation from here.',
            })
            refetch()
        }).catch((error) => {
            console.error('Toggle master error:', error)
            toast({
                title: 'Error',
                description: 'Failed to update master page. Please try again.',
                variant: 'destructive',
            })
        })
    }
    
    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
        )
    }
    
    return (
        <div className="container mx-auto py-8 px-4">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold mb-2">Pages</h1>
                    <p className="text-muted-foreground">
                        Create and manage custom pages with the page builder
                    </p>
                </div>
                <Button onClick={() => setShowCreateDialog(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Page
                </Button>
            </div>
            
            {pages.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center">
                        <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                        <h3 className="text-lg font-semibold mb-2">No pages yet</h3>
                        <p className="text-muted-foreground mb-4">
                            Get started by creating your first page
                        </p>
                        <Button onClick={() => setShowCreateDialog(true)}>
                            <Plus className="w-4 h-4 mr-2" />
                            Create Page
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <Card>
                    <CardHeader>
                        <CardTitle>All Pages</CardTitle>
                        <CardDescription>
                            {pages.length} {pages.length === 1 ? 'page' : 'pages'} total
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Title</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>URL</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Active</TableHead>
                                    <TableHead>Master</TableHead>
                                    <TableHead>Version</TableHead>
                                    <TableHead>Updated</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {pages.map((page) => (
                                    <TableRow key={page.id}>
                                        <TableCell className="font-medium">
                                            {page.title}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {page.description || '-'}
                                        </TableCell>
                                        <TableCell>
                                            {page.url ? (
                                                <div className="flex items-center gap-2">
                                                    <code className="text-xs bg-muted px-2 py-1 rounded">
                                                        {page.url}
                                                    </code>
                                                    {page.customDomain && (
                                                        <Badge variant="outline" className="text-xs">
                                                            {page.customDomain}
                                                        </Badge>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">-</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {page.published ? (
                                                <Badge variant="default" className="bg-green-500">
                                                    <Globe className="w-3 h-3 mr-1" />
                                                    Published
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline">
                                                    <EyeOff className="w-3 h-3 mr-1" />
                                                    Draft
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Switch
                                                    checked={page.active !== false}
                                                    onCheckedChange={() => handleToggleActive(page.id, page.active !== false)}
                                                />
                                                <span className="text-xs text-muted-foreground">
                                                    {page.active !== false ? 'Active' : 'Inactive'}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                {page.isMaster ? (
                                                    <>
                                                        <Crown className="w-4 h-4 text-yellow-500" />
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => {
                                                                setSelectedMasterPage(page.id)
                                                                setShowNavigationDialog(true)
                                                            }}
                                                            className="h-6 text-xs"
                                                        >
                                                            <Menu className="w-3 h-3 mr-1" />
                                                            Manage Nav
                                                        </Button>
                                                    </>
                                                ) : (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleToggleMaster(page.id, false)}
                                                        className="h-6 text-xs"
                                                    >
                                                        Set Master
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            v{page.version || 1}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {page.updatedAt
                                                ? new Date(page.updatedAt).toLocaleDateString()
                                                : '-'}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => navigate(`/pages/${page.id}/view`)}
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => navigate(`/pages/${page.id}/edit`)}
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </Button>
                                                {page.published ? (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleUnpublishPage(page.id)}
                                                    >
                                                        <EyeOff className="w-4 h-4" />
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handlePublishPage(page.id)}
                                                    >
                                                        <Globe className="w-4 h-4" />
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleDeletePage(page.id, page.title)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}
            
            {/* Create Page Dialog */}
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogContent>
                    <form onSubmit={handleCreatePage}>
                        <DialogHeader>
                            <DialogTitle>Create New Page</DialogTitle>
                            <DialogDescription>
                                Create a new page to start building with the page builder
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div>
                                <Label htmlFor="title">Title *</Label>
                                <Input
                                    id="title"
                                    name="title"
                                    placeholder="My New Page"
                                    required
                                    className="mt-1"
                                />
                            </div>
                            <div>
                                <Label htmlFor="description">Description</Label>
                                <Textarea
                                    id="description"
                                    name="description"
                                    placeholder="Optional description for this page"
                                    className="mt-1"
                                    rows={3}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setShowCreateDialog(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={createPage.isPending}>
                                {createPage.isPending && (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                )}
                                Create Page
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
            
            {/* Navigation Menu Management Dialog */}
            {masterPage && (
                <NavigationMenuDialog
                    open={showNavigationDialog}
                    onOpenChange={setShowNavigationDialog}
                    masterPage={masterPage}
                    allPages={pages}
                    onUpdate={updatePage}
                    onSuccess={() => {
                        refetch()
                        setShowNavigationDialog(false)
                    }}
                />
            )}
        </div>
    )
}

// Navigation Menu Management Dialog Component
interface NavigationMenuDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    masterPage: PageSummary
    allPages: PageSummary[]
    onUpdate: ReturnType<typeof useUpdatePage>
    onSuccess: () => void
}

function NavigationMenuDialog({
    open,
    onOpenChange,
    masterPage,
    allPages,
    onUpdate,
    onSuccess,
}: NavigationMenuDialogProps): React.ReactElement {
    const [menuItems, setMenuItems] = React.useState(
        masterPage.navigationMenu || []
    )
    const [newPageId, setNewPageId] = React.useState('')
    
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        })
    )
    
    React.useEffect(() => {
        if (open && masterPage.navigationMenu) {
            setMenuItems(masterPage.navigationMenu)
        }
    }, [open, masterPage.navigationMenu])
    
    const availablePages = allPages.filter(
        (p: PageSummary) => p.active !== false && p.id !== masterPage.id && !menuItems.find((m: NavigationMenuItem) => m.pageId === p.id)
    )
    
    const handleAddPage = () => {
        if (!newPageId) return
        
        const page = allPages.find(p => p.id === newPageId)
        if (!page) return
        
        const newItem = {
            pageId: page.id,
            label: page.title,
            order: menuItems.length,
        }
        
        setMenuItems([...menuItems, newItem])
        setNewPageId('')
    }
    
    const handleRemovePage = (pageId: string) => {
        setMenuItems(menuItems.filter((m: NavigationMenuItem) => m.pageId !== pageId).map((m: NavigationMenuItem, i: number) => ({ ...m, order: i })))
    }
    
    const handleUpdateLabel = (pageId: string, label: string) => {
        setMenuItems(menuItems.map((m: NavigationMenuItem) => m.pageId === pageId ? { ...m, label } : m))
    }
    
    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event
        
        if (over && active.id !== over.id) {
            const oldIndex = menuItems.findIndex((m: NavigationMenuItem) => m.pageId === active.id)
            const newIndex = menuItems.findIndex((m: NavigationMenuItem) => m.pageId === over.id)
            
            const newItems = arrayMove(menuItems, oldIndex, newIndex).map((item: NavigationMenuItem, index: number) => ({
                ...item,
                order: index,
            }))
            
            setMenuItems(newItems)
        }
    }
    
    const handleSave = () => {
        onUpdate.mutate(
            {
                id: masterPage.id,
                data: { navigationMenu: menuItems },
            },
            {
                onSuccess: () => {
                    toast({
                        title: 'Navigation menu updated',
                        description: 'The navigation menu has been saved successfully.',
                    })
                    onSuccess()
                },
                onError: (error) => {
                    console.error('Update navigation error:', error)
                    toast({
                        title: 'Error',
                        description: 'Failed to update navigation menu. Please try again.',
                        variant: 'destructive',
                    })
                },
            }
        )
    }
    
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Crown className="w-5 h-5 text-yellow-500" />
                        Navigation Menu Management
                    </DialogTitle>
                    <DialogDescription>
                        Manage the navigation menu for your master page. Add, remove, and reorder pages.
                    </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                    {/* Add Page to Menu */}
                    <div className="space-y-2">
                        <Label>Add Page to Menu</Label>
                        <div className="flex gap-2">
                            <Select value={newPageId} onValueChange={setNewPageId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a page to add" />
                                </SelectTrigger>
                                <SelectContent>
                                    {availablePages.map(page => (
                                        <SelectItem key={page.id} value={page.id}>
                                            {page.title}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button onClick={handleAddPage} disabled={!newPageId}>
                                <Plus className="w-4 h-4 mr-2" />
                                Add
                            </Button>
                        </div>
                    </div>
                    
                    {/* Menu Items List */}
                    <div className="space-y-2">
                        <Label>Menu Items ({menuItems.length})</Label>
                        {menuItems.length === 0 ? (
                            <div className="text-sm text-muted-foreground p-4 border rounded text-center">
                                No pages in navigation menu. Add pages above.
                            </div>
                        ) : (
                            <DndContext
                                sensors={sensors}
                                collisionDetection={closestCenter}
                                onDragEnd={handleDragEnd}
                            >
                                <SortableContext
                                    items={menuItems.map((m: NavigationMenuItem) => m.pageId)}
                                    strategy={verticalListSortingStrategy}
                                >
                                    <div className="space-y-2">
                                        {menuItems.map((item: NavigationMenuItem) => (
                                            <SortableMenuItem
                                                key={item.pageId}
                                                item={item}
                                                page={allPages.find(p => p.id === item.pageId)}
                                                onRemove={handleRemovePage}
                                                onUpdateLabel={handleUpdateLabel}
                                            />
                                        ))}
                                    </div>
                                </SortableContext>
                            </DndContext>
                        )}
                    </div>
                </div>
                
                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={onUpdate.isPending}
                    >
                        {onUpdate.isPending && (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        )}
                        Save Changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

// Sortable Menu Item Component
interface SortableMenuItemProps {
    item: { pageId: string; label: string; order: number }
    page?: PageSummary
    onRemove: (pageId: string) => void
    onUpdateLabel: (pageId: string, label: string) => void
}

function SortableMenuItem({
    item,
    page,
    onRemove,
    onUpdateLabel,
}: SortableMenuItemProps): React.ReactElement {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: item.pageId })
    
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    }
    
    return (
        <div
            ref={setNodeRef}
            style={style}
            className="flex items-center gap-2 p-3 border rounded-lg bg-background"
        >
            <div
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground"
            >
                <GripVertical className="w-4 h-4" />
            </div>
            <div className="flex-1">
                <Input
                    value={item.label}
                    onChange={(e) => onUpdateLabel(item.pageId, e.target.value)}
                    placeholder="Menu label"
                    className="h-8"
                />
                {page && (
                    <p className="text-xs text-muted-foreground mt-1">
                        Page: {page.title}
                    </p>
                )}
            </div>
            <Button
                variant="ghost"
                size="sm"
                onClick={() => onRemove(item.pageId)}
                className="text-destructive hover:text-destructive"
            >
                <X className="w-4 h-4" />
            </Button>
        </div>
    )
}

