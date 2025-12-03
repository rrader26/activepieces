/**
 * Page User Entity
 * 
 * Represents end users (clients) who can authenticate to access custom pages.
 * 
 * IMPORTANT: These users are COMPLETELY SEPARATE from platform admin users.
 * - Page users CANNOT login to the backend/admin system
 * - Page users can ONLY authenticate through /v1/pages/auth/* endpoints
 * - Page users can ONLY access custom pages (not flows, collections admin, etc.)
 * - Page users are scoped to a specific platformId
 */

import { EntitySchema } from 'typeorm'
import { BaseColumnSchemaPart } from '../../database/database-common'

export interface PageUser {
    id: string
    created: Date
    updated: Date
    email: string
    password: string // Hashed password
    firstName: string
    lastName: string
    platformId: string // The platform that owns this user
    applicationId?: string // Optional: Application ID for scoping users to a specific application
    verified: boolean // Email verification status
    active: boolean
    mfaEnabled: boolean // Whether MFA is enabled for this user
    mfaSecret?: string // TOTP secret (encrypted/hashed)
    emailVerificationToken?: string // Token for email verification
    emailVerificationTokenExpires?: Date // Expiration for verification token
    metadata?: Record<string, any> // Additional user data
}

export const PageUserEntity = new EntitySchema<PageUser>({
    name: 'page_user',
    columns: {
        ...BaseColumnSchemaPart,
        email: {
            type: String,
            nullable: false,
        },
        password: {
            type: String,
            nullable: false,
        },
        firstName: {
            type: String,
            nullable: false,
        },
        lastName: {
            type: String,
            nullable: false,
        },
        platformId: {
            type: String,
            nullable: false,
        },
        applicationId: {
            type: String,
            nullable: true,
        },
        verified: {
            type: Boolean,
            nullable: false,
            default: false,
        },
        active: {
            type: Boolean,
            nullable: false,
            default: true,
        },
        mfaEnabled: {
            type: Boolean,
            nullable: false,
            default: false,
        },
        mfaSecret: {
            type: String,
            nullable: true,
        },
        emailVerificationToken: {
            type: String,
            nullable: true,
        },
        emailVerificationTokenExpires: {
            type: Date,
            nullable: true,
        },
        metadata: {
            type: 'jsonb',
            nullable: true,
        },
    },
    indices: [
        {
            name: 'idx_page_user_platform_email',
            columns: ['platformId', 'email'],
            unique: true,
        },
        {
            name: 'idx_page_user_platform_id',
            columns: ['platformId'],
        },
    ],
})

