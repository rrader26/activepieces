/**
 * Plugin Configuration Management
 * 
 * Manages plugin-specific configuration and settings.
 */

import { FastifyInstance } from 'fastify'
import { ActivepiecesPlugin } from './activepieces-plugin'

export interface PluginConfig {
    enabled: boolean
    config?: Record<string, any>
    [key: string]: any
}

export class PluginConfigManager {
    private app: FastifyInstance
    private configs: Map<string, PluginConfig> = new Map()

    constructor(app: FastifyInstance) {
        this.app = app
    }

    /**
     * Get configuration for a plugin
     */
    getConfig(pluginName: string): PluginConfig | undefined {
        return this.configs.get(pluginName)
    }

    /**
     * Set configuration for a plugin
     */
    setConfig(pluginName: string, config: Partial<PluginConfig>): void {
        const existing = this.configs.get(pluginName) || { enabled: true }
        this.configs.set(pluginName, { ...existing, ...config })
    }

    /**
     * Check if a plugin is enabled
     */
    isEnabled(pluginName: string): boolean {
        const config = this.configs.get(pluginName)
        return config?.enabled !== false // Default to enabled if not configured
    }

    /**
     * Enable a plugin
     */
    enable(pluginName: string): void {
        this.setConfig(pluginName, { enabled: true })
    }

    /**
     * Disable a plugin
     */
    disable(pluginName: string): void {
        this.setConfig(pluginName, { enabled: false })
    }

    /**
     * Get all configurations
     */
    getAllConfigs(): Map<string, PluginConfig> {
        return new Map(this.configs)
    }

    /**
     * Load configurations from environment variables
     * Format: PLUGIN_<PLUGIN_NAME>_<CONFIG_KEY>=value
     */
    loadFromEnvironment(): void {
        const prefix = 'PLUGIN_'
        
        for (const [key, value] of Object.entries(process.env)) {
            if (!key.startsWith(prefix)) {
                continue
            }

            // Parse PLUGIN_<PLUGIN_NAME>_<CONFIG_KEY>
            const rest = key.slice(prefix.length)
            const parts = rest.split('_')
            
            if (parts.length < 2) {
                continue
            }

            const pluginName = parts[0].toLowerCase().replace(/-/g, '-')
            const configKey = parts.slice(1).join('_').toLowerCase()

            if (!this.configs.has(pluginName)) {
                this.configs.set(pluginName, { enabled: true })
            }

            const config = this.configs.get(pluginName)!
            
            // Handle special keys
            if (configKey === 'enabled') {
                config.enabled = value === 'true' || value === '1'
            } else {
                if (!config.config) {
                    config.config = {}
                }
                
                // Try to parse as JSON, otherwise use as string
                try {
                    config.config[configKey] = JSON.parse(value!)
                } catch {
                    config.config[configKey] = value
                }
            }
        }

        this.app.log.info(
            { count: this.configs.size },
            'Plugin configurations loaded from environment'
        )
    }
}

