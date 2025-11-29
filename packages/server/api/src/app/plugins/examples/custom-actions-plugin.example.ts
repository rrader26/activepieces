/**
 * Example: Custom Actions Plugin
 * 
 * This demonstrates how a plugin can add custom operations
 * that extend existing functionality.
 */

import { FastifyInstance } from 'fastify'
import { Type } from '@sinclair/typebox'
import { StatusCodes } from 'http-status-codes'
import { FlowOperationRequest, FlowOperationType, FlowStatus, PrincipalType } from '@activepieces/shared'
import { ActivepiecesPlugin } from '../activepieces-plugin'
import { flowService } from '../../flows/flow/flow.service'
import { authenticationUtils } from '../../authentication/authentication-utils'

export class CustomActionsPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'custom-actions',
        version: '1.0.0',
        description: 'Add custom flow actions like bulk operations',
    }

    async load(): Promise<void> {
        // Add bulk enable/disable endpoint
        this.app.post<{
            Body: { flowIds: string[]; action: 'enable' | 'disable' }
        }>('/v1/plugins/custom-actions/bulk-update', {
            schema: {
                body: Type.Object({
                    flowIds: Type.Array(Type.String()),
                    action: Type.Union([Type.Literal('enable'), Type.Literal('disable')]),
                }),
                response: {
                    [StatusCodes.OK]: Type.Object({
                        updated: Type.Number(),
                        failed: Type.Number(),
                    }),
                },
            },
        }, async (request, reply) => {
            const { flowIds, action } = request.body
            let updated = 0
            let failed = 0

            const userId = await authenticationUtils.extractUserIdFromPrincipal(request.principal)

            for (const flowId of flowIds) {
                try {
                    // Update status using FlowOperationRequest
                    const operation: FlowOperationRequest = {
                        type: FlowOperationType.CHANGE_STATUS,
                        request: {
                            status: action === 'enable' ? FlowStatus.ENABLED : FlowStatus.DISABLED,
                        },
                    }

                    await flowService(request.log).update({
                        id: flowId,
                        userId: request.principal.type === PrincipalType.SERVICE ? null : userId,
                        projectId: request.principal.projectId,
                        platformId: request.principal.platform.id,
                        operation,
                    })

                    updated++
                } catch (error) {
                    this.logger.warn({ flowId, error }, 'Failed to update flow')
                    failed++
                }
            }

            return {
                updated,
                failed,
            }
        })

        // Add flow duplication endpoint
        this.app.post<{
            Body: { flowId: string; newName?: string }
        }>('/v1/plugins/custom-actions/duplicate', {
            schema: {
                body: Type.Object({
                    flowId: Type.String(),
                    newName: Type.Optional(Type.String()),
                }),
            },
        }, async (request, reply) => {
            const { flowId, newName } = request.body

            try {
                // Get original flow
                const originalFlow = await flowService(request.log).getOnePopulatedOrThrow({
                    id: flowId,
                    projectId: request.principal.projectId,
                })

                // Create duplicate using CreateFlowRequest format
                const duplicatedFlow = await flowService(request.log).create({
                    projectId: request.principal.projectId,
                    request: {
                        displayName: newName || `${originalFlow.version.displayName} (Copy)`,
                        folderId: originalFlow.folderId ?? undefined,
                        metadata: originalFlow.metadata ?? undefined,
                        projectId: request.principal.projectId,
                    },
                })

                return {
                    success: true,
                    newFlowId: duplicatedFlow.id,
                    message: 'Flow duplicated successfully',
                }
            } catch (error) {
                this.logger.error({ flowId, error }, 'Failed to duplicate flow')
                return reply.code(500).send({ error: 'Failed to duplicate flow' })
            }
        })

        this.logger.info('CustomActionsPlugin loaded - custom actions available')
    }
}

