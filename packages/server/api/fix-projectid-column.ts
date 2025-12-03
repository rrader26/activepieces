/**
 * Script to manually add projectId column to application table if it doesn't exist
 * This fixes the case where the migration was marked as run but didn't complete
 * 
 * Usage: 
 *   npx ts-node -r tsconfig-paths/register -P packages/server/api/tsconfig.app.json packages/server/api/fix-projectid-column.ts
 */

import { createPostgresDataSource } from './src/app/database/postgres-connection'
import { createSqlLiteDataSource } from './src/app/database/sqlite-connection'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from './src/app/helper/system/system'
import { DataSource } from 'typeorm'

async function fixProjectIdColumn() {
    console.log('🔧 Fixing projectId column in application table...')
    
    try {
        const databaseType = system.get(AppSystemProp.DB_TYPE) as string
        const dataSource: DataSource = databaseType === 'POSTGRES' 
            ? createPostgresDataSource({ skipMigrationsRun: true })
            : createSqlLiteDataSource({ skipMigrationsRun: true })
        
        await dataSource.initialize()
        const queryRunner = dataSource.createQueryRunner()
        
        if (databaseType === 'POSTGRES') {
            // Check if column exists
            const columnExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_name = 'application' 
                    AND column_name = 'projectId'
                )
            `)
            
            if (columnExists[0].exists) {
                console.log('✅ projectId column already exists. Nothing to do.')
            } else {
                console.log('📝 Adding projectId column to application table...')
                
                // Add column as nullable first
                await queryRunner.query(`
                    ALTER TABLE "application" 
                    ADD COLUMN "projectId" varchar(21)
                `)
                
                // Update existing rows with platformId as fallback
                await queryRunner.query(`
                    UPDATE "application" 
                    SET "projectId" = "platformId" 
                    WHERE "projectId" IS NULL
                `)
                
                // Make it NOT NULL
                await queryRunner.query(`
                    ALTER TABLE "application" 
                    ALTER COLUMN "projectId" SET NOT NULL
                `)
                
                console.log('✅ Successfully added projectId column!')
            }
            
            // Check and create index if needed
            const indexExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM pg_indexes 
                    WHERE indexname = 'idx_application_project_id'
                )
            `)
            
            if (!indexExists[0].exists) {
                console.log('📝 Creating index on projectId...')
                await queryRunner.query(`
                    CREATE INDEX "idx_application_project_id" 
                    ON "application" ("projectId")
                `)
                console.log('✅ Index created!')
            }
            
            // Check and create unique index on (projectId, slug) if needed
            const uniqueIndexExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM pg_indexes 
                    WHERE indexname = 'idx_application_project_slug'
                )
            `)
            
            if (!uniqueIndexExists[0].exists) {
                console.log('📝 Creating unique index on (projectId, slug)...')
                await queryRunner.query(`
                    CREATE UNIQUE INDEX "idx_application_project_slug" 
                    ON "application" ("projectId", "slug")
                `)
                console.log('✅ Unique index created!')
            }
        } else {
            // SQLite handling
            console.log('⚠️  SQLite migration for projectId column needs manual handling.')
            console.log('   The migration should have handled this, but if it failed,')
            console.log('   you may need to recreate the table or manually alter it.')
        }
        
        await queryRunner.release()
        await dataSource.destroy()
        console.log('🎉 Fix completed!')
        process.exit(0)
    } catch (error) {
        console.error('❌ Fix failed:', error)
        if (error instanceof Error) {
            console.error('Error message:', error.message)
            console.error('Error stack:', error.stack)
        }
        process.exit(1)
    }
}

fixProjectIdColumn()

