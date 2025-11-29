/**
 * Migration: Add Page URL and Custom Domain Fields
 * 
 * Adds slug, url, and customDomain fields to page_definition table.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../../helper/system/system'
import { DatabaseType } from '../../../helper/system/system'

const log = system.globalLogger()
const databaseType = system.get(AppSystemProp.DB_TYPE) as DatabaseType

export class AddPageUrlAndCustomDomainFields1768000000000 implements MigrationInterface {
    name = 'AddPageUrlAndCustomDomainFields1768000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Adding slug, url, and customDomain fields to page_definition table')

        if (databaseType === DatabaseType.POSTGRES) {
            // Add slug column
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                ADD COLUMN IF NOT EXISTS "slug" character varying
            `)

            // Add url column
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                ADD COLUMN IF NOT EXISTS "url" character varying
            `)

            // Add customDomain column
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                ADD COLUMN IF NOT EXISTS "customDomain" character varying
            `)

            // Create unique indexes for slug and url per platform
            await queryRunner.query(`
                CREATE UNIQUE INDEX IF NOT EXISTS "idx_page_definition_platform_slug" 
                ON "page_definition" ("platformId", "slug") 
                WHERE "slug" IS NOT NULL
            `)

            await queryRunner.query(`
                CREATE UNIQUE INDEX IF NOT EXISTS "idx_page_definition_platform_url" 
                ON "page_definition" ("platformId", "url") 
                WHERE "url" IS NOT NULL
            `)
        } else {
            // SQLite
            try {
                await queryRunner.query(`
                    ALTER TABLE "page_definition" 
                    ADD COLUMN "slug" varchar
                `)
            } catch (error) {
                log.warn({ name: this.name }, 'Column slug might already exist')
            }

            try {
                await queryRunner.query(`
                    ALTER TABLE "page_definition" 
                    ADD COLUMN "url" varchar
                `)
            } catch (error) {
                log.warn({ name: this.name }, 'Column url might already exist')
            }

            try {
                await queryRunner.query(`
                    ALTER TABLE "page_definition" 
                    ADD COLUMN "customDomain" varchar
                `)
            } catch (error) {
                log.warn({ name: this.name }, 'Column customDomain might already exist')
            }

            // SQLite unique indexes
            try {
                await queryRunner.query(`
                    CREATE UNIQUE INDEX IF NOT EXISTS "idx_page_definition_platform_slug" 
                    ON "page_definition" ("platformId", "slug")
                `)
            } catch (error) {
                log.warn({ name: this.name }, 'Index idx_page_definition_platform_slug might already exist')
            }

            try {
                await queryRunner.query(`
                    CREATE UNIQUE INDEX IF NOT EXISTS "idx_page_definition_platform_url" 
                    ON "page_definition" ("platformId", "url")
                `)
            } catch (error) {
                log.warn({ name: this.name }, 'Index idx_page_definition_platform_url might already exist')
            }
        }

        log.info({ name: this.name }, 'Page URL and custom domain fields added')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Removing slug, url, and customDomain fields from page_definition table')

        if (databaseType === DatabaseType.POSTGRES) {
            await queryRunner.query(`
                DROP INDEX IF EXISTS "idx_page_definition_platform_url"
            `)
            await queryRunner.query(`
                DROP INDEX IF EXISTS "idx_page_definition_platform_slug"
            `)
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                DROP COLUMN IF EXISTS "customDomain"
            `)
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                DROP COLUMN IF EXISTS "url"
            `)
            await queryRunner.query(`
                ALTER TABLE "page_definition" 
                DROP COLUMN IF EXISTS "slug"
            `)
        } else {
            log.warn({ name: this.name }, 'SQLite does not support DROP COLUMN. Manual migration required.')
        }

        log.info({ name: this.name }, 'Page URL and custom domain fields removed')
    }
}

