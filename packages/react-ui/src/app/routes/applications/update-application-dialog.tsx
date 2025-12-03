/**
 * Update Application Dialog
 * 
 * Dialog for updating an existing application.
 */

import { useMutation } from '@tanstack/react-query'
import { t } from 'i18next'
import { Loader2 } from 'lucide-react'
import { useState, useEffect } from 'react'

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/components/ui/use-toast'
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

interface UpdateApplicationDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    application: Application | null
    onSuccess: () => void
}

export function UpdateApplicationDialog({
    open,
    onOpenChange,
    application,
    onSuccess,
}: UpdateApplicationDialogProps) {
    const { toast } = useToast()
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [slug, setSlug] = useState('')
    const [active, setActive] = useState(true)

    const updateApplication = applicationHooks.useUpdateApplication()

    useEffect(() => {
        if (application) {
            setName(application.name)
            setDescription(application.description || '')
            setSlug(application.slug)
            setActive(application.active)
        }
    }, [application])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!application || !name.trim() || !slug.trim()) {
            toast({
                title: t('Error'),
                description: t('Name and slug are required'),
                variant: 'destructive',
            })
            return
        }

        try {
            await updateApplication.mutateAsync({
                id: application.id,
                data: {
                    name: name.trim(),
                    description: description.trim() || undefined,
                    slug: slug.trim(),
                    active,
                },
            })
            toast({
                title: t('Success'),
                description: t('Application updated successfully'),
            })
            onSuccess()
        } catch (error: any) {
            toast({
                title: t('Error'),
                description: error.response?.data?.error || error.message || t('Failed to update application'),
                variant: 'destructive',
            })
        }
    }

    if (!application) {
        return null
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('Update Application')}</DialogTitle>
                    <DialogDescription>
                        {t('Update application details and settings.')}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">{t('Name')} *</Label>
                        <Input
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={t('e.g., Customer Portal')}
                            required
                            disabled={updateApplication.isPending}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="slug">{t('Slug')} *</Label>
                        <Input
                            id="slug"
                            value={slug}
                            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                            placeholder={t('e.g., customer-portal')}
                            required
                            disabled={updateApplication.isPending}
                        />
                        <p className="text-xs text-muted-foreground">
                            {t('URL-friendly identifier (lowercase, hyphens only)')}
                        </p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="description">{t('Description')}</Label>
                        <Textarea
                            id="description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={t('Optional description of the application')}
                            rows={3}
                            disabled={updateApplication.isPending}
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <Label htmlFor="active">{t('Active')}</Label>
                        <Switch
                            id="active"
                            checked={active}
                            onCheckedChange={setActive}
                            disabled={updateApplication.isPending}
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={updateApplication.isPending}
                        >
                            {t('Cancel')}
                        </Button>
                        <Button type="submit" disabled={updateApplication.isPending}>
                            {updateApplication.isPending ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {t('Updating...')}
                                </>
                            ) : (
                                t('Update Application')
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

