import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm'

export class AddFlobyteChatHistoryTable1777000000000 implements MigrationInterface {
    name = 'AddFlobyteChatHistoryTable1777000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const databaseType = queryRunner.connection.options.type as string

        // Create flobyte_chat_history table
        const chatHistoryTableExists = await queryRunner.hasTable('flobyte_chat_history')
        if (!chatHistoryTableExists) {
            if (databaseType === 'postgres') {
                await queryRunner.createTable(
                    new Table({
                        name: 'flobyte_chat_history',
                        columns: [
                            {
                                name: 'id',
                                type: 'varchar',
                                isPrimary: true,
                            },
                            {
                                name: 'flowId',
                                type: 'varchar',
                                isNullable: false,
                            },
                            {
                                name: 'projectId',
                                type: 'varchar',
                                isNullable: false,
                            },
                            {
                                name: 'chatId',
                                type: 'varchar',
                                isNullable: false,
                            },
                            {
                                name: 'role',
                                type: 'varchar',
                                isNullable: false,
                            },
                            {
                                name: 'content',
                                type: 'text',
                                isNullable: false,
                            },
                            {
                                name: 'metadata',
                                type: 'text',
                                isNullable: true,
                            },
                            {
                                name: 'created',
                                type: 'timestamp',
                                default: 'CURRENT_TIMESTAMP',
                            },
                        ],
                    }),
                    true
                )

                await queryRunner.createIndex(
                    'flobyte_chat_history',
                    new TableIndex({
                        name: 'IDX_flobyte_chat_history_flowId_chatId',
                        columnNames: ['flowId', 'chatId'],
                    })
                )

                await queryRunner.createIndex(
                    'flobyte_chat_history',
                    new TableIndex({
                        name: 'IDX_flobyte_chat_history_projectId',
                        columnNames: ['projectId'],
                    })
                )

                await queryRunner.createIndex(
                    'flobyte_chat_history',
                    new TableIndex({
                        name: 'IDX_flobyte_chat_history_chatId',
                        columnNames: ['chatId'],
                    })
                )

                await queryRunner.createIndex(
                    'flobyte_chat_history',
                    new TableIndex({
                        name: 'IDX_flobyte_chat_history_created',
                        columnNames: ['created'],
                    })
                )
            } else {
                // SQLite
                await queryRunner.query(`
                    CREATE TABLE "flobyte_chat_history" (
                        "id" varchar PRIMARY KEY NOT NULL,
                        "flowId" varchar NOT NULL,
                        "projectId" varchar NOT NULL,
                        "chatId" varchar NOT NULL,
                        "role" varchar NOT NULL,
                        "content" text NOT NULL,
                        "metadata" text,
                        "created" datetime NOT NULL DEFAULT (datetime('now'))
                    )
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_chat_history_flowId_chatId" ON "flobyte_chat_history" ("flowId", "chatId")
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_chat_history_projectId" ON "flobyte_chat_history" ("projectId")
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_chat_history_chatId" ON "flobyte_chat_history" ("chatId")
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_chat_history_created" ON "flobyte_chat_history" ("created")
                `)
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const chatHistoryTableExists = await queryRunner.hasTable('flobyte_chat_history')
        if (chatHistoryTableExists) {
            await queryRunner.dropTable('flobyte_chat_history')
        }
    }
}

