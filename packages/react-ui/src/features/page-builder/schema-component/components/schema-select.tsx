/**
 * Schema Select Component
 * 
 * Select dropdown component for schema forms.
 */

import React, { useMemo } from 'react'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { ComponentSchema } from '../types'
import { useCollectionRecords } from '@/features/collections/lib/collections-hooks'
import { Loader2 } from 'lucide-react'

export interface SchemaSelectProps {
    schema?: ComponentSchema
    value?: string | number
    onChange?: (value: string | number) => void
    errors?: string[]
    name?: string
    'x-component-props'?: {
        options?: Array<{ label: string; value: string | number }>
        placeholder?: string
        disabled?: boolean
        // Collection-based dropdown props
        dropdownCollection?: string
        dropdownLabelField?: string
        dropdownValueField?: string
    }
}

export function SchemaSelect({
    schema,
    value,
    onChange,
    errors,
    name,
    'x-component-props': componentProps = {},
}: SchemaSelectProps): React.ReactElement {
    const { 
        options = [], 
        placeholder, 
        disabled,
        dropdownCollection,
        dropdownLabelField,
        dropdownValueField = 'id',
    } = componentProps

    // Fetch records from collection if dropdownCollection is specified
    const { data: recordsData, isLoading: recordsLoading } = useCollectionRecords(
        dropdownCollection || '',
        { enabled: !!dropdownCollection }
    )

    // Generate options from collection records
    const collectionOptions = useMemo(() => {
        if (!dropdownCollection || !recordsData?.records || !dropdownLabelField) {
            return []
        }
        
        return recordsData.records.map((record: any) => ({
            label: String(record[dropdownLabelField] || record.id),
            value: record[dropdownValueField] || record.id,
        }))
    }, [dropdownCollection, recordsData, dropdownLabelField, dropdownValueField])

    // Use collection options if available, otherwise use provided options
    // If both are provided, collection takes precedence
    const finalOptions = dropdownCollection ? collectionOptions : (options.length > 0 ? options : [])

    const handleChange = (newValue: string) => {
        onChange?.(newValue)
    }

    if (dropdownCollection && recordsLoading) {
        return (
            <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Loading options...</span>
            </div>
        )
    }

    return (
        <>
            <Select
                value={value?.toString()}
                onValueChange={handleChange}
                disabled={disabled || schema?.['x-disabled']}
            >
                <SelectTrigger
                    id={name}
                    className={errors && errors.length > 0 ? 'border-destructive' : ''}
                >
                    <SelectValue placeholder={placeholder || 'Select an option'} />
                </SelectTrigger>
                <SelectContent>
                    {finalOptions.map((option) => (
                        <SelectItem key={option.value.toString()} value={option.value.toString()}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {errors && errors.length > 0 && (
                <p className="text-sm text-destructive mt-1">{errors[0]}</p>
            )}
        </>
    )
}

