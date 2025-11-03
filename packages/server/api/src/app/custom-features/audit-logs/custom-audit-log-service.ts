import {
    apId,
    assertNotNullOrUndefined,
    isNil,
    SeekPage,
} from '@activepieces/shared'
import { FastifyBaseLogger, FastifyRequest } from 'fastify'
import { repoFactory } from '../../core/db/repo-factory'
import { CustomAuditLogEntity, CustomAuditLog } from './custom-audit-log-entity'
import { 
    CustomAuditEvent, 
    CustomAuditLogRequest, 
    CustomAuditEventName,
    CustomAuditEventData 
} from './custom-audit-log-types'

const repo = repoFactory<CustomAuditLog>(CustomAuditLogEntity)

export interface CustomAuditLogResponse {
    id: string
    created: string
    action: string
    resource: string
    resourceId?: string
    userId?: string
    userEmail?: string
    projectId?: string
    projectDisplayName?: string
    platformId: string
    ip?: string
    userAgent?: string
    data: Record<string, any>
    metadata: Record<string, any>
}

export interface ListCustomAuditLogsRequest {
    platformId: string
    projectId?: string
    userId?: string
    action?: string
    resource?: string
    limit?: number
    cursor?: string
    createdBefore?: string
    createdAfter?: string
}

export const customAuditLogService = {
    async create(request: CustomAuditLogRequest): Promise<CustomAuditLogResponse> {
        const auditLog = await repo().save({
            id: apId(),
            action: request.action,
            resource: request.resource,
            resourceId: request.resourceId,
            userId: request.userId,
            userEmail: request.data.userEmail,
            projectId: request.projectId,
            projectDisplayName: request.data.projectName,
            platformId: request.platformId,
            ip: request.ip,
            userAgent: request.userAgent,
            data: request.data,
            metadata: request.metadata || {},
        })

        return {
            id: auditLog.id,
            created: auditLog.created.toISOString(),
            action: auditLog.action,
            resource: auditLog.resource,
            resourceId: auditLog.resourceId,
            userId: auditLog.userId,
            userEmail: auditLog.userEmail,
            projectId: auditLog.projectId,
            projectDisplayName: auditLog.projectDisplayName,
            platformId: auditLog.platformId,
            ip: auditLog.ip,
            userAgent: auditLog.userAgent,
            data: auditLog.data,
            metadata: auditLog.metadata,
        }
    },

    async list(request: ListCustomAuditLogsRequest): Promise<{ data: CustomAuditLogResponse[]; next: null; previous: null }> {
        const queryBuilder = repo().createQueryBuilder('audit_log')
            .where('audit_log.platformId = :platformId', { platformId: request.platformId })
            .orderBy('audit_log.created', 'DESC')

        if (request.projectId) {
            queryBuilder.andWhere('audit_log.projectId = :projectId', { projectId: request.projectId })
        }

        if (request.userId) {
            queryBuilder.andWhere('audit_log.userId = :userId', { userId: request.userId })
        }

        if (request.action) {
            queryBuilder.andWhere('audit_log.action = :action', { action: request.action })
        }

        if (request.resource) {
            queryBuilder.andWhere('audit_log.resource = :resource', { resource: request.resource })
        }

        if (request.createdAfter) {
            queryBuilder.andWhere('audit_log.created >= :createdAfter', { createdAfter: new Date(request.createdAfter) })
        }

        if (request.createdBefore) {
            queryBuilder.andWhere('audit_log.created <= :createdBefore', { createdBefore: new Date(request.createdBefore) })
        }

        if (request.cursor) {
            queryBuilder.andWhere('audit_log.created < :cursor', { cursor: new Date(request.cursor) })
        }

        const limit = request.limit || 50
        queryBuilder.limit(limit)

        const data = await queryBuilder.getMany()

        const response = data.map(log => ({
            id: log.id,
            created: log.created.toISOString(),
            action: log.action,
            resource: log.resource,
            resourceId: log.resourceId,
            userId: log.userId,
            userEmail: log.userEmail,
            projectId: log.projectId,
            projectDisplayName: log.projectDisplayName,
            platformId: log.platformId,
            ip: log.ip,
            userAgent: log.userAgent,
            data: log.data,
            metadata: log.metadata,
        }))

        return {
            data: response,
            next: null,
            previous: null,
        }
    },

    async getById(id: string, platformId: string): Promise<CustomAuditLogResponse | null> {
        const auditLog = await repo().findOneBy({ id, platformId })
        
        if (!auditLog) {
            return null
        }

        return {
            id: auditLog.id,
            created: auditLog.created.toISOString(),
            action: auditLog.action,
            resource: auditLog.resource,
            resourceId: auditLog.resourceId,
            userId: auditLog.userId,
            userEmail: auditLog.userEmail,
            projectId: auditLog.projectId,
            projectDisplayName: auditLog.projectDisplayName,
            platformId: auditLog.platformId,
            ip: auditLog.ip,
            userAgent: auditLog.userAgent,
            data: auditLog.data,
            metadata: auditLog.metadata,
        }
    },

    // Helper method to log events from requests
    async logFromRequest(
        request: FastifyRequest, 
        event: CustomAuditEvent,
        logger?: FastifyBaseLogger
    ): Promise<void> {
        try {
            // In COMMUNITY edition, platformId might be null, use 'default' as fallback
            const platformId = request.principal?.platform?.id || 'default'
            const userId = request.principal?.id
            const projectId = request.principal?.projectId

            const ip = request.ip || request.headers['x-forwarded-for'] as string
            const userAgent = request.headers['user-agent'] as string

            await customAuditLogService.create({
                action: event.action,
                resource: event.resource,
                resourceId: event.resourceId,
                data: {
                    ...event.data,
                    ip,
                    userAgent,
                    timestamp: new Date().toISOString(),
                },
                metadata: event.metadata,
                userId,
                projectId,
                platformId,
                ip,
                userAgent,
            })

            logger?.info({
                action: event.action,
                resource: event.resource,
                message: 'Custom audit event logged',
            })
        } catch (error) {
            logger?.error({
                error: error instanceof Error ? error.message : 'Unknown error',
                message: 'Failed to log custom audit event',
            })
        }
    },

    // Helper method to log system events
    async logSystemEvent(
        platformId: string,
        event: CustomAuditEvent,
        logger?: FastifyBaseLogger
    ): Promise<void> {
        try {
            await customAuditLogService.create({
                action: event.action,
                resource: event.resource,
                resourceId: event.resourceId,
                data: {
                    ...event.data,
                    timestamp: new Date().toISOString(),
                },
                metadata: event.metadata,
                platformId,
            })

            logger?.info({
                action: event.action,
                resource: event.resource,
                message: 'Custom system audit event logged',
            })
        } catch (error) {
            logger?.error({
                error: error instanceof Error ? error.message : 'Unknown error',
                message: 'Failed to log custom system audit event',
            })
        }
    },
}
