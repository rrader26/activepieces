import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddCategoryToCustomFlowTemplate1762600000000 implements MigrationInterface {
    name = 'AddCategoryToCustomFlowTemplate1762600000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration AddCategoryToCustomFlowTemplate1762600000000')

        const table = await queryRunner.getTable('custom_flow_template')
        if (!table) {
            log.warn('custom_flow_template table does not exist, skipping migration')
            return
        }

        // Check if column already exists
        const hasCategory = table.findColumnByName('category')
        if (hasCategory) {
            log.info('category column already exists in custom_flow_template table, skipping migration')
            return
        }

        // Add category column
        await queryRunner.query(`
            ALTER TABLE "custom_flow_template" 
            ADD COLUMN "category" character varying
        `)
        log.info('Added category column to custom_flow_template table')

        // Create index for category
        await queryRunner.query(`
            CREATE INDEX "idx_custom_flow_template_category" ON "custom_flow_template" ("category")
        `)
        log.info('Created index on category column')

        log.info('Finished migration AddCategoryToCustomFlowTemplate1762600000000')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration AddCategoryToCustomFlowTemplate1762600000000')

        const table = await queryRunner.getTable('custom_flow_template')
        if (!table) {
            log.warn('custom_flow_template table does not exist, skipping rollback')
            return
        }

        // Drop index
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_custom_flow_template_category"
        `)
        log.info('Dropped index on category column')

        // Drop category column
        await queryRunner.query(`
            ALTER TABLE "custom_flow_template" 
            DROP COLUMN IF EXISTS "category"
        `)
        log.info('Dropped category column from custom_flow_template table')

        log.info('Finished rolling back migration AddCategoryToCustomFlowTemplate1762600000000')
    }
}

