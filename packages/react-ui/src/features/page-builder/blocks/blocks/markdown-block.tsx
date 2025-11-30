/**
 * Markdown Block / Custom Code Block
 * 
 * Displays markdown content or executes custom HTML/JavaScript code securely.
 */

import React from 'react'
import { BlockInstance } from '../types'
import { authenticationSession } from '@/lib/authentication-session'
import { SecureCodeExecutor } from './secure-code-executor'

export interface MarkdownBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function MarkdownBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: MarkdownBlockProps): React.ReactElement {
    const content = block.schema?.['x-component-props']?.content || ''
    const styles = block.schema?.['x-component-props']?.styles || {}
    const mode = block.schema?.['x-component-props']?.mode || 'markdown' // 'markdown' or 'code'
    const html = block.schema?.['x-component-props']?.html || ''
    const javascript = block.schema?.['x-component-props']?.javascript || ''
    const platformId = authenticationSession.getPlatformId() || 'default'
    
    // Simple markdown rendering (basic support - for full markdown, use a library like react-markdown)
    const renderMarkdown = (text: string) => {
        // Basic markdown parsing
        return text
            .split('\n')
            .map((line, i) => {
                // Headers
                if (line.startsWith('# ')) {
                    return <h1 key={i} className="text-2xl font-bold mt-4 mb-2">{line.substring(2)}</h1>
                }
                if (line.startsWith('## ')) {
                    return <h2 key={i} className="text-xl font-bold mt-3 mb-2">{line.substring(3)}</h2>
                }
                if (line.startsWith('### ')) {
                    return <h3 key={i} className="text-lg font-bold mt-2 mb-1">{line.substring(4)}</h3>
                }
                // Bold
                if (line.startsWith('**') && line.endsWith('**')) {
                    return <p key={i} className="font-bold my-2">{line.slice(2, -2)}</p>
                }
                // Empty line
                if (line.trim() === '') {
                    return <br key={i} />
                }
                // Regular paragraph
                return <p key={i} className="my-2">{line}</p>
            })
    }
    
    // Code mode: Execute HTML/JavaScript securely
    if (mode === 'code') {
        if (readonly) {
            return (
                <div style={styles}>
                    {html || javascript ? (
                        <SecureCodeExecutor
                            html={html}
                            javascript={javascript}
                            platformId={platformId}
                            style={styles}
                        />
                    ) : (
                        <div className="text-muted-foreground p-4 border rounded">No code content</div>
                    )}
                </div>
            )
        }
        
        // Edit mode preview
        if (!html && !javascript) {
            return (
                <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
                    <div className="text-sm font-medium mb-2 text-primary/70">Custom Code Block</div>
                    <div className="text-xs text-muted-foreground p-4 border rounded bg-background">
                        Add HTML and JavaScript code in properties panel
                    </div>
                </div>
            )
        }
        
        return (
            <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
                <div className="text-sm font-medium mb-2 text-primary/70">Custom Code Block (Preview)</div>
                <div className="border rounded-lg overflow-hidden" style={styles}>
                    <SecureCodeExecutor
                        html={html}
                        javascript={javascript}
                        platformId={platformId}
                    />
                </div>
            </div>
        )
    }
    
    // Markdown mode: Render markdown
    if (readonly) {
        return (
            <div className="prose max-w-none" style={styles}>
                {content ? (
                    <div>{renderMarkdown(content)}</div>
                ) : (
                    <div className="text-muted-foreground">No content</div>
                )}
            </div>
        )
    }
    
    // In edit mode, show preview if configured
    if (!content) {
        return (
            <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
                <div className="text-sm font-medium mb-2 text-primary/70">Markdown Block</div>
                <div className="text-xs text-muted-foreground p-4 border rounded bg-background">
                    Add markdown content in properties panel
                </div>
            </div>
        )
    }
    
    // Show preview in edit mode (same as readonly but with border)
    return (
        <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
            <div className="text-sm font-medium mb-2 text-primary/70">Markdown Block</div>
            <div className="border rounded-lg p-4 bg-background prose max-w-none" style={styles}>
                {renderMarkdown(content)}
            </div>
        </div>
    )
}

