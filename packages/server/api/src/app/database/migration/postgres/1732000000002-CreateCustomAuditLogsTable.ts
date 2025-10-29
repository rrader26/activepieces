import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateCustomAuditLogsTable1732000000002 implements MigrationInterface {
    name = 'CreateCustomAuditLogsTable1732000000002'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "custom_audit_logs" (
                "id" character varying(21) NOT NULL,
                "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "action" character varying NOT NULL,
                "resource" character varying NOT NULL,
                "resourceId" character varying,
                "userId" character varying(21),
                "userEmail" character varying,
                "projectId" character varying(21),
                "projectDisplayName" character varying,
                "platformId" character varying(21) NOT NULL,
                "ip" character varying,
                "userAgent" character varying,
                "data" jsonb NOT NULL DEFAULT '{}',
                "metadata" jsonb NOT NULL DEFAULT '{}',
                CONSTRAINT "PK_custom_audit_log_id" PRIMARY KEY ("id")
            )
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_audit_log_platformId" ON "custom_audit_logs" ("platformId")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_audit_log_projectId" ON "custom_audit_logs" ("projectId")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_audit_log_userId" ON "custom_audit_logs" ("userId")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_audit_log_action" ON "custom_audit_logs" ("action")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_audit_log_resource" ON "custom_audit_logs" ("resource")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_audit_log_created" ON "custom_audit_logs" ("created")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_audit_log_platform_action" ON "custom_audit_logs" ("platformId", "action")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_audit_log_platform_project" ON "custom_audit_logs" ("platformId", "projectId")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_audit_log_platform_user" ON "custom_audit_logs" ("platformId", "userId")
        `)

        await queryRunner.query(`
            ALTER TABLE "custom_audit_logs" ADD CONSTRAINT "fk_custom_audit_log_platformId" FOREIGN KEY ("platformId") REFERENCES "platform"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `)

        await queryRunner.query(`
            ALTER TABLE "custom_audit_logs" ADD CONSTRAINT "fk_custom_audit_log_userId" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION
        `)

        await queryRunner.query(`
            ALTER TABLE "custom_audit_logs" ADD CONSTRAINT "fk_custom_audit_log_projectId" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE SET NULL ON UPDATE NO ACTION
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "custom_audit_logs" DROP CONSTRAINT "fk_custom_audit_log_projectId"
        `)

        await queryRunner.query(`
            ALTER TABLE "custom_audit_logs" DROP CONSTRAINT "fk_custom_audit_log_userId"
        `)

        await queryRunner.query(`
            ALTER TABLE "custom_audit_logs" DROP CONSTRAINT "fk_custom_audit_log_platformId"
        `)

        await queryRunner.query(`
            DROP INDEX "idx_custom_audit_log_platform_user"
        `)

        await queryRunner.query(`
            DROP INDEX "idx_custom_audit_log_platform_project"
        `)

        await queryRunner.query(`
            DROP INDEX "idx_custom_audit_log_platform_action"
        `)

        await queryRunner.query(`
            DROP INDEX "idx_custom_audit_log_created"
        `)

        await queryRunner.query(`
            DROP INDEX "idx_custom_audit_log_resource"
        `)

        await queryRunner.query(`
            DROP INDEX "idx_custom_audit_log_action"
        `)

        await queryRunner.query(`
            DROP INDEX "idx_custom_audit_log_userId"
        `)

        await queryRunner.query(`
            DROP INDEX "idx_custom_audit_log_projectId"
        `)

        await queryRunner.query(`
            DROP INDEX "idx_custom_audit_log_platformId"
        `)

        await queryRunner.query(`
            DROP TABLE "custom_audit_logs"
        `)
    }
}

