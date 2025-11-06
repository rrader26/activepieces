import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { customFlowTemplateApi, CreateCustomFlowTemplateRequest, CustomFlowTemplate, ListCustomFlowTemplatesRequest } from './custom-flow-template-api'

export const customFlowTemplateHooks = {
    useGetTemplate: (templateId: string) => {
        return useQuery({
            queryKey: ['custom-flow-templates', templateId],
            queryFn: () => customFlowTemplateApi.getTemplate(templateId),
            enabled: !!templateId,
        })
    },

    useListTemplates: (request?: ListCustomFlowTemplatesRequest) => {
        return useQuery({
            queryKey: ['custom-flow-templates', 'list', request],
            queryFn: () => customFlowTemplateApi.list(request),
        })
    },

    useCreateTemplate: () => {
        const queryClient = useQueryClient()
        return useMutation({
            mutationFn: (request: CreateCustomFlowTemplateRequest) => customFlowTemplateApi.create(request),
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['custom-flow-templates'] })
            },
        })
    },

    useUpdateTemplate: () => {
        const queryClient = useQueryClient()
        return useMutation({
            mutationFn: ({ templateId, request }: { templateId: string; request: CreateCustomFlowTemplateRequest }) =>
                customFlowTemplateApi.update(templateId, request),
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['custom-flow-templates'] })
            },
        })
    },

    useDeleteTemplate: () => {
        const queryClient = useQueryClient()
        return useMutation({
            mutationFn: (templateId: string) => customFlowTemplateApi.delete(templateId),
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['custom-flow-templates'] })
            },
        })
    },
}

