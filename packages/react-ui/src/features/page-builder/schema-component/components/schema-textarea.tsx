/**
 * Schema Textarea Component
 * 
 * Textarea component for schema forms.
 */

import React from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { ComponentSchema } from '../types'

export interface SchemaTextareaProps {
    schema?: ComponentSchema
    value?: string
    onChange?: (value: string) => void
    errors?: string[]
    name?: string
    'x-component-props'?: {
        placeholder?: string
        rows?: number
        disabled?: boolean
        readOnly?: boolean
    }
}

export function SchemaTextarea({
    schema,
    value = '',
    onChange,
    errors,
    name,
    'x-component-props': componentProps = {},
}: SchemaTextareaProps): React.ReactElement {
    const { placeholder, rows = 4, disabled, readOnly } = componentProps

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        onChange?.(e.target.value)
    }

    return (
        <>
            <Textarea
                id={name}
                value={value}
                onChange={handleChange}
                placeholder={placeholder}
                rows={rows}
                disabled={disabled || schema?.['x-disabled']}
                readOnly={readOnly || schema?.['x-read-pretty']}
                className={errors && errors.length > 0 ? 'border-destructive' : ''}
            />
            {errors && errors.length > 0 && (
                <p className="text-sm text-destructive mt-1">{errors[0]}</p>
            )}
        </>
    )
}

