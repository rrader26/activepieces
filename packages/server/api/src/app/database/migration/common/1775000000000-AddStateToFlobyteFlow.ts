import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddStateToFlobyteFlow1775000000000 implements MigrationInterface {
    name = 'AddStateToFlobyteFlow1775000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const tableExists = await queryRunner.hasTable('flobyte_flow')
        if (!tableExists) {
            return
        }

        const databaseType = queryRunner.connection.options.type as string

        // Check if columns already exist
        let stateColumnExists = false
        let publishedVersionIdColumnExists = false

        if (databaseType === 'postgres') {
            const stateResult = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_name = 'flobyte_flow' 
                    AND column_name = 'state'
                )
            `)
            stateColumnExists = stateResult[0]?.exists || false

            const publishedResult = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_name = 'flobyte_flow' 
                    AND column_name = 'publishedVersionId'
                )
            `)
            publishedVersionIdColumnExists = publishedResult[0]?.exists || false
        } else {
            // SQLite - check by querying table info
            try {
                const result = await queryRunner.query(`
                    PRAGMA table_info(flobyte_flow)
                `)
                stateColumnExists = result.some((row: any) => row.name === 'state')
                publishedVersionIdColumnExists = result.some((row: any) => row.name === 'publishedVersionId')
            } catch {
                stateColumnExists = false
                publishedVersionIdColumnExists = false
            }
        }

        if (!stateColumnExists) {
            if (databaseType === 'postgres') {
                await queryRunner.addColumn(
                    'flobyte_flow',
                    new TableColumn({
                        name: 'state',
                        type: 'varchar',
                        length: '50',
                        default: "'DRAFT'",
                        isNullable: false,
                    })
                )
            } else {
                // SQLite
                await queryRunner.query(`
                    ALTER TABLE "flobyte_flow" 
                    ADD COLUMN "state" varchar(50) DEFAULT 'DRAFT' NOT NULL
                `)
            }
        }

        if (!publishedVersionIdColumnExists) {
            if (databaseType === 'postgres') {
                await queryRunner.addColumn(
                    'flobyte_flow',
                    new TableColumn({
                        name: 'publishedVersionId',
                        type: 'varchar',
                        isNullable: true,
                    })
                )
            } else {
                // SQLite
                await queryRunner.query(`
                    ALTER TABLE "flobyte_flow" 
                    ADD COLUMN "publishedVersionId" varchar
                `)
            }
        }

        // Update existing flows to have DRAFT state
        await queryRunner.query(`
            UPDATE flobyte_flow 
            SET state = 'DRAFT' 
            WHERE state IS NULL OR state = ''
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const tableExists = await queryRunner.hasTable('flobyte_flow')
        if (!tableExists) {
            return
        }

        const databaseType = queryRunner.connection.options.type as string
        let stateColumnExists = false
        let publishedVersionIdColumnExists = false

        if (databaseType === 'postgres') {
            const stateResult = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_name = 'flobyte_flow' 
                    AND column_name = 'state'
                )
            `)
            stateColumnExists = stateResult[0]?.exists || false

            const publishedResult = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.columns 
                    WHERE table_name = 'flobyte_flow' 
                    AND column_name = 'publishedVersionId'
                )
            `)
            publishedVersionIdColumnExists = publishedResult[0]?.exists || false
        } else {
            // SQLite - check by querying table info
            try {
                const result = await queryRunner.query(`
                    PRAGMA table_info(flobyte_flow)
                `)
                stateColumnExists = result.some((row: any) => row.name === 'state')
                publishedVersionIdColumnExists = result.some((row: any) => row.name === 'publishedVersionId')
            } catch {
                stateColumnExists = false
                publishedVersionIdColumnExists = false
            }
        }

        if (stateColumnExists) {
            await queryRunner.dropColumn('flobyte_flow', 'state')
        }

        if (publishedVersionIdColumnExists) {
            await queryRunner.dropColumn('flobyte_flow', 'publishedVersionId')
        }
    }
}

