/**
 * Activepieces Plugin Base Class
 * 
 * This is the base class for all plugins in Activepieces.
 * It provides a bridge between NocoBase's plugin architecture
 * and Fastify's plugin system.
 */

import { FastifyInstance, FastifyPluginOptions } from 'fastify'
import { FastifyBaseLogger } from 'fastify'

export interface PluginMetadata {
    name: string
    version: string
    description?: string
    author?: string
    dependencies?: string[] // Plugin names this plugin depends on
}

export abstract class ActivepiecesPlugin {
    abstract metadata: PluginMetadata

    protected app: FastifyInstance
    protected logger: FastifyBaseLogger

    constructor(app: FastifyInstance) {
        this.app = app
        this.logger = app.log
    }

    /**
     * Called immediately after plugin is added to the plugin manager
     * Use this for initialization that doesn't require async operations
     */
    async afterAdd(): Promise<void> {
        // Override in subclasses
    }

    /**
     * Called before the plugin is loaded
     * Use this for setup that needs to happen before routes/controllers
     */
    async beforeLoad(): Promise<void> {
        // Override in subclasses
    }

    /**
     * Main load method - register routes, controllers, services here
     * This is where most plugin functionality should be implemented
     */
    abstract load(): Promise<void> | void

    /**
     * Called when plugin is being unloaded/removed
     * Use this for cleanup
     */
    async unload(): Promise<void> {
        // Override in subclasses for cleanup
    }

    /**
     * Register Fastify routes for this plugin
     * Helper method to make route registration easier
     */
    protected registerRoutes(
        routes: (app: FastifyInstance) => Promise<void> | void,
        options?: FastifyPluginOptions
    ): void {
        // app.register returns FastifyInstance, but we don't need to await it
        // The routes will be registered synchronously
        this.app.register(routes, options || {})
    }

    /**
     * Get plugin instance by name
     * Useful for plugins that depend on other plugins
     */
    protected getPlugin<T extends ActivepiecesPlugin>(name: string): T | undefined {
        // This will be implemented by PluginManager
        return undefined
    }
}

