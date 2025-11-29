/**
 * Migration: Add Page Definition Table
 * 
 * Creates the page_definition table for storing page builder pages.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../../helper/system/system'
import { DatabaseType } from '../../../helper/system/system'

const log = system.globalLogger()
const databaseType = system.get(AppSystemProp.DB_TYPE) as DatabaseType

export class AddPageDefinitionTable1766000000000 implements MigrationInterface {
    name = 'AddPageDefinitionTable1766000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Creating page_definition table')

        if (databaseType === DatabaseType.POSTGRES) {
            await queryRunner.query(`
                CREATE TABLE "page_definition" (
                    "id" character varying(21) PRIMARY KEY NOT NULL,
                    "created" timestamp with time zone NOT NULL DEFAULT now(),
                    "updated" timestamp with time zone NOT NULL DEFAULT now(),
                    "title" character varying NOT NULL,
                    "description" character varying,
                    "platformId" character varying(21) NOT NULL,
                    "projectId" character varying(21),
                    "blocks" jsonb NOT NULL DEFAULT '[]',
                    "metadata" jsonb,
                    "version" integer DEFAULT 1,
                    "published" boolean NOT NULL DEFAULT false,
                    "publishedAt" timestamp with time zone
                )
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_page_definition_platform" 
                ON "page_definition" ("platformId")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_page_definition_project" 
                ON "page_definition" ("projectId")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_page_definition_platform_title" 
                ON "page_definition" ("platformId", "title")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_page_definition_published" 
                ON "page_definition" ("published")
            `)
        } else {
            // SQLite
            await queryRunner.query(`
                CREATE TABLE "page_definition" (
                    "id" varchar(21) PRIMARY KEY NOT NULL,
                    "created" datetime NOT NULL DEFAULT (datetime('now')),
                    "updated" datetime NOT NULL DEFAULT (datetime('now')),
                    "title" varchar NOT NULL,
                    "description" varchar,
                    "platformId" varchar(21) NOT NULL,
                    "projectId" varchar(21),
                    "blocks" text NOT NULL DEFAULT '[]',
                    "metadata" text,
                    "version" integer DEFAULT 1,
                    "published" boolean NOT NULL DEFAULT 0,
                    "publishedAt" datetime
                )
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_page_definition_platform" 
                ON "page_definition" ("platformId")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_page_definition_project" 
                ON "page_definition" ("projectId")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_page_definition_platform_title" 
                ON "page_definition" ("platformId", "title")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_page_definition_published" 
                ON "page_definition" ("published")
            `)
        }

        log.info({ name: this.name }, 'Page definition table created')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Dropping page_definition table')

        await queryRunner.query(`DROP INDEX IF EXISTS "idx_page_definition_published"`)
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_page_definition_platform_title"`)
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_page_definition_project"`)
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_page_definition_platform"`)
        await queryRunner.query(`DROP TABLE IF EXISTS "page_definition"`)

        log.info({ name: this.name }, 'Page definition table dropped')
    }
}

