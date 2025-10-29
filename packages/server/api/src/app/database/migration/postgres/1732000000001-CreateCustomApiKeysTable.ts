import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateCustomApiKeysTable1732000000001 implements MigrationInterface {
    name = 'CreateCustomApiKeysTable1732000000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "custom_api_keys" (
                "id" character varying(21) NOT NULL,
                "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "name" character varying NOT NULL,
                "description" character varying,
                "platformId" character varying(21) NOT NULL,
                "userId" character varying(21) NOT NULL,
                "keyHash" character varying NOT NULL,
                "keyPrefix" character varying NOT NULL,
                "lastUsedAt" TIMESTAMP WITH TIME ZONE,
                "isActive" boolean NOT NULL DEFAULT true,
                "expiresAt" TIMESTAMP WITH TIME ZONE,
                "permissions" jsonb NOT NULL DEFAULT '[]',
                CONSTRAINT "PK_custom_api_keys_id" PRIMARY KEY ("id")
            )
        `)

        await queryRunner.query(`
            CREATE INDEX "IDX_custom_api_keys_platform_id" ON "custom_api_keys" ("platformId")
        `)

        await queryRunner.query(`
            CREATE INDEX "IDX_custom_api_keys_user_id" ON "custom_api_keys" ("userId")
        `)

        await queryRunner.query(`
            CREATE INDEX "IDX_custom_api_keys_key_hash" ON "custom_api_keys" ("keyHash")
        `)

        await queryRunner.query(`
            CREATE INDEX "IDX_custom_api_keys_active" ON "custom_api_keys" ("isActive")
        `)

        await queryRunner.query(`
            ALTER TABLE "custom_api_keys" 
            ADD CONSTRAINT "FK_custom_api_keys_platform" 
            FOREIGN KEY ("platformId") REFERENCES "platform"("id") ON DELETE CASCADE
        `)

        await queryRunner.query(`
            ALTER TABLE "custom_api_keys" 
            ADD CONSTRAINT "FK_custom_api_keys_user" 
            FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "custom_api_keys"`)
    }
}

