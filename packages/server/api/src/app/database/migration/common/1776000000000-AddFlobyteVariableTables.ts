import { MigrationInterface, QueryRunner, Table, TableColumn, TableIndex } from 'typeorm'

export class AddFlobyteVariableTables1776000000000 implements MigrationInterface {
    name = 'AddFlobyteVariableTables1776000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const databaseType = queryRunner.connection.options.type as string

        // Create flobyte_flow_variable table
        const flowVariableTableExists = await queryRunner.hasTable('flobyte_flow_variable')
        if (!flowVariableTableExists) {
            if (databaseType === 'postgres') {
                await queryRunner.createTable(
                    new Table({
                        name: 'flobyte_flow_variable',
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
                                name: 'name',
                                type: 'varchar',
                                isNullable: false,
                            },
                            {
                                name: 'value',
                                type: 'text',
                                isNullable: false,
                            },
                            {
                                name: 'type',
                                type: 'varchar',
                                isNullable: false,
                                default: "'string'",
                            },
                            {
                                name: 'description',
                                type: 'varchar',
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
                    'flobyte_flow_variable',
                    new TableIndex({
                        name: 'IDX_flobyte_flow_variable_flowId',
                        columnNames: ['flowId'],
                    })
                )

                await queryRunner.createIndex(
                    'flobyte_flow_variable',
                    new TableIndex({
                        name: 'IDX_flobyte_flow_variable_projectId',
                        columnNames: ['projectId'],
                    })
                )

                await queryRunner.createIndex(
                    'flobyte_flow_variable',
                    new TableIndex({
                        name: 'IDX_flobyte_flow_variable_flowId_name',
                        columnNames: ['flowId', 'name'],
                        isUnique: true,
                    })
                )
            } else {
                // SQLite
                await queryRunner.query(`
                    CREATE TABLE "flobyte_flow_variable" (
                        "id" varchar PRIMARY KEY NOT NULL,
                        "flowId" varchar NOT NULL,
                        "projectId" varchar NOT NULL,
                        "name" varchar NOT NULL,
                        "value" text NOT NULL,
                        "type" varchar NOT NULL DEFAULT 'string',
                        "description" varchar,
                        "created" datetime NOT NULL DEFAULT (datetime('now')),
                        "updated" datetime NOT NULL DEFAULT (datetime('now'))
                    )
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_flow_variable_flowId" ON "flobyte_flow_variable" ("flowId")
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_flow_variable_projectId" ON "flobyte_flow_variable" ("projectId")
                `)

                await queryRunner.query(`
                    CREATE UNIQUE INDEX "IDX_flobyte_flow_variable_flowId_name" ON "flobyte_flow_variable" ("flowId", "name")
                `)
            }
        }

        // Create flobyte_global_variable table
        const globalVariableTableExists = await queryRunner.hasTable('flobyte_global_variable')
        if (!globalVariableTableExists) {
            if (databaseType === 'postgres') {
                await queryRunner.createTable(
                    new Table({
                        name: 'flobyte_global_variable',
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
                                name: 'name',
                                type: 'varchar',
                                isNullable: false,
                            },
                            {
                                name: 'value',
                                type: 'text',
                                isNullable: false,
                            },
                            {
                                name: 'type',
                                type: 'varchar',
                                isNullable: false,
                                default: "'string'",
                            },
                            {
                                name: 'description',
                                type: 'varchar',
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
                    'flobyte_global_variable',
                    new TableIndex({
                        name: 'IDX_flobyte_global_variable_projectId',
                        columnNames: ['projectId'],
                    })
                )

                await queryRunner.createIndex(
                    'flobyte_global_variable',
                    new TableIndex({
                        name: 'IDX_flobyte_global_variable_projectId_name',
                        columnNames: ['projectId', 'name'],
                        isUnique: true,
                    })
                )
            } else {
                // SQLite
                await queryRunner.query(`
                    CREATE TABLE "flobyte_global_variable" (
                        "id" varchar PRIMARY KEY NOT NULL,
                        "projectId" varchar NOT NULL,
                        "name" varchar NOT NULL,
                        "value" text NOT NULL,
                        "type" varchar NOT NULL DEFAULT 'string',
                        "description" varchar,
                        "created" datetime NOT NULL DEFAULT (datetime('now')),
                        "updated" datetime NOT NULL DEFAULT (datetime('now'))
                    )
                `)

                await queryRunner.query(`
                    CREATE INDEX "IDX_flobyte_global_variable_projectId" ON "flobyte_global_variable" ("projectId")
                `)

                await queryRunner.query(`
                    CREATE UNIQUE INDEX "IDX_flobyte_global_variable_projectId_name" ON "flobyte_global_variable" ("projectId", "name")
                `)
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const flowVariableTableExists = await queryRunner.hasTable('flobyte_flow_variable')
        if (flowVariableTableExists) {
            await queryRunner.dropTable('flobyte_flow_variable')
        }

        const globalVariableTableExists = await queryRunner.hasTable('flobyte_global_variable')
        if (globalVariableTableExists) {
            await queryRunner.dropTable('flobyte_global_variable')
        }
    }
}

