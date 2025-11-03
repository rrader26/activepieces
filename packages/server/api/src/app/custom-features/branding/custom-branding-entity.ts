import { EntitySchema } from 'typeorm'
import { BaseColumnSchemaPart } from '../../database/database-common'

export interface CustomBranding {
    id: string
    created: Date
    updated: Date
    platformId: string
    platformName: string
    primaryColor: string
    secondaryColor?: string
    accentColor?: string
    logoUrl?: string
    logoIconUrl?: string
    faviconUrl?: string
    backgroundImageUrl?: string
    customCss?: string
    smtpHost?: string
    smtpPort?: number
    smtpUser?: string
    smtpPassword?: string
    smtpSenderEmail?: string
    smtpSenderName?: string
    smtpUseSSL?: boolean
    smtpUseTLS?: boolean
    customDomain?: string
    customDomainVerified?: boolean
    showPoweredBy?: boolean
    privacyPolicyUrl?: string
    termsOfServiceUrl?: string
    supportEmail?: string
    supportUrl?: string
    isActive: boolean
}

export const CustomBrandingEntity = new EntitySchema<CustomBranding>({
    name: 'custom_branding',
    columns: {
        ...BaseColumnSchemaPart,
        platformId: {
            type: String,
            nullable: false,
        },
        platformName: {
            type: String,
            nullable: false,
        },
        primaryColor: {
            type: String,
            nullable: false,
        },
        secondaryColor: {
            type: String,
            nullable: true,
        },
        accentColor: {
            type: String,
            nullable: true,
        },
        logoUrl: {
            type: String,
            nullable: true,
        },
        logoIconUrl: {
            type: String,
            nullable: true,
        },
        faviconUrl: {
            type: String,
            nullable: true,
        },
        backgroundImageUrl: {
            type: String,
            nullable: true,
        },
        customCss: {
            type: 'text',
            nullable: true,
        },
        smtpHost: {
            type: String,
            nullable: true,
        },
        smtpPort: {
            type: Number,
            nullable: true,
        },
        smtpUser: {
            type: String,
            nullable: true,
        },
        smtpPassword: {
            type: String,
            nullable: true,
        },
        smtpSenderEmail: {
            type: String,
            nullable: true,
        },
        smtpSenderName: {
            type: String,
            nullable: true,
        },
        smtpUseSSL: {
            type: Boolean,
            nullable: true,
            default: false,
        },
        smtpUseTLS: {
            type: Boolean,
            nullable: true,
            default: false,
        },
        customDomain: {
            type: String,
            nullable: true,
        },
        customDomainVerified: {
            type: Boolean,
            nullable: true,
            default: false,
        },
        showPoweredBy: {
            type: Boolean,
            nullable: true,
            default: true,
        },
        privacyPolicyUrl: {
            type: String,
            nullable: true,
        },
        termsOfServiceUrl: {
            type: String,
            nullable: true,
        },
        supportEmail: {
            type: String,
            nullable: true,
        },
        supportUrl: {
            type: String,
            nullable: true,
        },
        isActive: {
            type: Boolean,
            nullable: false,
            default: true,
        },
    },
    indices: [
        {
            name: 'idx_custom_branding_platformId',
            columns: ['platformId'],
            unique: true,
        },
        {
            name: 'idx_custom_branding_isActive',
            columns: ['isActive'],
        },
    ],
})
