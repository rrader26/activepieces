/**
 * Page Login Form Component
 * 
 * Login form for page users (separate from platform admin login).
 */

import React, { useState } from 'react'
import { useSignInPageUser } from '../lib/page-auth-hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2 } from 'lucide-react'
import { authenticationSession } from '@/lib/authentication-session'

export interface PageLoginFormProps {
    platformId: string
    onSuccess?: () => void
    showRegisterLink?: boolean
    onSwitchToRegister?: () => void
}

export function PageLoginForm({
    platformId,
    onSuccess,
    showRegisterLink = true,
    onSwitchToRegister,
}: PageLoginFormProps): React.ReactElement {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [mfaToken, setMfaToken] = useState('')
    const [requiresMfa, setRequiresMfa] = useState(false)
    const [userId, setUserId] = useState<string | null>(null)
    const signIn = useSignInPageUser()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        try {
            const response = await signIn.mutateAsync({
                email,
                password,
                platformId,
                mfaToken: mfaToken || undefined,
            })

            // If MFA is required and we don't have a token yet, show MFA form
            if (response.requiresMfa && response.userId && !mfaToken) {
                setRequiresMfa(true)
                setUserId(response.userId)
                setMfaToken('') // Clear any previous token
                return
            }

            // If we have a token in the response, authentication was successful
            // (either no MFA required, or MFA token was valid)
            if (response.token) {
                // Success - token is stored in localStorage by the hook
                onSuccess?.()
                return
            }

            // If we're in MFA mode but no token, something went wrong
            if (requiresMfa && !response.token) {
                // This shouldn't happen, but handle it gracefully
                setRequiresMfa(false)
                setUserId(null)
                setMfaToken('')
            }
        } catch (error) {
            // Error is handled by the hook
            // If MFA verification fails, reset MFA state
            if (requiresMfa) {
                setRequiresMfa(false)
                setUserId(null)
                setMfaToken('')
            }
        }
    }

    if (requiresMfa && userId) {
        return (
            <Card className="w-full max-w-md mx-auto">
                <CardHeader>
                    <CardTitle>Multi-Factor Authentication</CardTitle>
                    <CardDescription>
                        Enter the code from your authenticator app
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="mfaToken">MFA Code</Label>
                            <Input
                                id="mfaToken"
                                type="text"
                                placeholder="000000"
                                value={mfaToken}
                                onChange={(e) => setMfaToken(e.target.value)}
                                maxLength={6}
                                required
                                autoFocus
                            />
                        </div>
                        <Button
                            type="submit"
                            className="w-full"
                            disabled={signIn.isPending}
                        >
                            {signIn.isPending ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Verifying...
                                </>
                            ) : (
                                'Verify'
                            )}
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            className="w-full"
                            onClick={() => {
                                setRequiresMfa(false)
                                setMfaToken('')
                                setUserId(null)
                            }}
                        >
                            Back
                        </Button>
                    </form>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="w-full max-w-md mx-auto">
            <CardHeader>
                <CardTitle>Sign In</CardTitle>
                <CardDescription>
                    Enter your credentials to access this page
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            autoFocus
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input
                            id="password"
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <Button
                        type="submit"
                        className="w-full"
                        disabled={signIn.isPending}
                    >
                        {signIn.isPending ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Signing in...
                            </>
                        ) : (
                            'Sign In'
                        )}
                    </Button>
                    {showRegisterLink && onSwitchToRegister && (
                        <div className="text-center text-sm">
                            <span className="text-muted-foreground">
                                Don't have an account?{' '}
                            </span>
                            <button
                                type="button"
                                onClick={onSwitchToRegister}
                                className="text-primary hover:underline"
                            >
                                Register
                            </button>
                        </div>
                    )}
                </form>
            </CardContent>
        </Card>
    )
}

