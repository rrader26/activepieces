import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class CreateTemplateCategoryTable1762700000000 implements MigrationInterface {
    name = 'CreateTemplateCategoryTable1762700000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration CreateTemplateCategoryTable1762700000000')

        const table = await queryRunner.getTable('template_category')
        if (table) {
            log.info('template_category table already exists, skipping migration')
            return
        }

        // Create template_category table
        await queryRunner.query(`
            CREATE TABLE "template_category" (
                "id" character varying NOT NULL,
                "created" TIMESTAMP NOT NULL DEFAULT now(),
                "updated" TIMESTAMP NOT NULL DEFAULT now(),
                "name" character varying NOT NULL,
                "description" character varying,
                "isActive" boolean NOT NULL DEFAULT true,
                "platformId" character varying,
                CONSTRAINT "PK_template_category" PRIMARY KEY ("id")
            )
        `)
        log.info('Created template_category table')

        // Create indexes
        await queryRunner.query(`
            CREATE INDEX "idx_template_category_name" ON "template_category" ("name")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_template_category_platform_id" ON "template_category" ("platformId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_template_category_is_active" ON "template_category" ("isActive")
        `)
        log.info('Created indexes on template_category table')

        // Insert some default categories
        await queryRunner.query(`
            INSERT INTO "template_category" ("id", "created", "updated", "name", "description", "isActive", "platformId")
            VALUES 
                ('cat_' || gen_random_uuid()::text, NOW(), NOW(), 'E-commerce', 'E-commerce and online store templates', true, NULL),
                ('cat_' || gen_random_uuid()::text, NOW(), NOW(), 'Marketing', 'Marketing automation and campaign templates', true, NULL),
                ('cat_' || gen_random_uuid()::text, NOW(), NOW(), 'Data Processing', 'Data transformation and processing templates', true, NULL),
                ('cat_' || gen_random_uuid()::text, NOW(), NOW(), 'Customer Support', 'Customer service and support automation templates', true, NULL),
                ('cat_' || gen_random_uuid()::text, NOW(), NOW(), 'Productivity', 'Productivity and workflow optimization templates', true, NULL),
                ('cat_' || gen_random_uuid()::text, NOW(), NOW(), 'Integration', 'System integration and API connectivity templates', true, NULL)
        `)
        log.info('Inserted default categories')

        log.info('Finished migration CreateTemplateCategoryTable1762700000000')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration CreateTemplateCategoryTable1762700000000')

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_template_category_is_active"
        `)
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_template_category_platform_id"
        `)
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_template_category_name"
        `)

        await queryRunner.query(`
            DROP TABLE IF EXISTS "template_category"
        `)
        log.info('Dropped template_category table')

        log.info('Finished rolling back migration CreateTemplateCategoryTable1762700000000')
    }
}

