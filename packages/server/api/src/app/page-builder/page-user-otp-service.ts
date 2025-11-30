/**
 * Page User OTP Service
 * 
 * Service for managing one-time passwords for page users (email verification, password reset).
 */

import { FastifyBaseLogger } from 'fastify'
import { apId } from '@activepieces/shared'
import dayjs from 'dayjs'
import { repoFactory } from '../core/db/repo-factory'
import { PageUserOtpEntity, PageUserOtp, PageUserOtpType, PageUserOtpState } from './entities/page-user-otp.entity'
import { emailService } from '../ee/helper/email/email-service'
import { domainHelper } from '../ee/custom-domains/domain-helper'
import { emailSender } from '../ee/helper/email/email-sender/email-sender'
import { platformService } from '../platform/platform.service'

const TEN_MINUTES = 10 * 60 * 1000

const pageUserOtpRepository = repoFactory(PageUserOtpEntity)

export interface CreateOtpParams {
    userId: string
    platformId: string
    email: string
    type: PageUserOtpType
}

export interface VerifyOtpParams {
    userId: string
    type: PageUserOtpType
    value: string
}

export const pageUserOtpService = (log: FastifyBaseLogger) => ({
    /**
     * Create and send OTP for email verification or password reset
     */
    async createAndSend(params: CreateOtpParams): Promise<void> {
        log.info({ userId: params.userId, type: params.type }, 'Creating page user OTP')

        // Check for existing OTP
        const existingOtp = await pageUserOtpRepository().findOne({
            where: {
                userId: params.userId,
                type: params.type,
            },
        })

        // If OTP exists and is not expired, don't create a new one
        if (existingOtp) {
            const otpIsNotExpired = dayjs().diff(dayjs(existingOtp.updated), 'milliseconds') < TEN_MINUTES
            if (otpIsNotExpired && existingOtp.state === PageUserOtpState.PENDING) {
                log.info({ userId: params.userId, type: params.type }, 'OTP already exists and is valid')
                return
            }
            
            // If OTP exists but is expired or not pending, delete it before creating a new one
            log.info({ userId: params.userId, type: params.type }, 'Deleting existing expired or used OTP')
            await pageUserOtpRepository().delete(existingOtp.id)
        }

        // Generate OTP (6-digit code for email verification)
        const otpValue = params.type === PageUserOtpType.EMAIL_VERIFICATION
            ? Math.floor(100000 + Math.random() * 900000).toString() // 6-digit code
            : apId().substring(0, 8) // 8-character code for password reset

        const otp: PageUserOtp = {
            id: apId(),
            created: new Date(),
            updated: new Date(),
            type: params.type,
            userId: params.userId,
            value: otpValue,
            state: PageUserOtpState.PENDING,
        }

        await pageUserOtpRepository().save(otp)

        // Send email
        try {
            if (params.type === PageUserOtpType.EMAIL_VERIFICATION) {
                const verificationLink = await domainHelper.getPublicUrl({
                    platformId: params.platformId,
                    path: `/pages/auth/verify-email?code=${otpValue}&userId=${params.userId}`,
                })

                // Get platform to pass to email sender
                const platform = await platformService.getOne(params.platformId)
                
                // Send email using the verify-email template
                await emailSender(log).send({
                    emails: [params.email],
                    platformId: params.platformId,
                    templateData: {
                        name: 'verify-email',
                        vars: {
                            setupLink: verificationLink,
                        },
                    },
                    platform,
                })

                log.info({
                    email: params.email,
                    verificationLink,
                    code: otpValue,
                }, 'Email verification OTP sent')
            } else if (params.type === PageUserOtpType.PASSWORD_RESET) {
                const resetLink = await domainHelper.getPublicUrl({
                    platformId: params.platformId,
                    path: `/pages/auth/reset-password?code=${otpValue}&userId=${params.userId}`,
                })

                // Get platform to pass to email sender
                const platform = await platformService.getOne(params.platformId)
                
                // Send email using the reset-password template
                await emailSender(log).send({
                    emails: [params.email],
                    platformId: params.platformId,
                    templateData: {
                        name: 'reset-password',
                        vars: {
                            setupLink: resetLink,
                        },
                    },
                    platform,
                })

                log.info({
                    email: params.email,
                    resetLink,
                    code: otpValue,
                }, 'Password reset OTP sent')
            }
        } catch (error) {
            log.error(error, 'Failed to send OTP email')
            // Don't throw - OTP is still created, user can request resend
        }

        log.info({ userId: params.userId, type: params.type }, 'Page user OTP created and sent')
    },

    /**
     * Verify OTP code
     */
    async verify(params: VerifyOtpParams): Promise<boolean> {
        log.info({ userId: params.userId, type: params.type }, 'Verifying page user OTP')

        const otp = await pageUserOtpRepository().findOne({
            where: {
                userId: params.userId,
                type: params.type,
            },
        })

        if (!otp) {
            return false
        }

        const otpIsPending = otp.state === PageUserOtpState.PENDING
        const otpIsNotExpired = dayjs().diff(dayjs(otp.updated), 'milliseconds') < TEN_MINUTES
        const otpMatches = otp.value === params.value

        const isValid = otpIsNotExpired && otpMatches && otpIsPending

        if (isValid) {
            await pageUserOtpRepository().update(otp.id, {
                state: PageUserOtpState.CONFIRMED,
            })
            log.info({ userId: params.userId, type: params.type }, 'Page user OTP verified')
        } else {
            log.warn({ userId: params.userId, type: params.type }, 'Page user OTP verification failed')
        }

        return isValid
    },

    /**
     * Get OTP by user ID and type
     */
    async getOtp(userId: string, type: PageUserOtpType): Promise<PageUserOtp | null> {
        return await pageUserOtpRepository().findOne({
            where: {
                userId,
                type,
            },
        })
    },
})

