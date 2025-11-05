import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddMarketplaceFieldsToCustomFlowTemplate1762300000000 implements MigrationInterface {
    name = 'AddMarketplaceFieldsToCustomFlowTemplate1762300000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration AddMarketplaceFieldsToCustomFlowTemplate1762300000000')

        const table = await queryRunner.getTable('custom_flow_template')
        if (!table) {
            log.warn('custom_flow_template table does not exist, skipping migration')
            return
        }

        // Check if columns already exist
        const hasIsPublic = table.findColumnByName('isPublic')
        const hasMonetizationType = table.findColumnByName('monetizationType')
        const hasCostPerExecution = table.findColumnByName('costPerExecution')
        const hasOneTimePurchasePrice = table.findColumnByName('oneTimePurchasePrice')

        if (hasIsPublic && hasMonetizationType && hasCostPerExecution && hasOneTimePurchasePrice) {
            log.info('Marketplace fields already exist in custom_flow_template table, skipping migration')
            return
        }

        // Add isPublic column
        if (!hasIsPublic) {
            await queryRunner.query(`
                ALTER TABLE "custom_flow_template" 
                ADD COLUMN "isPublic" boolean NOT NULL DEFAULT false
            `)
            log.info('Added isPublic column to custom_flow_template table')
        }

        // Add monetizationType column
        if (!hasMonetizationType) {
            await queryRunner.query(`
                ALTER TABLE "custom_flow_template" 
                ADD COLUMN "monetizationType" character varying
            `)
            log.info('Added monetizationType column to custom_flow_template table')
        }

        // Add costPerExecution column
        if (!hasCostPerExecution) {
            await queryRunner.query(`
                ALTER TABLE "custom_flow_template" 
                ADD COLUMN "costPerExecution" numeric(10,2)
            `)
            log.info('Added costPerExecution column to custom_flow_template table')
        }

        // Add oneTimePurchasePrice column
        if (!hasOneTimePurchasePrice) {
            await queryRunner.query(`
                ALTER TABLE "custom_flow_template" 
                ADD COLUMN "oneTimePurchasePrice" numeric(10,2)
            `)
            log.info('Added oneTimePurchasePrice column to custom_flow_template table')
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration AddMarketplaceFieldsToCustomFlowTemplate1762300000000')

        const table = await queryRunner.getTable('custom_flow_template')
        if (!table) {
            log.warn('custom_flow_template table does not exist, skipping rollback')
            return
        }

        // Remove columns if they exist
        const hasOneTimePurchasePrice = table.findColumnByName('oneTimePurchasePrice')
        const hasCostPerExecution = table.findColumnByName('costPerExecution')
        const hasMonetizationType = table.findColumnByName('monetizationType')
        const hasIsPublic = table.findColumnByName('isPublic')

        if (hasOneTimePurchasePrice) {
            await queryRunner.query(`
                ALTER TABLE "custom_flow_template" 
                DROP COLUMN "oneTimePurchasePrice"
            `)
            log.info('Dropped oneTimePurchasePrice column from custom_flow_template table')
        }

        if (hasCostPerExecution) {
            await queryRunner.query(`
                ALTER TABLE "custom_flow_template" 
                DROP COLUMN "costPerExecution"
            `)
            log.info('Dropped costPerExecution column from custom_flow_template table')
        }

        if (hasMonetizationType) {
            await queryRunner.query(`
                ALTER TABLE "custom_flow_template" 
                DROP COLUMN "monetizationType"
            `)
            log.info('Dropped monetizationType column from custom_flow_template table')
        }

        if (hasIsPublic) {
            await queryRunner.query(`
                ALTER TABLE "custom_flow_template" 
                DROP COLUMN "isPublic"
            `)
            log.info('Dropped isPublic column from custom_flow_template table')
        }
    }
}

