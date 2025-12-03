import { performance } from 'node:perf_hooks'
import { ExecuteFlowOperation, ExecutionType, FlowAction, FlowActionType, FlowTrigger, isNil, triggerCompatibility } from '@activepieces/shared'
import { triggerHelper } from '../helper/trigger-helper'
import { progressService } from '../services/progress.service'
import { BaseExecutor } from './base-executor'
import { codeExecutor } from './code-executor'
import { EngineConstants } from './context/engine-constants'
import { ExecutionVerdict, FlowExecutorContext } from './context/flow-execution-context'
import { loopExecutor } from './loop-executor'
import { pieceExecutor } from './piece-executor'
import { routerExecuter } from './router-executor'

const executeFunction: Record<FlowActionType, BaseExecutor<FlowAction>> = {
    [FlowActionType.CODE]: codeExecutor,
    [FlowActionType.LOOP_ON_ITEMS]: loopExecutor,
    [FlowActionType.PIECE]: pieceExecutor,
    [FlowActionType.ROUTER]: routerExecuter,
}

export const flowExecutor = {
    getExecutorForAction(type: FlowActionType): BaseExecutor<FlowAction> {
        const executor = executeFunction[type]
        if (isNil(executor)) {
            throw new Error('Not implemented')
        }
        return executor
    },
    async executeFromTrigger({ executionState, constants, input }: {
        executionState: FlowExecutorContext
        constants: EngineConstants
        input: ExecuteFlowOperation
    }): Promise<FlowExecutorContext> {
        // Get feature flag value from constants (passed from server)
        // For now, we'll check if triggers array exists as a proxy for feature flag
        // TODO: Pass feature flag explicitly through ExecuteFlowOperation
        const multipleTriggersEnabled = (input.flowVersion.triggers?.length ?? 0) > 0
        
        // Get triggers using compatibility helper
        const triggers = triggerCompatibility.getTriggers(input.flowVersion, multipleTriggersEnabled)
        
        // Determine which trigger to execute from
        let trigger: FlowTrigger
        if (multipleTriggersEnabled && input.executionType === ExecutionType.BEGIN) {
            const beginInput = input as { triggerId?: string }
            const triggerId = beginInput.triggerId
            if (triggerId) {
                // Find specific trigger by ID (when multiple triggers enabled)
                const foundTrigger = triggers.find((t: FlowTrigger) => t.name === triggerId)
                trigger = foundTrigger || triggers[0]
            } else {
                // Use primary trigger if no triggerId specified
                trigger = triggers[0]
            }
        } else {
            // Use primary trigger (backward compatible)
            trigger = triggers[0]
        }
        
        if (input.executionType === ExecutionType.BEGIN) {
            await triggerHelper.executeOnStart(trigger, constants, input.triggerPayload)
        }
        return flowExecutor.execute({
            action: trigger.nextAction,
            executionState,
            constants,
        })
    },
    async execute({ action, constants, executionState }: {
        action: FlowAction | null | undefined
        executionState: FlowExecutorContext
        constants: EngineConstants
    }): Promise<FlowExecutorContext> {
        const flowStartTime = performance.now()
        let flowExecutionContext = executionState
        let currentAction: FlowAction | null | undefined = action

        while (!isNil(currentAction)) {
            if (currentAction.skip) {
                currentAction = currentAction.nextAction
                continue
            }
            const handler = this.getExecutorForAction(currentAction.type)

            progressService.sendUpdate({
                engineConstants: constants,
                flowExecutorContext: flowExecutionContext,
            }).catch(error => {
                console.error('Error sending update:', error)
            })

            flowExecutionContext = await handler.handle({
                action: currentAction,
                executionState: flowExecutionContext,
                constants,
            })
            const testSingleStepMode = !isNil(constants.stepNameToTest)
            const shouldBreakExecution = flowExecutionContext.verdict !== ExecutionVerdict.RUNNING || testSingleStepMode

            if (shouldBreakExecution) {
                break
            }

            currentAction = currentAction.nextAction
        }

        const flowEndTime = performance.now()
        return flowExecutionContext.setDuration(flowEndTime - flowStartTime)
    },
}

