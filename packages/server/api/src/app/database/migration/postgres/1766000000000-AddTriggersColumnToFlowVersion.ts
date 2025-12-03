/**
 * Migration: Add Triggers Column to Flow Version
 * 
 * Adds a `triggers` column to the `flow_version` table to support multiple triggers per flow.
 * This column stores an array of triggers as JSONB, allowing flows to have multiple entry points.
 * 
 * This migration is part of the multiple triggers feature implementation.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddTriggersColumnToFlowVersion1766000000000 implements MigrationInterface {
    name = 'AddTriggersColumnToFlowVersion1766000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Adding triggers column to flow_version table')

        // Add triggers column as JSONB (nullable, since existing flows won't have it)
        await queryRunner.query(`
            ALTER TABLE "flow_version"
            ADD COLUMN IF NOT EXISTS "triggers" jsonb
        `)

        log.info({ name: this.name }, 'Successfully added triggers column to flow_version table')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Removing triggers column from flow_version table')

        await queryRunner.query(`
            ALTER TABLE "flow_version"
            DROP COLUMN IF EXISTS "triggers"
        `)

        log.info({ name: this.name }, 'Successfully removed triggers column from flow_version table')
    }
}


