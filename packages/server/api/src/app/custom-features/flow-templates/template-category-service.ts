import { ActivepiecesError, apId, ErrorCode } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { IsNull } from 'typeorm'
import { repoFactory } from '../../core/db/repo-factory'
import { TemplateCategoryEntity, TemplateCategorySchema } from './template-category-entity'

const categoryRepo = repoFactory<TemplateCategorySchema>(TemplateCategoryEntity)

export interface CreateTemplateCategoryRequest {
    name: string
    description?: string | null
    platformId?: string | null // null means global/system-wide
}

export interface UpdateTemplateCategoryRequest {
    name?: string
    description?: string | null
    isActive?: boolean
}

export interface TemplateCategoryResponse {
    id: string
    created: string
    updated: string
    name: string
    description: string | null
    isActive: boolean
    platformId: string | null
}

export const templateCategoryService = {
    /**
     * List all active categories (global + platform-specific)
     */
    async list(
        platformId: string | null,
        includeInactive: boolean = false,
        log?: FastifyBaseLogger,
    ): Promise<TemplateCategoryResponse[]> {
        const where: any[] = []
        
        if (platformId) {
            // Include global categories (platformId is null) and platform-specific categories
            where.push({ platformId: IsNull(), isActive: true })
            where.push({ platformId, isActive: true })
        } else {
            // System admin - show all categories
            if (includeInactive) {
                where.push({ platformId: IsNull() })
            } else {
                where.push({ platformId: IsNull(), isActive: true })
            }
        }

        const categories = await categoryRepo().find({
            where: where.length > 1 ? where : where[0],
            order: { name: 'ASC' },
        })

        return categories.map(cat => ({
            id: cat.id,
            created: cat.created.toISOString(),
            updated: cat.updated.toISOString(),
            name: cat.name,
            description: cat.description ?? null,
            isActive: cat.isActive,
            platformId: cat.platformId ?? null,
        }))
    },

    /**
     * Get a single category by ID
     */
    async getById(id: string, log?: FastifyBaseLogger): Promise<TemplateCategoryResponse> {
        const category = await categoryRepo().findOneByOrFail({
            id,
        })

        return {
            id: category.id,
            created: category.created.toISOString(),
            updated: category.updated.toISOString(),
            name: category.name,
            description: category.description ?? null,
            isActive: category.isActive,
            platformId: category.platformId ?? null,
        }
    },

    /**
     * Create a new category (admin only)
     */
    async create(
        request: CreateTemplateCategoryRequest,
        log: FastifyBaseLogger,
    ): Promise<TemplateCategoryResponse> {
        // Check if category with same name already exists (case-insensitive)
        const existing = await categoryRepo().findOne({
            where: {
                name: request.name,
                platformId: request.platformId ?? IsNull(),
            },
        })

        if (existing) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Category "${request.name}" already exists`,
                },
            })
        }

        const category = await categoryRepo().save({
            id: apId(),
            name: request.name,
            description: request.description ?? null,
            isActive: true,
            platformId: request.platformId ?? null,
            created: new Date().toISOString(),
            updated: new Date().toISOString(),
        })

        log.info({ categoryId: category.id, name: category.name }, 'Created template category')

        return {
            id: category.id,
            created: category.created.toISOString(),
            updated: category.updated.toISOString(),
            name: category.name,
            description: category.description ?? null,
            isActive: category.isActive,
            platformId: category.platformId ?? null,
        }
    },

    /**
     * Update a category (admin only)
     */
    async update(
        id: string,
        request: UpdateTemplateCategoryRequest,
        log: FastifyBaseLogger,
    ): Promise<TemplateCategoryResponse> {
        const category = await categoryRepo().findOneByOrFail({
            id,
        })

        // If name is being changed, check for duplicates
        if (request.name && request.name !== category.name) {
            const existing = await categoryRepo().findOne({
                where: {
                    name: request.name,
                    platformId: category.platformId ?? IsNull(),
                },
            })

            if (existing && existing.id !== id) {
                throw new ActivepiecesError({
                    code: ErrorCode.VALIDATION,
                    params: {
                        message: `Category "${request.name}" already exists`,
                    },
                })
            }
        }

        await categoryRepo().update(
            { id },
            {
                ...(request.name && { name: request.name }),
                ...(request.description !== undefined && { description: request.description }),
                ...(request.isActive !== undefined && { isActive: request.isActive }),
                updated: new Date().toISOString(),
            },
        )

        const updated = await categoryRepo().findOneByOrFail({ id })

        log.info({ categoryId: id }, 'Updated template category')

        return {
            id: updated.id,
            created: updated.created.toISOString(),
            updated: updated.updated.toISOString(),
            name: updated.name,
            description: updated.description ?? null,
            isActive: updated.isActive,
            platformId: updated.platformId ?? null,
        }
    },

    /**
     * Delete a category (admin only)
     */
    async delete(id: string, log: FastifyBaseLogger): Promise<void> {
        // Check if any templates are using this category
        const { customFlowTemplateService } = await import('./custom-flow-template-service')
        const templates = await categoryRepo().manager.query(
            `SELECT COUNT(*) as count FROM custom_flow_template WHERE category = (SELECT name FROM template_category WHERE id = $1)`,
            [id],
        )

        if (templates[0]?.count > 0) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: 'Cannot delete category that is in use by templates',
                },
            })
        }

        await categoryRepo().delete({ id })
        log.info({ categoryId: id }, 'Deleted template category')
    },
}

