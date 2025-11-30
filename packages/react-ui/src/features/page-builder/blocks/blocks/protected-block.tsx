/**
 * Protected Block
 * 
 * A container block that protects its children with authentication.
 * If user is not authenticated, shows login/register form automatically.
 * If authenticated, displays the protected content.
 */

import React, { useState } from 'react'
import { BlockInstance } from '../types'
import { BlockRenderer } from '../../editor/block-renderer'
import { PageLoginForm } from '../../components/page-login-form'
import { PageRegisterForm } from '../../components/page-register-form'
import { PageVerifyEmail } from '../../components/page-verify-email'
import { usePageUser } from '../../lib/page-auth-hooks'
import { Loader2 } from 'lucide-react'
import { authenticationSession } from '@/lib/authentication-session'
import { useDroppable } from '@dnd-kit/core'
import { cn } from '@/lib/utils'
import type { IBlockManager } from '../types'
import { blockManager as defaultBlockManager } from '../block-manager'
import { useQueryClient } from '@tanstack/react-query'

export interface ProtectedBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
    childBlocks?: BlockInstance[]
    allBlocks?: BlockInstance[]
    blockManager?: IBlockManager
    onBlockSelect?: (blockId: string | null) => void
    selectedBlockId?: string | null
    onBlockDelete?: (blockId: string) => void
    onBlockUpdate?: (blockId: string, updates: Partial<BlockInstance>) => void
}

export function ProtectedBlock({
    block,
    readonly = false,
    childBlocks = [],
    allBlocks = [],
    blockManager: blockManagerProp,
    onBlockSelect,
    selectedBlockId,
    onBlockDelete,
    onBlockUpdate,
}: ProtectedBlockProps): React.ReactElement {
    const blockManager = blockManagerProp || defaultBlockManager
    const platformId = authenticationSession.getPlatformId() || ''
    const queryClient = useQueryClient()
    const [showRegister, setShowRegister] = useState(false)
    const [isChecking, setIsChecking] = React.useState(true)
    const [needsAuth, setNeedsAuth] = React.useState(false)
    
    const { data: user, isLoading, error } = usePageUser()

    const mode = block.schema?.['x-component-props']?.mode || 'both' // 'login', 'register', or 'both'
    const showRegisterLink = block.schema?.['x-component-props']?.showRegisterLink !== false
    const showLoginLink = block.schema?.['x-component-props']?.showLoginLink !== false

    React.useEffect(() => {
        // Check if we have a page user token
        const token = localStorage.getItem('page_user_token')
        const tokenPlatformId = localStorage.getItem('page_user_platform_id')

        if (!token || tokenPlatformId !== platformId) {
            setIsChecking(false)
            setNeedsAuth(true)
            return
        }

        // If we have a token, verify it's valid by checking user query
        if (!isLoading) {
            setIsChecking(false)
            if (error || !user) {
                // Token is invalid or expired
                localStorage.removeItem('page_user_token')
                localStorage.removeItem('page_user_platform_id')
                setNeedsAuth(true)
            } else {
                // User is authenticated
                setNeedsAuth(false)
            }
        }
    }, [platformId, isLoading, error, user])

    const handleAuthSuccess = async () => {
        // Invalidate and refetch user data to get updated verification status
        await queryClient.invalidateQueries({ queryKey: ['page-auth', 'me'] })
        // Wait a moment for the query to refetch
        setTimeout(() => {
            setNeedsAuth(false)
        }, 200)
    }

    // In edit mode, show droppable area for protected content
    if (readonly) {
        // Render mode - show protected content or auth form
        // (authentication check happens below)
    } else {
        // Edit mode - show droppable area
        const { setNodeRef, isOver } = useDroppable({
            id: `protected-${block.id}`,
            data: {
                type: 'protected-container',
                parentBlockId: block.id,
            },
        })

        return (
            <div className="border-2 border-dashed border-blue-500/50 rounded-lg p-4 bg-blue-50/50 dark:bg-blue-950/20">
                <div className="mb-2">
                    <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                        <span className="text-sm font-semibold">Protected Content</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                        {childBlocks.length} block{childBlocks.length !== 1 ? 's' : ''} protected
                    </p>
                </div>
                <div
                    ref={setNodeRef}
                    data-dnd-container="protected"
                    className={cn(
                        "min-h-[200px] rounded-lg p-3 transition-colors space-y-2 relative",
                        isOver ? "bg-blue-100/50 dark:bg-blue-900/30 border-2 border-blue-500 border-dashed" : "bg-transparent border border-dashed border-transparent"
                    )}
                    style={{
                        // Ensure the droppable area is properly sized and clickable
                        minHeight: '200px',
                        position: 'relative',
                        // Ensure pointer events work for drag and drop - this is critical!
                        pointerEvents: 'auto',
                        zIndex: isOver ? 10 : 1,
                    }}
                    onClick={(e) => {
                        // Prevent clicks from bubbling to canvas
                        e.stopPropagation()
                    }}
                    onDragOver={(e) => {
                        // Prevent native drag over from bubbling
                        e.preventDefault()
                        e.stopPropagation()
                    }}
                    onDrop={(e) => {
                        // Prevent native drop from bubbling to canvas
                        e.preventDefault()
                        e.stopPropagation()
                    }}
                >
                    {childBlocks.length > 0 ? (
                        childBlocks.map((childBlock) => (
                            <div
                                key={childBlock.id}
                                className={cn(
                                    "relative group border border-border rounded p-2 bg-background",
                                    selectedBlockId === childBlock.id && "ring-2 ring-primary"
                                )}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onBlockSelect?.(childBlock.id)
                                }}
                            >
                                <BlockRenderer
                                    block={childBlock}
                                    blockManager={blockManager}
                                    readonly={readonly}
                                    onUpdate={onBlockUpdate ? (updates) => onBlockUpdate(childBlock.id, updates) : undefined}
                                    page={{ blocks: allBlocks }}
                                    onBlockSelect={onBlockSelect}
                                    selectedBlockId={selectedBlockId}
                                    onBlockDelete={onBlockDelete}
                                    onBlockUpdate={onBlockUpdate}
                                />
                                {onBlockDelete && (
                                    <button
                                        className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-destructive text-destructive-foreground rounded p-1 text-xs"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            onBlockDelete(childBlock.id)
                                        }}
                                    >
                                        ×
                                    </button>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className={cn(
                            "text-xs text-muted-foreground text-center py-8 transition-opacity",
                            isOver ? "opacity-100 text-blue-600 dark:text-blue-400 font-medium" : "opacity-60"
                        )}>
                            {isOver ? "Drop block here to protect it" : "Drag blocks here to protect them"}
                        </div>
                    )}
                </div>
            </div>
        )
    }

    // Still checking authentication
    if (isChecking) {
        return (
            <div className="flex items-center justify-center min-h-[200px]">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
        )
    }

    // Needs authentication - show login/register form
    if (needsAuth) {
        if (mode === 'both') {
            return (
                <div className="min-h-[400px] flex items-center justify-center bg-background p-4">
                    {showRegister ? (
                        <PageRegisterForm
                            platformId={platformId}
                            onSuccess={handleAuthSuccess}
                            onRegistered={(userId, email) => {
                                // After registration, refresh user data to check verification status
                                // The form will show email verification automatically
                                // Don't call handleAuthSuccess yet - wait for email verification
                            }}
                            showLoginLink={showLoginLink}
                            onSwitchToLogin={() => setShowRegister(false)}
                        />
                    ) : (
                        <PageLoginForm
                            platformId={platformId}
                            onSuccess={handleAuthSuccess}
                            showRegisterLink={showRegisterLink}
                            onSwitchToRegister={() => setShowRegister(true)}
                        />
                    )}
                </div>
            )
        }

        if (mode === 'register') {
            return (
                <div className="min-h-[400px] flex items-center justify-center bg-background p-4">
                    <PageRegisterForm
                        platformId={platformId}
                        onSuccess={handleAuthSuccess}
                        onRegistered={(userId, email) => {
                            // After registration, refresh user data to check verification status
                            // The form will show email verification automatically
                        }}
                        showLoginLink={showLoginLink}
                        onSwitchToLogin={() => setShowRegister(false)}
                    />
                </div>
            )
        }

        // Default: login mode
        return (
            <div className="min-h-[400px] flex items-center justify-center bg-background p-4">
                <PageLoginForm
                    platformId={platformId}
                    onSuccess={handleAuthSuccess}
                    showRegisterLink={showRegisterLink}
                    onSwitchToRegister={() => setShowRegister(true)}
                />
            </div>
        )
    }

    // User is authenticated but email not verified
    if (user && !user.verified) {
        return (
            <div className="min-h-[400px] flex items-center justify-center bg-background p-4">
                <PageVerifyEmail
                    userId={user.id}
                    platformId={platformId}
                    email={user.email}
                    onSuccess={handleAuthSuccess}
                />
            </div>
        )
    }

    // User is authenticated and verified - render protected content
    if (childBlocks.length === 0) {
        return (
            <div className="border-2 border-dashed border-muted-foreground/50 rounded-lg p-8 text-center text-muted-foreground">
                <p className="font-medium">Protected Block</p>
                <p className="text-sm mt-1">No protected content. Add blocks to this protected area.</p>
            </div>
        )
    }

    return (
        <div className="protected-content space-y-4">
            {childBlocks.map(childBlock => (
                <div key={childBlock.id}>
                    <BlockRenderer
                        block={childBlock}
                        blockManager={blockManager}
                        readonly={readonly}
                        page={{ blocks: allBlocks }}
                        onBlockSelect={onBlockSelect}
                        selectedBlockId={selectedBlockId}
                        onBlockDelete={onBlockDelete}
                        onBlockUpdate={onBlockUpdate}
                    />
                </div>
            ))}
        </div>
    )
}

