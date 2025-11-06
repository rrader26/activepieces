import { ActivepiecesError, apId, ErrorCode, isNil, UserIdentity } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { nanoid } from 'nanoid'
import { repoFactory } from '../../core/db/repo-factory'
import { passwordHasher } from '../lib/password-hasher'
import { UserIdentityEntity } from './user-identity-entity'

export const userIdentityRepository = repoFactory(UserIdentityEntity)

export const userIdentityService = (log: FastifyBaseLogger) => ({
    async create(params: Pick<UserIdentity, 'email' | 'password' | 'firstName' | 'lastName' | 'trackEvents' | 'newsLetter' | 'provider' | 'verified'>): Promise<UserIdentity> {
        log.info({
            email: params.email,
        }, 'Creating user identity')

        const cleanedEmail = params.email.toLowerCase().trim()
        const hashedPassword = await passwordHasher.hash(params.password)
        const userByEmail = await userIdentityRepository().findOne({ where: { email: cleanedEmail } })
        if (userByEmail) {
            throw new ActivepiecesError({
                code: ErrorCode.EXISTING_USER,
                params: {
                    email: cleanedEmail,
                    platformId: null,
                },
            })
        }
        const newUserIdentity: UserIdentity = {
            firstName: params.firstName,
            lastName: params.lastName,
            provider: params.provider,
            email: cleanedEmail,
            created: new Date().toISOString(),
            updated: new Date().toISOString(),
            verified: params.verified,
            id: apId(),
            password: hashedPassword,
            trackEvents: params.trackEvents,
            newsLetter: params.newsLetter,
            tokenVersion: nanoid(),
        }
        const identity = await userIdentityRepository().save(newUserIdentity)
        return identity
    },
    async verifyIdentityPassword(params: VerifyIdentityPasswordParams): Promise<UserIdentity> {
        log.debug({
            email: params.email,
        }, 'Verifying identity password')
        
        const userIdentity = await getIdentityByEmail(params.email)
        if (isNil(userIdentity)) {
            log.warn({
                email: params.email,
            }, 'Identity not found for email')
            throw new ActivepiecesError({
                code: ErrorCode.INVALID_CREDENTIALS,
                params: null,
            })
        }
        
        log.debug({
            identityId: userIdentity.id,
            email: params.email,
            verified: userIdentity.verified,
            hasPassword: !!userIdentity.password,
        }, 'Identity found, checking verification status')
        
        if (!userIdentity.verified) {
            log.warn({
                identityId: userIdentity.id,
                email: params.email,
            }, 'Identity not verified')
            throw new ActivepiecesError({
                code: ErrorCode.EMAIL_IS_NOT_VERIFIED,
                params: {
                    email: userIdentity.email,
                },
            })
        }

        log.debug({
            identityId: userIdentity.id,
            storedPasswordPrefix: userIdentity.password ? userIdentity.password.substring(0, 10) + '...' : 'null',
        }, 'Comparing passwords')
        
        const passwordMatches = await passwordHasher.compare(params.password, userIdentity.password)
        
        log.debug({
            identityId: userIdentity.id,
            passwordMatches,
        }, 'Password comparison result')
        
        if (!passwordMatches) {
            log.warn({
                identityId: userIdentity.id,
                email: params.email,
            }, 'Password mismatch')
            throw new ActivepiecesError({
                code: ErrorCode.INVALID_CREDENTIALS,
                params: null,
            })
        }
        
        log.info({
            identityId: userIdentity.id,
            email: params.email,
        }, 'Password verified successfully')
        
        return userIdentity
    },
    async getIdentityByEmail(email: string): Promise<UserIdentity | null> {
        const cleanedEmail = email.toLowerCase().trim()
        return userIdentityRepository().findOneBy({ email: cleanedEmail })
    },
    async getOneOrFail(params: GetOneOrFailParams): Promise<UserIdentity> {
        const userIdentity = await userIdentityRepository().findOneByOrFail({ id: params.id })
        return userIdentity
    },
    async getBasicInformation(id: string): Promise<Pick<UserIdentity, 'email' | 'firstName' | 'lastName' | 'trackEvents' | 'newsLetter'>> {
        const user = await userIdentityRepository().findOneByOrFail({ id })
        return {
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            trackEvents: user.trackEvents,
            newsLetter: user.newsLetter,
        }
    },
    async updatePassword(params: UpdatePasswordParams): Promise<void> {
        log.info({
            identityId: params.id,
        }, 'Starting password update')
        
        const hashedPassword = await passwordHasher.hash(params.newPassword)
        log.debug({
            identityId: params.id,
            hashedPasswordPrefix: hashedPassword.substring(0, 10) + '...',
        }, 'Password hashed, updating database')
        
        const result = await userIdentityRepository().update(params.id, {
            password: hashedPassword,
            tokenVersion: nanoid(),
        })
        
        log.info({
            identityId: params.id,
            affected: result.affected,
        }, 'Password update completed')
        
        // Verify the password was actually saved by fetching it
        const updatedIdentity = await userIdentityRepository().findOneBy({ id: params.id })
        if (!updatedIdentity) {
            log.error({
                identityId: params.id,
            }, 'Identity not found after password update')
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityType: 'UserIdentity',
                    entityId: params.id,
                },
            })
        }
        
        // Verify the password matches what we just set
        const passwordMatches = await passwordHasher.compare(params.newPassword, updatedIdentity.password)
        if (!passwordMatches) {
            log.error({
                identityId: params.id,
            }, 'Password verification failed immediately after update - password may not have been saved correctly')
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: 'Password update verification failed',
                },
            })
        }
        
        log.info({
            identityId: params.id,
        }, 'Password update verified successfully')
    },
    async verify(id: string): Promise<UserIdentity> {
        const user = await userIdentityRepository().findOneByOrFail({ id })
        if (user.verified) {
            throw new ActivepiecesError({
                code: ErrorCode.AUTHORIZATION,
                params: {
                    message: 'User is already verified',
                },
            })
        }
        return userIdentityRepository().save({
            ...user,
            verified: true,
        })
    },
})


async function getIdentityByEmail(email: string): Promise<UserIdentity | null> {
    const cleanedEmail = email.toLowerCase().trim()
    return userIdentityRepository().findOneBy({ email: cleanedEmail })
}

type GetOneOrFailParams = {
    id: string
}

type UpdatePasswordParams = {
    id: string
    newPassword: string
}

type VerifyIdentityPasswordParams = {
    email: string
    password: string
}
