import { readFile } from 'node:fs/promises'
import { AppSystemProp } from '@activepieces/server-shared'
import { ApEdition, Platform } from '@activepieces/shared'
import Mustache from 'mustache'
import { defaultTheme } from '../../../../flags/theme'
import { system } from '../../../../helper/system/system'
import { EmailTemplateData } from './email-sender'

export const renderEmailBody = async ({ platform, templateData }: RenderEmailBodyArgs): Promise<string> => {
    const templatePath = `packages/server/api/src/assets/emails/${templateData.name}.html`
    const footerPath = 'packages/server/api/src/assets/emails/footer.html'
    const template = await readFile(templatePath, 'utf-8')
    const footer = await readFile(footerPath, 'utf-8')
    const edition = system.getEdition()
    const primaryColor = platform?.primaryColor ?? defaultTheme.colors.primary.default
    const fullLogoUrl = platform?.fullLogoUrl ?? defaultTheme.logos.fullLogoUrl
    const platformName = platform?.name ?? defaultTheme.websiteName

    return Mustache.render(template, {
        ...templateData.vars,
        primaryColor,
        fullLogoUrl,
        platformName,
        checkIssuesEnabled() {
            return templateData.name === 'issue-created' && templateData.vars.isIssue === 'true'
        },
        renderIssues() {
            if (templateData.name === 'issues-summary') {
                return JSON.parse(templateData.vars.issues)
            }
        },
        footerContent() {
            return edition === ApEdition.CLOUD ? `   Activepieces, Inc. 398 11th Street,
                    2nd floor, San Francisco, CA 94103` : `${platform?.name} Team.`
        },
    },
    {
        footer,
    },
    )
}

export const getEmailSubject = (templateName: EmailTemplateData['name'], vars: Record<string, string>): string => {
    const templateToSubject: Record<EmailTemplateData['name'], string> = {
        'invitation-email': 'You have been invited to a team',
        'verify-email': 'Verify your email address',
        'reset-password': 'Reset your password',
        'issue-created': `[ACTION REQUIRED] New issue in ${vars.flowName}`,
        'issues-summary': `Your issues summary for ${vars.projectName}`,
        'trigger-failure': `[ACTION REQUIRED] ${vars.flowName} trigger is failing`,
    }

    return templateToSubject[templateName]
}

export const getSenderInfo = (platform: Platform | null): { senderName: string; senderEmail: string } => {
    const senderName = platform?.emailProvider?.config?.senderName ?? system.get(AppSystemProp.SMTP_SENDER_NAME) ?? 'Activepieces'
    const senderEmail = platform?.emailProvider?.config?.senderEmail ?? system.get(AppSystemProp.SMTP_SENDER_EMAIL) ?? 'noreply@activepieces.com'
    
    return { senderName, senderEmail }
}

type RenderEmailBodyArgs = {
    platform: Platform | null
    templateData: EmailTemplateData
}

