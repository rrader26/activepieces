import { FastifyRequest } from 'fastify'
import { customAuditLogService } from '../../custom-features/audit-logs/custom-audit-log-service'
import { CustomAuditEventName } from '../../custom-features/audit-logs/custom-audit-log-types'

/**
 * Centralized audit logging service for the application
 * This service provides easy-to-use methods for logging various user actions
 */
export class AuditLogger {
    private static instance: AuditLogger

    public static getInstance(): AuditLogger {
        if (!AuditLogger.instance) {
            AuditLogger.instance = new AuditLogger()
        }
        return AuditLogger.instance
    }

    /**
     * Log user authentication events
     */
    async logUserSignIn(request: FastifyRequest, userEmail: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.USER_SIGNED_IN,
                resource: 'user',
                resourceId: request.principal?.id,
                data: {
                    userEmail,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log user sign in')
        }
    }

    async logUserSignOut(request: FastifyRequest, userEmail: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.USER_SIGNED_OUT,
                resource: 'user',
                resourceId: request.principal?.id,
                data: {
                    userEmail,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log user sign out')
        }
    }

    async logUserSignUp(request: FastifyRequest, userEmail: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.USER_SIGNED_UP,
                resource: 'user',
                resourceId: request.principal?.id,
                data: {
                    userEmail,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log user sign up')
        }
    }

    /**
     * Log flow management events
     */
    async logFlowCreated(request: FastifyRequest, flowId: string, flowName: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.FLOW_CREATED,
                resource: 'flow',
                resourceId: flowId,
                data: {
                    flowName,
                    projectName: request.principal?.projectId,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log flow creation')
        }
    }

    async logFlowUpdated(request: FastifyRequest, flowId: string, flowName: string, updateType: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.FLOW_UPDATED,
                resource: 'flow',
                resourceId: flowId,
                data: {
                    flowName,
                    updateType,
                    projectName: request.principal?.projectId,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log flow update')
        }
    }

    async logFlowDeleted(request: FastifyRequest, flowId: string, flowName: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.FLOW_DELETED,
                resource: 'flow',
                resourceId: flowId,
                data: {
                    flowName,
                    projectName: request.principal?.projectId,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log flow deletion')
        }
    }

    /**
     * Log API key management events
     */
    async logApiKeyCreated(request: FastifyRequest, apiKeyId: string, apiKeyName: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.API_KEY_CREATED,
                resource: 'api_key',
                resourceId: apiKeyId,
                data: {
                    apiKeyName,
                    permissions: additionalData?.permissions || [],
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log API key creation')
        }
    }

    async logApiKeyUpdated(request: FastifyRequest, apiKeyId: string, apiKeyName: string, updateType: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.API_KEY_UPDATED,
                resource: 'api_key',
                resourceId: apiKeyId,
                data: {
                    apiKeyName,
                    updateType,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log API key update')
        }
    }

    async logApiKeyDeleted(request: FastifyRequest, apiKeyId: string, apiKeyName: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.API_KEY_DELETED,
                resource: 'api_key',
                resourceId: apiKeyId,
                data: {
                    apiKeyName,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log API key deletion')
        }
    }

    /**
     * Log project management events
     */
    async logProjectCreated(request: FastifyRequest, projectId: string, projectName: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.PROJECT_CREATED,
                resource: 'project',
                resourceId: projectId,
                data: {
                    projectName,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log project creation')
        }
    }

    /**
     * Log connection management events
     */
    async logConnectionCreated(request: FastifyRequest, connectionId: string, connectionName: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.CONNECTION_CREATED,
                resource: 'connection',
                resourceId: connectionId,
                data: {
                    connectionName,
                    projectName: request.principal?.projectId,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log connection creation')
        }
    }

    /**
     * Log branding management events
     */
    async logCustomBrandingCreated(request: FastifyRequest, brandingId: string, platformName: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.BRANDING_CREATED,
                resource: 'branding',
                resourceId: brandingId,
                data: {
                    platformName,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log branding creation')
        }
    }

    async logCustomBrandingUpdated(request: FastifyRequest, brandingId: string, platformName: string, updateType: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.BRANDING_UPDATED,
                resource: 'branding',
                resourceId: brandingId,
                data: {
                    platformName,
                    updateType,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log branding update')
        }
    }

    async logCustomBrandingDeleted(request: FastifyRequest, brandingId: string, platformName: string, additionalData?: Record<string, any>) {
        try {
            await customAuditLogService.logFromRequest(request, {
                action: CustomAuditEventName.BRANDING_DELETED,
                resource: 'branding',
                resourceId: brandingId,
                data: {
                    platformName,
                    ip: request.ip,
                    userAgent: request.headers['user-agent'] as string,
                    ...additionalData,
                },
            }, request.log)
        } catch (error) {
            request.log.error({ error }, 'Failed to log branding deletion')
        }
    }

    /**
     * Log system events
     */
    async logSystemEvent(platformId: string, action: CustomAuditEventName, resource: string, data: Record<string, any>, logger?: any) {
        try {
            await customAuditLogService.logSystemEvent(platformId, {
                action,
                resource,
                data,
            }, logger)
        } catch (error) {
            logger?.error({ error }, 'Failed to log system event')
        }
    }
}

// Export singleton instance
export const auditLogger = AuditLogger.getInstance()
