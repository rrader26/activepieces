/**
 * Plugin Discovery Integration Tests
 * 
 * Tests the plugin discovery functionality.
 */

import { FastifyInstance } from 'fastify'
import { createMinimalPluginTestApp } from '../../../helpers/plugin-test-helper'
import { PluginDiscovery } from '../../../../src/app/plugins/plugin-discovery'
import { PluginManager } from '../../../../src/app/plugins/plugin-manager'
import { ActivepiecesPlugin } from '../../../../src/app/plugins/activepieces-plugin'
import { writeFile, mkdir, rm } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'

describe('Plugin Discovery', () => {
    let app: FastifyInstance
    let pluginManager: PluginManager
    let discovery: PluginDiscovery
    let testDir: string

    beforeEach(async () => {
        const context = await createMinimalPluginTestApp()
        app = context.app
        pluginManager = context.pluginManager
        discovery = new PluginDiscovery(app, pluginManager)

        // Create temporary directory for test plugins
        testDir = join(tmpdir(), `plugin-test-${Date.now()}`)
        await mkdir(testDir, { recursive: true })
    })

    afterEach(async () => {
        // Cleanup test directory
        try {
            await rm(testDir, { recursive: true, force: true })
        } catch {
            // Ignore cleanup errors
        }
    })

    it('should discover plugins from directory', async () => {
        // Create a test plugin file
        const pluginContent = `
import { ActivepiecesPlugin } from '../../../../src/app/plugins/activepieces-plugin'

export class TestDiscoveredPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'test-discovered-plugin',
        version: '1.0.0',
    }

    async load(): Promise<void> {
        // Plugin loaded
    }
}
`
        const pluginFile = join(testDir, 'test-plugin.ts')
        await writeFile(pluginFile, pluginContent)

        const discovered = await discovery.discoverFromDirectory(testDir)
        expect(discovered.length).toBeGreaterThan(0)
        expect(discovered.some(p => p.includes('test-plugin.ts'))).toBe(true)
    })

    it('should load plugin from path', async () => {
        // Create a test plugin file
        const pluginContent = `
import { ActivepiecesPlugin } from '../../../../src/app/plugins/activepieces-plugin'

export class TestLoadPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'test-load-plugin',
        version: '1.0.0',
    }

    async load(): Promise<void> {
        // Plugin loaded
    }
}
`
        const pluginFile = join(testDir, 'test-load-plugin.ts')
        await writeFile(pluginFile, pluginContent)

        await discovery.loadPluginFromPath(pluginFile)

        const plugin = pluginManager.getPlugin('test-load-plugin')
        expect(plugin).toBeDefined()
        expect(pluginManager.isPluginLoaded('test-load-plugin')).toBe(true)
    })

    it('should handle invalid plugin files gracefully', async () => {
        // Create an invalid plugin file (no plugin class)
        const invalidContent = `
export const notAPlugin = 'test'
`
        const invalidFile = join(testDir, 'invalid-plugin.ts')
        await writeFile(invalidFile, invalidContent)

        // Should not throw, but log a warning
        await expect(discovery.loadPluginFromPath(invalidFile)).resolves.not.toThrow()
    })
})

