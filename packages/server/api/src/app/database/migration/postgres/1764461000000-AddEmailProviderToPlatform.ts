import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddEmailProviderToPlatform1764461000000 implements MigrationInterface {
    name = 'AddEmailProviderToPlatform1764461000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if column already exists
        const table = await queryRunner.getTable('platform')
        const emailProviderColumn = table?.findColumnByName('emailProvider')

        if (!emailProviderColumn) {
            await queryRunner.addColumn(
                'platform',
                new TableColumn({
                    name: 'emailProvider',
                    type: 'jsonb',
                    isNullable: true,
                }),
            )
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const table = await queryRunner.getTable('platform')
        const emailProviderColumn = table?.findColumnByName('emailProvider')

        if (emailProviderColumn) {
            await queryRunner.dropColumn('platform', 'emailProvider')
        }
    }
}

