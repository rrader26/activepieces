import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import {
    assertNotNullOrUndefined,
    EndpointScope,
    PrincipalType,
    SeekPage,
    SERVICE_KEY_SECURITY_OPENAPI,
} from '@activepieces/shared'
import { ActivepiecesError, ErrorCode } from '@activepieces/shared'
import {
    customGitRepoService,
    ConfigureCustomRepoRequest,
    CustomGitRepoWithoutSensitiveData,
} from './custom-git-repo-service'

async function assertUserOwnsProject(principal: { type: string; id: string; projectId?: string }, projectId: string): Promise<void> {
    if (principal.type === PrincipalType.SERVICE) {
        return
    }
    
    // Ensure the user's current project matches the requested project
    if (principal.projectId !== projectId) {
        throw new ActivepiecesError({
            code: ErrorCode.AUTHORIZATION,
            params: {
                message: 'User does not have access to this project',
            },
        })
    }
}

const ConfigureRepoRequestSchema = Type.Object({
    projectId: Type.String(),
    remoteUrl: Type.String(),
    branch: Type.String(),
    branchType: Type.String(),
    sshPrivateKey: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    slug: Type.String(),
})

const CustomGitRepoWithoutSensitiveDataSchema = Type.Object({
    id: Type.String(),
    created: Type.String(),
    updated: Type.String(),
    projectId: Type.String(),
    remoteUrl: Type.String(),
    branch: Type.String(),
    branchType: Type.String(),
    slug: Type.String(),
})

export const customGitRepoController: FastifyPluginAsyncTypebox = async (app) => {
    // Note: We handle authorization manually in each endpoint instead of using the preSerialization hook
    // because we need to check projectId from query params, not just from the principal

    // Configure (upsert) git repo
    app.post('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PROJECT,
        },
        schema: {
            tags: ['custom-git-repos'],
            description: 'Configure (upsert) a git repository for a project',
            body: ConfigureRepoRequestSchema,
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.CREATED]: CustomGitRepoWithoutSensitiveDataSchema,
            },
        },
    }, async (request, reply) => {
        await assertUserOwnsProject(request.principal, request.body.projectId)
        
        const gitSync = await customGitRepoService(request.log).upsert(request.body)
        await reply.status(StatusCodes.CREATED).send(gitSync)
    })

    // List git repos for a project
    app.get('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PROJECT,
        },
        schema: {
            tags: ['custom-git-repos'],
            description: 'List git repositories for a project',
            querystring: Type.Object({
                projectId: Type.String(),
            }),
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: Type.Object({
                    data: Type.Array(CustomGitRepoWithoutSensitiveDataSchema),
                    next: Type.Union([Type.String(), Type.Null()]),
                    previous: Type.Union([Type.String(), Type.Null()]),
                }),
            },
        },
    }, async (request) => {
        const projectId = request.query.projectId
        assertNotNullOrUndefined(projectId, 'projectId')
        await assertUserOwnsProject(request.principal, projectId)
        
        try {
            return await customGitRepoService(request.log).list(projectId)
        } catch (error: any) {
            // If table doesn't exist yet, return empty result
            if (error?.message?.includes('does not exist') || error?.code === '42P01') {
                return {
                    data: [],
                    next: null,
                    previous: null,
                }
            }
            throw error
        }
    })

    // Delete git repo
    app.delete('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PROJECT,
        },
        schema: {
            tags: ['custom-git-repos'],
            description: 'Delete a git repository',
            params: Type.Object({
                id: Type.String(),
            }),
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.NO_CONTENT]: Type.Never(),
            },
        },
    }, async (request, reply) => {
        // Get the repo to find the projectId
        const gitRepo = await customGitRepoService(request.log).getOrThrow(request.params.id)
        await assertUserOwnsProject(request.principal, gitRepo.projectId)
        
        await customGitRepoService(request.log).delete(request.params.id, gitRepo.projectId)
        await reply.status(StatusCodes.NO_CONTENT).send()
    })
}
