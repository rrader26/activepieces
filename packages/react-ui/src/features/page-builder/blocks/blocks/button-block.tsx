/**
 * Button Block Component
 * 
 * Wix-style button block with link and styling support.
 */

import React, { useState } from 'react'
import { BlockInstance } from '../types'
import { Button } from '@/components/ui/button'

export interface ButtonBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function ButtonBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: ButtonBlockProps): React.ReactElement {
    const text = block.schema?.['x-component-props']?.text || 'Button'
    const href = block.schema?.['x-component-props']?.href || '#'
    const target = block.schema?.['x-component-props']?.target || '_self'
    const variant = block.schema?.['x-component-props']?.variant || 'default'
    const styles = block.schema?.['x-component-props']?.styles || {}
    
    const [isEditing, setIsEditing] = useState(false)
    const [localText, setLocalText] = useState(text)
    
    const handleBlur = () => {
        setIsEditing(false)
        if (onUpdate && localText !== text) {
            onUpdate({
                schema: {
                    ...block.schema,
                    'x-component-props': {
                        ...block.schema?.['x-component-props'],
                        text: localText,
                    },
                },
            })
        }
    }
    
    const handleDoubleClick = () => {
        if (!readonly) {
            setIsEditing(true)
        }
    }
    
    const buttonContent = isEditing && !readonly ? (
        <input
            type="text"
            value={localText}
            onChange={(e) => setLocalText(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={(e) => {
                if (e.key === 'Enter') {
                    handleBlur()
                }
            }}
            className="bg-transparent border-none outline-none text-center w-full"
            autoFocus
        />
    ) : (
        localText
    )
    
    if (readonly) {
        return (
            <a href={href} target={target} style={styles}>
                <Button variant={variant as any} style={styles}>
                    {localText}
                </Button>
            </a>
        )
    }
    
    return (
        <div 
            onDoubleClick={handleDoubleClick}
            className="inline-block"
        >
            <Button 
                variant={variant as any} 
                style={styles}
                className="hover:outline hover:outline-2 hover:outline-primary/50"
            >
                {buttonContent}
            </Button>
        </div>
    )
}

