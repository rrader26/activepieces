/**
 * Local type definitions to replace EE dependencies
 * These are minimal type definitions for types we need that come from @activepieces/ee-shared
 */

// Project types
export interface CreatePlatformProjectRequest {
  displayName: string
  notifyStatus?: any
}

// Plan types
export enum PlanName {
  FREE = 'FREE',
  PLUS = 'PLUS',
  BUSINESS = 'BUSINESS',
  ENTERPRISE = 'ENTERPRISE',
}

// Template types
export interface CreateFlowTemplateRequest {
  id?: string
  name: string
  description?: string
  template: any
  tags?: string[]
  blogUrl?: string
  type: 'PLATFORM' | 'PROJECT'
  metadata?: Record<string, unknown> | null
}

// Custom Domain types
export interface CustomDomain {
  id: string
  domain: string
  status: CustomDomainStatus
  platformId: string
  created: string
  updated: string
}

export enum CustomDomainStatus {
  ACTIVE = 'ACTIVE',
  PENDING = 'PENDING',
  FAILED = 'FAILED',
}

// Signing Key types
export interface SigningKey {
  id: string
  displayName: string
  platformId: string
  created: string
  updated: string
}

// Project Member types
export interface ProjectMemberWithUser {
  id: string
  userId: string
  projectId: string
  platformId: string
  created: string
  updated: string
  user?: {
    id: string
    email: string
    firstName: string
    lastName: string
  }
  projectRole?: {
    id: string
    name: string
  }
  project?: {
    id: string
    displayName: string
  }
}

// Audit Event types
export enum ApplicationEventName {
  FLOW_CREATED = 'flow.created',
  FLOW_UPDATED = 'flow.updated',
  FLOW_DELETED = 'flow.deleted',
  FLOW_RUN_STARTED = 'flow.run.started',
  FLOW_RUN_FINISHED = 'flow.run.finished',
  USER_SIGNED_UP = 'user.signed.up',
  USER_SIGNED_IN = 'user.signed.in',
  USER_PASSWORD_RESET = 'user.password.reset',
  USER_EMAIL_VERIFIED = 'user.email.verified',
  SIGNING_KEY_CREATED = 'signing.key.created',
  PROJECT_ROLE_CREATED = 'project.role.created',
  PROJECT_RELEASE_CREATED = 'project.release.created',
  CONNECTION_UPSERTED = 'connection.upserted',
  CONNECTION_DELETED = 'connection.deleted',
  FOLDER_CREATED = 'folder.created',
  FOLDER_UPDATED = 'folder.updated',
  FOLDER_DELETED = 'folder.deleted',
}

export interface ApplicationEvent {
  id: string
  created: string
  platformId: string
  projectId?: string
  userId?: string
  userEmail?: string
  action: string
  resource?: string
  resourceId?: string
  data?: {
    project?: {
      displayName?: string
      id?: string
    }
    [key: string]: unknown
  }
}

/**
 * Simple function to summarize audit events - returns formatted string
 * This replaces the EE version which may have more complex logic
 */
export function summarizeApplicationEvent(event: ApplicationEvent): string {
  const action = formatEventAction(event.action);
  const resource = event.resource ?? '';
  const resourceId = event.resourceId ?? '';
  
  if (resource && resourceId) {
    return `${action} ${resource} ${resourceId}`;
  } else if (resource) {
    return `${action} ${resource}`;
  } else {
    return action;
  }
}

function formatEventAction(action: string): string {
  return action
    .split('.')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Billing types
export type StripePlanName = PlanName.PLUS | PlanName.BUSINESS

export interface StartTrialParams {
  plan: StripePlanName
}

