import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { customBrandingService, CreateCustomBrandingRequest, UpdateCustomBrandingRequest, CustomBrandingResponse } from './custom-branding-service'
import { assertNotNullOrUndefined, EndpointScope, PrincipalType, SERVICE_KEY_SECURITY_OPENAPI } from '@activepieces/shared'
// Audit logging - using custom audit log service instead
import { customAuditLogService } from '../audit-logs/custom-audit-log-service'
import { CustomAuditEventName } from '../audit-logs/custom-audit-log-types'

const CreateCustomBrandingRequestSchema = Type.Object({
    platformName: Type.String(),
    primaryColor: Type.String(),
    secondaryColor: Type.Optional(Type.String()),
    accentColor: Type.Optional(Type.String()),
    logoUrl: Type.Optional(Type.String()),
    logoIconUrl: Type.Optional(Type.String()),
    faviconUrl: Type.Optional(Type.String()),
    backgroundImageUrl: Type.Optional(Type.String()),
    customCss: Type.Optional(Type.String()),
    smtpHost: Type.Optional(Type.String()),
    smtpPort: Type.Optional(Type.Number()),
    smtpUser: Type.Optional(Type.String()),
    smtpPassword: Type.Optional(Type.String()),
    smtpSenderEmail: Type.Optional(Type.String()),
    smtpSenderName: Type.Optional(Type.String()),
    smtpUseSSL: Type.Optional(Type.Boolean()),
    smtpUseTLS: Type.Optional(Type.Boolean()),
    customDomain: Type.Optional(Type.String()),
    customDomainVerified: Type.Optional(Type.Boolean()),
    showPoweredBy: Type.Optional(Type.Boolean()),
    privacyPolicyUrl: Type.Optional(Type.String()),
    termsOfServiceUrl: Type.Optional(Type.String()),
    supportEmail: Type.Optional(Type.String()),
    supportUrl: Type.Optional(Type.String()),
})

const UpdateCustomBrandingRequestSchema = Type.Object({
    platformName: Type.Optional(Type.String()),
    primaryColor: Type.Optional(Type.String()),
    secondaryColor: Type.Optional(Type.String()),
    accentColor: Type.Optional(Type.String()),
    logoUrl: Type.Optional(Type.String()),
    logoIconUrl: Type.Optional(Type.String()),
    faviconUrl: Type.Optional(Type.String()),
    backgroundImageUrl: Type.Optional(Type.String()),
    customCss: Type.Optional(Type.String()),
    smtpHost: Type.Optional(Type.String()),
    smtpPort: Type.Optional(Type.Number()),
    smtpUser: Type.Optional(Type.String()),
    smtpPassword: Type.Optional(Type.String()),
    smtpSenderEmail: Type.Optional(Type.String()),
    smtpSenderName: Type.Optional(Type.String()),
    smtpUseSSL: Type.Optional(Type.Boolean()),
    smtpUseTLS: Type.Optional(Type.Boolean()),
    customDomain: Type.Optional(Type.String()),
    customDomainVerified: Type.Optional(Type.Boolean()),
    showPoweredBy: Type.Optional(Type.Boolean()),
    privacyPolicyUrl: Type.Optional(Type.String()),
    termsOfServiceUrl: Type.Optional(Type.String()),
    supportEmail: Type.Optional(Type.String()),
    supportUrl: Type.Optional(Type.String()),
})

const CustomBrandingResponseSchema = Type.Object({
    id: Type.String(),
    platformId: Type.String(),
    platformName: Type.String(),
    primaryColor: Type.String(),
    secondaryColor: Type.Optional(Type.String()),
    accentColor: Type.Optional(Type.String()),
    logoUrl: Type.Optional(Type.String()),
    logoIconUrl: Type.Optional(Type.String()),
    faviconUrl: Type.Optional(Type.String()),
    backgroundImageUrl: Type.Optional(Type.String()),
    customCss: Type.Optional(Type.String()),
    smtpHost: Type.Optional(Type.String()),
    smtpPort: Type.Optional(Type.Number()),
    smtpUser: Type.Optional(Type.String()),
    smtpSenderEmail: Type.Optional(Type.String()),
    smtpSenderName: Type.Optional(Type.String()),
    smtpUseSSL: Type.Optional(Type.Boolean()),
    smtpUseTLS: Type.Optional(Type.Boolean()),
    customDomain: Type.Optional(Type.String()),
    customDomainVerified: Type.Optional(Type.Boolean()),
    showPoweredBy: Type.Optional(Type.Boolean()),
    privacyPolicyUrl: Type.Optional(Type.String()),
    termsOfServiceUrl: Type.Optional(Type.String()),
    supportEmail: Type.Optional(Type.String()),
    supportUrl: Type.Optional(Type.String()),
    isActive: Type.Boolean(),
    created: Type.String({ format: 'date-time' }),
    updated: Type.String({ format: 'date-time' }),
})

export const customBrandingController: FastifyPluginAsyncTypebox = async (app) => {
    // Test endpoint without authentication
    app.get('/test', async (request, reply) => {
        return reply.status(StatusCodes.OK).send({ message: 'API is working' })
    })

    // Get branding for current platform
    app.get('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-branding'],
            description: 'Get branding for current platform',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: Type.Union([CustomBrandingResponseSchema, Type.Null()]),
            },
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        // In COMMUNITY edition, platformId is null, use a default platform ID
        const platformId = platform?.id || 'default'

        try {
            const branding = await customBrandingService.getByPlatformId(platformId)
            if (!branding) {
                return reply.status(StatusCodes.OK).send(null)
            }
            
            // Final sanitization pass: ensure absolutely no # characters anywhere
            let primaryColor = String(branding.primaryColor || '6366f1').replace(/#/g, '').trim()
            // Final check: ensure it's not empty or just #
            if (!primaryColor || primaryColor === '#' || primaryColor.length === 0) {
                primaryColor = '6366f1'
            }
            
            const cleanedBranding: any = {
                id: branding.id,
                platformId: branding.platformId,
                platformName: branding.platformName,
                primaryColor: primaryColor,
                isActive: branding.isActive,
                created: branding.created,
                updated: branding.updated,
            }
            
            // Add optional fields only if they exist and sanitize colors
            if (branding.secondaryColor) {
                const cleaned = String(branding.secondaryColor).replace(/#/g, '').trim()
                if (cleaned) {
                    cleanedBranding.secondaryColor = cleaned
                }
            }
            if (branding.accentColor) {
                const cleaned = String(branding.accentColor).replace(/#/g, '').trim()
                if (cleaned) {
                    cleanedBranding.accentColor = cleaned
                }
            }
            if (branding.logoUrl) {
                cleanedBranding.logoUrl = branding.logoUrl
            }
            if (branding.logoIconUrl) {
                cleanedBranding.logoIconUrl = branding.logoIconUrl
            }
            if (branding.faviconUrl) {
                cleanedBranding.faviconUrl = branding.faviconUrl
            }
            if (branding.backgroundImageUrl) {
                cleanedBranding.backgroundImageUrl = branding.backgroundImageUrl
            }
            if (branding.customCss) {
                cleanedBranding.customCss = branding.customCss
            }
            if (branding.smtpHost) {
                cleanedBranding.smtpHost = branding.smtpHost
            }
            if (branding.smtpPort !== undefined) {
                cleanedBranding.smtpPort = branding.smtpPort
            }
            if (branding.smtpUser) {
                cleanedBranding.smtpUser = branding.smtpUser
            }
            if (branding.smtpSenderEmail) {
                cleanedBranding.smtpSenderEmail = branding.smtpSenderEmail
            }
            if (branding.smtpSenderName) {
                cleanedBranding.smtpSenderName = branding.smtpSenderName
            }
            if (branding.smtpUseSSL !== undefined) {
                cleanedBranding.smtpUseSSL = branding.smtpUseSSL
            }
            if (branding.smtpUseTLS !== undefined) {
                cleanedBranding.smtpUseTLS = branding.smtpUseTLS
            }
            if (branding.customDomain) {
                cleanedBranding.customDomain = branding.customDomain
            }
            if (branding.customDomainVerified !== undefined) {
                cleanedBranding.customDomainVerified = branding.customDomainVerified
            }
            if (branding.showPoweredBy !== undefined) {
                cleanedBranding.showPoweredBy = branding.showPoweredBy
            }
            if (branding.privacyPolicyUrl) {
                cleanedBranding.privacyPolicyUrl = branding.privacyPolicyUrl
            }
            if (branding.termsOfServiceUrl) {
                cleanedBranding.termsOfServiceUrl = branding.termsOfServiceUrl
            }
            if (branding.supportEmail) {
                cleanedBranding.supportEmail = branding.supportEmail
            }
            if (branding.supportUrl) {
                cleanedBranding.supportUrl = branding.supportUrl
            }
            
            return reply.status(StatusCodes.OK).send(cleanedBranding)
        } catch (error) {
            request.log.error(error, 'Error fetching branding')
            return reply.status(StatusCodes.OK).send(null)
        }
    })

    // Create branding for current platform
    app.post('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-branding'],
            description: 'Create branding for current platform',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            body: CreateCustomBrandingRequestSchema,
            response: {
                [StatusCodes.CREATED]: CustomBrandingResponseSchema,
            },
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        // In COMMUNITY edition, platformId is null, use a default platform ID
        const platformId = platform?.id || 'default'

        const createRequest: CreateCustomBrandingRequest = {
            platformId: platformId,
            platformName: request.body.platformName,
            primaryColor: request.body.primaryColor,
            secondaryColor: request.body.secondaryColor,
            accentColor: request.body.accentColor,
            logoUrl: request.body.logoUrl,
            logoIconUrl: request.body.logoIconUrl,
            faviconUrl: request.body.faviconUrl,
            backgroundImageUrl: request.body.backgroundImageUrl,
            customCss: request.body.customCss,
            smtpHost: request.body.smtpHost,
            smtpPort: request.body.smtpPort,
            smtpUser: request.body.smtpUser,
            smtpPassword: request.body.smtpPassword,
            smtpSenderEmail: request.body.smtpSenderEmail,
            smtpSenderName: request.body.smtpSenderName,
            smtpUseSSL: request.body.smtpUseSSL,
            smtpUseTLS: request.body.smtpUseTLS,
            customDomain: request.body.customDomain,
            customDomainVerified: request.body.customDomainVerified,
            showPoweredBy: request.body.showPoweredBy,
            privacyPolicyUrl: request.body.privacyPolicyUrl,
            termsOfServiceUrl: request.body.termsOfServiceUrl,
            supportEmail: request.body.supportEmail,
            supportUrl: request.body.supportUrl,
        }

        const branding = await customBrandingService.create(createRequest)

        // Log custom audit event
        await customAuditLogService.logFromRequest(request, {
            action: CustomAuditEventName.BRANDING_CREATED,
            resource: 'branding',
            resourceId: branding.id,
            data: {
                platformName: request.body.platformName,
                primaryColor: request.body.primaryColor,
                logoUrl: request.body.logoUrl,
                customDomain: request.body.customDomain,
            },
            metadata: {},
        }, app.log)

        return reply.status(StatusCodes.CREATED).send(branding)
    })

    // Update branding for current platform
    app.patch('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-branding'],
            description: 'Update branding for current platform',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            body: UpdateCustomBrandingRequestSchema,
            response: {
                [StatusCodes.OK]: CustomBrandingResponseSchema,
            },
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        // In COMMUNITY edition, platformId is null, use a default platform ID
        const platformId = platform?.id || 'default'

        const updateRequest: UpdateCustomBrandingRequest = {
            platformName: request.body.platformName,
            primaryColor: request.body.primaryColor,
            secondaryColor: request.body.secondaryColor,
            accentColor: request.body.accentColor,
            logoUrl: request.body.logoUrl,
            logoIconUrl: request.body.logoIconUrl,
            faviconUrl: request.body.faviconUrl,
            backgroundImageUrl: request.body.backgroundImageUrl,
            customCss: request.body.customCss,
            smtpHost: request.body.smtpHost,
            smtpPort: request.body.smtpPort,
            smtpUser: request.body.smtpUser,
            smtpPassword: request.body.smtpPassword,
            smtpSenderEmail: request.body.smtpSenderEmail,
            smtpSenderName: request.body.smtpSenderName,
            smtpUseSSL: request.body.smtpUseSSL,
            smtpUseTLS: request.body.smtpUseTLS,
            customDomain: request.body.customDomain,
            customDomainVerified: request.body.customDomainVerified,
            showPoweredBy: request.body.showPoweredBy,
            privacyPolicyUrl: request.body.privacyPolicyUrl,
            termsOfServiceUrl: request.body.termsOfServiceUrl,
            supportEmail: request.body.supportEmail,
            supportUrl: request.body.supportUrl,
        }

        const branding = await customBrandingService.update(platformId, updateRequest)

        // Log custom audit event
        await customAuditLogService.logFromRequest(request, {
            action: CustomAuditEventName.BRANDING_UPDATED,
            resource: 'branding',
            resourceId: branding.id,
            data: {
                platformName: branding.platformName,
                changes: Object.keys(request.body),
            },
            metadata: {},
        }, app.log)

        return reply.status(StatusCodes.OK).send(branding)
    })

    // Delete branding for current platform
    app.delete('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-branding'],
            description: 'Delete branding for current platform',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: Type.Object({
                    success: Type.Boolean(),
                }),
            },
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        // In COMMUNITY edition, platformId is null, use a default platform ID
        const platformId = platform?.id || 'default'

        const branding = await customBrandingService.getByPlatformId(platformId)
        if (!branding) {
            return reply.status(StatusCodes.NOT_FOUND).send({ success: false })
        }

        await customBrandingService.delete(platformId)

        // Log custom audit event
        await customAuditLogService.logFromRequest(request, {
            action: CustomAuditEventName.BRANDING_DELETED,
            resource: 'branding',
            resourceId: branding.id,
            data: {
                platformName: branding.platformName,
            },
            metadata: {},
        }, app.log)

        return reply.status(StatusCodes.OK).send({ success: true })
    })

    // Toggle branding status
    app.patch('/toggle', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-branding'],
            description: 'Toggle branding status for current platform',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: CustomBrandingResponseSchema,
            },
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        // In COMMUNITY edition, platformId is null, use a default platform ID
        const platformId = platform?.id || 'default'

        const branding = await customBrandingService.toggleStatus(platformId)

        // Log custom audit event
        await customAuditLogService.logFromRequest(request, {
            action: CustomAuditEventName.BRANDING_UPDATED,
            resource: 'branding',
            resourceId: branding.id,
            data: {
                platformName: branding.platformName,
                newStatus: branding.isActive,
                oldStatus: !branding.isActive,
            },
            metadata: { action: 'toggle_status' },
        }, app.log)

        return reply.status(StatusCodes.OK).send(branding)
    })

    // Validate SMTP configuration
    app.post('/validate-smtp', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-branding'],
            description: 'Validate SMTP configuration',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            body: Type.Object({
                host: Type.String(),
                port: Type.Number(),
                user: Type.String(),
                password: Type.String(),
                senderEmail: Type.String(),
                senderName: Type.Optional(Type.String()),
                useSSL: Type.Optional(Type.Boolean()),
                useTLS: Type.Optional(Type.Boolean()),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    valid: Type.Boolean(),
                    message: Type.Optional(Type.String()),
                }),
            },
        },
    }, async (request, reply) => {
        try {
            const isValid = await customBrandingService.validateSmtpConfig(request.body)
            return reply.status(StatusCodes.OK).send({
                valid: isValid,
                message: isValid ? 'SMTP configuration is valid' : 'SMTP configuration is invalid',
            })
        } catch (error) {
            return reply.status(StatusCodes.OK).send({
                valid: false,
                message: 'Failed to validate SMTP configuration',
            })
        }
    })

    // Validate custom domain
    app.post('/validate-domain', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-branding'],
            description: 'Validate custom domain',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            body: Type.Object({
                domain: Type.String(),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    valid: Type.Boolean(),
                    message: Type.Optional(Type.String()),
                }),
            },
        },
    }, async (request, reply) => {
        try {
            const isValid = await customBrandingService.validateCustomDomain(request.body.domain)
            return reply.status(StatusCodes.OK).send({
                valid: isValid,
                message: isValid ? 'Domain format is valid' : 'Domain format is invalid',
            })
        } catch (error) {
            return reply.status(StatusCodes.OK).send({
                valid: false,
                message: 'Failed to validate domain',
            })
        }
    })
}
