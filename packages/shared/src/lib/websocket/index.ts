import { Static, Type } from '@sinclair/typebox'

export enum WebsocketClientEvent {
    TEST_FLOW_RUN_STARTED = 'TEST_FLOW_RUN_STARTED',
    TEST_STEP_FINISHED = 'TEST_STEP_FINISHED',
    TEST_STEP_PROGRESS = 'TEST_STEP_PROGRESS',
    REFRESH_PIECE = 'REFRESH_PIECE',
    FLOW_RUN_PROGRESS = 'FLOW_RUN_PROGRESS',
    TODO_CHANGED = 'TODO_CHANGED',
    TODO_ACTIVITY_CHANGED = 'TODO_ACTIVITY_CHANGED',
    TODO_ACTIVITY_CREATED = 'TODO_ACTIVITY_CREATED',
    FLOBYTE_NODE_STARTED = 'FLOBYTE_NODE_STARTED',
    FLOBYTE_NODE_PROGRESS = 'FLOBYTE_NODE_PROGRESS',
    FLOBYTE_NODE_FINISHED = 'FLOBYTE_NODE_FINISHED',
    FLOBYTE_NODE_ERROR = 'FLOBYTE_NODE_ERROR',
    FLOBYTE_FLOW_STARTED = 'FLOBYTE_FLOW_STARTED',
    FLOBYTE_FLOW_FINISHED = 'FLOBYTE_FLOW_FINISHED',
}

export const TodoChanged = Type.Object({
    todoId: Type.String(),
})

export type TodoChanged = Static<typeof TodoChanged>


export const TodoActivityChanged = Type.Object({
    activityId: Type.String(),  
    todoId: Type.String(),
    content: Type.String(),

})

export type TodoActivityChanged = Static<typeof TodoActivityChanged>

export const TodoActivityCreated = Type.Object({
    todoId: Type.String(),
})

export type TodoActivityCreated = Static<typeof TodoActivityCreated>

export const FlobyteNodeExecutionUpdate = Type.Object({
    flowId: Type.String(),
    nodeId: Type.String(),
    nodeName: Type.String(),
    status: Type.Union([Type.Literal('running'), Type.Literal('success'), Type.Literal('error')]),
    output: Type.Optional(Type.Any()),
    error: Type.Optional(Type.String()),
    duration: Type.Optional(Type.Number()),
})

export type FlobyteNodeExecutionUpdate = Static<typeof FlobyteNodeExecutionUpdate>

export const FlobyteFlowExecutionUpdate = Type.Object({
    flowId: Type.String(),
    status: Type.Union([Type.Literal('started'), Type.Literal('finished'), Type.Literal('error')]),
    result: Type.Optional(Type.Any()),
    error: Type.Optional(Type.String()),
})

export type FlobyteFlowExecutionUpdate = Static<typeof FlobyteFlowExecutionUpdate>

export enum WebsocketServerEvent {
    TEST_FLOW_RUN = 'TEST_FLOW_RUN',
    CONNECT = 'CONNECT',
    FETCH_WORKER_SETTINGS = 'FETCH_WORKER_SETTINGS',
    DISCONNECT = 'DISCONNECT',
    WORKER_HEALTHCHECK = 'WORKER_HEALTHCHECK',
}
