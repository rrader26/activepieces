/**
 * Text Block Component
 * 
 * Wix-style text block with WYSIWYG inline editing.
 */

import React, { useState, useRef, useEffect } from 'react'
import { BlockInstance } from '../types'

export interface TextBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function TextBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: TextBlockProps): React.ReactElement {
    const content = block.schema?.['x-component-props']?.content || 'Click to edit text...'
    const tag = block.schema?.['x-component-props']?.tag || 'p'
    const styles = block.schema?.['x-component-props']?.styles || {}
    
    const [isEditing, setIsEditing] = useState(false)
    const [localContent, setLocalContent] = useState(content)
    const elementRef = useRef<HTMLElement>(null)
    
    useEffect(() => {
        setLocalContent(content)
    }, [content])
    
    const handleBlur = () => {
        setIsEditing(false)
        if (onUpdate && elementRef.current) {
            const newContent = elementRef.current.textContent || ''
            if (newContent !== content) {
                onUpdate({
                    schema: {
                        ...block.schema,
                        'x-component-props': {
                            ...block.schema?.['x-component-props'],
                            content: newContent,
                        },
                    },
                })
            }
        }
    }
    
    const handleClick = () => {
        if (!readonly && !isEditing) {
            setIsEditing(true)
            // Focus and select all text
            setTimeout(() => {
                if (elementRef.current) {
                    elementRef.current.focus()
                    const range = document.createRange()
                    range.selectNodeContents(elementRef.current)
                    const selection = window.getSelection()
                    selection?.removeAllRanges()
                    selection?.addRange(range)
                }
            }, 0)
        }
    }
    
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && tag === 'p') {
            // Allow Enter for paragraphs
            return
        }
        if (e.key === 'Enter' && (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6')) {
            // For headings, blur on Enter
            e.preventDefault()
            elementRef.current?.blur()
        }
        if (e.key === 'Escape') {
            elementRef.current?.blur()
        }
    }
    
    if (readonly) {
        const Tag = tag as keyof JSX.IntrinsicElements
        return (
            <Tag 
                style={styles}
            >
                {localContent}
            </Tag>
        )
    }
    
    // Use React.createElement to avoid complex union type issues
    return React.createElement(
        tag,
        {
            ref: elementRef,
            style: styles,
            contentEditable: isEditing,
            suppressContentEditableWarning: true,
            onBlur: handleBlur,
            onClick: handleClick,
            onKeyDown: handleKeyDown,
            className: `
                ${isEditing 
                    ? 'outline-none focus:ring-2 focus:ring-primary/50 rounded px-2 py-1 bg-primary/5' 
                    : 'cursor-text hover:outline hover:outline-1 hover:outline-dashed hover:outline-primary/50 rounded px-2 py-1 min-h-[1.5em]'
                }
                transition-all
            `,
        },
        localContent
    )
}

