import { TypeCompiler } from '@sinclair/typebox/compiler'
import { isNil } from '../../common'
import { FlowAction } from '../actions/action'
import { FlowVersion } from '../flow-version'
import { FlowTrigger, FlowTriggerType } from '../triggers/trigger'
import { triggerCompatibility } from '../util/trigger-compatibility'
import { flowStructureUtil } from '../util/flow-structure-util'
import { UpdateTriggerRequest } from '.'
import { apId } from '../../common/id-generator'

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

export function _addTrigger(flowVersion: FlowVersion, request: UpdateTriggerRequest, multipleTriggersEnabled: boolean): FlowVersion {
    // If multiple triggers not enabled, just update the existing trigger
    if (!multipleTriggersEnabled) {
        return flowStructureUtil.transferFlow(flowVersion, (parentStep) => {
            if (parentStep.name === 'trigger') {
                return createTrigger('trigger', request, parentStep.nextAction)
            }
            return parentStep
        })
    }

    // Generate a unique trigger name
    const triggers = triggerCompatibility.getTriggers(flowVersion, multipleTriggersEnabled)
    const existingNames = triggers.map(t => t.name)
    let triggerName = request.name || `trigger_${apId().substring(0, 8)}`
    let counter = 1
    while (existingNames.includes(triggerName)) {
        triggerName = `${request.name || 'trigger'}_${counter}`
        counter++
    }

    // Get the first trigger's nextAction so all triggers point to the same flow
    const firstTriggerNextAction = triggers.length > 0 ? triggers[0].nextAction : undefined

    // Create the new trigger with the same nextAction as the first trigger
    const newTrigger = createTrigger(triggerName, { ...request, name: triggerName }, firstTriggerNextAction)

    // Add to triggers array
    const updatedTriggers = [...triggers, newTrigger]

    return {
        ...flowVersion,
        triggers: updatedTriggers,
        // Keep trigger for backward compatibility (use first trigger)
        trigger: updatedTriggers[0],
    }
}

