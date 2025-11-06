import {
    ApId,
    PrincipalType,
    SERVICE_KEY_SECURITY_OPENAPI,
    SeekPage,
    EndpointScope,
    ActivepiecesError,
    ErrorCode,
    PlatformRole,
} from '@activepieces/shared'
import { FastifyPluginAsyncTypebox, Type } from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { customProjectRoleService } from './custom-project-role-service'
import { userService } from '../../user/user-service'

async function assertAdmin(principal: { type: string; id: string; platform: { id: string } }): Promise<void> {
    if (principal.type === PrincipalType.SERVICE) {
        return
    }
    
    const user = await userService.getOneOrFail({
        id: principal.id,
    })
    
    if (user.platformRole !== PlatformRole.ADMIN) {
        throw new ActivepiecesError({
            code: ErrorCode.AUTHORIZATION,
            params: {
                message: 'Admin access required',
            },
        })
    }
}

const DEFAULT_LIMIT_SIZE = 10

const CreateCustomProjectRoleRequestBody = Type.Object({
    name: Type.String({
        minLength: 1,
        maxLength: 100,
    }),
    permissions: Type.Array(Type.String()),
    type: Type.String(),
})

const UpdateCustomProjectRoleRequestBody = Type.Object({
    name: Type.Optional(Type.String({
        minLength: 1,
        maxLength: 100,
    })),
    permissions: Type.Optional(Type.Array(Type.String())),
})

const ListProjectMembersForProjectRoleRequestQuery = Type.Object({
    cursor: Type.Optional(Type.String()),
    limit: Type.Optional(Type.Number({ minimum: 1, maximum: 1000 })),
})

export const customProjectRoleController: FastifyPluginAsyncTypebox = async (app) => {
    // Get single project role by ID
    app.get('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-project-roles'],
            description: 'Get a project role by ID',
            params: Type.Object({
                id: ApId,
            }),
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: Type.Object({
                    id: Type.String(),
                    created: Type.String(),
                    updated: Type.String(),
                    name: Type.String(),
                    permissions: Type.Array(Type.String()),
                    platformId: Type.Union([Type.String(), Type.Null()]),
                    type: Type.String(),
                    userCount: Type.Optional(Type.Number()),
                }),
                [StatusCodes.NOT_FOUND]: Type.Object({
                    message: Type.String(),
                }),
            },
        },
    }, async (request) => {
        await assertAdmin(request.principal)
        return customProjectRoleService(request.log).getOneOrThrowById({
            id: request.params.id,
        })
    })

    // List project members for a role
    app.get('/:id/project-members', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-project-roles'],
            description: 'List project members for a project role',
            params: Type.Object({
                id: ApId,
            }),
            querystring: ListProjectMembersForProjectRoleRequestQuery,
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: SeekPage(Type.Any()),
            },
        },
    }, async (request) => {
        await assertAdmin(request.principal)
        return customProjectRoleService(request.log).listProjectMembers({
            projectRoleId: request.params.id,
            platformId: request.principal.platform.id,
            cursorRequest: request.query.cursor ?? null,
            limit: request.query.limit ?? DEFAULT_LIMIT_SIZE,
        })
    })

    // List all project roles
    app.get('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-project-roles'],
            description: 'List all project roles for the platform',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: SeekPage(Type.Object({
                    id: Type.String(),
                    created: Type.String(),
                    updated: Type.String(),
                    name: Type.String(),
                    permissions: Type.Array(Type.String()),
                    platformId: Type.Union([Type.String(), Type.Null()]),
                    type: Type.String(),
                    userCount: Type.Optional(Type.Number()),
                })),
            },
        },
    }, async (request) => {
        await assertAdmin(request.principal)
        return customProjectRoleService(request.log).list({
            platformId: request.principal.platform.id,
        })
    })

    // Create project role
    app.post('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-project-roles'],
            description: 'Create a new project role',
            body: CreateCustomProjectRoleRequestBody,
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.CREATED]: Type.Object({
                    id: Type.String(),
                    created: Type.String(),
                    updated: Type.String(),
                    name: Type.String(),
                    permissions: Type.Array(Type.String()),
                    platformId: Type.Union([Type.String(), Type.Null()]),
                    type: Type.String(),
                    userCount: Type.Optional(Type.Number()),
                }),
            },
        },
    }, async (request, reply) => {
        await assertAdmin(request.principal)
        const projectRole = await customProjectRoleService(request.log).create(
            request.principal.platform.id,
            request.body
        )
        return reply.code(StatusCodes.CREATED).send(projectRole)
    })

    // Update project role
    app.post('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-project-roles'],
            description: 'Update a project role',
            params: Type.Object({
                id: ApId,
            }),
            body: UpdateCustomProjectRoleRequestBody,
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: Type.Object({
                    id: Type.String(),
                    created: Type.String(),
                    updated: Type.String(),
                    name: Type.String(),
                    permissions: Type.Array(Type.String()),
                    platformId: Type.Union([Type.String(), Type.Null()]),
                    type: Type.String(),
                    userCount: Type.Optional(Type.Number()),
                }),
            },
        },
    }, async (request) => {
        await assertAdmin(request.principal)
        return customProjectRoleService(request.log).update({
            id: request.params.id,
            platformId: request.principal.platform.id,
            name: request.body.name,
            permissions: request.body.permissions,
        })
    })

    // Delete project role
    app.delete('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-project-roles'],
            description: 'Delete a project role',
            params: Type.Object({
                id: ApId,
            }),
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.NO_CONTENT]: Type.Null(),
            },
        },
    }, async (request, reply) => {
        await assertAdmin(request.principal)
        await customProjectRoleService(request.log).delete({
            id: request.params.id,
            platformId: request.principal.platform.id,
        })
        return reply.code(StatusCodes.NO_CONTENT).send()
    })
}

