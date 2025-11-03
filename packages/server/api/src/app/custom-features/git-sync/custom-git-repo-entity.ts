import { EntitySchema } from 'typeorm'
import { ApIdSchema, BaseColumnSchemaPart } from '../../database/database-common'

export interface CustomGitRepoSchema {
    id: string
    created: string
    updated: string
    projectId: string
    remoteUrl: string
    branch: string
    branchType: string
    sshPrivateKey: string | null
    slug: string
}

export const CustomGitRepoEntity = new EntitySchema<CustomGitRepoSchema>({
    name: 'custom_git_repo',
    columns: {
        ...BaseColumnSchemaPart,
        projectId: ApIdSchema,
        remoteUrl: {
            type: String,
            nullable: false,
        },
        branch: {
            type: String,
            nullable: false,
        },
        branchType: {
            type: String,
            nullable: false,
            default: 'DEVELOPMENT',
        },
        sshPrivateKey: {
            type: String,
            nullable: true,
        },
        slug: {
            type: String,
            nullable: false,
        },
    },
    indices: [
        {
            name: 'idx_custom_git_repo_project_id',
            columns: ['projectId'],
            unique: true,
        },
    ],
})
