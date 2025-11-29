/**
 * Grid Card Block
 * 
 * Displays collection data in a grid of cards.
 */

import React from 'react'
import { BlockInstance } from '../types'

export interface GridCardBlockProps {
    block: BlockInstance
    onUpdate: (updates: Partial<BlockInstance>) => void
}

export function GridCardBlock({ block, onUpdate }: GridCardBlockProps): React.ReactElement {
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''

    return (
        <div className="p-4 border rounded-lg">
            <div className="text-sm font-medium mb-2">Grid Card Block</div>
            {collectionName ? (
                <div className="text-xs text-muted-foreground">
                    Collection: {collectionName}
                </div>
            ) : (
                <div className="text-xs text-muted-foreground">
                    Configure collection in properties panel
                </div>
            )}
        </div>
    )
}

