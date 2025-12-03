/**
 * Migration: Add Show Header Field to Pages
 * 
 * Adds showHeader field to page_definition table to control header visibility.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../../helper/system/system'
import { DatabaseType } from '../../../helper/system/system'

const log = system.globalLogger()
const databaseType = system.get(AppSystemProp.DB_TYPE) as DatabaseType

export class AddShowHeaderToPages1772000000000 implements MigrationInterface {
    name = 'AddShowHeaderToPages1772000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Adding showHeader field to page_definition table')

        if (databaseType === DatabaseType.POSTGRES) {
            // Check if column exists
            const columnExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_schema = 'public' 
                    AND table_name = 'page_definition' 
                    AND column_name = 'showHeader'
                )
            `)

            if (!columnExists[0].exists) {
                await queryRunner.query(`
                    ALTER TABLE "page_definition" 
                    ADD COLUMN "showHeader" boolean DEFAULT true
                `)
            } else {
                log.info({ name: this.name }, 'showHeader column already exists, skipping')
            }
        } else if (databaseType === DatabaseType.SQLITE3) {
            // Check if column exists
            const tableInfo = await queryRunner.query(`
                PRAGMA table_info(page_definition)
            `)
            
            const hasColumn = tableInfo.some((col: any) => col.name === 'showHeader')
            
            if (!hasColumn) {
                try {
                    await queryRunner.query(`
                        ALTER TABLE "page_definition" 
                        ADD COLUMN "showHeader" boolean DEFAULT 1
                    `)
                } catch (error: any) {
                    log.warn({ name: this.name, error: error.message }, 'Failed to add showHeader column, might already exist')
                }
            } else {
                log.info({ name: this.name }, 'showHeader column already exists, skipping')
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Removing showHeader field from page_definition table')

        if (databaseType === DatabaseType.POSTGRES) {
            const columnExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_schema = 'public' 
                    AND table_name = 'page_definition' 
                    AND column_name = 'showHeader'
                )
            `)

            if (columnExists[0].exists) {
                await queryRunner.query(`
                    ALTER TABLE "page_definition" 
                    DROP COLUMN "showHeader"
                `)
            }
        } else if (databaseType === DatabaseType.SQLITE3) {
            // SQLite doesn't support DROP COLUMN easily, so we'll skip it
            log.warn({ name: this.name }, 'SQLite does not support DROP COLUMN, skipping rollback')
        }
    }
}

