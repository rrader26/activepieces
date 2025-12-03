/**
 * Page Definition Entity
 * 
 * Stores page definitions (from the page builder) in the database.
 */

import { EntitySchema } from 'typeorm'
import {
    ApIdSchema,
    BaseColumnSchemaPart,
    JSONB_COLUMN_TYPE,
    TIMESTAMP_COLUMN_TYPE,
} from '../../database/database-common'

export interface PageDefinition {
    id: string
    title: string
    description?: string
    slug?: string // URL-friendly identifier for the page
    url?: string // Full URL path for the page
    platformId: string // Platform ID for scoping pages
    applicationId?: string // Application ID for grouping pages within a platform
    projectId?: string // Optional project ID for project-specific pages
    blocks: any // BlockInstance[] stored as JSON
    metadata?: Record<string, any> // Additional metadata
    version?: number // Page version for version control
    published?: boolean // Whether page is published
    publishedAt?: Date // When page was published
    active?: boolean // Whether page is active/enabled
    isMaster?: boolean // Whether this is a master page with navigation
    navigationMenu?: NavigationMenuItem[] // Navigation menu items (for master pages)
    customDomain?: string // Custom domain for this page
    requiresAuth?: boolean // Whether this page requires authentication (page users only, not platform admins)
    showHeader?: boolean // Whether to show the page header (title and description) - defaults to true
    created: Date
    updated: Date
}

export interface NavigationMenuItem {
    pageId: string
    label: string
    order: number
    icon?: string
}

export const PageDefinitionEntity = new EntitySchema<PageDefinition>({
    name: 'page_definition',
    columns: {
        ...BaseColumnSchemaPart,
        title: {
            type: String,
            nullable: false,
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
        blocks: {
            type: JSONB_COLUMN_TYPE,
            nullable: false,
            default: [],
        },
        metadata: {
            type: JSONB_COLUMN_TYPE,
            nullable: true,
        },
        version: {
            type: Number,
            nullable: true,
            default: 1,
        },
        published: {
            type: Boolean,
            nullable: false,
            default: false,
        },
        publishedAt: {
            type: TIMESTAMP_COLUMN_TYPE,
            nullable: true,
        },
        active: {
            type: Boolean,
            nullable: true,
            default: true,
        },
        isMaster: {
            type: Boolean,
            nullable: true,
            default: false,
        },
        navigationMenu: {
            type: JSONB_COLUMN_TYPE,
            nullable: true,
        },
        slug: {
            type: String,
            nullable: true,
        },
        url: {
            type: String,
            nullable: true,
        },
        customDomain: {
            type: String,
            nullable: true,
        },
        requiresAuth: {
            type: Boolean,
            nullable: false,
            default: false,
        },
        showHeader: {
            type: Boolean,
            nullable: true,
            default: true,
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
            columns: ['platformId'],
        },
        {
            columns: ['projectId'],
        },
        {
            columns: ['platformId', 'title'],
        },
        {
            columns: ['published'],
        },
        {
            columns: ['platformId', 'slug'],
            unique: true,
        },
        {
            columns: ['platformId', 'url'],
            unique: true,
        },
    ],
})

