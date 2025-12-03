/**
 * Application Context
 * 
 * Manages the currently selected application for filtering
 * flows, collections, pages, and other resources.
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { applicationHooks } from '@/hooks/application-hooks'

interface Application {
    id: string
    platformId: string
    projectId: string
    name: string
    description?: string
    slug: string
    active: boolean
    metadata?: Record<string, any>
    created: string
    updated: string
}

interface ApplicationContextType {
    selectedApplication: Application | null
    setSelectedApplication: (app: Application | null) => void
    applications: Application[]
    isLoading: boolean
    refetch: () => void
}

const ApplicationContext = createContext<ApplicationContextType | undefined>(undefined)

const STORAGE_KEY = 'activepieces_selected_application_id'

export function ApplicationProvider({ children }: { children: ReactNode }) {
    const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem(STORAGE_KEY)
        }
        return null
    })

    const { data: applicationsData, isLoading, error, refetch } = applicationHooks.useApplications({
        retry: false, // Don't retry on error (e.g., if table doesn't exist yet)
        // cursor and limit are not passed, so query key will be ['applications', undefined]
        // This matches the applications page query key for cache sharing
    })
    const applications = applicationsData?.data || []
    
    // Log for debugging
    useEffect(() => {
        if (error) {
            console.error('[ApplicationContext] Error fetching applications:', error)
        }
        if (applicationsData) {
            console.log('[ApplicationContext] Applications data:', applicationsData)
        }
        console.log('[ApplicationContext] Applications count:', applications.length)
        console.log('[ApplicationContext] Error state:', error)
        console.log('[ApplicationContext] Safe applications will be:', error && !applicationsData ? [] : applications)
    }, [error, applicationsData, applications.length])
    
    // If there's an error AND no data, use empty array
    // If there's data (even if there was a previous error), use the data
    const safeApplications = React.useMemo(() => {
        const result = (error && !applicationsData) ? [] : applications
        console.log('[ApplicationContext] Computing safeApplications:', {
            error: !!error,
            hasData: !!applicationsData,
            applicationsLength: applications.length,
            resultLength: result.length,
            result
        })
        return result
    }, [error, applicationsData, applications])

    // Find the selected application from the list
    const selectedApplication = React.useMemo(() => {
        const result = selectedApplicationId
            ? safeApplications.find(app => app.id === selectedApplicationId) || null
            : null
        console.log('[ApplicationContext] Computing selectedApplication:', {
            selectedApplicationId,
            safeApplicationsLength: safeApplications.length,
            found: !!result,
            resultName: result?.name
        })
        return result
    }, [selectedApplicationId, safeApplications])

    // Update localStorage when selection changes
    useEffect(() => {
        if (selectedApplicationId) {
            localStorage.setItem(STORAGE_KEY, selectedApplicationId)
        } else {
            localStorage.removeItem(STORAGE_KEY)
        }
    }, [selectedApplicationId])

    // Clear selection if application no longer exists
    useEffect(() => {
        if (selectedApplicationId && !selectedApplication) {
            setSelectedApplicationId(null)
        }
    }, [selectedApplicationId, selectedApplication])

    const setSelectedApplication = (app: Application | null) => {
        setSelectedApplicationId(app?.id || null)
    }

    // Memoize the context value to prevent unnecessary re-renders
    // But ensure it updates when the data changes
    const contextValue = React.useMemo(() => ({
        selectedApplication,
        setSelectedApplication,
        applications: safeApplications,
        isLoading: isLoading && !error, // Don't show loading if there's an error
        refetch: () => {
            refetch()
        },
    }), [selectedApplication, safeApplications, isLoading, error, refetch])

    // Debug log the context value
    React.useEffect(() => {
        console.log('[ApplicationContext] Context value applications:', contextValue.applications)
        console.log('[ApplicationContext] Context value applications count:', contextValue.applications.length)
    }, [contextValue.applications])

    return (
        <ApplicationContext.Provider value={contextValue}>
            {children}
        </ApplicationContext.Provider>
    )
}

export function useApplicationContext() {
    const context = useContext(ApplicationContext)
    if (context === undefined) {
        // Return a safe default instead of throwing
        // This allows the hook to be used outside the provider
        return {
            selectedApplication: null,
            setSelectedApplication: () => {},
            applications: [],
            isLoading: false,
            refetch: () => {},
        }
    }
    return context
}

