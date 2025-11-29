# Activepieces Plugin System

A flexible plugin system for extending Activepieces functionality, inspired by NocoBase's plugin architecture but adapted for Fastify.

## Overview

The plugin system allows you to:
- Add custom API endpoints
- Extend existing functionality
- Create reusable modules
- Manage plugin dependencies
- Configure plugins dynamically

## Creating a Plugin

### Basic Plugin Structure

```typescript
import { ActivepiecesPlugin } from './activepieces-plugin'

export class MyPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'my-plugin',
        version: '1.0.0',
        description: 'My custom plugin',
        dependencies: [], // Optional: list of plugin names this depends on
    }

    async load(): Promise<void> {
        // Register routes, services, etc.
        this.app.get('/v1/my-plugin/hello', async (request, reply) => {
            return { message: 'Hello from my plugin!' }
        })
    }
}
```

### Plugin Lifecycle Hooks

Plugins have several lifecycle hooks:

- `afterAdd()` - Called immediately after plugin is added (synchronous initialization)
- `beforeLoad()` - Called before the plugin is loaded (setup that needs to happen before routes)
- `load()` - Main load method where you register routes, controllers, services
- `unload()` - Called when plugin is being unloaded (cleanup)

### Example: Custom Actions Plugin

See `examples/custom-actions-plugin.example.ts` for a complete example that:
- Adds bulk flow operations
- Adds flow duplication functionality
- Integrates with existing Activepieces services

## Plugin Registration

### Manual Registration

```typescript
import { pluginManager } from './plugins/plugin-module'
import { MyPlugin } from './my-plugin'

await pluginManager.addPlugin(MyPlugin)
await pluginManager.loadPlugin('my-plugin')
```

### Automatic Discovery

The plugin system can automatically discover plugins from directories:

```typescript
import { PluginDiscovery } from './plugins/plugin-discovery'

const discovery = new PluginDiscovery(app, pluginManager)
await discovery.discoverAndLoad({
    directories: ['./plugins', './custom-plugins'],
    recursive: true,
})
```

## Plugin Configuration

Plugins can be configured via environment variables:

```bash
# Enable/disable a plugin
PLUGIN_MY_PLUGIN_ENABLED=true

# Plugin-specific configuration
PLUGIN_MY_PLUGIN_CONFIG_API_KEY=your-api-key
PLUGIN_MY_PLUGIN_CONFIG_TIMEOUT=5000
```

Or programmatically:

```typescript
import { PluginConfigManager } from './plugins/plugin-config'

const configManager = new PluginConfigManager(app)
configManager.setConfig('my-plugin', {
    enabled: true,
    config: {
        apiKey: 'your-api-key',
        timeout: 5000,
    },
})
```

## Plugin Dependencies

Plugins can declare dependencies on other plugins:

```typescript
export class DependentPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'dependent-plugin',
        version: '1.0.0',
        dependencies: ['my-plugin'], // Will load my-plugin first
    }

    async load(): Promise<void> {
        // Access the dependency
        const myPlugin = this.getPlugin<MyPlugin>('my-plugin')
        if (myPlugin) {
            // Use myPlugin functionality
        }
    }
}
```

## Testing Plugins

### Using the Test Helper

```typescript
import { testPlugin } from '../../../helpers/plugin-test-helper'
import { MyPlugin } from '../../../../src/app/plugins/my-plugin'

describe('My Plugin', () => {
    it('should load and register routes', async () => {
        await testPlugin(MyPlugin, async ({ plugin, app }) => {
            expect(plugin).toBeDefined()
            
            const response = await app.inject({
                method: 'GET',
                url: '/v1/my-plugin/hello',
            })
            
            expect(response.statusCode).toBe(200)
        })
    })
})
```

### Testing Multiple Plugins

```typescript
import { testPlugins } from '../../../helpers/plugin-test-helper'

await testPlugins([Plugin1, Plugin2], async ({ app, pluginManager }) => {
    // Test interaction between plugins
})
```

### Manual Test Setup

```typescript
import { createPluginTestApp } from '../../../helpers/plugin-test-helper'

const { app, pluginManager, cleanup } = await createPluginTestApp()

try {
    await pluginManager.addPlugin(MyPlugin)
    await pluginManager.loadPlugin('my-plugin')
    
    // Your tests here
} finally {
    await cleanup()
}
```

## API Endpoints

The plugin system provides several API endpoints:

### List All Plugins

```http
GET /v1/plugins
```

Response:
```json
{
  "plugins": [
    {
      "name": "my-plugin",
      "version": "1.0.0",
      "description": "My custom plugin",
      "loaded": true
    }
  ],
  "total": 1,
  "loaded": 1
}
```

### Get Plugin Details

```http
GET /v1/plugins/:name
```

### Get Plugin Routes

```http
GET /v1/plugins/:name/routes
```

## Best Practices

1. **Naming**: Use kebab-case for plugin names (e.g., `my-plugin`)
2. **Versioning**: Follow semantic versioning (e.g., `1.0.0`)
3. **Dependencies**: Declare all dependencies in metadata
4. **Error Handling**: Always handle errors gracefully in plugin code
5. **Logging**: Use `this.logger` for logging within plugins
6. **Testing**: Write tests for all plugin functionality
7. **Documentation**: Document your plugin's API and configuration

## Examples

See the `examples/` directory for complete plugin examples:

- `simple-plugin.example.ts` - Basic plugin structure
- `custom-actions-plugin.example.ts` - Integration with Activepieces services
- `flow-analytics-plugin.example.ts` - Analytics and reporting
- `data-model-plugin.example.ts` - Data model extensions
- `page-builder-plugin.example.ts` - UI extensions

## Integration with NocoBase Concepts

This plugin system is inspired by NocoBase but adapted for Fastify:

- **Plugin Base Class**: Similar to NocoBase's `Plugin` class
- **Plugin Manager**: Manages plugin lifecycle and dependencies
- **Discovery**: Automatic plugin discovery from filesystem
- **Configuration**: Environment-based and programmatic configuration

## Troubleshooting

### Plugin Not Loading

1. Check that the plugin is registered: `GET /v1/plugins`
2. Check plugin logs for errors
3. Verify dependencies are loaded first
4. Check plugin configuration (enabled/disabled)

### Dependency Issues

1. Ensure all dependencies are registered before the dependent plugin
2. Check dependency names match exactly
3. Verify dependencies are loaded successfully

### Route Conflicts

1. Use plugin-specific prefixes (e.g., `/v1/plugins/my-plugin/...`)
2. Check for route conflicts with existing routes
3. Use Fastify's route registration order

## Contributing

When adding new plugins:

1. Create the plugin class extending `ActivepiecesPlugin`
2. Add it to the examples directory or your custom plugins directory
3. Write tests for your plugin
4. Document your plugin's functionality
5. Update this README if adding new features

