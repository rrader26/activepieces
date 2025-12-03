/**
 * Page User Authentication API
 * 
 * API client for page user authentication (separate from platform admin auth).
 */

import { api } from '@/lib/api'

export interface PageUser {
    id: string
    email: string
    firstName: string
    lastName: string
    platformId: string
    verified: boolean
    active: boolean
    mfaEnabled: boolean
    metadata?: Record<string, any>
}

export interface RegisterPageUserRequest {
    email: string
    password: string
    firstName: string
    lastName: string
    platformId: string
}

export interface SignInPageUserRequest {
    email: string
    password: string
    platformId: string
    mfaToken?: string
}

export interface SignInPageUserResponse {
    user: PageUser
    token: string
    requiresMfa?: boolean
    userId?: string
    message?: string
}

export interface VerifyEmailRequest {
    userId: string
    platformId?: string // Optional - will be looked up if not provided
    code: string
}

export interface ResendVerificationRequest {
    userId: string
    platformId: string
}

export interface MfaSetupResponse {
    secret: string
    qrCodeUrl: string
    backupCodes: string[]
}

export interface MfaSetupRequest {
    userId: string
    platformId: string
}

export interface MfaVerifyAndEnableRequest {
    userId: string
    platformId: string
    token: string
}

export interface MfaDisableRequest {
    userId: string
    platformId: string
    password: string
}

export const pageAuthApi = {
    /**
     * Register a new page user
     */
    async register(data: RegisterPageUserRequest): Promise<{ user: PageUser; token: string }> {
        return api.post('/v1/pages/auth/register', data)
    },

    /**
     * Sign in a page user
     */
    async signIn(data: SignInPageUserRequest): Promise<SignInPageUserResponse> {
        return api.post('/v1/pages/auth/sign-in', data)
    },

    /**
     * Get current authenticated page user
     */
    async getCurrentUser(): Promise<{ user: PageUser }> {
        return api.get('/v1/pages/auth/me')
    },

    /**
     * Verify email with OTP code
     */
    async verifyEmail(data: VerifyEmailRequest): Promise<{ success: boolean; message: string }> {
        return api.post('/v1/pages/auth/verify-email', data)
    },

    /**
     * Resend email verification code
     */
    async resendVerification(data: ResendVerificationRequest): Promise<{ success: boolean; message: string }> {
        return api.post('/v1/pages/auth/resend-verification', data)
    },

    /**
     * Setup MFA for a user
     */
    async setupMfa(data: MfaSetupRequest): Promise<MfaSetupResponse> {
        return api.post('/v1/pages/auth/mfa/setup', data)
    },

    /**
     * Verify MFA token and enable MFA
     */
    async verifyAndEnableMfa(data: MfaVerifyAndEnableRequest): Promise<{ success: boolean; message: string }> {
        return api.post('/v1/pages/auth/mfa/verify-and-enable', data)
    },

    /**
     * Disable MFA for a user
     */
    async disableMfa(data: MfaDisableRequest): Promise<{ success: boolean; message: string }> {
        return api.post('/v1/pages/auth/mfa/disable', data)
    },
}

