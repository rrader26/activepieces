/**
 * Button Block Component
 * 
 * Wix-style button block with link and styling support.
 */

import React, { useState } from 'react'
import { BlockInstance } from '../types'
import { Button } from '@/components/ui/button'
import { pagesApi } from '@/features/page-builder/lib/pages-api'
import { resolvePayload } from '@/features/page-builder/lib/payload-resolver'
import { useToast } from '@/components/ui/use-toast'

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
    const { toast } = useToast()
    const text = block.schema?.['x-component-props']?.text || 'Button'
    const href = block.schema?.['x-component-props']?.href || '#'
    const target = block.schema?.['x-component-props']?.target || '_self'
    const variant = block.schema?.['x-component-props']?.variant || 'default'
    const styles = block.schema?.['x-component-props']?.styles || {}
    const flowId = block.schema?.['x-component-props']?.flowId
    const [isEditing, setIsEditing] = useState(false)
    const [localText, setLocalText] = useState(text)
    const [isExecuting, setIsExecuting] = useState(false)
    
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

    const handleClick = async (e: React.MouseEvent) => {
        // If flow is configured, execute it instead of following the link
        const flowPayloadConfig = block.schema?.['x-component-props']?.flowPayloadConfig
        if (flowId && readonly) {
            e.preventDefault()
            setIsExecuting(true)
            try {
                // Resolve payload using configured mappings or default
                const payload = resolvePayload(flowPayloadConfig, {
                    source: 'button',
                    buttonId: block.id,
                    buttonText: text,
                    timestamp: new Date().toISOString(),
                })
                
                await pagesApi.executeFlow({
                    flowId,
                    payload,
                    async: true,
                })
                toast({
                    title: 'Flow triggered',
                    description: 'Flow execution started successfully.',
                })
            } catch (error: any) {
                toast({
                    title: 'Error',
                    description: error?.message || 'Failed to execute flow. Please try again.',
                    variant: 'destructive',
                })
            } finally {
                setIsExecuting(false)
            }
        }
        // If no flow, let the link behavior proceed normally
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
            <a 
                href={flowId ? '#' : href} 
                target={target} 
                style={styles}
                onClick={handleClick}
            >
                <Button 
                    variant={variant as any} 
                    style={styles}
                    disabled={isExecuting}
                >
                    {isExecuting ? 'Executing...' : localText}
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

