/**
 * Image Block Component
 * 
 * Wix-style image block with URL and styling support.
 */

import React from 'react'
import { BlockInstance } from '../types'
import { Image as ImageIcon } from 'lucide-react'

export interface ImageBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function ImageBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: ImageBlockProps): React.ReactElement {
    const src = block.schema?.['x-component-props']?.src || ''
    const alt = block.schema?.['x-component-props']?.alt || 'Image'
    const width = block.schema?.['x-component-props']?.width || '100%'
    const height = block.schema?.['x-component-props']?.height || 'auto'
    const styles = block.schema?.['x-component-props']?.styles || {}
    
    if (!src) {
        return (
            <div 
                className="flex items-center justify-center border-2 border-dashed border-muted-foreground/50 rounded p-8 bg-muted/20"
                style={{ minHeight: '200px', ...styles }}
            >
                <div className="text-center text-muted-foreground">
                    <ImageIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No image selected</p>
                    {!readonly && (
                        <p className="text-xs mt-1">Configure image in properties panel</p>
                    )}
                </div>
            </div>
        )
    }
    
    return (
        <div className={readonly ? '' : 'relative group'}>
            <img
                src={src}
                alt={alt}
                width={width}
                height={height}
                style={{
                    maxWidth: '100%',
                    height: height === 'auto' ? 'auto' : height,
                    ...styles,
                }}
                className={readonly ? '' : 'hover:outline hover:outline-2 hover:outline-primary/50 rounded transition-all'}
            />
            {!readonly && (
                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity rounded flex items-center justify-center pointer-events-none">
                    <span className="text-xs text-primary font-medium bg-background px-2 py-1 rounded shadow border border-border">
                        Click to edit image
                    </span>
                </div>
            )}
        </div>
    )
}

