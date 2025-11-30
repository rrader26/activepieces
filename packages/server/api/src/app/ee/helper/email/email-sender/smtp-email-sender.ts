import { AppSystemProp } from '@activepieces/server-shared'
import { ActivepiecesError, ApEnvironment, ErrorCode, EmailProviderType, isNil, Platform, SMTPInformation } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import nodemailer, { Transporter } from 'nodemailer'
import { system } from '../../../../helper/system/system'
import { platformService } from '../../../../platform/platform.service'
import { EmailSender } from './email-sender'
import { renderEmailBody, getEmailSubject, getSenderInfo } from './email-sender-common'



type SMTPEmailSender = EmailSender & {
    isSmtpConfigured: (platform: Platform | null, smtpConfig?: SMTPInformation | null) => boolean
    validateOrThrow: (smtp: SMTPInformation) => Promise<void>
}

export const smtpEmailSender = (log: FastifyBaseLogger): SMTPEmailSender => {
    return {
        async validateOrThrow(smtp: SMTPInformation) {
            const disableSmtpValidationInTesting = system.getOrThrow(AppSystemProp.ENVIRONMENT) === ApEnvironment.TESTING
            if (disableSmtpValidationInTesting) {
                return
            }
            const smtpClient = initSmtpClient(smtp)
            try {
                await smtpClient.verify()
            }
            catch (e) {
                throw new ActivepiecesError({
                    code: ErrorCode.INVALID_SMTP_CREDENTIALS,
                    params: {
                        message: JSON.stringify(e),
                    },
                })
            }
        },
        async send({ emails, platformId, templateData, platform: platformParam }) {
            const platform = platformParam || await getPlatform(platformId)
            const emailSubject = getEmailSubject(templateData.name, templateData.vars)

            // Check if SMTP is configured (either via emailProvider or legacy smtp field)
            const smtpConfig = platform?.emailProvider?.type === EmailProviderType.SMTP 
                ? platform.emailProvider.config as SMTPInformation
                : platform?.smtp

            if (!smtpEmailSender(log).isSmtpConfigured(platform, smtpConfig)) {
                log.error(`SMTP isn't configured for sending the email ${emailSubject}`)
                return
            }

            const emailBody = await renderEmailBody({
                platform,
                templateData,
            })

            const { senderName, senderEmail } = smtpConfig 
                ? { senderName: smtpConfig.senderName, senderEmail: smtpConfig.senderEmail }
                : getSenderInfo(platform)

            const smtpClient = initSmtpClient(smtpConfig)

            await smtpClient.sendMail({
                from: `${senderName} <${senderEmail}>`,
                to: emails.join(','),
                subject: emailSubject,
                html: emailBody,
            })
        },
        isSmtpConfigured(platform: Platform | null, smtpConfig?: SMTPInformation | null): boolean {
            const isConfigured = (host: string | undefined, port: string | undefined, user: string | undefined, password: string | undefined): boolean => {
                return !isNil(host) && !isNil(port) && !isNil(user) && !isNil(password)
            }

            // Check provided config first
            if (smtpConfig) {
                return isConfigured(smtpConfig.host, smtpConfig.port?.toString(), smtpConfig.user, smtpConfig.password)
            }

            // Check platform emailProvider
            if (platform?.emailProvider?.type === EmailProviderType.SMTP) {
                const config = platform.emailProvider.config as SMTPInformation
                return isConfigured(config.host, config.port?.toString(), config.user, config.password)
            }

            // Check legacy platform.smtp
            const isPlatformSmtpConfigured = !isNil(platform) && !isNil(platform.smtp) && isConfigured(platform.smtp.host, platform?.smtp?.port?.toString(), platform.smtp.user, platform.smtp.password)
            
            // Check system environment variables
            const isSmtpSystemConfigured = isConfigured(system.get(AppSystemProp.SMTP_HOST), system.get(AppSystemProp.SMTP_PORT), system.get(AppSystemProp.SMTP_USERNAME), system.get(AppSystemProp.SMTP_PASSWORD))

            return isPlatformSmtpConfigured || isSmtpSystemConfigured
        },
    }
}

const getPlatform = async (platformId: string | undefined): Promise<Platform | null> => {
    return platformId ? platformService.getOne(platformId) : null
}

const initSmtpClient = (smtp: SMTPInformation | undefined | null): Transporter => {
    const smtpPort = smtp?.port ?? Number.parseInt(system.getOrThrow(AppSystemProp.SMTP_PORT))
    return nodemailer.createTransport({
        host: smtp?.host ?? system.getOrThrow(AppSystemProp.SMTP_HOST),
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
            user: smtp?.user ?? system.getOrThrow(AppSystemProp.SMTP_USERNAME),
            pass: smtp?.password ?? system.getOrThrow(AppSystemProp.SMTP_PASSWORD),
        },
    })
}

