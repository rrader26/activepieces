import React, { useEffect, useMemo, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { Form } from '@/components/ui/form'
import { StepSettingsProvider } from '@/app/builder/step-settings/step-settings-context'
import { DynamicPropertiesProvider } from '@/app/builder/piece-properties/dynamic-properties-context'
import { AutoPropertiesFormComponent } from '@/app/builder/piece-properties/auto-properties-form'
import { ConnectionSelect } from '@/app/builder/step-settings/piece-settings/connection-select'
import { flagsHooks } from '@/hooks/flags-hooks'
import { ApFlagId } from '@activepieces/shared'
import { FlowActionType, FlowTriggerType, PieceAction, PieceTrigger, isNil } from '@activepieces/shared'
import { formUtils } from '@/features/pieces/lib/form-utils'
import { PieceMetadataModel } from '@activepieces/pieces-framework'

interface ActivepiecesNodeFormProps {
    nodeData: any
    pieceMetadata: PieceMetadataModel | null
    formData: Record<string, any>
    setFormData: (data: Record<string, any> | ((prev: Record<string, any>) => Record<string, any>)) => void
    isAction: boolean
    selectedActionName?: string
    selectedTriggerName?: string
    actionPropsWithoutAuth?: Record<string, any>
    triggerPropsWithoutAuth?: Record<string, any>
    flowId?: string
}

export const ActivepiecesNodeForm: React.FC<ActivepiecesNodeFormProps> = ({
    nodeData,
    pieceMetadata,
    formData,
    setFormData,
    isAction,
    selectedActionName,
    selectedTriggerName,
    actionPropsWithoutAuth,
    triggerPropsWithoutAuth,
    flowId,
}) => {
    // Create mock step
    const mockStep = useMemo(() => {
        if (isAction) {
            return {
                type: FlowActionType.PIECE,
                name: nodeData.name || 'action',
                displayName: nodeData.label || 'Action',
                valid: true,
                settings: {
                    pieceName: nodeData.pieceName || '',
                    pieceVersion: nodeData.pieceVersion || 'latest',
                    actionName: selectedActionName || '',
                    input: { ...formData },
                    inputUiInfo: {},
                    propertySettings: {},
                },
            } as PieceAction
        } else {
            return {
                type: FlowTriggerType.PIECE,
                name: nodeData.name || 'trigger',
                displayName: nodeData.label || 'Trigger',
                valid: true,
                settings: {
                    pieceName: nodeData.pieceName || '',
                    pieceVersion: nodeData.pieceVersion || 'latest',
                    triggerName: selectedTriggerName || '',
                    input: { ...formData },
                    inputUiInfo: {},
                    propertySettings: {},
                },
            } as PieceTrigger
        }
    }, [isAction, nodeData, selectedActionName, selectedTriggerName, formData])

    // Build default values - include existing formData (especially auth) in the mock step
    const defaultValues = useMemo(() => {
        const stepWithFormData = {
            ...mockStep,
            settings: {
                ...mockStep.settings,
                input: {
                    ...formData, // Include existing formData (including auth if it exists)
                    ...mockStep.settings.input,
                },
            },
        }
        return formUtils.buildPieceDefaultValue(stepWithFormData, pieceMetadata || undefined, true) as PieceAction | PieceTrigger
    }, [mockStep, pieceMetadata, formData])

    // Set up React Hook Form
    const form = useForm<PieceAction | PieceTrigger>({
        mode: 'onChange',
        defaultValues: defaultValues as any, // Type assertion needed due to complex union type
    })
    
    // Initialize form with existing formData (especially auth) on mount
    useEffect(() => {
        if (form && formData && Object.keys(formData).length > 0) {
            const currentInput = form.getValues('settings.input') || {}
            // Merge formData into current form value, preserving auth if it exists
            const mergedInput = {
                ...currentInput,
                ...formData,
                // Ensure auth is preserved if it exists in formData
                ...(formData.auth ? { auth: formData.auth } : {}),
            }
            form.setValue('settings.input', mergedInput as any, { shouldValidate: false })
        }
    }, []) // Only run on mount

    // Sync formData changes to form (only when formData changes externally, not from form)
    const formDataRef = useRef(formData)
    useEffect(() => {
        formDataRef.current = formData
    }, [formData])
    
    useEffect(() => {
        if (form && Object.keys(formData).length > 0) {
            const currentFormValue = form.getValues('settings.input')
            // Only update form if formData is different (to avoid circular updates)
            if (JSON.stringify(currentFormValue) !== JSON.stringify(formData)) {
                form.setValue('settings.input', formData as any, { shouldValidate: false })
            }
        }
    }, [formData, form])

    // Watch form changes and update formData (especially for auth field)
    const formValues = form.watch('settings.input')
    const formAuthValue = form.watch('settings.input.auth')
    useEffect(() => {
        if (formValues && typeof formValues === 'object') {
            // Always include auth value if it exists in form
            const updatedFormData = { ...formValues }
            if (formAuthValue !== undefined && formAuthValue !== null) {
                updatedFormData.auth = formAuthValue
            }
            // Only update if different to avoid circular updates
            if (JSON.stringify(formDataRef.current) !== JSON.stringify(updatedFormData)) {
                setFormData(updatedFormData)
            }
        }
    }, [formValues, formAuthValue, setFormData])

    // Get markdown variables
    const { data: webhookPrefixUrl } = flagsHooks.useFlag<string>(ApFlagId.WEBHOOK_URL_PREFIX)
    const { data: frontendUrl } = flagsHooks.useFlag<string>(ApFlagId.PUBLIC_URL)
    const markdownVariables = {
        webhookUrl: webhookPrefixUrl ? `${webhookPrefixUrl}/${flowId || 'flobyte'}` : '',
        formUrl: frontendUrl ? `${frontendUrl}forms/${flowId || 'flobyte'}` : '',
        chatUrl: frontendUrl ? `${frontendUrl}chats/${flowId || 'flobyte'}` : '',
    }

    // Determine if auth is needed
    const selectedAction = selectedActionName && pieceMetadata?.actions ? pieceMetadata.actions[selectedActionName] : undefined
    const selectedTrigger = selectedTriggerName && pieceMetadata?.triggers ? pieceMetadata.triggers[selectedTriggerName] : undefined
    const showAuthForAction = !isNil(selectedAction) && (selectedAction.requireAuth ?? true)
    const showAuthForTrigger = !isNil(selectedTrigger) && (selectedTrigger.requireAuth ?? true)
    const hasAuth = pieceMetadata?.auth !== undefined && pieceMetadata.auth !== null

    const propsToRender = isAction ? actionPropsWithoutAuth : triggerPropsWithoutAuth
    const showAuth = isAction ? (hasAuth && showAuthForAction) : (hasAuth && showAuthForTrigger)

    if (!pieceMetadata) {
        return null
    }

    return (
        <Form {...form}>
            <StepSettingsProvider selectedStep={mockStep} pieceModel={pieceMetadata}>
                <DynamicPropertiesProvider>
                    {/* Connection/Auth selector - uses Activepieces component */}
                    {showAuth && (
                        <ConnectionSelect
                            isTrigger={!isAction}
                            piece={pieceMetadata}
                            disabled={false}
                        />
                    )}

                    {/* Render properties using Activepieces AutoPropertiesFormComponent */}
                    {propsToRender && typeof propsToRender === 'object' && Object.keys(propsToRender).length > 0 && (
                        <AutoPropertiesFormComponent
                            key={isAction ? selectedActionName : selectedTriggerName}
                            prefixValue={'settings.input'}
                            props={propsToRender}
                            allowDynamicValues={true}
                            disabled={false}
                            useMentionTextInput={isAction}
                            markdownVariables={markdownVariables}
                            onValueChange={({ value, propertyName }) => {
                                setFormData((prev) => ({
                                    ...prev,
                                    [propertyName]: value,
                                }))
                            }}
                        />
                    )}
                </DynamicPropertiesProvider>
            </StepSettingsProvider>
        </Form>
    )
}

