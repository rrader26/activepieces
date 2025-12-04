import { TypeCompiler } from '@sinclair/typebox/compiler'
import { isNil } from '../../common'
import { FlowAction } from '../actions/action'
import { FlowVersion } from '../flow-version'
import { FlowTrigger, FlowTriggerType } from '../triggers/trigger'
import { triggerCompatibility } from '../util/trigger-compatibility'
import { flowStructureUtil } from '../util/flow-structure-util'
import { UpdateTriggerRequest } from '.'

const triggerSchemaValidation = TypeCompiler.Compile(FlowTrigger)

function createTrigger(name: string, request: UpdateTriggerRequest, nextAction: FlowAction | undefined): FlowTrigger {
    const baseProperties = {
        displayName: request.displayName,
        name,
        valid: false,
        nextAction,
    }
    let trigger: FlowTrigger
    switch (request.type) {
        case FlowTriggerType.EMPTY:
            trigger = {
                ...baseProperties,
                type: FlowTriggerType.EMPTY,
                settings: request.settings,
            }
            break
        case FlowTriggerType.PIECE:
            trigger = {
                ...baseProperties,
                type: FlowTriggerType.PIECE,
                settings: request.settings,
            }
            break
    }
    const valid = (isNil(request.valid) ? true : request.valid) && triggerSchemaValidation.Check(trigger)
    return {
        ...trigger,
        valid,
    }
}

function _updateTrigger(flowVersion: FlowVersion, request: UpdateTriggerRequest): FlowVersion {
    // Initialize triggers array if it doesn't exist (to avoid null constraint violations)
    if (!flowVersion.triggers && flowVersion.trigger) {
        flowVersion = {
            ...flowVersion,
            triggers: [flowVersion.trigger],
        }
    }
    
    // Determine if multiple triggers are enabled by checking if triggers array exists and has items
    const multipleTriggersEnabled = flowVersion.triggers !== undefined && flowVersion.triggers !== null && flowVersion.triggers.length > 0
    const triggers = triggerCompatibility.getTriggers(flowVersion, multipleTriggersEnabled)
    
    // Find the trigger to update
    const trigger = triggers.find(t => t.name === request.name)
    if (!trigger) {
        // Fallback to old behavior for backward compatibility
        const singleTrigger = flowStructureUtil.getStepOrThrow(request.name, flowVersion.trigger)
        const updatedTrigger = createTrigger(request.name, request, singleTrigger.nextAction)
        const updatedFlowVersion = flowStructureUtil.transferFlow(flowVersion, (parentStep) => {
            if (parentStep.name === request.name) {
                return updatedTrigger
            }
            return parentStep
        })
        // Ensure triggers array is initialized
        if (!updatedFlowVersion.triggers) {
            return {
                ...updatedFlowVersion,
                triggers: [updatedFlowVersion.trigger],
            }
        }
        return updatedFlowVersion
    }
    
    const updatedTrigger = createTrigger(request.name, request, trigger.nextAction)
    
    // If multiple triggers enabled, update the triggers array
    if (multipleTriggersEnabled && flowVersion.triggers) {
        const updatedTriggers = flowVersion.triggers.map(t => 
            t.name === request.name ? updatedTrigger : t
        )
        // Find the updated trigger in the array to use as primary trigger
        const primaryTrigger = updatedTriggers.find(t => t.name === request.name) || updatedTriggers[0]
        return {
            ...flowVersion,
            triggers: updatedTriggers,
            // Keep trigger for backward compatibility (use the updated trigger if found, otherwise first)
            trigger: primaryTrigger,
        }
    }
    
    // Single trigger (backward compatible) - but ensure triggers array is initialized
    const updatedFlowVersion = flowStructureUtil.transferFlow(flowVersion, (parentStep) => {
        if (parentStep.name === request.name) {
            return updatedTrigger
        }
        return parentStep
    })
    // Ensure triggers array is initialized to avoid null constraint violations
    if (!updatedFlowVersion.triggers) {
        return {
            ...updatedFlowVersion,
            triggers: [updatedFlowVersion.trigger],
        }
    }
    return updatedFlowVersion
}

export { _updateTrigger }