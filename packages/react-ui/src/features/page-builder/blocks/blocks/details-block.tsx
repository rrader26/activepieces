/**
 * Details Block
 * 
 * Displays a single record's details from a collection.
 */

import React from 'react'
import { BlockInstance } from '../types'

export interface DetailsBlockProps {
    block: BlockInstance
    onUpdate: (updates: Partial<BlockInstance>) => void
}

export function DetailsBlock({ block, onUpdate }: DetailsBlockProps): React.ReactElement {
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''

    return (
        <div className="p-4 border rounded-lg">
            <div className="text-sm font-medium mb-2">Details Block</div>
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

