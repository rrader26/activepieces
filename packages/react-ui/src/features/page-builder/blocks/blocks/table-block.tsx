/**
 * Table Block
 * 
 * Displays collection data in a table format.
 */

import React from 'react'
import { BlockInstance } from '../types'

export interface TableBlockProps {
    block: BlockInstance
    onUpdate: (updates: Partial<BlockInstance>) => void
}

export function TableBlock({ block, onUpdate }: TableBlockProps): React.ReactElement {
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''

    return (
        <div className="p-4 border rounded-lg">
            <div className="text-sm font-medium mb-2">Table Block</div>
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

