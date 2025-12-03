import { FastifyBaseLogger } from 'fastify'

/**
 * Represents the output data from a node execution
 */
export interface NodeOutput {
    nodeId: string
    nodeName: string
    data: Record<string, any>
    timestamp: Date
}

/**
 * Data stream manager that tracks node outputs and provides them to downstream nodes
 * Similar to Activepieces' execution state and N8N's workflow data proxy
 */
export class FlobyteDataStream {
    private nodeOutputs: Map<string, NodeOutput> = new Map()
    private logger: FastifyBaseLogger

    constructor(logger: FastifyBaseLogger) {
        this.logger = logger
    }

    /**
     * Store output from a node execution
     */
    setNodeOutput(nodeId: string, nodeName: string, output: any): void {
        const nodeOutput: NodeOutput = {
            nodeId,
            nodeName,
            data: this.normalizeOutput(output),
            timestamp: new Date(),
        }
        this.nodeOutputs.set(nodeId, nodeOutput)
        this.logger.debug(`[FlobyteDataStream] Stored output for node ${nodeId} (${nodeName})`)
    }

    /**
     * Get output from a specific node
     */
    getNodeOutput(nodeId: string): NodeOutput | undefined {
        return this.nodeOutputs.get(nodeId)
    }

    /**
     * Get all node outputs
     */
    getAllOutputs(): Map<string, NodeOutput> {
        return new Map(this.nodeOutputs)
    }

    /**
     * Get output data for a specific node by name (finds the most recent matching node)
     */
    getOutputByNodeName(nodeName: string): NodeOutput | undefined {
        // Find the most recent node with this name
        let latest: NodeOutput | undefined
        let latestTimestamp: Date | undefined

        for (const output of this.nodeOutputs.values()) {
            if (output.nodeName === nodeName) {
                if (!latestTimestamp || output.timestamp > latestTimestamp) {
                    latest = output
                    latestTimestamp = output.timestamp
                }
            }
        }

        return latest
    }

    /**
     * Clear all outputs (useful for new execution)
     */
    clear(): void {
        this.nodeOutputs.clear()
    }

    /**
     * Normalize output data to ensure consistent structure
     */
    private normalizeOutput(output: any): Record<string, any> {
        if (output === null || output === undefined) {
            return {}
        }

        if (typeof output === 'string') {
            return { text: output, value: output }
        }

        if (typeof output === 'number' || typeof output === 'boolean') {
            return { value: output, text: String(output) }
        }

        if (Array.isArray(output)) {
            return { items: output, text: JSON.stringify(output) }
        }

        if (typeof output === 'object') {
            // Ensure it has at least a text field for compatibility
            if (!output.text && !output.value) {
                return { ...output, text: JSON.stringify(output), value: output }
            }
            return output
        }

        return { text: String(output), value: output }
    }
}

