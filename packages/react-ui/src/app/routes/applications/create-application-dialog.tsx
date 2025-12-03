/**
 * Create Application Dialog
 * 
 * Dialog for creating a new application.
 */

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { t } from 'i18next'
import { Loader2 } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useApplicationContext } from '@/contexts/application-context'

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/use-toast'
import { applicationHooks } from '@/hooks/application-hooks'

interface CreateApplicationDialogProps {
    onSuccess: () => void
    children?: React.ReactNode
}

export function CreateApplicationDialog({
    onSuccess,
    children,
}: CreateApplicationDialogProps) {
    const { toast } = useToast()
    const [open, setOpen] = useState(false)
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [slug, setSlug] = useState('')
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false)

    const queryClient = useQueryClient()
    const { refetch: refetchApplications } = useApplicationContext()
    const createApplication = applicationHooks.useCreateApplication()

    // Auto-generate slug from name (only if slug hasn't been manually edited)
    useEffect(() => {
        if (name && !slugManuallyEdited) {
            const generatedSlug = name
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '')
            setSlug(generatedSlug)
        }
    }, [name, slugManuallyEdited])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim() || !slug.trim()) {
            toast({
                title: t('Error'),
                description: t('Name and slug are required'),
                variant: 'destructive',
            })
            return
        }

        try {
            await createApplication.mutateAsync({
                name: name.trim(),
                description: description.trim() || undefined,
                slug: slug.trim(),
            })
            // Explicitly refetch the applications list in the context
            await refetchApplications()
            toast({
                title: t('Success'),
                description: t('Application created successfully'),
            })
            setName('')
            setDescription('')
            setSlug('')
            setSlugManuallyEdited(false)
            setOpen(false)
            onSuccess()
        } catch (error: any) {
            toast({
                title: t('Error'),
                description: error.response?.data?.error || error.message || t('Failed to create application'),
                variant: 'destructive',
            })
        }
    }

    // Reset form when dialog opens
    useEffect(() => {
        if (open) {
            setName('')
            setDescription('')
            setSlug('')
            setSlugManuallyEdited(false)
        }
    }, [open])

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {children && <DialogTrigger asChild>{children}</DialogTrigger>}
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('Create Application')}</DialogTitle>
                    <DialogDescription>
                        {t(
                            'Create a new application to group pages, collections, flows, and users together.'
                        )}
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
                            disabled={createApplication.isPending}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="slug">{t('Slug')} *</Label>
                        <Input
                            id="slug"
                            value={slug}
                            onChange={(e) => {
                                setSlugManuallyEdited(true)
                                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))
                            }}
                            placeholder={t('e.g., customer-portal')}
                            required
                            disabled={createApplication.isPending}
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
                            disabled={createApplication.isPending}
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setOpen(false)}
                            disabled={createApplication.isPending}
                        >
                            {t('Cancel')}
                        </Button>
                        <Button type="submit" disabled={createApplication.isPending}>
                            {createApplication.isPending ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {t('Creating...')}
                                </>
                            ) : (
                                t('Create Application')
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

