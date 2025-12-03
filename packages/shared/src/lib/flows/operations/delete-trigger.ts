import { FlowVersion } from '../flow-version'
import { triggerCompatibility } from '../util/trigger-compatibility'

export function _deleteTrigger(flowVersion: FlowVersion, triggerName: string, multipleTriggersEnabled: boolean): FlowVersion {
    // If multiple triggers not enabled, cannot delete the only trigger
    if (!multipleTriggersEnabled) {
        return flowVersion
    }

    const triggers = triggerCompatibility.getTriggers(flowVersion, multipleTriggersEnabled)
    
    // Cannot delete if only one trigger remains
    if (triggers.length <= 1) {
        return flowVersion
    }

    // Remove the trigger
    const updatedTriggers = triggers.filter(t => t.name !== triggerName)

    // If no triggers left, this shouldn't happen, but handle it
    if (updatedTriggers.length === 0) {
        return flowVersion
    }

    return {
        ...flowVersion,
        triggers: updatedTriggers,
        // Keep trigger for backward compatibility (use first trigger)
        trigger: updatedTriggers[0],
    }
}

