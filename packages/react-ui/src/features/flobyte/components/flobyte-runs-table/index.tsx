import { useQuery } from '@tanstack/react-query'
import { t } from 'i18next'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useFlobyteFlowRuns, useFlobyteFlows } from '@/features/flobyte/lib/flobyte-hooks'
import { FlobyteFlowRunStatus, FlobyteFlowRun } from '@/features/flobyte/lib/flobyte-api'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Trash2, AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react'
import { formatUtils } from '@/lib/utils'
import { useDeleteFlobyteFlowRun } from '@/features/flobyte/lib/flobyte-hooks'

const getStatusIcon = (status: FlobyteFlowRunStatus) => {
    switch (status) {
        case FlobyteFlowRunStatus.SUCCEEDED:
            return <CheckCircle2 className="h-4 w-4 text-green-500" />
        case FlobyteFlowRunStatus.FAILED:
        case FlobyteFlowRunStatus.INTERNAL_ERROR:
        case FlobyteFlowRunStatus.TIMEOUT:
            return <AlertCircle className="h-4 w-4 text-red-500" />
        case FlobyteFlowRunStatus.RUNNING:
            return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />
        case FlobyteFlowRunStatus.QUEUED:
            return <Clock className="h-4 w-4 text-yellow-500" />
        default:
            return <Clock className="h-4 w-4 text-gray-500" />
    }
}

const getStatusBadgeVariant = (status: FlobyteFlowRunStatus): 'default' | 'destructive' | 'outline' | 'accent' => {
    switch (status) {
        case FlobyteFlowRunStatus.SUCCEEDED:
            return 'default'
        case FlobyteFlowRunStatus.FAILED:
        case FlobyteFlowRunStatus.INTERNAL_ERROR:
        case FlobyteFlowRunStatus.TIMEOUT:
            return 'destructive'
        case FlobyteFlowRunStatus.RUNNING:
            return 'accent'
        default:
            return 'outline'
    }
}

export const FlobyteRunsTable = () => {
    const [searchParams, setSearchParams] = useSearchParams()
    const flowId = searchParams.get('flowId') || undefined
    const status = searchParams.get('status') as FlobyteFlowRunStatus | undefined
    const cursor = searchParams.get('cursor') || undefined
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const { data: runsData, isLoading } = useFlobyteFlowRuns({
        flowId,
        status,
        limit,
        cursor,
    })

    const { data: flows } = useFlobyteFlows()
    const deleteRun = useDeleteFlobyteFlowRun()

    const flowsMap = useMemo(() => {
        const map = new Map<string, string>()
        flows?.forEach((flow) => {
            map.set(flow.id, flow.name)
        })
        return map
    }, [flows])

    const formatDuration = (ms?: number) => {
        if (!ms) return '-'
        if (ms < 1000) return `${ms}ms`
        if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
        return `${(ms / 60000).toFixed(1)}m`
    }

    const handleDelete = async (runId: string) => {
        if (confirm('Are you sure you want to delete this run?')) {
            await deleteRun.mutateAsync(runId)
        }
    }

    if (isLoading) {
        return <div className="p-8">Loading runs...</div>
    }

    const runs = runsData?.data || []

    return (
        <div className="p-8">
            <div className="mb-4">
                <h2 className="text-xl font-semibold mb-2">Flow Runs</h2>
                <p className="text-sm text-muted-foreground">
                    View execution history and debug issues
                </p>
            </div>

            {runs.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-muted-foreground">No runs found</p>
                </div>
            ) : (
                <>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Flow</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Duration</TableHead>
                                <TableHead>Started</TableHead>
                                <TableHead>Finished</TableHead>
                                <TableHead>Error</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {runs.map((run) => (
                                <TableRow key={run.id}>
                                    <TableCell className="font-medium">
                                        {flowsMap.get(run.flowId) || run.flowId}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            {getStatusIcon(run.status)}
                                            <Badge variant={getStatusBadgeVariant(run.status)}>
                                                {formatUtils.convertEnumToHumanReadable(run.status)}
                                            </Badge>
                                        </div>
                                    </TableCell>
                                    <TableCell>{formatDuration(run.duration)}</TableCell>
                                    <TableCell>
                                        {new Date(run.startTime).toLocaleString()}
                                    </TableCell>
                                    <TableCell>
                                        {run.finishTime
                                            ? new Date(run.finishTime).toLocaleString()
                                            : '-'}
                                    </TableCell>
                                    <TableCell className="max-w-xs truncate">
                                        {run.error ? (
                                            <span className="text-red-500 text-sm" title={run.error}>
                                                {run.error}
                                            </span>
                                        ) : (
                                            '-'
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleDelete(run.id)}
                                        >
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>

                    {runsData?.nextCursor && (
                        <div className="mt-4 flex justify-center">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setSearchParams((prev) => {
                                        prev.set('cursor', runsData.nextCursor!)
                                        return prev
                                    })
                                }}
                            >
                                Load More
                            </Button>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}

