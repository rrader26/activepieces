/**
 * Migration: Add Platform ID to Collections
 * 
 * Adds platformId column to collection_definition table and updates indices.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../../helper/system/system'
import { DatabaseType } from '../../../helper/system/system'

const log = system.globalLogger()
const databaseType = system.get(AppSystemProp.DB_TYPE) as DatabaseType

export class AddPlatformIdToCollections1765000000000 implements MigrationInterface {
    name = 'AddPlatformIdToCollections1765000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Adding platformId to collection_definition table')

        if (databaseType === DatabaseType.POSTGRES) {
            // Add platformId column
            await queryRunner.query(`
                ALTER TABLE "collection_definition" 
                ADD COLUMN "platformId" character varying(21) NOT NULL DEFAULT ''
            `)

            // Drop old unique index on name
            await queryRunner.query(`
                DROP INDEX IF EXISTS "idx_collection_definition_name"
            `)

            // Create new unique index on platformId + name
            await queryRunner.query(`
                CREATE UNIQUE INDEX "idx_collection_definition_platform_name" 
                ON "collection_definition" ("platformId", "name")
            `)

            // Create index on platformId for filtering
            await queryRunner.query(`
                CREATE INDEX "idx_collection_definition_platform" 
                ON "collection_definition" ("platformId")
            `)

            // Remove default after adding (for future inserts)
            await queryRunner.query(`
                ALTER TABLE "collection_definition" 
                ALTER COLUMN "platformId" DROP DEFAULT
            `)
        } else {
            // SQLite - need to recreate table
            await queryRunner.query(`
                CREATE TABLE "collection_definition_new" (
                    "id" varchar(21) PRIMARY KEY NOT NULL,
                    "created" datetime NOT NULL DEFAULT (datetime('now')),
                    "updated" datetime NOT NULL DEFAULT (datetime('now')),
                    "name" varchar NOT NULL,
                    "label" varchar,
                    "description" varchar,
                    "platformId" varchar(21) NOT NULL,
                    "options" text NOT NULL DEFAULT '{}'
                )
            `)

            // Copy data (use empty string as default platformId for existing records)
            await queryRunner.query(`
                INSERT INTO "collection_definition_new" 
                ("id", "created", "updated", "name", "label", "description", "platformId", "options")
                SELECT "id", "created", "updated", "name", "label", "description", '', "options"
                FROM "collection_definition"
            `)

            // Drop old table
            await queryRunner.query(`DROP TABLE "collection_definition"`)

            // Rename new table
            await queryRunner.query(`ALTER TABLE "collection_definition_new" RENAME TO "collection_definition"`)

            // Create indices
            await queryRunner.query(`
                CREATE UNIQUE INDEX "idx_collection_definition_platform_name" 
                ON "collection_definition" ("platformId", "name")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_collection_definition_platform" 
                ON "collection_definition" ("platformId")
            `)
        }

        log.info({ name: this.name }, 'PlatformId added to collection_definition table')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Removing platformId from collection_definition table')

        if (databaseType === DatabaseType.POSTGRES) {
            // Drop new indices
            await queryRunner.query(`DROP INDEX IF EXISTS "idx_collection_definition_platform"`)
            await queryRunner.query(`DROP INDEX IF EXISTS "idx_collection_definition_platform_name"`)

            // Remove platformId column
            await queryRunner.query(`
                ALTER TABLE "collection_definition" 
                DROP COLUMN IF EXISTS "platformId"
            `)

            // Recreate old unique index
            await queryRunner.query(`
                CREATE UNIQUE INDEX "idx_collection_definition_name" 
                ON "collection_definition" ("name")
            `)
        } else {
            // SQLite - need to recreate table
            await queryRunner.query(`
                CREATE TABLE "collection_definition_old" (
                    "id" varchar(21) PRIMARY KEY NOT NULL,
                    "created" datetime NOT NULL DEFAULT (datetime('now')),
                    "updated" datetime NOT NULL DEFAULT (datetime('now')),
                    "name" varchar NOT NULL UNIQUE,
                    "label" varchar,
                    "description" varchar,
                    "options" text NOT NULL DEFAULT '{}'
                )
            `)

            // Copy data
            await queryRunner.query(`
                INSERT INTO "collection_definition_old" 
                ("id", "created", "updated", "name", "label", "description", "options")
                SELECT "id", "created", "updated", "name", "label", "description", "options"
                FROM "collection_definition"
            `)

            // Drop new table
            await queryRunner.query(`DROP TABLE "collection_definition"`)

            // Rename old table
            await queryRunner.query(`ALTER TABLE "collection_definition_old" RENAME TO "collection_definition"`)

            // Recreate old index
            await queryRunner.query(`
                CREATE UNIQUE INDEX "idx_collection_definition_name" 
                ON "collection_definition" ("name")
            `)
        }

        log.info({ name: this.name }, 'PlatformId removed from collection_definition table')
    }
}

