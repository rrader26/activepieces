import React, { useState, useMemo } from 'react'
import { useFlobyteNodes } from '../lib/flobyte-hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Search, X, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

interface NodePaletteProps {
    onNodeSelect?: (node: any) => void
    isOpen?: boolean
    onClose?: () => void
}

export const NodePalette: React.FC<NodePaletteProps> = ({ onNodeSelect, isOpen = true, onClose }) => {
    const { data: nodes = [], isLoading } = useFlobyteNodes()
    const [searchValue, setSearchValue] = useState('')
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

    // Group nodes by category
    const nodesByCategory = useMemo(() => {
        const grouped: Record<string, any[]> = {}
        nodes.forEach((node: any) => {
            const category = node.category || 'Other'
            if (!grouped[category]) {
                grouped[category] = []
            }
            grouped[category].push(node)
        })
        return grouped
    }, [nodes])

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
        if (onNodeSelect) {
            onNodeSelect(node)
        }
    }

    const handleAddTrigger = () => {
        if (onNodeSelect) {
            onNodeSelect({
                name: 'trigger',
                displayName: 'Trigger',
                description: 'Start point for the flow',
                category: 'Trigger',
                icon: '',
            })
        }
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
        <div className="w-80 h-full border-r bg-background flex flex-col">
            {/* Header */}
            <div className="p-4 border-b">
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
    )
}

