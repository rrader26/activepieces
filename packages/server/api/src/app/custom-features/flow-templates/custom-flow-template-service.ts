import {
    ActivepiecesError,
    apId,
    ErrorCode,
    flowPieceUtil,
    FlowTemplate,
    FlowVersionTemplate,
    isNil,
    ListFlowTemplatesRequest,
    sanitizeObjectForPostgresql,
    SeekPage,
    TemplateType,
} from '@activepieces/shared'
import { ArrayContains, ArrayOverlap, Equal, ILike } from 'typeorm'
import { FastifyBaseLogger } from 'fastify'
import { repoFactory } from '../../core/db/repo-factory'
import { paginationHelper } from '../../helper/pagination/pagination-utils'
import { CustomFlowTemplateEntity, CustomFlowTemplateSchema } from './custom-flow-template-entity'
import { databaseConnection } from '../../database/database-connection'

const templateRepo = repoFactory<CustomFlowTemplateSchema>(CustomFlowTemplateEntity)

export interface CreateCustomFlowTemplateRequest {
    description?: string
    type: TemplateType
    template: FlowVersionTemplate
    blogUrl?: string
    tags?: string[]
    id?: string
    metadata?: Record<string, unknown> | null
    // Marketplace fields
    isPublic?: boolean
    monetizationType?: 'FREE' | 'RENT' | 'SELL' | null
    costPerExecution?: number | null
    oneTimePurchasePrice?: number | null
    category?: string | null
}

export interface CustomFlowTemplateResponse {
    id: string
    created: string
    updated: string
    name: string
    description: string
    type: TemplateType
    tags: string[]
    pieces: string[]
    schemaVersion?: string | null
    blogUrl?: string | null
    template: FlowVersionTemplate
    projectId?: string | null
    platformId: string
    metadata?: Record<string, unknown> | null
    // Marketplace fields
    isPublic: boolean
    monetizationType: 'FREE' | 'RENT' | 'SELL' | null
    costPerExecution: number | null
    oneTimePurchasePrice: number | null
    category: string | null
    // Author fields
    authorName?: string | null
    authorEmail?: string | null
    authorVerified?: boolean
}

export const customFlowTemplateService = {
    upsert: async (
        platformId: string | undefined,
        projectId: string | undefined,
        userId: string | undefined,
        request: CreateCustomFlowTemplateRequest,
        log: FastifyBaseLogger,
    ): Promise<CustomFlowTemplateResponse> => {
        const flowTemplate: FlowVersionTemplate = sanitizeObjectForPostgresql(request.template)
        const newTags = request.tags ?? []
        const newId = request.id ?? apId()
        
        // Extract used pieces from the template
        const usedPieces = flowPieceUtil.getUsedPieces(flowTemplate.trigger)

        await templateRepo().upsert(
            {
                id: newId,
                template: flowTemplate as any,
                name: flowTemplate.displayName,
                description: request.description ?? '',
                pieces: usedPieces,
                blogUrl: request.blogUrl ?? null,
                type: request.type,
                tags: newTags,
                created: new Date().toISOString(),
                updated: new Date().toISOString(),
                platformId: platformId ?? '',
                projectId: request.type === TemplateType.PLATFORM ? null : (projectId ?? null),
                userId: userId ?? null,
                metadata: (request.metadata ?? null) as any,
                isPublic: request.isPublic ?? false,
                monetizationType: request.monetizationType ?? null,
                costPerExecution: request.costPerExecution ?? null,
                oneTimePurchasePrice: request.oneTimePurchasePrice ?? null,
                category: request.category ?? null,
            },
            ['id'],
        )

        const saved = await templateRepo().findOneByOrFail({
            id: newId,
        })

        return {
            id: saved.id,
            created: saved.created.toISOString(),
            updated: saved.updated.toISOString(),
            name: saved.name,
            description: saved.description,
            type: saved.type as TemplateType,
            tags: saved.tags,
            pieces: saved.pieces,
            schemaVersion: (saved.template as any).schemaVersion ?? null,
            blogUrl: saved.blogUrl,
            template: saved.template,
            projectId: saved.projectId ?? null,
            platformId: saved.platformId,
            metadata: saved.metadata,
            isPublic: saved.isPublic ?? false,
            monetizationType: saved.monetizationType as 'FREE' | 'RENT' | 'SELL' | null,
            costPerExecution: saved.costPerExecution ? parseFloat(saved.costPerExecution.toString()) : null,
            oneTimePurchasePrice: saved.oneTimePurchasePrice ? parseFloat(saved.oneTimePurchasePrice.toString()) : null,
            category: saved.category ?? null,
        }
    },

    list: async (
        platformId: string,
        request: ListFlowTemplatesRequest,
        log: FastifyBaseLogger,
    ): Promise<SeekPage<CustomFlowTemplateResponse>> => {
        // Check if oneTimePurchasePrice column exists
        let hasOneTimePurchasePriceColumn = false
        try {
            const connection = databaseConnection()
            if (connection.isInitialized) {
                const columnExists = await connection.query(`
                    SELECT EXISTS (
                        SELECT FROM information_schema.columns 
                        WHERE table_schema = 'public' 
                        AND table_name = 'custom_flow_template'
                        AND column_name = 'oneTimePurchasePrice'
                    )
                `)
                hasOneTimePurchasePriceColumn = columnExists[0]?.exists || false
            }
        } catch (error) {
            log.debug({ error }, 'Could not check for oneTimePurchasePrice column, assuming it does not exist')
        }

        const commonFilters: Record<string, unknown> = {}
        
        if (request.pieces && request.pieces.length > 0) {
            commonFilters.pieces = ArrayOverlap(request.pieces)
        }
        
        if (request.tags && request.tags.length > 0) {
            commonFilters.tags = ArrayContains(request.tags)
        }
        
        if (request.search) {
            commonFilters.name = ILike(`%${request.search}%`)
        }
        
        commonFilters.platformId = Equal(platformId)
        commonFilters.type = Equal(TemplateType.PLATFORM)

        let templates: CustomFlowTemplateSchema[]
        if (hasOneTimePurchasePriceColumn) {
            // Column exists, use normal query
            templates = await templateRepo()
                .createQueryBuilder('custom_flow_template')
                .where(commonFilters)
                .orderBy('custom_flow_template.created', 'DESC')
                .getMany()
        } else {
            // Column doesn't exist yet, use raw SQL to exclude it
            const connection = databaseConnection()
            if (!connection.isInitialized) {
                throw new ActivepiecesError({
                    code: ErrorCode.VALIDATION,
                    params: { message: 'Database connection not initialized' },
                })
            }

            let whereClause = `"platformId" = $1 AND "type" = $2`
            const params: any[] = [platformId, TemplateType.PLATFORM]
            let paramIndex = 3

            if (request.pieces && request.pieces.length > 0) {
                whereClause += ` AND "pieces" && $${paramIndex}`
                params.push(request.pieces)
                paramIndex++
            }

            if (request.tags && request.tags.length > 0) {
                whereClause += ` AND "tags" @> $${paramIndex}`
                params.push(request.tags)
                paramIndex++
            }

            if (request.search) {
                whereClause += ` AND "name" ILIKE $${paramIndex}`
                params.push(`%${request.search}%`)
            }

            const rawResults = await connection.query(
                `SELECT id, created, updated, name, description, type, template, tags, pieces, "blogUrl", "platformId", "projectId", metadata, "isPublic", "monetizationType", "costPerExecution", category 
                 FROM custom_flow_template 
                 WHERE ${whereClause} 
                 ORDER BY created DESC`,
                params
            )

            templates = rawResults.map((row: any) => ({
                id: row.id,
                created: new Date(row.created),
                updated: new Date(row.updated),
                name: row.name,
                description: row.description,
                type: row.type,
                template: row.template,
                tags: row.tags || [],
                pieces: row.pieces || [],
                blogUrl: row.blogUrl,
                platformId: row.platformId,
                projectId: row.projectId,
                metadata: row.metadata,
                isPublic: row.isPublic ?? false,
                monetizationType: row.monetizationType,
                costPerExecution: row.costPerExecution,
                oneTimePurchasePrice: null, // Column doesn't exist yet
                category: row.category || null,
            }))
        }

        const responses: CustomFlowTemplateResponse[] = templates.map((template) => ({
            id: template.id,
            created: template.created.toISOString(),
            updated: template.updated.toISOString(),
            name: template.name,
            description: template.description,
            type: template.type as TemplateType,
            tags: template.tags,
            pieces: template.pieces,
            schemaVersion: (template.template as any).schemaVersion ?? null,
            blogUrl: template.blogUrl,
            template: template.template,
            projectId: template.projectId ?? null,
            platformId: template.platformId,
            metadata: template.metadata,
            isPublic: template.isPublic ?? false,
            monetizationType: template.monetizationType as 'FREE' | 'RENT' | 'SELL' | null,
            costPerExecution: template.costPerExecution ? parseFloat(template.costPerExecution.toString()) : null,
            oneTimePurchasePrice: template.oneTimePurchasePrice ? parseFloat(template.oneTimePurchasePrice.toString()) : null,
            category: template.category ?? null,
        }))

        return paginationHelper.createPage(responses, null)
    },

    listPublic: async (
        request: ListFlowTemplatesRequest,
        log: FastifyBaseLogger,
    ): Promise<SeekPage<CustomFlowTemplateResponse>> => {
        // Check if oneTimePurchasePrice column exists
        let hasOneTimePurchasePriceColumn = false
        try {
            const connection = databaseConnection()
            if (connection.isInitialized) {
                const columnExists = await connection.query(`
                    SELECT EXISTS (
                        SELECT FROM information_schema.columns 
                        WHERE table_schema = 'public' 
                        AND table_name = 'custom_flow_template'
                        AND column_name = 'oneTimePurchasePrice'
                    )
                `)
                hasOneTimePurchasePriceColumn = columnExists[0]?.exists || false
            }
        } catch (error) {
            log.debug({ error }, 'Could not check for oneTimePurchasePrice column, assuming it does not exist')
        }

        const connection = databaseConnection()
        if (!connection.isInitialized) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: { message: 'Database connection not initialized' },
            })
        }

        // Query all public templates from ALL platforms (marketplace)
        // Note: No platformId filter - returns templates from all platforms
        // IMPORTANT: This query intentionally does NOT filter by platformId to show templates from all platforms
        let whereClause = `cft."isPublic" = true AND cft."type" = $1`
        const params: any[] = [TemplateType.PLATFORM]
        let paramIndex = 2

        if (request.pieces && request.pieces.length > 0) {
            whereClause += ` AND cft."pieces" && $${paramIndex}`
            params.push(request.pieces)
            paramIndex++
        }

        if (request.tags && request.tags.length > 0) {
            whereClause += ` AND cft."tags" @> $${paramIndex}`
            params.push(request.tags)
            paramIndex++
        }

        if (request.search) {
            whereClause += ` AND cft."name" ILIKE $${paramIndex}`
            params.push(`%${request.search}%`)
            paramIndex++
        }

        if ((request as any).category) {
            whereClause += ` AND cft.category = $${paramIndex}`
            params.push((request as any).category)
            paramIndex++
        }

        const columns = hasOneTimePurchasePriceColumn
            ? `cft.id, cft.created, cft.updated, cft.name, cft.description, cft.type, cft.template, cft.tags, cft.pieces, cft."blogUrl", cft."platformId", cft."projectId", cft.metadata, cft."isPublic", cft."monetizationType", cft."costPerExecution", cft."oneTimePurchasePrice", cft.category`
            : `cft.id, cft.created, cft.updated, cft.name, cft.description, cft.type, cft.template, cft.tags, cft.pieces, cft."blogUrl", cft."platformId", cft."projectId", cft.metadata, cft."isPublic", cft."monetizationType", cft."costPerExecution", cft.category`

        const query = `SELECT ${columns}, 
                    ui.email as "authorEmail",
                    COALESCE(
                        NULLIF(TRIM(ui."firstName" || ' ' || ui."lastName"), ''),
                        ui.email,
                        ''
                    ) as "authorName"
             FROM custom_flow_template cft
             LEFT JOIN "user" u ON cft."userId" = u.id
             LEFT JOIN "user_identity" ui ON u."identityId" = ui.id
             WHERE ${whereClause} 
             ORDER BY cft.created DESC`

        // Debug logging to verify query is correct
        log.debug({ 
            whereClause, 
            params, 
            query: query.substring(0, 200) + '...',
            note: 'Querying ALL public templates from ALL platforms (no platformId filter)'
        }, 'Executing listPublic query')

        const rawResults = await connection.query(query, params)
        
        log.debug({ 
            resultCount: rawResults.length,
            platformIds: [...new Set(rawResults.map((r: any) => r.platformId))],
            note: 'Query returned templates from multiple platforms'
        }, 'listPublic query results')

        const templates = rawResults.map((row: any) => ({
            id: row.id,
            created: new Date(row.created),
            updated: new Date(row.updated),
            name: row.name,
            description: row.description,
            type: row.type,
            template: row.template,
            tags: row.tags || [],
            pieces: row.pieces || [],
            blogUrl: row.blogUrl,
            platformId: row.platformId,
            projectId: row.projectId,
            userId: row.userId || null,
            metadata: row.metadata,
            isPublic: row.isPublic ?? false,
            monetizationType: row.monetizationType,
            costPerExecution: row.costPerExecution,
            oneTimePurchasePrice: hasOneTimePurchasePriceColumn ? row.oneTimePurchasePrice : null,
            category: row.category || null,
            authorName: row.authorName || null,
            authorEmail: row.authorEmail || null,
        }))

        const responses: CustomFlowTemplateResponse[] = templates.map((template: any) => ({
            id: template.id,
            created: template.created.toISOString(),
            updated: template.updated.toISOString(),
            name: template.name,
            description: template.description,
            type: template.type as TemplateType,
            tags: template.tags,
            pieces: template.pieces,
            schemaVersion: (template.template as any).schemaVersion ?? null,
            blogUrl: template.blogUrl,
            template: template.template,
            projectId: template.projectId ?? null,
            platformId: template.platformId,
            metadata: template.metadata,
            isPublic: template.isPublic ?? false,
            monetizationType: template.monetizationType as 'FREE' | 'RENT' | 'SELL' | null,
            costPerExecution: template.costPerExecution ? parseFloat(template.costPerExecution.toString()) : null,
            oneTimePurchasePrice: template.oneTimePurchasePrice ? parseFloat(template.oneTimePurchasePrice.toString()) : null,
            category: template.category || null,
            authorName: template.authorName || null,
            authorEmail: template.authorEmail || null,
            authorVerified: false, // TODO: Add verification logic later
        }))

        return paginationHelper.createPage(responses, null)
    },

    getById: async (
        id: string,
        log: FastifyBaseLogger,
    ): Promise<CustomFlowTemplateResponse> => {
        // Check if oneTimePurchasePrice column exists
        let hasOneTimePurchasePriceColumn = false
        try {
            const connection = databaseConnection()
            if (connection.isInitialized) {
                const columnExists = await connection.query(`
                    SELECT EXISTS (
                        SELECT FROM information_schema.columns 
                        WHERE table_schema = 'public' 
                        AND table_name = 'custom_flow_template'
                        AND column_name = 'oneTimePurchasePrice'
                    )
                `)
                hasOneTimePurchasePriceColumn = columnExists[0]?.exists || false
            }
        } catch (error) {
            log.debug({ error }, 'Could not check for oneTimePurchasePrice column, assuming it does not exist')
        }

        const connection = databaseConnection()
        if (!connection.isInitialized) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: { message: 'Database connection not initialized' },
            })
        }

        const columns = hasOneTimePurchasePriceColumn
            ? `cft.id, cft.created, cft.updated, cft.name, cft.description, cft.type, cft.template, cft.tags, cft.pieces, cft."blogUrl", cft."platformId", cft."projectId", cft.metadata, cft."isPublic", cft."monetizationType", cft."costPerExecution", cft."oneTimePurchasePrice", cft.category`
            : `cft.id, cft.created, cft.updated, cft.name, cft.description, cft.type, cft.template, cft.tags, cft.pieces, cft."blogUrl", cft."platformId", cft."projectId", cft.metadata, cft."isPublic", cft."monetizationType", cft."costPerExecution", cft.category`

        const query = `SELECT ${columns}, 
                    ui.email as "authorEmail",
                    COALESCE(
                        NULLIF(TRIM(ui."firstName" || ' ' || ui."lastName"), ''),
                        ui.email,
                        ''
                    ) as "authorName"
             FROM custom_flow_template cft
             LEFT JOIN "user" u ON cft."userId" = u.id
             LEFT JOIN "user_identity" ui ON u."identityId" = ui.id
             WHERE cft.id = $1`

        const rawResults = await connection.query(query, [id])

        if (rawResults.length === 0) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    message: `Flow template ${id} is not found`,
                },
            })
        }

        const row = rawResults[0]

        return {
            id: row.id,
            created: row.created.toISOString(),
            updated: row.updated.toISOString(),
            name: row.name,
            description: row.description,
            type: row.type as TemplateType,
            tags: row.tags || [],
            pieces: row.pieces || [],
            schemaVersion: (row.template as any).schemaVersion ?? null,
            blogUrl: row.blogUrl,
            template: row.template,
            projectId: row.projectId ?? null,
            platformId: row.platformId,
            metadata: row.metadata,
            isPublic: row.isPublic ?? false,
            monetizationType: row.monetizationType as 'FREE' | 'RENT' | 'SELL' | null,
            costPerExecution: row.costPerExecution ? parseFloat(row.costPerExecution.toString()) : null,
            oneTimePurchasePrice: hasOneTimePurchasePriceColumn && row.oneTimePurchasePrice ? parseFloat(row.oneTimePurchasePrice.toString()) : null,
            category: row.category || null,
            authorName: row.authorName || null,
            authorEmail: row.authorEmail || null,
            authorVerified: false, // TODO: Add verification logic later
        }
    },

    delete: async (
        id: string,
        log: FastifyBaseLogger,
    ): Promise<void> => {
        await templateRepo().delete({
            id,
        })
    },
}

