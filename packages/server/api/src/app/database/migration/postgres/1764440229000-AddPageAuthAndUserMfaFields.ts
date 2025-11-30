/**
 * Migration: Add Page Authentication and User MFA Fields
 * 
 * Adds requiresAuth to page_definition table.
 * Adds MFA and email verification fields to page_user table.
 * Creates page_user_otp table.
 */

import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddPageAuthAndUserMfaFields1764440229000 implements MigrationInterface {
    name = 'AddPageAuthAndUserMfaFields1764440229000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Adding page authentication and user MFA fields')

        // Add requiresAuth to page_definition table
        await queryRunner.query(`
            ALTER TABLE "page_definition" 
            ADD COLUMN IF NOT EXISTS "requiresAuth" boolean NOT NULL DEFAULT false
        `)

        // Create page_user table if it doesn't exist
        const pageUserTableExists = await queryRunner.query(`
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name = 'page_user'
            )
        `)

        if (!pageUserTableExists[0].exists) {
            log.info({ name: this.name }, 'Creating page_user table')
            await queryRunner.query(`
                CREATE TABLE "page_user" (
                    "id" character varying(21) NOT NULL,
                    "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                    "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                    "email" character varying NOT NULL,
                    "password" character varying NOT NULL,
                    "firstName" character varying NOT NULL,
                    "lastName" character varying NOT NULL,
                    "platformId" character varying(21) NOT NULL,
                    "verified" boolean NOT NULL DEFAULT false,
                    "active" boolean NOT NULL DEFAULT true,
                    "mfaEnabled" boolean NOT NULL DEFAULT false,
                    "mfaSecret" character varying,
                    "emailVerificationToken" character varying,
                    "emailVerificationTokenExpires" TIMESTAMP WITH TIME ZONE,
                    "metadata" jsonb,
                    CONSTRAINT "PK_page_user" PRIMARY KEY ("id")
                )
            `)

            await queryRunner.query(`
                CREATE UNIQUE INDEX "idx_page_user_platform_email" 
                ON "page_user" ("platformId", "email")
            `)

            await queryRunner.query(`
                CREATE INDEX "idx_page_user_platform_id" 
                ON "page_user" ("platformId")
            `)
        } else {
            // Add MFA and email verification fields to existing page_user table
            await queryRunner.query(`
                ALTER TABLE "page_user" 
                ADD COLUMN IF NOT EXISTS "mfaEnabled" boolean NOT NULL DEFAULT false
            `)

            await queryRunner.query(`
                ALTER TABLE "page_user" 
                ADD COLUMN IF NOT EXISTS "mfaSecret" character varying
            `)

            await queryRunner.query(`
                ALTER TABLE "page_user" 
                ADD COLUMN IF NOT EXISTS "emailVerificationToken" character varying
            `)

            await queryRunner.query(`
                ALTER TABLE "page_user" 
                ADD COLUMN IF NOT EXISTS "emailVerificationTokenExpires" TIMESTAMP WITH TIME ZONE
            `)
        }

        // Create page_user_otp table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "page_user_otp" (
                "id" character varying(21) NOT NULL,
                "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "type" character varying NOT NULL,
                "userId" character varying(21) NOT NULL,
                "value" character varying NOT NULL,
                "state" character varying NOT NULL DEFAULT 'PENDING',
                CONSTRAINT "PK_page_user_otp" PRIMARY KEY ("id")
            )
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX IF NOT EXISTS "idx_page_user_otp_user_id_type" 
            ON "page_user_otp" ("userId", "type")
        `)

        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_page_user_otp_user_id" 
            ON "page_user_otp" ("userId")
        `)

        log.info({ name: this.name }, 'Migration completed')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({ name: this.name }, 'Reverting page authentication and user MFA fields')

        // Drop page_user_otp table
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_page_user_otp_user_id"
        `)

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_page_user_otp_user_id_type"
        `)

        await queryRunner.query(`
            DROP TABLE IF EXISTS "page_user_otp"
        `)

        // Remove fields from page_user table
        await queryRunner.query(`
            ALTER TABLE "page_user" 
            DROP COLUMN IF EXISTS "emailVerificationTokenExpires"
        `)

        await queryRunner.query(`
            ALTER TABLE "page_user" 
            DROP COLUMN IF EXISTS "emailVerificationToken"
        `)

        await queryRunner.query(`
            ALTER TABLE "page_user" 
            DROP COLUMN IF EXISTS "mfaSecret"
        `)

        await queryRunner.query(`
            ALTER TABLE "page_user" 
            DROP COLUMN IF EXISTS "mfaEnabled"
        `)

        // Remove requiresAuth from page_definition table
        await queryRunner.query(`
            ALTER TABLE "page_definition" 
            DROP COLUMN IF EXISTS "requiresAuth"
        `)

        log.info({ name: this.name }, 'Migration reverted')
    }
}

