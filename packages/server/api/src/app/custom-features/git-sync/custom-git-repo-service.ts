import {
    ActivepiecesError,
    apId,
    ErrorCode,
    isNil,
    SeekPage,
} from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { repoFactory } from '../../core/db/repo-factory'
import { paginationHelper } from '../../helper/pagination/pagination-utils'
import { CustomGitRepoEntity, CustomGitRepoSchema } from './custom-git-repo-entity'

const repo = repoFactory(CustomGitRepoEntity)

export interface ConfigureCustomRepoRequest {
    projectId: string
    remoteUrl: string
    branch: string
    branchType: string
    sshPrivateKey?: string | null
    slug: string
}

export interface CustomGitRepoWithoutSensitiveData {
    id: string
    created: string
    updated: string
    projectId: string
    remoteUrl: string
    branch: string
    branchType: string
    slug: string
}

function removeSensitiveData(gitRepo: CustomGitRepoSchema): CustomGitRepoWithoutSensitiveData {
    return {
        id: gitRepo.id,
        created: gitRepo.created,
        updated: gitRepo.updated,
        projectId: gitRepo.projectId,
        remoteUrl: gitRepo.remoteUrl,
        branch: gitRepo.branch,
        branchType: gitRepo.branchType,
        slug: gitRepo.slug,
    }
}

async function validateConnection(request: ConfigureCustomRepoRequest, log: FastifyBaseLogger): Promise<void> {
    // Basic validation - check that required fields are present
    if (!request.remoteUrl || !request.branch) {
        throw new ActivepiecesError({
            code: ErrorCode.VALIDATION,
            params: {
                message: 'Remote URL and branch are required',
            },
        })
    }

    // Validate URL format (basic check)
    try {
        new URL(request.remoteUrl)
    } catch (error) {
        throw new ActivepiecesError({
            code: ErrorCode.VALIDATION,
            params: {
                message: 'Invalid remote URL format',
            },
        })
    }

    // Note: Full SSH key validation and git connection testing would require
    // simple-git library and proper SSH setup. For now, we'll do basic validation.
    // This can be enhanced later to actually test the git connection.
    log.info('Git connection validation passed (basic checks only)')
}

export const customGitRepoService = (log: FastifyBaseLogger) => ({
    async upsert(request: ConfigureCustomRepoRequest): Promise<CustomGitRepoWithoutSensitiveData> {
        await validateConnection(request, log)

        const existingRepo = await repo().findOneBy({ projectId: request.projectId })
        const id = existingRepo?.id ?? apId()
        
        await repo().upsert(
            {
                id,
                projectId: request.projectId,
                sshPrivateKey: request.sshPrivateKey ?? null,
                branch: request.branch,
                branchType: request.branchType,
                remoteUrl: request.remoteUrl,
                slug: request.slug,
            },
            ['projectId'],
        )
        
        const savedRepo = await repo().findOneByOrFail({ id })
        return removeSensitiveData(savedRepo)
    },
    
    async getOneByProject(projectId: string): Promise<CustomGitRepoWithoutSensitiveData | null> {
        const gitRepo = await repo().findOneBy({ projectId })
        if (isNil(gitRepo)) {
            return null
        }
        return removeSensitiveData(gitRepo)
    },
    
    async getOrThrow(id: string): Promise<CustomGitRepoWithoutSensitiveData> {
        const gitRepo = await repo().findOneByOrFail({ id })
        return removeSensitiveData(gitRepo)
    },
    
    async list(projectId: string): Promise<SeekPage<CustomGitRepoWithoutSensitiveData>> {
        const repos = await repo().findBy({ projectId })
        const reposWithoutSensitive = repos.map(removeSensitiveData)
        return paginationHelper.createPage<CustomGitRepoWithoutSensitiveData>(reposWithoutSensitive, null)
    },
    
    async delete(id: string, projectId: string): Promise<void> {
        const gitRepo = await repo().findOneBy({ id, projectId })
        if (isNil(gitRepo)) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityId: id,
                    entityType: 'custom-git-repo',
                },
            })
        }
        await repo().delete({ id, projectId })
    },
})
