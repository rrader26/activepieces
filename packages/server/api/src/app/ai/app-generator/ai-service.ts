import { SUPPORTED_AI_PROVIDERS, createAIModel, AIUsageFeature } from '@activepieces/common-ai'
import { FastifyBaseLogger } from 'fastify'
import { generateText } from 'ai'
import { LanguageModelV2 } from '@ai-sdk/provider'
import { ActivepiecesError, ErrorCode } from '@activepieces/shared'

export interface AIGenerationOptions {
    provider?: string
    model?: string
    temperature?: number
    maxTokens?: number
    apiUrl?: string
    engineToken?: string
}

export interface AIGenerationResult {
    text: string
    usage?: {
        promptTokens: number
        completionTokens: number
        totalTokens: number
    }
    model: string
    provider: string
}

export class AIService {
    constructor(
        private readonly log: FastifyBaseLogger,
        private readonly apiUrl: string,
        private readonly engineToken: string,
    ) {}

    async generateText(
        prompt: string,
        options: AIGenerationOptions = {},
    ): Promise<AIGenerationResult> {
        const provider = options.provider || 'openai'
        const providerConfig = SUPPORTED_AI_PROVIDERS.find(p => p.provider === provider)

        if (!providerConfig) {
            throw new ActivepiecesError({
                code: ErrorCode.AI_MODEL_NOT_SUPPORTED,
                params: {
                    provider,
                    model: options.model || 'unknown',
                },
            })
        }

        // Get model instance
        const modelName = options.model || providerConfig.languageModels[0]?.instance.modelId
        if (!modelName) {
            throw new ActivepiecesError({
                code: ErrorCode.AI_MODEL_NOT_SUPPORTED,
                params: {
                    provider,
                    model: 'default',
                },
            })
        }

        const modelConfig = providerConfig.languageModels.find(
            m => m.instance.modelId === modelName,
        )

        if (!modelConfig) {
            throw new ActivepiecesError({
                code: ErrorCode.AI_MODEL_NOT_SUPPORTED,
                params: {
                    provider,
                    model: modelName,
                },
            })
        }

        const modelInstance = modelConfig.instance as LanguageModelV2

        // Create AI model using ActivePieces infrastructure
        const baseURL = options.apiUrl || `${this.apiUrl}v1/ai-providers/proxy/${provider}`
        const model = createAIModel({
            providerName: provider,
            modelInstance,
            engineToken: options.engineToken || this.engineToken,
            baseURL,
            metadata: {
                feature: AIUsageFeature.TEXT_AI,
            },
            openaiResponsesModel: true,
        })

        try {
            const response = await generateText({
                model,
                prompt,
                temperature: options.temperature ?? 0.7,
                maxOutputTokens: options.maxTokens ?? 4000,
            })

            return {
                text: response.text,
                usage: response.usage
                    ? {
                          promptTokens: (response.usage as any).promptTokens || 0,
                          completionTokens: (response.usage as any).completionTokens || 0,
                          totalTokens: (response.usage as any).totalTokens || 0,
                      }
                    : undefined,
                model: modelName,
                provider,
            }
        } catch (error: any) {
            this.log.error({ error, message: error.message }, '[AIService] Error generating text')
            throw new ActivepiecesError({
                code: ErrorCode.ENGINE_OPERATION_FAILURE,
                params: {
                    message: `Failed to generate text: ${error.message || 'Unknown error'}`,
                },
            })
        }
    }

    async generateJSON<T>(
        prompt: string,
        options: AIGenerationOptions = {},
    ): Promise<T> {
        // Add JSON format instruction to prompt
        const jsonPrompt = `${prompt}\n\nIMPORTANT: Return ONLY valid JSON. No markdown, no code blocks, no additional text. Just the raw JSON object.`

        const result = await this.generateText(jsonPrompt, {
            ...options,
            temperature: options.temperature ?? 0.3, // Lower temperature for more deterministic JSON
            maxTokens: options.maxTokens ?? 8000, // Increased default for complex JSON structures
        })

        try {
            // Try to extract JSON from response (in case LLM wrapped it in markdown)
            let jsonText = result.text.trim()

            // Remove markdown code blocks if present
            if (jsonText.startsWith('```json')) {
                jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '')
            } else if (jsonText.startsWith('```')) {
                jsonText = jsonText.replace(/^```\s*/, '').replace(/\s*```$/, '')
            }

            return JSON.parse(jsonText) as T
        } catch (error: any) {
            this.log.error(
                { error: error.message, text: result.text?.substring(0, 200) },
                '[AIService] Failed to parse JSON response',
            )
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Failed to parse JSON response: ${error.message}. Response: ${result.text.substring(0, 200)}`,
                },
            })
        }
    }
}

