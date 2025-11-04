import { MigrationInterface, QueryRunner } from 'typeorm'
import { system } from '../../../helper/system/system'
import { ApEdition } from '@activepieces/shared'

const log = system.globalLogger()

export class CreateProjectMemberTableForCommunity1762261793000 implements MigrationInterface {
    name = 'CreateProjectMemberTableForCommunity1762261793000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        log.info('Running migration CreateProjectMemberTableForCommunity1762261793000')
        
        // Check if table already exists
        const tableExists = await queryRunner.hasTable('project_member')
        if (tableExists) {
            log.info('project_member table already exists, skipping creation')
            return
        }

        // Create project_member table for COMMUNITY edition
        await queryRunner.query(`
            CREATE TABLE "project_member" (
                "id" character varying(21) NOT NULL,
                "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "userId" character varying(21) NOT NULL,
                "projectId" character varying(21) NOT NULL,
                "platformId" character varying(21) NOT NULL,
                "projectRoleId" character varying(21) NOT NULL,
                CONSTRAINT "PK_project_member_id" PRIMARY KEY ("id")
            )
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_project_member_project_id_user_id_platform_id" 
            ON "project_member" ("projectId", "userId", "platformId")
        `)

        await queryRunner.query(`
            ALTER TABLE "project_member"
            ADD CONSTRAINT "fk_project_member_user_id" 
            FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `)

        await queryRunner.query(`
            ALTER TABLE "project_member"
            ADD CONSTRAINT "fk_project_member_project_id" 
            FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `)

        await queryRunner.query(`
            ALTER TABLE "project_member"
            ADD CONSTRAINT "fk_project_member_project_role_id" 
            FOREIGN KEY ("projectRoleId") REFERENCES "project_role"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `)

        log.info('Finished migration CreateProjectMemberTableForCommunity1762261793000')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        log.info('Rolling back migration CreateProjectMemberTableForCommunity1762261793000')
        
        const tableExists = await queryRunner.hasTable('project_member')
        if (!tableExists) {
            log.info('project_member table does not exist, skipping rollback')
            return
        }

        await queryRunner.query(`
            ALTER TABLE "project_member" DROP CONSTRAINT IF EXISTS "fk_project_member_project_role_id"
        `)

        await queryRunner.query(`
            ALTER TABLE "project_member" DROP CONSTRAINT IF EXISTS "fk_project_member_project_id"
        `)

        await queryRunner.query(`
            ALTER TABLE "project_member" DROP CONSTRAINT IF EXISTS "fk_project_member_user_id"
        `)

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_project_member_project_id_user_id_platform_id"
        `)

        await queryRunner.query(`
            DROP TABLE IF EXISTS "project_member"
        `)

        log.info('Finished rolling back migration CreateProjectMemberTableForCommunity1762261793000')
    }
}

