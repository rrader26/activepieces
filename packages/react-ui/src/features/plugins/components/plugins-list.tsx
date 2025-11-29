/**
 * Plugins List Component
 * 
 * A simple component to display and test plugins
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { pluginsHooks } from '../lib/plugins-hooks'

export function PluginsList() {
    const { data, isLoading, error } = pluginsHooks.useList()

    if (isLoading) {
        return <div>Loading plugins...</div>
    }

    if (error) {
        return <div>Error loading plugins: {String(error)}</div>
    }

    if (!data || data.plugins.length === 0) {
        return <div>No plugins found</div>
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Plugins</h2>
                <div className="text-sm text-muted-foreground">
                    {data.loaded} of {data.total} loaded
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {data.plugins.map((plugin) => (
                    <Card key={plugin.name}>
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                <span>{plugin.name}</span>
                                {plugin.loaded && (
                                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                                        Loaded
                                    </span>
                                )}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                <div className="text-sm">
                                    <strong>Version:</strong> {plugin.version}
                                </div>
                                {plugin.description && (
                                    <div className="text-sm text-muted-foreground">
                                        {plugin.description}
                                    </div>
                                )}
                                {plugin.author && (
                                    <div className="text-xs text-muted-foreground">
                                        by {plugin.author}
                                    </div>
                                )}
                                {plugin.dependencies && plugin.dependencies.length > 0 && (
                                    <div className="text-xs">
                                        <strong>Dependencies:</strong>{' '}
                                        {plugin.dependencies.join(', ')}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    )
}

