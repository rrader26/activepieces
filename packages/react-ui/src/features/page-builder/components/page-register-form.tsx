/**
 * Page Register Form Component
 * 
 * Registration form for page users (separate from platform admin registration).
 */

import React, { useState } from 'react'
import { useRegisterPageUser } from '../lib/page-auth-hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2 } from 'lucide-react'
import { PageVerifyEmail } from './page-verify-email'

export interface PageRegisterFormProps {
    platformId: string
    onSuccess?: () => void
    onRegistered?: (userId: string, email: string) => void // Callback when registration succeeds (before verification)
    showLoginLink?: boolean
    onSwitchToLogin?: () => void
}

export function PageRegisterForm({
    platformId,
    onSuccess,
    onRegistered,
    showLoginLink = true,
    onSwitchToLogin,
}: PageRegisterFormProps): React.ReactElement {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [firstName, setFirstName] = useState('')
    const [lastName, setLastName] = useState('')
    const [passwordError, setPasswordError] = useState('')
    const [registeredUserId, setRegisteredUserId] = useState<string | null>(null)
    const register = useRegisterPageUser()

    const validatePassword = (pwd?: string, confirmPwd?: string) => {
        const pwdValue = pwd !== undefined ? pwd : password
        const confirmPwdValue = confirmPwd !== undefined ? confirmPwd : confirmPassword
        
        // Clear error if both fields are empty
        if (!pwdValue && !confirmPwdValue) {
            setPasswordError('')
            return false
        }
        
        // Check password length first (only if password is set)
        if (pwdValue && pwdValue.length < 8) {
            setPasswordError('Password must be at least 8 characters')
            return false
        }
        
        // Check if passwords match (only if both are set)
        if (pwdValue && confirmPwdValue && pwdValue !== confirmPwdValue) {
            setPasswordError('Passwords do not match')
            return false
        }
        
        // If we get here and both passwords are set and match, clear error
        if (pwdValue && confirmPwdValue && pwdValue === confirmPwdValue && pwdValue.length >= 8) {
            setPasswordError('')
            return true
        }
        
        // If password is set but confirmPassword is not, don't show error yet
        if (pwdValue && !confirmPwdValue) {
            setPasswordError('')
            return false
        }
        
        // If confirmPassword is set but password is not, don't show error yet
        if (!pwdValue && confirmPwdValue) {
            setPasswordError('')
            return false
        }
        
        return false
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!validatePassword()) {
            return
        }

        try {
            const response = await register.mutateAsync({
                email,
                password,
                firstName,
                lastName,
                platformId,
            })

            // Store user ID for email verification
            setRegisteredUserId(response.user.id)
            
            // Call onRegistered callback to show verification form
            // Don't call onSuccess yet - user needs to verify email first
            onRegistered?.(response.user.id, response.user.email)
        } catch (error) {
            // Error is handled by the hook
        }
    }
    
    // If registered, show email verification form
    if (registeredUserId) {
        return (
            <PageVerifyEmail
                userId={registeredUserId}
                platformId={platformId}
                email={email}
                onSuccess={() => {
                    // After email verification, call onSuccess to reload and show protected content
                    onSuccess?.()
                }}
            />
        )
    }

    return (
        <Card className="w-full max-w-md mx-auto">
            <CardHeader>
                <CardTitle>Create Account</CardTitle>
                <CardDescription>
                    Register to access this page
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="firstName">First Name</Label>
                            <Input
                                id="firstName"
                                type="text"
                                placeholder="John"
                                value={firstName}
                                onChange={(e) => setFirstName(e.target.value)}
                                required
                                autoFocus
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="lastName">Last Name</Label>
                            <Input
                                id="lastName"
                                type="text"
                                placeholder="Doe"
                                value={lastName}
                                onChange={(e) => setLastName(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input
                            id="password"
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => {
                                const newPassword = e.target.value
                                setPassword(newPassword)
                                // Validate with the new password value directly
                                validatePassword(newPassword, confirmPassword)
                            }}
                            required
                            minLength={8}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm Password</Label>
                        <Input
                            id="confirmPassword"
                            type="password"
                            placeholder="••••••••"
                            value={confirmPassword}
                            onChange={(e) => {
                                const newConfirmPassword = e.target.value
                                setConfirmPassword(newConfirmPassword)
                                // Validate with the new confirmPassword value directly
                                validatePassword(password, newConfirmPassword)
                            }}
                            required
                            minLength={8}
                        />
                        {passwordError && (
                            <p className="text-sm text-destructive">{passwordError}</p>
                        )}
                    </div>
                    <Button
                        type="submit"
                        className="w-full"
                        disabled={register.isPending || !!passwordError}
                    >
                        {register.isPending ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Creating account...
                            </>
                        ) : (
                            'Create Account'
                        )}
                    </Button>
                    {showLoginLink && onSwitchToLogin && (
                        <div className="text-center text-sm">
                            <span className="text-muted-foreground">
                                Already have an account?{' '}
                            </span>
                            <button
                                type="button"
                                onClick={onSwitchToLogin}
                                className="text-primary hover:underline"
                            >
                                Sign In
                            </button>
                        </div>
                    )}
                </form>
            </CardContent>
        </Card>
    )
}

