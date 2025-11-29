/**
 * Schema Button Component
 * 
 * Button component for schema forms.
 */

import React from 'react'
import { Button } from '@/components/ui/button'
import { ComponentSchema } from '../types'

export interface SchemaButtonProps {
    schema?: ComponentSchema
    onClick?: () => void
    'x-component-props'?: {
        variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
        size?: 'default' | 'sm' | 'lg' | 'icon'
        disabled?: boolean
    }
    children?: React.ReactNode
}

export function SchemaButton({
    schema,
    onClick,
    'x-component-props': componentProps = {},
    children,
}: SchemaButtonProps): React.ReactElement {
    const { variant = 'default', size = 'default', disabled } = componentProps

    return (
        <Button
            variant={variant}
            size={size}
            onClick={onClick}
            disabled={disabled || schema?.['x-disabled']}
        >
            {children || schema?.title || 'Button'}
        </Button>
    )
}

