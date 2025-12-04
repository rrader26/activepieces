import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddActivepiecesFlowIdToFlobyteFlow1774000000000 implements MigrationInterface {
    name = 'AddActivepiecesFlowIdToFlobyteFlow1774000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const tableExists = await queryRunner.hasTable('flobyte_flow')
        if (!tableExists) {
            return
        }

        const databaseType = queryRunner.connection.options.type as string

        // Check if column already exists
        let columnExists = false
        if (databaseType === 'postgres') {
            const result = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_name = 'flobyte_flow' 
                    AND column_name = 'activepiecesFlowId'
                )
            `)
            columnExists = result[0]?.exists || false
        } else {
            // SQLite - check by querying table info
            try {
                const result = await queryRunner.query(`
                    PRAGMA table_info(flobyte_flow)
                `)
                columnExists = result.some((row: any) => row.name === 'activepiecesFlowId')
            } catch {
                columnExists = false
            }
        }

        if (columnExists) {
            return
        }

        if (databaseType === 'postgres') {
            await queryRunner.addColumn(
                'flobyte_flow',
                new TableColumn({
                    name: 'activepiecesFlowId',
                    type: 'varchar',
                    isNullable: true,
                })
            )
        } else {
            // SQLite
            await queryRunner.query(`
                ALTER TABLE "flobyte_flow" 
                ADD COLUMN "activepiecesFlowId" varchar
            `)
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const tableExists = await queryRunner.hasTable('flobyte_flow')
        if (!tableExists) {
            return
        }

        const databaseType = queryRunner.connection.options.type as string
        let columnExists = false
        if (databaseType === 'postgres') {
            const result = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_name = 'flobyte_flow' 
                    AND column_name = 'activepiecesFlowId'
                )
            `)
            columnExists = result[0]?.exists || false
        } else {
            // SQLite - check by querying table info
            try {
                const result = await queryRunner.query(`
                    PRAGMA table_info(flobyte_flow)
                `)
                columnExists = result.some((row: any) => row.name === 'activepiecesFlowId')
            } catch {
                columnExists = false
            }
        }

        if (columnExists) {
            await queryRunner.dropColumn('flobyte_flow', 'activepiecesFlowId')
        }
    }
}

