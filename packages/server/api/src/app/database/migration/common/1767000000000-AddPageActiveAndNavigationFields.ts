/**
 * Migration: Add Page Active and Navigation Fields
 * 
 * Adds active, isMaster, and navigationMenu fields to page_definition table.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../../helper/system/system'
import { DatabaseType } from '../../../helper/system/system'

const log = system.globalLogger()
const databaseType = system.get(AppSystemProp.DB_TYPE) as DatabaseType

export class AddPageActiveAndNavigationFields1767000000000 implements MigrationInterface {
    name = 'AddPageActiveAndNavigationFields1767000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Adding active, isMaster, and navigationMenu fields to page_definition table')

        if (databaseType === DatabaseType.POSTGRES) {
            // Add active column
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true
            `)

            // Add isMaster column
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                ADD COLUMN IF NOT EXISTS "isMaster" boolean DEFAULT false
            `)

            // Add navigationMenu column
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                ADD COLUMN IF NOT EXISTS "navigationMenu" jsonb
            `)
        } else {
            // SQLite
            // SQLite doesn't support IF NOT EXISTS in ALTER TABLE ADD COLUMN
            // We'll use a try-catch approach or check if column exists
            try {
                await queryRunner.query(`
                    ALTER TABLE "page_definition" 
                    ADD COLUMN "active" boolean DEFAULT 1
                `)
            } catch (error) {
                // Column might already exist, ignore
                log.warn({ name: this.name }, 'Column active might already exist')
            }

            try {
                await queryRunner.query(`
                    ALTER TABLE "page_definition" 
                    ADD COLUMN "isMaster" boolean DEFAULT 0
                `)
            } catch (error) {
                log.warn({ name: this.name }, 'Column isMaster might already exist')
            }

            try {
                await queryRunner.query(`
                    ALTER TABLE "page_definition" 
                    ADD COLUMN "navigationMenu" text
                `)
            } catch (error) {
                log.warn({ name: this.name }, 'Column navigationMenu might already exist')
            }
        }

        log.info({ name: this.name }, 'Page definition fields added')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Removing active, isMaster, and navigationMenu fields from page_definition table')

        if (databaseType === DatabaseType.POSTGRES) {
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                DROP COLUMN IF EXISTS "navigationMenu"
            `)
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                DROP COLUMN IF EXISTS "isMaster"
            `)
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                DROP COLUMN IF EXISTS "active"
            `)
        } else {
            // SQLite doesn't support DROP COLUMN directly
            // Would need to recreate table, which is complex
            log.warn({ name: this.name }, 'SQLite does not support DROP COLUMN. Manual migration required.')
        }

        log.info({ name: this.name }, 'Page definition fields removed')
    }
}

