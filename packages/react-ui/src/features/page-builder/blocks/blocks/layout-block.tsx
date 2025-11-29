/**
 * Layout Block Component
 * 
 * Block for organizing other blocks in a layout.
 */

import React from 'react'
import { SchemaRenderer } from '../../schema-component/schema-renderer'
import { BlockInstance } from '../types'

export interface LayoutBlockProps {
    block: BlockInstance
    children?: React.ReactNode
    onUpdate?: (block: BlockInstance) => void
}

export function LayoutBlock({ block, children, onUpdate }: LayoutBlockProps): React.ReactElement {
    return (
        <SchemaRenderer
            schema={block.schema}
            value={undefined}
            children={children}
        />
    )
}

