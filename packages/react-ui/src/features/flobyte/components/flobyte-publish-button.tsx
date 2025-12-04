import { t } from 'i18next'
import { Button } from '@/components/ui/button'
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip'
import { usePublishFlobyteFlow, useUnpublishFlobyteFlow } from '../lib/flobyte-hooks'
import { FlobyteFlowState } from '../lib/flobyte-api'
import { useToast } from '@/components/ui/use-toast'

type FlobytePublishButtonProps = {
    flowId: string
    flowState: FlobyteFlowState
    publishedVersionId?: string | null
    isSaving?: boolean
    onPublish?: () => void
    onUnpublish?: () => void
}

export const FlobytePublishButton: React.FC<FlobytePublishButtonProps> = ({
    flowId,
    flowState,
    publishedVersionId,
    isSaving = false,
    onPublish,
    onUnpublish,
}) => {
    const { toast } = useToast()
    const publishFlow = usePublishFlobyteFlow()
    const unpublishFlow = useUnpublishFlobyteFlow()
    const isPublished = flowState === FlobyteFlowState.PUBLISHED && publishedVersionId === flowId

    const handlePublish = async () => {
        try {
            await publishFlow.mutateAsync(flowId)
            toast({
                title: t('Success'),
                description: t('Flow published successfully'),
            })
            onPublish?.()
        } catch (error: any) {
            toast({
                title: t('Error'),
                description: error.message || t('Failed to publish flow'),
                variant: 'destructive',
            })
        }
    }

    const handleUnpublish = async () => {
        try {
            await unpublishFlow.mutateAsync(flowId)
            toast({
                title: t('Success'),
                description: t('Flow unpublished successfully'),
            })
            onUnpublish?.()
        } catch (error: any) {
            toast({
                title: t('Error'),
                description: error.message || t('Failed to unpublish flow'),
                variant: 'destructive',
            })
        }
    }

    const isLoading = publishFlow.isPending || unpublishFlow.isPending || isSaving

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        size="sm"
                        loading={isLoading}
                        disabled={isLoading}
                        onClick={isPublished ? handleUnpublish : handlePublish}
                        variant={isPublished ? 'outline' : 'default'}
                    >
                        {isPublished ? t('Unpublish') : t('Publish')}
                    </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                    {isPublished
                        ? t('Unpublish this flow')
                        : t('Publish this flow to make it active')}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    )
}

