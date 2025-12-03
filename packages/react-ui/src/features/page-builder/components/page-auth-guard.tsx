/**
 * Page Authentication Guard
 * 
 * Protects pages that require authentication by checking for valid page user token.
 */

import React, { useEffect, useState } from 'react'
import { usePageUser } from '../lib/page-auth-hooks'
import { PageLoginForm } from './page-login-form'
import { PageVerifyEmail } from './page-verify-email'
import { Loader2 } from 'lucide-react'
import { authenticationSession } from '@/lib/authentication-session'

export interface PageAuthGuardProps {
    platformId: string
    requiresAuth: boolean
    children: React.ReactNode
}

export function PageAuthGuard({
    platformId,
    requiresAuth,
    children,
}: PageAuthGuardProps): React.ReactElement {
    const [isChecking, setIsChecking] = useState(true)
    const [needsAuth, setNeedsAuth] = useState(false)
    const { data: user, isLoading, error } = usePageUser()

    useEffect(() => {
        if (!requiresAuth) {
            setIsChecking(false)
            setNeedsAuth(false)
            return
        }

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
                
                // Check if email needs verification
                if (!user.verified) {
                    // Show email verification component
                    return
                }
            }
        }
    }, [requiresAuth, platformId, isLoading, error, user])

    // If page doesn't require auth, render children
    if (!requiresAuth) {
        return <>{children}</>
    }

    // Still checking authentication
    if (isChecking) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    // Needs authentication
    if (needsAuth) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-4">
                <PageLoginForm
                    platformId={platformId}
                    onSuccess={() => {
                        setNeedsAuth(false)
                        window.location.reload()
                    }}
                />
            </div>
        )
    }

    // User is authenticated but email not verified
    if (user && !user.verified) {
        // Store current URL for redirect after verification
        useEffect(() => {
            const currentUrl = window.location.pathname + window.location.search
            localStorage.setItem('page_verification_return_url', currentUrl)
        }, [])
        
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-4">
                <PageVerifyEmail
                    userId={user.id}
                    platformId={platformId}
                    email={user.email}
                    onSuccess={() => {
                        window.location.reload()
                    }}
                />
            </div>
        )
    }

    // User is authenticated and verified - render children
    return <>{children}</>
}

