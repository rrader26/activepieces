import { FastifyBaseLogger } from 'fastify'
import { FlowTrigger, FlowAction, FlowActionType, FlowTriggerType } from '@activepieces/shared'
import { ActivepiecesError, ErrorCode } from '@activepieces/shared'

/**
 * Validates and normalizes a generated flow
 */
export class FlowGenerator {
    private readonly validTriggerTypes = [FlowTriggerType.EMPTY, FlowTriggerType.PIECE]
    private readonly validActionTypes = [
        FlowActionType.CODE,
        FlowActionType.PIECE,
        FlowActionType.LOOP_ON_ITEMS,
        FlowActionType.ROUTER,
    ]

    constructor(private readonly log: FastifyBaseLogger) {}

    /**
     * Validate and normalize a generated flow
     */
    validateAndNormalize(flow: {
        displayName: string
        trigger: any
    }): {
        displayName: string
        trigger: FlowTrigger
    } {
        // Validate display name
        if (!flow.displayName || typeof flow.displayName !== 'string') {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: 'Flow displayName is required and must be a string',
                },
            })
        }

        // Validate and normalize trigger
        const normalizedTrigger = this.validateAndNormalizeTrigger(flow.trigger)

        return {
            displayName: flow.displayName.trim(),
            trigger: normalizedTrigger,
        }
    }

    /**
     * Validate and normalize a trigger
     */
    private validateAndNormalizeTrigger(trigger: any): FlowTrigger {
        if (!trigger || typeof trigger !== 'object') {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: 'Flow trigger is required',
                },
            })
        }

        // Validate trigger type
        if (!trigger.type || !this.validTriggerTypes.includes(trigger.type)) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Invalid trigger type "${trigger.type}". Valid types: ${this.validTriggerTypes.join(', ')}`,
                },
            })
        }

        // Generate trigger name if not provided
        const triggerName = trigger.name || `trigger_${Date.now()}`

        // Validate and normalize based on trigger type
        if (trigger.type === FlowTriggerType.EMPTY) {
            return {
                name: triggerName,
                type: FlowTriggerType.EMPTY,
                displayName: trigger.displayName || 'Empty Trigger',
                valid: trigger.valid ?? false,
                settings: trigger.settings || {},
                ...(trigger.nextAction ? { nextAction: this.validateAndNormalizeAction(trigger.nextAction) } : {}),
            }
        }

        if (trigger.type === FlowTriggerType.PIECE) {
            // Validate piece trigger settings
            if (!trigger.settings) {
                throw new ActivepiecesError({
                    code: ErrorCode.VALIDATION,
                    params: {
                        message: 'Piece trigger must have settings',
                    },
                })
            }

            if (!trigger.settings.pieceName || typeof trigger.settings.pieceName !== 'string') {
                throw new ActivepiecesError({
                    code: ErrorCode.VALIDATION,
                    params: {
                        message: 'Piece trigger must have pieceName in settings',
                    },
                })
            }

            if (!trigger.settings.pieceVersion || typeof trigger.settings.pieceVersion !== 'string') {
                throw new ActivepiecesError({
                    code: ErrorCode.VALIDATION,
                    params: {
                        message: 'Piece trigger must have pieceVersion in settings',
                    },
                })
            }

            return {
                name: triggerName,
                type: FlowTriggerType.PIECE,
                displayName: trigger.displayName || trigger.settings.triggerName || 'Piece Trigger',
                valid: trigger.valid ?? false,
                settings: {
                    pieceName: trigger.settings.pieceName,
                    pieceVersion: trigger.settings.pieceVersion,
                    triggerName: trigger.settings.triggerName,
                    input: trigger.settings.input || {},
                    propertySettings: trigger.settings.propertySettings || {},
                    ...(trigger.settings.sampleData ? { sampleData: trigger.settings.sampleData } : {}),
                    ...(trigger.settings.customLogoUrl ? { customLogoUrl: trigger.settings.customLogoUrl } : {}),
                },
                ...(trigger.nextAction ? { nextAction: this.validateAndNormalizeAction(trigger.nextAction) } : {}),
            }
        }

        throw new ActivepiecesError({
            code: ErrorCode.VALIDATION,
            params: {
                message: `Unsupported trigger type: ${trigger.type}`,
            },
        })
    }

    /**
     * Validate and normalize an action
     */
    private validateAndNormalizeAction(action: any): FlowAction {
        if (!action || typeof action !== 'object') {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: 'Action must be an object',
                },
            })
        }

        // Validate action type
        if (!action.type || !this.validActionTypes.includes(action.type)) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Invalid action type "${action.type}". Valid types: ${this.validActionTypes.join(', ')}`,
                },
            })
        }

        // Generate action name if not provided
        const actionName = action.name || `action_${Date.now()}`

        // Validate and normalize based on action type
        switch (action.type) {
            case FlowActionType.CODE:
                if (!action.settings?.sourceCode) {
                    throw new ActivepiecesError({
                        code: ErrorCode.VALIDATION,
                        params: {
                            message: 'Code action must have sourceCode in settings',
                        },
                    })
                }

                return {
                    name: actionName,
                    type: FlowActionType.CODE,
                    displayName: action.displayName || 'Code Action',
                    valid: action.valid ?? false,
                    settings: {
                        sourceCode: {
                            code: action.settings.sourceCode.code || action.settings.sourceCode || '',
                            packageJson: action.settings.sourceCode.packageJson || '{}',
                        },
                        input: action.settings.input || {},
                        ...(action.settings.errorHandlingOptions
                            ? { errorHandlingOptions: action.settings.errorHandlingOptions }
                            : {}),
                    },
                    ...(action.nextAction ? { nextAction: this.validateAndNormalizeAction(action.nextAction) } : {}),
                }

            case FlowActionType.PIECE:
                if (!action.settings?.pieceName) {
                    throw new ActivepiecesError({
                        code: ErrorCode.VALIDATION,
                        params: {
                            message: 'Piece action must have pieceName in settings',
                        },
                    })
                }

                if (!action.settings?.pieceVersion) {
                    throw new ActivepiecesError({
                        code: ErrorCode.VALIDATION,
                        params: {
                            message: 'Piece action must have pieceVersion in settings',
                        },
                    })
                }

                return {
                    name: actionName,
                    type: FlowActionType.PIECE,
                    displayName: action.displayName || action.settings.actionName || 'Piece Action',
                    valid: action.valid ?? false,
                    settings: {
                        pieceName: action.settings.pieceName,
                        pieceVersion: action.settings.pieceVersion,
                        actionName: action.settings.actionName,
                        input: action.settings.input || {},
                        propertySettings: action.settings.propertySettings || {},
                        ...(action.settings.errorHandlingOptions
                            ? { errorHandlingOptions: action.settings.errorHandlingOptions }
                            : {}),
                    },
                    ...(action.nextAction ? { nextAction: this.validateAndNormalizeAction(action.nextAction) } : {}),
                }

            case FlowActionType.LOOP_ON_ITEMS:
                if (!action.settings?.items) {
                    throw new ActivepiecesError({
                        code: ErrorCode.VALIDATION,
                        params: {
                            message: 'Loop action must have items in settings',
                        },
                    })
                }

                return {
                    name: actionName,
                    type: FlowActionType.LOOP_ON_ITEMS,
                    displayName: action.displayName || 'Loop on Items',
                    valid: action.valid ?? false,
                    settings: {
                        items: action.settings.items,
                    },
                    ...(action.firstLoopAction
                        ? { firstLoopAction: this.validateAndNormalizeAction(action.firstLoopAction) }
                        : {}),
                    ...(action.nextAction ? { nextAction: this.validateAndNormalizeAction(action.nextAction) } : {}),
                }

            case FlowActionType.ROUTER:
                // Router actions have branches in settings and children array for actions
                const branches = action.settings?.branches || []
                const normalizedBranches = branches.map((branch: any, index: number) => {
                    if (branch.branchType === 'FALLBACK') {
                        return {
                            branchType: 'FALLBACK' as const,
                            branchName: branch.branchName || `Branch ${index + 1}`,
                        }
                    }
                    return {
                        branchType: 'CONDITION' as const,
                        branchName: branch.branchName || `Branch ${index + 1}`,
                        conditions: branch.conditions || [],
                    }
                })

                // Children array contains actions for each branch (can be null for empty branches)
                const children = action.children || []
                const normalizedChildren = children.map((child: any) => {
                    if (child === null) {
                        return null
                    }
                    return this.validateAndNormalizeAction(child)
                })

                return {
                    name: actionName,
                    type: FlowActionType.ROUTER,
                    displayName: action.displayName || 'Router',
                    valid: action.valid ?? false,
                    settings: {
                        executionType: action.settings?.executionType || 'EXECUTE_FIRST_MATCH',
                        branches: normalizedBranches,
                    },
                    children: normalizedChildren,
                    ...(action.nextAction ? { nextAction: this.validateAndNormalizeAction(action.nextAction) } : {}),
                }

            default:
                throw new ActivepiecesError({
                    code: ErrorCode.VALIDATION,
                    params: {
                        message: `Unsupported action type: ${action.type}`,
                    },
                })
        }
    }
}

