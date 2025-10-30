import {
    ActivepiecesError,
    apId,
    assertNotNullOrUndefined,
    ErrorCode,
    isNil,
} from '@activepieces/shared'
import { repoFactory } from '../../core/db/repo-factory'
import { CustomBrandingEntity, CustomBranding } from './custom-branding-entity'

export interface CreateCustomBrandingRequest {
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
}

export interface UpdateCustomBrandingRequest {
    platformName?: string
    primaryColor?: string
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
}

export interface CustomBrandingResponse {
    id: string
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
    created: string
    updated: string
}

const repo = repoFactory<CustomBranding>(CustomBrandingEntity)

export const customBrandingService = {
    async create(request: CreateCustomBrandingRequest): Promise<CustomBrandingResponse> {
        // Check if branding already exists for this platform
        const existingBranding = await repo().findOneBy({ platformId: request.platformId })
        if (existingBranding) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Branding already exists for platform ${request.platformId}`,
                },
            })
        }

        const branding = await repo().save({
            id: apId(),
            platformId: request.platformId,
            platformName: request.platformName,
            primaryColor: request.primaryColor,
            secondaryColor: request.secondaryColor,
            accentColor: request.accentColor,
            logoUrl: request.logoUrl,
            logoIconUrl: request.logoIconUrl,
            faviconUrl: request.faviconUrl,
            backgroundImageUrl: request.backgroundImageUrl,
            customCss: request.customCss,
            smtpHost: request.smtpHost,
            smtpPort: request.smtpPort,
            smtpUser: request.smtpUser,
            smtpPassword: request.smtpPassword,
            smtpSenderEmail: request.smtpSenderEmail,
            smtpSenderName: request.smtpSenderName,
            smtpUseSSL: request.smtpUseSSL,
            smtpUseTLS: request.smtpUseTLS,
            customDomain: request.customDomain,
            customDomainVerified: request.customDomainVerified,
            showPoweredBy: request.showPoweredBy,
            privacyPolicyUrl: request.privacyPolicyUrl,
            termsOfServiceUrl: request.termsOfServiceUrl,
            supportEmail: request.supportEmail,
            supportUrl: request.supportUrl,
            isActive: true,
        })

        return this.mapToResponse(branding)
    },

    async getByPlatformId(platformId: string): Promise<CustomBrandingResponse | null> {
        const branding = await repo().findOneBy({ platformId, isActive: true })
        if (isNil(branding)) {
            return null
        }
        return this.mapToResponse(branding)
    },

    async update(platformId: string, request: UpdateCustomBrandingRequest): Promise<CustomBrandingResponse> {
        const branding = await repo().findOneByOrFail({ platformId, isActive: true })
        
        const updatedBranding = await repo().save({
            ...branding,
            platformName: request.platformName ?? branding.platformName,
            primaryColor: request.primaryColor ?? branding.primaryColor,
            secondaryColor: request.secondaryColor ?? branding.secondaryColor,
            accentColor: request.accentColor ?? branding.accentColor,
            logoUrl: request.logoUrl ?? branding.logoUrl,
            logoIconUrl: request.logoIconUrl ?? branding.logoIconUrl,
            faviconUrl: request.faviconUrl ?? branding.faviconUrl,
            backgroundImageUrl: request.backgroundImageUrl ?? branding.backgroundImageUrl,
            customCss: request.customCss ?? branding.customCss,
            smtpHost: request.smtpHost ?? branding.smtpHost,
            smtpPort: request.smtpPort ?? branding.smtpPort,
            smtpUser: request.smtpUser ?? branding.smtpUser,
            smtpPassword: request.smtpPassword ?? branding.smtpPassword,
            smtpSenderEmail: request.smtpSenderEmail ?? branding.smtpSenderEmail,
            smtpSenderName: request.smtpSenderName ?? branding.smtpSenderName,
            smtpUseSSL: request.smtpUseSSL ?? branding.smtpUseSSL,
            smtpUseTLS: request.smtpUseTLS ?? branding.smtpUseTLS,
            customDomain: request.customDomain ?? branding.customDomain,
            customDomainVerified: request.customDomainVerified ?? branding.customDomainVerified,
            showPoweredBy: request.showPoweredBy ?? branding.showPoweredBy,
            privacyPolicyUrl: request.privacyPolicyUrl ?? branding.privacyPolicyUrl,
            termsOfServiceUrl: request.termsOfServiceUrl ?? branding.termsOfServiceUrl,
            supportEmail: request.supportEmail ?? branding.supportEmail,
            supportUrl: request.supportUrl ?? branding.supportUrl,
        })

        return this.mapToResponse(updatedBranding)
    },

    async delete(platformId: string): Promise<void> {
        const branding = await repo().findOneBy({ platformId, isActive: true })
        if (isNil(branding)) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    message: `Branding not found for platform ${platformId}`,
                },
            })
        }
        
        await repo().update(branding.id, { isActive: false })
    },

    async toggleStatus(platformId: string): Promise<CustomBrandingResponse> {
        const branding = await repo().findOneByOrFail({ platformId, isActive: true })
        await repo().update(branding.id, { isActive: !branding.isActive })
        
        const updatedBranding = await repo().findOneByOrFail({ id: branding.id })
        return this.mapToResponse(updatedBranding)
    },

    async validateSmtpConfig(smtpConfig: {
        host: string
        port: number
        user: string
        password: string
        senderEmail: string
        senderName?: string
        useSSL?: boolean
        useTLS?: boolean
    }): Promise<boolean> {
        // Basic validation - in a real implementation, you'd test the SMTP connection
        return !!(
            smtpConfig.host &&
            smtpConfig.port &&
            smtpConfig.user &&
            smtpConfig.password &&
            smtpConfig.senderEmail
        )
    },

    async validateCustomDomain(domain: string): Promise<boolean> {
        // Basic domain validation
        const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/
        return domainRegex.test(domain)
    },

    mapToResponse(branding: CustomBranding): CustomBrandingResponse {
        // Helper function to sanitize color strings
        const sanitizeColor = (color: string | null | undefined): string | undefined => {
            if (!color) return undefined
            return color.replace('#', '')
        }

        return {
            id: branding.id,
            platformId: branding.platformId,
            platformName: branding.platformName,
            primaryColor: sanitizeColor(branding.primaryColor) || branding.primaryColor,
            secondaryColor: sanitizeColor(branding.secondaryColor),
            accentColor: sanitizeColor(branding.accentColor),
            logoUrl: branding.logoUrl,
            logoIconUrl: branding.logoIconUrl,
            faviconUrl: branding.faviconUrl,
            backgroundImageUrl: branding.backgroundImageUrl,
            customCss: branding.customCss,
            smtpHost: branding.smtpHost,
            smtpPort: branding.smtpPort,
            smtpUser: branding.smtpUser,
            smtpSenderEmail: branding.smtpSenderEmail,
            smtpSenderName: branding.smtpSenderName,
            smtpUseSSL: branding.smtpUseSSL,
            smtpUseTLS: branding.smtpUseTLS,
            customDomain: branding.customDomain,
            customDomainVerified: branding.customDomainVerified,
            showPoweredBy: branding.showPoweredBy,
            privacyPolicyUrl: branding.privacyPolicyUrl,
            termsOfServiceUrl: branding.termsOfServiceUrl,
            supportEmail: branding.supportEmail,
            supportUrl: branding.supportUrl,
            isActive: branding.isActive,
            created: branding.created.toISOString(),
            updated: branding.updated.toISOString(),
        }
    },
}
