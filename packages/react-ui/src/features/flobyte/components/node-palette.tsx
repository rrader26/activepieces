import React, { useState, useMemo } from 'react'
import { useFlobyteNodes } from '../lib/flobyte-hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Search, X, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { stepsHooks } from '@/features/pieces/lib/steps-hooks'
import { FlowTriggerType } from '@activepieces/shared'

interface NodePaletteProps {
    onNodeSelect?: (node: any) => void
    isOpen?: boolean
    onClose?: () => void
}

export const NodePalette: React.FC<NodePaletteProps> = ({ onNodeSelect, isOpen = true, onClose }) => {
    const { data: nodes = [], isLoading } = useFlobyteNodes()
    const [searchValue, setSearchValue] = useState('')
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
    const [showTriggerDialog, setShowTriggerDialog] = useState(false)
    const [showActionDialog, setShowActionDialog] = useState(false)
    const [selectedActionNode, setSelectedActionNode] = useState<any>(null)
    const [actionDialogSearchValue, setActionDialogSearchValue] = useState('') // Separate search for action dialog
    
    // Get ActivePieces triggers - always fetch to ensure webhook and schedule are available
    const { metadata: activepiecesTriggers = [], isLoading: isLoadingAPTriggers } = stepsHooks.useAllStepsMetadata({
        searchQuery: '', // Don't filter - we want all triggers
        type: 'trigger',
        enabled: true, // Always enabled to ensure triggers are loaded
    })
    
    // Get ActivePieces actions - load all actions to make them available as nodes
    const { metadata: activepiecesActions = [], isLoading: isLoadingAPActions } = stepsHooks.useAllStepsMetadata({
        searchQuery: '', // Don't filter - we want all actions
        type: 'action',
        enabled: true, // Always enabled to ensure actions are loaded
    })

    // Convert Activepieces actions to node format - bundle by piece (like triggers)
    const activepiecesActionNodes = useMemo(() => {
        const actionNodes: any[] = []
        const pieceActionMap = new Map<string, any>()
        
        ;(activepiecesActions || []).forEach((pieceMetadata: any) => {
            // Check if this is a piece with actions
            if (pieceMetadata.type === 'PIECE' && pieceMetadata.suggestedActions) {
                const actions = Object.values(pieceMetadata.suggestedActions || {})
                const pieceKey = pieceMetadata.pieceName || ''
                
                // Group actions by piece (similar to triggers)
                if (!pieceActionMap.has(pieceKey)) {
                    pieceActionMap.set(pieceKey, {
                        pieceName: pieceMetadata.pieceName || '',
                        pieceVersion: pieceMetadata.pieceVersion || '',
                        displayName: pieceMetadata.displayName || pieceMetadata.pieceName || '',
                        description: pieceMetadata.description || '',
                        category: pieceMetadata.categories?.[0] || 'ActivePieces',
                        icon: pieceMetadata.logoUrl || '',
                        source: 'activepieces',
                        actions: [] as any[],
                    })
                }
                
                const pieceEntry = pieceActionMap.get(pieceKey)
                actions.forEach((action: any) => {
                    if (action && action.name) {
                        pieceEntry.actions.push({
                            name: action.name || '',
                            displayName: action.displayName || action.name || '',
                            description: action.description || '',
                        })
                    }
                })
            }
        })
        
        // Convert grouped pieces to action nodes - one node per piece (bundled)
        pieceActionMap.forEach((pieceEntry, pieceKey) => {
            if (pieceEntry.actions.length > 0) {
                // Create a single node for the piece with all actions bundled
                actionNodes.push({
                    name: `ap-${pieceEntry.pieceName}`, // Use piece name as node name (like triggers)
                    displayName: pieceEntry.displayName,
                    description: pieceEntry.description,
                    category: pieceEntry.category,
                    icon: pieceEntry.icon,
                    source: 'activepieces',
                    id: `ap-${pieceEntry.pieceName}`,
                    pieceName: pieceEntry.pieceName,
                    pieceVersion: pieceEntry.pieceVersion,
                    actions: pieceEntry.actions, // Store all action variants
                    // Default to first action if only one, otherwise will be selected in config
                    actionName: pieceEntry.actions.length === 1 ? pieceEntry.actions[0].name : undefined,
                })
            }
        })
        
        return actionNodes
    }, [activepiecesActions])

    // Group nodes by category (including Activepieces actions)
    const nodesByCategory = useMemo(() => {
        const grouped: Record<string, any[]> = {}
        
        // Add Flobyte nodes
        nodes.forEach((node: any) => {
            const category = node.category || 'Other'
            if (!grouped[category]) {
                grouped[category] = []
            }
            grouped[category].push({
                ...node,
                source: node.source || 'flobyte',
            })
        })
        
        // Add Activepieces action nodes
        activepiecesActionNodes.forEach((node: any) => {
            const category = node.category || 'ActivePieces'
            if (!grouped[category]) {
                grouped[category] = []
            }
            grouped[category].push(node)
        })
        
        return grouped
    }, [nodes, activepiecesActionNodes])

    // Filter nodes by search
    const filteredNodes = useMemo(() => {
        if (!searchValue) return nodesByCategory

        const filtered: Record<string, any[]> = {}
        Object.keys(nodesByCategory).forEach((category) => {
            const categoryNodes = nodesByCategory[category].filter(
                (node) =>
                    node.name.toLowerCase().includes(searchValue.toLowerCase()) ||
                    node.displayName.toLowerCase().includes(searchValue.toLowerCase()) ||
                    (node.description && node.description.toLowerCase().includes(searchValue.toLowerCase()))
            )
            if (categoryNodes.length > 0) {
                filtered[category] = categoryNodes
            }
        })
        return filtered
    }, [nodesByCategory, searchValue])

    const categories = Object.keys(filteredNodes).sort()

    const handleNodeClick = (node: any) => {
        // If it's an Activepieces action node, always show dialog to let user pick the action
        // This ensures the popup works even if actions array might not be fully populated
        if (node.source === 'activepieces' && (node.actions || node.pieceName)) {
            // Check if we have actions array with items
            if (node.actions && Array.isArray(node.actions) && node.actions.length > 0) {
                setSelectedActionNode(node)
                setShowActionDialog(true)
                return
            }
            // If actions array is missing but we have pieceName, try to find actions from activepiecesActionNodes
            const actionNode = activepiecesActionNodes.find((n: any) => n.pieceName === node.pieceName)
            if (actionNode && actionNode.actions && Array.isArray(actionNode.actions) && actionNode.actions.length > 0) {
                setSelectedActionNode(actionNode)
                setShowActionDialog(true)
                return
            }
        }
        
        // Otherwise, select the node directly
        if (onNodeSelect) {
            onNodeSelect(node)
        }
    }
    
    const handleActionSelect = (action: any) => {
        if (onNodeSelect && selectedActionNode) {
            // Create a node with the selected action
            onNodeSelect({
                ...selectedActionNode,
                actionName: action.name,
                actionDisplayName: action.displayName,
            })
        }
        setShowActionDialog(false)
        setSelectedActionNode(null)
        setActionDialogSearchValue('') // Clear action dialog search, not main search
    }

    // Filter trigger nodes - nodes that are typically starting points
    // Prioritize obvious triggers like webhook, schedule, cron
    const triggerNodes = useMemo(() => {
        // Debug: log available nodes
        if (nodes.length > 0) {
            console.log('[NodePalette] Available Flobyte nodes:', nodes.map((n: any) => ({
                name: n.name,
                category: n.category,
                displayName: n.displayName,
                type: n.type,
            })))
        }
        
        // Filter for trigger-like nodes
        return nodes.filter((node: any) => {
            // Add null checks
            if (!node || (!node.name && !node.displayName)) {
                return false
            }
            
            const category = (node.category || '').toLowerCase()
            const name = (node.name || '').toLowerCase()
            const displayName = (node.displayName || '').toLowerCase()
            const type = (node.type || '').toLowerCase()
            
            // Prioritize obvious triggers (webhook, schedule, cron, etc.)
            const isObviousTrigger = category.includes('trigger') || 
                                    category.includes('webhook') ||
                                    category.includes('schedule') ||
                                    category.includes('cron') ||
                                    category.includes('event') ||
                                    category.includes('start') ||
                                    category.includes('input') ||
                                    name.includes('webhook') ||
                                    name.includes('schedule') ||
                                    name.includes('cron') ||
                                    name.includes('trigger') ||
                                    name.includes('event') ||
                                    name.includes('polling') ||
                                    name.includes('listen') ||
                                    name.includes('receive') ||
                                    displayName.includes('webhook') ||
                                    displayName.includes('schedule') ||
                                    displayName.includes('trigger') ||
                                    displayName.includes('event') ||
                                    type === 'trigger' ||
                                    type === 'webhook'
            
            // Exclude obvious non-triggers (but only if not an obvious trigger)
            const isNonTrigger = !isObviousTrigger && (
                               category.includes('agent') || 
                               category.includes('model') ||
                               category.includes('memory') ||
                               category.includes('vector') ||
                               category.includes('embedding') ||
                               category.includes('chain') ||
                               category.includes('retrieval') ||
                               category.includes('output') ||
                               category.includes('action') ||
                               name.includes('agent') ||
                               name.includes('model') ||
                               name.includes('memory') ||
                               name.includes('vector') ||
                               name.includes('embedding') ||
                               name.includes('chatmodel') ||
                               name.includes('llm') ||
                               name.includes('chain') ||
                               name.includes('retrieval') ||
                               name.includes('output') ||
                               name.includes('action')
            )
            
            // Include if it's an obvious trigger, or if it's not clearly a non-trigger
            return isObviousTrigger || !isNonTrigger
        })
    }, [nodes])

    // Combine Flobyte trigger nodes with ActivePieces triggers
    const allTriggerNodes = useMemo(() => {
        const flobyteTriggers = triggerNodes
            .filter((node: any) => node && node.name) // Filter out invalid nodes
            .map((node: any) => ({
                ...node,
                source: 'flobyte',
                id: `flobyte-${node.name}`,
                name: node.name || '',
                displayName: node.displayName || node.name || '',
                description: node.description || '',
                category: node.category || 'Other',
            }))
        
        // Bundle triggers by piece - group all triggers from the same piece together
        // This allows one "Schedule" node with configurable variants instead of multiple nodes
        const apTriggers: any[] = []
        const pieceTriggerMap = new Map<string, any>()
        
        ;(activepiecesTriggers || []).forEach((pieceMetadata: any) => {
            // Check if this is a piece with triggers
            if (pieceMetadata.type === FlowTriggerType.PIECE && pieceMetadata.suggestedTriggers) {
                const triggers = Object.values(pieceMetadata.suggestedTriggers || {})
                const pieceKey = pieceMetadata.pieceName || ''
                
                // Group triggers by piece
                if (!pieceTriggerMap.has(pieceKey)) {
                    pieceTriggerMap.set(pieceKey, {
                        pieceName: pieceMetadata.pieceName || '',
                        pieceVersion: pieceMetadata.pieceVersion || '',
                        displayName: pieceMetadata.displayName || pieceMetadata.pieceName || '',
                        description: pieceMetadata.description || '',
                        category: pieceMetadata.categories?.[0] || 'ActivePieces',
                        icon: pieceMetadata.logoUrl || '',
                        source: 'activepieces',
                        triggers: [] as any[],
                    })
                }
                
                const pieceEntry = pieceTriggerMap.get(pieceKey)
                triggers.forEach((trigger: any) => {
                    if (trigger && trigger.name) {
                        pieceEntry.triggers.push({
                            name: trigger.name || '',
                            displayName: trigger.displayName || trigger.name || '',
                            description: trigger.description || '',
                        })
                    }
                })
            }
        })
        
        // Convert grouped pieces to trigger nodes
        pieceTriggerMap.forEach((pieceEntry, pieceKey) => {
            if (pieceEntry.triggers.length > 0) {
                apTriggers.push({
                    name: `ap-${pieceEntry.pieceName}`, // Use piece name as node name
                    displayName: pieceEntry.displayName,
                    description: pieceEntry.description,
                    category: pieceEntry.category,
                    icon: pieceEntry.icon,
                    source: 'activepieces',
                    id: `ap-${pieceEntry.pieceName}`,
                    pieceName: pieceEntry.pieceName,
                    pieceVersion: pieceEntry.pieceVersion,
                    triggers: pieceEntry.triggers, // Store all trigger variants
                    // Default to first trigger if only one, otherwise will be selected in config
                    triggerName: pieceEntry.triggers.length === 1 ? pieceEntry.triggers[0].name : undefined,
                })
            }
        })
        
        // Debug: log available triggers
        if (apTriggers.length > 0 || flobyteTriggers.length > 0) {
            console.log('[NodePalette] Available triggers:', {
                flobyte: flobyteTriggers.map((t: any) => ({ name: t.name, displayName: t.displayName })),
                activepieces: apTriggers.map((t: any) => ({ 
                    name: t.name, 
                    displayName: t.displayName,
                    pieceName: t.pieceName,
                    triggerName: t.triggerName
                })),
                piecesMetadata: (activepiecesTriggers || []).map((p: any) => ({
                    pieceName: p.pieceName,
                    displayName: p.displayName,
                    hasTriggers: !!p.suggestedTriggers,
                    triggerCount: p.suggestedTriggers ? Object.keys(p.suggestedTriggers).length : 0,
                })),
            })
        }
        
        // Sort triggers: prioritize webhook and schedule, then ActivePieces, then Flobyte
        const allTriggers = [...apTriggers, ...flobyteTriggers]
        allTriggers.sort((a, b) => {
            // Prioritize webhook and schedule triggers
            const aIsPriority = a.name.toLowerCase().includes('webhook') || 
                               a.name.toLowerCase().includes('schedule') ||
                               a.pieceName?.toLowerCase().includes('webhook') ||
                               a.pieceName?.toLowerCase().includes('schedule') ||
                               a.triggerName?.toLowerCase().includes('webhook') ||
                               a.triggerName?.toLowerCase().includes('schedule')
            const bIsPriority = b.name.toLowerCase().includes('webhook') || 
                               b.name.toLowerCase().includes('schedule') ||
                               b.pieceName?.toLowerCase().includes('webhook') ||
                               b.pieceName?.toLowerCase().includes('schedule') ||
                               b.triggerName?.toLowerCase().includes('webhook') ||
                               b.triggerName?.toLowerCase().includes('schedule')
            
            if (aIsPriority && !bIsPriority) return -1
            if (!aIsPriority && bIsPriority) return 1
            
            // Then prioritize ActivePieces over Flobyte
            if (a.source === 'activepieces' && b.source === 'flobyte') return -1
            if (a.source === 'flobyte' && b.source === 'activepieces') return 1
            
            // Finally sort alphabetically
            return (a.displayName || a.name).localeCompare(b.displayName || b.name)
        })
        
        return allTriggers
    }, [triggerNodes, activepiecesTriggers])

    // Filter trigger nodes by search
    const filteredTriggerNodes = useMemo(() => {
        if (!searchValue) return allTriggerNodes
        const searchLower = searchValue.toLowerCase()
        return allTriggerNodes.filter(
            (node: any) =>
                (node.name && node.name.toLowerCase().includes(searchLower)) ||
                (node.displayName && node.displayName.toLowerCase().includes(searchLower)) ||
                (node.description && node.description.toLowerCase().includes(searchLower))
        )
    }, [allTriggerNodes, searchValue])

    const handleAddTrigger = () => {
        setShowTriggerDialog(true)
    }

    const handleTriggerSelect = (node: any) => {
        if (onNodeSelect) {
            // If it's an ActivePieces trigger, pass all the data including triggers
            if (node.source === 'activepieces') {
                onNodeSelect({
                    name: node.name, // Use the piece name like 'ap-@activepieces/piece-schedule'
                    displayName: node.displayName,
                    description: node.description,
                    category: node.category,
                    icon: node.icon,
                    source: 'activepieces',
                    pieceName: node.pieceName,
                    pieceVersion: node.pieceVersion,
                    triggers: node.triggers || [], // Pass all trigger variants
                    triggerName: node.triggerName, // Default trigger name if set
                })
            } else {
                onNodeSelect(node)
            }
        }
        setShowTriggerDialog(false)
        setSearchValue('')
    }

    const handleAddEnd = () => {
        if (onNodeSelect) {
            onNodeSelect({
                name: 'end',
                displayName: 'End',
                description: 'End point for the flow',
                category: 'End',
                icon: '',
            })
        }
    }

    if (!isOpen) return null

    return (
        <>
            {/* Action Selector Dialog */}
            <Dialog open={showActionDialog} onOpenChange={setShowActionDialog}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
                    <DialogHeader className="flex-shrink-0">
                        <DialogTitle>Select an Action - {selectedActionNode?.displayName || 'Activepieces'}</DialogTitle>
                    </DialogHeader>
                    <div className="flex flex-col gap-4 flex-1 min-h-0 overflow-hidden">
                        <div className="relative flex-shrink-0 w-full">
                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search actions..."
                                value={actionDialogSearchValue}
                                onChange={(e) => setActionDialogSearchValue(e.target.value)}
                                className="pl-8 w-full"
                            />
                        </div>
                        <ScrollArea className="flex-1" viewPortClassName="max-h-[60vh]">
                            {selectedActionNode?.actions ? (
                                <div className="space-y-1 pr-2">
                                    {selectedActionNode.actions
                                        .filter((action: any) => 
                                            !actionDialogSearchValue || 
                                            (action.displayName || action.name).toLowerCase().includes(actionDialogSearchValue.toLowerCase())
                                        )
                                        .map((action: any) => (
                                            <button
                                                key={action.name}
                                                onClick={() => handleActionSelect(action)}
                                                className="w-full text-left px-3 py-2 text-sm hover:bg-muted rounded flex items-center gap-2 min-w-0"
                                            >
                                                <div className="flex-1 min-w-0 overflow-hidden">
                                                    <div className="flex items-center gap-2 min-w-0 w-full">
                                                        <span className="font-medium truncate flex-1 min-w-0">{action.displayName || action.name}</span>
                                                    </div>
                                                    {action.description && (
                                                        <div className="text-xs text-muted-foreground truncate mt-1">
                                                            {action.description}
                                                        </div>
                                                    )}
                                                </div>
                                            </button>
                                        ))}
                                </div>
                            ) : (
                                <div className="p-4 text-center text-muted-foreground">No actions available</div>
                            )}
                        </ScrollArea>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Trigger Selector Dialog */}
            <Dialog open={showTriggerDialog} onOpenChange={setShowTriggerDialog}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
                    <DialogHeader className="flex-shrink-0">
                        <DialogTitle>Select a Trigger</DialogTitle>
                    </DialogHeader>
                    <div className="flex flex-col gap-4 flex-1 min-h-0 overflow-hidden">
                        <div className="relative flex-shrink-0 w-full">
                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search triggers..."
                                value={searchValue}
                                onChange={(e) => setSearchValue(e.target.value)}
                                className="pl-8 w-full"
                            />
                        </div>
                        <ScrollArea className="flex-1" viewPortClassName="max-h-[60vh]">
                            {(isLoading || isLoadingAPTriggers) ? (
                                <div className="p-4 text-center text-muted-foreground">Loading triggers...</div>
                            ) : filteredTriggerNodes.length === 0 ? (
                                <div className="p-4 text-center text-muted-foreground">No triggers found</div>
                            ) : (
                                <div className="space-y-1 pr-2">
                                    {filteredTriggerNodes.map((node: any) => (
                                        <button
                                            key={node.id || node.name}
                                            onClick={() => handleTriggerSelect(node)}
                                            className="w-full text-left px-3 py-2 text-sm hover:bg-muted rounded flex items-center gap-2 min-w-0"
                                        >
                                            <div className="flex-shrink-0">
                                                {node.icon ? (
                                                    <img
                                                        src={node.source === 'activepieces' 
                                                            ? node.icon
                                                            : (node.icon.startsWith('http') || node.icon.startsWith('data:')
                                                                ? node.icon
                                                                : `/api/v1/flobyte/nodes/${node.name}/icon`)}
                                                        alt={node.displayName}
                                                        className="w-5 h-5 object-contain dark:invert"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = 'none'
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="w-5 h-5 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                                                        <span className="text-xs font-semibold text-primary">
                                                            {node.displayName?.[0]?.toUpperCase() || node.name?.[0]?.toUpperCase() || 'T'}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0 overflow-hidden">
                                                <div className="flex items-center gap-2 min-w-0 w-full">
                                                    <span className="font-medium truncate flex-1 min-w-0">{node.displayName}</span>
                                                    {node.source && (
                                                        <span className="text-xs text-muted-foreground px-1.5 py-0.5 bg-muted rounded flex-shrink-0">
                                                            {node.source === 'activepieces' ? 'AP' : 'FB'}
                                                        </span>
                                                    )}
                                                </div>
                                                {node.description && (
                                                    <div className="text-xs text-muted-foreground truncate mt-1">
                                                        {node.description}
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </ScrollArea>
                    </div>
                </DialogContent>
            </Dialog>

            <div className="w-full h-full border-r bg-background flex flex-col overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b flex-shrink-0">
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-semibold">Add Nodes</h2>
                    {onClose && (
                        <Button variant="ghost" size="sm" onClick={onClose}>
                            <X className="h-4 w-4" />
                        </Button>
                    )}
                </div>
                {/* Special Nodes */}
                <div className="flex gap-2 mb-3">
                    <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={handleAddTrigger}
                    >
                        <Plus className="h-3 w-3 mr-1" />
                        Trigger
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={handleAddEnd}
                    >
                        <Plus className="h-3 w-3 mr-1" />
                        End
                    </Button>
                </div>
                <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search nodes..."
                        value={searchValue}
                        onChange={(e) => setSearchValue(e.target.value)}
                        className="pl-8"
                    />
                </div>
            </div>

            {/* Categories */}
            <ScrollArea className="flex-1">
                {isLoading ? (
                    <div className="p-4 text-center text-muted-foreground">Loading nodes...</div>
                ) : categories.length === 0 ? (
                    <div className="p-4 text-center text-muted-foreground">No nodes found</div>
                ) : (
                    <div className="p-2">
                        {categories.map((category) => (
                            <div key={category} className="mb-4">
                                <button
                                    onClick={() =>
                                        setSelectedCategory(selectedCategory === category ? null : category)
                                    }
                                    className="w-full text-left px-2 py-1.5 text-sm font-medium text-foreground hover:bg-muted rounded flex items-center justify-between"
                                >
                                    <span>{category}</span>
                                    <span className="text-xs text-muted-foreground">
                                        ({filteredNodes[category].length})
                                    </span>
                                </button>
                                {(selectedCategory === category || !selectedCategory) && (
                                    <div className="mt-1 space-y-1">
                                        {filteredNodes[category].map((node) => (
                                            <button
                                                key={node.name}
                                                onClick={() => handleNodeClick(node)}
                                                className="w-full text-left px-3 py-2 text-sm hover:bg-muted rounded flex items-center gap-2"
                                            >
                                                <div className="flex-shrink-0">
                                                    {node.icon ? (
                                                        <img
                                                            src={node.icon.startsWith('http') || node.icon.startsWith('data:')
                                                                ? node.icon
                                                                : `/api/v1/flobyte/nodes/${node.name}/icon`}
                                                            alt={node.displayName}
                                                            className="w-5 h-5 object-contain dark:invert"
                                                            onError={(e) => {
                                                                e.currentTarget.style.display = 'none'
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="w-5 h-5 rounded bg-primary/10 flex items-center justify-center">
                                                            <span className="text-xs font-semibold text-primary">
                                                                {node.displayName?.[0]?.toUpperCase() || node.name?.[0]?.toUpperCase() || 'N'}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-medium truncate">{node.displayName}</div>
                                                    {node.description && (
                                                        <div className="text-xs text-muted-foreground truncate">
                                                            {node.description}
                                                        </div>
                                                    )}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </ScrollArea>
        </div>
        </>
    )
}

