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
}

