import { ActivepiecesError, apId, ErrorCode, FlowVersion, FlowTrigger, FlowTriggerType, PieceTrigger, isNil, PopulatedTriggerSource, TriggerSource, triggerCompatibility } from '@activepieces/shared'
import { AppSystemProp } from '@activepieces/server-shared'
import { FastifyBaseLogger } from 'fastify'
import { repoFactory } from '../../core/db/repo-factory'
import { flowVersionService } from '../../flows/flow-version/flow-version.service'
import { system } from '../../helper/system/system'
import { flowTriggerSideEffect } from './flow-trigger-side-effect'
import { TriggerSourceEntity } from './trigger-source-entity'
import { triggerUtils } from './trigger-utils'

export const triggerSourceRepo = repoFactory(TriggerSourceEntity)

export const triggerSourceService = (log: FastifyBaseLogger) => {
    return {
        async enable(params: EnableTriggerParams): Promise<TriggerSource | TriggerSource[]> {
            const { flowVersion, projectId, simulate } = params
            
            // Check if multiple triggers are enabled
            const multipleTriggersEnabled = system.getBoolean(AppSystemProp.MULTIPLE_TRIGGERS_ENABLED) ?? false
            const triggers = triggerCompatibility.getTriggers(flowVersion, multipleTriggersEnabled)
            
            // If multiple triggers enabled and we have more than one trigger, register all of them
            if (multipleTriggersEnabled && triggers.length > 1) {
                return this.enableMultipleTriggers({
                    flowVersion,
                    projectId,
                    simulate,
                    triggers,
                })
            }
            
            // Single trigger (backward compatible)
            const pieceTrigger = await triggerUtils(log).getPieceTriggerOrThrow({ flowVersion, projectId })
            await triggerSourceRepo().softDelete({
                flowId: flowVersion.flowId,
                projectId,
                simulate,
            })
            const triggerSourceWithouSchedule: Omit<TriggerSource, 'created' | 'updated' | 'schedule'> = {
                id: apId(),
                type: pieceTrigger.type,
                projectId,
                flowId: flowVersion.flowId,
                triggerName: pieceTrigger.name,
                flowVersionId: flowVersion.id,
                pieceName: flowVersion.trigger.settings.pieceName,
                pieceVersion: flowVersion.trigger.settings.pieceVersion,
                simulate,
            }
            const triggerSource = await triggerSourceRepo().save(triggerSourceWithouSchedule)
            const { scheduleOptions } = await flowTriggerSideEffect(log).enable({
                flowVersion,
                projectId,
                pieceName: flowVersion.trigger.settings.pieceName,
                pieceTrigger,
                simulate,
            })
            return triggerSourceRepo().save({
                ...triggerSource,
                schedule: scheduleOptions,
            })
        },
        
        async enableMultipleTriggers(params: EnableMultipleTriggersParams): Promise<TriggerSource[]> {
            const { flowVersion, projectId, simulate, triggers } = params
            
            // Delete all existing trigger sources for this flow
            await triggerSourceRepo().softDelete({
                flowId: flowVersion.flowId,
                projectId,
                simulate,
            })
            
            const triggerSources: TriggerSource[] = []
            
            // Register each trigger separately
            for (const trigger of triggers) {
                if (trigger.type !== FlowTriggerType.PIECE) {
                    continue // Only register piece triggers for now
                }
                
                const pieceTriggerSettings = (trigger as PieceTrigger).settings
                
                // Create a temporary flow version with just this trigger for registration
                const singleTriggerFlowVersion: FlowVersion = {
                    ...flowVersion,
                    trigger,
                }
                
                const pieceTrigger = await triggerUtils(log).getPieceTrigger({
                    flowVersion: singleTriggerFlowVersion,
                    projectId,
                })
                
                if (isNil(pieceTrigger)) {
                    log.warn(`Skipping trigger ${trigger.name} - piece trigger not found`)
                    continue
                }
                
                const triggerSourceWithoutSchedule: Omit<TriggerSource, 'created' | 'updated' | 'schedule'> = {
                    id: apId(),
                    type: pieceTrigger.type,
                    projectId,
                    flowId: flowVersion.flowId,
                    triggerName: pieceTrigger.name,
                    flowVersionId: flowVersion.id,
                    pieceName: pieceTriggerSettings.pieceName,
                    pieceVersion: pieceTriggerSettings.pieceVersion,
                    simulate,
                }
                
                const triggerSource = await triggerSourceRepo().save(triggerSourceWithoutSchedule)
                
                // Register the trigger (onEnable hook)
                const { scheduleOptions } = await flowTriggerSideEffect(log).enable({
                    flowVersion: singleTriggerFlowVersion,
                    projectId,
                    pieceName: pieceTriggerSettings.pieceName,
                    pieceTrigger,
                    simulate,
                })
                
                const savedTriggerSource = await triggerSourceRepo().save({
                    ...triggerSource,
                    schedule: scheduleOptions,
                })
                
                triggerSources.push(savedTriggerSource)
            }
            
            return triggerSources
        },
        async get(params: GetTriggerParams): Promise<TriggerSource | null> {
            const { projectId, id } = params
            return triggerSourceRepo().findOne({
                where: {
                    id,
                    projectId,
                },
            })
        },
        async getByFlowId(params: GetFlowIdParamsWithProjectId): Promise<TriggerSource | null> {
            const { flowId, simulate, projectId } = params
            return triggerSourceRepo().findOne({
                where: {
                    flowId,
                    simulate,
                    ...(projectId ? { projectId } : {}),
                },
            })
        },
        async getByFlowIdPopulated(params: GetByFlowIdParams): Promise<PopulatedTriggerSource | null> {
            const { flowId, simulate } = params
            return triggerSourceRepo().findOne({
                where: {
                    flowId,
                    simulate,
                },
                relations: {
                    flow: true,
                },
            })
        },
        async getOrThrow({ projectId, id }: GetTriggerParams): Promise<TriggerSource> {
            const triggerSource = await triggerSourceRepo().findOne({
                where: {
                    id,
                    projectId,
                },
            })
            if (isNil(triggerSource)) {
                throw new ActivepiecesError({
                    code: ErrorCode.ENTITY_NOT_FOUND,
                    params: {
                        entityType: 'trigger',
                        entityId: id,
                    },
                })
            }
            return triggerSource
        },
        async existsByFlowId(params: ExistsByFlowIdParams): Promise<boolean> {
            const { flowId, simulate } = params
            return triggerSourceRepo().existsBy({
                flowId,
                simulate,
            })
        },
        async disable(params: DisableTriggerParams): Promise<void> {
            const { projectId, flowId, simulate } = params
            
            // Check if multiple triggers are enabled
            const multipleTriggersEnabled = system.getBoolean(AppSystemProp.MULTIPLE_TRIGGERS_ENABLED) ?? false
            
            // Get all trigger sources for this flow
            // Note: Current DB schema has unique constraint on (flowId, simulate), 
            // so this will typically return 1 result. For multiple triggers, we'll need a DB migration.
            const triggerSources = await triggerSourceRepo().find({
                where: {
                    flowId,
                    projectId,
                    simulate,
                },
            })
            
            if (triggerSources.length === 0) {
                return
            }
            
            // Disable all trigger sources
            for (const triggerSource of triggerSources) {
                const flowVersion = await flowVersionService(log).getOneOrThrow(triggerSource.flowVersionId)
                
                // If multiple triggers enabled, find the specific trigger
                if (multipleTriggersEnabled) {
                    const triggers = triggerCompatibility.getTriggers(flowVersion, multipleTriggersEnabled)
                    const trigger = triggers.find(t => {
                        if (t.type !== FlowTriggerType.PIECE) return false
                        const pieceTrigger = t as PieceTrigger
                        return pieceTrigger.settings.pieceName === triggerSource.pieceName &&
                            pieceTrigger.settings.triggerName === triggerSource.triggerName
                    })
                    
                    if (trigger && trigger.type === FlowTriggerType.PIECE) {
                        const pieceTrigger = await triggerUtils(log).getPieceTriggerByName({
                            pieceName: triggerSource.pieceName,
                            pieceVersion: triggerSource.pieceVersion,
                            triggerName: triggerSource.triggerName,
                            projectId,
                        })
                        
                        if (!isNil(pieceTrigger)) {
                            // Create a temporary flow version with just this trigger for disable
                            const singleTriggerFlowVersion: FlowVersion = {
                                ...flowVersion,
                                trigger,
                            }
                            
                            await flowTriggerSideEffect(log).disable({
                                flowVersion: singleTriggerFlowVersion,
                                projectId,
                                pieceName: triggerSource.pieceName,
                                pieceTrigger,
                                simulate,
                                ignoreError: params.ignoreError,
                            })
                        }
                    }
                } else {
                    // Single trigger (backward compatible)
                    const pieceTrigger = await triggerUtils(log).getPieceTrigger({ flowVersion, projectId })
                    if (!isNil(pieceTrigger)) {
                        await flowTriggerSideEffect(log).disable({
                            flowVersion,
                            projectId,
                            pieceName: triggerSource.pieceName,
                            pieceTrigger,
                            simulate,
                            ignoreError: params.ignoreError,
                        })
                    }
                }
                
                await triggerSourceRepo().softDelete({
                    id: triggerSource.id,
                    projectId,
                })
            }
        },
    }
}

type ExistsByFlowIdParams = {
    flowId: string
    simulate: boolean
}

type GetByFlowIdParams = {
    flowId: string
    projectId?: string
    simulate: boolean
}

type GetFlowIdParamsWithProjectId = {
    flowId: string
    projectId: string
    simulate: boolean | undefined
}

type GetTriggerParams = {
    projectId: string
    id: string
}

type DisableTriggerParams = {
    projectId: string
    flowId: string
    simulate: boolean
    ignoreError: boolean
}

type EnableTriggerParams = {
    flowVersion: FlowVersion
    projectId: string
    simulate: boolean
}

type EnableMultipleTriggersParams = {
    flowVersion: FlowVersion
    projectId: string
    simulate: boolean
    triggers: FlowTrigger[]
}