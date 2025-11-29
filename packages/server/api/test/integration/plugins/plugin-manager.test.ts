/**
 * Plugin Manager Integration Tests
 * 
 * Tests the plugin manager functionality including:
 * - Plugin registration
 * - Plugin loading
 * - Dependency resolution
 * - Plugin lifecycle hooks
 */

import { FastifyInstance } from 'fastify'
import { StatusCodes } from 'http-status-codes'
import { createPluginTestApp, testPlugin } from '../../../helpers/plugin-test-helper'
import { PluginManager } from '../../../../src/app/plugins/plugin-manager'
import { ActivepiecesPlugin } from '../../../../src/app/plugins/activepieces-plugin'

describe('Plugin Manager', () => {
    let context: Awaited<ReturnType<typeof createPluginTestApp>>

    beforeEach(async () => {
        context = await createPluginTestApp()
    })

    afterEach(async () => {
        await context.cleanup()
    })

    describe('Plugin Registration', () => {
        it('should register a plugin', async () => {
            class TestPlugin extends ActivepiecesPlugin {
                metadata = {
                    name: 'test-plugin',
                    version: '1.0.0',
                }

                async load(): Promise<void> {
                    // Plugin loaded
                }
            }

            await context.pluginManager.addPlugin(TestPlugin)
            const plugin = context.pluginManager.getPlugin('test-plugin')

            expect(plugin).toBeDefined()
            expect(plugin?.metadata.name).toBe('test-plugin')
        })

        it('should not register duplicate plugins', async () => {
            class TestPlugin extends ActivepiecesPlugin {
                metadata = {
                    name: 'test-plugin',
                    version: '1.0.0',
                }

                async load(): Promise<void> {
                    // Plugin loaded
                }
            }

            await context.pluginManager.addPlugin(TestPlugin)
            await context.pluginManager.addPlugin(TestPlugin)

            const plugins = context.pluginManager.listPlugins()
            expect(plugins.filter(p => p.name === 'test-plugin')).toHaveLength(1)
        })
    })

    describe('Plugin Loading', () => {
        it('should load a plugin', async () => {
            let loaded = false

            class TestPlugin extends ActivepiecesPlugin {
                metadata = {
                    name: 'test-plugin',
                    version: '1.0.0',
                }

                async load(): Promise<void> {
                    loaded = true
                }
            }

            await context.pluginManager.addPlugin(TestPlugin)
            await context.pluginManager.loadPlugin('test-plugin')

            expect(loaded).toBe(true)
            expect(context.pluginManager.isPluginLoaded('test-plugin')).toBe(true)
        })

        it('should call beforeLoad hook', async () => {
            let beforeLoadCalled = false

            class TestPlugin extends ActivepiecesPlugin {
                metadata = {
                    name: 'test-plugin',
                    version: '1.0.0',
                }

                async beforeLoad(): Promise<void> {
                    beforeLoadCalled = true
                }

                async load(): Promise<void> {
                    // Plugin loaded
                }
            }

            await context.pluginManager.addPlugin(TestPlugin)
            await context.pluginManager.loadPlugin('test-plugin')

            expect(beforeLoadCalled).toBe(true)
        })

        it('should call afterAdd hook', async () => {
            let afterAddCalled = false

            class TestPlugin extends ActivepiecesPlugin {
                metadata = {
                    name: 'test-plugin',
                    version: '1.0.0',
                }

                async afterAdd(): Promise<void> {
                    afterAddCalled = true
                }

                async load(): Promise<void> {
                    // Plugin loaded
                }
            }

            await context.pluginManager.addPlugin(TestPlugin)

            expect(afterAddCalled).toBe(true)
        })
    })

    describe('Dependency Resolution', () => {
        it('should load dependencies before plugin', async () => {
            const loadOrder: string[] = []

            class DependencyPlugin extends ActivepiecesPlugin {
                metadata = {
                    name: 'dependency-plugin',
                    version: '1.0.0',
                }

                async load(): Promise<void> {
                    loadOrder.push('dependency-plugin')
                }
            }

            class MainPlugin extends ActivepiecesPlugin {
                metadata = {
                    name: 'main-plugin',
                    version: '1.0.0',
                    dependencies: ['dependency-plugin'],
                }

                async load(): Promise<void> {
                    loadOrder.push('main-plugin')
                }
            }

            await context.pluginManager.addPlugin(DependencyPlugin)
            await context.pluginManager.addPlugin(MainPlugin)
            await context.pluginManager.loadPlugin('main-plugin')

            expect(loadOrder).toEqual(['dependency-plugin', 'main-plugin'])
        })

        it('should handle missing dependencies', async () => {
            class MainPlugin extends ActivepiecesPlugin {
                metadata = {
                    name: 'main-plugin',
                    version: '1.0.0',
                    dependencies: ['missing-plugin'],
                }

                async load(): Promise<void> {
                    // Plugin loaded
                }
            }

            await context.pluginManager.addPlugin(MainPlugin)

            await expect(
                context.pluginManager.loadPlugin('main-plugin')
            ).rejects.toThrow('Plugin missing-plugin not found')
        })
    })

    describe('Plugin Unloading', () => {
        it('should unload a plugin', async () => {
            let unloadCalled = false

            class TestPlugin extends ActivepiecesPlugin {
                metadata = {
                    name: 'test-plugin',
                    version: '1.0.0',
                }

                async load(): Promise<void> {
                    // Plugin loaded
                }

                async unload(): Promise<void> {
                    unloadCalled = true
                }
            }

            await context.pluginManager.addPlugin(TestPlugin)
            await context.pluginManager.loadPlugin('test-plugin')
            await context.pluginManager.unloadPlugin('test-plugin')

            expect(unloadCalled).toBe(true)
            expect(context.pluginManager.isPluginLoaded('test-plugin')).toBe(false)
        })
    })

    describe('Plugin Listing', () => {
        it('should list all plugins', async () => {
            class Plugin1 extends ActivepiecesPlugin {
                metadata = {
                    name: 'plugin-1',
                    version: '1.0.0',
                }

                async load(): Promise<void> {}
            }

            class Plugin2 extends ActivepiecesPlugin {
                metadata = {
                    name: 'plugin-2',
                    version: '1.0.0',
                }

                async load(): Promise<void> {}
            }

            await context.pluginManager.addPlugin(Plugin1)
            await context.pluginManager.addPlugin(Plugin2)

            const plugins = context.pluginManager.listPlugins()
            expect(plugins).toHaveLength(2)
            expect(plugins.map(p => p.name)).toContain('plugin-1')
            expect(plugins.map(p => p.name)).toContain('plugin-2')
        })
    })
})

describe('Plugin Manager API Endpoints', () => {
    let context: Awaited<ReturnType<typeof createPluginTestApp>>

    beforeEach(async () => {
        context = await createPluginTestApp()
    })

    afterEach(async () => {
        await context.cleanup()
    })

    it('should list plugins via API', async () => {
        class TestPlugin extends ActivepiecesPlugin {
            metadata = {
                name: 'test-plugin',
                version: '1.0.0',
                description: 'Test plugin',
            }

            async load(): Promise<void> {}
        }

        await context.pluginManager.addPlugin(TestPlugin)
        await context.pluginManager.loadPlugin('test-plugin')

        const response = await context.app.inject({
            method: 'GET',
            url: '/v1/plugins',
        })

        expect(response.statusCode).toBe(StatusCodes.OK)
        const body = JSON.parse(response.body)
        expect(body.plugins).toBeDefined()
        expect(body.total).toBeGreaterThan(0)
    })

    it('should get plugin details via API', async () => {
        class TestPlugin extends ActivepiecesPlugin {
            metadata = {
                name: 'test-plugin',
                version: '1.0.0',
                description: 'Test plugin',
            }

            async load(): Promise<void> {}
        }

        await context.pluginManager.addPlugin(TestPlugin)
        await context.pluginManager.loadPlugin('test-plugin')

        const response = await context.app.inject({
            method: 'GET',
            url: '/v1/plugins/test-plugin',
        })

        expect(response.statusCode).toBe(StatusCodes.OK)
        const body = JSON.parse(response.body)
        expect(body.metadata.name).toBe('test-plugin')
        expect(body.loaded).toBe(true)
    })

    it('should return 404 for non-existent plugin', async () => {
        const response = await context.app.inject({
            method: 'GET',
            url: '/v1/plugins/non-existent',
        })

        expect(response.statusCode).toBe(StatusCodes.NOT_FOUND)
    })
})

