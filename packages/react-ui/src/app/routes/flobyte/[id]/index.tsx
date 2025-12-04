import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useFlobyteFlow, useUpdateFlobyteFlow, useCreateFlobyteFlow, useExecuteFlobyteFlow } from '@/features/flobyte/lib/flobyte-hooks'
import { Button } from '@/components/ui/button'
import { Save, ArrowLeft, Plus, Play, X, Loader2, CheckCircle2, XCircle } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
    ReactFlow,
    ReactFlowProvider,
    Node, 
    Edge, 
    addEdge, 
    useNodesState, 
    useEdgesState, 
    Background, 
    Controls, 
    MiniMap,
    Connection,
    BaseEdge,
    EdgeProps,
    getBezierPath,
    BackgroundVariant,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { NodePalette } from '@/features/flobyte/components/node-palette'
import { FlobyteNode } from '@/features/flobyte/components/flobyte-node'
import { FlobyteTriggerNode } from '@/features/flobyte/components/flobyte-trigger-node'
import { FlobyteEndNode } from '@/features/flobyte/components/flobyte-end-node'
import { FlobyteNodeSettings } from '@/features/flobyte/components/flobyte-node-settings'
import { FlobyteDataSelector } from '@/features/flobyte/components/flobyte-data-selector'
import { FlobyteMentionProvider, useFlobyteMentionContext } from '@/features/flobyte/contexts/flobyte-mention-context'
import { flobyteApi } from '@/features/flobyte/lib/flobyte-api'
import { apId, WebsocketClientEvent, FlobyteNodeExecutionUpdate, FlobyteFlowExecutionUpdate } from '@activepieces/shared'
import { useSocket } from '@/components/socket-provider'
import {
    ResizableHandle,
    ResizablePanel,
    ResizablePanelGroup,
} from '@/components/ui/resizable-panel'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { FlobyteFlowStateDot } from '@/features/flobyte/components/flobyte-flow-state-dot'
import { FlobytePublishButton } from '@/features/flobyte/components/flobyte-publish-button'
import { FlobyteFlowState } from '@/features/flobyte/lib/flobyte-api'
import { useTheme } from '@/components/theme-provider'
import EditableText from '@/components/ui/editable-text'
import { cn } from '@/lib/utils'

// Simple placeholder canvas - will be replaced with full Flobyte canvas later
const FlobyteCanvasPageContent = () => {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const isNew = id === 'new'
    const reactFlowWrapper = useRef<HTMLDivElement>(null)
    
    const { data: flow, isLoading } = useFlobyteFlow(isNew ? undefined : id)
    const updateFlow = useUpdateFlobyteFlow()
    const createFlow = useCreateFlobyteFlow()
    const executeFlow = useExecuteFlobyteFlow()
    
    const [isExecuting, setIsExecuting] = useState(false)
    const [executionResult, setExecutionResult] = useState<any>(null)
    
    const [name, setName] = useState('')
    const [isEditingFlowName, setIsEditingFlowName] = useState(false)
    const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
    const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
    const [showNodePalette, setShowNodePalette] = useState(true)
    const [reactFlowInstance, setReactFlowInstance] = useState<any>(null)
    const [configNodeId, setConfigNodeId] = useState<string | null>(null)
    const [configNodeData, setConfigNodeData] = useState<any>(null)
    const [rightPanelSize, setRightPanelSize] = useState(0)
    // Store test results for each node (nodeId -> test output)
    const [nodeTestResults, setNodeTestResults] = useState<Record<string, any>>({})
    
    // Execution state management
    const [nodeExecutionState, setNodeExecutionState] = useState<Record<string, {
        status: 'idle' | 'running' | 'success' | 'error'
        output?: any
        error?: string
        duration?: number
    }>>({})
    const [flowExecutionState, setFlowExecutionState] = useState<'idle' | 'running' | 'finished' | 'error'>('idle')
    const [selectedNodeForResults, setSelectedNodeForResults] = useState<string | null>(null)
    const [isDraggingHandle, setIsDraggingHandle] = useState(false)
    
    const socket = useSocket()
    const { theme } = useTheme()

    useEffect(() => {
        if (flow) {
            setName(flow.name)
            try {
                const flowData = JSON.parse(flow.flowData)
                if (flowData.nodes) setNodes(flowData.nodes)
                if (flowData.edges) setEdges(flowData.edges)
            } catch (e) {
                console.error('Error parsing flow data:', e)
            }
        } else if (isNew) {
            setName('')
            setNodes([])
            setEdges([])
        }
    }, [flow, isNew])

    // WebSocket listeners for execution updates
    useEffect(() => {
        if (!socket || !id || isNew) {
            console.log('[Flobyte] WebSocket setup skipped:', { hasSocket: !!socket, id, isNew })
            return
        }

        console.log('[Flobyte] Setting up WebSocket listeners for flow:', id, 'socket connected:', socket.connected)
        
        const handleNodeStarted = (update: FlobyteNodeExecutionUpdate) => {
            console.log('[Flobyte] Node started event:', update)
            if (update.flowId !== id) {
                console.log('[Flobyte] Flow ID mismatch, ignoring:', { eventFlowId: update.flowId, currentFlowId: id })
                return
            }
            console.log('[Flobyte] Updating node state to running:', update.nodeId)
            setNodeExecutionState((prev) => ({
                ...prev,
                [update.nodeId]: {
                    status: 'running',
                },
            }))
        }

        const handleNodeProgress = (update: FlobyteNodeExecutionUpdate) => {
            console.log('[Flobyte] Node progress event:', update)
            if (update.flowId !== id) return
            setNodeExecutionState((prev) => ({
                ...prev,
                [update.nodeId]: {
                    status: 'running',
                    output: update.output,
                },
            }))
        }

        const handleNodeFinished = (update: FlobyteNodeExecutionUpdate) => {
            console.log('[Flobyte] Node finished event:', update)
            if (update.flowId !== id) return
            console.log('[Flobyte] Updating node state to success:', update.nodeId)
            setNodeExecutionState((prev) => ({
                ...prev,
                [update.nodeId]: {
                    status: 'success',
                    output: update.output,
                    duration: update.duration,
                },
            }))
        }

        const handleNodeError = (update: FlobyteNodeExecutionUpdate) => {
            console.log('[Flobyte] Node error event:', update)
            if (update.flowId !== id) return
            setNodeExecutionState((prev) => ({
                ...prev,
                [update.nodeId]: {
                    status: 'error',
                    error: update.error,
                    duration: update.duration,
                },
            }))
        }

        const handleFlowStarted = (update: FlobyteFlowExecutionUpdate) => {
            console.log('[Flobyte] Flow started event:', update)
            if (update.flowId !== id) return
            console.log('[Flobyte] Flow started, resetting node states')
            setFlowExecutionState('running')
            setNodeExecutionState({})
        }

        const handleFlowFinished = (update: FlobyteFlowExecutionUpdate) => {
            console.log('[Flobyte] Flow finished event:', update)
            if (update.flowId !== id) return
            setFlowExecutionState('finished')
        }

        socket.on(WebsocketClientEvent.FLOBYTE_NODE_STARTED, handleNodeStarted)
        socket.on(WebsocketClientEvent.FLOBYTE_NODE_PROGRESS, handleNodeProgress)
        socket.on(WebsocketClientEvent.FLOBYTE_NODE_FINISHED, handleNodeFinished)
        socket.on(WebsocketClientEvent.FLOBYTE_NODE_ERROR, handleNodeError)
        socket.on(WebsocketClientEvent.FLOBYTE_FLOW_STARTED, handleFlowStarted)
        socket.on(WebsocketClientEvent.FLOBYTE_FLOW_FINISHED, handleFlowFinished)

        console.log('[Flobyte] WebSocket listeners registered')

        return () => {
            console.log('[Flobyte] Cleaning up WebSocket listeners')
            socket.off(WebsocketClientEvent.FLOBYTE_NODE_STARTED, handleNodeStarted)
            socket.off(WebsocketClientEvent.FLOBYTE_NODE_PROGRESS, handleNodeProgress)
            socket.off(WebsocketClientEvent.FLOBYTE_NODE_FINISHED, handleNodeFinished)
            socket.off(WebsocketClientEvent.FLOBYTE_NODE_ERROR, handleNodeError)
            socket.off(WebsocketClientEvent.FLOBYTE_FLOW_STARTED, handleFlowStarted)
            socket.off(WebsocketClientEvent.FLOBYTE_FLOW_FINISHED, handleFlowFinished)
        }
    }, [socket, id, isNew])

    const handleSave = async () => {
        const flowData = {
            nodes,
            edges,
        }

        if (isNew) {
            await createFlow.mutateAsync({
                name: name || 'Untitled Flow',
                flowData,
            })
            navigate('/flobyte')
        } else if (id) {
            await updateFlow.mutateAsync({
                id,
                request: {
                    name,
                    flowData,
                },
            })
        }
    }

    const handleExecute = async () => {
        if (!id || isNew) {
            return
        }

        setIsExecuting(true)
        setExecutionResult(null)
        setFlowExecutionState('running')
        setNodeExecutionState({}) // Reset node states

        try {
            console.log('[Flobyte] Starting execution for flow:', id)
            const result = await executeFlow.mutateAsync({
                id,
                request: {
                    question: 'Test execution',
                    streaming: false,
                    async: false, // Execute synchronously so we get immediate results
                },
            })
            
            console.log('[Flobyte] Execution result:', result)
            
            // Handle both async and sync responses
            if (result.success && result.message) {
                // Async response - job was queued
                console.log('[Flobyte] Job queued (async)')
                setExecutionResult({ message: result.message })
                setFlowExecutionState('running') // Keep as running since it's async
            } else if (result.result || result.body) {
                // Sync response - execution completed
                const executionResult = result.result || result.body
                console.log('[Flobyte] Execution completed:', executionResult)
                setExecutionResult(executionResult)
                setFlowExecutionState('finished')
            } else {
                // Direct result
                console.log('[Flobyte] Direct result:', result)
                setExecutionResult(result)
                setFlowExecutionState('finished')
            }
        } catch (error: any) {
            console.error('[Flobyte] Execution error:', error)
            console.error('[Flobyte] Error details:', {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status,
            })
            setExecutionResult({ error: error.message || error.response?.data?.error || 'Execution failed' })
            setFlowExecutionState('error')
        } finally {
            setIsExecuting(false)
        }
    }

    const onConnect = useCallback((params: Connection) => {
        // Use functional update to prevent unnecessary re-renders
        setEdges((eds) => {
            // Check if edge already exists to prevent duplicates
            const edgeExists = eds.some(
                (edge) => edge.source === params.source && 
                         edge.target === params.target &&
                         edge.sourceHandle === params.sourceHandle &&
                         edge.targetHandle === params.targetHandle
            )
            if (edgeExists) {
                return eds
            }
            return addEdge(params, eds)
        })
    }, [])

    const onDragOver = useCallback((event: React.DragEvent) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
    }, [])

    const onDrop = useCallback(
        (event: React.DragEvent) => {
            event.preventDefault()
            
            const reactFlowBounds = reactFlowWrapper.current?.getBoundingClientRect()
            if (!reactFlowBounds || !reactFlowInstance) return

            const nodeDataStr = event.dataTransfer.getData('application/reactflow')
            if (!nodeDataStr) return

            try {
                const nodeData = JSON.parse(nodeDataStr)

                const position = reactFlowInstance.screenToFlowPosition({
                    x: event.clientX - reactFlowBounds.left,
                    y: event.clientY - reactFlowBounds.top,
                })

                // Determine icon URL
                let iconUrl = nodeData.icon || ''
                if (iconUrl && !iconUrl.startsWith('http') && !iconUrl.startsWith('data:')) {
                    iconUrl = `/api/v1/flobyte/nodes/${nodeData.name}/icon`
                }
                
                const newNode: Node = {
                    id: apId(),
                    type: 'flobyteNode',
                    position,
                    data: {
                        name: nodeData.name,
                        label: nodeData.displayName || nodeData.name,
                        description: nodeData.description,
                        category: nodeData.category,
                        icon: iconUrl,
                        inputAnchors: [],
                        outputAnchors: [],
                        inputs: {},
                    },
                }

                setNodes((nds) => nds.concat(newNode))
            } catch (error) {
                console.error('Error adding node:', error)
            }
        },
        [setNodes, reactFlowInstance]
    )

    const handleNodeSelect = useCallback(async (node: any) => {
        // Calculate position based on last added node (rightmost node, excluding trigger)
        let position = { x: 250, y: 250 } // Default position
        
        if (reactFlowInstance && nodes.length > 0) {
            // Find the rightmost node (excluding trigger nodes)
            const nonTriggerNodes = nodes.filter(n => n.type !== 'flobyteTrigger')
            
            if (nonTriggerNodes.length > 0) {
                // Find the rightmost node
                const rightmostNode = nonTriggerNodes.reduce((rightmost, current) => {
                    return (current.position.x > rightmost.position.x) ? current : rightmost
                }, nonTriggerNodes[0])
                
                // Position new node to the right of the rightmost node
                position = {
                    x: rightmostNode.position.x + 300, // 300px offset to the right
                    y: rightmostNode.position.y, // Same Y position
                }
            } else {
                // Only trigger node exists, position to the right of it
                const triggerNode = nodes.find(n => n.type === 'flobyteTrigger')
                if (triggerNode) {
                    position = {
                        x: triggerNode.position.x + 300,
                        y: triggerNode.position.y,
                    }
                } else {
                    // Fallback to viewport center
                    const viewport = reactFlowInstance.getViewport()
                    position = viewport ? { x: viewport.x + 250, y: viewport.y + 250 } : { x: 250, y: 250 }
                }
            }
        } else if (reactFlowInstance) {
            // No nodes exist, use viewport center
            const viewport = reactFlowInstance.getViewport()
            position = viewport ? { x: viewport.x + 250, y: viewport.y + 250 } : { x: 250, y: 250 }
        }

        // Handle special nodes (trigger and end)
        if (node.name === 'trigger') {
            const newNode: Node = {
                id: apId(),
                type: 'flobyteTrigger',
                position,
                data: {
                    name: 'trigger',
                    label: 'Trigger',
                    description: 'Start point for the flow',
                },
            }
            setNodes((nds) => nds.concat(newNode))
            return
        }

        if (node.name === 'end') {
            const newNode: Node = {
                id: apId(),
                type: 'flobyteEnd',
                position,
                data: {
                    name: 'end',
                    label: 'End',
                },
            }
            setNodes((nds) => nds.concat(newNode))
            return
        }

        // Handle ActivePieces triggers and actions
        if (node.source === 'activepieces' || node.pieceName) {
            // Extract pieceName and pieceVersion if not directly provided
            let pieceName = node.pieceName
            let pieceVersion = node.pieceVersion
            let actionName = node.actionName
            
            // If name starts with 'ap-', extract piece name from it
            if (!pieceName && node.name && node.name.startsWith('ap-')) {
                pieceName = node.name.replace(/^ap-/, '')
            }
            
            // Determine if this is an action or trigger
            // Actions have actions array (even if actionName not selected yet)
            // Triggers have triggers array or triggerName
            const hasActions = node.actions && Array.isArray(node.actions) && node.actions.length > 0
            const hasTriggers = node.triggers && Array.isArray(node.triggers) && node.triggers.length > 0
            const isAction = hasActions || !!actionName || !!node.actionName
            const isTrigger = hasTriggers || !!node.triggerName
            
            const newNode: Node = {
                id: apId(),
                type: 'flobyteNode', // Use flobyteNode type but mark as ActivePieces
                position,
                data: {
                    name: node.name || `ap-${pieceName}`,
                    label: node.displayName || node.name || pieceName,
                    description: node.description || '',
                    category: node.category || 'ActivePieces',
                    icon: node.icon || '',
                    source: 'activepieces',
                    pieceName: pieceName,
                    pieceVersion: pieceVersion || 'latest',
                    // For triggers: store all trigger variants for selection in config
                    triggers: node.triggers || [],
                    triggerName: node.triggerName || (node.triggers && node.triggers.length === 1 ? node.triggers[0].name : undefined),
                    // For actions: store all action variants for selection in config (bundled like triggers)
                    actions: node.actions || [],
                    actionName: actionName || node.actionName || (node.actions && node.actions.length === 1 ? node.actions[0].name : undefined),
                    inputAnchors: isAction ? [{ name: 'input', label: 'Input', type: 'string' }] : [], // Actions have inputs
                    outputAnchors: [{ name: 'output', label: 'Output', type: 'string' }], // Both triggers and actions have outputs
                    inputs: {},
                },
            }
            setNodes((nds) => nds.concat(newNode))
            return
        }

        // Handle regular Flobyte nodes
        try {
            // Fetch full node details
            const fullNode = await flobyteApi.getNode(node.name)
            
            // Determine icon URL
            let iconUrl = fullNode.icon || node.icon || ''
            if (iconUrl && !iconUrl.startsWith('http') && !iconUrl.startsWith('data:')) {
                iconUrl = `/api/v1/flobyte/nodes/${fullNode.name}/icon`
            }
            
            // Add node to canvas at center position
            const newNode: Node = {
                id: apId(),
                type: 'flobyteNode',
                position,
                data: {
                    name: fullNode.name,
                    label: fullNode.displayName || fullNode.name,
                    description: fullNode.description,
                    category: fullNode.category,
                    icon: iconUrl,
                    inputAnchors: fullNode.inputAnchors || [],
                    outputAnchors: fullNode.outputAnchors || [],
                    inputParams: fullNode.inputParams || [],
                    outputParams: fullNode.outputParams || [],
                    inputs: {},
                },
            }

            setNodes((nds) => nds.concat(newNode))
        } catch (error) {
            console.error('Error fetching node details:', error)
            // Fallback to basic node if fetch fails
            let iconUrl = node.icon || ''
            if (iconUrl && !iconUrl.startsWith('http') && !iconUrl.startsWith('data:')) {
                iconUrl = `/api/v1/flobyte/nodes/${node.name}/icon`
            }
            
            const newNode: Node = {
                id: apId(),
                type: 'flobyteNode',
                position,
                data: {
                    name: node.name,
                    label: node.displayName || node.name,
                    description: node.description,
                    category: node.category,
                    icon: iconUrl,
                    inputAnchors: [],
                    outputAnchors: [],
                    inputs: {},
                },
            }
            setNodes((nds) => nds.concat(newNode))
        }
    }, [setNodes, reactFlowInstance, nodes])

    const handleNodeDelete = useCallback((nodeId: string) => {
        setNodes((nds) => nds.filter((node) => node.id !== nodeId))
        // Also remove edges connected to this node
        setEdges((eds) => eds.filter((edge) => edge.source !== nodeId && edge.target !== nodeId))
    }, [])

    const handleNodeConfigure = useCallback((nodeId: string) => {
        setNodes((nds) => {
            const node = nds.find((n) => n.id === nodeId)
            if (node) {
                console.log('[FlobyteCanvas] Configuring node:', {
                    nodeId,
                    nodeName: node.data?.name,
                    nodeData: node.data,
                })
                setConfigNodeData(node.data)
                setConfigNodeId(nodeId)
                setRightPanelSize(30) // Open side panel to 30% width
            }
            return nds // Return unchanged to prevent re-render
        })
    }, [])

    const handleNodeConfigSave = useCallback((nodeId: string, inputs: any) => {
        setNodes((nds) =>
            nds.map((node) =>
                node.id === nodeId
                    ? {
                          ...node,
                          data: {
                              ...node.data,
                              inputs,
                          },
                      }
                    : node
            )
        )
        setConfigNodeId(null)
        setConfigNodeData(null)
        setRightPanelSize(0) // Close side panel
    }, [setNodes])

    const handleCloseConfig = useCallback(() => {
        setConfigNodeId(null)
        setConfigNodeData(null)
        setSelectedNodeForResults(null)
        setRightPanelSize(0)
    }, [])

    const handleEdgesDelete = useCallback((edgesToDelete: Edge[]) => {
        setEdges((eds) => 
            eds.filter((edge) => 
                !edgesToDelete.some((e) => e.id === edge.id)
            )
        )
    }, [])

    const handleEdgeClick = useCallback((event: React.MouseEvent, edge: Edge) => {
        // Select edge on click (for deletion with Delete key)
        setEdges((eds) =>
            eds.map((e) => ({
                ...e,
                selected: e.id === edge.id,
            }))
        )
    }, [])

    // Store callbacks in a ref to avoid recreating nodeTypes
    const callbacksRef = useRef({ handleNodeDelete, handleNodeConfigure })
    useEffect(() => {
        callbacksRef.current = { handleNodeDelete, handleNodeConfigure }
    }, [handleNodeDelete, handleNodeConfigure])

    const nodeTypes = useMemo(() => {
        // Create wrapper components that use refs for callbacks to prevent re-renders
        const FlobyteNodeWrapper = React.memo((props: any) => {
            const executionState = nodeExecutionState[props.id] || { status: 'idle' }
            return (
                <FlobyteNode
                    {...props}
                    onDelete={callbacksRef.current.handleNodeDelete}
                    onConfigure={callbacksRef.current.handleNodeConfigure}
                    executionState={executionState}
                    onNodeClick={() => {
                        if (executionState.status !== 'idle') {
                            setSelectedNodeForResults(props.id)
                            setRightPanelSize(30) // Open side panel to 30% width
                            setConfigNodeId(null) // Close config panel if open
                            setConfigNodeData(null)
                        }
                    }}
                />
            )
        })
        const FlobyteTriggerNodeWrapper = React.memo((props: any) => {
            const executionState = nodeExecutionState[props.id] || { status: 'idle' }
            return (
                <FlobyteTriggerNode
                    {...props}
                    onDelete={callbacksRef.current.handleNodeDelete}
                    onConfigure={callbacksRef.current.handleNodeConfigure}
                    executionState={executionState}
                    onNodeClick={() => {
                        if (executionState.status !== 'idle') {
                            setSelectedNodeForResults(props.id)
                            setRightPanelSize(30) // Open side panel to 30% width
                            setConfigNodeId(null) // Close config panel if open
                            setConfigNodeData(null)
                        }
                    }}
                />
            )
        })
        const FlobyteEndNodeWrapper = React.memo((props: any) => {
            const executionState = nodeExecutionState[props.id] || { status: 'idle' }
            return (
                <FlobyteEndNode
                    {...props}
                    onDelete={callbacksRef.current.handleNodeDelete}
                    executionState={executionState}
                />
            )
        })
        return {
            flobyteNode: FlobyteNodeWrapper,
            flobyteTrigger: FlobyteTriggerNodeWrapper,
            flobyteEnd: FlobyteEndNodeWrapper,
        }
    }, [nodeExecutionState])

    // Custom edge component with delete button and data flow animation
    // Define inside useMemo to have access to current nodeExecutionState
    const edgeTypes = useMemo(() => {
        const FlobyteEdge = React.memo(({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, style = {}, markerEnd, selected, source, target }: EdgeProps) => {
            const [edgePath, labelX, labelY] = getBezierPath({
                sourceX,
                sourceY,
                sourcePosition,
                targetX,
                targetY,
                targetPosition,
            })

            const [isHovered, setIsHovered] = useState(false)
            
            // Check if source node has executed successfully (data is flowing)
            const sourceNodeState = nodeExecutionState[source] || { status: 'idle' }
            const isDataFlowing = sourceNodeState.status === 'success' || sourceNodeState.status === 'running'
            const edgeColor = isDataFlowing 
                ? (sourceNodeState.status === 'success' ? '#10b981' : '#3b82f6') // green for success, blue for running
                : (selected ? '#3b82f6' : '#b1b1b7')

            const handleDelete = useCallback((e: React.MouseEvent) => {
                e.stopPropagation()
                setEdges((eds) => eds.filter((edge) => edge.id !== id))
            }, [id, setEdges])

            return (
                <g
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseLeave={() => setIsHovered(false)}
                >
                    <BaseEdge
                        id={id}
                        path={edgePath}
                        markerEnd={markerEnd}
                        style={{
                            ...style,
                            strokeWidth: selected ? 3 : (isDataFlowing ? 2.5 : 2),
                            stroke: edgeColor,
                            strokeDasharray: isDataFlowing && sourceNodeState.status === 'running' ? '5,5' : undefined,
                        }}
                    />
                    {/* Animated dot for data flow */}
                    {isDataFlowing && (
                        <circle r="3" fill={edgeColor} opacity="0.8">
                            <animateMotion
                                dur="1s"
                                repeatCount="indefinite"
                                path={edgePath}
                            />
                        </circle>
                    )}
                    {/* Delete button appears on hover or when selected */}
                    {(isHovered || selected) && (
                        <foreignObject
                            x={labelX - 10}
                            y={labelY - 10}
                            width={20}
                            height={20}
                            className="pointer-events-none"
                        >
                            <div className="pointer-events-auto">
                                <Button
                                    variant="destructive"
                                    size="icon"
                                    className="h-6 w-6 rounded-full shadow-md"
                                    onClick={handleDelete}
                                    onMouseDown={(e) => e.stopPropagation()}
                                >
                                    <X className="h-3 w-3" />
                                </Button>
                            </div>
                        </foreignObject>
                    )}
                </g>
            )
        })
        FlobyteEdge.displayName = 'FlobyteEdge'
        
        return {
            default: FlobyteEdge,
        }
    }, [nodeExecutionState, setEdges])

    if (isLoading && !isNew) {
        return <div className="p-8">Loading flow...</div>
    }

    return (
        <div className="flex h-screen w-full flex-col relative overflow-hidden">
            {/* Header - Match Activepieces style */}
            <div className="border-b select-none z-50 flex-shrink-0">
                <div className="relative items-center flex h-[55px] w-full p-4">
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => navigate('/flobyte')}>
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowNodePalette(!showNodePalette)}
                            className="h-8 w-8 p-0"
                        >
                            <Plus className="h-4 w-4" />
                        </Button>
                        <div className="flex items-center gap-2">
                            <EditableText
                                value={name || 'Untitled Flow'}
                                onValueChange={(newName: string) => setName(newName)}
                                readonly={false}
                                isEditing={isEditingFlowName}
                                setIsEditing={setIsEditingFlowName}
                                className="text-lg font-semibold hover:cursor-text"
                                tooltipContent="Edit flow name"
                            />
                        </div>
                    </div>
                    <div className="flex items-center gap-2 ml-auto">
                        {!isNew && flow && (
                            <>
                                <FlobyteFlowStateDot
                                    state={flow.state || FlobyteFlowState.DRAFT}
                                    publishedVersionId={flow.publishedVersionId}
                                    flowId={flow.id}
                                />
                                <FlobytePublishButton
                                    flowId={flow.id}
                                    flowState={flow.state || FlobyteFlowState.DRAFT}
                                    publishedVersionId={flow.publishedVersionId}
                                    isSaving={updateFlow.isPending || createFlow.isPending}
                                    onPublish={() => {
                                        // Refetch flow after publish
                                        // The hook will invalidate queries automatically
                                    }}
                                />
                            </>
                        )}
                        {!isNew && id && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleExecute}
                                disabled={isExecuting}
                            >
                                <Play className="h-4 w-4 mr-2" />
                                {isExecuting ? 'Executing...' : 'Run'}
                            </Button>
                        )}
                        <Button size="sm" onClick={handleSave}>
                            <Save className="h-4 w-4 mr-2" />
                            Save
                        </Button>
                    </div>
                </div>
            </div>

            {/* Main Content - ResizablePanelGroup like Activepieces */}
            <ResizablePanelGroup direction="horizontal" className="flex-1 min-h-0 overflow-hidden">
                {/* Left Sidebar - Node Palette */}
                <ResizablePanel
                    id="flobyte-left-sidebar"
                    defaultSize={showNodePalette ? 20 : 0}
                    minSize={0}
                    maxSize={40}
                    order={1}
                    className={cn('min-w-0 bg-background z-20 border-r', {
                        'min-w-[max(20vw,300px)]': showNodePalette,
                    })}
                >
                    {showNodePalette && (
                        <div className="w-full h-full flex flex-col overflow-hidden">
                            <NodePalette
                                onNodeSelect={handleNodeSelect}
                                isOpen={showNodePalette}
                                onClose={() => setShowNodePalette(false)}
                            />
                        </div>
                    )}
                </ResizablePanel>

                <ResizableHandle
                    disabled={!showNodePalette}
                    withHandle={showNodePalette}
                    onDragging={setIsDraggingHandle}
                    className={cn({
                        'bg-transparent': !showNodePalette,
                    })}
                />

                {/* Middle Panel - Canvas */}
                <ResizablePanel defaultSize={100 - (showNodePalette ? 20 : 0) - rightPanelSize} minSize={40} order={2} id="flobyte-canvas" className="min-h-0">
                    <div className="relative h-full w-full overflow-hidden" ref={reactFlowWrapper}>
                        <ReactFlowProvider>
                            <ReactFlow
                                nodes={nodes}
                                edges={edges}
                                onNodesChange={onNodesChange}
                                onEdgesChange={onEdgesChange}
                                onConnect={onConnect}
                                onEdgesDelete={handleEdgesDelete}
                                onEdgeClick={handleEdgeClick}
                                onDrop={onDrop}
                                onDragOver={onDragOver}
                                onInit={(instance) => {
                                    setReactFlowInstance(instance)
                                    // Set initial zoom to 0.5 (zoomed out)
                                    instance.setViewport({ x: 0, y: 0, zoom: 0.5 })
                                }}
                                nodeTypes={nodeTypes}
                                edgeTypes={edgeTypes}
                                defaultViewport={{ x: 0, y: 0, zoom: 0.5 }}
                                minZoom={0.1}
                                maxZoom={2}
                                fitView={false}
                                deleteKeyCode="Delete"
                                multiSelectionKeyCode="Shift"
                            >
                                <Background
                                    gap={30}
                                    size={4}
                                    variant={BackgroundVariant.Dots}
                                    bgColor={theme === 'dark' ? '#1a1e23' : '#ffffff'}
                                    color={theme === 'dark' ? 'rgba(77, 77, 77, 0.45)' : '#F2F2F2'}
                                />
                                <Controls />
                                <MiniMap />
                            </ReactFlow>
                        </ReactFlowProvider>
                    </div>
                </ResizablePanel>

                {/* Right Sidebar - Settings/Results */}
                {rightPanelSize > 0 && (
                    <>
                        <ResizableHandle
                            withHandle
                            onDragging={setIsDraggingHandle}
                        />
                        <ResizablePanel
                            defaultSize={rightPanelSize}
                            minSize={20}
                            maxSize={50}
                            order={3}
                            id="flobyte-right-sidebar"
                            className="min-w-[max(20vw,400px)] bg-background border-l"
                        >
                            {selectedNodeForResults ? (
                                <FlobyteExecutionResultsPanel
                                    nodeId={selectedNodeForResults}
                                    executionState={nodeExecutionState[selectedNodeForResults]}
                                    nodeData={nodes.find(n => n.id === selectedNodeForResults)?.data}
                                    onClose={() => {
                                        setSelectedNodeForResults(null)
                                        setRightPanelSize(0)
                                    }}
                                />
                            ) : (
                                <FlobyteNodeSettings
                                    nodeId={configNodeId}
                                    nodeData={configNodeData}
                                    onClose={handleCloseConfig}
                                    onSave={handleNodeConfigSave}
                                    nodes={nodes}
                                    edges={edges}
                                    flowId={id}
                                    onTestResult={(nodeId, result) => {
                                        setNodeTestResults((prev) => ({
                                            ...prev,
                                            [nodeId]: result,
                                        }))
                                    }}
                                />
                            )}
                        </ResizablePanel>
                    </>
                )}
            </ResizablePanelGroup>

            {/* Data Selector */}
            <FlobyteDataSelectorWrapper
                nodes={nodes}
                currentNodeId={configNodeId || undefined}
                flowId={id || undefined}
                nodeTestResults={nodeTestResults}
            />

            {/* Minimal Info Panel - Only show flow execution status */}
            {flowExecutionState !== 'idle' && (
                <div className="border-t p-2 bg-muted/50">
                    <div className="flex items-center justify-center gap-2">
                        {flowExecutionState === 'running' && (
                            <>
                                <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                                <span className="text-sm text-muted-foreground">Flow is running...</span>
                            </>
                        )}
                        {flowExecutionState === 'finished' && (
                            <>
                                <CheckCircle2 className="w-4 h-4 text-green-500" />
                                <span className="text-sm text-muted-foreground">Flow execution completed</span>
                            </>
                        )}
                        {flowExecutionState === 'error' && (
                            <>
                                <XCircle className="w-4 h-4 text-red-500" />
                                <span className="text-sm text-destructive">Flow execution failed</span>
                            </>
                        )}
                    </div>
                </div>
            )}

        </div>
    )
}

// Execution Results Panel Component
const FlobyteExecutionResultsPanel = ({ 
    nodeId, 
    executionState, 
    nodeData,
    onClose 
}: { 
    nodeId: string
    executionState?: {
        status: 'idle' | 'running' | 'success' | 'error'
        output?: any
        error?: string
        duration?: number
    }
    nodeData?: any
    onClose: () => void
}) => {
    if (!executionState || executionState.status === 'idle') {
        return (
            <div className="h-full p-4 flex items-center justify-center">
                <p className="text-muted-foreground">No execution data available</p>
            </div>
        )
    }

    return (
        <div className="h-full flex flex-col">
            <CardHeader className="border-b">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Execution Results</CardTitle>
                    <Button variant="ghost" size="sm" onClick={onClose}>
                        <X className="h-4 w-4" />
                    </Button>
                </div>
                <div className="mt-2">
                    <p className="text-sm font-medium">{nodeData?.label || nodeData?.name || 'Node'}</p>
                    <Badge 
                        variant={
                            executionState.status === 'success' ? 'default' : 
                            executionState.status === 'error' ? 'destructive' : 
                            'default'
                        }
                        className="mt-1"
                    >
                        {executionState.status === 'running' ? 'Running...' : 
                         executionState.status === 'success' ? 'Success' : 
                         'Error'}
                    </Badge>
                    {executionState.duration && (
                        <p className="text-xs text-muted-foreground mt-1">
                            Duration: {executionState.duration}ms
                        </p>
                    )}
                </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0">
                <Tabs defaultValue="output" className="h-full flex flex-col">
                    <TabsList className="mx-4 mt-4">
                        <TabsTrigger value="output">Output</TabsTrigger>
                        {executionState.error && <TabsTrigger value="error">Error</TabsTrigger>}
                    </TabsList>
                    <TabsContent value="output" className="flex-1 overflow-hidden m-4 mt-0">
                        <ScrollArea className="h-full">
                            <pre className="text-xs bg-muted p-4 rounded-md overflow-auto">
                                {JSON.stringify(executionState.output || {}, null, 2)}
                            </pre>
                        </ScrollArea>
                    </TabsContent>
                    {executionState.error && (
                        <TabsContent value="error" className="flex-1 overflow-hidden m-4 mt-0">
                            <ScrollArea className="h-full">
                                <div className="text-sm text-destructive bg-destructive/10 p-4 rounded-md">
                                    {executionState.error}
                                </div>
                            </ScrollArea>
                        </TabsContent>
                    )}
                </Tabs>
            </CardContent>
        </div>
    )
}

const FlobyteDataSelectorWrapper = ({ 
    nodes, 
    currentNodeId, 
    flowId,
    nodeTestResults 
}: { 
    nodes: Node[]; 
    currentNodeId?: string | null; 
    flowId?: string;
    nodeTestResults?: Record<string, any>;
}) => {
    const { insertMentionHandler } = useFlobyteMentionContext();
    
    // Log handler state whenever it changes
    useEffect(() => {
        console.log('[FlobyteDataSelectorWrapper] insertMentionHandler changed:', {
            hasHandler: !!insertMentionHandler,
            handlerType: typeof insertMentionHandler,
        });
    }, [insertMentionHandler]);
    
    return (
        <FlobyteDataSelector
            nodes={nodes as any}
            currentNodeId={currentNodeId || undefined}
            flowId={flowId}
            nodeTestResults={nodeTestResults || {}}
            onSelect={(propertyPath) => {
                // Insert mention into focused input
                // Similar to Activepieces - directly call the handler
                console.log('[FlobyteDataSelectorWrapper] onSelect called:', propertyPath, {
                    hasHandler: !!insertMentionHandler,
                    handlerType: typeof insertMentionHandler,
                });
                
                // Get fresh handler from context in case it changed
                const currentHandler = insertMentionHandler;
                if (currentHandler) {
                    console.log('[FlobyteDataSelectorWrapper] Calling insertMentionHandler');
                    try {
                        currentHandler(propertyPath);
                        console.log('[FlobyteDataSelectorWrapper] insertMentionHandler called successfully');
                    } catch (error) {
                        console.error('[FlobyteDataSelectorWrapper] Error calling insertMentionHandler:', error);
                    }
                } else {
                    console.warn('[FlobyteDataSelectorWrapper] insertMentionHandler is null');
                }
            }}
            parentHeight={window.innerHeight}
            parentWidth={window.innerWidth}
        />
    );
};

export const FlobyteCanvasPage = () => {
    return (
        <FlobyteMentionProvider>
            <FlobyteCanvasPageContent />
        </FlobyteMentionProvider>
    );
}

