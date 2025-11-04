import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddProjectRolesEnabledToPlatformSubscription1762261763000 implements MigrationInterface {
    name = 'AddProjectRolesEnabledToPlatformSubscription1762261763000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration AddProjectRolesEnabledToPlatformSubscription1762261763000')
        
        // Check if column already exists
        const table = await queryRunner.getTable('platform_subscription')
        if (table && table.findColumnByName('projectRolesEnabled')) {
            log.info('projectRolesEnabled column already exists in platform_subscription table, skipping migration')
            return
        }

        await queryRunner.query(`
            ALTER TABLE "platform_subscription"
            ADD COLUMN "projectRolesEnabled" boolean NOT NULL DEFAULT false
        `)

        log.info('Finished migration AddProjectRolesEnabledToPlatformSubscription1762100000000')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration AddProjectRolesEnabledToPlatformSubscription1762100000000')
        
        const table = await queryRunner.getTable('platform_subscription')
        if (table && table.findColumnByName('projectRolesEnabled')) {
            await queryRunner.query(`
                ALTER TABLE "platform_subscription"
                DROP COLUMN "projectRolesEnabled"
            `)
        }

        log.info('Finished rolling back migration AddProjectRolesEnabledToPlatformSubscription1762100000000')
    }
}

