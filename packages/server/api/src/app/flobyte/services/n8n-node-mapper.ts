/**
 * N8N Node Mapper
 * 
 * Maps N8N node types to Flobyte/Activepieces node types for template conversion.
 * This ensures we can convert N8N templates even if we don't have exact node matches.
 */

export interface N8NNodeMapping {
    n8nNodeType: string
    flobyteNodeName?: string
    activepiecesPiece?: string
    activepiecesAction?: string
    activepiecesTrigger?: string
    conversionStrategy: 'exact' | 'similar' | 'placeholder' | 'custom'
    notes?: string
}

/**
 * Node mapping registry
 * Maps N8N node types to our node types
 */
export const N8N_NODE_MAPPINGS: Record<string, N8NNodeMapping> = {
    // HTTP Nodes
    'n8n-nodes-base.httpRequest': {
        n8nNodeType: 'n8n-nodes-base.httpRequest',
        flobyteNodeName: 'httpRequest', // Would need to create this
        conversionStrategy: 'similar',
        notes: 'Map to HTTP Request node or Activepieces HTTP action'
    },
    'n8n-nodes-base.webhook': {
        n8nNodeType: 'n8n-nodes-base.webhook',
        activepiecesPiece: '@activepieces/piece-webhook',
        activepiecesTrigger: 'webhook',
        conversionStrategy: 'exact',
    },
    
    // Google Nodes
    'n8n-nodes-base.googleSheets': {
        n8nNodeType: 'n8n-nodes-base.googleSheets',
        activepiecesPiece: '@activepieces/piece-google-sheets',
        conversionStrategy: 'similar',
        notes: 'Map to Google Sheets actions based on operation'
    },
    'n8n-nodes-base.googleDrive': {
        n8nNodeType: 'n8n-nodes-base.googleDrive',
        activepiecesPiece: '@activepieces/piece-google-drive',
        conversionStrategy: 'similar',
    },
    'n8n-nodes-base.gmail': {
        n8nNodeType: 'n8n-nodes-base.gmail',
        activepiecesPiece: '@activepieces/piece-gmail',
        conversionStrategy: 'similar',
    },
    
    // Microsoft Nodes
    'n8n-nodes-base.microsoftOutlook': {
        n8nNodeType: 'n8n-nodes-base.microsoftOutlook',
        activepiecesPiece: '@activepieces/piece-microsoft-outlook',
        conversionStrategy: 'similar',
    },
    'n8n-nodes-base.microsoftTeams': {
        n8nNodeType: 'n8n-nodes-base.microsoftTeams',
        activepiecesPiece: '@activepieces/piece-microsoft-teams',
        conversionStrategy: 'similar',
    },
    
    // Communication Nodes
    'n8n-nodes-base.slack': {
        n8nNodeType: 'n8n-nodes-base.slack',
        activepiecesPiece: '@activepieces/piece-slack',
        conversionStrategy: 'similar',
    },
    'n8n-nodes-base.discord': {
        n8nNodeType: 'n8n-nodes-base.discord',
        activepiecesPiece: '@activepieces/piece-discord',
        conversionStrategy: 'similar',
    },
    
    // Schedule Nodes
    'n8n-nodes-base.scheduleTrigger': {
        n8nNodeType: 'n8n-nodes-base.scheduleTrigger',
        activepiecesPiece: '@activepieces/piece-schedule',
        activepiecesTrigger: 'everyXMinutes', // or other schedule triggers
        conversionStrategy: 'exact',
    },
    'n8n-nodes-base.cron': {
        n8nNodeType: 'n8n-nodes-base.cron',
        activepiecesPiece: '@activepieces/piece-schedule',
        activepiecesTrigger: 'cronExpression',
        conversionStrategy: 'exact',
    },
    
    // Data Nodes
    'n8n-nodes-base.code': {
        n8nNodeType: 'n8n-nodes-base.code',
        flobyteNodeName: 'code', // Would need to create this
        conversionStrategy: 'similar',
        notes: 'Map to Code node or Activepieces Code action'
    },
    'n8n-nodes-base.function': {
        n8nNodeType: 'n8n-nodes-base.function',
        flobyteNodeName: 'code',
        conversionStrategy: 'similar',
    },
    
    // Logic Nodes
    'n8n-nodes-base.if': {
        n8nNodeType: 'n8n-nodes-base.if',
        flobyteNodeName: 'condition', // Flobyte has condition nodes
        conversionStrategy: 'similar',
    },
    'n8n-nodes-base.switch': {
        n8nNodeType: 'n8n-nodes-base.switch',
        flobyteNodeName: 'condition',
        conversionStrategy: 'similar',
        notes: 'Map to multiple condition nodes'
    },
    'n8n-nodes-base.merge': {
        n8nNodeType: 'n8n-nodes-base.merge',
        flobyteNodeName: 'merge', // Would need to create this
        conversionStrategy: 'placeholder',
    },
    
    // Database Nodes
    'n8n-nodes-base.postgres': {
        n8nNodeType: 'n8n-nodes-base.postgres',
        activepiecesPiece: '@activepieces/piece-postgres',
        conversionStrategy: 'similar',
    },
    'n8n-nodes-base.mysql': {
        n8nNodeType: 'n8n-nodes-base.mysql',
        activepiecesPiece: '@activepieces/piece-mysql',
        conversionStrategy: 'similar',
    },
    
    // Add more mappings as needed...
}

/**
 * Get mapping for an N8N node type
 */
export function getN8NNodeMapping(n8nNodeType: string): N8NNodeMapping | null {
    return N8N_NODE_MAPPINGS[n8nNodeType] || null
}

/**
 * Check if we have a compatible node for an N8N node type
 */
export function hasCompatibleNode(n8nNodeType: string): boolean {
    const mapping = getN8NNodeMapping(n8nNodeType)
    if (!mapping) return false
    
    return mapping.conversionStrategy === 'exact' || mapping.conversionStrategy === 'similar'
}

/**
 * Get all missing node types from an N8N template
 */
export function getMissingNodeTypes(n8nTemplate: any): string[] {
    const missing: string[] = []
    
    if (!n8nTemplate?.nodes || !Array.isArray(n8nTemplate.nodes)) {
        return missing
    }
    
    n8nTemplate.nodes.forEach((node: any) => {
        const nodeType = node.type
        if (!hasCompatibleNode(nodeType)) {
            if (!missing.includes(nodeType)) {
                missing.push(nodeType)
            }
        }
    })
    
    return missing
}

/**
 * Priority list of N8N nodes to implement first
 * Based on most commonly used nodes in N8N templates
 */
export const PRIORITY_N8N_NODES = [
    'n8n-nodes-base.httpRequest',
    'n8n-nodes-base.webhook',
    'n8n-nodes-base.scheduleTrigger',
    'n8n-nodes-base.googleSheets',
    'n8n-nodes-base.slack',
    'n8n-nodes-base.code',
    'n8n-nodes-base.if',
    'n8n-nodes-base.postgres',
    'n8n-nodes-base.gmail',
    'n8n-nodes-base.microsoftOutlook',
    // ... add more based on template analysis
]

