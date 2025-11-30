import { FastifyBaseLogger } from 'fastify'
import formData from 'form-data'
// @ts-ignore - mailgun.js types may not be available
import Mailgun from 'mailgun.js'
import { MailgunInformation, EmailProviderType, Platform } from '@activepieces/shared'
import { EmailSender } from './email-sender'
import { renderEmailBody, getEmailSubject } from './email-sender-common'
import { platformService } from '../../../../platform/platform.service'

type MailgunEmailSender = EmailSender & {
    isConfigured: (config: MailgunInformation | null | undefined) => boolean
    validateOrThrow: (config: MailgunInformation) => Promise<void>
}

export const mailgunEmailSender = (log: FastifyBaseLogger): MailgunEmailSender => {
    return {
        async validateOrThrow(config: MailgunInformation) {
            try {
                const mailgun = new Mailgun(formData)
                const mg = mailgun.client({
                    username: 'api',
                    key: config.apiKey,
                })

                // Test the connection by getting domain info
                await mg.domains.get(config.domain)
            } catch (e: any) {
                throw new Error(`Invalid Mailgun credentials: ${e.message}`)
            }
        },
        async send({ emails, platformId, templateData, platform: platformParam }) {
            const platform = platformParam || (platformId ? await platformService.getOne(platformId) : null)
            
            if (!platform?.emailProvider || platform.emailProvider.type !== EmailProviderType.MAILGUN) {
                log.error('Mailgun email provider not configured')
                return
            }

            const config = platform.emailProvider.config as MailgunInformation
            
            if (!mailgunEmailSender(log).isConfigured(config)) {
                log.error('Mailgun configuration is incomplete')
                return
            }

            const emailSubject = getEmailSubject(templateData.name, templateData.vars)

            const emailBody = await renderEmailBody({
                platform,
                templateData,
            })

            // Handle both default export and named export
            const MailgunClass = (Mailgun as any).default || Mailgun
            const mailgun = new MailgunClass(formData)
            
            // Get region and set up client options
            const region = config.region || 'us'
            const clientOptions: any = {
                username: 'api',
                key: config.apiKey,
            }
            
            // For EU region, specify the EU endpoint
            if (region === 'eu') {
                clientOptions.url = 'https://api.eu.mailgun.net'
            }
            
            const mg = mailgun.client(clientOptions)

            const domain = config.domain

            try {
                log.info({ 
                    domain, 
                    region, 
                    from: `${config.senderName} <${config.senderEmail}>`,
                    to: emails,
                    subject: emailSubject,
                    apiKeyPrefix: config.apiKey?.substring(0, 10) + '...',
                }, 'Sending email via Mailgun')
                
                // Create message data - Mailgun accepts array or comma-separated string for 'to'
                const messageData = {
                    from: `${config.senderName} <${config.senderEmail}>`,
                    to: emails, // mailgun.js handles array or string
                    subject: emailSubject,
                    html: emailBody,
                }
                
                log.info({ messageData: { ...messageData, html: '[HTML content]' } }, 'Mailgun message data')
                
                // For mailgun.js v12+, region should be specified when creating the client
                // If region is EU, we need to use the EU API endpoint
                const result = await mg.messages.create(domain, messageData)

                log.info({ 
                    emails, 
                    subject: emailSubject,
                    messageId: result?.id,
                    message: result?.message,
                    result: result,
                    note: 'Check Mailgun dashboard for delivery status if email not received',
                }, 'Email sent via Mailgun')
            } catch (error: any) {
                log.error({ 
                    error: error.message, 
                    errorDetails: error,
                    stack: error.stack,
                    emails, 
                    subject: emailSubject,
                    domain,
                    region,
                }, 'Failed to send email via Mailgun')
                throw error
            }
        },
        isConfigured(config: MailgunInformation | null | undefined): boolean {
            return !!(
                config &&
                config.apiKey &&
                config.domain &&
                config.senderEmail &&
                config.senderName
            )
        },
    }
}

