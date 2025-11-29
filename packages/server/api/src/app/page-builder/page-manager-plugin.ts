/**
 * Page Manager Plugin
 * 
 * Exposes page builder functionality as a plugin.
 * Provides REST API endpoints for managing pages.
 */

import { FastifyInstance } from 'fastify'
import { Type } from '@sinclair/typebox'
import { StatusCodes } from 'http-status-codes'
import { ActivepiecesPlugin } from '../plugins/activepieces-plugin'
import { databaseConnection } from '../database/database-connection'
import { PageDefinitionEntity, PageDefinition } from './entities/page-definition.entity'
import { apId, PrincipalType } from '@activepieces/shared'

/**
 * Generate a URL-friendly slug from a title
 */
function slugify(title: string): string {
    return title
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '') // Remove special characters
        .replace(/\s+/g, '-') // Replace spaces with dashes
        .replace(/-+/g, '-') // Replace multiple dashes with single dash
        .replace(/^-+|-+$/g, '') // Remove leading/trailing dashes
}

/**
 * Generate a unique slug by appending a number if needed
 */
async function generateUniqueSlug(
    repository: any,
    baseSlug: string,
    platformId: string,
    excludePageId?: string
): Promise<string> {
    let slug = baseSlug
    let counter = 1
    
    while (true) {
        const queryBuilder = repository.createQueryBuilder('page')
            .where('page.platformId = :platformId', { platformId })
            .andWhere('page.slug = :slug', { slug })
        
        if (excludePageId) {
            queryBuilder.andWhere('page.id != :excludeId', { excludeId: excludePageId })
        }
        
        const existing = await queryBuilder.getOne()
        
        if (!existing) {
            return slug
        }
        
        slug = `${baseSlug}-${counter}`
        counter++
    }
}

export class PageManagerPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'page-manager',
        version: '1.0.0',
        description: 'Page builder - create and manage custom pages with drag-and-drop blocks',
    }

    async load(): Promise<void> {
        const dataSource = databaseConnection()

        // Helper to get platformId from request
        const getPlatformId = (request: any): string => {
            return request.principal?.platform?.id || request.principal?.project?.platformId || 'default'
        }

        // Helper to get projectId from request (optional)
        const getProjectId = (request: any): string | undefined => {
            return request.principal?.project?.id
        }

        // List all pages for the platform
        this.app.get('/v1/pages', async (request, reply) => {
            const platformId = getPlatformId(request)
            const projectId = getProjectId(request)

            const repository = dataSource.getRepository(PageDefinitionEntity)

            const queryBuilder = repository.createQueryBuilder('page')
                .where('page.platformId = :platformId', { platformId })

            if (projectId) {
                queryBuilder.andWhere('(page.projectId = :projectId OR page.projectId IS NULL)', { projectId })
            } else {
                queryBuilder.andWhere('page.projectId IS NULL')
            }

            const pages = await queryBuilder
                .orderBy('page.updated', 'DESC')
                .getMany()

            return {
                pages: pages.map(p => {
                    // Check if page has a DetailsBlock
                    const hasDetailsBlock = Array.isArray(p.blocks) && 
                        p.blocks.some((block: any) => block?.type === 'DetailsBlock')
                    
                    return {
                        id: p.id,
                        title: p.title,
                        description: p.description,
                        slug: p.slug,
                        url: p.url,
                        version: p.version,
                        published: p.published,
                        publishedAt: p.publishedAt,
                        active: p.active ?? true,
                        isMaster: p.isMaster ?? false,
                        navigationMenu: p.navigationMenu,
                        customDomain: p.customDomain,
                        createdAt: p.created,
                        updatedAt: p.updated,
                        hasDetailsBlock,
                    }
                }),
                total: pages.length,
            }
        })

        // Get page by custom domain (public endpoint)
        this.app.get<{
            Params: { domain: string }
        }>('/v1/pages/by-domain/:domain', {
            schema: {
                params: Type.Object({
                    domain: Type.String(),
                }),
            },
            config: {
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            const repository = dataSource.getRepository(PageDefinitionEntity)

            const page = await repository.findOne({
                where: {
                    customDomain: request.params.domain,
                    active: true,
                    published: true,
                },
            })

            if (!page) {
                return reply.code(StatusCodes.NOT_FOUND).send({ error: 'Page not found' })
            }

            return {
                id: page.id,
                title: page.title,
                description: page.description,
                slug: page.slug,
                url: page.url,
                blocks: page.blocks,
                metadata: page.metadata,
                version: page.version,
                published: page.published,
                publishedAt: page.publishedAt,
                active: page.active ?? true,
                isMaster: page.isMaster ?? false,
                navigationMenu: page.navigationMenu,
                customDomain: page.customDomain,
                createdAt: page.created,
                updatedAt: page.updated,
            }
        })

        // Get page by ID
        this.app.get<{
            Params: { id: string }
        }>('/v1/pages/:id', {
            schema: {
                params: Type.Object({
                    id: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            const repository = dataSource.getRepository(PageDefinitionEntity)

            const page = await repository.findOne({
                where: {
                    id: request.params.id,
                    platformId,
                },
            })

            if (!page) {
                return reply.code(StatusCodes.NOT_FOUND).send({ error: 'Page not found' })
            }

            return {
                id: page.id,
                title: page.title,
                description: page.description,
                slug: page.slug,
                url: page.url,
                blocks: page.blocks,
                metadata: page.metadata,
                version: page.version,
                published: page.published,
                publishedAt: page.publishedAt,
                active: page.active ?? true,
                isMaster: page.isMaster ?? false,
                navigationMenu: page.navigationMenu,
                customDomain: page.customDomain,
                createdAt: page.created,
                updatedAt: page.updated,
            }
        })

        // Create new page
        this.app.post<{
            Body: {
                title: string
                description?: string
                blocks?: any[]
                metadata?: Record<string, any>
                projectId?: string
                active?: boolean
                isMaster?: boolean
                navigationMenu?: any[]
                slug?: string
                url?: string
                customDomain?: string
            }
        }>('/v1/pages', {
            schema: {
                body: Type.Object({
                    title: Type.String(),
                    description: Type.Optional(Type.String()),
                    blocks: Type.Optional(Type.Array(Type.Any())),
                    metadata: Type.Optional(Type.Record(Type.String(), Type.Any())),
                    projectId: Type.Optional(Type.String()),
                    active: Type.Optional(Type.Boolean()),
                    isMaster: Type.Optional(Type.Boolean()),
                    navigationMenu: Type.Optional(Type.Array(Type.Any())),
                    slug: Type.Optional(Type.String()),
                    url: Type.Optional(Type.String()),
                    customDomain: Type.Optional(Type.String()),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            const projectId = request.body.projectId || getProjectId(request)

            const repository = dataSource.getRepository(PageDefinitionEntity)

            // Generate slug if not provided
            const baseSlug = request.body.slug || slugify(request.body.title)
            const slug = await generateUniqueSlug(repository, baseSlug, platformId)
            
            // Generate URL if not provided (default to /pages/{slug})
            const url = request.body.url || `/pages/${slug}`
            
            // Validate custom domain if provided
            let customDomain: string | undefined = request.body.customDomain?.trim().toLowerCase() || undefined
            if (customDomain) {
                const domainRegex = /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/
                if (!domainRegex.test(customDomain)) {
                    return reply.code(StatusCodes.BAD_REQUEST).send({ 
                        error: 'Invalid domain format. Use format: subdomain.example.com or example.com' 
                    })
                }
                
                // Check if domain is already in use
                const existingPage = await repository.findOne({
                    where: {
                        customDomain: customDomain,
                        platformId,
                    },
                })
                
                if (existingPage) {
                    return reply.code(StatusCodes.CONFLICT).send({ 
                        error: 'This domain is already in use by another page' 
                    })
                }
            }

            const page: PageDefinition = {
                id: apId(),
                title: request.body.title,
                description: request.body.description,
                slug,
                url,
                platformId,
                projectId,
                blocks: request.body.blocks || [],
                metadata: request.body.metadata,
                version: 1,
                published: false,
                active: request.body.active ?? true,
                isMaster: request.body.isMaster ?? false,
                navigationMenu: request.body.navigationMenu,
                customDomain,
                created: new Date(),
                updated: new Date(),
            }

            await repository.save(page)

            return reply.code(StatusCodes.CREATED).send({
                id: page.id,
                title: page.title,
                description: page.description,
                slug: page.slug,
                url: page.url,
                blocks: page.blocks,
                metadata: page.metadata,
                version: page.version,
                published: page.published,
                active: page.active ?? true,
                isMaster: page.isMaster ?? false,
                navigationMenu: page.navigationMenu,
                customDomain: page.customDomain,
                createdAt: page.created,
                updatedAt: page.updated,
            })
        })

        // Update page
        this.app.patch<{
            Params: { id: string }
            Body: {
                title?: string
                description?: string
                blocks?: any[]
                metadata?: Record<string, any>
                version?: number
                active?: boolean
                isMaster?: boolean
                navigationMenu?: any[]
                slug?: string
                url?: string
                customDomain?: string
            }
        }>('/v1/pages/:id', {
            schema: {
                params: Type.Object({
                    id: Type.String(),
                }),
                body: Type.Object({
                    title: Type.Optional(Type.String()),
                    description: Type.Optional(Type.String()),
                    blocks: Type.Optional(Type.Array(Type.Any())),
                    metadata: Type.Optional(Type.Record(Type.String(), Type.Any())),
                    version: Type.Optional(Type.Number()),
                    active: Type.Optional(Type.Boolean()),
                    isMaster: Type.Optional(Type.Boolean()),
                    navigationMenu: Type.Optional(Type.Array(Type.Any())),
                    slug: Type.Optional(Type.String()),
                    url: Type.Optional(Type.String()),
                    customDomain: Type.Optional(Type.String()),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            const repository = dataSource.getRepository(PageDefinitionEntity)

            const page = await repository.findOne({
                where: {
                    id: request.params.id,
                    platformId,
                },
            })

            if (!page) {
                return reply.code(StatusCodes.NOT_FOUND).send({ error: 'Page not found' })
            }

            // Update fields
            if (request.body.title !== undefined) {
                page.title = request.body.title
                // Auto-update slug if title changes and slug wasn't explicitly set
                if (!request.body.slug) {
                    const baseSlug = slugify(request.body.title)
                    page.slug = await generateUniqueSlug(repository, baseSlug, platformId, page.id)
                    // Auto-update URL if it follows default pattern
                    if (page.url && page.url === `/pages/${page.slug}`) {
                        page.url = `/pages/${page.slug}`
                    } else if (!request.body.url) {
                        page.url = `/pages/${page.slug}`
                    }
                }
            }
            if (request.body.description !== undefined) {
                page.description = request.body.description
            }
            if (request.body.blocks !== undefined) {
                page.blocks = request.body.blocks
            }
            if (request.body.metadata !== undefined) {
                page.metadata = request.body.metadata
            }
            if (request.body.version !== undefined) {
                page.version = request.body.version
            }
            if (request.body.active !== undefined) {
                page.active = request.body.active
            }
            if (request.body.isMaster !== undefined) {
                page.isMaster = request.body.isMaster
            }
            if (request.body.navigationMenu !== undefined) {
                page.navigationMenu = request.body.navigationMenu
            }
            if (request.body.slug !== undefined) {
                // Validate and ensure uniqueness
                const baseSlug = slugify(request.body.slug || slugify(page.title))
                page.slug = await generateUniqueSlug(repository, baseSlug, platformId, page.id)
            }
            if (request.body.url !== undefined) {
                page.url = request.body.url
            }
            if (request.body.customDomain !== undefined) {
                // Validate domain format
                const domain = request.body.customDomain?.trim().toLowerCase()
                if (domain) {
                    // Basic domain validation
                    const domainRegex = /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/
                    if (!domainRegex.test(domain)) {
                        return reply.code(StatusCodes.BAD_REQUEST).send({ 
                            error: 'Invalid domain format. Use format: subdomain.example.com or example.com' 
                        })
                    }
                    
                    // Check if domain is already in use by another page
                    const existingPage = await repository.findOne({
                        where: {
                            customDomain: domain,
                            platformId,
                        },
                    })
                    
                    if (existingPage && existingPage.id !== page.id) {
                        return reply.code(StatusCodes.CONFLICT).send({ 
                            error: 'This domain is already in use by another page' 
                        })
                    }
                }
                page.customDomain = domain || undefined
            }

            page.updated = new Date()

            await repository.save(page)

            return {
                id: page.id,
                title: page.title,
                description: page.description,
                slug: page.slug,
                url: page.url,
                blocks: page.blocks,
                metadata: page.metadata,
                version: page.version,
                published: page.published,
                publishedAt: page.publishedAt,
                active: page.active ?? true,
                isMaster: page.isMaster ?? false,
                navigationMenu: page.navigationMenu,
                customDomain: page.customDomain,
                createdAt: page.created,
                updatedAt: page.updated,
            }
        })

        // Publish page
        this.app.post<{
            Params: { id: string }
        }>('/v1/pages/:id/publish', {
            schema: {
                params: Type.Object({
                    id: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            const repository = dataSource.getRepository(PageDefinitionEntity)

            const page = await repository.findOne({
                where: {
                    id: request.params.id,
                    platformId,
                },
            })

            if (!page) {
                return reply.code(StatusCodes.NOT_FOUND).send({ error: 'Page not found' })
            }

            page.published = true
            page.publishedAt = new Date()
            page.updated = new Date()

            await repository.save(page)

            return {
                id: page.id,
                published: page.published,
                publishedAt: page.publishedAt,
            }
        })

        // Unpublish page
        this.app.post<{
            Params: { id: string }
        }>('/v1/pages/:id/unpublish', {
            schema: {
                params: Type.Object({
                    id: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            const repository = dataSource.getRepository(PageDefinitionEntity)

            const page = await repository.findOne({
                where: {
                    id: request.params.id,
                    platformId,
                },
            })

            if (!page) {
                return reply.code(StatusCodes.NOT_FOUND).send({ error: 'Page not found' })
            }

            page.published = false
            page.publishedAt = undefined
            page.updated = new Date()

            await repository.save(page)

            return {
                id: page.id,
                published: page.published,
            }
        })

        // Delete page
        this.app.delete<{
            Params: { id: string }
        }>('/v1/pages/:id', {
            schema: {
                params: Type.Object({
                    id: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            const repository = dataSource.getRepository(PageDefinitionEntity)

            const page = await repository.findOne({
                where: {
                    id: request.params.id,
                    platformId,
                },
            })

            if (!page) {
                return reply.code(StatusCodes.NOT_FOUND).send({ error: 'Page not found' })
            }

            await repository.remove(page)

            return reply.code(StatusCodes.NO_CONTENT).send()
        })

        // Get published pages (for public rendering)
        this.app.get('/v1/pages/published', async (request, reply) => {
            const platformId = getPlatformId(request)
            const repository = dataSource.getRepository(PageDefinitionEntity)

            const pages = await repository.find({
                where: {
                    platformId,
                    published: true,
                },
                order: {
                    publishedAt: 'DESC',
                },
            })

            return {
                pages: pages.map(p => ({
                    id: p.id,
                    title: p.title,
                    description: p.description,
                    blocks: p.blocks,
                    metadata: p.metadata,
                    publishedAt: p.publishedAt,
                })),
                total: pages.length,
            }
        })
    }
}

