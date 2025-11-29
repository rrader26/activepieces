/**
 * Form Layout Decorator
 * 
 * Provides layout structure for form fields.
 */

import React from 'react'

export interface FormLayoutDecoratorProps {
    title?: string
    description?: string
    children: React.ReactNode
    'x-decorator-props'?: {
        columns?: number
        gap?: number
    }
}

export function FormLayoutDecorator({
    title,
    description,
    children,
    'x-decorator-props': decoratorProps = {},
}: FormLayoutDecoratorProps): React.ReactElement {
    const { columns = 1, gap = 4 } = decoratorProps

    return (
        <div className="space-y-4">
            {title && <h3 className="text-lg font-semibold">{title}</h3>}
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
            <div
                className="grid gap-4"
                style={{
                    gridTemplateColumns: `repeat(${columns}, 1fr)`,
                    gap: `${gap * 0.25}rem`,
                }}
            >
                {children}
            </div>
        </div>
    )
}

