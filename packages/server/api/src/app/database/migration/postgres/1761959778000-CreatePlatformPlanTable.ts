import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class CreatePlatformPlanTable1761959778000 implements MigrationInterface {
    name = 'CreatePlatformPlanTable1761959778000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration CreatePlatformPlanTable1761959778000')
        
        // Check if table already exists
        const tableExists = await queryRunner.hasTable('platform_plan')
        if (tableExists) {
            log.info('platform_plan table already exists, skipping creation')
            return
        }

        await queryRunner.query(`
            CREATE TABLE "platform_plan" (
                "id" character varying(21) NOT NULL,
                "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "platformId" character varying(21) NOT NULL,
                "plan" character varying,
                "tasksLimit" integer,
                "activeFlowsLimit" integer,
                "userSeatsLimit" integer,
                "agentsLimit" integer,
                "mcpLimit" integer,
                "tablesLimit" integer,
                "projectsLimit" integer,
                "includedAiCredits" integer NOT NULL DEFAULT 200,
                "aiCreditsOverageLimit" integer,
                "aiCreditsOverageState" character varying,
                "eligibleForTrial" character varying,
                "stripeSubscriptionStartDate" bigint,
                "stripeSubscriptionEndDate" bigint,
                "stripeSubscriptionCancelDate" bigint,
                "stripePaymentMethod" character varying,
                "stripeCustomerId" character varying,
                "stripeSubscriptionId" character varying,
                "stripeSubscriptionStatus" character varying,
                "stripeBillingCycle" character varying NOT NULL DEFAULT 'month',
                "environmentsEnabled" boolean NOT NULL DEFAULT false,
                "analyticsEnabled" boolean NOT NULL DEFAULT false,
                "showPoweredBy" boolean NOT NULL DEFAULT true,
                "auditLogEnabled" boolean NOT NULL DEFAULT false,
                "embeddingEnabled" boolean NOT NULL DEFAULT false,
                "managePiecesEnabled" boolean NOT NULL DEFAULT false,
                "manageTemplatesEnabled" boolean NOT NULL DEFAULT false,
                "customAppearanceEnabled" boolean NOT NULL DEFAULT false,
                "manageProjectsEnabled" boolean NOT NULL DEFAULT false,
                "projectRolesEnabled" boolean NOT NULL DEFAULT false,
                "customDomainsEnabled" boolean NOT NULL DEFAULT false,
                "globalConnectionsEnabled" boolean NOT NULL DEFAULT false,
                "customRolesEnabled" boolean NOT NULL DEFAULT false,
                "apiKeysEnabled" boolean NOT NULL DEFAULT false,
                "ssoEnabled" boolean NOT NULL DEFAULT false,
                "tablesEnabled" boolean NOT NULL DEFAULT false,
                "todosEnabled" boolean NOT NULL DEFAULT false,
                "agentsEnabled" boolean NOT NULL DEFAULT false,
                "mcpsEnabled" boolean NOT NULL DEFAULT false,
                "licenseKey" character varying,
                CONSTRAINT "PK_platform_plan_id" PRIMARY KEY ("id")
            )
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_platform_plan_platform_id" ON "platform_plan" ("platformId")
        `)

        log.info('Finished migration CreatePlatformPlanTable1761959778000')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration CreatePlatformPlanTable1761959778000')
        
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_platform_plan_platform_id"
        `)

        await queryRunner.query(`
            DROP TABLE IF EXISTS "platform_plan"
        `)

        log.info('Finished rolling back migration CreatePlatformPlanTable1761959778000')
    }
}

