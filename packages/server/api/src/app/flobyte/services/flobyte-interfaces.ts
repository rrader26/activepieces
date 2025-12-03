// Core Flobyte interfaces adapted for Activepieces

export interface IComponentNodes {
    [key: string]: any
}

export interface IComponentCredentials {
    [key: string]: any
}

export interface IReactFlowNode {
    id: string
    type: string
    position: { x: number; y: number }
    data: INodeData
}

export interface IReactFlowEdge {
    id: string
    source: string
    target: string
    sourceHandle?: string
    targetHandle?: string
    type?: string
}

export interface IReactFlowObject {
    nodes: IReactFlowNode[]
    edges: IReactFlowEdge[]
}

export interface INodeData {
    id: string
    name: string
    label: string
    type: string
    category: string
    description?: string
    inputs?: Record<string, any>
    inputAnchors?: any[]
    inputParams?: any[]
    outputs?: Record<string, any>
    outputAnchors?: any[]
    instance?: any
    [key: string]: any
}

export interface IncomingInput {
    question?: string
    history?: IMessage[]
    overrideConfig?: Record<string, any>
    streaming?: boolean
    uploads?: any[]
    vars?: Record<string, any>
    [key: string]: any
}

export interface IMessage {
    role: 'userMessage' | 'apiMessage'
    content: string
}

export interface IExecuteFlowParams {
    componentNodes: IComponentNodes
    incomingInput: IncomingInput
    chatflow: FlobyteFlow
    chatId?: string
    appDataSource: any
    signal?: AbortController
    [key: string]: any
}

export interface FlobyteFlow {
    id: string
    name: string
    projectId: string
    flowData: string
    deployed?: boolean
    isPublic?: boolean
    type?: string
    [key: string]: any
}

