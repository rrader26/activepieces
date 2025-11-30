/**
 * Flow Execution Service for Page Builder
 * 
 * Service to execute flows from custom pages (forms, buttons, details actions)
 * Uses webhook infrastructure to execute flows with custom payloads.
 */

import { apId, EventPayload, FlowId, FlowRun, FlowStatus, RunEnvironment } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { StatusCodes } from 'http-status-codes'
import { flowService } from '../flows/flow/flow.service'
import { projectService } from '../project/project-service'
import { webhookService } from '../webhooks/webhook.service'
import { WebhookFlowVersionToRun } from '../webhooks/webhook-handler'

export interface ExecuteFlowFromPageParams {
    flowId: FlowId
    payload: Record<string, unknown>
    projectId: string
    logger: FastifyBaseLogger
    async?: boolean // If true, returns immediately. If false, waits for completion.
}

export interface ExecuteFlowFromPageResponse {
    success: boolean
    flowRunId?: string
    status?: number
    error?: string
}

export const flowExecutionService = {
    /**
     * Execute a flow from a page (form submit, button click, etc.)
     * Uses webhook infrastructure to execute the flow with the provided payload.
     */
    async executeFlowFromPage({
        flowId,
        payload,
        projectId,
        logger,
        async = true,
    }: ExecuteFlowFromPageParams): Promise<ExecuteFlowFromPageResponse> {
        try {
            // Get the flow to verify it exists and is enabled
            const flow = await flowService(logger).getOne({
                id: flowId,
                projectId,
            })

            if (!flow) {
                return {
                    success: false,
                    error: 'Flow not found',
                }
            }

            // Check if flow is enabled (unless we're in test mode)
            if (flow.status !== FlowStatus.ENABLED) {
                return {
                    success: false,
                    error: 'Flow is not enabled',
                }
            }

            // Convert payload to EventPayload format
            const eventPayload: EventPayload = {
                body: payload,
                method: 'POST',
                headers: {},
                queryParams: {},
            }

            // Execute the flow using webhook service
            // Use payload parameter directly (simpler) and provide data function as fallback
            const response = await webhookService.handleWebhook({
                data: () => Promise.resolve(eventPayload),
                logger,
                flowId,
                async,
                flowVersionToRun: WebhookFlowVersionToRun.LOCKED_FALL_BACK_TO_LATEST,
                saveSampleData: false,
                payload: payload, // Pass payload directly as Record<string, unknown>
                execute: true,
                failParentOnFailure: false,
            })

            // Extract flow run ID from response headers if available
            const flowRunId = response.headers?.['x-webhook-id'] || apId()

            return {
                success: response.status >= 200 && response.status < 300,
                flowRunId,
                status: response.status,
            }
        } catch (error) {
            logger.error(error, 'Failed to execute flow from page')
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            }
        }
    },
}

