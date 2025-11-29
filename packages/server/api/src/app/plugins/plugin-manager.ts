/**
 * Activepieces Plugin Manager
 * 
 * Manages plugin lifecycle, dependencies, and registration with Fastify.
 * Inspired by NocoBase's plugin system but adapted for Fastify.
 */

import { FastifyInstance } from 'fastify'
import { ActivepiecesPlugin, PluginMetadata } from './activepieces-plugin'

export interface PluginLoadOptions {
    enabled?: boolean
    config?: Record<string, any>
}

export class PluginManager {
    private plugins: Map<string, ActivepiecesPlugin> = new Map()
    private loadedPlugins: Set<string> = new Set()
    private app: FastifyInstance

    constructor(app: FastifyInstance) {
        this.app = app
    }

    /**
     * Add a plugin to the manager
     * Plugins are added but not loaded until loadPlugin() is called
     */
    async addPlugin(
        pluginClass: new (app: FastifyInstance) => ActivepiecesPlugin,
        options?: PluginLoadOptions
    ): Promise<void> {
        const instance = new pluginClass(this.app)
        const name = instance.metadata.name

        if (this.plugins.has(name)) {
            this.app.log.warn({ pluginName: name }, `Plugin ${name} already added, skipping`)
            return
        }

        // Inject plugin manager reference for getPlugin() method
        ;(instance as any).getPlugin = (pluginName: string) => this.plugins.get(pluginName)

        this.plugins.set(name, instance)
        await instance.afterAdd()

        this.app.log.info({ pluginName: name }, `Plugin ${name} added`)
    }

    /**
     * Load a plugin (call its load method)
     * Handles dependency resolution automatically
     */
    async loadPlugin(pluginName: string, options?: PluginLoadOptions): Promise<void> {
        if (this.loadedPlugins.has(pluginName)) {
            this.app.log.debug({ pluginName }, `Plugin ${pluginName} already loaded`)
            return
        }

        const plugin = this.plugins.get(pluginName)
        if (!plugin) {
            throw new Error(`Plugin ${pluginName} not found. Add it first with addPlugin().`)
        }

        // Load dependencies first
        if (plugin.metadata.dependencies) {
            for (const dep of plugin.metadata.dependencies) {
                if (!this.loadedPlugins.has(dep)) {
                    await this.loadPlugin(dep)
                }
            }
        }

        // Load the plugin
        try {
            await plugin.beforeLoad()
            await plugin.load()
            this.loadedPlugins.add(pluginName)
            this.app.log.info({ pluginName }, `Plugin ${pluginName} loaded successfully`)
        } catch (error) {
            this.app.log.error({ pluginName, error }, `Failed to load plugin ${pluginName}`)
            throw error
        }
    }

    /**
     * Load all added plugins
     */
    async loadAllPlugins(): Promise<void> {
        const pluginNames = Array.from(this.plugins.keys())
        
        for (const name of pluginNames) {
            if (!this.loadedPlugins.has(name)) {
                await this.loadPlugin(name)
            }
        }
    }

    /**
     * Unload a plugin
     */
    async unloadPlugin(pluginName: string): Promise<void> {
        const plugin = this.plugins.get(pluginName)
        if (!plugin) {
            return
        }

        await plugin.unload()
        this.loadedPlugins.delete(pluginName)
        this.app.log.info({ pluginName }, `Plugin ${pluginName} unloaded`)
    }

    /**
     * Get a plugin instance
     */
    getPlugin<T extends ActivepiecesPlugin>(name: string): T | undefined {
        return this.plugins.get(name) as T | undefined
    }

    /**
     * Check if a plugin is loaded
     */
    isPluginLoaded(name: string): boolean {
        return this.loadedPlugins.has(name)
    }

    /**
     * List all plugins
     */
    listPlugins(): PluginMetadata[] {
        return Array.from(this.plugins.values()).map(p => p.metadata)
    }
}

