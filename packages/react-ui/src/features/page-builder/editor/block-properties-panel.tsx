/**
 * Block Properties Panel
 * 
 * Sidebar for editing block properties and settings.
 */

import React, { useState, useEffect } from 'react'
import { BlockInstance, BlockDefinition } from '../blocks/types'
import type { IBlockManager } from '../blocks/types'
import { SchemaRenderer } from '../schema-component/schema-renderer'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface BlockPropertiesPanelProps {
    block: BlockInstance
    blockManager: IBlockManager
    onUpdate: (updates: Partial<BlockInstance>) => void
}

export function BlockPropertiesPanel({
    block,
    blockManager,
    onUpdate,
}: BlockPropertiesPanelProps): React.ReactElement {
    const definition = blockManager.getBlock(block.type)
    
    if (!definition) {
        return (
            <div className="p-4 text-destructive">
                Unknown block type: {block.type}
            </div>
        )
    }
    
    // Use settings schema if available, otherwise use block schema
    const settingsSchema = definition.settingsSchema || definition.defaultSchema
    
    const [localSchema, setLocalSchema] = useState(block.schema)
    
    useEffect(() => {
        setLocalSchema(block.schema)
    }, [block.id, block.schema])
    
    const handleSchemaChange = (newSchema: any) => {
        setLocalSchema(newSchema)
        onUpdate({ schema: newSchema })
    }
    
    return (
        <div className="p-4">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Block Properties</h2>
            </div>
            
            <div className="space-y-4">
                <div>
                    <label className="text-sm font-medium mb-2 block">
                        Block Type
                    </label>
                    <div className="text-sm text-muted-foreground">
                        {definition.title}
                    </div>
                </div>
                
                {definition.description && (
                    <div>
                        <label className="text-sm font-medium mb-2 block">
                            Description
                        </label>
                        <div className="text-sm text-muted-foreground">
                            {definition.description}
                        </div>
                    </div>
                )}
                
                <div>
                    <label className="text-sm font-medium mb-2 block">
                        Settings
                    </label>
                    <div className="border rounded-lg p-4">
                        <SchemaRenderer
                            schema={settingsSchema}
                            value={localSchema['x-component-props'] || {}}
                            onChange={(newValue) => {
                                handleSchemaChange({
                                    ...localSchema,
                                    'x-component-props': {
                                        ...(localSchema['x-component-props'] || {}),
                                        ...newValue,
                                    },
                                })
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}

