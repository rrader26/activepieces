import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm'

export class AddFlobyteFlowTable1773000000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if table already exists
        const tableExists = await queryRunner.hasTable('flobyte_flow')
        if (tableExists) {
            return
        }

        const databaseType = queryRunner.connection.options.type as string

        if (databaseType === 'postgres') {
            await queryRunner.createTable(
                new Table({
                    name: 'flobyte_flow',
                    columns: [
                        {
                            name: 'id',
                            type: 'varchar',
                            isPrimary: true,
                        },
                        {
                            name: 'name',
                            type: 'varchar',
                            isNullable: false,
                        },
                        {
                            name: 'projectId',
                            type: 'varchar',
                            isNullable: false,
                        },
                        {
                            name: 'flowData',
                            type: 'text',
                            isNullable: false,
                        },
                        {
                            name: 'deployed',
                            type: 'boolean',
                            isNullable: true,
                            default: false,
                        },
                        {
                            name: 'isPublic',
                            type: 'boolean',
                            isNullable: true,
                            default: false,
                        },
                        {
                            name: 'chatbotConfig',
                            type: 'text',
                            isNullable: true,
                        },
                        {
                            name: 'apiConfig',
                            type: 'text',
                            isNullable: true,
                        },
                        {
                            name: 'speechToText',
                            type: 'text',
                            isNullable: true,
                        },
                        {
                            name: 'textToSpeech',
                            type: 'text',
                            isNullable: true,
                        },
                        {
                            name: 'followUpPrompts',
                            type: 'text',
                            isNullable: true,
                        },
                        {
                            name: 'category',
                            type: 'varchar',
                            isNullable: true,
                        },
                        {
                            name: 'type',
                            type: 'varchar',
                            isNullable: true,
                            default: "'CHATFLOW'",
                        },
                        {
                            name: 'created',
                            type: 'timestamp',
                            default: 'CURRENT_TIMESTAMP',
                        },
                        {
                            name: 'updated',
                            type: 'timestamp',
                            default: 'CURRENT_TIMESTAMP',
                        },
                    ],
                }),
                true
            )

            await queryRunner.createIndex(
                'flobyte_flow',
                new TableIndex({
                    name: 'IDX_flobyte_flow_projectId',
                    columnNames: ['projectId'],
                })
            )

            await queryRunner.createIndex(
                'flobyte_flow',
                new TableIndex({
                    name: 'IDX_flobyte_flow_projectId_name',
                    columnNames: ['projectId', 'name'],
                })
            )
        } else {
            // SQLite
            await queryRunner.query(`
                CREATE TABLE IF NOT EXISTS "flobyte_flow" (
                    "id" varchar PRIMARY KEY NOT NULL,
                    "name" varchar NOT NULL,
                    "projectId" varchar NOT NULL,
                    "flowData" text NOT NULL,
                    "deployed" boolean DEFAULT 0,
                    "isPublic" boolean DEFAULT 0,
                    "chatbotConfig" text,
                    "apiConfig" text,
                    "speechToText" text,
                    "textToSpeech" text,
                    "followUpPrompts" text,
                    "category" varchar,
                    "type" varchar DEFAULT 'CHATFLOW',
                    "created" datetime DEFAULT (datetime('now')),
                    "updated" datetime DEFAULT (datetime('now'))
                )
            `)

            await queryRunner.query(`
                CREATE INDEX IF NOT EXISTS "IDX_flobyte_flow_projectId" ON "flobyte_flow" ("projectId")
            `)

            await queryRunner.query(`
                CREATE INDEX IF NOT EXISTS "IDX_flobyte_flow_projectId_name" ON "flobyte_flow" ("projectId", "name")
            `)
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const tableExists = await queryRunner.hasTable('flobyte_flow')
        if (tableExists) {
            await queryRunner.dropTable('flobyte_flow')
        }
    }
}

