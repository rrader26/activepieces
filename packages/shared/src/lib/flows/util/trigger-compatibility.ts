import { FlowVersion } from '../flow-version'
import { FlowTrigger } from '../triggers/trigger'
import { flowFeatureFlags } from './flow-feature-flags'

/**
 * Trigger compatibility utilities
 * 
 * Provides helper functions to work with both single trigger (old format)
 * and multiple triggers (new format) in a backward-compatible way.
 */
export const triggerCompatibility = {
    /**
     * Get triggers array - supports both old and new format
     * 
     * @param flowVersion - The flow version to get triggers from
     * @param multipleTriggersEnabled - Whether multiple triggers feature is enabled (from system config)
     * @returns Array of triggers (always returns an array for consistency)
     */
    getTriggers(flowVersion: FlowVersion, multipleTriggersEnabled: boolean): FlowTrigger[] {
        // If feature flag disabled, use single trigger (old format)
        if (!multipleTriggersEnabled) {
            return [flowVersion.trigger]
        }
        
        // If feature flag enabled, prefer triggers array (new format)
        if (flowVersion.triggers && flowVersion.triggers.length > 0) {
            return flowVersion.triggers
        }
        
        // Fallback to single trigger for backward compatibility
        return [flowVersion.trigger]
    },
    
    /**
     * Get primary trigger (for backward compatibility)
     * 
     * @param flowVersion - The flow version to get trigger from
     * @param multipleTriggersEnabled - Whether multiple triggers feature is enabled
     * @returns The first trigger (always returns a trigger since trigger is required)
     */
    getPrimaryTrigger(flowVersion: FlowVersion, multipleTriggersEnabled: boolean): FlowTrigger {
        const triggers = this.getTriggers(flowVersion, multipleTriggersEnabled)
        return triggers[0]
    },
    
    /**
     * Check if flow uses multiple triggers
     * 
     * @param flowVersion - The flow version to check
     * @param multipleTriggersEnabled - Whether multiple triggers feature is enabled
     * @returns true if flow has multiple triggers
     */
    hasMultipleTriggers(flowVersion: FlowVersion, multipleTriggersEnabled: boolean): boolean {
        if (!multipleTriggersEnabled) {
            return false
        }
        return (flowVersion.triggers?.length ?? 0) > 1
    },
    
    /**
     * Normalize flow version (convert old format to new if needed)
     * 
     * This ensures the flow version is in the correct format based on the feature flag.
     * 
     * @param flowVersion - The flow version to normalize
     * @param multipleTriggersEnabled - Whether multiple triggers feature is enabled
     * @returns Normalized flow version
     */
    normalizeFlowVersion(flowVersion: FlowVersion, multipleTriggersEnabled: boolean): FlowVersion {
        // If feature flag disabled, ensure single trigger format
        if (!multipleTriggersEnabled) {
            if (flowVersion.triggers && flowVersion.triggers.length > 0) {
                return {
                    ...flowVersion,
                    trigger: flowVersion.triggers[0],
                    triggers: undefined,
                }
            }
            return flowVersion
        }
        
        // If feature flag enabled, ensure triggers array exists
        if (!flowVersion.triggers && flowVersion.trigger) {
            return {
                ...flowVersion,
                triggers: [flowVersion.trigger],
                // Keep trigger for backward compatibility during transition
            }
        }
        
        return flowVersion
    },
    
    /**
     * Validate flow version has at least one trigger
     * 
     * @param flowVersion - The flow version to validate
     * @param multipleTriggersEnabled - Whether multiple triggers feature is enabled
     * @returns true (always, since trigger is required)
     */
    hasTrigger(flowVersion: FlowVersion, multipleTriggersEnabled: boolean): boolean {
        // trigger is always required, so this always returns true
        return true
    },
}

