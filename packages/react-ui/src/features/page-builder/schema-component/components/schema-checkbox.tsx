/**
 * Schema Checkbox Component
 * 
 * Checkbox component for schema forms.
 */

import React from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { ComponentSchema } from '../types'

export interface SchemaCheckboxProps {
    schema?: ComponentSchema
    value?: boolean
    onChange?: (value: boolean) => void
    errors?: string[]
    name?: string
    'x-component-props'?: Record<string, any>
}

export function SchemaCheckbox({
    schema,
    value = false,
    onChange,
    errors,
    name,
    'x-component-props': componentProps = {},
}: SchemaCheckboxProps): React.ReactElement {
    const {
        disabled,
        readOnly,
        ...restProps
    } = componentProps

    const handleChange = (checked: boolean) => {
        onChange?.(checked)
    }

    // For checkboxes, we keep the inline label since FormItemDecorator will handle the outer label
    // But we need to check if there's a decorator - if not, show the label inline
    return (
        <div className="flex items-center space-x-2">
            <Checkbox
                id={name}
                checked={value}
                onCheckedChange={handleChange}
                disabled={disabled || schema?.['x-disabled']}
                className={errors && errors.length > 0 ? 'border-destructive' : ''}
                {...restProps}
            />
            {errors && errors.length > 0 && (
                <p className="text-sm text-destructive ml-2">{errors[0]}</p>
            )}
        </div>
    )
}

