import {
    ActivepiecesError,
    ApId,
    assertNotNullOrUndefined,
    EndpointScope,
    ErrorCode,
    ListUsersRequestBody,
    PrincipalType,
    SeekPage,
    SERVICE_KEY_SECURITY_OPENAPI,
    SystemRole,
    UpdateUserRequestBody,
    UserWithMetaInformation,
} from '@activepieces/shared'
import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { userService } from '../user-service'
import { customAuditLogService } from '../../custom-features/audit-logs/custom-audit-log-service'
import { CustomAuditEventName } from '../../custom-features/audit-logs/custom-audit-log-types'
import { userIdentityService } from '../../authentication/user-identity/user-identity-service'
import { system } from '../../helper/system/system'

export const platformUserController: FastifyPluginAsyncTypebox = async (app) => {

    app.get('/', ListUsersRequest, async (req) => {
        const platformId = req.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        return userService.list({
            platformId,
            externalId: req.query.externalId,
            cursorRequest: req.query.cursor ?? null,
            limit: req.query.limit ?? 10,
        })
    })

    app.post('/:id', UpdateUserRequest, async (req) => {
        const platformId = req.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        // Get the user before update to capture old values
        const userBeforeUpdate = await userService.getMetaInformation({ id: req.params.id })

        const updatedUser = await userService.update({
            id: req.params.id,
            platformId,
            platformRole: req.body.platformRole,
            systemRole: req.body.systemRole,
            status: req.body.status,
            externalId: req.body.externalId,
        })

        // Log audit events for role changes
        if (req.body.platformRole && req.body.platformRole !== userBeforeUpdate?.platformRole) {
            await customAuditLogService.logFromRequest(req, {
                action: CustomAuditEventName.USER_ROLE_CHANGED,
                resource: 'user',
                resourceId: req.params.id,
                data: {
                    userId: req.params.id,
                    userEmail: userBeforeUpdate?.email || updatedUser.email,
                    oldPlatformRole: userBeforeUpdate?.platformRole,
                    newPlatformRole: req.body.platformRole,
                },
                metadata: {},
            }, app.log)
        }

        if (req.body.systemRole && req.body.systemRole !== userBeforeUpdate?.systemRole) {
            await customAuditLogService.logFromRequest(req, {
                action: CustomAuditEventName.USER_SYSTEM_ROLE_CHANGED,
                resource: 'user',
                resourceId: req.params.id,
                data: {
                    userId: req.params.id,
                    userEmail: userBeforeUpdate?.email || updatedUser.email,
                    oldSystemRole: userBeforeUpdate?.systemRole || SystemRole.USER,
                    newSystemRole: req.body.systemRole,
                },
                metadata: {},
            }, app.log)
        }

        // Log audit event for status changes
        if (req.body.status && req.body.status !== userBeforeUpdate?.status) {
            await customAuditLogService.logFromRequest(req, {
                action: CustomAuditEventName.USER_STATUS_CHANGED,
                resource: 'user',
                resourceId: req.params.id,
                data: {
                    userId: req.params.id,
                    userEmail: userBeforeUpdate?.email || updatedUser.email,
                    oldStatus: userBeforeUpdate?.status,
                    newStatus: req.body.status,
                },
                metadata: {},
            }, app.log)
        }

        // Log general user update if any other fields changed
        const hasOtherChanges = req.body.externalId !== undefined && req.body.externalId !== userBeforeUpdate?.externalId
        if (hasOtherChanges || (!req.body.platformRole && !req.body.systemRole && !req.body.status)) {
            await customAuditLogService.logFromRequest(req, {
                action: CustomAuditEventName.USER_UPDATED,
                resource: 'user',
                resourceId: req.params.id,
                data: {
                    userId: req.params.id,
                    userEmail: userBeforeUpdate?.email || updatedUser.email,
                    changes: {
                        platformRole: req.body.platformRole,
                        systemRole: req.body.systemRole,
                        status: req.body.status,
                        externalId: req.body.externalId,
                    },
                },
                metadata: {},
            }, app.log)
        }

        return updatedUser
    })

    app.delete('/:id', DeleteUserRequest, async (req, res) => {
        const platformId = req.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        // Get the user before deletion to log audit event
        const userBeforeDelete = await userService.getMetaInformation({ id: req.params.id }).catch(() => null)

        await userService.delete({
            id: req.params.id,
            platformId,
        })

        // Log audit event for user deletion
        if (userBeforeDelete) {
            await customAuditLogService.logFromRequest(req, {
                action: CustomAuditEventName.USER_DELETED,
                resource: 'user',
                resourceId: req.params.id,
                data: {
                    userId: req.params.id,
                    userEmail: userBeforeDelete.email,
                    platformRole: userBeforeDelete.platformRole,
                    systemRole: userBeforeDelete.systemRole,
                    status: userBeforeDelete.status,
                },
                metadata: {},
            }, app.log)
        }

        return res.status(StatusCodes.NO_CONTENT).send()
    })

    app.post('/:id/reset-password', ResetUserPasswordRequest, async (req, res) => {
        const platformId = req.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        try {
            // Get the user to find their identityId
            const user = await userService.getOrThrow({ id: req.params.id })

            // Verify user belongs to the same platform
            if (user.platformId !== platformId) {
                throw new ActivepiecesError({
                    code: ErrorCode.AUTHORIZATION,
                    params: {
                        message: 'User does not belong to this platform',
                    },
                })
            }

            // Verify identity exists before updating
            const identity = await userIdentityService(app.log).getOneOrFail({ id: user.identityId })
            
            app.log.info({
                userId: req.params.id,
                identityId: user.identityId,
                email: identity.email,
                verified: identity.verified,
            }, 'Updating password for user')

            // Update the password
            await userIdentityService(app.log).updatePassword({
                id: user.identityId,
                newPassword: req.body.newPassword,
            })

            app.log.info({
                userId: req.params.id,
                identityId: user.identityId,
            }, 'Password updated successfully')

            // Log audit event
            const userMeta = await userService.getMetaInformation({ id: req.params.id }).catch(() => null)
            if (userMeta) {
                await customAuditLogService.logFromRequest(req, {
                    action: CustomAuditEventName.USER_PASSWORD_RESET,
                    resource: 'user',
                    resourceId: req.params.id,
                    data: {
                        userId: req.params.id,
                        userEmail: userMeta.email,
                    },
                    metadata: {
                        changedBy: req.principal.id,
                        changedByEmail: req.principal.platform?.id || 'system',
                    },
                }, app.log)
            }

            app.log.info({
                userId: req.params.id,
                identityId: user.identityId,
            }, 'User password reset successfully')

            return res.status(StatusCodes.OK).send({ success: true })
        } catch (error) {
            app.log.error({
                error: error instanceof Error ? error.message : String(error),
                userId: req.params.id,
            }, 'Failed to reset user password')
            throw error
        }
    })
}

const ListUsersRequest = {
    schema: {
        querystring: ListUsersRequestBody,
        response: {
            [StatusCodes.OK]: SeekPage(UserWithMetaInformation),
        },
        tags: ['users'],
        description: 'List users',
        security: [SERVICE_KEY_SECURITY_OPENAPI],
    },
    response: {
        [StatusCodes.OK]: SeekPage(UserWithMetaInformation),
    },
    config: {
        allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
        scope: EndpointScope.PLATFORM,
    },
}

const UpdateUserRequest = {
    schema: {
        params: Type.Object({
            id: ApId,
        }),
        body: UpdateUserRequestBody,
        response: {
            [StatusCodes.OK]: UserWithMetaInformation,
        },
    },
    config: {
        allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
        scope: EndpointScope.PLATFORM,
    },
}

const DeleteUserRequest = {
    schema: {
        params: Type.Object({
            id: ApId,
        }),
    },
    config: {
        allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
        scope: EndpointScope.PLATFORM,
    },
}

const ResetUserPasswordRequest = {
    schema: {
        params: Type.Object({
            id: ApId,
        }),
        body: Type.Object({
            newPassword: Type.String({ minLength: 8, maxLength: 64 }),
        }),
        response: {
            [StatusCodes.OK]: Type.Object({
                success: Type.Boolean(),
            }),
        },
        tags: ['users'],
        description: 'Reset user password (System Admin only)',
        security: [SERVICE_KEY_SECURITY_OPENAPI],
    },
    config: {
        allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
        scope: EndpointScope.PLATFORM,
    },
}
