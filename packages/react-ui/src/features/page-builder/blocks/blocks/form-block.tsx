/**
 * Form Block Component
 * 
 * Block for creating forms.
 */

import React from 'react'
import { SchemaRenderer } from '../../schema-component/schema-renderer'
import { BlockInstance } from '../types'

export interface FormBlockProps {
    block: BlockInstance
    value?: Record<string, any>
    onSubmit?: (data: Record<string, any>) => void
    onUpdate?: (block: BlockInstance) => void
}

export function FormBlock({ block, value, onSubmit, onUpdate }: FormBlockProps): React.ReactElement {
    const handleChange = (newValue: Record<string, any>) => {
        // Update form data
        if (onUpdate) {
            onUpdate({
                ...block,
                schema: {
                    ...block.schema,
                    'x-component-props': {
                        ...block.schema['x-component-props'],
                        formData: newValue,
                    },
                },
            })
        }
    }

    return (
        <SchemaRenderer
            schema={block.schema}
            value={value}
            onChange={handleChange}
        />
    )
}

