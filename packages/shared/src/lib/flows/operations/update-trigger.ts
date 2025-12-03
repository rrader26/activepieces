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
    // Determine if multiple triggers are enabled by checking if triggers array exists
    const multipleTriggersEnabled = flowVersion.triggers !== undefined && flowVersion.triggers.length > 0
    const triggers = triggerCompatibility.getTriggers(flowVersion, multipleTriggersEnabled)
    
    // Find the trigger to update
    const trigger = triggers.find(t => t.name === request.name)
    if (!trigger) {
        // Fallback to old behavior for backward compatibility
        const singleTrigger = flowStructureUtil.getStepOrThrow(request.name, flowVersion.trigger)
        const updatedTrigger = createTrigger(request.name, request, singleTrigger.nextAction)
        return flowStructureUtil.transferFlow(flowVersion, (parentStep) => {
            if (parentStep.name === request.name) {
                return updatedTrigger
            }
            return parentStep
        })
    }
    
    const updatedTrigger = createTrigger(request.name, request, trigger.nextAction)
    
    // If multiple triggers enabled, update the triggers array
    if (multipleTriggersEnabled && flowVersion.triggers) {
        const updatedTriggers = flowVersion.triggers.map(t => 
            t.name === request.name ? updatedTrigger : t
        )
        return {
            ...flowVersion,
            triggers: updatedTriggers,
            // Keep trigger for backward compatibility (use first trigger)
            trigger: updatedTriggers[0],
        }
    }
    
    // Single trigger (backward compatible)
    return flowStructureUtil.transferFlow(flowVersion, (parentStep) => {
        if (parentStep.name === request.name) {
            return updatedTrigger
        }
        return parentStep
    })
}

export { _updateTrigger }