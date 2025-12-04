/**
 * N8N Template Converter
 * 
 * Converts N8N workflow templates to Flobyte flow format.
 * Handles node mapping, connection conversion, and expression translation.
 */

import { FastifyBaseLogger } from 'fastify'
import { getN8NNodeMapping, hasCompatibleNode } from './n8n-node-mapper'

export interface N8NWorkflow {
    name: string
    nodes: Array<{
        id: string
        type: string
        typeVersion: number
        position: [number, number]
        parameters?: Record<string, any>
        name?: string
        notes?: string
        disabled?: boolean
        continueOnFail?: boolean
        alwaysOutputData?: boolean
        executeOnce?: boolean
    }>
    connections: Record<string, Record<string, Array<Array<{ node: string; type: string; index: number }>>>>
    pinData?: Record<string, any>
    settings?: Record<string, any>
}

export interface FlobyteFlow {
    nodes: Array<{
        id: string
        type: string
        position: { x: number; y: number }
        data: {
            name: string
            label: string
            [key: string]: any
        }
    }>
    edges: Array<{
        id: string
        source: string
        target: string
        sourceHandle?: string
        targetHandle?: string
    }>
    metadata?: {
        convertedFrom: 'n8n'
        originalName: string
        missingNodes?: string[]
        conversionWarnings?: string[]
    }
}

export class N8NTemplateConverter {
    private logger: FastifyBaseLogger

    constructor(logger: FastifyBaseLogger) {
        this.logger = logger
    }

    /**
     * Convert N8N workflow to Flobyte flow
     */
    async convert(n8nWorkflow: N8NWorkflow): Promise<FlobyteFlow> {
        const missingNodes: string[] = []
        const warnings: string[] = []
        const nodeMap = new Map<string, string>() // N8N node ID -> Flobyte node ID

        // Convert nodes
        const flobyteNodes = n8nWorkflow.nodes.map((n8nNode) => {
            const mapping = getN8NNodeMapping(n8nNode.type)
            
            if (!mapping || !hasCompatibleNode(n8nNode.type)) {
                missingNodes.push(n8nNode.type)
                warnings.push(`Node type ${n8nNode.type} not yet supported - creating placeholder`)
                
                // Create placeholder node
                return this.createPlaceholderNode(n8nNode, nodeMap)
            }

            // Convert based on mapping strategy
            return this.convertNode(n8nNode, mapping, nodeMap)
        })

        // Convert connections
        const flobyteEdges = this.convertConnections(
            n8nWorkflow.connections,
            nodeMap
        )

        return {
            nodes: flobyteNodes,
            edges: flobyteEdges,
            metadata: {
                convertedFrom: 'n8n',
                originalName: n8nWorkflow.name,
                missingNodes: missingNodes.length > 0 ? missingNodes : undefined,
                conversionWarnings: warnings.length > 0 ? warnings : undefined,
            },
        }
    }

    /**
     * Convert a single N8N node to Flobyte node
     */
    private convertNode(
        n8nNode: N8NWorkflow['nodes'][0],
        mapping: ReturnType<typeof getN8NNodeMapping>,
        nodeMap: Map<string, string>
    ): FlobyteFlow['nodes'][0] {
        if (!mapping) {
            return this.createPlaceholderNode(n8nNode, nodeMap)
        }

        const flobyteNodeId = `node-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        nodeMap.set(n8nNode.id, flobyteNodeId)

        let nodeData: any = {
            name: '',
            label: n8nNode.name || n8nNode.type.split('.').pop() || 'Node',
            description: n8nNode.notes || '',
        }

        // Map based on conversion strategy
        if (mapping.activepiecesPiece) {
            nodeData = {
                ...nodeData,
                source: 'activepieces',
                pieceName: mapping.activepiecesPiece,
                pieceVersion: 'latest',
            }

            if (mapping.activepiecesTrigger) {
                nodeData.triggerName = mapping.activepiecesTrigger
                nodeData.inputAnchors = []
                nodeData.outputAnchors = [{ name: 'output', label: 'Output', type: 'string' }]
            } else if (mapping.activepiecesAction) {
                nodeData.actionName = mapping.activepiecesAction
                nodeData.inputAnchors = [{ name: 'input', label: 'Input', type: 'string' }]
                nodeData.outputAnchors = [{ name: 'output', label: 'Output', type: 'string' }]
            }
        } else if (mapping.flobyteNodeName) {
            nodeData = {
                ...nodeData,
                name: mapping.flobyteNodeName,
                source: 'flobyte',
            }
        }

        // Convert parameters to inputs
        if (n8nNode.parameters) {
            nodeData.inputs = this.convertParameters(n8nNode.parameters, mapping)
        }

        return {
            id: flobyteNodeId,
            type: 'flobyteNode',
            position: {
                x: n8nNode.position[0],
                y: n8nNode.position[1],
            },
            data: nodeData,
        }
    }

    /**
     * Create a placeholder node for unsupported N8N nodes
     */
    private createPlaceholderNode(
        n8nNode: N8NWorkflow['nodes'][0],
        nodeMap: Map<string, string>
    ): FlobyteFlow['nodes'][0] {
        const flobyteNodeId = `node-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        nodeMap.set(n8nNode.id, flobyteNodeId)

        return {
            id: flobyteNodeId,
            type: 'flobyteNode',
            position: {
                x: n8nNode.position[0],
                y: n8nNode.position[1],
            },
            data: {
                name: `placeholder-${n8nNode.type}`,
                label: `[N8N] ${n8nNode.name || n8nNode.type.split('.').pop() || 'Node'}`,
                description: `Placeholder for N8N node type: ${n8nNode.type}. This node needs to be implemented.`,
                source: 'placeholder',
                n8nNodeType: n8nNode.type,
                inputAnchors: [{ name: 'input', label: 'Input', type: 'string' }],
                outputAnchors: [{ name: 'output', label: 'Output', type: 'string' }],
                inputs: n8nNode.parameters || {},
            },
        }
    }

    /**
     * Convert N8N parameters to Flobyte inputs
     */
    private convertParameters(
        parameters: Record<string, any>,
        mapping: ReturnType<typeof getN8NNodeMapping>
    ): Record<string, any> {
        // Basic conversion - can be enhanced based on specific node types
        const inputs: Record<string, any> = {}

        // Convert N8N parameter structure to Flobyte input structure
        // This is a simplified version - actual conversion would be more complex
        Object.entries(parameters).forEach(([key, value]) => {
            // Convert N8N expressions {{ $json.field }} to Flobyte format {{ nodeId.output.field }}
            if (typeof value === 'string' && value.includes('{{')) {
                inputs[key] = this.convertExpression(value)
            } else {
                inputs[key] = value
            }
        })

        return inputs
    }

    /**
     * Convert N8N expressions to Flobyte variable format
     * N8N: {{ $json.field }} or {{ $node["Node Name"].json.field }}
     * Flobyte: {{ nodeId.output.field }}
     */
    private convertExpression(n8nExpression: string): string {
        // This is a simplified version - full implementation would need proper parsing
        return n8nExpression
            .replace(/\{\{\s*\$json\.([^}]+)\s*\}\}/g, '{{ $1 }}') // Simple $json.field
            .replace(/\{\{\s*\$node\["([^"]+)"\]\.json\.([^}]+)\s*\}\}/g, (match, nodeName, field) => {
                // Would need to map node name to node ID
                return `{{ ${nodeName}.output.${field} }}`
            })
    }

    /**
     * Convert N8N connections to Flobyte edges
     */
    private convertConnections(
        n8nConnections: N8NWorkflow['connections'],
        nodeMap: Map<string, string>
    ): FlobyteFlow['edges'] {
        const edges: FlobyteFlow['edges'] = []

        Object.entries(n8nConnections).forEach(([sourceNodeId, outputs]) => {
            const flobyteSourceId = nodeMap.get(sourceNodeId)
            if (!flobyteSourceId) return

            Object.entries(outputs).forEach(([outputName, connections]) => {
                connections.forEach((connectionArray) => {
                    connectionArray.forEach((connection) => {
                        const flobyteTargetId = nodeMap.get(connection.node)
                        if (!flobyteTargetId) return

                        edges.push({
                            id: `edge-${flobyteSourceId}-${flobyteTargetId}-${Date.now()}`,
                            source: flobyteSourceId,
                            target: flobyteTargetId,
                            sourceHandle: outputName === 'main' ? 'output' : outputName,
                            targetHandle: 'input',
                        })
                    })
                })
            })
        })

        return edges
    }
}

