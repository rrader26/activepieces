/**
 * Migration: Add Form View Table
 * 
 * Creates the form_view table for storing form configurations
 * that allow public data entry to collections.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../../helper/system/system'
import { DatabaseType } from '../../../helper/system/system'

const log = system.globalLogger()
const databaseType = system.get(AppSystemProp.DB_TYPE) as DatabaseType

export class AddFormViewTable1771000000000 implements MigrationInterface {
    name = 'AddFormViewTable1771000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Creating form_view table')

        if (databaseType === DatabaseType.POSTGRES) {
            // Check if form_view table exists
            const tableExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'form_view'
                )
            `)

            // Create table only if it doesn't exist
            if (!tableExists[0].exists) {
                await queryRunner.query(`
                    CREATE TABLE "form_view" (
                        "id" varchar(21) PRIMARY KEY NOT NULL,
                        "created" timestamp with time zone NOT NULL DEFAULT now(),
                        "updated" timestamp with time zone NOT NULL DEFAULT now(),
                        "collectionName" varchar NOT NULL,
                        "name" varchar NOT NULL,
                        "title" varchar,
                        "description" varchar,
                        "platformId" varchar(21) NOT NULL,
                        "applicationId" varchar(21),
                        "projectId" varchar(21),
                        "publicToken" varchar,
                        "enabled" boolean NOT NULL DEFAULT true,
                        "fields" jsonb NOT NULL DEFAULT '[]',
                        "submitButtonText" varchar,
                        "successMessage" varchar,
                        "redirectUrl" varchar,
                        "metadata" jsonb,
                        "submissionCount" integer DEFAULT 0
                    )
                `)

                // Create indexes
                await queryRunner.query(`
                    CREATE UNIQUE INDEX "idx_form_view_platform_collection_name" 
                    ON "form_view" ("platformId", "collectionName", "name")
                `)

                await queryRunner.query(`
                    CREATE INDEX "idx_form_view_platform" 
                    ON "form_view" ("platformId")
                `)

                await queryRunner.query(`
                    CREATE UNIQUE INDEX "idx_form_view_public_token" 
                    ON "form_view" ("publicToken") 
                    WHERE "publicToken" IS NOT NULL
                `)

                await queryRunner.query(`
                    CREATE INDEX "idx_form_view_collection" 
                    ON "form_view" ("collectionName")
                `)
            } else {
                log.info({ name: this.name }, 'form_view table already exists, skipping creation')
            }
        } else if (databaseType === DatabaseType.SQLITE3) {
            // Check if form_view table exists
            const tableExists = await queryRunner.query(`
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name='form_view'
            `)

            // Create table only if it doesn't exist
            if (!tableExists || tableExists.length === 0) {
                await queryRunner.query(`
                    CREATE TABLE "form_view" (
                        "id" varchar(21) PRIMARY KEY NOT NULL,
                        "created" datetime NOT NULL DEFAULT (datetime('now')),
                        "updated" datetime NOT NULL DEFAULT (datetime('now')),
                        "collectionName" varchar NOT NULL,
                        "name" varchar NOT NULL,
                        "title" varchar,
                        "description" varchar,
                        "platformId" varchar(21) NOT NULL,
                        "applicationId" varchar(21),
                        "projectId" varchar(21),
                        "publicToken" varchar,
                        "enabled" boolean NOT NULL DEFAULT 1,
                        "fields" text NOT NULL DEFAULT '[]',
                        "submitButtonText" varchar,
                        "successMessage" varchar,
                        "redirectUrl" varchar,
                        "metadata" text,
                        "submissionCount" integer DEFAULT 0
                    )
                `)

                // Create indexes
                await queryRunner.query(`
                    CREATE UNIQUE INDEX "idx_form_view_platform_collection_name" 
                    ON "form_view" ("platformId", "collectionName", "name")
                `)

                await queryRunner.query(`
                    CREATE INDEX "idx_form_view_platform" 
                    ON "form_view" ("platformId")
                `)

                await queryRunner.query(`
                    CREATE UNIQUE INDEX "idx_form_view_public_token" 
                    ON "form_view" ("publicToken") 
                    WHERE "publicToken" IS NOT NULL
                `)

                await queryRunner.query(`
                    CREATE INDEX "idx_form_view_collection" 
                    ON "form_view" ("collectionName")
                `)
            } else {
                log.info({ name: this.name }, 'form_view table already exists, skipping creation')
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Dropping form_view table')

        if (databaseType === DatabaseType.POSTGRES) {
            const tableExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'form_view'
                )
            `)

            if (tableExists[0].exists) {
                await queryRunner.query(`DROP TABLE IF EXISTS "form_view"`)
            }
        } else if (databaseType === DatabaseType.SQLITE3) {
            const tableExists = await queryRunner.query(`
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name='form_view'
            `)

            if (tableExists && tableExists.length > 0) {
                await queryRunner.query(`DROP TABLE IF EXISTS "form_view"`)
            }
        }
    }
}

