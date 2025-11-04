import { OtpType } from '@activepieces/ee-shared'
import { cryptoUtils } from '@activepieces/server-shared'
import { ActivepiecesError, ApEdition, ApFlagId, assertNotNullOrUndefined, AuthenticationResponse, ErrorCode, isNil, PlatformRole, PlatformWithoutSensitiveData, User, UserIdentity, UserIdentityProvider } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { otpService } from '../ee/authentication/otp/otp-service'
import { flagService } from '../flags/flag.service'
import { system } from '../helper/system/system'
import { platformRepo, platformService } from '../platform/platform.service'
import { platformUtils } from '../platform/platform.utils'
import { projectService } from '../project/project-service'
import { userService } from '../user/user-service'
import { userInvitationsService } from '../user-invitations/user-invitation.service'
import { authenticationUtils } from './authentication-utils'
import { userIdentityService } from './user-identity/user-identity-service'

export const authenticationService = (log: FastifyBaseLogger) => ({
    async signUp(params: SignUpParams): Promise<AuthenticationResponse> {
        if (!isNil(params.platformId)) {
            await authenticationUtils.assertEmailAuthIsEnabled({
                platformId: params.platformId,
                provider: params.provider,
            })
            await authenticationUtils.assertDomainIsAllowed({
                email: params.email,
                platformId: params.platformId,
            })
        }
        if (isNil(params.platformId)) {
            const userIdentity = await userIdentityService(log).create({
                ...params,
                verified: params.provider === UserIdentityProvider.GOOGLE || params.provider === UserIdentityProvider.JWT || params.provider === UserIdentityProvider.SAML,
            })
            return createUserAndPlatform(userIdentity, log)
        }

        await authenticationUtils.assertUserIsInvitedToPlatformOrProject(log, {
            email: params.email,
            platformId: params.platformId,
        })
        const userIdentity = await userIdentityService(log).create({
            ...params,
            verified: true,
        })
        const user = await userService.create({
            identityId: userIdentity.id,
            platformRole: PlatformRole.MEMBER,
            platformId: params.platformId,
        })
        await userInvitationsService(log).provisionUserInvitation({
            email: params.email,
        })

        return authenticationUtils.getProjectAndToken({
            userId: user.id,
            platformId: params.platformId,
            projectId: null,
        })
    },
    async signInWithPassword(params: SignInWithPasswordParams): Promise<AuthenticationResponse> {
        try {
            log.info({ email: params.email, predefinedPlatformId: params.predefinedPlatformId }, 'Starting sign in with password')
            
            const identity = await userIdentityService(log).verifyIdentityPassword(params)
            log.info({ identityId: identity.id, email: params.email }, 'Password verified, finding platform')
            
            // First, try to find a user with this identity
            const allUsers = await userService.getByIdentityId({ identityId: identity.id })
            log.info({ identityId: identity.id, userCount: allUsers.length, email: params.email }, 'Found users with this identity')
            
            let platformId: string | null = null
            let user: User | null = null
            
            // If predefinedPlatformId is provided, try to use it first
            if (!isNil(params.predefinedPlatformId)) {
                log.info({ predefinedPlatformId: params.predefinedPlatformId, identityId: identity.id }, 'Checking predefined platform')
                user = await userService.getOneByIdentityAndPlatform({
                    identityId: identity.id,
                    platformId: params.predefinedPlatformId,
                })
                if (!isNil(user)) {
                    platformId = params.predefinedPlatformId
                    log.info({ platformId, userId: user.id, email: params.email }, 'User found for predefined platform')
                } else {
                    log.warn({ predefinedPlatformId: params.predefinedPlatformId, identityId: identity.id }, 'User not found for predefined platform, will try user\'s actual platform')
                }
            }
            
            // If no user found yet, use the first user's platformId
            if (isNil(user) && allUsers.length > 0) {
                user = allUsers[0]
                platformId = user.platformId || null
                log.info({ platformId, userId: user.id, email: params.email }, 'Using first user\'s platformId')
            }
            
            // If still no platform, try the old method
            if (isNil(platformId)) {
                platformId = await getPersonalPlatformIdForIdentity(identity.id)
                if (!isNil(platformId)) {
                    user = await userService.getOneByIdentityAndPlatform({
                        identityId: identity.id,
                        platformId,
                    })
                }
            }
            
            if (isNil(platformId) || isNil(user)) {
                log.error({ identityId: identity.id, email: params.email, platformId, userFound: !isNil(user) }, 'No platform or user found for identity')
                throw new ActivepiecesError({
                    code: ErrorCode.AUTHENTICATION,
                    params: {
                        message: 'No platform found for identity',
                    },
                })
            }
            
            log.info({ platformId, userId: user.id, identityId: identity.id }, 'Platform and user found, checking auth settings')
            
            await authenticationUtils.assertEmailAuthIsEnabled({
                platformId,
                provider: UserIdentityProvider.EMAIL,
            })
            log.debug({ platformId }, 'Email auth enabled check passed')
            
            await authenticationUtils.assertDomainIsAllowed({
                email: params.email,
                platformId,
            })
            log.debug({ platformId, email: params.email }, 'Domain allowed check passed')
            
            log.info({ userId: user.id, platformId, email: params.email }, 'User found, getting project and token')
            
            return await authenticationUtils.getProjectAndToken({
                userId: user.id,
                platformId,
                projectId: null,
            })
        } catch (error) {
            log.error({
                error: error instanceof Error ? error.message : String(error),
                email: params.email,
                errorStack: error instanceof Error ? error.stack : undefined,
            }, 'Sign in failed')
            throw error
        }
    },
    async federatedAuthn(params: FederatedAuthnParams): Promise<AuthenticationResponse> {
        const platformId = isNil(params.predefinedPlatformId) ? await getPersonalPlatformIdForFederatedAuthn(params.email, log) : params.predefinedPlatformId
        const userIdentity = await userIdentityService(log).getIdentityByEmail(params.email)

        if (isNil(platformId)) {
            if (!isNil(userIdentity)) {
                // User already exists, create a new personal platform and return token
                return createUserAndPlatform(userIdentity, log)
            }
            // Create New Identity and Platform
            return authenticationService(log).signUp({
                email: params.email,
                firstName: params.firstName,
                lastName: params.lastName,
                newsLetter: params.newsLetter,
                trackEvents: params.trackEvents,
                provider: params.provider,
                platformId: null,
                password: await cryptoUtils.generateRandomPassword(),
            })
        }
        if (isNil(userIdentity)) {
            return authenticationService(log).signUp({
                email: params.email,
                firstName: params.firstName,
                lastName: params.lastName,
                newsLetter: params.newsLetter,
                trackEvents: params.trackEvents,
                provider: params.provider,
                platformId,
                password: await cryptoUtils.generateRandomPassword(),
            })
        }
        await userInvitationsService(log).provisionUserInvitation({
            email: params.email,
        })
        const user = await userService.getOneByIdentityAndPlatform({
            identityId: userIdentity.id,
            platformId,
        })
        assertNotNullOrUndefined(user, 'User Identity is found but not the user')
        return authenticationUtils.getProjectAndToken({
            userId: user.id,
            platformId,
            projectId: null,
        })
    },
    async switchPlatform(params: SwitchPlatformParams): Promise<AuthenticationResponse> {
        const platforms = await platformService.listPlatformsForIdentityWithAtleastProject({ identityId: params.identityId })
        const platform = platforms.find((platform) => platform.id === params.platformId)
        await assertUserCanSwitchToPlatform(null, platform)

        assertNotNullOrUndefined(platform, 'Platform not found')
        const user = await getUserForPlatform(params.identityId, platform)
        return authenticationUtils.getProjectAndToken({
            userId: user.id,
            platformId: platform.id,
            projectId: null,
        })
    },
    async switchProject(params: SwitchProjectParams): Promise<AuthenticationResponse> {
        const project = await projectService.getOneOrThrow(params.projectId)
        const projectPlatform = await platformService.getOneWithPlanOrThrow(project.platformId)
        await assertUserCanSwitchToPlatform(params.currentPlatformId, projectPlatform)
        const user = await getUserForPlatform(params.identityId, projectPlatform)
        return authenticationUtils.getProjectAndToken({
            userId: user.id,
            platformId: project.platformId,
            projectId: params.projectId,
        })
    },
})

async function assertUserCanSwitchToPlatform(currentPlatformId: string | null, platform: PlatformWithoutSensitiveData | undefined): Promise<void> {
    if (isNil(platform)) {
        throw new ActivepiecesError({
            code: ErrorCode.AUTHORIZATION,
            params: {
                message: 'The user is not a member of the platform',
            },
        })
    }
    const samePlatform = currentPlatformId === platform.id
    const allowToSwitch = !platformUtils.isCustomerOnDedicatedDomain(platform) || samePlatform
    if (!allowToSwitch) {
        throw new ActivepiecesError({
            code: ErrorCode.AUTHENTICATION,
            params: {
                message: 'The user is not a member of the platform',
            },
        })
    }
}

async function getUserForPlatform(identityId: string, platform: PlatformWithoutSensitiveData): Promise<User> {
    const user = await userService.getOneByIdentityAndPlatform({
        identityId,
        platformId: platform.id,
    })
    if (isNil(user)) {
        throw new ActivepiecesError({
            code: ErrorCode.AUTHORIZATION,
            params: {
                message: 'User is not member of the platform',
            },
        })
    }
    return user
}

async function createUserAndPlatform(userIdentity: UserIdentity, log: FastifyBaseLogger): Promise<AuthenticationResponse> {
    const user = await userService.create({
        identityId: userIdentity.id,
        platformRole: PlatformRole.ADMIN,
        platformId: null,
    })
    const platform = await platformService.create({
        ownerId: user.id,
        name: userIdentity.firstName + '\'s Platform',
    })
    await userService.addOwnerToPlatform({
        platformId: platform.id,
        id: user.id,
    })
    const defaultProject = await projectService.create({
        displayName: userIdentity.firstName + '\'s Project',
        ownerId: user.id,
        platformId: platform.id,
    })

    const cloudEdition = system.getEdition()

    switch (cloudEdition) {
        case ApEdition.CLOUD:
            await otpService(log).createAndSend({
                platformId: platform.id,
                email: userIdentity.email,
                type: OtpType.EMAIL_VERIFICATION,
            })
            break
        case ApEdition.COMMUNITY:
        case ApEdition.ENTERPRISE:
            await userIdentityService(log).verify(userIdentity.id)
            break
    }

    await flagService.save({
        id: ApFlagId.USER_CREATED,
        value: true,
    })
    await authenticationUtils.sendTelemetry({
        identity: userIdentity,
        user,
        project: defaultProject,
        log,
    })
    await authenticationUtils.saveNewsLetterSubscriber(user, platform.id, userIdentity, log)

    return authenticationUtils.getProjectAndToken({
        userId: user.id,
        platformId: platform.id,
        projectId: defaultProject.id,
    })
}

async function getPersonalPlatformIdForFederatedAuthn(email: string, log: FastifyBaseLogger): Promise<string | null> {
    const identity = await userIdentityService(log).getIdentityByEmail(email)
    if (isNil(identity)) {
        return null
    }
    return getPersonalPlatformIdForIdentity(identity.id)
}

async function getPersonalPlatformIdForIdentity(identityId: string): Promise<string | null> {
    const edition = system.getEdition()
    const log = system.globalLogger()
    if (edition === ApEdition.CLOUD) {
        const platforms = await platformService.listPlatformsForIdentityWithAtleastProject({ identityId })
        const platform = platforms.find((platform) => !platformUtils.isCustomerOnDedicatedDomain(platform))
        return platform?.id ?? null
    }
    // For COMMUNITY edition, find the user's platformId directly
    log.info({ identityId, edition }, 'Finding platform for COMMUNITY edition user')
    const user = await userService.getOneByIdentityIdOnly({ identityId })
    if (isNil(user)) {
        log.warn({ identityId }, 'No user found for identity')
        return null
    }
    
    // First, try to use the user's platformId directly
    if (!isNil(user.platformId)) {
        log.info({ userId: user.id, platformId: user.platformId, identityId }, 'Using user platformId directly')
        return user.platformId
    }
    
    // Fallback: find the platform owned by this user (for backward compatibility)
    log.info({ userId: user.id, identityId }, 'User platformId is null, looking up platform by owner')
    const platform = await platformRepo().findOneBy({ ownerId: user.id })
    if (isNil(platform)) {
        log.warn({ userId: user.id, identityId }, 'No platform found for user')
    } else {
        log.info({ platformId: platform.id, userId: user.id }, 'Platform found by owner')
    }
    return platform?.id ?? null
}



type FederatedAuthnParams = {
    email: string
    firstName: string
    lastName: string
    newsLetter: boolean
    trackEvents: boolean
    provider: UserIdentityProvider
    predefinedPlatformId: string | null
}

type SignUpParams = {
    email: string
    firstName: string
    lastName: string
    password: string
    platformId: string | null
    trackEvents: boolean
    newsLetter: boolean
    provider: UserIdentityProvider
}

type SignInWithPasswordParams = {
    email: string
    password: string
    predefinedPlatformId: string | null
}

type SwitchPlatformParams = {
    identityId: string
    platformId: string
}

type SwitchProjectParams = {
    identityId: string
    currentPlatformId: string
    projectId: string
}