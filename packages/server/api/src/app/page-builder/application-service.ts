/**
 * Application Service
 * 
 * Service for managing applications within a platform.
 * Applications group pages, collections, flows, and users together.
 */

import { FastifyBaseLogger } from 'fastify'
import { apId } from '@activepieces/shared'
import { ActivepiecesError, ErrorCode, isNil } from '@activepieces/shared'
import { repoFactory } from '../core/db/repo-factory'
import { ApplicationEntity, type Application } from './entities/application.entity'

const applicationRepository = repoFactory(ApplicationEntity)

export interface CreateApplicationParams {
    platformId: string
    projectId: string
    name: string
    description?: string
    slug: string
    metadata?: Record<string, any>
}

export interface UpdateApplicationParams {
    name?: string
    description?: string
    slug?: string
    active?: boolean
    metadata?: Record<string, any>
}

export interface ApplicationResponse {
    id: string
    platformId: string
    projectId: string
    name: string
    description?: string
    slug: string
    active: boolean
    metadata?: Record<string, any>
    created: Date
    updated: Date
}

export const applicationService = (log: FastifyBaseLogger) => ({
    /**
     * Create a new application
     */
    async create(params: CreateApplicationParams): Promise<ApplicationResponse> {
        log.info({ name: params.name, platformId: params.platformId }, 'Creating application')

        const cleanedSlug = params.slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-')
        
        // Check if application with same slug already exists for this project
        // Handle case where projectId column doesn't exist yet (migration hasn't run)
        let existing: Application | null = null
        try {
            existing = await applicationRepository().findOne({
                where: {
                    projectId: params.projectId,
                    slug: cleanedSlug,
                },
            })
        } catch (error: any) {
            // If projectId column doesn't exist yet, check by platformId and slug only
            if (error?.message?.includes('projectId') || error?.message?.includes('column') || error?.code === '42703') {
                log.warn({ projectId: params.projectId, slug: cleanedSlug, error: error.message }, 'projectId column may not exist yet, checking by platformId and slug only')
                // Use getRawOne() to avoid TypeORM trying to select projectId column
                const rawResult = await applicationRepository()
                    .createQueryBuilder('app')
                    .select([
                        'app.id',
                        'app.created',
                        'app.updated',
                        'app.platformId',
                        'app.name',
                        'app.description',
                        'app.slug',
                        'app.active',
                        'app.metadata',
                    ])
                    .where('app.platformId = :platformId', { platformId: params.platformId })
                    .andWhere('app.slug = :slug', { slug: cleanedSlug })
                    .getRawOne()
                
                if (rawResult) {
                    existing = {
                        id: rawResult.app_id,
                        created: new Date(rawResult.app_created),
                        updated: new Date(rawResult.app_updated),
                        platformId: rawResult.app_platformId,
                        projectId: params.projectId, // Use requested projectId as fallback
                        name: rawResult.app_name,
                        description: rawResult.app_description,
                        slug: rawResult.app_slug,
                        active: rawResult.app_active,
                        metadata: rawResult.app_metadata,
                    } as Application
                }
            } else {
                throw error
            }
        }

        if (existing) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Application with slug "${cleanedSlug}" already exists for this project`,
                },
            })
        }

        const newApplication: Application = {
            id: apId(),
            created: new Date(),
            updated: new Date(),
            platformId: params.platformId,
            projectId: params.projectId,
            name: params.name,
            description: params.description,
            slug: cleanedSlug,
            active: true,
            metadata: params.metadata || {},
        }

        // Try to save with projectId, but handle case where column doesn't exist yet
        let saved: Application
        try {
            saved = await applicationRepository().save(newApplication)
        } catch (error: any) {
            // If projectId column doesn't exist yet, save without it (it will be added by migration)
            if (error?.message?.includes('projectId') || error?.message?.includes('column') || error?.code === '42703') {
                log.warn({ projectId: params.projectId, error: error.message }, 'projectId column may not exist yet, saving without it')
                // Create application without projectId (will be set by migration later)
                const appWithoutProjectId = { ...newApplication }
                delete (appWithoutProjectId as any).projectId
                saved = await applicationRepository().save(appWithoutProjectId)
                // Add projectId to the saved object for the response
                ;(saved as any).projectId = params.projectId
            } else {
                throw error
            }
        }

        return {
            id: saved.id,
            platformId: saved.platformId,
            projectId: (saved as any).projectId || params.projectId, // Use saved value or fallback to param
            name: saved.name,
            description: saved.description,
            slug: saved.slug,
            active: saved.active,
            metadata: saved.metadata,
            created: saved.created,
            updated: saved.updated,
        }
    },

    /**
     * List all applications for a project
     */
    async list(projectId: string, platformId: string, options?: { limit?: number; cursor?: string }): Promise<{
        data: ApplicationResponse[]
        nextCursor?: string
    }> {
        const limit = options?.limit || 50
        const cursor = options?.cursor

        // Build query - try with projectId first, fallback to platformId only if column doesn't exist
        // Use getRawMany() to have full control over selected columns
        let applications: Application[]
        try {
            // Try to select and filter by projectId
            let query = applicationRepository().createQueryBuilder('app')
                .select([
                    'app.id',
                    'app.created',
                    'app.updated',
                    'app.platformId',
                    'app.projectId',
                    'app.name',
                    'app.description',
                    'app.slug',
                    'app.active',
                    'app.metadata',
                ])
                .where('app.platformId = :platformId', { platformId }) // Security check
                .andWhere('app.projectId = :projectId', { projectId })
                .orderBy('app.created', 'DESC')
                .limit(limit + 1)
            
            if (cursor) {
                query = query.andWhere('app.id < :cursor', { cursor })
            }
            
            const rawResults = await query.getRawMany()
            applications = rawResults.map((row: any) => ({
                id: row.app_id,
                created: new Date(row.app_created),
                updated: new Date(row.app_updated),
                platformId: row.app_platformId,
                projectId: row.app_projectId,
                name: row.app_name,
                description: row.app_description,
                slug: row.app_slug,
                active: row.app_active,
                metadata: row.app_metadata,
            })) as Application[]
        } catch (error: any) {
            // If projectId column doesn't exist yet (migration hasn't run), fallback to platformId only
            if (error?.message?.includes('projectId') || error?.message?.includes('column') || error?.code === '42703') {
                log.warn({ projectId, platformId, error: error.message }, 'projectId column may not exist yet, filtering by platformId only')
                // Retry query without projectId filter or select
                let fallbackQuery = applicationRepository().createQueryBuilder('app')
                    .select([
                        'app.id',
                        'app.created',
                        'app.updated',
                        'app.platformId',
                        'app.name',
                        'app.description',
                        'app.slug',
                        'app.active',
                        'app.metadata',
                    ])
                    .where('app.platformId = :platformId', { platformId })
                    .orderBy('app.created', 'DESC')
                    .limit(limit + 1)
                
                if (cursor) {
                    fallbackQuery = fallbackQuery.andWhere('app.id < :cursor', { cursor })
                }
                
                const rawResults = await fallbackQuery.getRawMany()
                applications = rawResults.map((row: any) => ({
                    id: row.app_id,
                    created: new Date(row.app_created),
                    updated: new Date(row.app_updated),
                    platformId: row.app_platformId,
                    projectId: projectId, // Use the requested projectId parameter (column doesn't exist yet)
                    name: row.app_name,
                    description: row.app_description,
                    slug: row.app_slug,
                    active: row.app_active,
                    metadata: row.app_metadata,
                })) as Application[]
            } else {
                // Re-throw if it's a different error
                throw error
            }
        }

        let nextCursor: string | undefined
        if (applications.length > limit) {
            nextCursor = applications[limit - 1].id
            applications.pop()
        }

        return {
            data: applications.map(app => {
                const appAny = app as any
                return {
                    id: app.id,
                    platformId: app.platformId,
                    projectId: appAny.projectId || null, // Handle case where projectId column doesn't exist yet
                    name: app.name,
                    description: app.description,
                    slug: app.slug,
                    active: app.active,
                    metadata: app.metadata,
                    created: app.created,
                    updated: app.updated,
                }
            }),
            nextCursor,
        }
    },

    /**
     * Get application by ID
     */
    async getById(id: string, projectId: string, platformId: string): Promise<ApplicationResponse | null> {
        let app: Application | null = null
        try {
            app = await applicationRepository().findOne({
                where: {
                    id,
                    projectId,
                    platformId, // Security check
                },
            })
        } catch (error: any) {
            // If projectId column doesn't exist yet, check by id and platformId only
            if (error?.message?.includes('projectId') || error?.message?.includes('column') || error?.code === '42703') {
                log.warn({ id, projectId, platformId, error: error.message }, 'projectId column may not exist yet, checking by id and platformId only')
                app = await applicationRepository().findOne({
                    where: {
                        id,
                        platformId, // Security check
                    },
                })
            } else {
                throw error
            }
        }

        if (!app) {
            return null
        }

        return {
            id: app.id,
            platformId: app.platformId,
            projectId: (app as any).projectId || projectId, // Use saved value or fallback to param
            name: app.name,
            description: app.description,
            slug: app.slug,
            active: app.active,
            metadata: app.metadata,
            created: app.created,
            updated: app.updated,
        }
    },

    /**
     * Get application by slug
     */
    async getBySlug(slug: string, projectId: string, platformId: string): Promise<ApplicationResponse | null> {
        let app: Application | null = null
        try {
            app = await applicationRepository().findOne({
                where: {
                    slug,
                    projectId,
                    platformId, // Security check
                },
            })
        } catch (error: any) {
            // If projectId column doesn't exist yet, check by slug and platformId only
            if (error?.message?.includes('projectId') || error?.message?.includes('column') || error?.code === '42703') {
                log.warn({ slug, projectId, platformId, error: error.message }, 'projectId column may not exist yet, checking by slug and platformId only')
                app = await applicationRepository().findOne({
                    where: {
                        slug,
                        platformId, // Security check
                    },
                })
            } else {
                throw error
            }
        }

        if (!app) {
            return null
        }

        return {
            id: app.id,
            platformId: app.platformId,
            projectId: (app as any).projectId || projectId, // Use saved value or fallback to param
            name: app.name,
            description: app.description,
            slug: app.slug,
            active: app.active,
            metadata: app.metadata,
            created: app.created,
            updated: app.updated,
        }
    },

    /**
     * Update application
     */
    async update(id: string, projectId: string, platformId: string, updates: UpdateApplicationParams): Promise<ApplicationResponse> {
        const app = await applicationRepository().findOne({
            where: {
                id,
                projectId,
                platformId, // Security check
            },
        })

        if (!app) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityType: 'Application',
                    entityId: id,
                },
            })
        }

        if (updates.name !== undefined) {
            app.name = updates.name
        }
        if (updates.description !== undefined) {
            app.description = updates.description
        }
        if (updates.slug !== undefined) {
            const cleanedSlug = updates.slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-')
            
            // Check if slug is already taken by another application in the same project
            const existing = await applicationRepository().findOne({
                where: {
                    projectId,
                    slug: cleanedSlug,
                },
            })

            if (existing && existing.id !== id) {
                throw new ActivepiecesError({
                    code: ErrorCode.VALIDATION,
                    params: {
                        message: `Application with slug "${cleanedSlug}" already exists in this project`,
                    },
                })
            }

            app.slug = cleanedSlug
        }
        if (updates.active !== undefined) {
            app.active = updates.active
        }
        if (updates.metadata !== undefined) {
            app.metadata = { ...app.metadata, ...updates.metadata }
        }

        app.updated = new Date()
        const saved = await applicationRepository().save(app)

        return {
            id: saved.id,
            platformId: saved.platformId,
            projectId: saved.projectId,
            name: saved.name,
            description: saved.description,
            slug: saved.slug,
            active: saved.active,
            metadata: saved.metadata,
            created: saved.created,
            updated: saved.updated,
        }
    },

    /**
     * Delete application
     */
    async delete(id: string, projectId: string, platformId: string): Promise<void> {
        const app = await applicationRepository().findOne({
            where: {
                id,
                projectId,
                platformId, // Security check
            },
        })

        if (!app) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityType: 'Application',
                    entityId: id,
                },
            })
        }

        await applicationRepository().remove(app)
    },
})

