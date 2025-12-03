/**
 * Page User Email Verification Route
 * 
 * Standalone route for verifying page user emails from email links.
 * Handles the /pages/auth/verify-email route with code and userId query params.
 */

import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageVerifyEmail } from '@/features/page-builder/components/page-verify-email'
import { pageAuthApi } from '@/features/page-builder/lib/page-auth-api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, Loader2, CheckCircle2 } from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'

export function PageVerifyEmailRoute(): React.ReactElement {
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const [platformId, setPlatformId] = useState<string | null>(null)
    const [userId, setUserId] = useState<string | null>(null)
    const [email, setEmail] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const [verified, setVerified] = useState(false)
    const [verifying, setVerifying] = useState(false)

    useEffect(() => {
        const code = searchParams.get('code')
        const userIdParam = searchParams.get('userId')

        if (!code || !userIdParam) {
            setError('Missing verification code or user ID')
            setLoading(false)
            return
        }

        setUserId(userIdParam)

        // Look up the user to get platformId and email
        const lookupUser = async () => {
            try {
                const response = await api.get<{ userId: string; platformId: string; email: string }>(
                    `/v1/pages/auth/user/${userIdParam}`
                )
                setPlatformId(response.platformId)
                setEmail(response.email)
                
                // Auto-verify if code is present
                if (code) {
                    await handleVerify(code, response.platformId, userIdParam)
                }
            } catch (err: any) {
                setError(err.response?.data?.error || err.message || 'Failed to look up user')
            } finally {
                setLoading(false)
            }
        }

        lookupUser()
    }, [searchParams])

    const handleVerify = async (verificationCode: string, userPlatformId: string, userUserId: string) => {
        setVerifying(true)
        try {
            await pageAuthApi.verifyEmail({
                userId: userUserId,
                platformId: userPlatformId,
                code: verificationCode,
            })
            setVerified(true)
            // Redirect after 3 seconds
            setTimeout(() => {
                // Try to redirect to the page they were on
                // Check query param first, then localStorage, then default to home
                const returnUrl = searchParams.get('returnUrl') 
                    || localStorage.getItem('page_verification_return_url')
                    || '/'
                // Clear the stored return URL
                localStorage.removeItem('page_verification_return_url')
                navigate(returnUrl)
            }, 3000)
        } catch (err: any) {
            setError(err.response?.data?.error || err.message || 'Failed to verify email')
        } finally {
            setVerifying(false)
        }
    }

    if (loading || verifying) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Card className="w-full max-w-md">
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>{verifying ? 'Verifying email...' : 'Loading verification...'}</span>
                        </div>
                    </CardContent>
                </Card>
            </div>
        )
    }

    if (verified) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardHeader>
                        <CardTitle>Email Verified!</CardTitle>
                        <CardDescription>
                            Your email has been successfully verified.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Alert className="border-green-500 bg-green-50 dark:bg-green-950">
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                            <AlertDescription className="text-green-800 dark:text-green-200">
                                Your email address has been verified. You can now access protected content.
                            </AlertDescription>
                        </Alert>
                        <div className="mt-4 text-center text-sm text-muted-foreground">
                            Redirecting you back...
                        </div>
                    </CardContent>
                </Card>
            </div>
        )
    }

    if (error || !userId || !platformId) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardHeader>
                        <CardTitle>Verification Error</CardTitle>
                        <CardDescription>
                            {error || 'Invalid verification link'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>
                                {error || 'The verification link is invalid or has expired.'}
                            </AlertDescription>
                        </Alert>
                    </CardContent>
                </Card>
            </div>
        )
    }

    // Render the verification component
    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <PageVerifyEmail
                userId={userId}
                platformId={platformId}
                email={email || ''}
                onSuccess={() => {
                    setVerified(true)
                    setTimeout(() => {
                        // Try to redirect to the page they were on
                        // Check query param first, then localStorage, then default to home
                        const returnUrl = searchParams.get('returnUrl') 
                            || localStorage.getItem('page_verification_return_url')
                            || '/'
                        // Clear the stored return URL
                        localStorage.removeItem('page_verification_return_url')
                        navigate(returnUrl)
                    }, 3000)
                }}
            />
        </div>
    )
}

