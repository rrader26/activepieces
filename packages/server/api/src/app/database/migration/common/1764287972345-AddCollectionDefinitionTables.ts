/**
 * Migration: Add Collection Definition Tables
 * 
 * Creates tables for storing collection and field definitions.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../../helper/system/system'
import { DatabaseType } from '../../../helper/system/system'

const log = system.globalLogger()
const databaseType = system.get(AppSystemProp.DB_TYPE) as DatabaseType

export class AddCollectionDefinitionTables1764287972345 implements MigrationInterface {
    name = 'AddCollectionDefinitionTables1764287972345'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Creating collection definition tables')

        // Create collection_definition table
        if (databaseType === DatabaseType.POSTGRES) {
            await queryRunner.query(`
                CREATE TABLE "collection_definition" (
                    "id" varchar(21) PRIMARY KEY NOT NULL,
                    "created" timestamp with time zone NOT NULL DEFAULT now(),
                    "updated" timestamp with time zone NOT NULL DEFAULT now(),
                    "name" varchar NOT NULL UNIQUE,
                    "label" varchar,
                    "description" varchar,
                    "options" jsonb NOT NULL DEFAULT '{}'
                )
            `)

            await queryRunner.query(`
                CREATE UNIQUE INDEX "idx_collection_definition_name" ON "collection_definition" ("name")
            `)
        } else {
            // SQLite
            await queryRunner.query(`
                CREATE TABLE "collection_definition" (
                    "id" varchar(21) PRIMARY KEY NOT NULL,
                    "created" datetime NOT NULL DEFAULT (datetime('now')),
                    "updated" datetime NOT NULL DEFAULT (datetime('now')),
                    "name" varchar NOT NULL UNIQUE,
                    "label" varchar,
                    "description" varchar,
                    "options" text NOT NULL DEFAULT '{}'
                )
            `)

            await queryRunner.query(`
                CREATE UNIQUE INDEX "idx_collection_definition_name" ON "collection_definition" ("name")
            `)
        }

        // Create field_definition table
        if (databaseType === DatabaseType.POSTGRES) {
            await queryRunner.query(`
                CREATE TABLE "field_definition" (
                    "id" varchar(21) PRIMARY KEY NOT NULL,
                    "created" timestamp with time zone NOT NULL DEFAULT now(),
                    "updated" timestamp with time zone NOT NULL DEFAULT now(),
                    "collectionName" varchar NOT NULL,
                    "name" varchar NOT NULL,
                    "type" varchar NOT NULL,
                    "options" jsonb NOT NULL DEFAULT '{}',
                    "sortOrder" integer NOT NULL DEFAULT 0
                )
            `)

            await queryRunner.query(`
                CREATE UNIQUE INDEX "idx_field_definition_collection_name" 
                ON "field_definition" ("collectionName", "name")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_field_definition_collection_sort" 
                ON "field_definition" ("collectionName", "sortOrder")
            `)
        } else {
            // SQLite
            await queryRunner.query(`
                CREATE TABLE "field_definition" (
                    "id" varchar(21) PRIMARY KEY NOT NULL,
                    "created" datetime NOT NULL DEFAULT (datetime('now')),
                    "updated" datetime NOT NULL DEFAULT (datetime('now')),
                    "collectionName" varchar NOT NULL,
                    "name" varchar NOT NULL,
                    "type" varchar NOT NULL,
                    "options" text NOT NULL DEFAULT '{}',
                    "sortOrder" integer NOT NULL DEFAULT 0
                )
            `)

            await queryRunner.query(`
                CREATE UNIQUE INDEX "idx_field_definition_collection_name" 
                ON "field_definition" ("collectionName", "name")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_field_definition_collection_sort" 
                ON "field_definition" ("collectionName", "sortOrder")
            `)
        }

        log.info({ name: this.name }, 'Collection definition tables created')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Dropping collection definition tables')

        await queryRunner.query(`DROP INDEX IF EXISTS "idx_field_definition_collection_sort"`)
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_field_definition_collection_name"`)
        await queryRunner.query(`DROP TABLE IF EXISTS "field_definition"`)

        await queryRunner.query(`DROP INDEX IF EXISTS "idx_collection_definition_name"`)
        await queryRunner.query(`DROP TABLE IF EXISTS "collection_definition"`)

        log.info({ name: this.name }, 'Collection definition tables dropped')
    }
}

