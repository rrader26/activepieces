import { FastifyBaseLogger } from 'fastify'
import { FlobyteDataStream, NodeOutput } from './flobyte-data-stream'
import { FlobyteFlowVariable } from '../entities/flobyte-flow-variable.entity'
import { FlobyteGlobalVariable } from '../entities/flobyte-global-variable.entity'

const VARIABLE_PATTERN = /\{\{(.*?)\}\}/g

/**
 * Resolves {{variable}} references in node inputs
 * Similar to Activepieces' PropsResolver and N8N's expression evaluator
 * Supports:
 * - Node outputs: {{nodeId.output.property}}
 * - Flow variables: {{variableName}}
 * - Global variables: {{global.variableName}}
 */
export class FlobyteVariableResolver {
    private dataStream: FlobyteDataStream
    private logger: FastifyBaseLogger
    private incomingInput: Record<string, any>
    private flowVariables: FlobyteFlowVariable[]
    private globalVariables: FlobyteGlobalVariable[]

    constructor(
        dataStream: FlobyteDataStream,
        logger: FastifyBaseLogger,
        incomingInput: Record<string, any> = {},
        flowVariables: FlobyteFlowVariable[] = [],
        globalVariables: FlobyteGlobalVariable[] = []
    ) {
        this.dataStream = dataStream
        this.logger = logger
        this.incomingInput = incomingInput
        this.flowVariables = flowVariables
        this.globalVariables = globalVariables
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
     * - {{nodeId.output.property}} - Node output
     * - {{nodeName.output.property}} - Node output by name
     * - {{variableName}} - Flow variable
     * - {{global.variableName}} - Global variable
     * - {{question}} - Incoming input
     * - {{text}} - Incoming input
     */
    private async resolveVariable(variablePath: string): Promise<any> {
        this.logger.debug(`[FlobyteVariableResolver] Resolving variable: ${variablePath}`)

        // Split by dots to handle nested paths
        const parts = variablePath.split('.').map((p) => p.trim()).filter((p) => p.length > 0)

        if (parts.length === 0) {
            return ''
        }

        // Check if it's a global variable: {{global.variableName}}
        if (parts.length >= 2 && parts[0] === 'global') {
            const globalVarName = parts.slice(1).join('.')
            const globalVar = this.globalVariables.find((v) => v.name === globalVarName)
            if (globalVar) {
                return this.parseVariableValue(globalVar.value, globalVar.type)
            }
            this.logger.warn(`[FlobyteVariableResolver] Global variable not found: ${globalVarName}`)
            return ''
        }

        // Check if it's a flow variable: {{variableName}}
        if (parts.length === 1) {
            // First check incoming input
            if (this.incomingInput[parts[0]] !== undefined) {
                return this.incomingInput[parts[0]]
            }

            // Then check flow variables
            const flowVar = this.flowVariables.find((v) => v.name === parts[0])
            if (flowVar) {
                return this.parseVariableValue(flowVar.value, flowVar.type)
            }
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

    /**
     * Parse variable value based on its type
     */
    private parseVariableValue(value: string, type: string): any {
        try {
            switch (type) {
                case 'number':
                    return Number(value)
                case 'boolean':
                    return value === 'true' || value === '1'
                case 'json':
                    return JSON.parse(value)
                case 'string':
                default:
                    return value
            }
        } catch (error) {
            this.logger.warn(`[FlobyteVariableResolver] Failed to parse variable value: ${error}`)
            return value
        }
    }
}

