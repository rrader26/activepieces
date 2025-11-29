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
        // Get branding regardless of active status
        const branding = await repo().findOneBy({ platformId })
        if (isNil(branding)) {
            return null
        }
        return this.mapToResponse(branding)
    },

    async update(platformId: string, request: UpdateCustomBrandingRequest): Promise<CustomBrandingResponse> {
        // Try to find existing branding (check both active and inactive)
        let branding = await repo().findOneBy({ platformId })
        
        // If no branding exists, create a new one with default values
        if (isNil(branding)) {
            branding = await repo().save({
                id: apId(),
                platformId: platformId,
                platformName: request.platformName || 'Activepieces',
                primaryColor: request.primaryColor || '#6366f1',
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
                showPoweredBy: request.showPoweredBy ?? true,
                privacyPolicyUrl: request.privacyPolicyUrl,
                termsOfServiceUrl: request.termsOfServiceUrl,
                supportEmail: request.supportEmail,
                supportUrl: request.supportUrl,
                isActive: true,
            })
        } else {
            // Update existing branding
            branding = await repo().save({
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
                isActive: true, // Ensure it's active after update
            })
        }

        return this.mapToResponse(branding)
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
        // Helper function to sanitize color strings - removes # and ensures valid hex
        const sanitizeColor = (color: string | null | undefined): string | undefined => {
            if (!color || typeof color !== 'string') return undefined
            // Remove all # characters and trim whitespace
            let sanitized = color.replace(/#/g, '').trim()
            // If result is empty or just whitespace, return undefined
            if (!sanitized) return undefined
            // Double-check: if somehow we still have #, remove it again
            if (sanitized.includes('#')) {
                sanitized = sanitized.replace(/#/g, '').trim()
            }
            return sanitized || undefined
        }

        // Sanitize all color fields aggressively
        let primaryColor = sanitizeColor(branding.primaryColor)
        if (!primaryColor) {
            // Try direct sanitization
            if (branding.primaryColor) {
                primaryColor = String(branding.primaryColor).replace(/#/g, '').trim()
            }
            // Ensure we have a valid value
            if (!primaryColor || primaryColor === '#') {
                primaryColor = '6366f1'
            }
        }

        const secondaryColor = sanitizeColor(branding.secondaryColor)
        const accentColor = sanitizeColor(branding.accentColor)

        // Manually construct response to ensure no # characters anywhere
        const response: CustomBrandingResponse = {
            id: branding.id,
            platformId: branding.platformId,
            platformName: branding.platformName,
            primaryColor: primaryColor,
            isActive: branding.isActive,
            created: branding.created.toISOString(),
            updated: branding.updated.toISOString(),
        }

        // Add optional fields only if they have values
        if (secondaryColor) {
            response.secondaryColor = secondaryColor
        }
        if (accentColor) {
            response.accentColor = accentColor
        }
        if (branding.logoUrl) {
            response.logoUrl = branding.logoUrl
        }
        if (branding.logoIconUrl) {
            response.logoIconUrl = branding.logoIconUrl
        }
        if (branding.faviconUrl) {
            response.faviconUrl = branding.faviconUrl
        }
        if (branding.backgroundImageUrl) {
            response.backgroundImageUrl = branding.backgroundImageUrl
        }
        if (branding.customCss) {
            response.customCss = branding.customCss
        }
        if (branding.smtpHost) {
            response.smtpHost = branding.smtpHost
        }
        if (branding.smtpPort) {
            response.smtpPort = branding.smtpPort
        }
        if (branding.smtpUser) {
            response.smtpUser = branding.smtpUser
        }
        if (branding.smtpSenderEmail) {
            response.smtpSenderEmail = branding.smtpSenderEmail
        }
        if (branding.smtpSenderName) {
            response.smtpSenderName = branding.smtpSenderName
        }
        if (branding.smtpUseSSL !== undefined) {
            response.smtpUseSSL = branding.smtpUseSSL
        }
        if (branding.smtpUseTLS !== undefined) {
            response.smtpUseTLS = branding.smtpUseTLS
        }
        if (branding.customDomain) {
            response.customDomain = branding.customDomain
        }
        if (branding.customDomainVerified !== undefined) {
            response.customDomainVerified = branding.customDomainVerified
        }
        if (branding.showPoweredBy !== undefined) {
            response.showPoweredBy = branding.showPoweredBy
        }
        if (branding.privacyPolicyUrl) {
            response.privacyPolicyUrl = branding.privacyPolicyUrl
        }
        if (branding.termsOfServiceUrl) {
            response.termsOfServiceUrl = branding.termsOfServiceUrl
        }
        if (branding.supportEmail) {
            response.supportEmail = branding.supportEmail
        }
        if (branding.supportUrl) {
            response.supportUrl = branding.supportUrl
        }

        return response
    },
}
