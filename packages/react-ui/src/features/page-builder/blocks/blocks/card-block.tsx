/**
 * Card Block Component
 * 
 * Block for card containers.
 */

import React from 'react'
import { SchemaRenderer } from '../../schema-component/schema-renderer'
import { BlockInstance } from '../types'

export interface CardBlockProps {
    block: BlockInstance
    children?: React.ReactNode
    onUpdate?: (block: BlockInstance) => void
}

export function CardBlock({ block, children, onUpdate }: CardBlockProps): React.ReactElement {
    return (
        <SchemaRenderer
            schema={block.schema}
            value={undefined}
            children={children}
        />
    )
}

