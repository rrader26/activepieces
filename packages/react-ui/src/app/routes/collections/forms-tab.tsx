/**
 * Forms Tab Component
 * 
 * Displays and manages form views for a collection.
 */

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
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
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/components/ui/use-toast'
import { Plus, Trash2, Edit2, Copy, ExternalLink } from 'lucide-react'
import { useFormViews, useCreateFormView, useUpdateFormView, useDeleteFormView, useRegenerateFormViewToken } from '@/features/collections/lib/collections-hooks'
import { useApplicationContext } from '@/contexts/application-context'
import { CollectionDefinition, FormView, CreateFormViewRequest } from '@/features/collections/lib/collections-api'

export interface FormsTabProps {
    collectionName: string
    collectionData?: CollectionDefinition
}

export function FormsTab({ collectionName, collectionData }: FormsTabProps): React.ReactElement {
    const { selectedApplication } = useApplicationContext()
    const [showCreateForm, setShowCreateForm] = useState(false)
    const [showEditForm, setShowEditForm] = useState(false)
    const [editingForm, setEditingForm] = useState<FormView | null>(null)
    const [formData, setFormData] = useState<CreateFormViewRequest>({
        name: '',
        title: '',
        description: '',
        enabled: true,
        fields: [],
        submitButtonText: 'Submit',
        successMessage: 'Form submitted successfully!',
    })

    const { data: formViewsData, isLoading, refetch: refetchFormViews } = useFormViews(collectionName, selectedApplication?.id)
    const createFormView = useCreateFormView(collectionName, selectedApplication?.id)
    const updateFormView = useUpdateFormView(collectionName)
    const deleteFormView = useDeleteFormView(collectionName)
    const regenerateToken = useRegenerateFormViewToken(collectionName)

    const formViews = formViewsData?.formViews || []

    const handleCreateForm = async () => {
        try {
            // Initialize fields from collection fields
            const fields = (collectionData?.fields || []).map((field, index) => ({
                fieldName: field.name,
                visible: true,
                required: field.required || false,
                label: field.label || field.name,
                order: index,
            }))

            await createFormView.mutateAsync({
                ...formData,
                fields,
            })

            toast({
                title: 'Success',
                description: 'Form view created successfully',
            })

            setShowCreateForm(false)
            setFormData({
                name: '',
                title: '',
                description: '',
                enabled: true,
                fields: [],
                submitButtonText: 'Submit',
                successMessage: 'Form submitted successfully!',
            })
            await refetchFormViews()
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to create form view',
                variant: 'destructive',
            })
        }
    }

    const handleEditForm = (form: FormView) => {
        setEditingForm(form)
        setFormData({
            name: form.name,
            title: form.title,
            description: form.description,
            enabled: form.enabled,
            fields: form.fields,
            submitButtonText: form.submitButtonText,
            successMessage: form.successMessage,
            redirectUrl: form.redirectUrl,
        })
        setShowEditForm(true)
    }

    const handleUpdateForm = async () => {
        if (!editingForm) return

        try {
            await updateFormView.mutateAsync({
                formId: editingForm.id,
                data: formData,
            })

            toast({
                title: 'Success',
                description: 'Form view updated successfully',
            })

            setShowEditForm(false)
            setEditingForm(null)
            await refetchFormViews()
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to update form view',
                variant: 'destructive',
            })
        }
    }

    const handleDeleteForm = async (formId: string) => {
        if (!confirm('Are you sure you want to delete this form view?')) {
            return
        }

        try {
            await deleteFormView.mutateAsync(formId)
            toast({
                title: 'Success',
                description: 'Form view deleted successfully',
            })
            await refetchFormViews()
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete form view',
                variant: 'destructive',
            })
        }
    }

    const handleCopyToken = (token: string) => {
        navigator.clipboard.writeText(token)
        toast({
            title: 'Copied',
            description: 'Public token copied to clipboard',
        })
    }

    const handleRegenerateToken = async (formId: string) => {
        if (!confirm('Are you sure you want to regenerate the public token? The old token will no longer work.')) {
            return
        }

        try {
            await regenerateToken.mutateAsync(formId)
            toast({
                title: 'Success',
                description: 'Token regenerated successfully',
            })
            await refetchFormViews()
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to regenerate token',
                variant: 'destructive',
            })
        }
    }

    const getPublicFormUrl = (token: string) => {
        return `${window.location.origin}/api/v1/public/forms/${token}`
    }

    if (isLoading) {
        return <div className="flex items-center justify-center p-8">Loading forms...</div>
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="font-semibold">Form Views</h3>
                    <p className="text-sm text-muted-foreground">
                        Create public forms that allow users to submit data to this collection without authentication.
                    </p>
                </div>
                <Button onClick={() => setShowCreateForm(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Form
                </Button>
            </div>

            {formViews.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center p-8">
                        <p className="text-muted-foreground mb-4">No form views created yet.</p>
                        <Button onClick={() => setShowCreateForm(true)}>
                            <Plus className="mr-2 h-4 w-4" />
                            Create Your First Form
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Title</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Submissions</TableHead>
                            <TableHead>Public URL</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {formViews.map((form) => (
                            <TableRow key={form.id}>
                                <TableCell className="font-mono">{form.name}</TableCell>
                                <TableCell>{form.title || '-'}</TableCell>
                                <TableCell>
                                    <span className={`px-2 py-1 rounded text-xs ${form.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                        {form.enabled ? 'Enabled' : 'Disabled'}
                                    </span>
                                </TableCell>
                                <TableCell>{form.submissionCount || 0}</TableCell>
                                <TableCell>
                                    {form.publicToken ? (
                                        <div className="flex items-center gap-2">
                                            <code className="text-xs bg-muted px-2 py-1 rounded">
                                                {form.publicToken.substring(0, 16)}...
                                            </code>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleCopyToken(getPublicFormUrl(form.publicToken!))}
                                            >
                                                <Copy className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    ) : (
                                        '-'
                                    )}
                                </TableCell>
                                <TableCell>
                                    <div className="flex gap-1">
                                        {form.publicToken && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => window.open(getPublicFormUrl(form.publicToken!), '_blank')}
                                            >
                                                <ExternalLink className="h-4 w-4" />
                                            </Button>
                                        )}
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleEditForm(form)}
                                        >
                                            <Edit2 className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleDeleteForm(form.id)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            )}

            {/* Create Form Dialog */}
            <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Create Form View</DialogTitle>
                        <DialogDescription>
                            Create a public form that allows users to submit data to this collection.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="formName">Form Name *</Label>
                            <Input
                                id="formName"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="contact-form"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                                Unique identifier for this form (e.g., contact-form)
                            </p>
                        </div>
                        <div>
                            <Label htmlFor="formTitle">Form Title</Label>
                            <Input
                                id="formTitle"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                placeholder="Contact Us"
                            />
                        </div>
                        <div>
                            <Label htmlFor="formDescription">Description</Label>
                            <Textarea
                                id="formDescription"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Please fill out this form to contact us..."
                                rows={3}
                            />
                        </div>
                        <div>
                            <Label htmlFor="submitButtonText">Submit Button Text</Label>
                            <Input
                                id="submitButtonText"
                                value={formData.submitButtonText}
                                onChange={(e) => setFormData({ ...formData, submitButtonText: e.target.value })}
                                placeholder="Submit"
                            />
                        </div>
                        <div>
                            <Label htmlFor="successMessage">Success Message</Label>
                            <Textarea
                                id="successMessage"
                                value={formData.successMessage}
                                onChange={(e) => setFormData({ ...formData, successMessage: e.target.value })}
                                placeholder="Form submitted successfully!"
                                rows={2}
                            />
                        </div>
                        <div>
                            <Label htmlFor="redirectUrl">Redirect URL (optional)</Label>
                            <Input
                                id="redirectUrl"
                                value={formData.redirectUrl}
                                onChange={(e) => setFormData({ ...formData, redirectUrl: e.target.value })}
                                placeholder="https://example.com/thank-you"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                                URL to redirect users after successful submission
                            </p>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Switch
                                id="enabled"
                                checked={formData.enabled}
                                onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                            />
                            <Label htmlFor="enabled">Enabled</Label>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowCreateForm(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleCreateForm} disabled={!formData.name}>
                            Create Form
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Form Dialog */}
            <Dialog open={showEditForm} onOpenChange={setShowEditForm}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Edit Form View</DialogTitle>
                        <DialogDescription>
                            Update form view settings and field configurations.
                        </DialogDescription>
                    </DialogHeader>
                    {editingForm && (
                        <div className="space-y-4">
                            <div>
                                <Label>Form Name</Label>
                                <Input value={editingForm.name} disabled />
                                <p className="text-xs text-muted-foreground mt-1">
                                    Form name cannot be changed after creation
                                </p>
                            </div>
                            <div>
                                <Label htmlFor="editFormTitle">Form Title</Label>
                                <Input
                                    id="editFormTitle"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    placeholder="Contact Us"
                                />
                            </div>
                            <div>
                                <Label htmlFor="editFormDescription">Description</Label>
                                <Textarea
                                    id="editFormDescription"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Please fill out this form to contact us..."
                                    rows={3}
                                />
                            </div>
                            <div>
                                <Label htmlFor="editSubmitButtonText">Submit Button Text</Label>
                                <Input
                                    id="editSubmitButtonText"
                                    value={formData.submitButtonText}
                                    onChange={(e) => setFormData({ ...formData, submitButtonText: e.target.value })}
                                    placeholder="Submit"
                                />
                            </div>
                            <div>
                                <Label htmlFor="editSuccessMessage">Success Message</Label>
                                <Textarea
                                    id="editSuccessMessage"
                                    value={formData.successMessage}
                                    onChange={(e) => setFormData({ ...formData, successMessage: e.target.value })}
                                    placeholder="Form submitted successfully!"
                                    rows={2}
                                />
                            </div>
                            <div>
                                <Label htmlFor="editRedirectUrl">Redirect URL (optional)</Label>
                                <Input
                                    id="editRedirectUrl"
                                    value={formData.redirectUrl}
                                    onChange={(e) => setFormData({ ...formData, redirectUrl: e.target.value })}
                                    placeholder="https://example.com/thank-you"
                                />
                            </div>
                            <div className="flex items-center space-x-2">
                                <Switch
                                    id="editEnabled"
                                    checked={formData.enabled}
                                    onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                                />
                                <Label htmlFor="editEnabled">Enabled</Label>
                            </div>
                            {editingForm.publicToken && (
                                <div className="p-4 bg-muted rounded-lg">
                                    <Label>Public Token</Label>
                                    <div className="flex items-center gap-2 mt-2">
                                        <code className="flex-1 text-xs bg-background px-2 py-1 rounded">
                                            {editingForm.publicToken}
                                        </code>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleCopyToken(editingForm.publicToken!)}
                                        >
                                            <Copy className="h-3 w-3 mr-1" />
                                            Copy
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleRegenerateToken(editingForm.id)}
                                        >
                                            Regenerate
                                        </Button>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-2">
                                        Public URL: <code>{getPublicFormUrl(editingForm.publicToken)}</code>
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowEditForm(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleUpdateForm}>
                            Save Changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

