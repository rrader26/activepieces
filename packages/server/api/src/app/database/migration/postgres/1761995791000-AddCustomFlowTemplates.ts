import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddCustomFlowTemplates1761995791000 implements MigrationInterface {
    name = 'AddCustomFlowTemplates1761995791000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration AddCustomFlowTemplates1761995791000')
        
        await queryRunner.query(`
            CREATE TABLE "custom_flow_template" (
                "id" character varying(21) NOT NULL,
                "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "name" character varying NOT NULL,
                "description" character varying NOT NULL DEFAULT '',
                "type" character varying NOT NULL,
                "template" jsonb NOT NULL,
                "tags" character varying array NOT NULL DEFAULT '{}',
                "pieces" character varying array NOT NULL DEFAULT '{}',
                "blogUrl" character varying,
                "platformId" character varying NOT NULL,
                "projectId" character varying,
                "metadata" jsonb,
                CONSTRAINT "PK_custom_flow_template_id" PRIMARY KEY ("id")
            )
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_flow_template_platform_id" ON "custom_flow_template" ("platformId")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_flow_template_tags" ON "custom_flow_template" USING GIN ("tags")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_flow_template_pieces" ON "custom_flow_template" USING GIN ("pieces")
        `)

        log.info('Finished migration AddCustomFlowTemplates1761995791000')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration AddCustomFlowTemplates1761995791000')
        
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_custom_flow_template_pieces"
        `)

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_custom_flow_template_tags"
        `)

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_custom_flow_template_platform_id"
        `)

        await queryRunner.query(`
            DROP TABLE IF EXISTS "custom_flow_template"
        `)

        log.info('Finished rolling back migration AddCustomFlowTemplates1761995791000')
    }
}

