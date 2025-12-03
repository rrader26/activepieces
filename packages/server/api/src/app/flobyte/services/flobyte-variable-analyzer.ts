import { IReactFlowNode, IReactFlowEdge } from './flobyte-interfaces'

/**
 * Analyzes a flow to determine available variables for a specific node
 * Returns all upstream node outputs that can be referenced
 */
export class FlobyteVariableAnalyzer {
    /**
     * Get all available variables for a specific node
     * Returns variables from all upstream nodes (nodes that come before this node in the flow)
     */
    static getAvailableVariables(
        nodes: IReactFlowNode[],
        edges: IReactFlowEdge[],
        currentNodeId: string
    ): Array<{
        nodeId: string
        nodeName: string
        nodeLabel: string
        variablePath: string
        displayPath: string
        type?: string
        description?: string
    }> {
        const availableVariables: Array<{
            nodeId: string
            nodeName: string
            nodeLabel: string
            variablePath: string
            displayPath: string
            type?: string
            description?: string
        }> = []

        // Find all upstream nodes (nodes that have a path to the current node)
        const upstreamNodeIds = this.getUpstreamNodes(nodes, edges, currentNodeId)

        // For each upstream node, generate variable paths
        for (const upstreamNodeId of upstreamNodeIds) {
            const upstreamNode = nodes.find((n) => n.id === upstreamNodeId)
            if (!upstreamNode) continue

            const nodeName = upstreamNode.data?.name || upstreamNodeId
            const nodeLabel = upstreamNode.data?.label || upstreamNode.data?.name || upstreamNodeId

            // Get output parameters from the node definition
            const outputParams = upstreamNode.data?.outputParams || []

            if (outputParams.length > 0) {
                // Add each output parameter as a variable
                outputParams.forEach((output: any) => {
                    const outputName = output.name || output.label
                    const variablePath = `${upstreamNodeId}.output.${outputName}`
                    const displayPath = `${nodeLabel}.${outputName}`

                    availableVariables.push({
                        nodeId: upstreamNodeId,
                        nodeName,
                        nodeLabel,
                        variablePath,
                        displayPath,
                        type: output.type,
                        description: output.description,
                    })
                })
            } else {
                // Default output if no specific outputs defined
                const variablePath = `${upstreamNodeId}.output`
                const displayPath = `${nodeLabel}.output`

                availableVariables.push({
                    nodeId: upstreamNodeId,
                    nodeName,
                    nodeLabel,
                    variablePath,
                    displayPath,
                })
            }

            // Also add common output properties (text, data, json, etc.)
            const commonOutputs = ['text', 'data', 'json', 'value', 'result']
            commonOutputs.forEach((outputName) => {
                const variablePath = `${upstreamNodeId}.output.${outputName}`
                const displayPath = `${nodeLabel}.${outputName}`

                availableVariables.push({
                    nodeId: upstreamNodeId,
                    nodeName,
                    nodeLabel,
                    variablePath,
                    displayPath,
                    type: 'string',
                })
            })
        }

        // Add incoming input variables (question, text, etc.)
        const incomingVariables = ['question', 'text', 'chatId', 'history']
        incomingVariables.forEach((varName) => {
            availableVariables.push({
                nodeId: 'input',
                nodeName: 'input',
                nodeLabel: 'Input',
                variablePath: varName,
                displayPath: `Input.${varName}`,
                type: 'string',
            })
        })

        return availableVariables
    }

    /**
     * Get all nodes that are upstream (come before) the current node
     */
    private static getUpstreamNodes(
        nodes: IReactFlowNode[],
        edges: IReactFlowEdge[],
        currentNodeId: string
    ): Set<string> {
        const upstreamNodes = new Set<string>()
        const visited = new Set<string>()

        const traverseUpstream = (nodeId: string) => {
            if (visited.has(nodeId)) return
            visited.add(nodeId)

            // Find all edges that point to this node
            const incomingEdges = edges.filter((edge) => edge.target === nodeId)

            for (const edge of incomingEdges) {
                const sourceNodeId = edge.source
                upstreamNodes.add(sourceNodeId)
                // Recursively traverse further upstream
                traverseUpstream(sourceNodeId)
            }
        }

        traverseUpstream(currentNodeId)
        return upstreamNodes
    }

    /**
     * Get the data structure for a node's output (for nested property access)
     */
    static getNodeOutputStructure(node: IReactFlowNode): any {
        const structure: any = {
            output: {},
        }

        // Add output parameters
        if (node.data?.outputParams && node.data.outputParams.length > 0) {
            node.data.outputParams.forEach((output: any) => {
                const outputName = output.name || output.label
                structure.output[outputName] = {
                    type: output.type || 'any',
                    description: output.description,
                }
            })
        } else {
            // Default structure
            structure.output = {
                text: { type: 'string' },
                data: { type: 'object' },
                json: { type: 'object' },
                value: { type: 'any' },
            }
        }

        return structure
    }
}

