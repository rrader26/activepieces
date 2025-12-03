/**
 * Migration: Add Application Tables
 * 
 * Creates the application table and adds applicationId columns to
 * page_definition, page_user, and collection_definition tables.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../../helper/system/system'
import { DatabaseType } from '../../../helper/system/system'

const log = system.globalLogger()
const databaseType = system.get(AppSystemProp.DB_TYPE) as DatabaseType

export class AddApplicationTables1769000000000 implements MigrationInterface {
    name = 'AddApplicationTables1769000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Creating application table and adding applicationId columns')

        if (databaseType === DatabaseType.POSTGRES) {
            // Check if application table exists
            const applicationTableExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'application'
                )
            `)

            // Create application table only if it doesn't exist
            if (!applicationTableExists[0].exists) {
                await queryRunner.query(`
                    CREATE TABLE "application" (
                        "id" varchar(21) PRIMARY KEY NOT NULL,
                        "created" timestamp with time zone NOT NULL DEFAULT now(),
                        "updated" timestamp with time zone NOT NULL DEFAULT now(),
                        "platformId" varchar(21) NOT NULL,
                        "projectId" varchar(21) NOT NULL,
                        "name" varchar NOT NULL,
                        "description" varchar,
                        "slug" varchar NOT NULL,
                        "active" boolean NOT NULL DEFAULT true,
                        "metadata" jsonb DEFAULT '{}'
                    )
                `)
            } else {
                log.info({ name: this.name }, 'Application table already exists, checking for projectId column')
                // Check if projectId column exists
                const projectIdColumnExists = await queryRunner.query(`
                    SELECT EXISTS (
                        SELECT FROM information_schema.columns 
                        WHERE table_name = 'application' 
                        AND column_name = 'projectId'
                    )
                `)
                if (!projectIdColumnExists[0].exists) {
                    // Add projectId column to existing table
                    // First add as nullable, then update existing rows, then make NOT NULL
                    await queryRunner.query(`
                        ALTER TABLE "application" 
                        ADD COLUMN "projectId" varchar(21)
                    `)
                    // Set a default projectId for existing records (use platformId as fallback)
                    await queryRunner.query(`
                        UPDATE "application" 
                        SET "projectId" = "platformId" 
                        WHERE "projectId" IS NULL
                    `)
                    // Now make it NOT NULL
                    await queryRunner.query(`
                        ALTER TABLE "application" 
                        ALTER COLUMN "projectId" SET NOT NULL
                    `)
                    log.info({ name: this.name }, 'Added projectId column and set default values for existing applications.')
                }
            }

            // Drop old unique index on platformId + slug if it exists (we'll create a new one on projectId + slug)
            const oldIndexExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM pg_indexes 
                    WHERE indexname = 'idx_application_platform_slug'
                )
            `)
            if (oldIndexExists[0].exists) {
                await queryRunner.query(`DROP INDEX IF EXISTS "idx_application_platform_slug"`)
            }

            // Create unique index on projectId + slug (if it doesn't exist)
            const projectSlugIndexExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM pg_indexes 
                    WHERE indexname = 'idx_application_project_slug'
                )
            `)
            if (!projectSlugIndexExists[0].exists) {
                await queryRunner.query(`
                    CREATE UNIQUE INDEX "idx_application_project_slug" 
                    ON "application" ("projectId", "slug")
                `)
            }

            // Create index on projectId for filtering (if it doesn't exist)
            const projectIndexExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM pg_indexes 
                    WHERE indexname = 'idx_application_project_id'
                )
            `)
            if (!projectIndexExists[0].exists) {
                await queryRunner.query(`
                    CREATE INDEX "idx_application_project_id" 
                    ON "application" ("projectId")
                `)
            }

            // Keep index on platformId for filtering (if it doesn't exist)
            const platformIndexExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM pg_indexes 
                    WHERE indexname = 'idx_application_platform_id'
                )
            `)
            if (!platformIndexExists[0].exists) {
                await queryRunner.query(`
                    CREATE INDEX "idx_application_platform_id" 
                    ON "application" ("platformId")
                `)
            }

            // Add applicationId to page_definition (if column doesn't exist)
            const pageDefColumnExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_name = 'page_definition' 
                    AND column_name = 'applicationId'
                )
            `)
            if (!pageDefColumnExists[0].exists) {
                await queryRunner.query(`
                    ALTER TABLE "page_definition" 
                    ADD COLUMN "applicationId" varchar(21)
                `)
            }

            // Add applicationId to page_user (if column doesn't exist)
            const pageUserColumnExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_name = 'page_user' 
                    AND column_name = 'applicationId'
                )
            `)
            if (!pageUserColumnExists[0].exists) {
                await queryRunner.query(`
                    ALTER TABLE "page_user" 
                    ADD COLUMN "applicationId" varchar(21)
                `)
            }

            // Add applicationId to collection_definition (if column doesn't exist)
            const collectionColumnExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_name = 'collection_definition' 
                    AND column_name = 'applicationId'
                )
            `)
            if (!collectionColumnExists[0].exists) {
                await queryRunner.query(`
                    ALTER TABLE "collection_definition" 
                    ADD COLUMN "applicationId" varchar(21)
                `)
            }
        } else {
            // SQLite
            // Check if application table exists
            const applicationTableCheck = await queryRunner.query(`
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name='application'
            `)

            // Create application table only if it doesn't exist
            if (applicationTableCheck.length === 0) {
                await queryRunner.query(`
                    CREATE TABLE "application" (
                        "id" varchar(21) PRIMARY KEY NOT NULL,
                        "created" datetime NOT NULL DEFAULT (datetime('now')),
                        "updated" datetime NOT NULL DEFAULT (datetime('now')),
                        "platformId" varchar(21) NOT NULL,
                        "name" varchar NOT NULL,
                        "description" varchar,
                        "slug" varchar NOT NULL,
                        "active" boolean NOT NULL DEFAULT 1,
                        "metadata" text DEFAULT '{}'
                    )
                `)
            } else {
                log.info({ name: this.name }, 'Application table already exists, skipping creation')
            }

            // Drop old unique index on platformId + slug if it exists
            const oldIndexCheck = await queryRunner.query(`
                SELECT name FROM sqlite_master 
                WHERE type='index' AND name='idx_application_platform_slug'
            `)
            if (oldIndexCheck.length > 0) {
                await queryRunner.query(`DROP INDEX IF EXISTS "idx_application_platform_slug"`)
            }

            // Create unique index on projectId + slug (if it doesn't exist)
            const projectSlugIndexCheck = await queryRunner.query(`
                SELECT name FROM sqlite_master 
                WHERE type='index' AND name='idx_application_project_slug'
            `)
            if (projectSlugIndexCheck.length === 0) {
                await queryRunner.query(`
                    CREATE UNIQUE INDEX "idx_application_project_slug" 
                    ON "application" ("projectId", "slug")
                `)
            }

            // Create index on projectId for filtering (if it doesn't exist)
            const projectIndexCheck = await queryRunner.query(`
                SELECT name FROM sqlite_master 
                WHERE type='index' AND name='idx_application_project_id'
            `)
            if (projectIndexCheck.length === 0) {
                await queryRunner.query(`
                    CREATE INDEX "idx_application_project_id" 
                    ON "application" ("projectId")
                `)
            }

            // Keep index on platformId for filtering (if it doesn't exist)
            const platformIndexCheck = await queryRunner.query(`
                SELECT name FROM sqlite_master 
                WHERE type='index' AND name='idx_application_platform_id'
            `)
            if (platformIndexCheck.length === 0) {
                await queryRunner.query(`
                    CREATE INDEX "idx_application_platform_id" 
                    ON "application" ("platformId")
                `)
            }

            // SQLite doesn't support ALTER TABLE ADD COLUMN in all versions
            // We need to recreate the tables with the new column
            // For page_definition
            await queryRunner.query(`
                CREATE TABLE "page_definition_new" (
                    "id" varchar(21) PRIMARY KEY NOT NULL,
                    "created" datetime NOT NULL,
                    "updated" datetime NOT NULL,
                    "title" varchar NOT NULL,
                    "description" varchar,
                    "platformId" varchar(21) NOT NULL,
                    "applicationId" varchar(21),
                    "projectId" varchar(21),
                    "blocks" text NOT NULL,
                    "metadata" text,
                    "version" integer NOT NULL DEFAULT 1,
                    "published" boolean NOT NULL DEFAULT 0,
                    "publishedAt" datetime,
                    "active" boolean NOT NULL DEFAULT 1,
                    "isMaster" boolean NOT NULL DEFAULT 0,
                    "navigationMenu" text,
                    "slug" varchar,
                    "url" varchar,
                    "customDomain" varchar,
                    "requiresAuth" boolean NOT NULL DEFAULT 0
                )
            `)

            await queryRunner.query(`
                INSERT INTO "page_definition_new" 
                SELECT 
                    "id", "created", "updated", "title", "description", 
                    "platformId", NULL as "applicationId", "projectId", 
                    "blocks", "metadata", "version", "published", "publishedAt", 
                    "active", "isMaster", "navigationMenu", "slug", "url", 
                    "customDomain", "requiresAuth"
                FROM "page_definition"
            `)

            await queryRunner.query(`DROP TABLE "page_definition"`)
            await queryRunner.query(`ALTER TABLE "page_definition_new" RENAME TO "page_definition"`)

            // For page_user - check if table exists first
            const pageUserTable = await queryRunner.query(`
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name='page_user'
            `)

            if (pageUserTable.length > 0) {
                await queryRunner.query(`
                    CREATE TABLE "page_user_new" (
                        "id" varchar(21) PRIMARY KEY NOT NULL,
                        "created" datetime NOT NULL,
                        "updated" datetime NOT NULL,
                        "platformId" varchar(21) NOT NULL,
                        "applicationId" varchar(21),
                        "email" varchar NOT NULL,
                        "passwordHash" varchar NOT NULL,
                        "firstName" varchar,
                        "lastName" varchar,
                        "active" boolean NOT NULL DEFAULT 1,
                        "verified" boolean NOT NULL DEFAULT 0,
                        "metadata" text
                    )
                `)

                await queryRunner.query(`
                    INSERT INTO "page_user_new" 
                    SELECT 
                        "id", "created", "updated", "platformId", 
                        NULL as "applicationId", "email", "passwordHash", 
                        "firstName", "lastName", "active", "verified", "metadata"
                    FROM "page_user"
                `)

                await queryRunner.query(`DROP TABLE "page_user"`)
                await queryRunner.query(`ALTER TABLE "page_user_new" RENAME TO "page_user"`)
            }

            // For collection_definition
            await queryRunner.query(`
                CREATE TABLE "collection_definition_new" (
                    "id" varchar(21) PRIMARY KEY NOT NULL,
                    "created" datetime NOT NULL,
                    "updated" datetime NOT NULL,
                    "name" varchar NOT NULL,
                    "label" varchar,
                    "description" varchar,
                    "platformId" varchar(21) NOT NULL,
                    "applicationId" varchar(21),
                    "options" text NOT NULL DEFAULT '{}'
                )
            `)

            await queryRunner.query(`
                INSERT INTO "collection_definition_new" 
                SELECT 
                    "id", "created", "updated", "name", "label", "description", 
                    "platformId", NULL as "applicationId", "options"
                FROM "collection_definition"
            `)

            await queryRunner.query(`DROP TABLE "collection_definition"`)
            await queryRunner.query(`ALTER TABLE "collection_definition_new" RENAME TO "collection_definition"`)
        }

        log.info({ name: this.name }, 'Application tables and columns created')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Dropping application table and removing applicationId columns')

        if (databaseType === DatabaseType.POSTGRES) {
            // Remove applicationId columns
            await queryRunner.query(`
                ALTER TABLE "collection_definition" 
                DROP COLUMN IF EXISTS "applicationId"
            `)

            await queryRunner.query(`
                ALTER TABLE "page_user" 
                DROP COLUMN IF EXISTS "applicationId"
            `)

            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                DROP COLUMN IF EXISTS "applicationId"
            `)

            // Drop application table
            await queryRunner.query(`DROP INDEX IF EXISTS "idx_application_platform"`)
            await queryRunner.query(`DROP INDEX IF EXISTS "idx_application_platform_slug"`)
            await queryRunner.query(`DROP TABLE IF EXISTS "application"`)
        } else {
            // SQLite - similar recreation process but without applicationId
            // This is complex, so we'll just drop the application table
            // and note that the columns would need manual removal
            await queryRunner.query(`DROP INDEX IF EXISTS "idx_application_platform"`)
            await queryRunner.query(`DROP INDEX IF EXISTS "idx_application_platform_slug"`)
            await queryRunner.query(`DROP TABLE IF EXISTS "application"`)
            
            log.warn({ name: this.name }, 'SQLite rollback: applicationId columns need manual removal')
        }

        log.info({ name: this.name }, 'Application tables and columns dropped')
    }
}

