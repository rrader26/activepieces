import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { FastifyInstance } from 'fastify'
import { Type } from '@sinclair/typebox'
import { StatusCodes } from 'http-status-codes'
import { ActivepiecesError, ErrorCode, PrincipalType } from '@activepieces/shared'
import { AIService } from './ai-service'
import { AppGeneratorService } from './app-generator.service'
import {
    AppGenerationRequest,
    CollectionGenerationRequest,
    PageGenerationRequest,
    FlowGenerationRequest,
} from './types'
import { domainHelper } from '../../ee/custom-domains/domain-helper'
import { accessTokenManager } from '../../authentication/lib/access-token-manager'
import { collectionManager } from '../../plugins/collection-manager-plugin'

export const appGeneratorController: FastifyPluginAsyncTypebox = async (app: FastifyInstance) => {
    // Initialize AI service
    const getAIService = async (platformId: string, projectId: string): Promise<AIService> => {
        const apiUrl = await domainHelper.getPublicApiUrl({
            path: '',
            platformId,
        })
        const engineToken = await accessTokenManager.generateEngineToken({
            platformId,
            projectId,
        })

        return new AIService(app.log, apiUrl, engineToken)
    }

    // Generate complete app
    app.post<{
        Body: AppGenerationRequest
    }>(
        '/v1/ai/generate-app',
        {
            schema: {
                body: Type.Object({
                    prompt: Type.String(),
                    options: Type.Optional(
                        Type.Object({
                            includeCollections: Type.Optional(Type.Boolean()),
                            includePages: Type.Optional(Type.Boolean()),
                            includeFlows: Type.Optional(Type.Boolean()),
                            model: Type.Optional(Type.String()),
                            provider: Type.Optional(Type.String()),
                        }),
                    ),
                }),
            },
        },
        async (request, reply) => {
            if (request.principal.type !== PrincipalType.USER) {
                throw new ActivepiecesError({
                    code: ErrorCode.AUTHORIZATION,
                    params: {
                        message: 'Only users can generate apps',
                    },
                })
            }

            const platformId = request.principal.platform.id
            const projectId = request.principal.projectId

            const aiService = await getAIService(platformId, projectId)
            const generatorService = new AppGeneratorService(aiService, app.log)

            try {
                const result = await generatorService.generateApp(request.body, {
                    provider: request.body.options?.provider,
                    model: request.body.options?.model,
                })

                return reply.code(StatusCodes.OK).send(result)
            } catch (error: any) {
                app.log.error(error, '[AppGeneratorController] Error generating app')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to generate app',
                })
            }
        },
    )

    // Generate collection
    app.post<{
        Body: CollectionGenerationRequest & { provider?: string; model?: string }
    }>(
        '/v1/ai/generate-collection',
        {
            schema: {
                body: Type.Object({
                    description: Type.String(),
                    context: Type.Optional(
                        Type.Object({
                            existingCollections: Type.Optional(Type.Array(Type.String())),
                            relatedCollections: Type.Optional(Type.Array(Type.String())),
                        }),
                    ),
                    provider: Type.Optional(Type.String()),
                    model: Type.Optional(Type.String()),
                    create: Type.Optional(Type.Boolean()),
                }),
            },
        },
        async (request, reply) => {
            if (request.principal.type !== PrincipalType.USER) {
                throw new ActivepiecesError({
                    code: ErrorCode.AUTHORIZATION,
                    params: {
                        message: 'Only users can generate collections',
                    },
                })
            }

            const platformId = request.principal.platform.id
            const projectId = request.principal.projectId

            const aiService = await getAIService(platformId, projectId)
            const generatorService = new AppGeneratorService(aiService, app.log)

            try {
                const { provider, model, create, ...collectionRequest } = request.body
                const result = await generatorService.generateCollection(collectionRequest, {
                    provider,
                    model,
                })

                // Optionally create the collection immediately
                if (create) {
                    try {
                        await collectionManager.initialize(platformId)
                        await collectionManager.defineCollection(result.collection, platformId)
                        return reply.code(StatusCodes.CREATED).send({
                            ...result,
                            created: true,
                            message: `Collection "${result.collection.name}" generated and created successfully`,
                        })
                    } catch (createError: any) {
                        app.log.error(
                            { error: createError.message },
                            '[AppGeneratorController] Error creating collection',
                        )
                        // Return the generated collection even if creation failed
                        return reply.code(StatusCodes.OK).send({
                            ...result,
                            created: false,
                            error: `Generated but failed to create: ${createError.message}`,
                        })
                    }
                }

                return reply.code(StatusCodes.OK).send(result)
            } catch (error: any) {
                app.log.error({ error: error.message }, '[AppGeneratorController] Error generating collection')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to generate collection',
                })
            }
        },
    )

    // Generate page
    app.post<{
        Body: PageGenerationRequest & { provider?: string; model?: string }
    }>(
        '/v1/ai/generate-page',
        {
            schema: {
                body: Type.Object({
                    description: Type.String(),
                    context: Type.Optional(
                        Type.Object({
                            collections: Type.Optional(Type.Array(Type.String())),
                            existingPages: Type.Optional(Type.Array(Type.String())),
                            flows: Type.Optional(Type.Array(Type.String())),
                        }),
                    ),
                    provider: Type.Optional(Type.String()),
                    model: Type.Optional(Type.String()),
                }),
            },
        },
        async (request, reply) => {
            if (request.principal.type !== PrincipalType.USER) {
                throw new ActivepiecesError({
                    code: ErrorCode.AUTHORIZATION,
                    params: {
                        message: 'Only users can generate pages',
                    },
                })
            }

            const platformId = request.principal.platform.id
            const projectId = request.principal.projectId

            const aiService = await getAIService(platformId, projectId)
            const generatorService = new AppGeneratorService(aiService, app.log)

            try {
                const { provider, model, ...pageRequest } = request.body
                const result = await generatorService.generatePage(pageRequest, {
                    provider,
                    model,
                })

                return reply.code(StatusCodes.OK).send(result)
            } catch (error: any) {
                app.log.error(error, '[AppGeneratorController] Error generating page')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to generate page',
                })
            }
        },
    )

    // Generate flow
    app.post<{
        Body: FlowGenerationRequest & { provider?: string; model?: string }
    }>(
        '/v1/ai/generate-flow',
        {
            schema: {
                body: Type.Object({
                    description: Type.String(),
                    context: Type.Optional(
                        Type.Object({
                            collections: Type.Optional(Type.Array(Type.String())),
                            pages: Type.Optional(Type.Array(Type.String())),
                            existingFlows: Type.Optional(Type.Array(Type.String())),
                        }),
                    ),
                    provider: Type.Optional(Type.String()),
                    model: Type.Optional(Type.String()),
                }),
            },
        },
        async (request, reply) => {
            if (request.principal.type !== PrincipalType.USER) {
                throw new ActivepiecesError({
                    code: ErrorCode.AUTHORIZATION,
                    params: {
                        message: 'Only users can generate flows',
                    },
                })
            }

            const platformId = request.principal.platform.id
            const projectId = request.principal.projectId

            const aiService = await getAIService(platformId, projectId)
            const generatorService = new AppGeneratorService(aiService, app.log)

            try {
                const { provider, model, ...flowRequest } = request.body
                const result = await generatorService.generateFlow(flowRequest, {
                    provider,
                    model,
                })

                return reply.code(StatusCodes.OK).send(result)
            } catch (error: any) {
                app.log.error(error, '[AppGeneratorController] Error generating flow')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to generate flow',
                })
            }
        },
    )
}

