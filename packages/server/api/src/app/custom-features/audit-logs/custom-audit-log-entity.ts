import { EntitySchema } from 'typeorm'
import { BaseColumnSchemaPart, JSONB_COLUMN_TYPE } from '../../database/database-common'

export interface CustomAuditLog {
    id: string
    created: Date
    updated: Date
    action: string
    resource: string
    resourceId?: string
    userId?: string
    userEmail?: string
    projectId?: string
    projectDisplayName?: string
    platformId: string
    ip?: string
    userAgent?: string
    data: Record<string, any>
    metadata: Record<string, any>
}

export const CustomAuditLogEntity = new EntitySchema<CustomAuditLog>({
    name: 'custom_audit_logs',
    columns: {
        ...BaseColumnSchemaPart,
        action: {
            type: String,
            nullable: false,
        },
        resource: {
            type: String,
            nullable: false,
        },
        resourceId: {
            type: String,
            nullable: true,
        },
        userId: {
            type: String,
            nullable: true,
        },
        userEmail: {
            type: String,
            nullable: true,
        },
        projectId: {
            type: String,
            nullable: true,
        },
        projectDisplayName: {
            type: String,
            nullable: true,
        },
        platformId: {
            type: String,
            nullable: false,
        },
        ip: {
            type: String,
            nullable: true,
        },
        userAgent: {
            type: String,
            nullable: true,
        },
        data: {
            type: JSONB_COLUMN_TYPE,
            nullable: false,
            default: {},
        },
        metadata: {
            type: JSONB_COLUMN_TYPE,
            nullable: false,
            default: {},
        },
    },
    indices: [
        {
            name: 'idx_custom_audit_log_platformId',
            columns: ['platformId'],
        },
        {
            name: 'idx_custom_audit_log_projectId',
            columns: ['projectId'],
        },
        {
            name: 'idx_custom_audit_log_userId',
            columns: ['userId'],
        },
        {
            name: 'idx_custom_audit_log_action',
            columns: ['action'],
        },
        {
            name: 'idx_custom_audit_log_resource',
            columns: ['resource'],
        },
        {
            name: 'idx_custom_audit_log_created',
            columns: ['created'],
        },
        {
            name: 'idx_custom_audit_log_platform_action',
            columns: ['platformId', 'action'],
        },
        {
            name: 'idx_custom_audit_log_platform_project',
            columns: ['platformId', 'projectId'],
        },
        {
            name: 'idx_custom_audit_log_platform_user',
            columns: ['platformId', 'userId'],
        },
    ],
})
