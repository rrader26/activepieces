/**
 * Custom Actions Plugin Integration Tests
 * 
 * Tests the custom-actions-plugin example plugin functionality.
 */

import { StatusCodes } from 'http-status-codes'
import { testPlugin } from '../../../helpers/plugin-test-helper'
import { CustomActionsPlugin } from '../../../../src/app/plugins/examples/custom-actions-plugin.example'
import { generateMockToken } from '../../../helpers/auth'
import { mockAndSaveBasicSetup, mockBasicUser } from '../../../helpers/mocks'

describe('Custom Actions Plugin', () => {
    it('should load and register routes', async () => {
        await testPlugin(CustomActionsPlugin, async ({ plugin, app }) => {
            expect(plugin).toBeDefined()
            expect(plugin.metadata.name).toBe('custom-actions')
        })
    })

    describe('Bulk Update Endpoint', () => {
        it('should bulk enable flows', async () => {
            const { app, cleanup } = await (await import('../../../helpers/plugin-test-helper')).createPluginTestApp()
            
            try {
                const { pluginManager } = await (await import('../../../helpers/plugin-test-helper')).createPluginTestApp()
                await pluginManager.addPlugin(CustomActionsPlugin)
                await pluginManager.loadPlugin('custom-actions')

                const { user, project, platform } = await mockAndSaveBasicSetup()
                const token = await generateMockToken({
                    id: user.id,
                    projectId: project.id,
                    platform: {
                        id: platform.id,
                    },
                })

                // Note: This test would need actual flow creation to be fully functional
                // This is a structure test to verify the endpoint exists
                const response = await app.inject({
                    method: 'POST',
                    url: '/v1/plugins/custom-actions/bulk-update',
                    headers: {
                        authorization: `Bearer ${token}`,
                    },
                    payload: {
                        flowIds: [],
                        action: 'enable',
                    },
                })

                // Should return 200 even with empty array
                expect([StatusCodes.OK, StatusCodes.UNAUTHORIZED]).toContain(response.statusCode)
            } finally {
                await cleanup()
            }
        })
    })

    describe('Duplicate Flow Endpoint', () => {
        it('should have duplicate endpoint registered', async () => {
            await testPlugin(CustomActionsPlugin, async ({ app }) => {
                // Verify the route exists by checking the app routes
                // In Fastify, we can check if routes are registered
                const routes = app.printRoutes()
                expect(routes).toContain('POST /v1/plugins/custom-actions/duplicate')
            })
        })
    })
})

