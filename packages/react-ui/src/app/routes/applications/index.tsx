/**
 * Applications Management Page
 * 
 * Allows users to create and manage applications within their project.
 * Each application can have its own pages, collections, flows, and page users.
 * Applications help organize and track what belongs to which app.
 */

import { useMutation } from '@tanstack/react-query'
import { t } from 'i18next'
import { Pencil, Plus, Trash, Package } from 'lucide-react'
import { useState } from 'react'

import { DashboardPageHeader } from '@/components/custom/dashboard-page-header'
import { ConfirmationDeleteDialog } from '@/components/delete-dialog'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header'
import { useToast } from '@/components/ui/use-toast'
import { applicationHooks } from '@/hooks/application-hooks'
import { formatUtils } from '@/lib/utils'
import type { ColumnDef } from '@tanstack/react-table'
import { SeekPage } from '@activepieces/shared'
import type { RowDataWithActions } from '@/components/ui/data-table'

import { CreateApplicationDialog } from './create-application-dialog'
import { UpdateApplicationDialog } from './update-application-dialog'

interface Application {
    id: string
    platformId: string
    projectId: string
    name: string
    description?: string
    slug: string
    active: boolean
    metadata?: Record<string, any>
    created: string
    updated: string
}

export default function ApplicationsPage() {
    const { toast } = useToast()
    const [updateDialogOpen, setUpdateDialogOpen] = useState(false)
    const [selectedApplication, setSelectedApplication] = useState<Application | null>(null)

    const { data: applicationsData, isLoading, refetch } = applicationHooks.useApplications()

    const deleteApplicationMutation = applicationHooks.useDeleteApplication()

    // Convert API response to SeekPage format
    const data: SeekPage<Application> | undefined = applicationsData ? {
        data: applicationsData.data,
        next: applicationsData.nextCursor || null,
        previous: null,
    } : undefined

    const { mutate: deleteApplication, isPending: isDeleting } = useMutation({
        mutationFn: async (id: string) => {
            await deleteApplicationMutation.mutateAsync(id)
        },
        onSuccess: () => {
            refetch()
            toast({
                title: t('Success'),
                description: t('Application deleted successfully'),
                duration: 3000,
            })
        },
        onError: (error: any) => {
            toast({
                title: t('Error'),
                description: error.message || t('Failed to delete application'),
                variant: 'destructive',
            })
        },
    })

    const handleEdit = (application: Application) => {
        setSelectedApplication(application)
        setUpdateDialogOpen(true)
    }

    const handleDelete = (application: Application) => {
        deleteApplication(application.id)
    }

    const columns: ColumnDef<RowDataWithActions<Application>>[] = [
        {
            accessorKey: 'name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t('Name')} />
            ),
            cell: ({ row }) => {
                return (
                    <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-muted-foreground" />
                        <div>
                            <div className="font-medium">{row.original.name}</div>
                            {row.original.description && (
                                <div className="text-sm text-muted-foreground">
                                    {row.original.description}
                                </div>
                            )}
                        </div>
                    </div>
                )
            },
        },
        {
            accessorKey: 'slug',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t('Slug')} />
            ),
            cell: ({ row }) => {
                return (
                    <code className="text-xs bg-muted px-2 py-1 rounded">
                        {row.original.slug}
                    </code>
                )
            },
        },
        {
            accessorKey: 'active',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t('Status')} />
            ),
            cell: ({ row }) => {
                return (
                    <div className="flex items-center gap-2">
                        <div
                            className={`h-2 w-2 rounded-full ${
                                row.original.active ? 'bg-green-500' : 'bg-gray-400'
                            }`}
                        />
                        <span className="text-sm">
                            {row.original.active ? t('Active') : t('Inactive')}
                        </span>
                    </div>
                )
            },
        },
        {
            accessorKey: 'created',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t('Created')} />
            ),
            cell: ({ row }) => {
                return formatUtils.formatDate(new Date(row.original.created))
            },
        },
        {
            accessorKey: 'actions',
            header: ({ column }) => <DataTableColumnHeader column={column} title="" />,
            cell: ({ row }) => {
                const application = row.original
                return (
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(application)}
                            title={t('Edit')}
                        >
                            <Pencil className="h-4 w-4" />
                        </Button>
                        <ConfirmationDeleteDialog
                            title={t('Delete Application')}
                            message={t(
                                'Are you sure you want to delete "{name}"? This will not delete associated pages, collections, flows, or users, but they will no longer be grouped under this application.',
                                { name: application.name }
                            )}
                            mutationFn={async () => {
                                await applicationHooks.useDeleteApplication().mutateAsync(application.id)
                            }}
                            entityName={t('application')}
                        >
                            <Button
                                variant="ghost"
                                size="icon"
                                disabled={isDeleting}
                                title={t('Delete')}
                            >
                                <Trash className="h-4 w-4 text-destructive" />
                            </Button>
                        </ConfirmationDeleteDialog>
                    </div>
                )
            },
        },
    ]

    // Applications are available to all users, not just platform admins

    return (
        <div className="flex flex-col w-full">
            <DashboardPageHeader
                title={t('Applications')}
                description={t(
                    'Manage applications within your platform. Each application can have its own pages, collections, flows, and users.'
                )}
            >
                <CreateApplicationDialog
                    onSuccess={() => {
                        refetch()
                    }}
                >
                    <Button size="sm" className="flex items-center justify-center gap-2">
                        <Plus className="size-4" />
                        {t('New Application')}
                    </Button>
                </CreateApplicationDialog>
            </DashboardPageHeader>
            <DataTable
                emptyStateTextTitle={t('No applications found')}
                emptyStateTextDescription={t(
                    'Start by creating an application to group your pages, collections, flows, and users.'
                )}
                emptyStateIcon={<Package className="size-14" />}
                columns={columns}
                page={data}
                isLoading={isLoading}
            />
            <UpdateApplicationDialog
                open={updateDialogOpen}
                onOpenChange={setUpdateDialogOpen}
                application={selectedApplication}
                onSuccess={() => {
                    setUpdateDialogOpen(false)
                    setSelectedApplication(null)
                    refetch()
                }}
            />
        </div>
    )
}

