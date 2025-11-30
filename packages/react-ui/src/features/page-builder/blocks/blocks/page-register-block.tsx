/**
 * Page Register Block
 * 
 * Block that displays a registration form for page users.
 */

import React from 'react'
import { BlockInstance } from '../types'
import { PageRegisterForm } from '../../components/page-register-form'
import { authenticationSession } from '@/lib/authentication-session'

export interface PageRegisterBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function PageRegisterBlock({
    block,
    readonly = false,
}: PageRegisterBlockProps): React.ReactElement {
    const platformId = authenticationSession.getPlatformId() || ''
    
    const showLoginLink = block.schema?.['x-component-props']?.showLoginLink !== false

    const handleSuccess = () => {
        // Reload page to reflect authenticated state
        window.location.reload()
    }

    if (readonly) {
        // In edit mode, show preview
        return (
            <div className="border-2 border-dashed border-muted-foreground/50 rounded-lg p-8">
                <div className="text-center text-muted-foreground">
                    <p className="font-medium">Register Block</p>
                    <p className="text-sm mt-1">Registration Form</p>
                </div>
            </div>
        )
    }

    return (
        <PageRegisterForm
            platformId={platformId}
            onSuccess={handleSuccess}
            showLoginLink={showLoginLink}
        />
    )
}

