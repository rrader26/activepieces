/**
 * Plugin Discovery
 * 
 * Provides functionality to discover and load plugins dynamically.
 * Inspired by NocoBase's plugin discovery system.
 */

import { FastifyInstance } from 'fastify'
import { readdir } from 'fs/promises'
import { join, resolve } from 'path'
import { ActivepiecesPlugin } from './activepieces-plugin'
import { PluginManager } from './plugin-manager'

export interface PluginDiscoveryOptions {
    /**
     * Directories to search for plugins
     */
    directories?: string[]
    
    /**
     * Pattern to match plugin files (default: glob patterns like *.plugin.ts, *plugin*.ts)
     */
    patterns?: string[]
    
    /**
     * Whether to recursively search subdirectories
     */
    recursive?: boolean
}

/**
 * Discovers plugins in the filesystem
 */
export class PluginDiscovery {
    private app: FastifyInstance
    private pluginManager: PluginManager

    constructor(app: FastifyInstance, pluginManager: PluginManager) {
        this.app = app
        this.pluginManager = pluginManager
    }

    /**
     * Discover plugins from a directory
     */
    async discoverFromDirectory(
        directory: string,
        options: PluginDiscoveryOptions = {}
    ): Promise<string[]> {
        const discovered: string[] = []
        const patterns = options.patterns || [
            '**/*.plugin.ts',
            '**/*plugin*.ts',
            '**/plugins/**/*.ts',
        ]

        try {
            const entries = await readdir(directory, { withFileTypes: true })
            
            for (const entry of entries) {
                const fullPath = join(directory, entry.name)
                
                if (entry.isDirectory() && options.recursive !== false) {
                    const subPlugins = await this.discoverFromDirectory(fullPath, options)
                    discovered.push(...subPlugins)
                } else if (entry.isFile() && entry.name.endsWith('.ts')) {
                    // Check if file matches any pattern
                    const matches = patterns.some((pattern: string) => {
                        // Convert glob pattern to regex
                        const regexPattern = pattern
                            .replace(/\*\*/g, '.*')
                            .replace(/\*/g, '[^/]*')
                            .replace(/\./g, '\\.')
                        const regex = new RegExp(regexPattern)
                        return regex.test(entry.name) || entry.name.includes('plugin')
                    })

                    if (matches) {
                        discovered.push(fullPath)
                    }
                }
            }
        } catch (error) {
            this.app.log.warn({ directory, error }, 'Failed to discover plugins from directory')
        }

        return discovered
    }

    /**
     * Load a plugin from a file path
     */
    async loadPluginFromPath(filePath: string): Promise<void> {
        try {
            // Resolve to absolute path
            const absolutePath = resolve(filePath)
            
            // Dynamic import
            const module = await import(absolutePath)
            
            // Find plugin class (exported class that extends ActivepiecesPlugin)
            const PluginClass = Object.values(module).find(
                (exported: any) =>
                    exported &&
                    typeof exported === 'function' &&
                    exported.prototype instanceof ActivepiecesPlugin
            ) as (new (app: FastifyInstance) => ActivepiecesPlugin) | undefined

            if (!PluginClass) {
                this.app.log.warn({ filePath }, 'No plugin class found in module')
                return
            }

            await this.pluginManager.addPlugin(PluginClass)
            const instance = new PluginClass(this.app)
            const plugin = this.pluginManager.getPlugin(instance.metadata.name)
            
            if (plugin) {
                await this.pluginManager.loadPlugin(plugin.metadata.name)
                this.app.log.info(
                    { pluginName: plugin.metadata.name, filePath },
                    'Plugin discovered and loaded'
                )
            }
        } catch (error) {
            this.app.log.error({ filePath, error }, 'Failed to load plugin from path')
            throw error
        }
    }

    /**
     * Discover and load all plugins from directories
     */
    async discoverAndLoad(options: PluginDiscoveryOptions = {}): Promise<void> {
        const directories = options.directories || [
            resolve(__dirname, 'examples'),
            // Add more default directories as needed
        ]

        const allPluginPaths: string[] = []

        for (const directory of directories) {
            const plugins = await this.discoverFromDirectory(directory, options)
            allPluginPaths.push(...plugins)
        }

        // Load all discovered plugins
        for (const pluginPath of allPluginPaths) {
            try {
                await this.loadPluginFromPath(pluginPath)
            } catch (error) {
                this.app.log.error(
                    { pluginPath, error },
                    'Failed to load discovered plugin'
                )
                // Continue loading other plugins even if one fails
            }
        }

        this.app.log.info(
            { count: allPluginPaths.length },
            'Plugin discovery completed'
        )
    }
}

