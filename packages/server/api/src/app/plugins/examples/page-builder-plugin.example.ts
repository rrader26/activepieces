/**
 * Example: Page Builder Plugin
 * 
 * This demonstrates how a plugin can provide page builder blocks.
 * In the future, this will integrate with the Visual Page Builder.
 */

import { FastifyInstance } from 'fastify'
import { ActivepiecesPlugin } from '../activepieces-plugin'

export class PageBuilderExamplePlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'page-builder-example',
        version: '1.0.0',
        description: 'Example plugin that provides page builder blocks',
        dependencies: ['data-model-example'], // Depends on data model plugin
    }

    async load(): Promise<void> {
        // In the future, this would register blocks:
        // blockManager.register({
        //     name: 'flow-analytics',
        //     component: FlowAnalyticsBlock,
        //     settings: FlowAnalyticsSettings
        // })

        // For now, register API endpoints for block definitions
        this.app.get('/api/plugins/page-builder-example/blocks', async (request, reply) => {
            return {
                blocks: [
                    {
                        name: 'flow-analytics',
                        type: 'chart',
                        description: 'Display flow analytics',
                    },
                    {
                        name: 'flow-list',
                        type: 'list',
                        description: 'Display list of flows',
                    },
                ],
            }
        })

        this.logger.info('PageBuilderExamplePlugin loaded')
    }
}

