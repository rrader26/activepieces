/**
 * Form View Entity
 * 
 * Stores form view configurations for collections.
 * Forms allow public data entry without authentication.
 */

import { EntitySchema } from 'typeorm'
import {
    ApIdSchema,
    BaseColumnSchemaPart,
    JSONB_COLUMN_TYPE,
    TIMESTAMP_COLUMN_TYPE,
} from '../../database/database-common'

export interface FormView {
    id: string
    collectionName: string // Name of the collection this form submits to
    name: string // Form name/identifier
    title?: string // Form title displayed to users
    description?: string // Form description
    platformId: string // Platform ID for scoping
    applicationId?: string // Optional: Application ID
    projectId?: string // Optional: Project ID
    publicToken?: string // Public token for form access (no auth required)
    enabled: boolean // Whether form is enabled
    fields: FormFieldConfig[] // Field configurations (which fields to show, validation, etc.)
    submitButtonText?: string // Custom submit button text
    successMessage?: string // Message shown after successful submission
    redirectUrl?: string // URL to redirect after submission
    metadata?: Record<string, any> // Additional metadata
    submissionCount?: number // Number of submissions (for analytics)
    created: Date
    updated: Date
}

export interface FormFieldConfig {
    fieldName: string // Name of the field in the collection
    visible: boolean // Whether field is visible
    required: boolean // Whether field is required
    label?: string // Custom label (overrides field label)
    placeholder?: string // Placeholder text
    helpText?: string // Help text shown below field
    defaultValue?: any // Default value
    validation?: FormFieldValidation // Validation rules
    conditionalVisibility?: ConditionalVisibilityRule // Show/hide based on other fields
    order: number // Display order
}

export interface FormFieldValidation {
    min?: number // Minimum value/length
    max?: number // Maximum value/length
    pattern?: string // Regex pattern
    customMessage?: string // Custom validation error message
}

export interface ConditionalVisibilityRule {
    fieldName: string // Field to check
    operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty'
    value: any // Value to compare against
}

export const FormViewEntity = new EntitySchema<FormView>({
    name: 'form_view',
    columns: {
        ...BaseColumnSchemaPart,
        collectionName: {
            type: String,
            nullable: false,
        },
        name: {
            type: String,
            nullable: false,
        },
        title: {
            type: String,
            nullable: true,
        },
        description: {
            type: String,
            nullable: true,
        },
        platformId: {
            ...ApIdSchema,
            nullable: false,
        },
        applicationId: {
            ...ApIdSchema,
            nullable: true,
        },
        projectId: {
            ...ApIdSchema,
            nullable: true,
        },
        publicToken: {
            type: String,
            nullable: true,
            unique: true,
        },
        enabled: {
            type: Boolean,
            nullable: false,
            default: true,
        },
        fields: {
            type: JSONB_COLUMN_TYPE,
            nullable: false,
            default: [],
        },
        submitButtonText: {
            type: String,
            nullable: true,
        },
        successMessage: {
            type: String,
            nullable: true,
        },
        redirectUrl: {
            type: String,
            nullable: true,
        },
        metadata: {
            type: JSONB_COLUMN_TYPE,
            nullable: true,
        },
        submissionCount: {
            type: Number,
            nullable: true,
            default: 0,
        },
        created: {
            name: 'created',
            type: TIMESTAMP_COLUMN_TYPE,
            createDate: true,
        },
        updated: {
            name: 'updated',
            type: TIMESTAMP_COLUMN_TYPE,
            updateDate: true,
        },
    },
    indices: [
        {
            columns: ['platformId', 'collectionName', 'name'],
            unique: true,
        },
        {
            columns: ['platformId'],
        },
        {
            columns: ['publicToken'],
            unique: true,
            where: '"publicToken" IS NOT NULL',
        },
        {
            columns: ['collectionName'],
        },
    ],
})

