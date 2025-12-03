/**
 * Page Editor Route
 * 
 * Route for editing a page with the page builder.
 */

import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { usePage, useUpdatePage } from '@/features/page-builder/lib/pages-hooks'
import { PageBuilderEditor } from '@/features/page-builder/editor/page-builder-editor'
import { PageDefinition } from '@/features/page-builder/blocks/types'
import { Loader2, ArrowLeft, Save, Settings, Globe, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ResponsiveSettingsDialog } from '@/features/page-builder/editor/responsive-settings-dialog'

export function PageEditRoute(): React.ReactElement {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const { toast } = useToast()
    const { data: pageData, isLoading } = usePage(id || null)
    const updatePage = useUpdatePage()
    const [showUrlDialog, setShowUrlDialog] = useState(false)
    const [showResponsiveDialog, setShowResponsiveDialog] = useState(false)
    const [urlFormData, setUrlFormData] = useState({
        slug: '',
        url: '',
        customDomain: '',
        requiresAuth: false,
        showHeader: true,
    })
    
    // Initialize URL form data when page loads - MUST be before any conditional returns
    React.useEffect(() => {
        if (pageData) {
            const showHeaderValue = pageData.showHeader !== undefined && pageData.showHeader !== null 
                ? Boolean(pageData.showHeader) 
                : true
            console.log('Initializing URL form data from pageData:', {
                showHeader: showHeaderValue,
                rawValue: pageData.showHeader,
                type: typeof pageData.showHeader,
                fullPageData: pageData
            })
            setUrlFormData({
                slug: pageData.slug || '',
                url: pageData.url || '',
                customDomain: pageData.customDomain || '',
                requiresAuth: pageData.requiresAuth || false,
                showHeader: showHeaderValue,
            })
        }
    }, [pageData])
    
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
    
    // Convert API page definition to block page definition
    // Include responsive settings for the editor
    const blockPage: PageDefinition & { responsiveBreakpoints?: any } = {
        id: pageData.id,
        title: pageData.title,
        description: pageData.description,
        blocks: pageData.blocks || [],
        version: pageData.version,
        responsiveBreakpoints: pageData.responsiveBreakpoints,
    }
    
    // Convert API page definition to full PageDefinition for responsive settings
    const fullPageDefinition = {
        ...pageData,
        blocks: pageData.blocks || [],
    }
    
    const handleUrlSave = () => {
        if (!id) return
        
                    updatePage.mutate(
                        {
                            id,
                            data: {
                                slug: urlFormData.slug || undefined,
                                url: urlFormData.url || undefined,
                                customDomain: urlFormData.customDomain || undefined,
                                requiresAuth: urlFormData.requiresAuth,
                                showHeader: urlFormData.showHeader,
                            },
                        },
            {
                onSuccess: (updatedPage) => {
                    console.log('Page updated successfully - full response:', JSON.stringify(updatedPage, null, 2))
                    console.log('Page updated - showHeader value:', updatedPage?.showHeader, 'type:', typeof updatedPage?.showHeader)
                    // Update form data with the response to ensure it reflects the saved value
                    const showHeaderValue = updatedPage?.showHeader !== undefined && updatedPage?.showHeader !== null 
                        ? Boolean(updatedPage.showHeader) 
                        : true
                    console.log('Setting form data showHeader to:', showHeaderValue)
                    // Update form state immediately
                    setUrlFormData(prev => {
                        const newData = {
                            ...prev,
                            showHeader: showHeaderValue,
                        }
                        console.log('Updated form data:', newData)
                        return newData
                    })
                    toast({
                        title: 'URL settings updated',
                        description: 'Page URL and domain settings have been saved.',
                    })
                    setShowUrlDialog(false)
                },
                onError: (error) => {
                    console.error('Update URL error:', error)
                    toast({
                        title: 'Error',
                        description: 'Failed to update URL settings. Please try again.',
                        variant: 'destructive',
                    })
                },
            }
        )
    }
    
    const handlePageChange = (updatedPage: PageDefinition) => {
        // Page changes are handled by auto-save in the editor
    }
    
    const handleSave = () => {
        updatePage.mutate(
            {
                id: id,
                data: {
                    title: blockPage.title,
                    description: blockPage.description,
                    blocks: blockPage.blocks,
                    version: (blockPage.version || 1) + 1,
                },
            },
            {
                onSuccess: () => {
                    toast({
                        title: 'Page saved',
                        description: 'Your changes have been saved successfully.',
                    })
                },
                onError: (error) => {
                    console.error('Save error:', error)
                    toast({
                        title: 'Save failed',
                        description: 'Failed to save page. Please try again.',
                        variant: 'destructive',
                    })
                },
            }
        )
    }
    
    return (
        <div className="h-screen flex flex-col">
            {/* Header */}
            <div className="border-b bg-background px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate('/pages')}
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back
                    </Button>
                    <div>
                        <h1 className="text-lg font-semibold">{pageData.title}</h1>
                        {pageData.description && (
                            <p className="text-sm text-muted-foreground">{pageData.description}</p>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowResponsiveDialog(true)}
                    >
                        <Smartphone className="w-4 h-4 mr-2" />
                        Responsive
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowUrlDialog(true)}
                    >
                        <Globe className="w-4 h-4 mr-2" />
                        URL Settings
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSave}
                        disabled={updatePage.isPending}
                    >
                        {updatePage.isPending ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                            <Save className="w-4 h-4 mr-2" />
                        )}
                        Save
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/pages/${id}/view`)}
                    >
                        Preview
                    </Button>
                </div>
            </div>
            
            {/* Editor */}
            <div className="flex-1 overflow-hidden">
                <PageBuilderEditor
                    page={blockPage}
                    pageId={id}
                    autoSave={true}
                    autoSaveDelay={3000}
                    onPageChange={handlePageChange}
                />
            </div>
            
            {/* URL Settings Dialog */}
            <Dialog open={showUrlDialog} onOpenChange={setShowUrlDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>URL Settings</DialogTitle>
                        <DialogDescription>
                            Configure the URL and custom domain for this page
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="slug">Slug</Label>
                            <Input
                                id="slug"
                                value={urlFormData.slug}
                                onChange={(e) => setUrlFormData({ ...urlFormData, slug: e.target.value })}
                                placeholder="my-page"
                            />
                            <p className="text-xs text-muted-foreground">
                                URL-friendly identifier (auto-generated from title if not set)
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="url">URL Path</Label>
                            <Input
                                id="url"
                                value={urlFormData.url}
                                onChange={(e) => setUrlFormData({ ...urlFormData, url: e.target.value })}
                                placeholder="/pages/my-page"
                            />
                            <p className="text-xs text-muted-foreground">
                                Full URL path for the page (defaults to /pages/{'{slug}'})
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="customDomain">Custom Domain</Label>
                            <Input
                                id="customDomain"
                                value={urlFormData.customDomain}
                                onChange={(e) => {
                                    const value = e.target.value.trim().toLowerCase()
                                    setUrlFormData({ ...urlFormData, customDomain: value })
                                }}
                                placeholder="example.com or subdomain.example.com"
                            />
                            <p className="text-xs text-muted-foreground">
                                Optional custom domain for this page (e.g., app.example.com)
                            </p>
                            {urlFormData.customDomain && (
                                <div className="mt-2 p-3 border rounded-lg bg-muted/50">
                                    <p className="text-xs font-medium mb-2">DNS Configuration Required:</p>
                                    <div className="text-xs space-y-1 text-muted-foreground">
                                        <p>1. Add a CNAME record pointing to your Activepieces domain</p>
                                        <p className="font-mono bg-background px-2 py-1 rounded">
                                            {urlFormData.customDomain} → pages.activepieces.com
                                        </p>
                                        <p className="mt-2">2. Wait for DNS propagation (can take up to 48 hours)</p>
                                        <p>3. SSL certificate will be automatically provisioned</p>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="requiresAuth">Require Authentication</Label>
                                    <p className="text-xs text-muted-foreground">
                                        Require page users (end users) to log in to access this page. 
                                        Page users are separate from platform admin accounts.
                                    </p>
                                </div>
                                <Switch
                                    id="requiresAuth"
                                    checked={urlFormData.requiresAuth}
                                    onCheckedChange={(checked) => 
                                        setUrlFormData({ ...urlFormData, requiresAuth: checked })
                                    }
                                />
                            </div>
                            {urlFormData.requiresAuth && (
                                <div className="mt-2 p-3 border border-amber-500/50 rounded-lg bg-amber-500/10">
                                    <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-1">
                                        Authentication Required
                                    </p>
                                    <p className="text-xs text-amber-600 dark:text-amber-500">
                                        Only authenticated page users will be able to access this page. 
                                        You can add login/register blocks to allow users to authenticate.
                                    </p>
                                </div>
                            )}
                            
                            <div className="flex items-center justify-between pt-4 border-t">
                                <div className="space-y-0.5">
                                    <Label htmlFor="showHeader">Show Page Header</Label>
                                    <p className="text-xs text-muted-foreground">
                                        Display the page title and description at the top of the page
                                    </p>
                                </div>
                                <Switch
                                    id="showHeader"
                                    checked={urlFormData.showHeader}
                                    onCheckedChange={(checked) => 
                                        setUrlFormData({ ...urlFormData, showHeader: checked })
                                    }
                                />
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowUrlDialog(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleUrlSave}
                            disabled={updatePage.isPending}
                        >
                            {updatePage.isPending && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            Save
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            
            {/* Responsive Settings Dialog */}
            <ResponsiveSettingsDialog
                open={showResponsiveDialog}
                onOpenChange={setShowResponsiveDialog}
                page={fullPageDefinition}
                onSave={(settings) => {
                    if (!id) return
                    updatePage.mutate(
                        {
                            id,
                            data: settings,
                        },
                        {
                            onSuccess: () => {
                                toast({
                                    title: 'Responsive settings updated',
                                    description: 'Page responsive design settings have been saved.',
                                })
                            },
                            onError: (error) => {
                                console.error('Update responsive settings error:', error)
                                toast({
                                    title: 'Error',
                                    description: 'Failed to update responsive settings. Please try again.',
                                    variant: 'destructive',
                                })
                            },
                        }
                    )
                }}
            />
        </div>
    )
}

