/**
 * Flow Selector Component
 * 
 * Component for selecting flows in block properties panels.
 * Used to link form submissions, button clicks, and details actions to flows.
 */

import React, { useMemo, useState } from 'react'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { flowsHooks } from '@/features/flows/lib/flows-hooks'
import { PopulatedFlow, FlowStatus } from '@activepieces/shared'
import { Search, CheckCircle2, XCircle, ExternalLink, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export interface FlowSelectorProps {
    value?: string
    onChange?: (flowId: string | undefined) => void
    label?: string
    placeholder?: string
    description?: string
    disabled?: boolean
    showStatus?: boolean
    showPreview?: boolean
    filterEnabled?: boolean // Only show enabled flows
}

export function FlowSelector({
    value,
    onChange,
    label = 'Flow',
    placeholder = 'Select a flow',
    description,
    disabled = false,
    showStatus = true,
    showPreview = false,
    filterEnabled = false,
}: FlowSelectorProps): React.ReactElement {
    const navigate = useNavigate()
    const [searchQuery, setSearchQuery] = useState('')
    const [isOpen, setIsOpen] = useState(false)

    const { data: flowsData, isLoading } = flowsHooks.useFlows({
        cursor: undefined,
        limit: 99999,
    })

    const flows = flowsData?.data || []

    // Filter flows based on enabled status if requested
    const filteredFlows = useMemo(() => {
        let result = flows

        if (filterEnabled) {
            result = result.filter(flow => flow.status === FlowStatus.ENABLED)
        }

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase()
            result = result.filter(flow =>
                flow.version.displayName.toLowerCase().includes(query)
            )
        }

        return result.sort((a, b) => 
            a.version.displayName.localeCompare(b.version.displayName)
        )
    }, [flows, filterEnabled, searchQuery])

    const selectedFlow = useMemo(() => {
        return flows.find(flow => flow.id === value)
    }, [flows, value])

    const handleChange = (flowId: string) => {
        if (flowId === '__none__') {
            onChange?.(undefined)
        } else {
            onChange?.(flowId)
        }
        setIsOpen(false)
    }

    const handleOpenChange = (open: boolean) => {
        setIsOpen(open)
        if (!open) {
            setSearchQuery('')
        }
    }

    const getStatusBadge = (flow: PopulatedFlow) => {
        if (!showStatus) return null

        const isEnabled = flow.status === FlowStatus.ENABLED
        return (
            <Badge
                variant={isEnabled ? 'success' : 'outline'}
                className="ml-2"
            >
                {isEnabled ? (
                    <>
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Enabled
                    </>
                ) : (
                    <>
                        <XCircle className="w-3 h-3 mr-1" />
                        Disabled
                    </>
                )}
            </Badge>
        )
    }

    if (isLoading) {
        return (
            <div className="space-y-2">
                {label && <Label>{label}</Label>}
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm">Loading flows...</span>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-2">
            {label && <Label htmlFor="flow-selector">{label}</Label>}
            
            <Select
                value={value || '__none__'}
                onValueChange={handleChange}
                disabled={disabled}
                open={isOpen}
                onOpenChange={handleOpenChange}
            >
                <SelectTrigger id="flow-selector" className="w-full">
                    <SelectValue placeholder={placeholder}>
                        {selectedFlow ? (
                            <div className="flex items-center justify-between w-full">
                                <span>{selectedFlow.version.displayName}</span>
                                {showStatus && getStatusBadge(selectedFlow)}
                            </div>
                        ) : (
                            placeholder
                        )}
                    </SelectValue>
                </SelectTrigger>
                <SelectContent className="w-[var(--radix-select-trigger-width)]">
                    {/* Search Input */}
                    <div className="p-2 border-b border-border">
                        <div className="relative">
                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search flows..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-8"
                                onClick={(e) => e.stopPropagation()}
                                onKeyDown={(e) => e.stopPropagation()}
                            />
                        </div>
                    </div>

                    {/* None Option */}
                    <SelectItem value="__none__">
                        <span className="text-muted-foreground">None</span>
                    </SelectItem>

                    {/* Flow List */}
                    {filteredFlows.length === 0 ? (
                        <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                            {searchQuery ? 'No flows found' : 'No flows available'}
                        </div>
                    ) : (
                        filteredFlows.map((flow) => (
                            <SelectItem
                                key={flow.id}
                                value={flow.id}
                                className="cursor-pointer"
                            >
                                <div className="flex items-center justify-between w-full">
                                    <div className="flex-1 min-w-0">
                                        <div className="font-medium truncate">
                                            {flow.version.displayName}
                                        </div>
                                    </div>
                                    {showStatus && getStatusBadge(flow)}
                                </div>
                            </SelectItem>
                        ))
                    )}
                </SelectContent>
            </Select>

            {/* Selected Flow Preview */}
            {showPreview && selectedFlow && (
                <div className="mt-2 p-3 border border-border rounded-md bg-muted/50">
                    <div className="flex items-start justify-between">
                        <div className="flex-1">
                            <div className="font-medium text-sm">
                                {selectedFlow.version.displayName}
                            </div>
                            <div className="flex items-center gap-2 mt-2">
                                {getStatusBadge(selectedFlow)}
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/flows/${selectedFlow.id}`)}
                            className="ml-2"
                        >
                            <ExternalLink className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            )}

            {description && (
                <p className="text-xs text-muted-foreground">{description}</p>
            )}
        </div>
    )
}

