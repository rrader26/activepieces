import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class CreatePlatformSubscriptionTable1762000000000 implements MigrationInterface {
    name = 'CreatePlatformSubscriptionTable1762000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration CreatePlatformSubscriptionTable1762000000000')
        
        // Check if table already exists
        const tableExists = await queryRunner.hasTable('platform_subscription')
        if (tableExists) {
            log.info('platform_subscription table already exists, skipping creation')
            return
        }

        await queryRunner.query(`
            CREATE TABLE "platform_subscription" (
                "id" character varying(21) NOT NULL,
                "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "platformId" character varying(21) NOT NULL,
                "subscriptionPlanId" character varying(21),
                "planName" character varying,
                
                -- Stripe information
                "stripeCustomerId" character varying,
                "stripeSubscriptionId" character varying,
                "stripeSubscriptionStatus" character varying,
                "stripeBillingCycle" character varying NOT NULL DEFAULT 'month',
                "stripeSubscriptionStartDate" bigint,
                "stripeSubscriptionEndDate" bigint,
                "stripeSubscriptionCancelDate" bigint,
                "stripePaymentMethod" character varying,
                
                -- Limits (from subscription plan features)
                "activeFlowsLimit" integer,
                "userSeatsLimit" integer,
                "agentsLimit" integer,
                "mcpLimit" integer,
                "tablesLimit" integer,
                "includedAiCredits" integer NOT NULL DEFAULT 200,
                "aiCreditsOverageLimit" integer,
                "aiCreditsOverageState" character varying,
                
                -- Feature flags (from subscription plan features)
                "environmentsEnabled" boolean NOT NULL DEFAULT false,
                "analyticsEnabled" boolean NOT NULL DEFAULT false,
                "showPoweredBy" boolean NOT NULL DEFAULT true,
                "auditLogEnabled" boolean NOT NULL DEFAULT false,
                "managePiecesEnabled" boolean NOT NULL DEFAULT false,
                "manageTemplatesEnabled" boolean NOT NULL DEFAULT false,
                "customAppearanceEnabled" boolean NOT NULL DEFAULT false,
                "customDomainsEnabled" boolean NOT NULL DEFAULT false,
                "globalConnectionsEnabled" boolean NOT NULL DEFAULT false,
                "projectRolesEnabled" boolean NOT NULL DEFAULT false,
                "customRolesEnabled" boolean NOT NULL DEFAULT false,
                "apiKeysEnabled" boolean NOT NULL DEFAULT false,
                "ssoEnabled" boolean NOT NULL DEFAULT false,
                "tablesEnabled" boolean NOT NULL DEFAULT false,
                "todosEnabled" boolean NOT NULL DEFAULT false,
                "agentsEnabled" boolean NOT NULL DEFAULT false,
                "mcpsEnabled" boolean NOT NULL DEFAULT false,
                
                CONSTRAINT "PK_platform_subscription_id" PRIMARY KEY ("id")
            )
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_platform_subscription_platform_id" ON "platform_subscription" ("platformId")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_platform_subscription_plan_id" ON "platform_subscription" ("subscriptionPlanId")
        `)

        log.info('Finished migration CreatePlatformSubscriptionTable1762000000000')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration CreatePlatformSubscriptionTable1762000000000')
        
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_platform_subscription_plan_id"
        `)

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_platform_subscription_platform_id"
        `)

        await queryRunner.query(`
            DROP TABLE IF EXISTS "platform_subscription"
        `)

        log.info('Finished rolling back migration CreatePlatformSubscriptionTable1762000000000')
    }
}

