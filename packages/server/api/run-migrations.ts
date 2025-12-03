/**
 * Script to manually run database migrations
 * Usage: npx ts-node -r tsconfig-paths/register -P packages/server/api/tsconfig.app.json packages/server/api/run-migrations.ts
 */

import { initializeDatabase } from './src/app/database'

async function runMigrations() {
    console.log('Initializing database and running migrations...')
    try {
        await initializeDatabase({ runMigrations: true })
        console.log('✅ Migrations completed successfully!')
        process.exit(0)
    } catch (error) {
        console.error('❌ Migration failed:', error)
        process.exit(1)
    }
}

runMigrations()

