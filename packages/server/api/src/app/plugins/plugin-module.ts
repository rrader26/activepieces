/**
 * Plugin Module
 * 
 * This module integrates the plugin system into Activepieces.
 * It can be registered in app.ts to enable plugin functionality.
 */

import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { Type } from '@sinclair/typebox'
import { StatusCodes } from 'http-status-codes'
import { PluginManager } from './plugin-manager'

// Export plugin manager instance (will be initialized in load)
export let pluginManager: PluginManager

export const pluginModule: FastifyPluginAsyncTypebox = async (app) => {
    // Initialize plugin manager
    pluginManager = new PluginManager(app)
    
    // Store plugin manager on app for easy access (useful for tests and other modules)
    ;(app as any).pluginManager = pluginManager

    // Register plugin manager endpoints
    app.get('/v1/plugins', async (request, reply) => {
        const plugins = pluginManager.listPlugins()
        const pluginsWithStatus = plugins.map(metadata => ({
            ...metadata,
            loaded: pluginManager.isPluginLoaded(metadata.name),
        }))
        return {
            plugins: pluginsWithStatus,
            total: plugins.length,
            loaded: pluginsWithStatus.filter(p => p.loaded).length,
        }
    })

    app.get<{
        Params: { name: string }
    }>('/v1/plugins/:name', {
        schema: {
            params: Type.Object({
                name: Type.String(),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    metadata: Type.Object({
                        name: Type.String(),
                        version: Type.String(),
                        description: Type.Optional(Type.String()),
                        author: Type.Optional(Type.String()),
                        dependencies: Type.Optional(Type.Array(Type.String())),
                    }),
                    loaded: Type.Boolean(),
                }),
                [StatusCodes.NOT_FOUND]: Type.Object({
                    error: Type.String(),
                }),
            },
        },
    }, async (request, reply) => {
        const plugin = pluginManager.getPlugin(request.params.name)
        if (!plugin) {
            return reply.code(404).send({ error: 'Plugin not found' })
        }
        return {
            metadata: plugin.metadata,
            loaded: pluginManager.isPluginLoaded(request.params.name),
        }
    })

    // Endpoint to get plugin routes/endpoints (for frontend discovery)
    app.get<{
        Params: { name: string }
    }>('/v1/plugins/:name/routes', {
        schema: {
            params: Type.Object({
                name: Type.String(),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    routes: Type.Array(Type.String()),
                }),
                [StatusCodes.NOT_FOUND]: Type.Object({
                    error: Type.String(),
                }),
            },
        },
    }, async (request, reply) => {
        const plugin = pluginManager.getPlugin(request.params.name)
        if (!plugin) {
            return reply.code(404).send({ error: 'Plugin not found' })
        }
        // In the future, plugins can register their routes here
        return {
            routes: [
                // Example routes - plugins can expose these
                `/v1/plugins/${request.params.name}/hello`,
            ],
        }
    })

    // Example: Load example plugins for testing
    // TODO: Remove or make configurable in production
    try {
        const { SimpleExamplePlugin } = await import('./examples/simple-plugin.example')
        await pluginManager.addPlugin(SimpleExamplePlugin)
        await pluginManager.loadPlugin('simple-example')
        app.log.info('Example plugin loaded for testing')

        // Load additional example plugins to demonstrate integration
        const { FlowAnalyticsPlugin } = await import('./examples/flow-analytics-plugin.example')
        await pluginManager.addPlugin(FlowAnalyticsPlugin)
        await pluginManager.loadPlugin('flow-analytics')
        app.log.info('Flow analytics plugin loaded')

        const { CustomActionsPlugin } = await import('./examples/custom-actions-plugin.example')
        await pluginManager.addPlugin(CustomActionsPlugin)
        await pluginManager.loadPlugin('custom-actions')
        app.log.info('Custom actions plugin loaded')

        // Load Collection Manager Plugin
        const { CollectionManagerPlugin } = await import('./collection-manager-plugin')
        await pluginManager.addPlugin(CollectionManagerPlugin)
        await pluginManager.loadPlugin('collection-manager')
        app.log.info('Collection Manager plugin loaded')

        // Load Page Manager Plugin
        const { PageManagerPlugin } = await import('../page-builder/page-manager-plugin')
        await pluginManager.addPlugin(PageManagerPlugin)
        await pluginManager.loadPlugin('page-manager')
        app.log.info('Page Manager plugin loaded')

        // Load Flowise Plugin
        const { FlobytePlugin } = await import('../flobyte/flobyte-plugin')
        await pluginManager.addPlugin(FlobytePlugin)
        await pluginManager.loadPlugin('flobyte')
        app.log.info('Flowise plugin loaded')
    } catch (error) {
        app.log.warn({ error }, 'Failed to load example plugins (this is okay)')
    }

    app.log.info('Plugin module initialized')
}

