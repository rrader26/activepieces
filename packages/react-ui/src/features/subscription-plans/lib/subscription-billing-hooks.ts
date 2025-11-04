import { useMutation, useQuery } from '@tanstack/react-query'
import { subscriptionBillingApi, CreateCheckoutSessionRequest, SubscriptionPlanPublic } from './subscription-billing-api'

export const subscriptionBillingHooks = {
    useGetPlans: () => {
        return useQuery({
            queryKey: ['subscription-plans', 'public'],
            queryFn: subscriptionBillingApi.getPlans,
        })
    },

    useCreateCheckout: () => {
        return useMutation({
            mutationFn: subscriptionBillingApi.createCheckoutSession,
        })
    },

    useCreatePortal: () => {
        return useMutation({
            mutationFn: subscriptionBillingApi.createPortalSession,
        })
    },

    useSyncSubscription: () => {
        return useMutation({
            mutationFn: subscriptionBillingApi.syncSubscription,
        })
    },

    useSyncCheckoutSession: () => {
        return useMutation({
            mutationFn: subscriptionBillingApi.syncCheckoutSession,
        })
    },
    useSyncFromPlan: () => {
        return useMutation({
            mutationFn: subscriptionBillingApi.syncFromPlan,
        })
    },
    useUpdatePlatformFeatures: () => {
        return useMutation({
            mutationFn: subscriptionBillingApi.updatePlatformFeatures,
        })
    },
}

