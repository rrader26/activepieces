// Activepieces API Types
export interface Flow {
  id: string;
  displayName: string;
  description?: string;
  status: FlowStatus;
  version: FlowVersion;
  projectId: string;
  created: string;
  updated: string;
}

export interface FlowVersion {
  id: string;
  displayName: string;
  trigger: FlowTrigger;
  valid: boolean;
  state: FlowVersionState;
  created: string;
  updated: string;
}

export interface FlowTrigger {
  type: FlowTriggerType;
  settings: Record<string, any>;
  displayName: string;
}

export interface FlowExecution {
  id: string;
  flowId: string;
  flowVersionId: string;
  status: FlowRunStatus;
  logs: FlowRunLog[];
  startTime: string;
  finishTime?: string;
  duration?: number;
}

export interface FlowRunLog {
  id: string;
  message: string;
  level: LogLevel;
  created: string;
}

export interface Piece {
  name: string;
  displayName: string;
  description: string;
  version: string;
  logoUrl: string;
  categories: PieceCategory[];
  actions: PieceAction[];
  triggers: PieceTrigger[];
  auth?: PieceAuth;
}

export interface PieceAction {
  name: string;
  displayName: string;
  description: string;
  props: Record<string, any>;
  output: Record<string, any>;
}

export interface PieceTrigger {
  name: string;
  displayName: string;
  description: string;
  props: Record<string, any>;
  output: Record<string, any>;
}

export interface PieceAuth {
  type: string;
  required: boolean;
  props: Record<string, any>;
}

// Enums
export enum FlowStatus {
  ENABLED = 'ENABLED',
  DISABLED = 'DISABLED',
  DRAFT = 'DRAFT'
}

export enum FlowVersionState {
  DRAFT = 'DRAFT',
  LOCKED = 'LOCKED'
}

export enum FlowTriggerType {
  WEBHOOK = 'WEBHOOK',
  POLLING = 'POLLING',
  PIECE_TRIGGER = 'PIECE_TRIGGER'
}

export enum FlowRunStatus {
  RUNNING = 'RUNNING',
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED',
  PAUSED = 'PAUSED',
  STOPPED = 'STOPPED'
}

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR'
}

export enum PieceCategory {
  PRODUCTIVITY = 'PRODUCTIVITY',
  COMMUNICATION = 'COMMUNICATION',
  DEVELOPER_TOOLS = 'DEVELOPER_TOOLS',
  SALES_AND_CRM = 'SALES_AND_CRM',
  MARKETING = 'MARKETING',
  CONTENT_AND_FILES = 'CONTENT_AND_FILES',
  DATA = 'DATA',
  CORE = 'CORE',
  FLOW_CONTROL = 'FLOW_CONTROL',
  PAYMENT_PROCESSING = 'PAYMENT_PROCESSING'
}





