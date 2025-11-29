/**
 * Details Field Selector Component
 * 
 * Allows selecting which fields from a collection should be displayed in a details view,
 * and configuring how each field is displayed (format, options, etc.).
 */

import React from 'react'
import type { CollectionDefinition } from '@/features/collections/lib/collections-api'

export interface FieldDisplayConfig {
    format?: 'default' | 'phone' | 'email' | 'currency' | 'date' | 'datetime' | 'time' | 'dropdown' | 'link'
    options?: string[] // For dropdown format
    label?: string // Custom label override
    showAs?: 'text' | 'badge' | 'chip' | 'card'
}

export interface FieldLayoutItem {
    fieldName: string
    columnIndex: number
    order: number
}

export interface DetailsFieldSelectorProps {
    collection: CollectionDefinition | null
    selectedFields: string[]
    fieldConfigs: Record<string, FieldDisplayConfig>
    fieldLayout?: FieldLayoutItem[]
    columns?: number
    useLayoutEditor?: boolean
    onFieldsChange: (fieldNames: string[]) => void
    onFieldConfigsChange: (configs: Record<string, FieldDisplayConfig>) => void
    onLayoutChange?: (layout: FieldLayoutItem[]) => void
    onColumnsChange?: (columns: number) => void
}

import { DetailsLayoutEditor } from './details-layout-editor'

export function DetailsFieldSelector({
    collection,
    selectedFields,
    fieldConfigs,
    fieldLayout = [],
    columns = 1,
    useLayoutEditor = false,
    onFieldsChange,
    onFieldConfigsChange,
    onLayoutChange,
    onColumnsChange,
}: DetailsFieldSelectorProps): React.ReactElement {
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
            <DetailsLayoutEditor
                collection={collection}
                selectedFields={selectedFields}
                fieldConfigs={fieldConfigs}
                fieldLayout={fieldLayout}
                columns={columns}
                onLayoutChange={onLayoutChange || (() => {})}
                onColumnsChange={onColumnsChange || (() => {})}
                onFieldsChange={onFieldsChange}
                onFieldConfigsChange={onFieldConfigsChange}
            />
        </div>
    )
}

