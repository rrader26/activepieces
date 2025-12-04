import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useFlobyteFlows, useDeleteFlobyteFlow } from '@/features/flobyte/lib/flobyte-hooks'
import { FlobyteFlowState } from '@/features/flobyte/lib/flobyte-api'
import { FlobyteFlowStateDot } from '@/features/flobyte/components/flobyte-flow-state-dot'
import { FlobyteRunsTable } from '@/features/flobyte/components/flobyte-runs-table'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Edit, History, Workflow } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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

export enum FlobytePageTabs {
    FLOWS = 'flows',
    RUNS = 'runs',
}

export const FlobyteFlowsPage = () => {
    const navigate = useNavigate()
    const location = useLocation()
    const { data: flows, isLoading } = useFlobyteFlows()
    const deleteFlow = useDeleteFlobyteFlow()
    const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false)
    const [flowToDelete, setFlowToDelete] = React.useState<string | null>(null)

    const determineActiveTab = () => {
        if (location.pathname.includes('/runs')) {
            return FlobytePageTabs.RUNS
        }
        return FlobytePageTabs.FLOWS
    }

    const [activeTab, setActiveTab] = useState<FlobytePageTabs>(determineActiveTab())

    useEffect(() => {
        setActiveTab(determineActiveTab())
    }, [location.pathname])

    const handleTabChange = (value: FlobytePageTabs) => {
        setActiveTab(value)
        if (value === FlobytePageTabs.RUNS) {
            navigate('/flobyte/runs')
        } else {
            navigate('/flobyte')
        }
    }

    const handleDelete = async () => {
        if (flowToDelete) {
            await deleteFlow.mutateAsync(flowToDelete)
            setDeleteDialogOpen(false)
            setFlowToDelete(null)
        }
    }

    const handleCreateNew = () => {
        navigate('/flobyte/new')
    }

    const handleEdit = (id: string) => {
        navigate(`/flobyte/${id}`)
    }

    if (isLoading) {
        return <div className="p-8">Loading flows...</div>
    }

    return (
        <div className="flex flex-col gap-4 w-full grow">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">Flobyte</h1>
                    <p className="text-muted-foreground mt-1">
                        Create and manage graph-based AI flows using Flobyte canvas
                    </p>
                </div>
                {activeTab === FlobytePageTabs.FLOWS && (
                    <Button onClick={handleCreateNew}>
                        <Plus className="mr-2 h-4 w-4" />
                        New Flow
                    </Button>
                )}
            </div>

            <Tabs value={activeTab} onValueChange={(v) => handleTabChange(v as FlobytePageTabs)} className="w-full">
                <TabsList>
                    <TabsTrigger value={FlobytePageTabs.FLOWS}>
                        <Workflow className="h-4 w-4 mr-2" />
                        Flows
                    </TabsTrigger>
                    <TabsTrigger value={FlobytePageTabs.RUNS}>
                        <History className="h-4 w-4 mr-2" />
                        Runs
                    </TabsTrigger>
                </TabsList>

                <TabsContent value={FlobytePageTabs.FLOWS}>
                    {flows && flows.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-muted-foreground mb-4">No flows yet</p>
                    <Button onClick={handleCreateNew}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create Your First Flow
                    </Button>
                </div>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Updated</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {flows?.map((flow) => (
                            <TableRow key={flow.id}>
                                <TableCell className="font-medium">{flow.name}</TableCell>
                                <TableCell>{flow.type || 'CHATFLOW'}</TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        <FlobyteFlowStateDot
                                            state={flow.state || FlobyteFlowState.DRAFT}
                                            publishedVersionId={flow.publishedVersionId}
                                            flowId={flow.id}
                                        />
                                        <span
                                            className={`px-2 py-1 rounded text-xs ${
                                                flow.state === FlobyteFlowState.PUBLISHED
                                                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                                    : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                                            }`}
                                        >
                                            {flow.state === FlobyteFlowState.PUBLISHED ? 'Published' : 'Draft'}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {new Date(flow.updated).toLocaleDateString()}
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-2">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleEdit(flow.id)}
                                        >
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => {
                                                setFlowToDelete(flow.id)
                                                setDeleteDialogOpen(true)
                                            }}
                                        >
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            )}

            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Flow</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete this flow? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDelete}>
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
                </TabsContent>

                <TabsContent value={FlobytePageTabs.RUNS}>
                    <FlobyteRunsTable />
                </TabsContent>
            </Tabs>
        </div>
    )
}

