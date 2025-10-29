import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateCustomBrandingTable1732000000003 implements MigrationInterface {
    name = 'CreateCustomBrandingTable1732000000003'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "custom_branding" (
                "id" character varying(21) NOT NULL,
                "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "platformId" character varying(21) NOT NULL,
                "platformName" character varying NOT NULL,
                "primaryColor" character varying NOT NULL,
                "secondaryColor" character varying,
                "accentColor" character varying,
                "logoUrl" character varying,
                "logoIconUrl" character varying,
                "faviconUrl" character varying,
                "backgroundImageUrl" character varying,
                "customCss" text,
                "smtpHost" character varying,
                "smtpPort" integer,
                "smtpUser" character varying,
                "smtpPassword" character varying,
                "smtpSenderEmail" character varying,
                "smtpSenderName" character varying,
                "smtpUseSSL" boolean DEFAULT false,
                "smtpUseTLS" boolean DEFAULT false,
                "customDomain" character varying,
                "customDomainVerified" boolean DEFAULT false,
                "showPoweredBy" boolean DEFAULT true,
                "privacyPolicyUrl" character varying,
                "termsOfServiceUrl" character varying,
                "supportEmail" character varying,
                "supportUrl" character varying,
                "isActive" boolean DEFAULT true,
                CONSTRAINT "PK_custom_branding_id" PRIMARY KEY ("id")
            )
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_custom_branding_platformId" ON "custom_branding" ("platformId")
        `)

        await queryRunner.query(`
            CREATE INDEX "idx_custom_branding_isActive" ON "custom_branding" ("isActive")
        `)

        await queryRunner.query(`
            ALTER TABLE "custom_branding" ADD CONSTRAINT "fk_custom_branding_platformId" FOREIGN KEY ("platformId") REFERENCES "platform"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "custom_branding" DROP CONSTRAINT "fk_custom_branding_platformId"
        `)
        
        await queryRunner.query(`
            DROP INDEX "idx_custom_branding_isActive"
        `)
        
        await queryRunner.query(`
            DROP INDEX "idx_custom_branding_platformId"
        `)
        
        await queryRunner.query(`
            DROP TABLE "custom_branding"
        `)
    }
}
