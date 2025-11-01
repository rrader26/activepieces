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

const templateRepo = repoFactory<CustomFlowTemplateSchema>(CustomFlowTemplateEntity)

export interface CreateCustomFlowTemplateRequest {
    description?: string
    type: TemplateType
    template: FlowVersionTemplate
    blogUrl?: string
    tags?: string[]
    id?: string
    metadata?: Record<string, unknown>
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
}

export const customFlowTemplateService = {
    upsert: async (
        platformId: string | undefined,
        projectId: string | undefined,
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
                metadata: (request.metadata ?? null) as any,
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
        }
    },

    list: async (
        platformId: string,
        request: ListFlowTemplatesRequest,
        log: FastifyBaseLogger,
    ): Promise<SeekPage<CustomFlowTemplateResponse>> => {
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

        const templates = await templateRepo()
            .createQueryBuilder('custom_flow_template')
            .where(commonFilters)
            .orderBy('custom_flow_template.created', 'DESC')
            .getMany()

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
        }))

        return paginationHelper.createPage(responses, null)
    },

    getById: async (
        id: string,
        log: FastifyBaseLogger,
    ): Promise<CustomFlowTemplateResponse> => {
        const template = await templateRepo().findOneBy({
            id,
        })

        if (isNil(template)) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    message: `Flow template ${id} is not found`,
                },
            })
        }

        return {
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

