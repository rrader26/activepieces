/**
 * Page User Service
 * 
 * Service for managing end users (clients) who can authenticate to access custom pages.
 */

import { FastifyBaseLogger } from 'fastify'
import { apId } from '@activepieces/shared'
import { ActivepiecesError, ErrorCode, isNil } from '@activepieces/shared'
import { passwordHasher } from '../authentication/lib/password-hasher'
import { repoFactory } from '../core/db/repo-factory'
import { PageUserEntity, type PageUser } from './entities/page-user.entity'
import { pageUserOtpService } from './page-user-otp-service'
import { PageUserOtpType } from './entities/page-user-otp.entity'

const pageUserRepository = repoFactory(PageUserEntity)

export interface CreatePageUserParams {
    email: string
    password: string
    firstName: string
    lastName: string
    platformId: string
    metadata?: Record<string, any>
}

export interface SignInPageUserParams {
    email: string
    password: string
    platformId: string
    mfaToken?: string // Optional MFA token if MFA is enabled
}

export interface PageUserResponse {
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

export const pageUserService = (log: FastifyBaseLogger) => ({
    /**
     * Create a new page user (registration)
     */
    async create(params: CreatePageUserParams): Promise<PageUserResponse> {
        log.info({ email: params.email, platformId: params.platformId }, 'Creating page user')

        const cleanedEmail = params.email.toLowerCase().trim()
        
        // Check if user already exists for this platform
        const existingUser = await pageUserRepository().findOne({
            where: {
                platformId: params.platformId,
                email: cleanedEmail,
            },
        })

        if (existingUser) {
            throw new ActivepiecesError({
                code: ErrorCode.EXISTING_USER,
                params: {
                    email: cleanedEmail,
                    platformId: params.platformId,
                },
            })
        }

        // Hash password
        const hashedPassword = await passwordHasher.hash(params.password)

        // Create user
        const newUser: PageUser = {
            id: apId(),
            created: new Date(),
            updated: new Date(),
            email: cleanedEmail,
            password: hashedPassword,
            firstName: params.firstName,
            lastName: params.lastName,
            platformId: params.platformId,
            verified: false, // Email verification can be added later
            active: true,
            mfaEnabled: false,
            metadata: params.metadata || {},
        }

        const savedUser = await pageUserRepository().save(newUser)

        // Send email verification OTP
        try {
            await pageUserOtpService(log).createAndSend({
                userId: savedUser.id,
                platformId: params.platformId,
                email: cleanedEmail,
                type: PageUserOtpType.EMAIL_VERIFICATION,
            })
        } catch (error) {
            log.error(error, 'Failed to send email verification OTP')
            // Don't fail registration if email sending fails
        }

        log.info({ userId: savedUser.id, email: cleanedEmail }, 'Page user created')

        return {
            id: savedUser.id,
            email: savedUser.email,
            firstName: savedUser.firstName,
            lastName: savedUser.lastName,
            platformId: savedUser.platformId,
            verified: savedUser.verified,
            active: savedUser.active,
            mfaEnabled: savedUser.mfaEnabled || false,
            metadata: savedUser.metadata,
        }
    },

    /**
     * Sign in a page user
     */
    async signIn(params: SignInPageUserParams): Promise<PageUserResponse> {
        log.info({ email: params.email, platformId: params.platformId }, 'Signing in page user')

        const cleanedEmail = params.email.toLowerCase().trim()

        // Find user
        const user = await pageUserRepository().findOne({
            where: {
                platformId: params.platformId,
                email: cleanedEmail,
            },
        })

        if (!user) {
            throw new ActivepiecesError({
                code: ErrorCode.INVALID_CREDENTIALS,
                params: null,
            })
        }

        // Check if user is active
        if (!user.active) {
            throw new ActivepiecesError({
                code: ErrorCode.INVALID_CREDENTIALS,
                params: null,
            })
        }

        // Verify password
        const passwordValid = await passwordHasher.compare(params.password, user.password)
        if (!passwordValid) {
            throw new ActivepiecesError({
                code: ErrorCode.INVALID_CREDENTIALS,
                params: null,
            })
        }

        // Check if email is verified (optional - can be enforced or not)
        // For now, we'll allow unverified users but log a warning
        if (!user.verified) {
            log.warn({ userId: user.id, email: cleanedEmail }, 'Page user signed in with unverified email')
        }

        // Check if MFA is enabled
        if (user.mfaEnabled) {
            if (!params.mfaToken) {
                // Return a response indicating MFA is required
                return {
                    id: user.id,
                    email: user.email,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    platformId: user.platformId,
                    verified: user.verified,
                    active: user.active,
                    mfaEnabled: true,
                    requiresMfa: true, // Signal that MFA token is needed
                    metadata: user.metadata,
                } as any
            }

            // Verify MFA token
            const { pageUserMfaService } = await import('./page-user-mfa-service')
            const mfaValid = await pageUserMfaService(log).verifyMfa({
                userId: user.id,
                platformId: params.platformId,
                token: params.mfaToken,
            })

            if (!mfaValid) {
                throw new ActivepiecesError({
                    code: ErrorCode.INVALID_CREDENTIALS,
                    params: null,
                })
            }
        }

        log.info({ userId: user.id, email: cleanedEmail }, 'Page user signed in')

        return {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            platformId: user.platformId,
            verified: user.verified,
            active: user.active,
            mfaEnabled: user.mfaEnabled || false,
            metadata: user.metadata,
        }
    },

    /**
     * Get page user by ID (with platformId for scoping)
     */
    async getById(id: string, platformId: string): Promise<PageUserResponse | null> {
        const user = await pageUserRepository().findOne({
            where: {
                id,
                platformId,
            },
        })

        if (!user) {
            return null
        }

        return {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            platformId: user.platformId,
            verified: user.verified,
            active: user.active,
            mfaEnabled: user.mfaEnabled || false,
            metadata: user.metadata,
        }
    },

    /**
     * Get page user by ID only (for email verification links)
     * This allows looking up a user when we only have their userId from the email link
     */
    async getByIdOnly(id: string): Promise<PageUserResponse | null> {
        const user = await pageUserRepository().findOne({
            where: {
                id,
            },
        })

        if (!user) {
            return null
        }

        return {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            platformId: user.platformId,
            verified: user.verified,
            active: user.active,
            mfaEnabled: user.mfaEnabled || false,
            metadata: user.metadata,
        }
    },

    /**
     * Verify email using OTP code
     */
    async verifyEmail(userId: string, platformId: string, otpCode: string): Promise<boolean> {
        log.info({ userId }, 'Verifying email for page user')

        const user = await pageUserRepository().findOne({
            where: {
                id: userId,
                platformId,
            },
        })

        if (!user) {
            return false
        }

        // Verify OTP
        const otpValid = await pageUserOtpService(log).verify({
            userId,
            type: PageUserOtpType.EMAIL_VERIFICATION,
            value: otpCode,
        })

        if (otpValid) {
            user.verified = true
            await pageUserRepository().save(user)
            log.info({ userId }, 'Email verified for page user')
            return true
        }

        return false
    },

    /**
     * Resend email verification OTP
     */
    async resendVerificationEmail(userId: string, platformId: string): Promise<void> {
        log.info({ userId }, 'Resending verification email for page user')

        const user = await pageUserRepository().findOne({
            where: {
                id: userId,
                platformId,
            },
        })

        if (!user) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityType: 'PageUser',
                    entityId: userId,
                },
            })
        }

        if (user.verified) {
            log.info({ userId }, 'User already verified, skipping email')
            return
        }

        await pageUserOtpService(log).createAndSend({
            userId: user.id,
            platformId,
            email: user.email,
            type: PageUserOtpType.EMAIL_VERIFICATION,
        })
    },

    /**
     * List all page users for a platform
     */
    async list(platformId: string, options?: { limit?: number; cursor?: string }): Promise<{
        data: PageUserResponse[]
        nextCursor?: string
    }> {
        const limit = options?.limit || 50
        const cursor = options?.cursor

        const query = pageUserRepository().createQueryBuilder('user')
            .where('user.platformId = :platformId', { platformId })
            .orderBy('user.created', 'DESC')
            .limit(limit + 1)

        if (cursor) {
            query.andWhere('user.id < :cursor', { cursor })
        }

        const users = await query.getMany()

        let nextCursor: string | undefined
        if (users.length > limit) {
            nextCursor = users[limit - 1].id
            users.pop()
        }

        return {
            data: users.map(user => ({
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                platformId: user.platformId,
                verified: user.verified,
                active: user.active,
                mfaEnabled: user.mfaEnabled || false,
                metadata: user.metadata,
            })),
            nextCursor,
        }
    },

    /**
     * Update page user
     */
    async update(id: string, platformId: string, updates: {
        firstName?: string
        lastName?: string
        email?: string
        active?: boolean
        verified?: boolean
        metadata?: Record<string, any>
    }): Promise<PageUserResponse> {
        const user = await pageUserRepository().findOne({
            where: {
                id,
                platformId,
            },
        })

        if (!user) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityType: 'PageUser',
                    entityId: id,
                },
            })
        }

        if (updates.firstName !== undefined) {
            user.firstName = updates.firstName
        }
        if (updates.lastName !== undefined) {
            user.lastName = updates.lastName
        }
        if (updates.email !== undefined) {
            const cleanedEmail = updates.email.toLowerCase().trim()
            
            // Check if email is already taken by another user
            const existingUser = await pageUserRepository().findOne({
                where: {
                    platformId,
                    email: cleanedEmail,
                },
            })

            if (existingUser && existingUser.id !== id) {
                throw new ActivepiecesError({
                    code: ErrorCode.EXISTING_USER,
                    params: {
                        email: cleanedEmail,
                        platformId,
                    },
                })
            }

            user.email = cleanedEmail
        }
        if (updates.active !== undefined) {
            user.active = updates.active
        }
        if (updates.verified !== undefined) {
            user.verified = updates.verified
        }
        if (updates.metadata !== undefined) {
            user.metadata = { ...user.metadata, ...updates.metadata }
        }

        user.updated = new Date()

        const updated = await pageUserRepository().save(user)

        return {
            id: updated.id,
            email: updated.email,
            firstName: updated.firstName,
            lastName: updated.lastName,
            platformId: updated.platformId,
            verified: updated.verified,
            active: updated.active,
            mfaEnabled: updated.mfaEnabled || false,
            metadata: updated.metadata,
        }
    },

    /**
     * Delete page user
     */
    async delete(id: string, platformId: string): Promise<void> {
        const user = await pageUserRepository().findOne({
            where: {
                id,
                platformId,
            },
        })

        if (!user) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityType: 'PageUser',
                    entityId: id,
                },
            })
        }

        await pageUserRepository().remove(user)
    },

    /**
     * Reset password for a page user
     */
    async resetPassword(id: string, platformId: string, newPassword: string): Promise<void> {
        const user = await pageUserRepository().findOne({
            where: {
                id,
                platformId,
            },
        })

        if (!user) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityType: 'PageUser',
                    entityId: id,
                },
            })
        }

        const hashedPassword = await passwordHasher.hash(newPassword)
        user.password = hashedPassword
        user.updated = new Date()
        await pageUserRepository().save(user)
    },
})

