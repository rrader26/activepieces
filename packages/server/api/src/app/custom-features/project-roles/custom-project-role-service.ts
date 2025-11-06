import {
    ActivepiecesError,
    apId,
    ApId,
    ErrorCode,
    isNil,
    PlatformId,
    SeekPage,
    spreadIfDefined,
    RoleType,
} from '@activepieces/shared'
import { Brackets, Equal } from 'typeorm'
import { FastifyBaseLogger } from 'fastify'
import { repoFactory } from '../../core/db/repo-factory'
import { CustomProjectRoleEntity, CustomProjectRole } from './custom-project-role-entity'
import { databaseConnection } from '../../database/database-connection'

const repo = repoFactory<CustomProjectRole>(CustomProjectRoleEntity)

export interface CustomProjectRoleResponse {
    id: string
    created: string
    updated: string
    name: string
    permissions: string[]
    platformId: string | null
    type: string
    userCount?: number
}

export interface CreateCustomProjectRoleRequest {
    name: string
    permissions: string[]
    type: string
}

export interface UpdateCustomProjectRoleRequest {
    name?: string
    permissions?: string[]
}

export const customProjectRoleService = (log: FastifyBaseLogger) => ({
    async getOneOrThrowById({ id }: { id: ApId }): Promise<CustomProjectRoleResponse> {
        const projectRole = await repo().findOneBy({ id })
        if (isNil(projectRole)) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: { entityType: 'custom_project_role', entityId: id, message: 'Project Role by id not found' },
            })
        }
        
        const userCount = await this.getUserCount(projectRole.id, projectRole.platformId)
        
        return {
            ...projectRole,
            created: projectRole.created.toISOString(),
            updated: projectRole.updated.toISOString(),
            userCount,
        }
    },

    async getOne({ name, platformId }: { name: string; platformId: PlatformId }): Promise<CustomProjectRole | null> {
        return repo().createQueryBuilder('projectRole')
            .where('LOWER(projectRole.name) = LOWER(:name)', { name })
            .andWhere(new Brackets(qb => qb.where({ platformId }).orWhere({ type: RoleType.DEFAULT })))
            .getOne()
    },

    async getOneOrThrow({ name, platformId }: { name: string; platformId: PlatformId }): Promise<CustomProjectRole> {
        const projectRole = await this.getOne({ name, platformId })
        if (isNil(projectRole)) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: { entityType: 'custom_project_role', entityId: name, message: 'Project Role by name and platformId not found' },
            })
        }
        return projectRole
    },

    async list({ platformId }: { platformId: PlatformId }): Promise<SeekPage<CustomProjectRoleResponse>> {
        const projectRoles = await repo().find({
            where: [
                {
                    platformId: Equal(platformId),
                },
                {
                    type: RoleType.DEFAULT,
                },
            ],
            order: {
                created: 'ASC',
            },
        })

        const data = await Promise.all(projectRoles.map(async (projectRole) => {
            const userCount = await this.getUserCount(projectRole.id, projectRole.platformId)
            return {
                ...projectRole,
                created: projectRole.created.toISOString(),
                updated: projectRole.updated.toISOString(),
                userCount,
            }
        }))

        return {
            data,
            next: null,
            previous: null,
        }
    },

    async create(platformId: PlatformId, params: CreateCustomProjectRoleRequest): Promise<CustomProjectRoleResponse> {
        const projectRoleExists = await this.getOne({
            name: params.name,
            platformId,
        })
        if (projectRoleExists) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: { message: 'Project Role name already exists' },
            })
        }

        const saved = await repo().save({
            id: apId(),
            platformId,
            ...params,
        })

        return {
            ...saved,
            created: saved.created.toISOString(),
            updated: saved.updated.toISOString(),
            userCount: 0,
        }
    },

    async update(params: {
        id: ApId
        platformId: PlatformId
        name?: string
        permissions?: string[]
    }): Promise<CustomProjectRoleResponse> {
        await repo().update({
            id: params.id,
            platformId: params.platformId,
        }, {
            ...spreadIfDefined('name', params.name),
            ...spreadIfDefined('permissions', params.permissions),
        })
        
        const updated = await repo().findOneByOrFail({ id: params.id, platformId: params.platformId })
        const userCount = await this.getUserCount(updated.id, updated.platformId)
        
        return {
            ...updated,
            created: updated.created.toISOString(),
            updated: updated.updated.toISOString(),
            userCount,
        }
    },

    async delete({ id, platformId }: { id: ApId; platformId: PlatformId }): Promise<void> {
        // Check if role is being used by any project members
        const userCount = await this.getUserCount(id, platformId)
        if (userCount > 0) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: { 
                    message: `Cannot delete role: ${userCount} project member(s) are using this role` 
                },
            })
        }
        await repo().delete({ id, platformId })
    },

    async getUserCount(roleId: string, platformId: string | null): Promise<number> {
        try {
            const connection = databaseConnection()
            if (!connection.isInitialized) {
                return 0
            }

            // Check if table exists first
            const tableExists = await connection.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'project_member'
                )
            `)
            
            if (!tableExists[0]?.exists) {
                log.debug({ roleId, platformId }, 'project_member table does not exist yet, returning 0')
                return 0
            }

            // Query project_member table directly to count users with this role
            const result = await connection.query(
                `SELECT COUNT(*) as count FROM project_member WHERE "projectRoleId" = $1 AND "platformId" = $2`,
                [roleId, platformId]
            )
            
            return parseInt(result[0]?.count || '0', 10)
        } catch (error: any) {
            // If table doesn't exist, that's okay - just return 0
            if (error?.code === '42P01') {
                log.debug({ roleId, platformId }, 'project_member table does not exist yet, returning 0')
                return 0
            }
            log.warn({ error, roleId, platformId }, 'Failed to get user count for project role')
            return 0
        }
    },

    async listProjectMembers({
        projectRoleId,
        platformId,
        cursorRequest,
        limit,
    }: {
        projectRoleId: string
        platformId: PlatformId
        cursorRequest?: string | null
        limit?: number
    }): Promise<SeekPage<any>> {
        try {
            const connection = databaseConnection()
            if (!connection.isInitialized) {
                return { data: [], next: null, previous: null }
            }

            // Check if table exists first
            const tableExists = await connection.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'project_member'
                )
            `)
            
            if (!tableExists[0]?.exists) {
                log.debug({ projectRoleId, platformId }, 'project_member table does not exist yet, returning empty list')
                return { data: [], next: null, previous: null }
            }

            const DEFAULT_LIMIT = limit || 10
            const offset = cursorRequest ? parseInt(cursorRequest, 10) : 0

            // Query project members with user and project info
            const query = `
                SELECT 
                    pm.id,
                    pm."created",
                    pm."updated",
                    pm."projectId",
                    pm."platformId",
                    pm."userId",
                    pm."projectRoleId",
                    u.id as "user_id",
                    u.email as "user_email",
                    u."firstName" as "user_firstName",
                    u."lastName" as "user_lastName",
                    p.id as "project_id",
                    p."displayName" as "project_displayName"
                FROM project_member pm
                LEFT JOIN "user" u ON pm."userId" = u.id
                LEFT JOIN project p ON pm."projectId" = p.id
                WHERE pm."projectRoleId" = $1 AND pm."platformId" = $2
                ORDER BY pm."created" DESC
                LIMIT $3 OFFSET $4
            `

            const results = await connection.query(query, [projectRoleId, platformId, DEFAULT_LIMIT + 1, offset])

            const hasNext = results.length > DEFAULT_LIMIT
            const data = hasNext ? results.slice(0, DEFAULT_LIMIT) : results

            // Get the project role details for all members (they all have the same role)
            const role = await repo().findOneBy({ id: projectRoleId })

            const formattedData = data.map((row: any) => ({
                id: row.id,
                created: row.created,
                updated: row.updated,
                projectId: row.projectId,
                platformId: row.platformId,
                userId: row.userId,
                projectRoleId: row.projectRoleId,
                user: {
                    id: row.user_id,
                    email: row.user_email,
                    firstName: row.user_firstName,
                    lastName: row.user_lastName,
                },
                project: {
                    id: row.project_id,
                    displayName: row.project_displayName,
                },
                projectRole: role ? {
                    id: role.id,
                    created: role.created.toISOString(),
                    updated: role.updated.toISOString(),
                    name: role.name,
                    permissions: role.permissions,
                    type: role.type,
                    platformId: role.platformId,
                } : {
                    id: row.projectRoleId,
                    created: '',
                    updated: '',
                    name: 'Unknown Role',
                    permissions: [],
                    type: '',
                    platformId: null,
                },
            }))

            return {
                data: formattedData,
                next: hasNext ? String(offset + DEFAULT_LIMIT) : null,
                previous: offset > 0 ? String(Math.max(0, offset - DEFAULT_LIMIT)) : null,
            }
        } catch (error: any) {
            // If table doesn't exist, that's okay - just return empty list
            if (error?.code === '42P01') {
                log.debug({ projectRoleId, platformId }, 'project_member table does not exist yet, returning empty list')
                return { data: [], next: null, previous: null }
            }
            log.error({ error, projectRoleId, platformId }, 'Failed to list project members for role')
            return { data: [], next: null, previous: null }
        }
    },
})

