/**
 * Data Block Component
 * 
 * Block for displaying data from collections.
 */

import React from 'react'
import { SchemaRenderer } from '../../schema-component/schema-renderer'
import { BlockInstance } from '../types'

export interface DataBlockProps {
    block: BlockInstance
    data?: any
    onUpdate?: (block: BlockInstance) => void
}

export function DataBlock({ block, data, onUpdate }: DataBlockProps): React.ReactElement {
    return (
        <SchemaRenderer
            schema={block.schema}
            value={data}
            onChange={(newValue) => {
                onUpdate?.({
                    ...block,
                    schema: {
                        ...block.schema,
                        'x-component-props': {
                            ...block.schema['x-component-props'],
                            data: newValue,
                        },
                    },
                })
            }}
        />
    )
}

