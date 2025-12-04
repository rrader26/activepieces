import { t } from 'i18next'
import React from 'react'
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip'
import { FlobyteFlowState } from '../lib/flobyte-api'

type FlobyteFlowStateDotProps = {
    state: FlobyteFlowState
    publishedVersionId?: string | null
    flowId: string
}

const findFlowStateName = (
    state: FlobyteFlowState,
    publishedVersionId: string | undefined | null,
    flowId: string,
): 'Draft' | 'Published' => {
    if (state === FlobyteFlowState.DRAFT) {
        return 'Draft'
    }
    if (publishedVersionId === flowId) {
        return 'Published'
    }
    return 'Draft' // Fallback
}

export const FlobyteFlowStateDot = React.memo(({ state, publishedVersionId, flowId }: FlobyteFlowStateDotProps) => {
    const stateName = findFlowStateName(state, publishedVersionId, flowId)
    
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div className="size-10 flex justify-center items-center">
                    {stateName === 'Draft' && (
                        <span className="bg-warning size-1.5 rounded-full"></span>
                    )}
                    {stateName === 'Published' && (
                        <span className="bg-success size-1.5 rounded-full"></span>
                    )}
                </div>
            </TooltipTrigger>
            <TooltipContent>
                {stateName === 'Draft' && t('Draft')}
                {stateName === 'Published' && t('Published')}
            </TooltipContent>
        </Tooltip>
    )
})

FlobyteFlowStateDot.displayName = 'FlobyteFlowStateDot'

