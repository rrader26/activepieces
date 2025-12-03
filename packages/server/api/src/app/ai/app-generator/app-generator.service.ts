import { FastifyBaseLogger } from 'fastify'
import { AIService } from './ai-service'
import {
    AppGenerationRequest,
    CollectionGenerationRequest,
    PageGenerationRequest,
    FlowGenerationRequest,
    GeneratedCollection,
    GeneratedPage,
    GeneratedFlow,
    GeneratedApp,
} from './types'
import { getCollectionGenerationPrompt } from './prompts/collection-prompt'
import { getPageGenerationPrompt } from './prompts/page-prompt'
import { getFlowGenerationPrompt } from './prompts/flow-prompt'
import { CollectionOptions } from '../../data-models/types'
import { PageDefinition } from '../../page-builder/entities/page-definition.entity'
import { CollectionGenerator } from './generators/collection-generator'
import { PageGenerator } from './generators/page-generator'
import { FlowGenerator } from './generators/flow-generator'

export class AppGeneratorService {
    private readonly collectionGenerator: CollectionGenerator
    private readonly pageGenerator: PageGenerator
    private readonly flowGenerator: FlowGenerator

    constructor(
        private readonly aiService: AIService,
        private readonly log: FastifyBaseLogger,
    ) {
        this.collectionGenerator = new CollectionGenerator(log)
        this.pageGenerator = new PageGenerator(log)
        this.flowGenerator = new FlowGenerator(log)
    }

    async generateCollection(
        request: CollectionGenerationRequest,
        options: { provider?: string; model?: string } = {},
    ): Promise<GeneratedCollection> {
        const startTime = Date.now()
        this.log.info({ description: request.description }, '[AppGenerator] Generating collection')

        const prompt = getCollectionGenerationPrompt(request.description, request.context)

        const rawCollection = await this.aiService.generateJSON<CollectionOptions>(prompt, {
            provider: options.provider,
            model: options.model,
            temperature: 0.3, // Lower temperature for more deterministic schemas
        })

        // Validate and normalize the generated collection
        const collection = this.collectionGenerator.validateAndNormalize(rawCollection)

        const generationTime = Date.now() - startTime

        this.log.info(
            { collectionName: collection.name, fieldCount: collection.fields.length, generationTime },
            '[AppGenerator] Collection generated and validated',
        )

        return {
            collection,
            explanation: `Generated collection "${collection.name}" with ${collection.fields.length} fields`,
        }
    }

    async generatePage(
        request: PageGenerationRequest,
        options: { provider?: string; model?: string } = {},
    ): Promise<GeneratedPage> {
        const startTime = Date.now()
        this.log.info({ description: request.description }, '[AppGenerator] Generating page')

        const prompt = getPageGenerationPrompt(request.description, request.context)

        const rawPageData = await this.aiService.generateJSON<{
            title: string
            description?: string
            blocks: any[]
        }>(prompt, {
            provider: options.provider,
            model: options.model,
            temperature: 0.5,
            maxTokens: 8000, // Increased for complex page structures with nested blocks
        })

        // Validate and normalize the generated page
        const normalizedPage = this.pageGenerator.validateAndNormalize(rawPageData)

        // Generate slug from title
        const slug = this.pageGenerator.generateSlug(normalizedPage.title)

        const generationTime = Date.now() - startTime

        this.log.info(
            { pageTitle: normalizedPage.title, blockCount: normalizedPage.blocks.length, generationTime },
            '[AppGenerator] Page generated and validated',
        )

        return {
            page: {
                ...normalizedPage,
                slug,
                blocks: normalizedPage.blocks,
                version: 1,
                published: false,
                active: true,
            },
            explanation: `Generated page "${normalizedPage.title}" with ${normalizedPage.blocks.length} blocks`,
        }
    }

    async generateFlow(
        request: FlowGenerationRequest,
        options: { provider?: string; model?: string } = {},
    ): Promise<GeneratedFlow> {
        const startTime = Date.now()
        this.log.info({ description: request.description }, '[AppGenerator] Generating flow')

        const prompt = getFlowGenerationPrompt(request.description, request.context)

        const rawFlowData = await this.aiService.generateJSON<{
            displayName: string
            trigger: any
        }>(prompt, {
            provider: options.provider,
            model: options.model,
            temperature: 0.4,
            maxTokens: 8000, // Increased for complex flow structures
        })

        // Validate and normalize the generated flow
        const normalizedFlow = this.flowGenerator.validateAndNormalize(rawFlowData)

        const generationTime = Date.now() - startTime

        // Count actions in the trigger's nextAction chain
        let actionCount = 0
        let currentAction = normalizedFlow.trigger?.nextAction
        while (currentAction) {
            actionCount++
            currentAction = currentAction.nextAction
        }

        this.log.info(
            { flowName: normalizedFlow.displayName, generationTime, actionCount },
            '[AppGenerator] Flow generated and validated',
        )

        return {
            flow: normalizedFlow,
            explanation: `Generated flow "${normalizedFlow.displayName}" with ${actionCount} actions`,
        }
    }

    async generateApp(
        request: AppGenerationRequest,
        options: { provider?: string; model?: string } = {},
    ): Promise<GeneratedApp> {
        const startTime = Date.now()
        this.log.info({ prompt: request.prompt }, '[AppGenerator] Generating complete app')

        const {
            includeCollections = true,
            includePages = true,
            includeFlows = true,
        } = request.options || {}

        const collections: GeneratedCollection[] = []
        const pages: GeneratedPage[] = []
        const flows: GeneratedFlow[] = []

        // Step 1: Generate collections first (data layer)
        if (includeCollections) {
            try {
                // Enhanced prompt to generate ALL collections needed for the app
                const collectionPrompt = `${request.prompt}

Generate ALL data collections needed for this app. Analyze the requirements and create:
1. Collections for storing data from external sources (e.g., products from SSActivewear)
2. Collections for business entities (e.g., customers, quotes, orders)
3. Collections for relationships between entities (e.g., quote_items linking quotes to products)

Return a single collection schema. If multiple collections are needed, generate the most important one first. The system will generate additional collections in subsequent requests if needed.`

                const collectionRequest: CollectionGenerationRequest = {
                    description: collectionPrompt,
                }
                const collection = await this.generateCollection(collectionRequest, options)
                collections.push(collection)

                // Generate additional collections if the app needs them
                // For quote/invoice apps, we typically need: products, customers, quotes, quote_items
                const promptLower = request.prompt.toLowerCase()
                if (promptLower.includes('quote') || promptLower.includes('invoice') || promptLower.includes('order')) {
                    // Generate customers collection
                    if (!promptLower.includes('customer') || collections.length === 0) {
                        try {
                            const customerCollection = await this.generateCollection({
                                description: `${request.prompt}\n\nGenerate a collection for storing customer information (name, email, address, contact details).`,
                            }, options)
                            collections.push(customerCollection)
                        } catch (error: any) {
                            this.log.warn({ error: error.message }, '[AppGenerator] Failed to generate customer collection, continuing')
                        }
                    }
                    
                    // Generate quotes collection if not already generated
                    if (!collections.some(c => c.collection.name.includes('quote'))) {
                        try {
                            const quoteCollection = await this.generateCollection({
                                description: `${request.prompt}\n\nGenerate a collection for storing quotes/invoices with customer references, totals, status, and dates.`,
                                context: {
                                    relatedCollections: collections.map(c => c.collection.name),
                                },
                            }, options)
                            collections.push(quoteCollection)
                        } catch (error: any) {
                            this.log.warn({ error: error.message }, '[AppGenerator] Failed to generate quote collection, continuing')
                        }
                    }
                }
            } catch (error: any) {
                this.log.error({ error: error.message }, '[AppGenerator] Failed to generate collection')
                throw error
            }
        }

        // Step 2: Generate flows (logic layer)
        if (includeFlows) {
            try {
                // Generate data fetching flows (e.g., fetch products from external APIs)
                const promptLower = request.prompt.toLowerCase()
                const collectionNames = collections.map(c => c.collection.name)
                
                // Check if we need a flow to fetch data from external sources
                if (promptLower.includes('ssactivewear') || promptLower.includes('sanmar') || promptLower.includes('fetch') || promptLower.includes('pull') || promptLower.includes('retrieve')) {
                    try {
                        const dataFetchFlow: FlowGenerationRequest = {
                            description: `${request.prompt}\n\nGenerate a flow that fetches product data from external APIs (SSActivewear, SanMar, etc.) and stores it in the products collection. Use HTTP request actions to fetch data, transform it if needed, and save to the collection.`,
                            context: {
                                collections: collectionNames,
                            },
                        }
                        const fetchFlow = await this.generateFlow(dataFetchFlow, options)
                        flows.push(fetchFlow)
                    } catch (error: any) {
                        this.log.warn({ error: error.message }, '[AppGenerator] Failed to generate data fetch flow, continuing')
                    }
                }
                
                // Generate main workflow flow
                const flowRequest: FlowGenerationRequest = {
                    description: `${request.prompt}\n\nGenerate automation flows for this app. Create flows that process data, handle business logic, and integrate with collections.`,
                    context: {
                        collections: collectionNames,
                    },
                }
                const flow = await this.generateFlow(flowRequest, options)
                flows.push(flow)
            } catch (error: any) {
                this.log.error({ error: error.message }, '[AppGenerator] Failed to generate flow')
                // Don't throw - continue with pages even if flow generation fails
            }
        }

        // Step 3: Generate pages (presentation layer)
        if (includePages) {
            try {
                const collectionNames = collections.map(c => c.collection.name)
                const flowNames = flows.map(f => f.flow.displayName)
                const promptLower = request.prompt.toLowerCase()
                
                // Generate multiple pages based on requirements (like Bolt.diy would)
                const pagesToGenerate: Array<{ description: string; title: string }> = []
                
                // Products/Inventory page - MUST be complete and functional
                if (promptLower.includes('product') || promptLower.includes('inventory') || promptLower.includes('item') || promptLower.includes('ssactivewear') || promptLower.includes('sanmar')) {
                    pagesToGenerate.push({
                        title: 'Products',
                        description: `${request.prompt}

CRITICAL: Generate a COMPLETE, FUNCTIONAL products page like Bolt.diy would create. The page must:
1. Start with HeadingBlock (h1: "Products") and TextBlock description
2. Use TableBlock or GridCardBlock with collectionName="products" (or similar) to DISPLAY products - this is REQUIRED
3. Optionally include FormBlock with collectionName="products" for adding products
4. Use LayoutBlock to organize: heading/description at top, then data table and form side-by-side
5. DO NOT use ProtectedBlock unless authentication is explicitly required
6. The page must be immediately usable - users should see products displayed in a table/grid

Available collections: ${collectionNames.join(', ')}`,
                    })
                }
                
                // Quote generator page - MUST be complete and functional
                if (promptLower.includes('quote') || promptLower.includes('invoice') || promptLower.includes('estimate')) {
                    pagesToGenerate.push({
                        title: 'Quote Generator',
                        description: `${request.prompt}

CRITICAL: Generate a COMPLETE, FUNCTIONAL quote generator page like Bolt.diy would create. The page must:
1. Start with HeadingBlock (h1: "Generate Quote") and TextBlock description
2. Use FormBlock with collectionName="customers" for customer selection - this is REQUIRED if customers collection exists
3. Use TableBlock or GridCardBlock with collectionName="products" for product selection - this is REQUIRED if products collection exists
4. Use FormBlock with collectionName="quotes" for quote details (customer, items, pricing, notes) - this is REQUIRED if quotes collection exists
5. Use LayoutBlock (2 columns) to organize customer selection and product selection side-by-side
6. Quote details form should be below in a full-width section
7. DO NOT use ProtectedBlock unless authentication is explicitly required
8. The page must be immediately usable - users should be able to select customer, products, and create quotes

Available collections: ${collectionNames.join(', ')}`,
                    })
                }
                
                // Customer management page - MUST be complete and functional
                if (promptLower.includes('customer') || promptLower.includes('client')) {
                    pagesToGenerate.push({
                        title: 'Customers',
                        description: `${request.prompt}

CRITICAL: Generate a COMPLETE, FUNCTIONAL customer management page like Bolt.diy would create. The page must:
1. Start with HeadingBlock (h1: "Customers") and TextBlock description
2. Use TableBlock with collectionName="customers" to LIST all customers - this is REQUIRED
3. Use FormBlock with collectionName="customers" to ADD/EDIT customers - this is REQUIRED
4. Use LayoutBlock (2 columns) to show table and form side-by-side
5. DO NOT use ProtectedBlock unless authentication is explicitly required
6. The page must be immediately usable - users should see customer list and be able to add/edit customers

Available collections: ${collectionNames.join(', ')}`,
                    })
                }
                
                // If no specific pages identified, generate a main dashboard - MUST be complete and functional
                if (pagesToGenerate.length === 0) {
                    pagesToGenerate.push({
                        title: 'Dashboard',
                        description: `${request.prompt}

CRITICAL: Generate a COMPLETE, FUNCTIONAL dashboard page like Bolt.diy would create. The page must:
1. Start with HeadingBlock (h1: "Dashboard") and TextBlock description
2. Use multiple data blocks: TableBlock, ChartsBlock, FormBlock, etc. - at least ONE data block is REQUIRED
3. Each data block MUST reference a collectionName from available collections
4. Use LayoutBlock (2-3 columns) to organize widgets side-by-side
5. Include actual functionality - users should see data, charts, and be able to interact
6. DO NOT use ProtectedBlock unless authentication is explicitly required
7. The page must be immediately usable

Available collections: ${collectionNames.join(', ')}`,
                    })
                }
                
                // Generate each page
                for (const pageSpec of pagesToGenerate) {
                    try {
                        const pageRequest: PageGenerationRequest = {
                            description: pageSpec.description,
                            context: {
                                collections: collectionNames,
                                flows: flowNames,
                            },
                        }
                        const page = await this.generatePage(pageRequest, options)
                        // Override title if specified
                        if (pageSpec.title) {
                            page.page.title = pageSpec.title
                        }
                        pages.push(page)
                    } catch (error: any) {
                        this.log.warn({ error: error.message, pageTitle: pageSpec.title }, '[AppGenerator] Failed to generate page, continuing')
                    }
                }
            } catch (error: any) {
                this.log.error({ error: error.message }, '[AppGenerator] Failed to generate pages')
                throw error
            }
        }

        const generationTime = Date.now() - startTime

        this.log.info(
            {
                collectionsCount: collections.length,
                pagesCount: pages.length,
                flowsCount: flows.length,
                generationTime,
            },
            '[AppGenerator] Complete app generated',
        )

        return {
            collections,
            pages,
            flows,
            metadata: {
                generationTime,
                tokensUsed: 0, // TODO: Track token usage from AI service
                model: options.model || 'gpt-4o',
            },
        }
    }
}

