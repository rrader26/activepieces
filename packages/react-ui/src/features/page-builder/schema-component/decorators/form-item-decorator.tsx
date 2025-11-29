/**
 * Form Item Decorator
 * 
 * Wraps form fields with label, description, and error handling.
 * Standalone version that doesn't require FormProvider context.
 */

import React from 'react'
import { Label } from '@/components/ui/label'

export interface FormItemDecoratorProps {
    title?: string
    description?: string
    required?: boolean
    children: React.ReactNode
    errors?: string[]
}

export function FormItemDecorator({
    title,
    description,
    required,
    children,
    errors,
}: FormItemDecoratorProps): React.ReactElement {
    return (
        <div className="space-y-2">
            {title && (
                <Label>
                    {title}
                    {required && <span className="text-destructive ml-1">*</span>}
                </Label>
            )}
            {children}
            {description && (
                <p className="text-sm text-muted-foreground">{description}</p>
            )}
            {errors && errors.length > 0 && (
                <p className="text-sm text-destructive">{errors[0]}</p>
            )}
        </div>
    )
}

