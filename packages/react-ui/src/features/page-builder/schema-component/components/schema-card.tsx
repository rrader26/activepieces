/**
 * Schema Card Component
 * 
 * Card container component for schema layouts.
 */

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { ComponentSchema } from '../types'

export interface SchemaCardProps {
    schema?: ComponentSchema
    'x-component-props'?: Record<string, any>
    children?: React.ReactNode
}

export function SchemaCard({
    schema,
    'x-component-props': componentProps = {},
    children,
}: SchemaCardProps): React.ReactElement {
    return (
        <Card {...componentProps}>
            {(schema?.title || schema?.description) && (
                <CardHeader>
                    {schema?.title && <CardTitle>{schema.title}</CardTitle>}
                    {schema?.description && <CardDescription>{schema.description}</CardDescription>}
                </CardHeader>
            )}
            {children && <CardContent>{children}</CardContent>}
        </Card>
    )
}

