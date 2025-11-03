import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddSystemRoleToUser1762180677000 implements MigrationInterface {
    name = 'AddSystemRoleToUser1762180677000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({
            name: this.name,
            message: 'Starting migration to add systemRole column to user table',
        })

        // Check if systemRole column already exists
        const hasSystemRoleColumn = await queryRunner.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='user' AND column_name='systemRole'
        `)

        if (hasSystemRoleColumn.length === 0) {
            // Add systemRole column with default value 'USER'
            await queryRunner.query(`
                ALTER TABLE "user" 
                ADD COLUMN "systemRole" character varying DEFAULT 'USER'
            `)
            
            log.info({
                message: 'Added systemRole column to user table',
            })
        } else {
            log.info({
                message: 'systemRole column already exists, skipping',
            })
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({
            name: this.name,
            message: 'Reverting migration to remove systemRole column from user table',
        })

        // Check if systemRole column exists before dropping
        const hasSystemRoleColumn = await queryRunner.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='user' AND column_name='systemRole'
        `)

        if (hasSystemRoleColumn.length > 0) {
            await queryRunner.query(`
                ALTER TABLE "user" 
                DROP COLUMN "systemRole"
            `)
            
            log.info({
                message: 'Removed systemRole column from user table',
            })
        } else {
            log.info({
                message: 'systemRole column does not exist, skipping',
            })
        }
    }
}

