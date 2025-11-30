/**
 * Page Login Block
 * 
 * Block that displays a login form for page users.
 */

import React, { useState } from 'react'
import { BlockInstance } from '../types'
import { PageLoginForm } from '../../components/page-login-form'
import { PageRegisterForm } from '../../components/page-register-form'
import { authenticationSession } from '@/lib/authentication-session'

export interface PageLoginBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function PageLoginBlock({
    block,
    readonly = false,
}: PageLoginBlockProps): React.ReactElement {
    const [showRegister, setShowRegister] = useState(false)
    const platformId = authenticationSession.getPlatformId() || ''
    
    const mode = block.schema?.['x-component-props']?.mode || 'login' // 'login' or 'register' or 'both'
    const showRegisterLink = block.schema?.['x-component-props']?.showRegisterLink !== false
    const showLoginLink = block.schema?.['x-component-props']?.showLoginLink !== false

    const handleSuccess = () => {
        // Reload page to reflect authenticated state
        window.location.reload()
    }

    if (readonly) {
        // In edit mode, show preview
        return (
            <div className="border-2 border-dashed border-muted-foreground/50 rounded-lg p-8">
                <div className="text-center text-muted-foreground">
                    <p className="font-medium">Login Block</p>
                    <p className="text-sm mt-1">
                        {mode === 'both' ? 'Login/Register Form' : mode === 'register' ? 'Register Form' : 'Login Form'}
                    </p>
                </div>
            </div>
        )
    }

    if (mode === 'both') {
        return (
            <div>
                {showRegister ? (
                    <PageRegisterForm
                        platformId={platformId}
                        onSuccess={handleSuccess}
                        showLoginLink={showLoginLink}
                        onSwitchToLogin={() => setShowRegister(false)}
                    />
                ) : (
                    <PageLoginForm
                        platformId={platformId}
                        onSuccess={handleSuccess}
                        showRegisterLink={showRegisterLink}
                        onSwitchToRegister={() => setShowRegister(true)}
                    />
                )}
            </div>
        )
    }

    if (mode === 'register') {
        return (
            <PageRegisterForm
                platformId={platformId}
                onSuccess={handleSuccess}
                showLoginLink={showLoginLink}
                onSwitchToLogin={() => setShowRegister(false)}
            />
        )
    }

    // Default: login mode
    return (
        <PageLoginForm
            platformId={platformId}
            onSuccess={handleSuccess}
            showRegisterLink={showRegisterLink}
            onSwitchToRegister={() => setShowRegister(true)}
        />
    )
}

