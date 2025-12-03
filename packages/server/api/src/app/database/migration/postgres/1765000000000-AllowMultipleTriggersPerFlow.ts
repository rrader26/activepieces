/**
 * Migration: Allow Multiple Triggers Per Flow
 * 
 * Updates the trigger_source table to support multiple triggers per flow
 * by modifying the unique constraint to include triggerName.
 * 
 * This migration is part of the multiple triggers feature implementation.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AllowMultipleTriggersPerFlow1765000000000 implements MigrationInterface {
    name = 'AllowMultipleTriggersPerFlow1765000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Updating trigger_source table to support multiple triggers per flow')

        // Drop the existing unique constraint on (flowId, simulate)
        // This constraint prevents multiple trigger sources per flow
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_trigger_flow_id_simulate"
        `)

        // Drop the existing unique constraint on (projectId, flowId, simulate)
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_trigger_project_id_flow_id_simulate"
        `)

        // Create a new unique constraint that includes triggerName
        // This allows multiple triggers per flow (one per triggerName)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_trigger_flow_id_simulate_trigger_name"
            ON "trigger_source" ("flowId", "simulate", "triggerName")
            WHERE "deleted" IS NULL
        `)

        // Create a new unique constraint for projectId, flowId, simulate, triggerName
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_trigger_project_id_flow_id_simulate_trigger_name"
            ON "trigger_source" ("projectId", "flowId", "simulate", "triggerName")
            WHERE "deleted" IS NULL
        `)

        log.info({ name: this.name }, 'Successfully updated trigger_source table for multiple triggers support')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Rolling back multiple triggers support')

        // Drop the new unique constraints
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_trigger_flow_id_simulate_trigger_name"
        `)

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_trigger_project_id_flow_id_simulate_trigger_name"
        `)

        // Restore the original unique constraints
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_trigger_flow_id_simulate"
            ON "trigger_source" ("flowId", "simulate")
            WHERE "deleted" IS NULL
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_trigger_project_id_flow_id_simulate"
            ON "trigger_source" ("projectId", "flowId", "simulate")
            WHERE "deleted" IS NULL
        `)

        log.info({ name: this.name }, 'Successfully rolled back multiple triggers support')
    }
}


