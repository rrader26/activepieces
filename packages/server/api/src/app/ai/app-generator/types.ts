import { CollectionOptions } from '../../data-models/types'
import { PageDefinition } from '../../page-builder/entities/page-definition.entity'
import { FlowVersion } from '@activepieces/shared'

export interface AppGenerationRequest {
    prompt: string
    options?: {
        includeCollections?: boolean
        includePages?: boolean
        includeFlows?: boolean
        model?: string
        provider?: string
    }
}

export interface CollectionGenerationRequest {
    description: string
    context?: {
        existingCollections?: string[]
        relatedCollections?: string[]
    }
    create?: boolean
}

export interface PageGenerationRequest {
    description: string
    context?: {
        collections?: string[]
        existingPages?: string[]
        flows?: string[]
    }
}

export interface FlowGenerationRequest {
    description: string
    context?: {
        collections?: string[]
        pages?: string[]
        existingFlows?: string[]
    }
}

export interface GeneratedCollection {
    collection: CollectionOptions
    explanation: string
}

export interface GeneratedPage {
    page: Omit<PageDefinition, 'id' | 'created' | 'updated' | 'platformId' | 'projectId'>
    explanation: string
}

export interface GeneratedFlow {
    flow: {
        displayName: string
        trigger: FlowVersion['trigger']
    }
    explanation: string
}

export interface GeneratedApp {
    collections: GeneratedCollection[]
    pages: GeneratedPage[]
    flows: GeneratedFlow[]
    metadata: {
        generationTime: number
        tokensUsed: number
        model: string
    }
}

