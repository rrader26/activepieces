/**
 * Migration: Add Flow Page Data Table
 * 
 * Creates the flow_page_data table for storing flow output data
 * that can be consumed by pages.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../../helper/system/system'
import { DatabaseType } from '../../../helper/system/system'

const log = system.globalLogger()
const databaseType = system.get(AppSystemProp.DB_TYPE) as DatabaseType

export class AddFlowPageDataTable1770000000000 implements MigrationInterface {
    name = 'AddFlowPageDataTable1770000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Creating flow_page_data table')

        if (databaseType === DatabaseType.POSTGRES) {
            // Check if flow_page_data table exists
            const tableExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'flow_page_data'
                )
            `)

            // Create table only if it doesn't exist
            if (!tableExists[0].exists) {
                await queryRunner.query(`
                    CREATE TABLE "flow_page_data" (
                        "id" varchar(21) PRIMARY KEY NOT NULL,
                        "created" timestamp with time zone NOT NULL DEFAULT now(),
                        "updated" timestamp with time zone NOT NULL DEFAULT now(),
                        "pageId" varchar(21),
                        "flowId" varchar(21) NOT NULL,
                        "flowRunId" varchar(21),
                        "projectId" varchar(21) NOT NULL,
                        "platformId" varchar(21) NOT NULL,
                        "data" jsonb NOT NULL,
                        "metadata" jsonb,
                        "createdAt" timestamp with time zone NOT NULL DEFAULT now(),
                        "expiresAt" timestamp with time zone
                    )
                `)

                // Create indexes
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_pageId" ON "flow_page_data" ("pageId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_flowId" ON "flow_page_data" ("flowId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_flowRunId" ON "flow_page_data" ("flowRunId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_projectId" ON "flow_page_data" ("projectId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_platformId" ON "flow_page_data" ("platformId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_platformId_pageId" ON "flow_page_data" ("platformId", "pageId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_platformId_flowId" ON "flow_page_data" ("platformId", "flowId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_createdAt" ON "flow_page_data" ("createdAt")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_expiresAt" ON "flow_page_data" ("expiresAt")
                `)

                log.info({ name: this.name }, 'Flow page data table created successfully')
            } else {
                log.info({ name: this.name }, 'Flow page data table already exists')
            }
        } else if (databaseType === DatabaseType.SQLITE3) {
            // Check if flow_page_data table exists
            const tableExists = await queryRunner.query(`
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name='flow_page_data'
            `)

            // Create table only if it doesn't exist
            if (tableExists.length === 0) {
                await queryRunner.query(`
                    CREATE TABLE "flow_page_data" (
                        "id" varchar(21) PRIMARY KEY NOT NULL,
                        "created" datetime NOT NULL DEFAULT (datetime('now')),
                        "updated" datetime NOT NULL DEFAULT (datetime('now')),
                        "pageId" varchar(21),
                        "flowId" varchar(21) NOT NULL,
                        "flowRunId" varchar(21),
                        "projectId" varchar(21) NOT NULL,
                        "platformId" varchar(21) NOT NULL,
                        "data" text NOT NULL,
                        "metadata" text,
                        "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                        "expiresAt" datetime
                    )
                `)

                // Create indexes
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_pageId" ON "flow_page_data" ("pageId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_flowId" ON "flow_page_data" ("flowId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_flowRunId" ON "flow_page_data" ("flowRunId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_projectId" ON "flow_page_data" ("projectId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_platformId" ON "flow_page_data" ("platformId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_platformId_pageId" ON "flow_page_data" ("platformId", "pageId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_platformId_flowId" ON "flow_page_data" ("platformId", "flowId")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_createdAt" ON "flow_page_data" ("createdAt")
                `)
                await queryRunner.query(`
                    CREATE INDEX "IDX_flow_page_data_expiresAt" ON "flow_page_data" ("expiresAt")
                `)

                log.info({ name: this.name }, 'Flow page data table created successfully')
            } else {
                log.info({ name: this.name }, 'Flow page data table already exists')
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Dropping flow_page_data table')

        if (databaseType === DatabaseType.POSTGRES) {
            const tableExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'flow_page_data'
                )
            `)

            if (tableExists[0].exists) {
                await queryRunner.query(`DROP TABLE IF EXISTS "flow_page_data"`)
                log.info({ name: this.name }, 'Flow page data table dropped')
            }
        } else if (databaseType === DatabaseType.SQLITE3) {
            const tableExists = await queryRunner.query(`
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name='flow_page_data'
            `)

            if (tableExists.length > 0) {
                await queryRunner.query(`DROP TABLE IF EXISTS "flow_page_data"`)
                log.info({ name: this.name }, 'Flow page data table dropped')
            }
        }
    }
}

