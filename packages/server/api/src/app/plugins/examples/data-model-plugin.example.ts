/**
 * Example: Data Model Plugin
 * 
 * This demonstrates how a plugin can extend the data model system.
 * In the future, this will integrate with the Collection Manager.
 */

import { FastifyInstance } from 'fastify'
import { ActivepiecesPlugin } from '../activepieces-plugin'

export class DataModelExamplePlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'data-model-example',
        version: '1.0.0',
        description: 'Example plugin that uses data models',
        dependencies: [], // Could depend on 'collection-manager' plugin
    }

    async beforeLoad(): Promise<void> {
        // Initialize data model connections, etc.
        this.logger.info('DataModelExamplePlugin: Preparing data models...')
    }

    async load(): Promise<void> {
        // In the future, this would register collections:
        // collectionManager.create({
        //     name: 'custom-flow-metadata',
        //     fields: [
        //         { name: 'flowId', type: 'relation', target: 'flows' },
        //         { name: 'customData', type: 'json' }
        //     ]
        // })

        // For now, just register API endpoints
        this.app.get('/api/plugins/data-model-example/collections', async (request, reply) => {
            return {
                message: 'Data model collections will be available here',
                // collections: await collectionManager.list()
            }
        })

        this.logger.info('DataModelExamplePlugin loaded')
    }
}

