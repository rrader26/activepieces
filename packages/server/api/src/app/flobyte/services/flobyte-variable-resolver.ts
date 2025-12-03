import { FastifyBaseLogger } from 'fastify'
import { FlobyteDataStream, NodeOutput } from './flobyte-data-stream'

const VARIABLE_PATTERN = /\{\{(.*?)\}\}/g

/**
 * Resolves {{variable}} references in node inputs
 * Similar to Activepieces' PropsResolver and N8N's expression evaluator
 */
export class FlobyteVariableResolver {
    private dataStream: FlobyteDataStream
    private logger: FastifyBaseLogger
    private incomingInput: Record<string, any>

    constructor(dataStream: FlobyteDataStream, logger: FastifyBaseLogger, incomingInput: Record<string, any> = {}) {
        this.dataStream = dataStream
        this.logger = logger
        this.incomingInput = incomingInput
    }

    /**
     * Resolve all {{variable}} references in an input value
     */
    async resolve(input: any): Promise<any> {
        if (input === null || input === undefined) {
            return input
        }

        // Handle strings - resolve variables
        if (typeof input === 'string') {
            return await this.resolveString(input)
        }

        // Handle arrays - resolve each element
        if (Array.isArray(input)) {
            return Promise.all(input.map((item) => this.resolve(item)))
        }

        // Handle objects - resolve each property
        if (typeof input === 'object') {
            const resolved: Record<string, any> = {}
            for (const [key, value] of Object.entries(input)) {
                resolved[key] = await this.resolve(value)
            }
            return resolved
        }

        // Primitive values (number, boolean) - return as-is
        return input
    }

    /**
     * Resolve variables in a string
     */
    private async resolveString(input: string): Promise<any> {
        const matches = input.match(VARIABLE_PATTERN)
        if (!matches || matches.length === 0) {
            return input
        }

        // If the entire input is a single variable reference, return the resolved value directly
        const trimmedInput = input.trim()
        if (matches.length === 1 && matches[0] === trimmedInput) {
            const variableName = this.extractVariableName(trimmedInput)
            const resolved = await this.resolveVariable(variableName)
            return resolved
        }

        // Multiple variables or mixed content - replace each variable
        let result = input
        for (const match of matches) {
            const variableName = this.extractVariableName(match)
            const resolved = await this.resolveVariable(variableName)
            const replacement = typeof resolved === 'string' ? resolved : JSON.stringify(resolved)
            result = result.replace(match, replacement)
        }

        return result
    }

    /**
     * Extract variable name from {{variable}} pattern
     */
    private extractVariableName(variablePattern: string): string {
        return variablePattern.replace(/\{\{|\}\}/g, '').trim()
    }

    /**
     * Resolve a single variable reference
     * Supports formats like:
     * - {{nodeId.output.property}}
     * - {{nodeName.output.property}}
     * - {{question}}
     * - {{text}}
     */
    private async resolveVariable(variablePath: string): Promise<any> {
        this.logger.debug(`[FlobyteVariableResolver] Resolving variable: ${variablePath}`)

        // Split by dots to handle nested paths
        const parts = variablePath.split('.').map((p) => p.trim()).filter((p) => p.length > 0)

        if (parts.length === 0) {
            return ''
        }

        // Check if it's a reference to incoming input (question, text, etc.)
        if (parts.length === 1 && this.incomingInput[parts[0]] !== undefined) {
            return this.incomingInput[parts[0]]
        }

        // Check if it's a node reference (nodeId or nodeName)
        const nodeIdentifier = parts[0]
        const outputPath = parts.slice(1)

        // Try to find node by ID first
        let nodeOutput = this.dataStream.getNodeOutput(nodeIdentifier)

        // If not found by ID, try by name
        if (!nodeOutput) {
            nodeOutput = this.dataStream.getOutputByNodeName(nodeIdentifier)
        }

        if (!nodeOutput) {
            this.logger.warn(`[FlobyteVariableResolver] Node not found: ${nodeIdentifier}`)
            return ''
        }

        // If no output path specified, return the entire output
        if (outputPath.length === 0) {
            return nodeOutput.data
        }

        // Navigate through the output data structure
        let value: any = nodeOutput.data
        for (const part of outputPath) {
            if (value === null || value === undefined) {
                return ''
            }

            if (typeof value === 'object' && part in value) {
                value = value[part]
            } else if (Array.isArray(value) && /^\d+$/.test(part)) {
                // Handle array index access
                const index = parseInt(part, 10)
                value = value[index]
            } else {
                this.logger.warn(
                    `[FlobyteVariableResolver] Path not found: ${variablePath} (stopped at ${part})`
                )
                return ''
            }
        }

        return value ?? ''
    }
}

