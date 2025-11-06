import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddUserIdToCustomFlowTemplate1762400000000 implements MigrationInterface {
    name = 'AddUserIdToCustomFlowTemplate1762400000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration AddUserIdToCustomFlowTemplate1762400000000')

        const table = await queryRunner.getTable('custom_flow_template')
        if (!table) {
            log.warn('custom_flow_template table does not exist, skipping migration')
            return
        }

        // Check if column already exists
        const hasUserId = table.findColumnByName('userId')
        if (hasUserId) {
            log.info('userId column already exists in custom_flow_template table, skipping migration')
            return
        }

        // Add userId column
        await queryRunner.query(`
            ALTER TABLE "custom_flow_template" 
            ADD COLUMN "userId" character varying(21)
        `)
        log.info('Added userId column to custom_flow_template table')

        // Create index for userId
        await queryRunner.query(`
            CREATE INDEX "idx_custom_flow_template_user_id" ON "custom_flow_template" ("userId")
        `)
        log.info('Created index on userId column')

        // Add foreign key constraint
        await queryRunner.query(`
            ALTER TABLE "custom_flow_template"
            ADD CONSTRAINT "fk_custom_flow_template_user_id" 
            FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION
        `)
        log.info('Added foreign key constraint for userId')

        log.info('Finished migration AddUserIdToCustomFlowTemplate1762400000000')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration AddUserIdToCustomFlowTemplate1762400000000')
        
        await queryRunner.query(`
            ALTER TABLE "custom_flow_template"
            DROP CONSTRAINT IF EXISTS "fk_custom_flow_template_user_id"
        `)
        
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_custom_flow_template_user_id"
        `)
        
        await queryRunner.query(`
            ALTER TABLE "custom_flow_template" DROP COLUMN IF EXISTS "userId"
        `)
        
        log.info('Finished rolling back migration AddUserIdToCustomFlowTemplate1762400000000')
    }
}

