import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddCustomGitRepos1762042836000 implements MigrationInterface {
    name = 'AddCustomGitRepos1762042836000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "custom_git_repo" (
                "id" VARCHAR(21) NOT NULL,
                "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "projectId" VARCHAR(21) NOT NULL,
                "remoteUrl" VARCHAR NOT NULL,
                "branch" VARCHAR NOT NULL,
                "branchType" VARCHAR NOT NULL DEFAULT 'DEVELOPMENT',
                "sshPrivateKey" VARCHAR,
                "slug" VARCHAR NOT NULL,
                CONSTRAINT "PK_custom_git_repo" PRIMARY KEY ("id")
            )
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_custom_git_repo_project_id" ON "custom_git_repo" ("projectId")
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_custom_git_repo_project_id"`)
        await queryRunner.query(`DROP TABLE IF EXISTS "custom_git_repo"`)
    }
}

