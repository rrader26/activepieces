import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useFlobyteFlow, useUpdateFlobyteFlow, useCreateFlobyteFlow, useExecuteFlobyteFlow } from '@/features/flobyte/lib/flobyte-hooks'
import { Button } from '@/components/ui/button'
import { Save, ArrowLeft, Plus, Play } from 'lucide-react'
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
import { apId } from '@activepieces/shared'
import {
    ResizableHandle,
    ResizablePanel,
    ResizablePanelGroup,
} from '@/components/ui/resizable-panel'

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
    const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
    const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
    const [showNodePalette, setShowNodePalette] = useState(true)
    const [reactFlowInstance, setReactFlowInstance] = useState<any>(null)
    const [configNodeId, setConfigNodeId] = useState<string | null>(null)
    const [configNodeData, setConfigNodeData] = useState<any>(null)
    const [rightPanelSize, setRightPanelSize] = useState(0)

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

        try {
            const result = await executeFlow.mutateAsync({
                id,
                request: {
                    question: 'Test execution',
                    streaming: false,
                },
            })
            setExecutionResult(result)
        } catch (error: any) {
            setExecutionResult({ error: error.message || 'Execution failed' })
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
        const position = reactFlowInstance 
            ? reactFlowInstance.getViewport().center || { x: 250, y: 250 }
            : { x: 250, y: 250 }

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
    }, [setNodes, reactFlowInstance])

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
        setRightPanelSize(0)
    }, [])

    // Store callbacks in a ref to avoid recreating nodeTypes
    const callbacksRef = useRef({ handleNodeDelete, handleNodeConfigure })
    useEffect(() => {
        callbacksRef.current = { handleNodeDelete, handleNodeConfigure }
    }, [handleNodeDelete, handleNodeConfigure])

    const nodeTypes = useMemo(() => {
        // Create wrapper components that use refs for callbacks to prevent re-renders
        const FlobyteNodeWrapper = React.memo((props: any) => (
            <FlobyteNode
                {...props}
                onDelete={callbacksRef.current.handleNodeDelete}
                onConfigure={callbacksRef.current.handleNodeConfigure}
            />
        ))
        const FlobyteTriggerNodeWrapper = React.memo((props: any) => (
            <FlobyteTriggerNode
                {...props}
                onDelete={callbacksRef.current.handleNodeDelete}
                onConfigure={callbacksRef.current.handleNodeConfigure}
            />
        ))
        const FlobyteEndNodeWrapper = React.memo((props: any) => (
            <FlobyteEndNode
                {...props}
                onDelete={callbacksRef.current.handleNodeDelete}
            />
        ))
        return {
            flobyteNode: FlobyteNodeWrapper,
            flobyteTrigger: FlobyteTriggerNodeWrapper,
            flobyteEnd: FlobyteEndNodeWrapper,
        }
    }, [])

    if (isLoading && !isNew) {
        return <div className="p-8">Loading flow...</div>
    }

    return (
        <div className="h-screen flex flex-col">
            {/* Header */}
            <div className="border-b p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="sm" onClick={() => navigate('/flobyte')}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <div>
                        <Label htmlFor="flow-name">Flow Name</Label>
                        <Input
                            id="flow-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Untitled Flow"
                            className="w-64"
                        />
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowNodePalette(!showNodePalette)}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        {showNodePalette ? 'Hide' : 'Show'} Nodes
                    </Button>
                </div>
                <div className="flex gap-2">
                    {!isNew && id && (
                        <Button
                            variant="outline"
                            onClick={handleExecute}
                            disabled={isExecuting}
                        >
                            <Play className="h-4 w-4 mr-2" />
                            {isExecuting ? 'Executing...' : 'Run'}
                        </Button>
                    )}
                    <Button onClick={handleSave}>
                        <Save className="h-4 w-4 mr-2" />
                        Save
                    </Button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex overflow-hidden">
                {/* Node Palette */}
                {showNodePalette && (
                    <NodePalette
                        onNodeSelect={handleNodeSelect}
                        isOpen={showNodePalette}
                        onClose={() => setShowNodePalette(false)}
                    />
                )}

                {/* Canvas with Side Panel */}
                <ResizablePanelGroup direction="horizontal" className="flex-1">
                    <ResizablePanel defaultSize={100 - rightPanelSize} minSize={40}>
                        <div className="h-full w-full" ref={reactFlowWrapper}>
                            <ReactFlowProvider>
                                <ReactFlow
                                    nodes={nodes}
                                    edges={edges}
                                    onNodesChange={onNodesChange}
                                    onEdgesChange={onEdgesChange}
                                    onConnect={onConnect}
                                    onDrop={onDrop}
                                    onDragOver={onDragOver}
                                    onInit={(instance) => {
                                        setReactFlowInstance(instance)
                                        // Set initial zoom to 0.5 (zoomed out)
                                        instance.setViewport({ x: 0, y: 0, zoom: 0.5 })
                                    }}
                                    nodeTypes={nodeTypes}
                                    defaultViewport={{ x: 0, y: 0, zoom: 0.5 }}
                                    minZoom={0.1}
                                    maxZoom={2}
                                    fitView={false}
                                >
                                    <Background />
                                    <Controls />
                                    <MiniMap />
                                </ReactFlow>
                            </ReactFlowProvider>
                        </div>
                    </ResizablePanel>

                    {rightPanelSize > 0 && (
                        <>
                            <ResizableHandle withHandle />
                            <ResizablePanel defaultSize={rightPanelSize} minSize={20} maxSize={50}>
                                <FlobyteNodeSettings
                                    nodeId={configNodeId}
                                    nodeData={configNodeData}
                                    onClose={handleCloseConfig}
                                    onSave={handleNodeConfigSave}
                                    nodes={nodes}
                                    edges={edges}
                                />
                            </ResizablePanel>
                        </>
                    )}
                </ResizablePanelGroup>
            </div>

            {/* Data Selector */}
            <FlobyteDataSelectorWrapper
                nodes={nodes}
                currentNodeId={configNodeId || undefined}
                flowId={id || undefined}
            />

            {/* Info Panel */}
            <div className="border-t p-4 bg-muted">
                <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                        Flobyte Canvas - Nodes: {nodes.length} | Edges: {edges.length}
                    </p>
                    {executionResult && (
                        <div className="text-sm">
                            {executionResult.error ? (
                                <span className="text-destructive">Error: {executionResult.error}</span>
                            ) : (
                                <span className="text-green-600">
                                    Result: {executionResult.result?.text || JSON.stringify(executionResult.result)}
                                </span>
                            )}
                        </div>
                    )}
                </div>
            </div>

        </div>
    )
}

const FlobyteDataSelectorWrapper = ({ nodes, currentNodeId, flowId }: { nodes: Node[]; currentNodeId?: string | null; flowId?: string }) => {
    const { insertMentionHandler } = useFlobyteMentionContext();
    
    return (
        <FlobyteDataSelector
            nodes={nodes as any}
            currentNodeId={currentNodeId || undefined}
            flowId={flowId}
            onSelect={(propertyPath) => {
                // Insert mention into focused input
                if (insertMentionHandler) {
                    insertMentionHandler(propertyPath);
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

