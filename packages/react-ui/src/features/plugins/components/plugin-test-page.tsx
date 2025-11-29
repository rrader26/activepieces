/**
 * Plugin Test Page
 * 
 * A test page to interact with plugins and test the plugin system
 */

import { Button } from '@/components/ui/button'
import { pluginsHooks } from '../lib/plugins-hooks'
import { PluginsList } from './plugins-list'

export function PluginTestPage() {
    const { data: pluginsData } = pluginsHooks.useList()
    const { data: simplePlugin } = pluginsHooks.useGet('simple-example')

    const testSimplePlugin = async () => {
        try {
            const response = await fetch('/api/v1/plugins/simple-example/hello')
            const data = await response.json()
            alert(`Plugin Response: ${JSON.stringify(data, null, 2)}`)
        } catch (error) {
            alert(`Error: ${String(error)}`)
        }
    }

    const testEchoEndpoint = async () => {
        try {
            const response = await fetch('/api/v1/plugins/simple-example/echo', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: 'Hello from frontend!', timestamp: new Date().toISOString() }),
            })
            const data = await response.json()
            alert(`Echo Response: ${JSON.stringify(data, null, 2)}`)
        } catch (error) {
            alert(`Error: ${String(error)}`)
        }
    }

    return (
        <div className="container mx-auto p-6 space-y-6">
            <div className="border-b pb-4">
                <h1 className="text-3xl font-bold">Plugin System Test</h1>
                <p className="text-muted-foreground mt-2">
                    Test and explore the plugin system. This page demonstrates how plugins work in Activepieces.
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold">Plugin Information</h2>
                    {simplePlugin && (
                        <div className="border rounded-lg p-4 space-y-2">
                            <div>
                                <strong>Name:</strong> {simplePlugin.name}
                            </div>
                            <div>
                                <strong>Version:</strong> {simplePlugin.version}
                            </div>
                            <div>
                                <strong>Status:</strong>{' '}
                                <span className={simplePlugin.loaded ? 'text-green-600' : 'text-gray-600'}>
                                    {simplePlugin.loaded ? '✅ Loaded' : '❌ Not Loaded'}
                                </span>
                            </div>
                            {simplePlugin.description && (
                                <div>
                                    <strong>Description:</strong> {simplePlugin.description}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="space-y-4">
                    <h2 className="text-xl font-semibold">Test Plugin Endpoints</h2>
                    <div className="space-y-2">
                        <Button onClick={testSimplePlugin} variant="default">
                            Test /api/plugins/simple-example/hello
                        </Button>
                        <Button onClick={testEchoEndpoint} variant="default">
                            Test /api/plugins/simple-example/echo (POST)
                        </Button>
                    </div>
                </div>
            </div>

            <div>
                <h2 className="text-xl font-semibold mb-4">All Plugins</h2>
                <PluginsList />
            </div>

            {pluginsData && (
                <div className="mt-6 p-4 bg-muted rounded-lg">
                    <h3 className="font-semibold mb-2">Plugin System Stats</h3>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                        <div>
                            <div className="text-muted-foreground">Total Plugins</div>
                            <div className="text-2xl font-bold">{pluginsData.total}</div>
                        </div>
                        <div>
                            <div className="text-muted-foreground">Loaded</div>
                            <div className="text-2xl font-bold text-green-600">{pluginsData.loaded}</div>
                        </div>
                        <div>
                            <div className="text-muted-foreground">Available</div>
                            <div className="text-2xl font-bold text-blue-600">
                                {pluginsData.total - pluginsData.loaded}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

