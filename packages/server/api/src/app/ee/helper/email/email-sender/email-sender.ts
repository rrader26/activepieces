import { AppSystemProp } from '@activepieces/server-shared'
import { ApEnvironment, EmailProviderType, Platform } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { system } from '../../../../helper/system/system'
import { platformService } from '../../../../platform/platform.service'
import { logEmailSender } from './log-email-sender'
import { smtpEmailSender } from './smtp-email-sender'
import { mailgunEmailSender } from './mailgun-email-sender'

export type EmailSender = {
    send: (args: SendArgs) => Promise<void>
}

const getEmailSenderInstance = async (log: FastifyBaseLogger, platformId?: string): Promise<EmailSender> => {
    const env = system.get(AppSystemProp.ENVIRONMENT)

    // Get platform to determine email provider
    const platform = platformId ? await platformService.getOne(platformId) : null

    // Determine which email provider to use
    if (platform?.emailProvider) {
        switch (platform.emailProvider.type) {
            case EmailProviderType.MAILGUN:
                return mailgunEmailSender(log)
            case EmailProviderType.SMTP:
            default:
                return smtpEmailSender(log)
        }
    }

    // Check for legacy SMTP configuration
    if (platform?.smtp) {
        return smtpEmailSender(log)
    }

    // In non-production with no email provider configured, use log sender
    if (env !== ApEnvironment.PRODUCTION) {
        return logEmailSender(log)
    }

    // Fallback to SMTP (legacy support)
    return smtpEmailSender(log)
}

export const emailSender = (log: FastifyBaseLogger) => ({
    send: async (args: SendArgs) => {
        const sender = await getEmailSenderInstance(log, args.platformId)
        await sender.send(args)
    },
})

type BaseEmailTemplateData<Name extends string, Vars extends Record<string, string>> = {
    name: Name
    vars: Vars
}

type InvitationEmailTemplateData = BaseEmailTemplateData<'invitation-email', {
    projectOrPlatformName: string
    role: string
    setupLink: string
}>

type ResetPasswordEmailTemplateData = BaseEmailTemplateData<'reset-password', {
    setupLink: string
}>

type VerifyEmailTemplateData = BaseEmailTemplateData<'verify-email', {
    setupLink: string
}>

type IssueCreatedTemplateData = BaseEmailTemplateData<'issue-created', {
    issueUrl: string
    flowName: string
    isIssue: string
    createdAt: string
}>

type IssuesSummaryTemplateData = BaseEmailTemplateData<'issues-summary', {
    issuesUrl: string
    issues: string
    issuesCount: string
    projectName: string
}>

type TriggerFailureThresholdTemplateData = BaseEmailTemplateData<'trigger-failure', {
    flowName: string
    projectName: string
}>

export type EmailTemplateData =
  | InvitationEmailTemplateData
  | ResetPasswordEmailTemplateData
  | VerifyEmailTemplateData
  | IssueCreatedTemplateData
  | IssuesSummaryTemplateData
  | TriggerFailureThresholdTemplateData

type SendArgs = {
    emails: string[]
    platformId: string | undefined
    templateData: EmailTemplateData
    platform?: Platform | null
}
