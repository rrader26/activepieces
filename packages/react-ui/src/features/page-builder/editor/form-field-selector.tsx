/**
 * Form Field Selector Component
 * 
 * Allows selecting which fields from a collection should be displayed in a form,
 * and arranging them in a multi-column layout.
 */

import React from 'react'
import type { CollectionDefinition } from '@/features/collections/lib/collections-api'
import type { FieldLayoutItem } from './details-field-selector'
import { FormLayoutEditor } from './form-layout-editor'

export interface FormFieldConfig {
    componentType?: 'Input' | 'Textarea' | 'Select' | 'Checkbox' | 'InputNumber' | 'InputDate'
}

export interface FormFieldSelectorProps {
    collection: CollectionDefinition | null
    selectedFields: string[]
    fieldLayout?: FieldLayoutItem[]
    columns?: number
    fieldConfigs?: Record<string, FormFieldConfig>
    onFieldsChange: (fieldNames: string[]) => void
    onLayoutChange?: (layout: FieldLayoutItem[]) => void
    onColumnsChange?: (columns: number) => void
    onFieldConfigsChange?: (configs: Record<string, FormFieldConfig>) => void
}

export function FormFieldSelector({
    collection,
    selectedFields,
    fieldLayout = [],
    columns = 1,
    fieldConfigs = {},
    onFieldsChange,
    onLayoutChange,
    onColumnsChange,
    onFieldConfigsChange,
}: FormFieldSelectorProps): React.ReactElement {
    if (!collection || !collection.fields) {
        return (
            <div className="text-sm text-muted-foreground">
                Select a collection first
            </div>
        )
    }
    
    return (
        <div className="space-y-4">
            {/* Show Layout Editor directly - it already handles field selection */}
            <FormLayoutEditor
                collection={collection}
                selectedFields={selectedFields}
                fieldLayout={fieldLayout}
                columns={columns}
                fieldConfigs={fieldConfigs}
                onLayoutChange={onLayoutChange || (() => {})}
                onColumnsChange={onColumnsChange || (() => {})}
                onFieldsChange={onFieldsChange}
                onFieldConfigsChange={onFieldConfigsChange}
            />
        </div>
    )
}

