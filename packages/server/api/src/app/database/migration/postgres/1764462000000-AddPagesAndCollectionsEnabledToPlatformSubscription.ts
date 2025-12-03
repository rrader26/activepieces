import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddPagesAndCollectionsEnabledToPlatformSubscription1764462000000 implements MigrationInterface {
    name = 'AddPagesAndCollectionsEnabledToPlatformSubscription1764462000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration AddPagesAndCollectionsEnabledToPlatformSubscription1764462000000')
        
        // Check if columns already exist
        const table = await queryRunner.getTable('platform_subscription')
        if (table) {
            const pagesEnabledColumn = table.findColumnByName('pagesEnabled')
            const collectionsEnabledColumn = table.findColumnByName('collectionsEnabled')
            
            if (!pagesEnabledColumn) {
                await queryRunner.query(`
                    ALTER TABLE "platform_subscription"
                    ADD COLUMN "pagesEnabled" boolean NOT NULL DEFAULT false
                `)
                log.info('Added pagesEnabled column to platform_subscription table')
            } else {
                log.info('pagesEnabled column already exists, skipping')
            }
            
            if (!collectionsEnabledColumn) {
                await queryRunner.query(`
                    ALTER TABLE "platform_subscription"
                    ADD COLUMN "collectionsEnabled" boolean NOT NULL DEFAULT false
                `)
                log.info('Added collectionsEnabled column to platform_subscription table')
            } else {
                log.info('collectionsEnabled column already exists, skipping')
            }
        } else {
            log.warn('platform_subscription table does not exist, skipping migration')
        }

        log.info('Finished migration AddPagesAndCollectionsEnabledToPlatformSubscription1764462000000')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration AddPagesAndCollectionsEnabledToPlatformSubscription1764462000000')
        
        const table = await queryRunner.getTable('platform_subscription')
        if (table) {
            const pagesEnabledColumn = table.findColumnByName('pagesEnabled')
            const collectionsEnabledColumn = table.findColumnByName('collectionsEnabled')
            
            if (pagesEnabledColumn) {
                await queryRunner.query(`
                    ALTER TABLE "platform_subscription"
                    DROP COLUMN IF EXISTS "pagesEnabled"
                `)
                log.info('Removed pagesEnabled column from platform_subscription table')
            }
            
            if (collectionsEnabledColumn) {
                await queryRunner.query(`
                    ALTER TABLE "platform_subscription"
                    DROP COLUMN IF EXISTS "collectionsEnabled"
                `)
                log.info('Removed collectionsEnabled column from platform_subscription table')
            }
        }

        log.info('Finished rolling back migration AddPagesAndCollectionsEnabledToPlatformSubscription1764462000000')
    }
}


