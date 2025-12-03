/**
 * Flow feature flags utility
 * 
 * This module provides helper functions to check feature flags related to flows.
 * The feature flag value should be obtained from the system configuration
 * and passed to these functions.
 */
export const flowFeatureFlags = {
    /**
     * Check if multiple triggers are enabled
     * 
     * @param enabled - Boolean value from system configuration (e.g., system.getBoolean(AppSystemProp.MULTIPLE_TRIGGERS_ENABLED))
     * @returns true if multiple triggers feature is enabled
     */
    isMultipleTriggersEnabled(enabled?: boolean): boolean {
        return enabled ?? false
    },
}


