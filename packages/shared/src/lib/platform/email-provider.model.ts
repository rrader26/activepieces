import { Static, Type } from '@sinclair/typebox'

export enum EmailProviderType {
    SMTP = 'smtp',
    MAILGUN = 'mailgun',
    SENDGRID = 'sendgrid',
    RESEND = 'resend',
    AWS_SES = 'aws_ses',
}

export const MailgunInformation = Type.Object({
    apiKey: Type.String(),
    domain: Type.String(),
    senderEmail: Type.String(),
    senderName: Type.String(),
    region: Type.Optional(Type.String()), // 'us' or 'eu', defaults to 'us'
})
export type MailgunInformation = Static<typeof MailgunInformation>

export const SendGridInformation = Type.Object({
    apiKey: Type.String(),
    senderEmail: Type.String(),
    senderName: Type.String(),
})
export type SendGridInformation = Static<typeof SendGridInformation>

export const ResendInformation = Type.Object({
    apiKey: Type.String(),
    senderEmail: Type.String(),
    senderName: Type.String(),
})
export type ResendInformation = Static<typeof ResendInformation>

export const AwsSesInformation = Type.Object({
    accessKeyId: Type.String(),
    secretAccessKey: Type.String(),
    region: Type.String(),
    senderEmail: Type.String(),
    senderName: Type.String(),
})
export type AwsSesInformation = Static<typeof AwsSesInformation>

// Define SMTPInformation locally to avoid circular dependency
const SMTPInformationLocal = Type.Object({
    user: Type.String(),
    senderEmail: Type.String(),
    senderName: Type.String(),
    password: Type.String(),
    host: Type.String(),
    port: Type.Number(),
})

export const EmailProviderConfig = Type.Union([
    Type.Object({
        type: Type.Literal(EmailProviderType.SMTP),
        config: SMTPInformationLocal,
    }),
    Type.Object({
        type: Type.Literal(EmailProviderType.MAILGUN),
        config: MailgunInformation,
    }),
    Type.Object({
        type: Type.Literal(EmailProviderType.SENDGRID),
        config: SendGridInformation,
    }),
    Type.Object({
        type: Type.Literal(EmailProviderType.RESEND),
        config: ResendInformation,
    }),
    Type.Object({
        type: Type.Literal(EmailProviderType.AWS_SES),
        config: AwsSesInformation,
    }),
])
export type EmailProviderConfig = Static<typeof EmailProviderConfig>

