/**
 * Schema Input Component
 * 
 * Input field component for schema forms.
 */

import React from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ComponentSchema } from '../types'

export interface SchemaInputProps {
    schema?: ComponentSchema
    value?: string | number
    onChange?: (value: string | number) => void
    errors?: string[]
    name?: string
    'x-component-props'?: Record<string, any>
}

export function SchemaInput({
    schema,
    value = '',
    onChange,
    errors,
    name,
    'x-component-props': componentProps = {},
}: SchemaInputProps): React.ReactElement {
    const {
        placeholder,
        type = 'text',
        disabled,
        readOnly,
        ...restProps
    } = componentProps

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let newValue: string | number = e.target.value
        
        // Format phone numbers as user types
        if (type === 'tel' && typeof newValue === 'string') {
            const digits = newValue.replace(/\D/g, '')
            if (digits.length <= 10) {
                if (digits.length > 6) {
                    newValue = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
                } else if (digits.length > 3) {
                    newValue = `(${digits.slice(0, 3)}) ${digits.slice(3)}`
                } else if (digits.length > 0) {
                    newValue = `(${digits}`
                }
            } else if (digits.length === 11 && digits[0] === '1') {
                newValue = `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`
            }
        }
        
        // Format currency
        if (type === 'number' && restProps.step === '0.01' && typeof newValue === 'string') {
            // Allow decimal input for currency
            const numValue = parseFloat(newValue)
            if (!isNaN(numValue)) {
                newValue = numValue
            }
        } else if (type === 'number') {
            newValue = newValue === '' ? '' : Number(newValue)
        }
        
        onChange?.(newValue)
    }

    return (
        <>
            <Input
                id={name}
                type={type}
                value={value}
                onChange={handleChange}
                placeholder={placeholder}
                disabled={disabled || schema?.['x-disabled']}
                readOnly={readOnly || schema?.['x-read-pretty']}
                className={errors && errors.length > 0 ? 'border-destructive' : ''}
                {...restProps}
            />
            {errors && errors.length > 0 && (
                <p className="text-sm text-destructive mt-1">{errors[0]}</p>
            )}
        </>
    )
}

