/**
 * Form View Service
 * 
 * Service for managing form views that allow public data entry to collections.
 */

import { FastifyBaseLogger } from 'fastify'
import { apId } from '@activepieces/shared'
import { ActivepiecesError, ErrorCode, isNil } from '@activepieces/shared'
import { repoFactory } from '../core/db/repo-factory'
import { FormViewEntity, type FormView, type FormFieldConfig } from './entities/form-view.entity'
import { randomBytes } from 'crypto'

const formViewRepository = repoFactory(FormViewEntity)

export interface CreateFormViewParams {
    collectionName: string
    name: string
    title?: string
    description?: string
    platformId: string
    applicationId?: string
    projectId?: string
    enabled?: boolean
    fields?: FormFieldConfig[]
    submitButtonText?: string
    successMessage?: string
    redirectUrl?: string
    metadata?: Record<string, any>
}

export interface UpdateFormViewParams {
    title?: string
    description?: string
    enabled?: boolean
    fields?: FormFieldConfig[]
    submitButtonText?: string
    successMessage?: string
    redirectUrl?: string
    metadata?: Record<string, any>
}

export interface FormViewResponse {
    id: string
    collectionName: string
    name: string
    title?: string
    description?: string
    platformId: string
    applicationId?: string
    projectId?: string
    publicToken?: string
    enabled: boolean
    fields: FormFieldConfig[]
    submitButtonText?: string
    successMessage?: string
    redirectUrl?: string
    metadata?: Record<string, any>
    submissionCount?: number
    created: Date
    updated: Date
}

/**
 * Generate a secure public token for form access
 */
function generatePublicToken(): string {
    return randomBytes(32).toString('base64url')
}

export const formViewService = (log: FastifyBaseLogger) => ({
    /**
     * Create a new form view
     */
    async create(params: CreateFormViewParams): Promise<FormViewResponse> {
        log.info({ name: params.name, collectionName: params.collectionName, platformId: params.platformId }, 'Creating form view')

        // Check if form view with same name already exists for this collection
        const existing = await formViewRepository().findOne({
            where: {
                platformId: params.platformId,
                collectionName: params.collectionName,
                name: params.name,
            },
        })

        if (existing) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Form view with name "${params.name}" already exists for collection "${params.collectionName}"`,
                },
            })
        }

        // Generate public token for public access
        const publicToken = generatePublicToken()

        const formView = await formViewRepository().save({
            id: apId(),
            collectionName: params.collectionName,
            name: params.name,
            title: params.title,
            description: params.description,
            platformId: params.platformId,
            applicationId: params.applicationId,
            projectId: params.projectId,
            publicToken,
            enabled: params.enabled ?? true,
            fields: params.fields || [],
            submitButtonText: params.submitButtonText,
            successMessage: params.successMessage,
            redirectUrl: params.redirectUrl,
            metadata: params.metadata,
            submissionCount: 0,
        })

        return this.toResponse(formView)
    },

    /**
     * List form views for a collection
     */
    async list(collectionName: string, platformId: string, applicationId?: string): Promise<FormViewResponse[]> {
        log.info({ collectionName, platformId, applicationId }, 'Listing form views')

        const where: any = {
            platformId,
            collectionName,
        }

        if (applicationId) {
            where.applicationId = applicationId
        }

        const formViews = await formViewRepository().find({
            where,
            order: {
                created: 'DESC',
            },
        })

        return formViews.map(fv => this.toResponse(fv))
    },

    /**
     * Get form view by ID
     */
    async getById(id: string, platformId: string): Promise<FormViewResponse> {
        const formView = await formViewRepository().findOne({
            where: {
                id,
                platformId,
            },
        })

        if (!formView) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    message: `Form view with id "${id}" not found`,
                },
            })
        }

        return this.toResponse(formView)
    },

    /**
     * Get form view by public token (for public access)
     */
    async getByPublicToken(publicToken: string): Promise<FormViewResponse> {
        const formView = await formViewRepository().findOne({
            where: {
                publicToken,
                enabled: true,
            },
        })

        if (!formView) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    message: 'Form not found or disabled',
                },
            })
        }

        return this.toResponse(formView)
    },

    /**
     * Update form view
     */
    async update(id: string, platformId: string, params: UpdateFormViewParams): Promise<FormViewResponse> {
        log.info({ id, platformId }, 'Updating form view')

        const formView = await formViewRepository().findOne({
            where: {
                id,
                platformId,
            },
        })

        if (!formView) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    message: `Form view with id "${id}" not found`,
                },
            })
        }

        // Update only provided fields
        if (params.title !== undefined) formView.title = params.title
        if (params.description !== undefined) formView.description = params.description
        if (params.enabled !== undefined) formView.enabled = params.enabled
        if (params.fields !== undefined) formView.fields = params.fields
        if (params.submitButtonText !== undefined) formView.submitButtonText = params.submitButtonText
        if (params.successMessage !== undefined) formView.successMessage = params.successMessage
        if (params.redirectUrl !== undefined) formView.redirectUrl = params.redirectUrl
        if (params.metadata !== undefined) formView.metadata = params.metadata

        const updated = await formViewRepository().save(formView)

        return this.toResponse(updated)
    },

    /**
     * Delete form view
     */
    async delete(id: string, platformId: string): Promise<void> {
        log.info({ id, platformId }, 'Deleting form view')

        const formView = await formViewRepository().findOne({
            where: {
                id,
                platformId,
            },
        })

        if (!formView) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    message: `Form view with id "${id}" not found`,
                },
            })
        }

        await formViewRepository().delete({ id })
    },

    /**
     * Regenerate public token
     */
    async regenerateToken(id: string, platformId: string): Promise<FormViewResponse> {
        log.info({ id, platformId }, 'Regenerating form view token')

        const formView = await formViewRepository().findOne({
            where: {
                id,
                platformId,
            },
        })

        if (!formView) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    message: `Form view with id "${id}" not found`,
                },
            })
        }

        formView.publicToken = generatePublicToken()
        const updated = await formViewRepository().save(formView)

        return this.toResponse(updated)
    },

    /**
     * Increment submission count
     */
    async incrementSubmissionCount(id: string): Promise<void> {
        await formViewRepository()
            .createQueryBuilder()
            .update(FormViewEntity)
            .set({
                submissionCount: () => 'COALESCE("submissionCount", 0) + 1',
            })
            .where('id = :id', { id })
            .execute()
    },

    /**
     * Convert FormView entity to response format
     */
    toResponse(formView: FormView): FormViewResponse {
        return {
            id: formView.id,
            collectionName: formView.collectionName,
            name: formView.name,
            title: formView.title,
            description: formView.description,
            platformId: formView.platformId,
            applicationId: formView.applicationId,
            projectId: formView.projectId,
            publicToken: formView.publicToken,
            enabled: formView.enabled,
            fields: formView.fields,
            submitButtonText: formView.submitButtonText,
            successMessage: formView.successMessage,
            redirectUrl: formView.redirectUrl,
            metadata: formView.metadata,
            submissionCount: formView.submissionCount,
            created: formView.created,
            updated: formView.updated,
        }
    },
})

