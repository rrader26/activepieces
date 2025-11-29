/**
 * Navigation Block
 * 
 * Renders the navigation menu from the master page.
 */

import React from 'react'
import { BlockInstance } from '../types'
import { usePage } from '../../lib/pages-hooks'
import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { NavigationMenuItem } from '../../lib/pages-api'

export interface NavigationBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function NavigationBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: NavigationBlockProps): React.ReactElement {
    const masterPageId = block.schema?.['x-component-props']?.masterPageId || ''
    const orientation = block.schema?.['x-component-props']?.orientation || 'horizontal' // 'horizontal' | 'vertical'
    const styles = block.schema?.['x-component-props']?.styles || {}
    const location = useLocation()
    
    const { data: masterPage, isLoading } = usePage(masterPageId, {
        enabled: !!masterPageId,
    })
    
    const navigationMenu = masterPage?.navigationMenu || []
    
    if (readonly) {
        if (!masterPageId) {
            return (
                <div className="p-4 border rounded-lg bg-muted/50 text-center text-muted-foreground">
                    No master page selected
                </div>
            )
        }
        
        if (isLoading) {
            return (
                <div className="p-4 border rounded-lg bg-muted/50 text-center text-muted-foreground">
                    Loading navigation...
                </div>
            )
        }
        
        if (navigationMenu.length === 0) {
            return (
                <div className="p-4 border rounded-lg bg-muted/50 text-center text-muted-foreground">
                    No navigation items configured
                </div>
            )
        }
        
        const navClass = orientation === 'horizontal' 
            ? 'flex items-center gap-4' 
            : 'flex flex-col gap-2'
        
        return (
            <nav className={cn("p-4", navClass)} style={styles}>
                {navigationMenu
                    .sort((a, b) => a.order - b.order)
                    .map((item: NavigationMenuItem) => {
                        const isActive = location.pathname.includes(`/pages/${item.pageId}`)
                        return (
                            <Link
                                key={item.pageId}
                                to={`/pages/${item.pageId}/view`}
                                className={cn(
                                    "px-3 py-2 rounded-md text-sm font-medium transition-colors",
                                    isActive
                                        ? "bg-primary text-primary-foreground"
                                        : "text-foreground hover:bg-muted"
                                )}
                            >
                                {item.label}
                            </Link>
                        )
                    })}
            </nav>
        )
    }
    
    return (
        <div className="p-4 border-2 border-dashed border-primary/30 rounded-lg bg-primary/5">
            <div className="text-sm font-medium mb-2 text-primary/70">Navigation Block</div>
            {masterPageId ? (
                <div className="border rounded-lg p-4 bg-background">
                    <div className="text-xs text-muted-foreground">
                        Navigation menu from master page
                    </div>
                    {navigationMenu.length > 0 && (
                        <div className="mt-2 flex gap-2 flex-wrap">
                            {navigationMenu
                                .sort((a, b) => a.order - b.order)
                                .map((item: NavigationMenuItem) => (
                                    <div
                                        key={item.pageId}
                                        className="px-2 py-1 bg-muted rounded text-xs"
                                    >
                                        {item.label}
                                    </div>
                                ))}
                        </div>
                    )}
                </div>
            ) : (
                <div className="text-xs text-muted-foreground p-4 border rounded bg-background">
                    Select a master page in properties panel
                </div>
            )}
        </div>
    )
}

