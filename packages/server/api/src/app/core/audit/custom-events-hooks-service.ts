import { FastifyBaseLogger, FastifyRequest } from 'fastify'
import { PrincipalType, isNil } from '@activepieces/shared'
import { customAuditLogService } from '../../custom-features/audit-logs/custom-audit-log-service'
import { CustomAuditEventName } from '../../custom-features/audit-logs/custom-audit-log-types'
import { authenticationUtils } from '../../authentication/authentication-utils'
import { userIdentityService } from '../../authentication/user-identity/user-identity-service'
import { networkUtils, AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../helper/system/system'
import { userService } from '../../user/user-service'
import { projectService } from '../../project/project-service'

/**
 * Custom Events Hooks Service that integrates with our custom audit logging
 * This replaces the default empty eventsHooks implementation
 */
export const customEventsHooksService = (log: FastifyBaseLogger) => ({
    async sendUserEvent(requestInformation: any, params: any): Promise<void> {
        try {
            // Map Activepieces event names to our custom event names
            const customAction = mapEventName(params.action)
            
            await customAuditLogService.create({
                action: customAction,
                resource: getResourceFromAction(customAction),
                resourceId: params.data?.flow?.id || params.data?.project?.id,
                data: {
                    userEmail: requestInformation.userEmail,
                    projectName: requestInformation.projectDisplayName,
                    ...params.data,
                },
                metadata: {
                    source: 'eventsHooks',
                    originalAction: params.action,
                },
                userId: requestInformation.userId,
                projectId: requestInformation.projectId,
                platformId: requestInformation.platformId,
                ip: requestInformation.ip,
            })
            
            log.info({
                action: customAction,
                message: '[CustomEventsHooks#sendUserEvent] Custom audit event logged',
            })
        } catch (error) {
            log.error({
                error: error instanceof Error ? error.message : 'Unknown error',
                message: '[CustomEventsHooks#sendUserEvent] Failed to log custom audit event',
            })
        }
    },

    async sendUserEventFromRequest(request: FastifyRequest, params: any): Promise<void> {
        try {
            // Skip for unknown/worker principals
            if ([PrincipalType.UNKNOWN, PrincipalType.WORKER].includes(request.principal.type)) {
                return
            }

            const userId = await authenticationUtils.extractUserIdFromPrincipal(request.principal)
            const customAction = mapEventName(params.action)
            
            // Fetch user email and project display name
            let userEmail: string | undefined
            let projectDisplayName: string | undefined
            
            if (userId) {
                try {
                    const user = await userService.getOneOrFail({ id: userId })
                    if (!isNil(user.identityId)) {
                        const identity = await userIdentityService(log).getOneOrFail({ id: user.identityId })
                        userEmail = identity.email
                    }
                } catch (error) {
                    log.warn({ userId, error: error instanceof Error ? error.message : 'Unknown error' }, 'Failed to fetch user email')
                }
            }
            
            if (request.principal.projectId) {
                try {
                    const project = await projectService.getOne(request.principal.projectId)
                    projectDisplayName = project?.displayName
                } catch (error) {
                    log.warn({ projectId: request.principal.projectId, error: error instanceof Error ? error.message : 'Unknown error' }, 'Failed to fetch project display name')
                }
            }
            
            await customAuditLogService.create({
                action: customAction,
                resource: getResourceFromAction(customAction),
                resourceId: params.data?.flow?.id || params.data?.project?.id,
                data: {
                    userEmail,
                    projectName: projectDisplayName,
                    ...params.data,
                },
                metadata: {
                    source: 'eventsHooks',
                    originalAction: params.action,
                },
                userId,
                projectId: request.principal.projectId,
                platformId: request.principal.platform.id,
                ip: networkUtils.extractClientRealIp(request, system.get(AppSystemProp.CLIENT_REAL_IP_HEADER)),
            })
            
            log.info({
                action: customAction,
                message: '[CustomEventsHooks#sendUserEventFromRequest] Custom audit event logged',
            })
        } catch (error) {
            log.error({
                error: error instanceof Error ? error.message : 'Unknown error',
                message: '[CustomEventsHooks#sendUserEventFromRequest] Failed to log custom audit event',
            })
        }
    },

    async sendWorkerEvent(projectId: string, params: any): Promise<void> {
        try {
            const customAction = mapEventName(params.action)
            
            await customAuditLogService.create({
                action: customAction,
                resource: getResourceFromAction(customAction),
                resourceId: params.data?.flow?.id || projectId,
                data: {
                    projectId,
                    ...params.data,
                },
                metadata: {
                    source: 'eventsHooks',
                    originalAction: params.action,
                    isWorkerEvent: true,
                },
                projectId,
                platformId: '', // Worker events don't have platform context
            })
            
            log.info({
                action: customAction,
                message: '[CustomEventsHooks#sendWorkerEvent] Custom worker audit event logged',
            })
        } catch (error) {
            log.error({
                error: error instanceof Error ? error.message : 'Unknown error',
                message: '[CustomEventsHooks#sendWorkerEvent] Failed to log custom worker audit event',
            })
        }
    },
})

/**
 * Maps Activepieces event names to our custom event names
 */
function mapEventName(activepiecesAction: string): CustomAuditEventName {
    const eventMap: Record<string, CustomAuditEventName> = {
        // Authentication events
        'USER_SIGNED_IN': CustomAuditEventName.USER_SIGNED_IN,
        'USER_SIGNED_OUT': CustomAuditEventName.USER_SIGNED_OUT,
        'USER_SIGNED_UP': CustomAuditEventName.USER_SIGNED_UP,
        'USER_PASSWORD_RESET': CustomAuditEventName.USER_PASSWORD_RESET,
        'USER_EMAIL_VERIFIED': CustomAuditEventName.USER_EMAIL_VERIFIED,
        
        // Flow events
        'FLOW_CREATED': CustomAuditEventName.FLOW_CREATED,
        'FLOW_UPDATED': CustomAuditEventName.FLOW_UPDATED,
        'FLOW_DELETED': CustomAuditEventName.FLOW_DELETED,
        'FLOW_PUBLISHED': CustomAuditEventName.FLOW_PUBLISHED,
        'FLOW_UNPUBLISHED': CustomAuditEventName.FLOW_UNPUBLISHED,
        
        // Flow run events
        'FLOW_RUN_STARTED': CustomAuditEventName.FLOW_RUN_STARTED,
        'FLOW_RUN_FINISHED': CustomAuditEventName.FLOW_RUN_FINISHED,
        'FLOW_RUN_FAILED': CustomAuditEventName.FLOW_RUN_FAILED,
        'FLOW_RUN_RESUMED': CustomAuditEventName.FLOW_RUN_RESUMED,
        
        // Connection events
        'CONNECTION_CREATED': CustomAuditEventName.CONNECTION_CREATED,
        'CONNECTION_UPDATED': CustomAuditEventName.CONNECTION_UPDATED,
        'CONNECTION_DELETED': CustomAuditEventName.CONNECTION_DELETED,
        
        // Folder events
        'FOLDER_CREATED': CustomAuditEventName.FOLDER_CREATED,
        'FOLDER_UPDATED': CustomAuditEventName.FOLDER_UPDATED,
        'FOLDER_DELETED': CustomAuditEventName.FOLDER_DELETED,
        
        // Project events
        'PROJECT_CREATED': CustomAuditEventName.PROJECT_CREATED,
        'PROJECT_UPDATED': CustomAuditEventName.PROJECT_UPDATED,
        'PROJECT_DELETED': CustomAuditEventName.PROJECT_DELETED,
        
        // API Key events
        'API_KEY_CREATED': CustomAuditEventName.API_KEY_CREATED,
        'API_KEY_UPDATED': CustomAuditEventName.API_KEY_UPDATED,
        'API_KEY_DELETED': CustomAuditEventName.API_KEY_DELETED,
        'API_KEY_USED': CustomAuditEventName.API_KEY_USED,
    }
    
    return eventMap[activepiecesAction] || CustomAuditEventName.SYSTEM_INFO
}

/**
 * Determines the resource type from the action
 */
function getResourceFromAction(action: CustomAuditEventName): string {
    if (action.includes('user.')) return 'user'
    if (action.includes('flow.')) return 'flow'
    if (action.includes('connection.')) return 'connection'
    if (action.includes('folder.')) return 'folder'
    if (action.includes('project.')) return 'project'
    if (action.includes('api.key')) return 'api_key'
    if (action.includes('system.')) return 'system'
    return 'unknown'
}
