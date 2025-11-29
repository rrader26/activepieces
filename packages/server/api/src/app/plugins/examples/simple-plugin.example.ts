/**
 * Example: Simple Plugin
 * 
 * This demonstrates how to create a basic plugin for Activepieces.
 * Plugins can register routes, services, and extend functionality.
 */

import { FastifyInstance } from 'fastify'
import { ActivepiecesPlugin } from '../activepieces-plugin'

export class SimpleExamplePlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'simple-example',
        version: '1.0.0',
        description: 'A simple example plugin demonstrating plugin capabilities',
    }

    async load(): Promise<void> {
        // Register routes
        this.app.get('/v1/plugins/simple-example/hello', async (request, reply) => {
            return {
                message: 'Hello from SimpleExamplePlugin!',
                plugin: this.metadata.name,
                version: this.metadata.version,
            }
        })

        // Register a service endpoint
        this.app.post('/v1/plugins/simple-example/echo', async (request, reply) => {
            return {
                echo: request.body,
                timestamp: new Date().toISOString(),
            }
        })

        this.logger.info('SimpleExamplePlugin loaded')
    }
}

