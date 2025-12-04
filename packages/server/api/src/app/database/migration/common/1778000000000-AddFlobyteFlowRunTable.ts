import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm'

export class AddFlobyteFlowRunTable1778000000000 implements MigrationInterface {
    name = 'AddFlobyteFlowRunTable1778000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const databaseType = queryRunner.connection.options.type as string

        // Create flobyte_flow_run table
        const flowRunTableExists = await queryRunner.hasTable('flobyte_flow_run')
        if (!flowRunTableExists) {
            if (databaseType === 'postgres') {
                await queryRunner.createTable(
                    new Table({
                        name: 'flobyte_flow_run',
                        columns: [
                            {
                                name: 'id',
                                type: 'varchar',
                                isPrimary: true,
                            },
                            {
                                name: 'projectId',
                                type: 'varchar',
                                isNullable: false,
                            },
                            {
                                name: 'flowId',
                                type: 'varchar',
                                isNullable: false,
                            },
                            {
                                name: 'status',
                                type: 'varchar',
                                isNullable: false,
                            },
                            {
                                name: 'duration',
                                type: 'integer',
                                isNullable: true,
                            },
                            {
                                name: 'startTime',
                                type: 'timestamp',
                                default: 'CURRENT_TIMESTAMP',
                            },
                            {
                                name: 'finishTime',
                                type: 'timestamp',
                                isNullable: true,
                            },
                            {
                                name: 'error',
                                type: 'text',
                                isNullable: true,
                            },
                            {
                                name: 'failedNodeId',
                                type: 'varchar',
                                isNullable: true,
                            },
                            {
                                name: 'failedNodeName',
                                type: 'varchar',
                                isNullable: true,
                            },
                            {
                                name: 'result',
                                type: 'text',
                                isNullable: true,
                            },
                            {
                                name: 'executionData',
                                type: 'text',
                                isNullable: true,
                            },
                            {
                                name: 'chatId',
                                type: 'varchar',
                                isNullable: true,
                            },
                            {
                                name: 'incomingInput',
                                type: 'text',
                                isNullable: true,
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
                    'flobyte_flow_run',
                    new TableIndex({
                        name: 'IDX_flobyte_flow_run_flowId',
                        columnNames: ['flowId'],
                    })
                )

                await queryRunner.createIndex(
                    'flobyte_flow_run',
                    new TableIndex({
                        name: 'IDX_flobyte_flow_run_projectId',
                        columnNames: ['projectId'],
                    })
                )

                await queryRunner.createIndex(
                    'flobyte_flow_run',
                    new TableIndex({
                        name: 'IDX_flobyte_flow_run_projectId_flowId',
                        columnNames: ['projectId', 'flowId'],
                    })
                )

                await queryRunner.createIndex(
                    'flobyte_flow_run',
                    new TableIndex({
                        name: 'IDX_flobyte_flow_run_startTime',
                        columnNames: ['startTime'],
                    })
                )

                await queryRunner.createIndex(
                    'flobyte_flow_run',
                    new TableIndex({
                        name: 'IDX_flobyte_flow_run_status',
                        columnNames: ['status'],
                    })
                )
            } else {
                // SQLite
                await queryRunner.query(`
                    CREATE TABLE "flobyte_flow_run" (
                        "id" varchar PRIMARY KEY NOT NULL,
                        "projectId" varchar NOT NULL,
                        "flowId" varchar NOT NULL,
                        "status" varchar NOT NULL,
                        "duration" integer,
                        "startTime" datetime NOT NULL DEFAULT (datetime('now')),
                        "finishTime" datetime,
                        "error" text,
                        "failedNodeId" varchar,
                        "failedNodeName" varchar,
                        "result" text,
                        "executionData" text,
                        "chatId" varchar,
                        "incomingInput" text,
                        "created" datetime NOT NULL DEFAULT (datetime('now')),
                        "updated" datetime NOT NULL DEFAULT (datetime('now'))
                    )
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_flow_run_flowId" ON "flobyte_flow_run" ("flowId")
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_flow_run_projectId" ON "flobyte_flow_run" ("projectId")
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_flow_run_projectId_flowId" ON "flobyte_flow_run" ("projectId", "flowId")
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_flow_run_startTime" ON "flobyte_flow_run" ("startTime")
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_flow_run_status" ON "flobyte_flow_run" ("status")
                `)
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const flowRunTableExists = await queryRunner.hasTable('flobyte_flow_run')
        if (flowRunTableExists) {
            await queryRunner.dropTable('flobyte_flow_run')
        }
    }
}

