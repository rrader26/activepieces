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
import { flowExecutionService } from './flow-execution-service'
import { flowPageDataService } from './flow-page-data-service'
import { pageUserService } from './page-user-service'
import { jwtUtils, JwtSignAlgorithm } from '../helper/jwt-utils'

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
            // Principal has projectId directly, not nested under project
            return request.principal?.projectId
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

            // Check if page requires authentication
            if (page.requiresAuth) {
                const pageUser = await verifyPageUserAuth(request, page.platformId)
                if (!pageUser) {
                    return reply.code(StatusCodes.UNAUTHORIZED).send({ 
                        error: 'Authentication required',
                        requiresAuth: true,
                    })
                }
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
                requiresAuth: page.requiresAuth ?? false,
                createdAt: page.created,
                updatedAt: page.updated,
            }
        })

        // Helper to verify page user authentication
        const verifyPageUserAuth = async (request: any, platformId: string): Promise<{ id: string; email: string } | null> => {
            const authHeader = request.headers.authorization
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                return null
            }

            try {
                const token = authHeader.substring(7)
                const jwtSecret = await jwtUtils.getJwtSecret()
                const decoded = await jwtUtils.decodeAndVerify<{
                    id: string
                    email: string
                    platformId: string
                    type: string
                }>({
                    jwt: token,
                    key: jwtSecret,
                    algorithm: JwtSignAlgorithm.HS256,
                })

                // Verify it's a page user token and matches the platform
                if (decoded.type !== 'page_user' || decoded.platformId !== platformId) {
                    return null
                }

                // Verify user still exists and is active
                const user = await pageUserService(request.log).getById(decoded.id, platformId)
                if (!user || !user.active) {
                    return null
                }

                return { id: user.id, email: user.email }
            } catch {
                return null
            }
        }

        // Get page by ID (checks authentication if page requires it)
        this.app.get<{
            Params: { id: string }
        }>('/v1/pages/:id', {
            schema: {
                params: Type.Object({
                    id: Type.String(),
                }),
            },
            config: {
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            // Try to get platformId from request principal, or from query param for public access
            let platformId = getPlatformId(request)
            
            // For public page access, allow platformId in query params
            if (!platformId && request.query && (request.query as any).platformId) {
                platformId = (request.query as any).platformId
            }

            if (!platformId) {
                return reply.code(StatusCodes.BAD_REQUEST).send({ error: 'Platform ID is required' })
            }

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

            // Check if page requires authentication
            if (page.requiresAuth) {
                const pageUser = await verifyPageUserAuth(request, platformId)
                if (!pageUser) {
                    return reply.code(StatusCodes.UNAUTHORIZED).send({ 
                        error: 'Authentication required',
                        requiresAuth: true,
                    })
                }
            }

            // Extract responsive settings from metadata
            const responsiveSettings = page.metadata?.responsive || {}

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
                requiresAuth: page.requiresAuth ?? false,
                containerWidth: responsiveSettings.containerWidth,
                customContainerWidth: responsiveSettings.customContainerWidth,
                responsiveBreakpoints: responsiveSettings.responsiveBreakpoints,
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
                requiresAuth?: boolean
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
                    requiresAuth: Type.Optional(Type.Boolean()),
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
                requiresAuth: request.body.requiresAuth ?? false,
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
                requiresAuth: page.requiresAuth ?? false,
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
                requiresAuth?: boolean
                containerWidth?: 'full' | 'container' | 'custom'
                customContainerWidth?: number
                responsiveBreakpoints?: {
                    mobile?: number
                    tablet?: number
                    desktop?: number
                }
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
                    requiresAuth: Type.Optional(Type.Boolean()),
                    containerWidth: Type.Optional(Type.Union([
                        Type.Literal('full'),
                        Type.Literal('container'),
                        Type.Literal('custom'),
                    ])),
                    customContainerWidth: Type.Optional(Type.Number()),
                    responsiveBreakpoints: Type.Optional(Type.Object({
                        mobile: Type.Optional(Type.Number()),
                        tablet: Type.Optional(Type.Number()),
                        desktop: Type.Optional(Type.Number()),
                    })),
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
            if (request.body.requiresAuth !== undefined) {
                page.requiresAuth = request.body.requiresAuth
            }
            
            // Store responsive settings in metadata
            if (request.body.containerWidth !== undefined || 
                request.body.customContainerWidth !== undefined || 
                request.body.responsiveBreakpoints !== undefined) {
                page.metadata = {
                    ...(page.metadata || {}),
                    responsive: {
                        ...(page.metadata?.responsive || {}),
                        ...(request.body.containerWidth !== undefined && { containerWidth: request.body.containerWidth }),
                        ...(request.body.customContainerWidth !== undefined && { customContainerWidth: request.body.customContainerWidth }),
                        ...(request.body.responsiveBreakpoints !== undefined && { responsiveBreakpoints: request.body.responsiveBreakpoints }),
                    },
                }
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
                requiresAuth: page.requiresAuth ?? false,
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

        // Execute flow from page (form submit, button click, etc.)
        this.app.post<{
            Body: {
                flowId: string
                payload: Record<string, unknown>
                async?: boolean
            }
        }>('/v1/pages/execute-flow', {
            schema: {
                body: Type.Object({
                    flowId: Type.String(),
                    payload: Type.Record(Type.String(), Type.Any()),
                    async: Type.Optional(Type.Boolean()),
                }),
            },
        }, async (request, reply) => {
            const projectId = getProjectId(request)
            
            if (!projectId) {
                request.log.warn({ principal: request.principal }, 'Flow execution failed: Project ID is required')
                return reply.code(StatusCodes.BAD_REQUEST).send({ 
                    success: false,
                    error: 'Project ID is required. Please ensure you are authenticated and have a project selected.' 
                })
            }

            const { flowId, payload, async = true } = request.body

            if (!flowId) {
                return reply.code(StatusCodes.BAD_REQUEST).send({
                    success: false,
                    error: 'Flow ID is required',
                })
            }

            request.log.info({ flowId, projectId, hasPayload: !!payload }, 'Executing flow from page')

            const result = await flowExecutionService.executeFlowFromPage({
                flowId,
                payload: payload || {},
                projectId,
                logger: request.log,
                async,
            })

            if (!result.success) {
                request.log.warn({ flowId, projectId, error: result.error }, 'Flow execution failed')
                return reply.code(StatusCodes.BAD_REQUEST).send({
                    success: false,
                    error: result.error || 'Failed to execute flow',
                    flowRunId: result.flowRunId,
                })
            }

            request.log.info({ flowId, projectId, flowRunId: result.flowRunId }, 'Flow executed successfully')
            return reply.code(StatusCodes.OK).send({
                success: true,
                flowRunId: result.flowRunId,
                status: result.status,
            })
        })

        // Webhook endpoint for flows to push data to pages (public, authenticated via API key)
        this.app.post<{
            Body: {
                pageId?: string
                flowId: string
                flowRunId?: string
                data: Record<string, unknown>
                metadata?: Record<string, unknown>
                expiresIn?: number
            }
            Headers: {
                'x-api-key'?: string
                'authorization'?: string
            }
        }>('/v1/pages/flow-data', {
            schema: {
                body: Type.Object({
                    pageId: Type.Optional(Type.String()),
                    flowId: Type.String(),
                    flowRunId: Type.Optional(Type.String()),
                    data: Type.Record(Type.String(), Type.Any()),
                    metadata: Type.Optional(Type.Record(Type.String(), Type.Any())),
                    expiresIn: Type.Optional(Type.Number()),
                }),
            },
        }, async (request, reply) => {
            const projectId = getProjectId(request)
            const platformId = getPlatformId(request)

            if (!projectId) {
                return reply.code(StatusCodes.BAD_REQUEST).send({
                    error: 'Project ID is required',
                })
            }

            const { pageId, flowId, flowRunId, data, metadata, expiresIn } = request.body

            try {
                const flowPageData = await flowPageDataService.pushFlowData(
                    {
                        pageId,
                        flowId,
                        flowRunId,
                        projectId,
                        platformId,
                        data,
                        metadata,
                        expiresIn,
                    },
                    request.log
                )

                return reply.code(StatusCodes.CREATED).send({
                    success: true,
                    id: flowPageData.id,
                    createdAt: flowPageData.createdAt,
                })
            } catch (error) {
                request.log.error(error, 'Failed to push flow data to page')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: 'Failed to push flow data',
                })
            }
        })

        // Get flow data for a page or flow
        this.app.get<{
            Querystring: {
                pageId?: string
                flowId?: string
                limit?: number
                offset?: number
            }
        }>('/v1/pages/flow-data', async (request, reply) => {
            const projectId = getProjectId(request)
            const platformId = getPlatformId(request)

            if (!projectId) {
                return reply.code(StatusCodes.BAD_REQUEST).send({
                    error: 'Project ID is required',
                })
            }

            const { pageId, flowId, limit, offset } = request.query

            try {
                const result = await flowPageDataService.getFlowData(
                    {
                        pageId,
                        flowId,
                        projectId,
                        platformId,
                        limit: limit ? Number(limit) : undefined,
                        offset: offset ? Number(offset) : undefined,
                    },
                    request.log
                )

                return reply.code(StatusCodes.OK).send({
                    data: result.data.map(d => ({
                        id: d.id,
                        pageId: d.pageId,
                        flowId: d.flowId,
                        flowRunId: d.flowRunId,
                        data: d.data,
                        metadata: d.metadata,
                        createdAt: d.createdAt,
                        expiresAt: d.expiresAt,
                    })),
                    total: result.total,
                })
            } catch (error) {
                request.log.error(error, 'Failed to get flow data')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: 'Failed to get flow data',
                })
            }
        })

        // Delete flow data
        this.app.delete<{
            Params: {
                id: string
            }
        }>('/v1/pages/flow-data/:id', async (request, reply) => {
            const projectId = getProjectId(request)
            const platformId = getPlatformId(request)

            if (!projectId) {
                return reply.code(StatusCodes.BAD_REQUEST).send({
                    error: 'Project ID is required',
                })
            }

            const { id } = request.params

            try {
                const deleted = await flowPageDataService.deleteFlowData(
                    id,
                    projectId,
                    platformId,
                    request.log
                )

                if (!deleted) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Flow data not found',
                    })
                }

                return reply.code(StatusCodes.OK).send({
                    success: true,
                })
            } catch (error) {
                request.log.error(error, 'Failed to delete flow data')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: 'Failed to delete flow data',
                })
            }
        })

        // ============================================
        // Page User Authentication Endpoints
        // ============================================

        // Register a new page user (public endpoint)
        this.app.post<{
            Body: {
                email: string
                password: string
                firstName: string
                lastName: string
                platformId: string
                metadata?: Record<string, any>
            }
        }>('/v1/pages/auth/register', {
            schema: {
                body: Type.Object({
                    email: Type.String({ format: 'email' }),
                    password: Type.String({ minLength: 8 }),
                    firstName: Type.String({ minLength: 1 }),
                    lastName: Type.String({ minLength: 1 }),
                    platformId: Type.String(),
                    metadata: Type.Optional(Type.Record(Type.String(), Type.Any())),
                }),
            },
            config: {
                skipAuth: true, // Skip standard auth - this is a public endpoint
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            try {
                const user = await pageUserService(request.log).create({
                    email: request.body.email,
                    password: request.body.password,
                    firstName: request.body.firstName,
                    lastName: request.body.lastName,
                    platformId: request.body.platformId,
                    metadata: request.body.metadata,
                })

                // Generate JWT token for the user
                const jwtSecret = await jwtUtils.getJwtSecret()
                const token = await jwtUtils.sign({
                    payload: {
                        id: user.id,
                        email: user.email,
                        platformId: user.platformId,
                        type: 'page_user',
                    },
                    key: jwtSecret,
                    expiresInSeconds: 7 * 24 * 3600, // 7 days
                    algorithm: JwtSignAlgorithm.HS256,
                })

                return reply.code(StatusCodes.CREATED).send({
                    user,
                    token,
                })
            } catch (error: any) {
                request.log.error(error, 'Failed to register page user')
                if (error.code === 'EXISTING_USER') {
                    return reply.code(StatusCodes.CONFLICT).send({
                        error: 'User with this email already exists',
                    })
                }
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: 'Failed to register user',
                })
            }
        })

        // Sign in a page user (public endpoint)
        this.app.post<{
            Body: {
                email: string
                password: string
                platformId: string
                mfaToken?: string
            }
        }>('/v1/pages/auth/sign-in', {
            schema: {
                body: Type.Object({
                    email: Type.String({ format: 'email' }),
                    password: Type.String(),
                    platformId: Type.String(),
                    mfaToken: Type.Optional(Type.String()),
                }),
            },
            config: {
                skipAuth: true, // Skip standard auth - this is a public endpoint
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            try {
                const user = await pageUserService(request.log).signIn({
                    email: request.body.email,
                    password: request.body.password,
                    platformId: request.body.platformId,
                    mfaToken: request.body.mfaToken,
                })

                // Check if MFA is required but not provided
                if ((user as any).requiresMfa) {
                    return reply.code(StatusCodes.OK).send({
                        requiresMfa: true,
                        userId: user.id,
                        message: 'MFA token required',
                    })
                }

                // Generate JWT token for the user
                const jwtSecret = await jwtUtils.getJwtSecret()
                const token = await jwtUtils.sign({
                    payload: {
                        id: user.id,
                        email: user.email,
                        platformId: user.platformId,
                        type: 'page_user',
                    },
                    key: jwtSecret,
                    expiresInSeconds: 7 * 24 * 3600, // 7 days
                    algorithm: JwtSignAlgorithm.HS256,
                })

                return reply.code(StatusCodes.OK).send({
                    user,
                    token,
                })
            } catch (error: any) {
                request.log.error(error, 'Failed to sign in page user')
                if (error.code === 'INVALID_CREDENTIALS') {
                    return reply.code(StatusCodes.UNAUTHORIZED).send({
                        error: 'Invalid email or password',
                    })
                }
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: 'Failed to sign in',
                })
            }
        })

        // Get current authenticated page user
        this.app.get('/v1/pages/auth/me', {
            config: {
                skipAuth: true, // Skip standard auth - we handle page user token verification ourselves
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            try {
                // Get token from Authorization header
                const authHeader = request.headers.authorization
                if (!authHeader || !authHeader.startsWith('Bearer ')) {
                    return reply.code(StatusCodes.UNAUTHORIZED).send({
                        error: 'No authentication token provided',
                    })
                }

                const token = authHeader.substring(7)
                const jwtSecret = await jwtUtils.getJwtSecret()

                // Verify and decode token
                const decoded = await jwtUtils.decodeAndVerify<{
                    id: string
                    email: string
                    platformId: string
                    type: string
                }>({
                    jwt: token,
                    key: jwtSecret,
                    algorithm: JwtSignAlgorithm.HS256,
                })

                if (decoded.type !== 'page_user') {
                    return reply.code(StatusCodes.UNAUTHORIZED).send({
                        error: 'Invalid token type',
                    })
                }

                // Get user from database
                const user = await pageUserService(request.log).getById(decoded.id, decoded.platformId)
                if (!user) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'User not found',
                    })
                }

                return reply.code(StatusCodes.OK).send({ user })
            } catch (error: any) {
                request.log.error(error, 'Failed to get current page user')
                return reply.code(StatusCodes.UNAUTHORIZED).send({
                    error: 'Invalid or expired token',
                })
            }
        })

        // Verify email with OTP code
        this.app.post<{
            Body: {
                userId: string
                platformId: string
                code: string
            }
        }>('/v1/pages/auth/verify-email', {
            schema: {
                body: Type.Object({
                    userId: Type.String(),
                    platformId: Type.String(),
                    code: Type.String(),
                }),
            },
            config: {
                skipAuth: true, // Skip standard auth - this is a public endpoint
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            try {
                const verified = await pageUserService(request.log).verifyEmail(
                    request.body.userId,
                    request.body.platformId,
                    request.body.code
                )

                if (!verified) {
                    return reply.code(StatusCodes.BAD_REQUEST).send({
                        error: 'Invalid or expired verification code',
                    })
                }

                return reply.code(StatusCodes.OK).send({
                    success: true,
                    message: 'Email verified successfully',
                })
            } catch (error) {
                request.log.error(error, 'Failed to verify email')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: 'Failed to verify email',
                })
            }
        })

        // Resend email verification code
        this.app.post<{
            Body: {
                userId: string
                platformId: string
            }
        }>('/v1/pages/auth/resend-verification', {
            schema: {
                body: Type.Object({
                    userId: Type.String(),
                    platformId: Type.String(),
                }),
            },
            config: {
                skipAuth: true, // Skip standard auth - this is a public endpoint
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            try {
                await pageUserService(request.log).resendVerificationEmail(
                    request.body.userId,
                    request.body.platformId
                )

                return reply.code(StatusCodes.OK).send({
                    success: true,
                    message: 'Verification email sent',
                })
            } catch (error) {
                request.log.error(error, 'Failed to resend verification email')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: 'Failed to resend verification email',
                })
            }
        })

        // Setup MFA for a user
        this.app.post<{
            Body: {
                userId: string
                platformId: string
            }
        }>('/v1/pages/auth/mfa/setup', {
            schema: {
                body: Type.Object({
                    userId: Type.String(),
                    platformId: Type.String(),
                }),
            },
            config: {
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            try {
                const { pageUserMfaService } = await import('./page-user-mfa-service')
                const mfaSetup = await pageUserMfaService(request.log).setupMfa({
                    userId: request.body.userId,
                    platformId: request.body.platformId,
                })

                return reply.code(StatusCodes.OK).send(mfaSetup)
            } catch (error) {
                request.log.error(error, 'Failed to setup MFA')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: 'Failed to setup MFA',
                })
            }
        })

        // Verify MFA token and enable MFA
        this.app.post<{
            Body: {
                userId: string
                platformId: string
                token: string
            }
        }>('/v1/pages/auth/mfa/verify-and-enable', {
            schema: {
                body: Type.Object({
                    userId: Type.String(),
                    platformId: Type.String(),
                    token: Type.String(),
                }),
            },
            config: {
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            try {
                const { pageUserMfaService } = await import('./page-user-mfa-service')
                const isValid = await pageUserMfaService(request.log).verifyMfa({
                    userId: request.body.userId,
                    platformId: request.body.platformId,
                    token: request.body.token,
                })

                if (!isValid) {
                    return reply.code(StatusCodes.BAD_REQUEST).send({
                        error: 'Invalid MFA token',
                    })
                }

                // Enable MFA
                await pageUserMfaService(request.log).enableMfa(
                    request.body.userId,
                    request.body.platformId
                )

                return reply.code(StatusCodes.OK).send({
                    success: true,
                    message: 'MFA enabled successfully',
                })
            } catch (error) {
                request.log.error(error, 'Failed to verify and enable MFA')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: 'Failed to verify and enable MFA',
                })
            }
        })

        // Disable MFA
        this.app.post<{
            Body: {
                userId: string
                platformId: string
                password: string
            }
        }>('/v1/pages/auth/mfa/disable', {
            schema: {
                body: Type.Object({
                    userId: Type.String(),
                    platformId: Type.String(),
                    password: Type.String(),
                }),
            },
            config: {
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            try {
                const { pageUserMfaService } = await import('./page-user-mfa-service')
                await pageUserMfaService(request.log).disableMfa(
                    request.body.userId,
                    request.body.platformId,
                    request.body.password
                )

                return reply.code(StatusCodes.OK).send({
                    success: true,
                    message: 'MFA disabled successfully',
                })
            } catch (error: any) {
                request.log.error(error, 'Failed to disable MFA')
                if (error.message === 'Invalid password') {
                    return reply.code(StatusCodes.UNAUTHORIZED).send({
                        error: 'Invalid password',
                    })
                }
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: 'Failed to disable MFA',
                })
            }
        })
    }
}

