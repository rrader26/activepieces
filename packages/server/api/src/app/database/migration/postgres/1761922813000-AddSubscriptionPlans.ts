import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddSubscriptionPlans1761922813000 implements MigrationInterface {
    name = 'AddSubscriptionPlans1761922813000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration AddSubscriptionPlans1761922813000')
        
        await queryRunner.query(`
            CREATE TABLE "subscription_plan" (
                "id" character varying(21) NOT NULL,
                "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "name" character varying NOT NULL,
                "description" character varying,
                "isActive" boolean NOT NULL DEFAULT true,
                "isDefault" boolean NOT NULL DEFAULT false,
                "monthlyPrice" integer NOT NULL DEFAULT 0,
                "annualPrice" integer NOT NULL DEFAULT 0,
                "stripeMonthlyPriceId" character varying,
                "stripeAnnualPriceId" character varying,
                "stripeProductId" character varying,
                "features" jsonb NOT NULL,
                "displayOrder" integer,
                "trialDays" integer,
                CONSTRAINT "PK_subscription_plan_id" PRIMARY KEY ("id")
            )
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_subscription_plan_active" ON "subscription_plan" ("isActive")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_subscription_plan_default" ON "subscription_plan" ("isDefault")
        `)

        log.info('Finished migration AddSubscriptionPlans1761922813000')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration AddSubscriptionPlans1761922813000')
        
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_subscription_plan_default"
        `)

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_subscription_plan_active"
        `)

        await queryRunner.query(`
            DROP TABLE IF EXISTS "subscription_plan"
        `)

        log.info('Finished rolling back migration AddSubscriptionPlans1761922813000')
    }
}

