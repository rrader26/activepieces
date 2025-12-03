import { TypeCompiler } from '@sinclair/typebox/compiler'
import { isNil } from '../../common'
import { ActivepiecesError, ErrorCode } from '../../common/activepieces-error'
import { FlowAction, FlowActionType, LoopOnItemsAction, RouterAction, SingleActionSchema } from '../actions/action'
import { FlowVersion } from '../flow-version'
import { FlowTrigger } from '../triggers/trigger'
import { flowStructureUtil, Step } from '../util/flow-structure-util'
import { triggerCompatibility } from '../util/trigger-compatibility'
import { flowFeatureFlags } from '../util/flow-feature-flags'
import { AddActionRequest, StepLocationRelativeToParent, UpdateActionRequest } from './index'

const actionSchemaValidator = TypeCompiler.Compile(SingleActionSchema)

type ActionCreationProps = {
    nextAction?: FlowAction
}

function createAction(request: UpdateActionRequest, {
    nextAction,
}: ActionCreationProps): FlowAction {
    const baseProperties = {
        displayName: request.displayName,
        name: request.name,
        valid: false,
        skip: request.skip,
        settings: {
            ...request.settings,
            customLogoUrl: request.settings.customLogoUrl,
        },
        nextAction,
    }
    let action: FlowAction
    switch (request.type) {
        case FlowActionType.ROUTER:
            action = {
                ...baseProperties,
                type: FlowActionType.ROUTER,
                settings: request.settings,
                children: request.settings.branches.map(() => null),
            }

            break
        case FlowActionType.LOOP_ON_ITEMS:
            action = {
                ...baseProperties,
                type: FlowActionType.LOOP_ON_ITEMS,
                settings: request.settings,
            }
            break
        case FlowActionType.PIECE:
            action = {
                ...baseProperties,
                type: FlowActionType.PIECE,
                settings: request.settings,
            }
            break
        case FlowActionType.CODE:
            action = {
                ...baseProperties,
                type: FlowActionType.CODE,
                settings: request.settings,
            }
            break
    }
    const valid = (isNil(request.valid) ? true : request.valid) && actionSchemaValidator.Check(action)
    return {
        ...action,
        valid,
    }
}

function handleLoopOnItems(parentStep: LoopOnItemsAction, request: AddActionRequest): Step {
    if (request.stepLocationRelativeToParent === StepLocationRelativeToParent.INSIDE_LOOP) {
        parentStep.firstLoopAction = createAction(request.action, {
            nextAction: parentStep.firstLoopAction,
        })
    }
    else if (request.stepLocationRelativeToParent === StepLocationRelativeToParent.AFTER) {
        parentStep.nextAction = createAction(request.action, {
            nextAction: parentStep.nextAction,
        })
    }
    else {
        throw new ActivepiecesError(
            {
                code: ErrorCode.FLOW_OPERATION_INVALID,
                params: {
                    message: `Loop step parent ${request.stepLocationRelativeToParent} not found`,
                },
            })
    }
    return parentStep
}

function handleRouter(parentStep: RouterAction, request: AddActionRequest): Step {
    if (request.stepLocationRelativeToParent === StepLocationRelativeToParent.INSIDE_BRANCH && !isNil(request.branchIndex)) {
        parentStep.children[request.branchIndex] = createAction(request.action, {
            nextAction: parentStep.children[request.branchIndex] ?? undefined,
        })
    }
    else if (request.stepLocationRelativeToParent === StepLocationRelativeToParent.AFTER) {
        parentStep.nextAction = createAction(request.action, {
            nextAction: parentStep.nextAction,
        })
    }
    else {
        throw new ActivepiecesError({
            code: ErrorCode.FLOW_OPERATION_INVALID,
            params: {
                message: `Router step parent ${request.stepLocationRelativeToParent} not found`,
            },
        })
    }
    return parentStep
}

function _addAction(flowVersion: FlowVersion, request: AddActionRequest): FlowVersion {
    // DEBUG: Log initial state
    console.log('[DEBUG _addAction] START - Adding action:', {
        actionName: request.action.name,
        parentStep: request.parentStep,
        initialTriggersCount: flowVersion.triggers?.length ?? 0,
        initialTriggerNames: flowVersion.triggers?.map((t: FlowTrigger) => t.name) ?? [],
        hasTriggersArray: !!flowVersion.triggers,
        triggersArrayType: Array.isArray(flowVersion.triggers) ? 'array' : typeof flowVersion.triggers,
    })
    
    // Check if we're adding after a trigger (with multiple triggers enabled)
    // Use the presence of triggers array with length > 1 to determine if multiple triggers are enabled
    // This is more reliable than checking a feature flag that might not be available in this context
    const hasMultipleTriggers = flowVersion.triggers !== undefined && 
        Array.isArray(flowVersion.triggers) && 
        flowVersion.triggers.length > 1
    
    const triggers = triggerCompatibility.getTriggers(flowVersion, hasMultipleTriggers)
    const isAddingAfterTrigger = triggers.some(t => t.name === request.parentStep)
    
    console.log('[DEBUG _addAction] Detection:', {
        hasMultipleTriggers,
        triggersCount: triggers.length,
        triggerNames: triggers.map(t => t.name),
        isAddingAfterTrigger,
        parentStep: request.parentStep,
    })
    
    if (isAddingAfterTrigger && hasMultipleTriggers) {
        // When adding after a specific trigger, only update THAT trigger's nextAction
        // This allows each trigger to have its own chain before they merge
        // The merge happens naturally when all triggers point to the same action
        
        // Find which trigger we're adding after
        const targetTrigger = triggers.find(t => t.name === request.parentStep)
        if (!targetTrigger) {
            console.error('[DEBUG _addAction] Target trigger not found:', request.parentStep)
            // Fall through to standard path
        } else {
            // CRITICAL: Ensure action name doesn't conflict with any trigger names or existing step names
            // Get all existing step names (from all triggers and their actions)
            const allExistingNames: string[] = []
            triggers.forEach(trigger => {
                allExistingNames.push(trigger.name)
                const triggerSteps = flowStructureUtil.getAllSteps(trigger)
                triggerSteps.forEach(step => {
                    if (step.name !== trigger.name) { // Don't duplicate trigger name
                        allExistingNames.push(step.name)
                    }
                })
            })
            
            // Generate unique action name if it conflicts
            let actionName = request.action.name
            if (allExistingNames.includes(actionName)) {
                let index = 1
                let newName = `step_${index}`
                while (allExistingNames.includes(newName)) {
                    index++
                    newName = `step_${index}`
                }
                actionName = newName
                console.log('[DEBUG _addAction] Generated unique action name:', {
                    originalName: request.action.name,
                    newName: actionName,
                })
            }
            
            // Create the new action with the unique name
            // Chain to the target trigger's existing nextAction
            const newAction = createAction({
                ...request.action,
                name: actionName,
            }, {
                nextAction: targetTrigger.nextAction, // Chain to this trigger's existing flow
            })
            
            // CRITICAL: Only update the target trigger's nextAction
            // Preserve all other triggers as-is
            const updatedTriggers = triggers.map(trigger => {
                if (trigger.name === request.parentStep) {
                    // Find the original trigger to preserve all its properties
                    const originalTrigger = flowVersion.triggers?.find((t: FlowTrigger) => t.name === trigger.name) || trigger
                    return {
                        ...originalTrigger, // Preserve all original trigger properties
                        nextAction: newAction, // Update nextAction to point to new action
                    }
                }
                // Preserve other triggers unchanged
                return flowVersion.triggers?.find((t: FlowTrigger) => t.name === trigger.name) || trigger
            })
            
            // Preserve all other flowVersion properties (including all other fields)
            const updatedFlowVersion: FlowVersion = {
                ...flowVersion,
                triggers: updatedTriggers,
                trigger: updatedTriggers[0], // Keep trigger for backward compatibility
            }
            
            console.log('[DEBUG _addAction] RETURN (trigger-specific path):', {
                targetTrigger: request.parentStep,
                updatedTriggersCount: updatedTriggers.length,
                updatedTriggerNames: updatedTriggers.map(t => t.name),
                triggerName: updatedFlowVersion.trigger?.name,
                newActionName: newAction.name,
                newActionNextAction: newAction.nextAction?.name,
                targetTriggerNextAction: targetTrigger.nextAction?.name,
            })
            
            return updatedFlowVersion
        }
    }
    
    // Standard flow: use transferFlow for single trigger or actions
    // But if we have multiple triggers, check if the parentStep is in a trigger-specific branch
    console.log('[DEBUG _addAction] Using transferFlow path, BEFORE transferFlow:', {
        triggersCount: flowVersion.triggers?.length ?? 0,
        triggerNames: flowVersion.triggers?.map((t: FlowTrigger) => t.name) ?? [],
        parentStep: request.parentStep,
    })
    
    // If we have multiple triggers and parentStep is an action (not a trigger),
    // check if it's in a trigger-specific branch or common flow
    if (hasMultipleTriggers && !isAddingAfterTrigger) {
        // Check which triggers contain this action
        const triggersContainingParent: FlowTrigger[] = []
        triggers.forEach(trigger => {
            const steps = flowStructureUtil.getAllSteps(trigger)
            if (steps.some(step => step.name === request.parentStep)) {
                triggersContainingParent.push(trigger)
            }
        })
        
        // If the action is in ALL triggers, it's in the common flow
        // Use standard transferFlow which will update the main trigger, then we'll sync all triggers
        if (triggersContainingParent.length === triggers.length) {
            console.log('[DEBUG _addAction] Action is in common flow (all triggers):', {
                parentStep: request.parentStep,
                triggersCount: triggersContainingParent.length,
            })
            // Fall through to standard transferFlow - it will update the main trigger
            // We'll sync all triggers afterward
        }
        // If the action is only in one trigger, it's trigger-specific
        else if (triggersContainingParent.length === 1) {
            const targetTrigger = triggersContainingParent[0]
            console.log('[DEBUG _addAction] Action is in trigger-specific branch:', {
                parentStep: request.parentStep,
                targetTrigger: targetTrigger.name,
            })
            
            // Get all existing step names for name conflict checking
            const allExistingNames: string[] = []
            triggers.forEach(trigger => {
                allExistingNames.push(trigger.name)
                const triggerSteps = flowStructureUtil.getAllSteps(trigger)
                triggerSteps.forEach(step => {
                    if (step.name !== trigger.name) {
                        allExistingNames.push(step.name)
                    }
                })
            })
            
            // Generate unique action name if it conflicts
            let actionName = request.action.name
            if (allExistingNames.includes(actionName)) {
                let index = 1
                let newName = `step_${index}`
                while (allExistingNames.includes(newName)) {
                    index++
                    newName = `step_${index}`
                }
                actionName = newName
            }
            
            // Find the parent step in the target trigger's chain
            const parentStepInTrigger = flowStructureUtil.getStep(request.parentStep, targetTrigger)
            if (!parentStepInTrigger) {
                console.error('[DEBUG _addAction] Parent step not found in target trigger')
                // Fall through to standard transferFlow
            } else {
                // Create the new action
                const newAction = createAction({
                    ...request.action,
                    name: actionName,
                }, {
                    nextAction: parentStepInTrigger.nextAction,
                })
                
                // Update the parent step's nextAction in the target trigger's chain
                // We need to traverse the trigger's chain and update it
                const updateTriggerChain = (step: Step): Step => {
                    if (step.name === request.parentStep) {
                        switch (step.type) {
                            case FlowActionType.LOOP_ON_ITEMS:
                                return handleLoopOnItems(step as LoopOnItemsAction, request)
                            case FlowActionType.ROUTER:
                                return handleRouter(step as RouterAction, request)
                            default: {
                                return {
                                    ...step,
                                    nextAction: newAction,
                                } as Step
                            }
                        }
                    }
                    if (step.nextAction) {
                        return {
                            ...step,
                            nextAction: updateTriggerChain(step.nextAction) as FlowAction,
                        } as Step
                    }
                    return step
                }
                
                const updatedTargetTrigger: FlowTrigger = {
                    ...targetTrigger,
                    nextAction: targetTrigger.nextAction 
                        ? updateTriggerChain(targetTrigger.nextAction) as FlowAction
                        : newAction,
                }
                
                // Update only the target trigger, preserve others
                const updatedTriggers = triggers.map(trigger => {
                    if (trigger.name === targetTrigger.name) {
                        return updatedTargetTrigger
                    }
                    return flowVersion.triggers?.find((t: FlowTrigger) => t.name === trigger.name) || trigger
                })
                
                const updatedFlowVersion: FlowVersion = {
                    ...flowVersion,
                    triggers: updatedTriggers,
                    trigger: updatedTriggers[0],
                }
                
                console.log('[DEBUG _addAction] RETURN (trigger-specific action path):', {
                    targetTrigger: targetTrigger.name,
                    parentStep: request.parentStep,
                    newActionName: newAction.name,
                })
                
                return updatedFlowVersion
            }
        }
    }
    
    // Standard transferFlow path (for common flow or single trigger)
    const result = flowStructureUtil.transferFlow(flowVersion, (parentStep: Step) => {
        if (parentStep.name !== request.parentStep) {
            return parentStep
        }
        switch (parentStep.type) {
            case FlowActionType.LOOP_ON_ITEMS:
                return handleLoopOnItems(parentStep, request)
            case FlowActionType.ROUTER:
                return handleRouter(parentStep, request)
            default: {
                parentStep.nextAction = createAction(request.action, {
                    nextAction: parentStep.nextAction,
                })
                return parentStep
            }
        }
    })
    
    console.log('[DEBUG _addAction] AFTER transferFlow, BEFORE preserving triggers:', {
        resultTriggersCount: result.triggers?.length ?? 0,
        resultTriggerNames: result.triggers?.map((t: FlowTrigger) => t.name) ?? [],
        originalTriggersCount: flowVersion.triggers?.length ?? 0,
        originalTriggerNames: flowVersion.triggers?.map((t: FlowTrigger) => t.name) ?? [],
        hasMultipleTriggers,
    })
    
    // CRITICAL: Only preserve triggers array if we actually have multiple triggers
    // For single trigger flows, just return the result from transferFlow
    if (hasMultipleTriggers && flowVersion.triggers && Array.isArray(flowVersion.triggers) && flowVersion.triggers.length > 1) {
        // When adding to common flow, we need to update the common action's nextAction in each trigger's chain
        // NOT sync all triggers' nextAction (which would overwrite branch-specific actions)
        
        // Find the updated action in the result (the one we just added/modified)
        const findActionInChain = (start: FlowAction | FlowTrigger | undefined, actionName: string): FlowAction | undefined => {
            if (!start) return undefined;
            let current: FlowAction | undefined = 'nextAction' in start ? start.nextAction : undefined;
            while (current) {
                if (current.name === actionName) return current;
                current = current.nextAction;
            }
            return undefined;
        };
        
        // Get the updated parent action from the result (after transferFlow)
        const updatedParentAction = findActionInChain(result.trigger, request.parentStep);
        const newActionNextAction = updatedParentAction?.nextAction;
        
        // Update each trigger's chain to reflect the change
        // We need to find the parent action in each trigger's chain and update its nextAction
        const originalTriggers = flowVersion.triggers;
        result.triggers = originalTriggers.map((trigger: FlowTrigger) => {
            // Find the parent action in this trigger's chain
            const parentActionInTrigger = findActionInChain(trigger, request.parentStep);
            
            if (parentActionInTrigger) {
                // Update this trigger's chain by finding and updating the parent action
                const updateActionInChain = (step: Step): Step => {
                    if (step.name === request.parentStep && 'nextAction' in step) {
                        return {
                            ...step,
                            nextAction: newActionNextAction,
                        } as Step;
                    }
                    if ('nextAction' in step && step.nextAction) {
                        return {
                            ...step,
                            nextAction: updateActionInChain(step.nextAction) as FlowAction,
                        } as Step;
                    }
                    return step;
                };
                
                const updatedTrigger: FlowTrigger = {
                    ...trigger,
                    nextAction: trigger.nextAction 
                        ? updateActionInChain(trigger.nextAction) as FlowAction
                        : newActionNextAction,
                };
                
                return updatedTrigger;
            }
            
            // If parent action not found in this trigger, preserve the trigger as-is
            return trigger;
        })
        
        // Also ensure trigger is synced with first trigger for backward compatibility
        if (result.triggers.length > 0) {
            result.trigger = {
                ...result.triggers[0],
            }
        }
        
        console.log('[DEBUG _addAction] AFTER preserving triggers (standard path):', {
            finalTriggersCount: result.triggers.length,
            finalTriggerNames: result.triggers.map((t: FlowTrigger) => t.name),
            triggerName: result.trigger?.name,
            parentStep: request.parentStep,
            newActionNextAction: newActionNextAction?.name,
        })
    } else {
        // Single trigger flow - no need to preserve triggers array
        // transferFlow already handles single triggers correctly
        console.log('[DEBUG _addAction] Single trigger flow - no triggers to preserve:', {
            hasTriggers: !!flowVersion.triggers,
            isArray: Array.isArray(flowVersion.triggers),
            length: flowVersion.triggers?.length ?? 0,
            hasMultipleTriggers,
        })
    }
    
    console.log('[DEBUG _addAction] RETURN (standard path):', {
        finalTriggersCount: result.triggers?.length ?? 0,
        finalTriggerNames: result.triggers?.map((t: FlowTrigger) => t.name) ?? [],
        triggerName: result.trigger?.name,
    })
    
    return result
}

export { _addAction }