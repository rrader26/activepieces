import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddCollectionWebhookTable1764463000000 implements MigrationInterface {
    name = 'AddCollectionWebhookTable1764463000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration AddCollectionWebhookTable1764463000000')
        
        // Check if table already exists
        const table = await queryRunner.getTable('collection_webhook')
        if (table) {
            log.info('collection_webhook table already exists, skipping')
            return
        }

        await queryRunner.query(`
            CREATE TABLE "collection_webhook" (
                "id" character varying(21) NOT NULL,
                "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "platformId" character varying(21) NOT NULL,
                "collectionName" character varying NOT NULL,
                "events" text[] NOT NULL,
                "flowId" character varying(21) NOT NULL,
                "webhookUrl" character varying NOT NULL,
                CONSTRAINT "PK_collection_webhook" PRIMARY KEY ("id")
            )
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_collection_webhook_platform_collection_flow" 
            ON "collection_webhook" ("platformId", "collectionName", "flowId")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_collection_webhook_collection_name" 
            ON "collection_webhook" ("collectionName")
        `)

        await queryRunner.query(`
            ALTER TABLE "collection_webhook"
            ADD CONSTRAINT "fk_collection_webhook_platform_id"
            FOREIGN KEY ("platformId") REFERENCES "platform"("id")
            ON DELETE CASCADE
        `)

        await queryRunner.query(`
            ALTER TABLE "collection_webhook"
            ADD CONSTRAINT "fk_collection_webhook_flow_id"
            FOREIGN KEY ("flowId") REFERENCES "flow"("id")
            ON DELETE CASCADE
        `)

        log.info('Finished migration AddCollectionWebhookTable1764463000000')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration AddCollectionWebhookTable1764463000000')
        
        const table = await queryRunner.getTable('collection_webhook')
        if (table) {
            await queryRunner.query(`DROP TABLE IF EXISTS "collection_webhook"`)
            log.info('Dropped collection_webhook table')
        }

        log.info('Finished rolling back migration AddCollectionWebhookTable1764463000000')
    }
}


