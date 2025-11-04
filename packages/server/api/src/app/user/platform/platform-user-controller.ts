import {
    ActivepiecesError,
    ApId,
    assertNotNullOrUndefined,
    EndpointScope,
    ErrorCode,
    ListUsersRequestBody,
    PlatformRole,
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
import { FastifyBaseLogger } from 'fastify'
import { transaction } from '../../core/db/transaction'
import { userService } from '../user-service'
import { customAuditLogService } from '../../custom-features/audit-logs/custom-audit-log-service'
import { CustomAuditEventName } from '../../custom-features/audit-logs/custom-audit-log-types'
import { userIdentityService } from '../../authentication/user-identity/user-identity-service'
import { system } from '../../helper/system/system'
import { platformRepo, platformService } from '../../platform/platform.service'
import { flowService } from '../../flows/flow/flow.service'
import { projectRepo } from '../../project/project-service'
import { userRepo } from '../user-service'
import { userIdentityRepository } from '../../authentication/user-identity/user-identity-service'
import { platformSubscriptionService } from '../../custom-features/subscription-plans/platform-subscription-service'
import { databaseConnection } from '../../database/database-connection'

export const platformUserController: FastifyPluginAsyncTypebox = async (app) => {

    app.get('/', ListUsersRequest, async (req) => {
        const platformId = req.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        // Check if the requesting user is a system admin
        let isSystemAdmin = false
        if (req.principal.type === PrincipalType.USER) {
            const requestingUser = await userService.getOneOrFail({ id: req.principal.id })
            isSystemAdmin = requestingUser.systemRole === SystemRole.SYSTEM_ADMIN
        }

        return userService.list({
            platformId: isSystemAdmin ? undefined : platformId, // If system admin, don't filter by platformId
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
        
        if (!userBeforeDelete) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityType: 'user',
                    entityId: req.params.id,
                },
            })
        }

        // Check if the requesting user is a system admin
        let isSystemAdmin = false
        if (req.principal.type === PrincipalType.USER) {
            const requestingUser = await userService.getOneOrFail({ id: req.principal.id })
            isSystemAdmin = requestingUser.systemRole === SystemRole.SYSTEM_ADMIN
        }

        // If system admin, check if user owns or is admin of any platforms and delete them first
        if (isSystemAdmin) {
            // Find all platforms owned by this user
            const ownedPlatforms = await platformRepo().find({
                where: { ownerId: req.params.id },
            })

            // Find all platforms where user is an admin
            const adminPlatforms = await userRepo().find({
                where: {
                    id: req.params.id,
                    platformRole: PlatformRole.ADMIN,
                },
            })

            // Get unique platform IDs to delete
            const platformIdsToDelete = new Set<string>()
            ownedPlatforms.forEach(p => platformIdsToDelete.add(p.id))
            adminPlatforms.forEach(u => {
                if (u.platformId) {
                    platformIdsToDelete.add(u.platformId)
                }
            })

            // Delete each platform
            for (const platformIdToDelete of platformIdsToDelete) {
                await deletePlatformForSystemAdmin(platformIdToDelete, app.log)
            }
        }

        await userService.delete({
            id: req.params.id,
            platformId,
        })

        // Log audit event for user deletion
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

        return res.status(StatusCodes.NO_CONTENT).send()
    })

    app.post('/:id/reset-password', ResetUserPasswordRequest, async (req, res) => {
        const platformId = req.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        try {
            // Check if the requesting user is a system admin
            let isSystemAdmin = false
            if (req.principal.type === PrincipalType.USER) {
                const requestingUser = await userService.getOneOrFail({ id: req.principal.id })
                isSystemAdmin = requestingUser.systemRole === SystemRole.SYSTEM_ADMIN
            }

            // Get the user to find their identityId
            const user = await userService.getOrThrow({ id: req.params.id })

            // Verify user belongs to the same platform (unless system admin)
            if (!isSystemAdmin && user.platformId !== platformId) {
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
                platformId: user.platformId,
                email: identity.email,
            }, 'Password updated successfully')

            // Verify user still exists after password update
            const verifyUser = await userService.getOneByIdentityAndPlatform({
                identityId: user.identityId,
                platformId: user.platformId || platformId,
            })
            
            if (!verifyUser) {
                app.log.error({
                    userId: req.params.id,
                    identityId: user.identityId,
                    platformId: user.platformId || platformId,
                    email: identity.email,
                }, 'User not found after password reset - this may cause login issues')
            } else {
                app.log.info({
                    userId: verifyUser.id,
                    identityId: user.identityId,
                    platformId: verifyUser.platformId,
                    email: identity.email,
                }, 'User verified after password reset')
            }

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

/**
 * Delete a platform and all its related data (flows, projects, subscriptions, users, etc.)
 * This is used when a system admin deletes a user who owns or is admin of platforms.
 */
async function deletePlatformForSystemAdmin(platformId: string, log: FastifyBaseLogger): Promise<void> {
    try {
        log.info({ platformId }, 'Deleting platform and all related data for system admin')

        // Delete all flows for this platform
        await flowService(log).deleteAllByPlatformId(platformId)

        // Delete platform subscription if exists
        try {
            const connection = databaseConnection()
            if (connection.isInitialized) {
                await connection.query(
                    'DELETE FROM platform_subscription WHERE "platformId" = $1',
                    [platformId]
                )
            }
        } catch (error) {
            log.warn({ error, platformId }, 'Failed to delete platform subscription, continuing')
        }

        // Delete all related data in a transaction
        await transaction(async (entityManager) => {
            // Delete all projects
            await projectRepo(entityManager).delete({
                platformId,
            })

            // Delete the platform
            await platformRepo(entityManager).delete({
                id: platformId,
            })

            // Delete all users in this platform
            const usersInPlatform = await userRepo(entityManager).find({
                where: { platformId },
            })

            for (const user of usersInPlatform) {
                await userRepo(entityManager).delete({
                    id: user.id,
                    platformId,
                })

                // Check if identity is used by other users
                const usersUsingIdentity = await userRepo(entityManager).find({
                    where: {
                        identityId: user.identityId,
                    },
                })

                // If no other users use this identity, delete it
                if (usersUsingIdentity.length === 0) {
                    await userIdentityRepository(entityManager).delete({
                        id: user.identityId,
                    })
                }
            }
        })

        log.info({ platformId }, 'Platform and all related data deleted successfully')
    } catch (error) {
        log.error({ error, platformId }, 'Failed to delete platform for system admin')
        throw error
    }
}
