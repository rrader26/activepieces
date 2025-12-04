// Custom Audit Event Types - Our own implementation
export enum CustomAuditEventName {
    // Authentication Events
    USER_SIGNED_IN = 'user.signed.in',
    USER_SIGNED_OUT = 'user.signed.out',
    USER_SIGNED_UP = 'user.signed.up',
    USER_PASSWORD_RESET = 'user.password.reset',
    USER_EMAIL_VERIFIED = 'user.email.verified',
    
    // Flow Events
    FLOW_CREATED = 'flow.created',
    FLOW_UPDATED = 'flow.updated',
    FLOW_DELETED = 'flow.deleted',
    FLOW_PUBLISHED = 'flow.published',
    FLOW_UNPUBLISHED = 'flow.unpublished',
    
    // Flow Run Events
    FLOW_RUN_STARTED = 'flow.run.started',
    FLOW_RUN_FINISHED = 'flow.run.finished',
    FLOW_RUN_FAILED = 'flow.run.failed',
    FLOW_RUN_RESUMED = 'flow.run.resumed',
    
    // Connection Events
    CONNECTION_CREATED = 'connection.created',
    CONNECTION_UPDATED = 'connection.updated',
    CONNECTION_DELETED = 'connection.deleted',
    
    // Folder Events
    FOLDER_CREATED = 'folder.created',
    FOLDER_UPDATED = 'folder.updated',
    FOLDER_DELETED = 'folder.deleted',
    
    // Project Events
    PROJECT_CREATED = 'project.created',
    PROJECT_UPDATED = 'project.updated',
    PROJECT_DELETED = 'project.deleted',
    
    // API Key Events
    API_KEY_CREATED = 'api.key.created',
    API_KEY_UPDATED = 'api.key.updated',
    API_KEY_DELETED = 'api.key.deleted',
    API_KEY_USED = 'api.key.used',
    
    // Branding Events
    BRANDING_CREATED = 'branding.created',
    BRANDING_UPDATED = 'branding.updated',
    BRANDING_DELETED = 'branding.deleted',
    
    // System Events
    SYSTEM_ERROR = 'system.error',
    SYSTEM_WARNING = 'system.warning',
    SYSTEM_INFO = 'system.info',
    
    // User Events
    USER_CREATED = 'user.created',
    USER_UPDATED = 'user.updated',
    USER_DELETED = 'user.deleted',
    USER_ROLE_CHANGED = 'user.role.changed',
    USER_SYSTEM_ROLE_CHANGED = 'user.system.role.changed',
    USER_STATUS_CHANGED = 'user.status.changed',
    
    // Flobyte Flow Events
    FLOBYTE_FLOW_CREATED = 'flobyte.flow.created',
    FLOBYTE_FLOW_UPDATED = 'flobyte.flow.updated',
    FLOBYTE_FLOW_DELETED = 'flobyte.flow.deleted',
    FLOBYTE_FLOW_PUBLISHED = 'flobyte.flow.published',
    FLOBYTE_FLOW_UNPUBLISHED = 'flobyte.flow.unpublished',
    FLOBYTE_FLOW_DEPLOYED = 'flobyte.flow.deployed',
    FLOBYTE_FLOW_UNDEPLOYED = 'flobyte.flow.undeployed',
    
    // Flobyte Flow Run Events
    FLOBYTE_FLOW_RUN_STARTED = 'flobyte.flow.run.started',
    FLOBYTE_FLOW_RUN_FINISHED = 'flobyte.flow.run.finished',
    FLOBYTE_FLOW_RUN_FAILED = 'flobyte.flow.run.failed',
    FLOBYTE_FLOW_RUN_DELETED = 'flobyte.flow.run.deleted',
}

export interface CustomAuditEventData {
    // Common fields
    resourceId?: string
    resourceName?: string
    oldValues?: Record<string, any>
    newValues?: Record<string, any>
    
    // User context
    userEmail?: string
    userName?: string
    
    // Project context
    projectName?: string
    
    // Additional context
    ip?: string
    userAgent?: string
    timestamp?: string
    
    // Custom data
    [key: string]: any
}

export interface CustomAuditEvent {
    action: CustomAuditEventName
    resource: string
    resourceId?: string
    data: CustomAuditEventData
    metadata?: Record<string, any>
}

export interface CustomAuditLogRequest {
    action: CustomAuditEventName
    resource: string
    resourceId?: string
    data: CustomAuditEventData
    metadata?: Record<string, any>
    userId?: string
    projectId?: string
    platformId: string
    ip?: string
    userAgent?: string
}

