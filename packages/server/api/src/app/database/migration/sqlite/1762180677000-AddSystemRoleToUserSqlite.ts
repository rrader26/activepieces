import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'

const log = system.globalLogger()

export class AddSystemRoleToUserSqlite1762180677000 implements MigrationInterface {
    name = 'AddSystemRoleToUserSqlite1762180677000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info({
            name: this.name,
            message: 'Starting migration to add systemRole column to user table (SQLite)',
        })

        // SQLite doesn't support ALTER TABLE ADD COLUMN directly in all cases
        // We need to recreate the table with the new column
        await queryRunner.query(`
            CREATE TABLE "temporary_user" (
                "id" varchar(21) PRIMARY KEY NOT NULL,
                "created" datetime NOT NULL DEFAULT (datetime('now')),
                "updated" datetime NOT NULL DEFAULT (datetime('now')),
                "status" varchar NOT NULL,
                "platformRole" varchar NOT NULL,
                "systemRole" varchar DEFAULT 'USER',
                "identityId" varchar NOT NULL,
                "externalId" varchar,
                "platformId" varchar
            )
        `)

        await queryRunner.query(`
            INSERT INTO "temporary_user"(
                "id",
                "created",
                "updated",
                "status",
                "platformRole",
                "identityId",
                "externalId",
                "platformId"
            )
            SELECT 
                "id",
                "created",
                "updated",
                "status",
                "platformRole",
                "identityId",
                "externalId",
                "platformId"
            FROM "user"
        `)

        await queryRunner.query(`
            DROP TABLE "user"
        `)

        await queryRunner.query(`
            ALTER TABLE "temporary_user"
                RENAME TO "user"
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_user_platform_id_email" ON "user" ("platformId", "identityId")
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_user_platform_id_external_id" ON "user" ("platformId", "externalId")
        `)

        log.info({
            message: 'Added systemRole column to user table (SQLite)',
        })
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info({
            name: this.name,
            message: 'Reverting migration to remove systemRole column from user table (SQLite)',
        })

        // Recreate table without systemRole column
        await queryRunner.query(`
            CREATE TABLE "temporary_user" (
                "id" varchar(21) PRIMARY KEY NOT NULL,
                "created" datetime NOT NULL DEFAULT (datetime('now')),
                "updated" datetime NOT NULL DEFAULT (datetime('now')),
                "status" varchar NOT NULL,
                "platformRole" varchar NOT NULL,
                "identityId" varchar NOT NULL,
                "externalId" varchar,
                "platformId" varchar
            )
        `)

        await queryRunner.query(`
            INSERT INTO "temporary_user"(
                "id",
                "created",
                "updated",
                "status",
                "platformRole",
                "identityId",
                "externalId",
                "platformId"
            )
            SELECT 
                "id",
                "created",
                "updated",
                "status",
                "platformRole",
                "identityId",
                "externalId",
                "platformId"
            FROM "user"
        `)

        await queryRunner.query(`
            DROP TABLE "user"
        `)

        await queryRunner.query(`
            ALTER TABLE "temporary_user"
                RENAME TO "user"
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_user_platform_id_email" ON "user" ("platformId", "identityId")
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_user_platform_id_external_id" ON "user" ("platformId", "externalId")
        `)

        log.info({
            message: 'Removed systemRole column from user table (SQLite)',
        })
    }
}

