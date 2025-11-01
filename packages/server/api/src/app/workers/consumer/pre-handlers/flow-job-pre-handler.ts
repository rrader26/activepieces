import { ActivepiecesError, ApEdition, ErrorCode, ExecuteFlowJobData, FlowRunStatus, JobData } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { projectLimitsService } from '../../../ee/projects/project-plan/project-plan.service'
import { flowRunService } from '../../../flows/flow-run/flow-run-service'
import { flowVersionService } from '../../../flows/flow-version/flow-version.service'
import { system } from '../../../helper/system/system'
import { projectService } from '../../../project/project-service'
import { SubscriptionLimitsHelper } from '../../../custom-features/subscription-plans/subscription-limits-helper'
import { JobPreHandler, PreHandlerResult } from './index'

export const flowJobPreHandler: JobPreHandler = {
    handle: async (job: JobData, attemptsStarted: number, log: FastifyBaseLogger): Promise<PreHandlerResult> => {
        const oneTimeJob = job as ExecuteFlowJobData
        const { runId, projectId } = oneTimeJob
        
        flowRunService(log).updateRunStatusAsync({
            flowRunId: runId,
            status: FlowRunStatus.RUNNING,
        })

        // Check tasks limit using appropriate service based on edition
        const edition = system.getEdition()
        let exceededLimit = false
        
        if (edition === ApEdition.COMMUNITY) {
            // Use custom subscription limits helper for COMMUNITY edition
            try {
                const platformId = await projectService.getPlatformId(projectId)
                await SubscriptionLimitsHelper.checkTasksLimitOrThrow({
                    platformId,
                    additionalTasks: 1, // Check if adding 1 task would exceed limit
                    log,
                })
            } catch (error: any) {
                if (error instanceof ActivepiecesError && error.error?.code === ErrorCode.QUOTA_EXCEEDED) {
                    exceededLimit = true
                } else {
                    // Re-throw unexpected errors
                    throw error
                }
            }
        } else {
            // Use EE project limits service for CLOUD/ENTERPRISE editions
            exceededLimit = await projectLimitsService(log).checkTasksExceededLimit(projectId)
        }
        
        if (exceededLimit) {
            await saveTriggerPayloadAndMarkQuotaExceeded(oneTimeJob, log)
            return {
                shouldSkip: true,
                reason: 'Quota limit exceeded',
            }
        }

        const skipDeletionCheckForFirstAttemptExecutionSpeed = attemptsStarted === 0
        if (skipDeletionCheckForFirstAttemptExecutionSpeed) {
            return { shouldSkip: false }
        }

        const runExists = await flowRunService(log).existsBy(runId)

        if (!runExists) {
            return {
                shouldSkip: true,
                reason: 'Run was deleted',
            }
        }

        return { shouldSkip: false }
    },
} 

async function saveTriggerPayloadAndMarkQuotaExceeded(oneTimeJob: ExecuteFlowJobData, log: FastifyBaseLogger): Promise<void> {
    const { runId, projectId, flowVersionId } = oneTimeJob
    const flowVersion = await flowVersionService(log).getOneOrThrow(flowVersionId)
    const savedRun = await flowRunService(log).updateRun({
        flowRunId: runId,
        status: FlowRunStatus.QUOTA_EXCEEDED,
        projectId,
        tasks: 0,
        duration: 0,
        tags: [],
    })

    const payloadBuffer = JSON.stringify({
        executionState: {
            steps: {
                [flowVersion.trigger.name]: {
                    output: oneTimeJob.payload,
                    status: FlowRunStatus.SUCCEEDED,
                    type: 'PIECE_TRIGGER',
                },
            },
        },
    })
    await flowRunService(log).updateLogs({
        flowRunId: savedRun.id,
        logsFileId: savedRun.logsFileId ?? undefined,
        projectId,
        executionStateString: payloadBuffer,
        executionStateContentLength: payloadBuffer.length,
    })
}