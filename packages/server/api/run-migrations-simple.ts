/**
 * Simple script to manually run database migrations
 * This bypasses the distributed lock and system checks
 * 
 * Usage: 
 *   npx ts-node -r tsconfig-paths/register -P packages/server/api/tsconfig.app.json packages/server/api/run-migrations-simple.ts
 * 
 * Or if you have the environment set up:
 *   cd packages/server/api && node -r ts-node/register -r tsconfig-paths/register run-migrations-simple.ts
 */

import { DataSource } from 'typeorm'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from './src/app/helper/system/system'
import { createPostgresDataSource } from './src/app/database/postgres-connection'
import { createSqlLiteDataSource } from './src/app/database/sqlite-connection'

async function runMigrations() {
    console.log('🚀 Starting database migration...')
    
    try {
        // Get the database connection
        const databaseType = system.get(AppSystemProp.DB_TYPE) as string
        let dataSource: DataSource
        
        if (databaseType === 'POSTGRES') {
            console.log('📦 Using PostgreSQL connection...')
            // Skip automatic migrations run, we'll run them manually
            dataSource = createPostgresDataSource({ skipMigrationsRun: true })
        } else {
            console.log('📦 Using SQLite connection...')
            // Skip automatic migrations run, we'll run them manually
            dataSource = createSqlLiteDataSource({ skipMigrationsRun: true })
        }
        
        console.log('🔌 Initializing database connection...')
        await dataSource.initialize()
        
        console.log('🔄 Running migrations...')
        // Disable automatic migrations in the DataSource config for manual run
        const migrations = await dataSource.runMigrations({
            transaction: 'each',
        })
        
        if (migrations.length === 0) {
            console.log('✅ No pending migrations to run.')
        } else {
            console.log(`✅ Successfully ran ${migrations.length} migration(s):`)
            migrations.forEach(migration => {
                console.log(`   - ${migration.name}`)
            })
        }
        
        await dataSource.destroy()
        console.log('🎉 Migration process completed!')
        process.exit(0)
    } catch (error) {
        console.error('❌ Migration failed:', error)
        if (error instanceof Error) {
            console.error('Error message:', error.message)
            console.error('Error stack:', error.stack)
        }
        process.exit(1)
    }
}

runMigrations()

