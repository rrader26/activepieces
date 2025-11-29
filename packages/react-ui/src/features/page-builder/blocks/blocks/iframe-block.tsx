/**
 * Iframe Block
 * 
 * Embeds external content via iframe.
 */

import React from 'react'
import { BlockInstance } from '../types'

export interface IframeBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function IframeBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: IframeBlockProps): React.ReactElement {
    const src = block.schema?.['x-component-props']?.src || ''
    const width = block.schema?.['x-component-props']?.width || '100%'
    const height = block.schema?.['x-component-props']?.height || '600px'
    const allowFullScreen = block.schema?.['x-component-props']?.allowFullScreen ?? true
    const styles = block.schema?.['x-component-props']?.styles || {}
    
    if (readonly) {
        if (!src) {
            return (
                <div className="p-4 border rounded-lg bg-muted/50 text-center text-muted-foreground">
                    No iframe source specified
                </div>
            )
        }
        
        return (
            <div style={styles}>
                <iframe
                    src={src}
                    width={width}
                    height={height}
                    allowFullScreen={allowFullScreen}
                    className="border rounded-lg w-full"
                    style={{ border: '1px solid #e5e7eb', ...styles }}
                />
            </div>
        )
    }
    
    // In edit mode, show preview if configured, otherwise show placeholder
    if (!src) {
        return (
            <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
                <div className="text-sm font-medium mb-2 text-primary/70">Iframe Block</div>
                <div className="text-xs text-muted-foreground p-4 border rounded bg-background">
                    Configure iframe source in properties panel
                </div>
            </div>
        )
    }
    
    // Show preview in edit mode
    return (
        <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
            <div className="text-sm font-medium mb-2 text-primary/70">Iframe Block</div>
            <iframe
                src={src}
                width={width}
                height={height}
                allowFullScreen={allowFullScreen}
                className="border rounded-lg w-full"
                style={{ border: '1px solid #e5e7eb', ...styles }}
            />
        </div>
    )
}

