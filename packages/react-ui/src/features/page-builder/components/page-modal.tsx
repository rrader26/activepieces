/**
 * Page Modal Component
 * 
 * Displays a page in a modal dialog.
 * Used for opening details pages in a modal instead of navigating to a new page.
 */

import React from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { PageRenderer } from './page-renderer'
import type { PageDefinition } from '../lib/pages-api'

export interface PageModalProps {
    /**
     * Page to display in the modal
     */
    page: PageDefinition | null
    
    /**
     * Whether the modal is open
     */
    open: boolean
    
    /**
     * Callback when modal should close
     */
    onOpenChange: (open: boolean) => void
    
    /**
     * Optional record ID to pass to the page (for details pages)
     */
    recordId?: string
    
    /**
     * Modal size
     */
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-4xl',
    full: 'max-w-[95vw] max-h-[95vh]',
}

export function PageModal({
    page,
    open,
    onOpenChange,
    recordId,
    size = 'xl',
}: PageModalProps): React.ReactElement {
    if (!page) {
        return <></>
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent 
                className={sizeClasses[size]}
                showOverlay={true}
                withCloseButton={true}
            >
                <DialogHeader>
                    <DialogTitle>{page.title}</DialogTitle>
                    {page.description && (
                        <DialogDescription>{page.description}</DialogDescription>
                    )}
                </DialogHeader>
                <div className="max-h-[80vh] overflow-y-auto -mx-6 px-6">
                    <div className="py-4">
                        <PageRenderer 
                            page={page} 
                            readonly={true}
                            recordId={recordId}
                        />
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

