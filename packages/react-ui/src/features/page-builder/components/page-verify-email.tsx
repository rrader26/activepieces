/**
 * Page Email Verification Component
 * 
 * Component for verifying email with OTP code.
 */

import React, { useState, useEffect } from 'react'
import { useVerifyEmail, useResendVerification } from '../lib/page-auth-hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2 } from 'lucide-react'

export interface PageVerifyEmailProps {
    userId: string
    platformId: string
    email: string
    onSuccess?: () => void
}

export function PageVerifyEmail({
    userId,
    platformId,
    email,
    onSuccess,
}: PageVerifyEmailProps): React.ReactElement {
    const [code, setCode] = useState('')
    const [resendCooldown, setResendCooldown] = useState(0)
    const verifyEmail = useVerifyEmail()
    const resendVerification = useResendVerification()

    useEffect(() => {
        // Check URL params for verification code
        const params = new URLSearchParams(window.location.search)
        const codeParam = params.get('code')
        const userIdParam = params.get('userId')
        
        if (codeParam && userIdParam === userId) {
            setCode(codeParam)
            handleVerify(codeParam)
        }
    }, [userId])

    useEffect(() => {
        if (resendCooldown > 0) {
            const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000)
            return () => clearTimeout(timer)
        }
    }, [resendCooldown])

    const handleVerify = async (verificationCode?: string) => {
        const codeToUse = verificationCode || code
        if (!codeToUse) return

        try {
            await verifyEmail.mutateAsync({
                userId,
                platformId,
                code: codeToUse,
            })
            onSuccess?.()
        } catch (error) {
            // Error is handled by the hook
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        await handleVerify()
    }

    const handleResend = async () => {
        try {
            await resendVerification.mutateAsync({
                userId,
                platformId,
            })
            setResendCooldown(60) // 60 second cooldown
        } catch (error) {
            // Error is handled by the hook
        }
    }

    return (
        <Card className="w-full max-w-md mx-auto">
            <CardHeader>
                <CardTitle>Verify Your Email</CardTitle>
                <CardDescription>
                    We've sent a verification code to {email}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="code">Verification Code</Label>
                        <Input
                            id="code"
                            type="text"
                            placeholder="000000"
                            value={code}
                            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            maxLength={6}
                            required
                            autoFocus
                            className="text-center text-2xl tracking-widest"
                        />
                        <p className="text-xs text-muted-foreground text-center">
                            Enter the 6-digit code sent to your email
                        </p>
                    </div>
                    <Button
                        type="submit"
                        className="w-full"
                        disabled={verifyEmail.isPending || code.length !== 6}
                    >
                        {verifyEmail.isPending ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Verifying...
                            </>
                        ) : (
                            'Verify Email'
                        )}
                    </Button>
                    <div className="text-center">
                        <button
                            type="button"
                            onClick={handleResend}
                            disabled={resendCooldown > 0 || resendVerification.isPending}
                            className="text-sm text-primary hover:underline disabled:text-muted-foreground disabled:cursor-not-allowed"
                        >
                            {resendCooldown > 0
                                ? `Resend code in ${resendCooldown}s`
                                : 'Resend verification code'}
                        </button>
                    </div>
                </form>
            </CardContent>
        </Card>
    )
}

