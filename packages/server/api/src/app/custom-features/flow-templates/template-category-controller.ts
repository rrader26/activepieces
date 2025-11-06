import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { Type } from '@sinclair/typebox'
import { EndpointScope, PrincipalType, SERVICE_KEY_SECURITY_OPENAPI } from '@activepieces/shared'
import { assertNotNullOrUndefined } from '@activepieces/shared'
import { templateCategoryService } from './template-category-service'

export const templateCategoryController: FastifyPluginAsyncTypebox = async (app) => {
    // List categories (public endpoint - for dropdowns)
    app.get('/categories', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'List all active template categories',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            querystring: Type.Object({
                includeInactive: Type.Optional(Type.Boolean()),
            }),
            response: {
                [StatusCodes.OK]: Type.Array(
                    Type.Object({
                        id: Type.String(),
                        created: Type.String(),
                        updated: Type.String(),
                        name: Type.String(),
                        description: Type.Union([Type.String(), Type.Null()]),
                        isActive: Type.Boolean(),
                        platformId: Type.Union([Type.String(), Type.Null()]),
                    }),
                ),
            },
        },
    }, async (request) => {
        const platformId = request.principal.platform?.id ?? null
        const includeInactive = request.query.includeInactive ?? false
        const categories = await templateCategoryService.list(platformId, includeInactive, request.log)
        return categories
    })

    // Admin endpoints - Create category
    app.post('/categories', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Create a new template category (admin only)',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            body: Type.Object({
                name: Type.String({ minLength: 1 }),
                description: Type.Optional(Type.Union([Type.String(), Type.Null()])),
                platformId: Type.Optional(Type.Union([Type.String(), Type.Null()])),
            }),
            response: {
                [StatusCodes.CREATED]: Type.Object({
                    id: Type.String(),
                    created: Type.String(),
                    updated: Type.String(),
                    name: Type.String(),
                    description: Type.Union([Type.String(), Type.Null()]),
                    isActive: Type.Boolean(),
                    platformId: Type.Union([Type.String(), Type.Null()]),
                }),
            },
        },
    }, async (request) => {
        const platformId = request.principal.platform?.id ?? null
        const category = await templateCategoryService.create(
            {
                name: request.body.name,
                description: request.body.description,
                platformId: request.body.platformId ?? platformId,
            },
            request.log,
        )
        return category
    })

    // Admin endpoints - Update category
    app.put('/categories/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Update a template category (admin only)',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            params: Type.Object({
                id: Type.String(),
            }),
            body: Type.Object({
                name: Type.Optional(Type.String({ minLength: 1 })),
                description: Type.Optional(Type.Union([Type.String(), Type.Null()])),
                isActive: Type.Optional(Type.Boolean()),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    id: Type.String(),
                    created: Type.String(),
                    updated: Type.String(),
                    name: Type.String(),
                    description: Type.Union([Type.String(), Type.Null()]),
                    isActive: Type.Boolean(),
                    platformId: Type.Union([Type.String(), Type.Null()]),
                }),
            },
        },
    }, async (request) => {
        const category = await templateCategoryService.update(
            request.params.id,
            request.body,
            request.log,
        )
        return category
    })

    // Admin endpoints - Delete category
    app.delete('/categories/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Delete a template category (admin only)',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            params: Type.Object({
                id: Type.String(),
            }),
            response: {
                [StatusCodes.NO_CONTENT]: Type.Null(),
            },
        },
    }, async (request, reply) => {
        await templateCategoryService.delete(request.params.id, request.log)
        return reply.status(StatusCodes.NO_CONTENT).send()
    })

    // Get category by ID
    app.get('/categories/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Get a template category by ID',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            params: Type.Object({
                id: Type.String(),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    id: Type.String(),
                    created: Type.String(),
                    updated: Type.String(),
                    name: Type.String(),
                    description: Type.Union([Type.String(), Type.Null()]),
                    isActive: Type.Boolean(),
                    platformId: Type.Union([Type.String(), Type.Null()]),
                }),
            },
        },
    }, async (request) => {
        const category = await templateCategoryService.getById(request.params.id, request.log)
        return category
    })
}

