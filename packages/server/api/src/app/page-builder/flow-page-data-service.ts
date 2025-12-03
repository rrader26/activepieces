/**
 * Flow Page Data Service
 * 
 * Service for managing flow output data that can be consumed by pages.
 */

import { FastifyBaseLogger } from 'fastify'
import { DataSource, Repository } from 'typeorm'
import { FlowPageDataEntity, FlowPageData } from './entities/flow-page-data.entity'
import { databaseConnection } from '../database/database-connection'

export interface PushFlowDataParams {
    pageId?: string
    flowId: string
    flowRunId?: string
    projectId: string
    platformId: string
    data: Record<string, any>
    metadata?: Record<string, any>
    expiresIn?: number // Expiration in seconds
}

export interface GetFlowDataParams {
    pageId?: string
    flowId?: string
    projectId: string
    platformId: string
    limit?: number
    offset?: number
    filters?: Record<string, any>
}

export const flowPageDataService = {
    /**
     * Push data from a flow to be consumed by pages
     */
    async pushFlowData(
        params: PushFlowDataParams,
        logger: FastifyBaseLogger
    ): Promise<FlowPageData> {
        const dataSource = databaseConnection()
        const repository = dataSource.getRepository(FlowPageDataEntity)

        const expiresAt = params.expiresIn
            ? new Date(Date.now() + params.expiresIn * 1000)
            : undefined

        const flowPageData = repository.create({
            pageId: params.pageId,
            flowId: params.flowId,
            flowRunId: params.flowRunId,
            projectId: params.projectId,
            platformId: params.platformId,
            data: params.data,
            metadata: params.metadata,
            expiresAt,
        })

        const saved = await repository.save(flowPageData)
        logger.info({ flowPageDataId: saved.id }, 'Flow data pushed to page')

        return saved
    },

    /**
     * Get flow data for a page or flow
     */
    async getFlowData(
        params: GetFlowDataParams,
        logger: FastifyBaseLogger
    ): Promise<{ data: FlowPageData[]; total: number }> {
        const dataSource = databaseConnection()
        
        // Check if table exists, if not return empty result
        try {
            const repository = dataSource.getRepository(FlowPageDataEntity)

            const queryBuilder = repository
                .createQueryBuilder('flowPageData')
                .where('flowPageData.platformId = :platformId', { platformId: params.platformId })
                .andWhere('flowPageData.projectId = :projectId', { projectId: params.projectId })
                .andWhere('(flowPageData.expiresAt IS NULL OR flowPageData.expiresAt > :now)', {
                    now: new Date(),
                })

            if (params.pageId) {
                queryBuilder.andWhere('(flowPageData.pageId = :pageId OR flowPageData.pageId IS NULL)', {
                    pageId: params.pageId,
                })
            }

            if (params.flowId) {
                queryBuilder.andWhere('flowPageData.flowId = :flowId', { flowId: params.flowId })
            }

            // Apply metadata filters if provided
            if (params.filters) {
                Object.entries(params.filters).forEach(([key, value]) => {
                    queryBuilder.andWhere(`flowPageData.metadata->>'${key}' = :${key}`, {
                        [key]: value,
                    })
                })
            }

            const total = await queryBuilder.getCount()

            queryBuilder
                .orderBy('flowPageData.createdAt', 'DESC')
                .limit(params.limit || 100)
                .offset(params.offset || 0)

            const data = await queryBuilder.getMany()

            return { data, total }
        } catch (error: any) {
            // If table doesn't exist yet (migration hasn't run), return empty result
            if (error?.message?.includes('does not exist') || error?.code === '42P01') {
                logger.warn('flow_page_data table does not exist yet, returning empty result. Migration may need to run.')
                return { data: [], total: 0 }
            }
            throw error
        }
    },

    /**
     * Delete expired flow data
     */
    async cleanupExpiredData(logger: FastifyBaseLogger): Promise<number> {
        const dataSource = databaseConnection()
        const repository = dataSource.getRepository(FlowPageDataEntity)

        const result = await repository
            .createQueryBuilder()
            .delete()
            .where('expiresAt IS NOT NULL')
            .andWhere('expiresAt < :now', { now: new Date() })
            .execute()

        logger.info({ deletedCount: result.affected }, 'Cleaned up expired flow page data')

        return result.affected || 0
    },

    /**
     * Delete flow data by ID
     */
    async deleteFlowData(
        id: string,
        projectId: string,
        platformId: string,
        logger: FastifyBaseLogger
    ): Promise<boolean> {
        const dataSource = databaseConnection()
        const repository = dataSource.getRepository(FlowPageDataEntity)

        const result = await repository
            .createQueryBuilder()
            .delete()
            .where('id = :id', { id })
            .andWhere('projectId = :projectId', { projectId })
            .andWhere('platformId = :platformId', { platformId })
            .execute()

        return (result.affected || 0) > 0
    },
}

