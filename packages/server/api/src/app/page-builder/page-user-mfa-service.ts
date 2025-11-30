/**
 * Page User MFA Service
 * 
 * Service for managing Multi-Factor Authentication (TOTP) for page users.
 */

import { FastifyBaseLogger } from 'fastify'
import { authenticator } from 'otplib'
import { apId } from '@activepieces/shared'
import { pageUserService } from './page-user-service'
import { repoFactory } from '../core/db/repo-factory'
import { PageUserEntity } from './entities/page-user.entity'

const pageUserRepository = repoFactory(PageUserEntity)

// Configure TOTP
authenticator.options = {
    step: 30, // 30-second time step
    window: 1, // Allow 1 time step tolerance
}

export interface SetupMfaParams {
    userId: string
    platformId: string
}

export interface VerifyMfaParams {
    userId: string
    platformId: string
    token: string
}

export interface MfaSetupResponse {
    secret: string
    qrCodeUrl: string
    backupCodes: string[]
}

export const pageUserMfaService = (log: FastifyBaseLogger) => ({
    /**
     * Setup MFA for a user - generates secret and QR code
     */
    async setupMfa(params: SetupMfaParams): Promise<MfaSetupResponse> {
        log.info({ userId: params.userId }, 'Setting up MFA for page user')

        const user = await pageUserRepository().findOne({
            where: {
                id: params.userId,
                platformId: params.platformId,
            },
        })

        if (!user) {
            throw new Error('User not found')
        }

        // Generate TOTP secret
        const secret = authenticator.generateSecret()

        // Generate service name from platform (you might want to get this from platform settings)
        const serviceName = 'Activepieces Pages'
        const accountName = user.email

        // Generate QR code URL
        const otpAuthUrl = authenticator.keyuri(accountName, serviceName, secret)
        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpAuthUrl)}`

        // Generate backup codes (10 codes, 8 characters each)
        const backupCodes = Array.from({ length: 10 }, () => 
            apId().substring(0, 8).toUpperCase()
        )

        // Store secret and backup codes (in production, encrypt the secret)
        // For now, we'll store it directly - in production, use encryption
        user.mfaSecret = secret
        user.metadata = {
            ...(user.metadata || {}),
            mfaBackupCodes: backupCodes,
            mfaSetupAt: new Date().toISOString(),
        }

        await pageUserRepository().save(user)

        log.info({ userId: params.userId }, 'MFA setup completed for page user')

        return {
            secret,
            qrCodeUrl,
            backupCodes,
        }
    },

    /**
     * Verify MFA token
     */
    async verifyMfa(params: VerifyMfaParams): Promise<boolean> {
        log.info({ userId: params.userId }, 'Verifying MFA token for page user')

        const user = await pageUserRepository().findOne({
            where: {
                id: params.userId,
                platformId: params.platformId,
            },
        })

        if (!user || !user.mfaEnabled || !user.mfaSecret) {
            return false
        }

        // Verify TOTP token
        const isValid = authenticator.verify({
            token: params.token,
            secret: user.mfaSecret,
        })

        // If TOTP fails, check backup codes
        if (!isValid) {
            const backupCodes = user.metadata?.mfaBackupCodes || []
            const codeIndex = backupCodes.indexOf(params.token.toUpperCase())
            
            if (codeIndex !== -1) {
                // Remove used backup code
                backupCodes.splice(codeIndex, 1)
                user.metadata = {
                    ...user.metadata,
                    mfaBackupCodes: backupCodes,
                }
                await pageUserRepository().save(user)
                log.info({ userId: params.userId }, 'MFA verified using backup code')
                return true
            }
        }

        if (isValid) {
            log.info({ userId: params.userId }, 'MFA token verified successfully')
        } else {
            log.warn({ userId: params.userId }, 'MFA token verification failed')
        }

        return isValid
    },

    /**
     * Enable MFA for a user (after setup and verification)
     */
    async enableMfa(userId: string, platformId: string): Promise<void> {
        log.info({ userId }, 'Enabling MFA for page user')

        const user = await pageUserRepository().findOne({
            where: {
                id: userId,
                platformId,
            },
        })

        if (!user) {
            throw new Error('User not found')
        }

        if (!user.mfaSecret) {
            throw new Error('MFA secret not found. Please setup MFA first.')
        }

        user.mfaEnabled = true
        await pageUserRepository().save(user)

        log.info({ userId }, 'MFA enabled for page user')
    },

    /**
     * Disable MFA for a user
     */
    async disableMfa(userId: string, platformId: string, password: string): Promise<void> {
        log.info({ userId }, 'Disabling MFA for page user')

        const user = await pageUserRepository().findOne({
            where: {
                id: userId,
                platformId,
            },
        })

        if (!user) {
            throw new Error('User not found')
        }

        // Verify password before disabling MFA
        const { passwordHasher } = await import('../authentication/lib/password-hasher')
        const passwordValid = await passwordHasher.compare(password, user.password)
        
        if (!passwordValid) {
            throw new Error('Invalid password')
        }

        user.mfaEnabled = false
        user.mfaSecret = undefined
        user.metadata = {
            ...user.metadata,
            mfaBackupCodes: undefined,
            mfaSetupAt: undefined,
        }

        await pageUserRepository().save(user)

        log.info({ userId }, 'MFA disabled for page user')
    },
})

