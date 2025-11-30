/**
 * Page User Authentication Hooks
 * 
 * React Query hooks for page user authentication.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { pageAuthApi, type RegisterPageUserRequest, type SignInPageUserRequest, type VerifyEmailRequest, type ResendVerificationRequest, type MfaSetupRequest, type MfaVerifyAndEnableRequest, type MfaDisableRequest } from './page-auth-api'
import { useToast } from '@/components/ui/use-toast'

const PAGE_AUTH_QUERY_KEY = 'page-auth'

/**
 * Hook to get current authenticated page user
 */
export function usePageUser() {
    return useQuery({
        queryKey: [PAGE_AUTH_QUERY_KEY, 'me'],
        queryFn: async () => {
            const response = await pageAuthApi.getCurrentUser()
            return response.user
        },
        retry: false,
        staleTime: 5 * 60 * 1000, // 5 minutes
    })
}

/**
 * Hook to register a new page user
 */
export function useRegisterPageUser() {
    const queryClient = useQueryClient()
    const { toast } = useToast()

    return useMutation({
        mutationFn: (data: RegisterPageUserRequest) => pageAuthApi.register(data),
        onSuccess: (response) => {
            // Store token in localStorage (user can use it, but needs to verify email)
            localStorage.setItem('page_user_token', response.token)
            localStorage.setItem('page_user_platform_id', response.user.platformId)
            
            // Update query cache
            queryClient.setQueryData([PAGE_AUTH_QUERY_KEY, 'me'], response.user)
            
            toast({
                title: 'Registration successful',
                description: 'Please check your email for the verification code.',
            })
        },
        onError: (error: any) => {
            toast({
                title: 'Registration failed',
                description: error.response?.data?.error || 'Failed to register. Please try again.',
                variant: 'destructive',
            })
        },
    })
}

/**
 * Hook to sign in a page user
 */
export function useSignInPageUser() {
    const queryClient = useQueryClient()
    const { toast } = useToast()

    return useMutation({
        mutationFn: (data: SignInPageUserRequest) => pageAuthApi.signIn(data),
        onSuccess: (response) => {
            // If MFA is required and no token provided, don't store token yet
            if (response.requiresMfa && !response.token) {
                toast({
                    title: 'MFA Required',
                    description: 'Please enter your MFA code to complete sign in.',
                })
                return response
            }

            // Only store token if we have one (either no MFA or MFA was verified)
            if (response.token) {
                // Store token in localStorage
                localStorage.setItem('page_user_token', response.token)
                localStorage.setItem('page_user_platform_id', response.user.platformId)
                
                // Update query cache
                queryClient.setQueryData([PAGE_AUTH_QUERY_KEY, 'me'], response.user)
                
                toast({
                    title: 'Sign in successful',
                    description: 'Welcome back!',
                })
            }

            return response
        },
        onError: (error: any) => {
            toast({
                title: 'Sign in failed',
                description: error.response?.data?.error || 'Invalid email or password.',
                variant: 'destructive',
            })
        },
    })
}

/**
 * Hook to verify email
 */
export function useVerifyEmail() {
    const queryClient = useQueryClient()
    const { toast } = useToast()

    return useMutation({
        mutationFn: (data: VerifyEmailRequest) => pageAuthApi.verifyEmail(data),
        onSuccess: () => {
            // Invalidate user query to refresh verified status
            queryClient.invalidateQueries({ queryKey: [PAGE_AUTH_QUERY_KEY, 'me'] })
            
            toast({
                title: 'Email verified',
                description: 'Your email has been successfully verified.',
            })
        },
        onError: (error: any) => {
            toast({
                title: 'Verification failed',
                description: error.response?.data?.error || 'Invalid or expired verification code.',
                variant: 'destructive',
            })
        },
    })
}

/**
 * Hook to resend verification email
 */
export function useResendVerification() {
    const { toast } = useToast()

    return useMutation({
        mutationFn: (data: ResendVerificationRequest) => pageAuthApi.resendVerification(data),
        onSuccess: () => {
            toast({
                title: 'Verification email sent',
                description: 'Please check your email for the verification code.',
            })
        },
        onError: (error: any) => {
            toast({
                title: 'Failed to resend',
                description: error.response?.data?.error || 'Failed to resend verification email.',
                variant: 'destructive',
            })
        },
    })
}

/**
 * Hook to setup MFA
 */
export function useSetupMfa() {
    const { toast } = useToast()

    return useMutation({
        mutationFn: (data: MfaSetupRequest) => pageAuthApi.setupMfa(data),
        onError: (error: any) => {
            toast({
                title: 'MFA setup failed',
                description: error.response?.data?.error || 'Failed to setup MFA.',
                variant: 'destructive',
            })
        },
    })
}

/**
 * Hook to verify and enable MFA
 */
export function useVerifyAndEnableMfa() {
    const queryClient = useQueryClient()
    const { toast } = useToast()

    return useMutation({
        mutationFn: (data: MfaVerifyAndEnableRequest) => pageAuthApi.verifyAndEnableMfa(data),
        onSuccess: () => {
            // Invalidate user query to refresh MFA status
            queryClient.invalidateQueries({ queryKey: [PAGE_AUTH_QUERY_KEY, 'me'] })
            
            toast({
                title: 'MFA enabled',
                description: 'Multi-factor authentication has been successfully enabled.',
            })
        },
        onError: (error: any) => {
            toast({
                title: 'MFA verification failed',
                description: error.response?.data?.error || 'Invalid MFA token.',
                variant: 'destructive',
            })
        },
    })
}

/**
 * Hook to disable MFA
 */
export function useDisableMfa() {
    const queryClient = useQueryClient()
    const { toast } = useToast()

    return useMutation({
        mutationFn: (data: MfaDisableRequest) => pageAuthApi.disableMfa(data),
        onSuccess: () => {
            // Invalidate user query to refresh MFA status
            queryClient.invalidateQueries({ queryKey: [PAGE_AUTH_QUERY_KEY, 'me'] })
            
            toast({
                title: 'MFA disabled',
                description: 'Multi-factor authentication has been disabled.',
            })
        },
        onError: (error: any) => {
            toast({
                title: 'Failed to disable MFA',
                description: error.response?.data?.error || 'Failed to disable MFA. Please check your password.',
                variant: 'destructive',
            })
        },
    })
}

/**
 * Hook to sign out page user
 */
export function useSignOutPageUser() {
    const queryClient = useQueryClient()
    const { toast } = useToast()

    return useMutation({
        mutationFn: async () => {
            // Remove token from localStorage
            localStorage.removeItem('page_user_token')
            localStorage.removeItem('page_user_platform_id')
            
            // Clear query cache
            queryClient.removeQueries({ queryKey: [PAGE_AUTH_QUERY_KEY] })
        },
        onSuccess: () => {
            toast({
                title: 'Signed out',
                description: 'You have been successfully signed out.',
            })
        },
    })
}

