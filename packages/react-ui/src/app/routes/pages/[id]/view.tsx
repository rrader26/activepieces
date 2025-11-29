/**
 * Page Viewer Route
 * 
 * Route for viewing a published or draft page.
 */

import React from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { usePage } from '@/features/page-builder/lib/pages-hooks'
import { PageRenderer } from '@/features/page-builder/components/page-renderer'
import { Loader2, ArrowLeft, Edit2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function PageViewRoute(): React.ReactElement {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const recordId = searchParams.get('recordId') || searchParams.get('id') // Get record ID from query parameter (support both 'recordId' and 'id' for backwards compatibility)
    const { data: pageData, isLoading } = usePage(id || null)
    
    if (isLoading || !id) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
        )
    }
    
    if (!pageData) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <h2 className="text-2xl font-bold mb-2">Page not found</h2>
                    <p className="text-muted-foreground mb-4">
                        The page you're looking for doesn't exist.
                    </p>
                    <Button onClick={() => navigate('/pages')}>
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back to Pages
                    </Button>
                </div>
            </div>
        )
    }
    
    return (
        <div className="min-h-screen">
            {/* Header with edit button */}
            <div className="border-b bg-background px-4 py-3 flex items-center justify-between sticky top-0 z-10">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/pages')}
                >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/pages/${id}/edit`)}
                >
                    <Edit2 className="w-4 h-4 mr-2" />
                    Edit
                </Button>
            </div>
            
            {/* Page Content */}
            <PageRenderer page={pageData} readonly recordId={recordId || undefined} />
        </div>
    )
}

