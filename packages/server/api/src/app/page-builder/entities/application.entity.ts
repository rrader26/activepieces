/**
 * Application Entity
 * 
 * Represents an application within a platform. Applications group together
 * pages, collections, flows, and page users for better organization and isolation.
 * 
 * Example: A platform might have:
 * - "Customer Portal" application
 * - "Admin Dashboard" application
 * - "Public Website" application
 * 
 * Each application has its own pages, collections, flows, and users.
 */

import { EntitySchema } from 'typeorm'
import { BaseColumnSchemaPart, ApIdSchema } from '../../database/database-common'

export interface Application {
    id: string
    created: Date
    updated: Date
    platformId: string // The platform that owns this application (for security/scoping)
    projectId: string // The project that owns this application (users work within projects)
    name: string // Application name (e.g., "Customer Portal")
    description?: string // Optional description
    slug: string // URL-friendly identifier (e.g., "customer-portal")
    active: boolean // Whether the application is active
    metadata?: Record<string, any> // Additional application data
}

export const ApplicationEntity = new EntitySchema<Application>({
    name: 'application',
    columns: {
        ...BaseColumnSchemaPart,
        platformId: {
            ...ApIdSchema,
            nullable: false,
        },
        projectId: {
            ...ApIdSchema,
            nullable: false,
        },
        name: {
            type: String,
            nullable: false,
        },
        description: {
            type: String,
            nullable: true,
        },
        slug: {
            type: String,
            nullable: false,
        },
        active: {
            type: Boolean,
            nullable: false,
            default: true,
        },
        metadata: {
            type: 'jsonb',
            nullable: true,
        },
    },
    indices: [
        {
            name: 'idx_application_project_id',
            columns: ['projectId'],
        },
        {
            name: 'idx_application_platform_id',
            columns: ['platformId'],
        },
        {
            name: 'idx_application_project_slug',
            columns: ['projectId', 'slug'],
            unique: true,
        },
    ],
})

