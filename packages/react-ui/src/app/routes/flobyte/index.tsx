import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useFlobyteFlows, useDeleteFlobyteFlow } from '@/features/flobyte/lib/flobyte-hooks'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Edit } from 'lucide-react'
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

export const FlobyteFlowsPage = () => {
    const navigate = useNavigate()
    const { data: flows, isLoading } = useFlobyteFlows()
    const deleteFlow = useDeleteFlobyteFlow()
    const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false)
    const [flowToDelete, setFlowToDelete] = React.useState<string | null>(null)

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
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Flobyte Flows</h1>
                    <p className="text-muted-foreground mt-1">
                        Create and manage graph-based AI flows using Flobyte canvas
                    </p>
                </div>
                <Button onClick={handleCreateNew}>
                    <Plus className="mr-2 h-4 w-4" />
                    New Flow
                </Button>
            </div>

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
                                    <span
                                        className={`px-2 py-1 rounded text-xs ${
                                            flow.deployed
                                                ? 'bg-green-100 text-green-800'
                                                : 'bg-gray-100 text-gray-800'
                                        }`}
                                    >
                                        {flow.deployed ? 'Deployed' : 'Draft'}
                                    </span>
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
        </div>
    )
}

