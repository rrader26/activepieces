# Plugin System - Quick Start Guide

## ✅ What's Been Enabled

The plugin system is now **fully enabled** and ready to test! Here's what was added:

### Backend
- ✅ Plugin system core (`packages/server/api/src/app/plugins/`)
- ✅ Plugin manager with lifecycle management
- ✅ Example plugin (`SimpleExamplePlugin`)
- ✅ API endpoints at `/v1/plugins`
- ✅ Integrated into `app.ts`

### Frontend
- ✅ React hooks for plugins (`packages/react-ui/src/features/plugins/`)
- ✅ Test page at `/plugins/test`
- ✅ UI components to display and test plugins

## 🚀 How to Test

### 1. Start the Server

```bash
nx serve server-api
```

You should see in the logs:
```
Plugin module initialized
Example plugin loaded for testing
SimpleExamplePlugin loaded
```

### 2. Start the Frontend

```bash
nx serve react-ui
```

### 3. Visit the Test Page

Navigate to: **http://localhost:4200/plugins/test**

You'll see:
- List of all plugins
- Plugin information (name, version, status)
- Test buttons to call plugin endpoints
- Plugin system statistics

### 4. Test Plugin Endpoints

On the test page, click:
- **"Test /api/plugins/simple-example/hello"** - Should return a greeting
- **"Test /api/plugins/simple-example/echo (POST)"** - Should echo your data

Or test directly with curl:

```bash
# List all plugins
curl http://localhost:3000/v1/plugins

# Get plugin details
curl http://localhost:3000/v1/plugins/simple-example

# Test hello endpoint
curl http://localhost:3000/v1/plugins/simple-example/hello

# Test echo endpoint
curl -X POST http://localhost:3000/v1/plugins/simple-example/echo \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello from curl!"}'
```

## 📁 Files Created

### Backend
- `packages/server/api/src/app/plugins/activepieces-plugin.ts` - Base plugin class
- `packages/server/api/src/app/plugins/plugin-manager.ts` - Plugin manager
- `packages/server/api/src/app/plugins/plugin-module.ts` - Fastify integration
- `packages/server/api/src/app/plugins/examples/simple-plugin.example.ts` - Example plugin

### Frontend
- `packages/react-ui/src/features/plugins/lib/plugins-api.ts` - API client
- `packages/react-ui/src/features/plugins/lib/plugins-hooks.ts` - React Query hooks
- `packages/react-ui/src/features/plugins/components/plugins-list.tsx` - Plugin list component
- `packages/react-ui/src/features/plugins/components/plugin-test-page.tsx` - Test page

### Documentation
- `NOCOBASE_IMPLEMENTATION_PLAN.md` - Full implementation plan
- `PLUGIN_SYSTEM_EXPLANATION.md` - How plugins work
- `NOCOBASE_INTEGRATION_SUMMARY.md` - Integration summary

## 🎯 What You Can Do Now

### 1. View Plugins
- Visit `/plugins/test` to see all loaded plugins
- Check plugin status (loaded/not loaded)
- View plugin metadata

### 2. Test Plugin Endpoints
- Use the test buttons on the page
- Or use curl/Postman to test endpoints
- See how plugins register routes

### 3. Create Your Own Plugin

Create a new file: `packages/server/api/src/app/plugins/examples/my-plugin.ts`

```typescript
import { ActivepiecesPlugin } from '../activepieces-plugin'

export class MyPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'my-plugin',
        version: '1.0.0',
        description: 'My custom plugin'
    }

    async load(): Promise<void> {
        this.app.get('/v1/plugins/my-plugin/test', async (request, reply) => {
            return { message: 'My plugin works!' }
        })
    }
}
```

Then in `plugin-module.ts`, add:
```typescript
const { MyPlugin } = await import('./examples/my-plugin')
await pluginManager.addPlugin(MyPlugin)
await pluginManager.loadPlugin('my-plugin')
```

## 🔍 API Endpoints

### Plugin Management
- `GET /v1/plugins` - List all plugins
- `GET /v1/plugins/:name` - Get plugin details
- `GET /v1/plugins/:name/routes` - Get plugin routes

### Example Plugin Endpoints
- `GET /v1/plugins/simple-example/hello` - Hello endpoint
- `POST /v1/plugins/simple-example/echo` - Echo endpoint

## 📊 Expected Response

### GET /v1/plugins
```json
{
  "plugins": [
    {
      "name": "simple-example",
      "version": "1.0.0",
      "description": "A simple example plugin...",
      "loaded": true
    }
  ],
  "total": 1,
  "loaded": 1
}
```

### GET /v1/plugins/simple-example/hello
```json
{
  "message": "Hello from SimpleExamplePlugin!",
  "plugin": "simple-example",
  "version": "1.0.0"
}
```

## 🐛 Troubleshooting

### Plugin not loading?
- Check server logs for errors
- Verify the plugin file exists
- Check that `pluginModule` is registered in `app.ts`

### Frontend not showing plugins?
- Check browser console for errors
- Verify API calls in Network tab
- Ensure server is running on port 3000

### Endpoints returning 404?
- Verify routes use `/v1/plugins/` prefix
- Check that plugin's `load()` method is called
- Restart the server

## 🎉 Next Steps

1. **Test the system** - Visit `/plugins/test` and try the endpoints
2. **Create a plugin** - Build your own plugin following the example
3. **Explore the code** - Check out the plugin system architecture
4. **Plan data models** - Start thinking about the data model layer
5. **Plan page builder** - Consider how page builder will work

## 💡 Tips

- Plugins can register any Fastify routes
- Plugins can depend on other plugins
- Plugins have access to the full Fastify app instance
- Use `this.logger` for logging in plugins
- Check `PLUGIN_SYSTEM_EXPLANATION.md` for more details

Happy plugin development! 🚀

