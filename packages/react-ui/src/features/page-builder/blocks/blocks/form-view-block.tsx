/**
 * Form View Block
 * 
 * Renders a public form view that allows users to submit data to a collection.
 * Uses the FormView system for configuration and public access.
 */

import React, { useState, useEffect } from 'react'
import { BlockInstance } from '../types'
import { formViewsApi, FormFieldConfig } from '@/features/collections/lib/collections-api'
import { useToast } from '@/components/ui/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Loader2, CheckCircle2 } from 'lucide-react'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'

export interface FormViewBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function FormViewBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: FormViewBlockProps): React.ReactElement {
    const { toast } = useToast()
    const [formData, setFormData] = useState<Record<string, any>>({})
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isSubmitted, setIsSubmitted] = useState(false)
    const [formConfig, setFormConfig] = useState<{
        id: string
        title?: string
        description?: string
        fields: FormFieldConfig[]
        submitButtonText?: string
        successMessage?: string
    } | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    // Get form token from block props
    const formToken = block.schema?.['x-component-props']?.formToken || ''

    // Load form configuration
    useEffect(() => {
        if (!formToken) {
            setFormConfig(null)
            return
        }

        setIsLoading(true)
        formViewsApi.getPublicForm(formToken)
            .then((config) => {
                setFormConfig(config)
                // Initialize form data with default values
                const initialData: Record<string, any> = {}
                config.fields.forEach((field) => {
                    if (field.defaultValue !== undefined) {
                        initialData[field.fieldName] = field.defaultValue
                    }
                })
                setFormData(initialData)
            })
            .catch((error) => {
                console.error('Failed to load form:', error)
                toast({
                    title: 'Error',
                    description: 'Failed to load form. Please check the form token.',
                    variant: 'destructive',
                })
            })
            .finally(() => {
                setIsLoading(false)
            })
    }, [formToken, toast])

    // Handle conditional visibility
    const isFieldVisible = (field: FormFieldConfig): boolean => {
        if (!field.conditionalVisibility) return field.visible

        const { fieldName: conditionField, operator, value } = field.conditionalVisibility
        const conditionValue = formData[conditionField]

        switch (operator) {
            case 'equals':
                return conditionValue === value
            case 'not_equals':
                return conditionValue !== value
            case 'contains':
                return String(conditionValue || '').includes(String(value))
            case 'not_contains':
                return !String(conditionValue || '').includes(String(value))
            case 'greater_than':
                return Number(conditionValue) > Number(value)
            case 'less_than':
                return Number(conditionValue) < Number(value)
            case 'is_empty':
                return !conditionValue || conditionValue === ''
            case 'is_not_empty':
                return !!conditionValue && conditionValue !== ''
            default:
                return field.visible
        }
    }

    // Validate field
    const validateField = (field: FormFieldConfig, value: any): string | null => {
        if (field.required && (value === undefined || value === null || value === '')) {
            return `${field.label || field.fieldName} is required`
        }

        if (value && field.validation) {
            const validation = field.validation

            if (validation.min !== undefined) {
                const numValue = Number(value)
                if (isNaN(numValue) || numValue < validation.min) {
                    return validation.customMessage || `${field.label || field.fieldName} must be at least ${validation.min}`
                }
            }

            if (validation.max !== undefined) {
                const numValue = Number(value)
                if (isNaN(numValue) || numValue > validation.max) {
                    return validation.customMessage || `${field.label || field.fieldName} must be at most ${validation.max}`
                }
            }

            if (validation.pattern && typeof value === 'string') {
                const regex = new RegExp(validation.pattern)
                if (!regex.test(value)) {
                    return validation.customMessage || `${field.label || field.fieldName} format is invalid`
                }
            }
        }

        return null
    }

    // Handle field change
    const handleFieldChange = (fieldName: string, value: any) => {
        setFormData((prev) => ({
            ...prev,
            [fieldName]: value,
        }))

        // Clear error for this field
        if (errors[fieldName]) {
            setErrors((prev) => {
                const newErrors = { ...prev }
                delete newErrors[fieldName]
                return newErrors
            })
        }
    }

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!formConfig || !formToken) return

        // Validate all fields
        const newErrors: Record<string, string> = {}
        formConfig.fields.forEach((field) => {
            if (!isFieldVisible(field)) return

            const value = formData[field.fieldName]
            const error = validateField(field, value)
            if (error) {
                newErrors[field.fieldName] = error
            }
        })

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)
            toast({
                title: 'Validation Error',
                description: 'Please fix the errors in the form',
                variant: 'destructive',
            })
            return
        }

        setIsSubmitting(true)
        setErrors({})

        try {
            const response = await formViewsApi.submitForm(formToken, formData)

            setIsSubmitted(true)
            toast({
                title: 'Success',
                description: response.message || 'Form submitted successfully!',
            })

            // Reset form after a delay
            setTimeout(() => {
                setFormData({})
                setIsSubmitted(false)
            }, 3000)

            // Redirect if configured
            if (response.redirectUrl) {
                setTimeout(() => {
                    window.location.href = response.redirectUrl!
                }, 2000)
            }
        } catch (error: any) {
            console.error('Form submission error:', error)
            
            if (error.response?.data?.errors) {
                const apiErrors: Record<string, string> = {}
                error.response.data.errors.forEach((err: string) => {
                    // Try to extract field name from error message
                    const match = err.match(/^(.+?)\s+is\s+required/)
                    if (match) {
                        const fieldName = match[1].toLowerCase().replace(/\s+/g, '')
                        apiErrors[fieldName] = err
                    } else {
                        // If we can't extract field, show as general error
                        if (!apiErrors._general) {
                            apiErrors._general = err
                        }
                    }
                })
                setErrors(apiErrors)
            }

            toast({
                title: 'Error',
                description: error.response?.data?.error || error.message || 'Failed to submit form',
                variant: 'destructive',
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    // Render field input
    const renderField = (field: FormFieldConfig) => {
        if (!isFieldVisible(field)) return null

        const fieldValue = formData[field.fieldName] ?? ''
        const fieldError = errors[field.fieldName]
        const fieldType = field.fieldName.toLowerCase()

        return (
            <div key={field.fieldName} className="space-y-2">
                <Label htmlFor={field.fieldName}>
                    {field.label || field.fieldName}
                    {field.required && <span className="text-destructive ml-1">*</span>}
                </Label>
                
                {fieldType.includes('email') ? (
                    <Input
                        id={field.fieldName}
                        type="email"
                        value={fieldValue}
                        onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                        placeholder={field.placeholder}
                        required={field.required}
                        disabled={isSubmitting || isSubmitted}
                    />
                ) : fieldType.includes('textarea') || fieldType.includes('text') && fieldType.includes('long') ? (
                    <Textarea
                        id={field.fieldName}
                        value={fieldValue}
                        onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                        placeholder={field.placeholder}
                        required={field.required}
                        disabled={isSubmitting || isSubmitted}
                        rows={4}
                    />
                ) : fieldType.includes('number') || fieldType.includes('integer') ? (
                    <Input
                        id={field.fieldName}
                        type="number"
                        value={fieldValue}
                        onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                        placeholder={field.placeholder}
                        required={field.required}
                        disabled={isSubmitting || isSubmitted}
                    />
                ) : fieldType.includes('date') ? (
                    <Input
                        id={field.fieldName}
                        type="date"
                        value={fieldValue}
                        onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                        placeholder={field.placeholder}
                        required={field.required}
                        disabled={isSubmitting || isSubmitted}
                    />
                ) : fieldType.includes('boolean') || fieldType.includes('checkbox') ? (
                    <Select
                        value={fieldValue ? 'true' : 'false'}
                        onValueChange={(value) => handleFieldChange(field.fieldName, value === 'true')}
                        disabled={isSubmitting || isSubmitted}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="true">Yes</SelectItem>
                            <SelectItem value="false">No</SelectItem>
                        </SelectContent>
                    </Select>
                ) : (
                    <Input
                        id={field.fieldName}
                        type="text"
                        value={fieldValue}
                        onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                        placeholder={field.placeholder}
                        required={field.required}
                        disabled={isSubmitting || isSubmitted}
                    />
                )}

                {field.helpText && (
                    <p className="text-xs text-muted-foreground">{field.helpText}</p>
                )}

                {fieldError && (
                    <p className="text-xs text-destructive">{fieldError}</p>
                )}
            </div>
        )
    }

    // Design mode (no token configured)
    if (!formToken) {
        return (
            <Card>
                <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">
                        {readonly ? (
                            'Form View Block - Configure form token in properties panel'
                        ) : (
                            'Form View Block - Add a form token in the properties panel to display a form'
                        )}
                    </div>
                </CardContent>
            </Card>
        )
    }

    // Loading state
    if (isLoading) {
        return (
            <Card>
                <CardContent className="flex items-center justify-center p-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className="ml-2">Loading form...</span>
                </CardContent>
            </Card>
        )
    }

    // Error state (form not found)
    if (!formConfig) {
        return (
            <Card>
                <CardContent className="p-4">
                    <div className="text-sm text-destructive">
                        Form not found. Please check the form token.
                    </div>
                </CardContent>
            </Card>
        )
    }

    // Success state
    if (isSubmitted) {
        return (
            <Card>
                <CardContent className="flex flex-col items-center justify-center p-8">
                    <CheckCircle2 className="h-12 w-12 text-green-500 mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Form Submitted Successfully!</h3>
                    <p className="text-sm text-muted-foreground text-center">
                        {formConfig.successMessage || 'Thank you for your submission.'}
                    </p>
                </CardContent>
            </Card>
        )
    }

    // Render form
    const visibleFields = formConfig.fields
        .filter(isFieldVisible)
        .sort((a, b) => a.order - b.order)

    return (
        <Card>
            <CardHeader>
                {formConfig.title && <CardTitle>{formConfig.title}</CardTitle>}
                {formConfig.description && <CardDescription>{formConfig.description}</CardDescription>}
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    {visibleFields.map(renderField)}

                    {errors._general && (
                        <div className="p-3 bg-destructive/10 border border-destructive rounded text-sm text-destructive">
                            {errors._general}
                        </div>
                    )}

                    <Button
                        type="submit"
                        disabled={isSubmitting || isSubmitted}
                        className="w-full"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Submitting...
                            </>
                        ) : (
                            formConfig.submitButtonText || 'Submit'
                        )}
                    </Button>
                </form>
            </CardContent>
        </Card>
    )
}

