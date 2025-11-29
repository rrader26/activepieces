/**
 * Plugin Test Helper
 * 
 * Provides utilities for testing plugins in isolation and integration tests.
 * Inspired by NocoBase's mockServer but adapted for Fastify.
 */

import { FastifyInstance } from 'fastify'
import { initializeDatabase } from '../../src/app/database'
import { databaseConnection } from '../../src/app/database/database-connection'
import { setupServer } from '../../src/app/server'
import { PluginManager } from '../../src/app/plugins/plugin-manager'
import { ActivepiecesPlugin } from '../../src/app/plugins/activepieces-plugin'

export interface PluginTestContext {
    app: FastifyInstance
    pluginManager: PluginManager
    cleanup: () => Promise<void>
}

/**
 * Creates a test Fastify instance with plugin manager for testing plugins
 */
export async function createPluginTestApp(): Promise<PluginTestContext> {
    await initializeDatabase({ runMigrations: false })
    const app = await setupServer()
    
    const cleanup = async () => {
        await databaseConnection().destroy()
    }
    
    // Get the plugin manager from the app (it's registered in plugin-module)
    // Wait a bit for plugin module to initialize
    await new Promise(resolve => setTimeout(resolve, 200))
    let pluginManager = (app as any).pluginManager as PluginManager | undefined
    
    if (!pluginManager) {
        // If not found, create a new one for testing
        const { PluginManager } = await import('../../src/app/plugins/plugin-manager')
        pluginManager = new PluginManager(app)
        ;(app as any).pluginManager = pluginManager
    }

    return {
        app,
        pluginManager,
        cleanup,
    }
}

/**
 * Creates a minimal test app without database (for unit tests)
 */
export async function createMinimalPluginTestApp(): Promise<{
    app: FastifyInstance
    pluginManager: PluginManager
}> {
    const { fastify } = await import('fastify')
    const app = fastify({
        logger: false,
    })
    
    const pluginManager = new PluginManager(app)
    
    // Store plugin manager on app for easy access
    ;(app as any).pluginManager = pluginManager

    return {
        app,
        pluginManager,
    }
}

/**
 * Helper to test a plugin in isolation
 */
export async function testPlugin<T extends ActivepiecesPlugin>(
    PluginClass: new (app: FastifyInstance) => T,
    testFn: (context: { plugin: T; app: FastifyInstance; pluginManager: PluginManager }) => Promise<void> | void
): Promise<void> {
    const { app, pluginManager, cleanup } = await createPluginTestApp()
    
    try {
        await pluginManager.addPlugin(PluginClass)
        await pluginManager.loadPlugin(PluginClass.name)
        
        const plugin = pluginManager.getPlugin<T>(PluginClass.name)
        if (!plugin) {
            throw new Error(`Plugin ${PluginClass.name} not found after loading`)
        }

        await testFn({ plugin, app, pluginManager })
    } finally {
        await cleanup()
    }
}

/**
 * Helper to test multiple plugins together
 */
export async function testPlugins(
    plugins: Array<new (app: FastifyInstance) => ActivepiecesPlugin>,
    testFn: (context: { app: FastifyInstance; pluginManager: PluginManager }) => Promise<void> | void
): Promise<void> {
    const { app, pluginManager, cleanup } = await createPluginTestApp()
    
    try {
        for (const PluginClass of plugins) {
            await pluginManager.addPlugin(PluginClass)
        }
        
        await pluginManager.loadAllPlugins()
        
        await testFn({ app, pluginManager })
    } finally {
        await cleanup()
    }
}

