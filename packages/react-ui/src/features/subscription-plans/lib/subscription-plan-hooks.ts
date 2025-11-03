import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { subscriptionPlanApi, CreateSubscriptionPlanRequest, UpdateSubscriptionPlanRequest, SubscriptionPlan } from './subscription-plan-api'

export const subscriptionPlanHooks = {
    useGetAll: () => {
        return useQuery({
            queryKey: ['subscription-plans', 'all'],
            queryFn: subscriptionPlanApi.getAll,
        })
    },

    useGetActive: () => {
        return useQuery({
            queryKey: ['subscription-plans', 'active'],
            queryFn: subscriptionPlanApi.getActive,
        })
    },

    useGetById: (id: string | undefined) => {
        return useQuery({
            queryKey: ['subscription-plans', id],
            queryFn: () => subscriptionPlanApi.getById(id!),
            enabled: !!id,
        })
    },

    useCreate: () => {
        const queryClient = useQueryClient()
        return useMutation({
            mutationFn: subscriptionPlanApi.create,
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['subscription-plans'] })
            },
        })
    },

    useUpdate: () => {
        const queryClient = useQueryClient()
        return useMutation({
            mutationFn: subscriptionPlanApi.update,
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['subscription-plans'] })
            },
        })
    },

    useDelete: () => {
        const queryClient = useQueryClient()
        return useMutation({
            mutationFn: subscriptionPlanApi.delete,
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['subscription-plans'] })
            },
        })
    },
}

