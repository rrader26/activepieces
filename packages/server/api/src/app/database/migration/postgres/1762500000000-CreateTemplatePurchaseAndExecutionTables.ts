import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class CreateTemplatePurchaseAndExecutionTables1762500000000 implements MigrationInterface {
    name = 'CreateTemplatePurchaseAndExecutionTables1762500000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration CreateTemplatePurchaseAndExecutionTables1762500000000')

        // Check if table already exists
        const purchaseTableExists = await queryRunner.hasTable('template_purchase')
        if (purchaseTableExists) {
            log.info('template_purchase table already exists, skipping creation')
        } else {
            // Create template_purchase table
            await queryRunner.query(`
                CREATE TABLE "template_purchase" (
                    "id" character varying(21) NOT NULL,
                    "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                    "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                    "templateId" character varying(21) NOT NULL,
                    "buyerUserId" character varying(21) NOT NULL,
                    "buyerPlatformId" character varying(21) NOT NULL,
                    "buyerProjectId" character varying(21),
                    "monetizationType" character varying NOT NULL,
                    "purchasePrice" decimal(10,2),
                    "stripePaymentIntentId" character varying,
                    "stripeSubscriptionId" character varying,
                    "status" character varying NOT NULL DEFAULT 'PENDING',
                    "expiresAt" TIMESTAMP WITH TIME ZONE,
                    CONSTRAINT "PK_template_purchase" PRIMARY KEY ("id")
                )
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_template_purchase_template_id" ON "template_purchase" ("templateId")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_template_purchase_buyer_user_id" ON "template_purchase" ("buyerUserId")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_template_purchase_buyer_platform_id" ON "template_purchase" ("buyerPlatformId")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_template_purchase_status" ON "template_purchase" ("status")
            `)

            log.info('Created template_purchase table')
        }

        // Check if table already exists
        const executionTableExists = await queryRunner.hasTable('template_execution')
        if (executionTableExists) {
            log.info('template_execution table already exists, skipping creation')
        } else {
            // Create template_execution table
            await queryRunner.query(`
                CREATE TABLE "template_execution" (
                    "id" character varying(21) NOT NULL,
                    "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                    "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                    "templateId" character varying(21) NOT NULL,
                    "purchaseId" character varying(21) NOT NULL,
                    "flowId" character varying(21) NOT NULL,
                    "flowRunId" character varying(21) NOT NULL,
                    "buyerUserId" character varying(21) NOT NULL,
                    "buyerPlatformId" character varying(21) NOT NULL,
                    "buyerProjectId" character varying(21) NOT NULL,
                    "runStatus" character varying NOT NULL,
                    "costPerExecution" decimal(10,2) NOT NULL,
                    "charged" boolean NOT NULL DEFAULT false,
                    "stripeChargeId" character varying,
                    "chargedAt" TIMESTAMP WITH TIME ZONE,
                    CONSTRAINT "PK_template_execution" PRIMARY KEY ("id"),
                    CONSTRAINT "UQ_template_execution_flow_run_id" UNIQUE ("flowRunId")
                )
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_template_execution_template_id" ON "template_execution" ("templateId")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_template_execution_purchase_id" ON "template_execution" ("purchaseId")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_template_execution_flow_run_id" ON "template_execution" ("flowRunId")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_template_execution_charged" ON "template_execution" ("charged")
            `)

            // Foreign key constraints
            await queryRunner.query(`
                ALTER TABLE "template_execution" 
                ADD CONSTRAINT "fk_template_execution_purchase_id" 
                FOREIGN KEY ("purchaseId") 
                REFERENCES "template_purchase"("id") 
                ON DELETE CASCADE ON UPDATE NO ACTION
            `)

            log.info('Created template_execution table')
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration CreateTemplatePurchaseAndExecutionTables1762500000000')
        
        await queryRunner.query(`
            DROP TABLE IF EXISTS "template_execution"
        `)
        
        await queryRunner.query(`
            DROP TABLE IF EXISTS "template_purchase"
        `)
        
        log.info('Dropped template_purchase and template_execution tables')
    }
}

