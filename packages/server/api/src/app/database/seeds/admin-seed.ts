import { AppSystemProp } from '@activepieces/server-shared'
import { ApEdition, ApEnvironment, PlatformRole, UserIdentityProvider } from '@activepieces/shared'
import { authenticationService } from '../../authentication/authentication.service'
import { FlagEntity } from '../../flags/flag.entity'
import { system } from '../../helper/system/system'
import { databaseConnection } from '../database-connection'
import { DataSeed } from './data-seed'

const ADMIN_SEEDED_FLAG = 'ADMIN_SEEDED'
const log = system.globalLogger()

const currentEnvIsProduction = (): boolean => {
    const env = system.get(AppSystemProp.ENVIRONMENT)
    return env === ApEnvironment.PRODUCTION
}

const adminAlreadySeeded = async (): Promise<boolean> => {
    const flagRepo = databaseConnection().getRepository(FlagEntity)
    const adminSeedsFlag = await flagRepo.findOneBy({ id: ADMIN_SEEDED_FLAG })
    return adminSeedsFlag?.value === true
}

const setAdminSeededFlag = async (): Promise<void> => {
    const flagRepo = databaseConnection().getRepository(FlagEntity)

    await flagRepo.save({
        id: ADMIN_SEEDED_FLAG,
        value: true,
    })
}

const checkIfAdminExists = async (): Promise<boolean> => {
    const userRepo = databaseConnection().getRepository('user')
    const adminUsers = await userRepo.find({
        where: { platformRole: PlatformRole.ADMIN }
    })
    return adminUsers.length > 0
}

const seedAdminUser = async (): Promise<void> => {
    const ADMIN_EMAIL = process.env.ACTIVEPIECES_ADMIN_EMAIL || 'admin@activepieces.com'
    const ADMIN_PASSWORD = process.env.ACTIVEPIECES_ADMIN_PASSWORD || 'admin123456'
    const ADMIN_FIRST_NAME = process.env.ACTIVEPIECES_ADMIN_FIRST_NAME || 'Admin'
    const ADMIN_LAST_NAME = process.env.ACTIVEPIECES_ADMIN_LAST_NAME || 'User'

    // Check if admin already exists
    const adminExists = await checkIfAdminExists()
    if (adminExists) {
        log.info({ name: 'seedAdminUser' }, 'Admin user already exists, skipping creation')
        return
    }

    try {
        await authenticationService(log).signUp({
            email: ADMIN_EMAIL,
            password: ADMIN_PASSWORD,
            firstName: ADMIN_FIRST_NAME,
            lastName: ADMIN_LAST_NAME,
            trackEvents: false,
            platformId: null,
            newsLetter: false,
            provider: UserIdentityProvider.EMAIL,
        })

        log.info({ name: 'seedAdminUser' }, `Admin user created: email=${ADMIN_EMAIL}`)
    } catch (error) {
        log.error({ name: 'seedAdminUser', error }, 'Failed to create admin user')
        throw error
    }
}

const seedAdminData = async (): Promise<void> => {
    // Skip in production unless explicitly enabled
    if (currentEnvIsProduction() && !process.env.ACTIVEPIECES_CREATE_ADMIN) {
        log.info({ name: 'seedAdminData' }, 'skip: production environment without ACTIVEPIECES_CREATE_ADMIN flag')
        return
    }

    if (await adminAlreadySeeded()) {
        log.info({ name: 'seedAdminData' }, 'skip: admin already seeded')
        return
    }

    await seedAdminUser()
    await setAdminSeededFlag()
}

export const adminSeed: DataSeed = {
    run: seedAdminData,
}

