import { platformSubscriptionService } from '../custom-features/subscription-plans/platform-subscription-service'
import {
    ActivepiecesError,
    ApEdition,
    apId,
    ErrorCode,
    FilteredPieceBehavior,
    isNil,
    Platform,
    PlatformId,
    PlatformPlanLimits,
    PlatformUsage,
    PlatformWithoutSensitiveData,
    spreadIfDefined,
    UpdatePlatformRequestBody,
    UserId,
    UserStatus,
} from '@activepieces/shared'
import { repoFactory } from '../core/db/repo-factory'
import { platformUsageService } from '../ee/platform/platform-usage-service'
import { defaultTheme } from '../flags/theme'
import { system } from '../helper/system/system'
import { projectService } from '../project/project-service'
import { userService } from '../user/user-service'
import { PlatformEntity } from './platform.entity'

export const platformRepo = repoFactory<Platform>(PlatformEntity)

export const platformService = {
    async listPlatformsForIdentityWithAtleastProject(params: ListPlatformsForIdentityParams): Promise<PlatformWithoutSensitiveData[]> {
        const users = await userService.getByIdentityId({ identityId: params.identityId })

        const platformsWithProjects = await Promise.all(users.map(async (user) => {
            if (isNil(user.platformId) || user.status === UserStatus.INACTIVE) {
                return null
            }
            const hasProjects = await projectService.userHasProjects({
                platformId: user.platformId,
                userId: user.id,
            })
            return hasProjects ? user.platformId : null
        }))

        const platforms = await Promise.all(platformsWithProjects.filter((platformId) => !isNil(platformId)).map((platformId) => platformService.getOneWithPlanOrThrow(platformId)))
        return platforms
    },
    async create(params: AddParams): Promise<Platform> {
        const {
            ownerId,
            name,
            primaryColor,
            logoIconUrl,
            fullLogoUrl,
            favIconUrl,
        } = params

        const newPlatform: NewPlatform = {
            id: apId(),
            ownerId,
            name,
            primaryColor: primaryColor ?? defaultTheme.colors.primary.default,
            logoIconUrl: logoIconUrl ?? defaultTheme.logos.logoIconUrl,
            fullLogoUrl: fullLogoUrl ?? defaultTheme.logos.fullLogoUrl,
            favIconUrl: favIconUrl ?? defaultTheme.logos.favIconUrl,
            emailAuthEnabled: true,
            filteredPieceNames: [],
            enforceAllowedAuthDomains: false,
            allowedAuthDomains: [],
            filteredPieceBehavior: FilteredPieceBehavior.BLOCKED,
            federatedAuthProviders: {},
            cloudAuthEnabled: true,
            pinnedPieces: [],
        }

        const savedPlatform = await platformRepo().save(newPlatform)
        await userService.addOwnerToPlatform({
            id: ownerId,
            platformId: savedPlatform.id,
        })

        return savedPlatform
    },
    async getAll(): Promise<Platform[]> {
        return platformRepo().find()
    },
    async getOldestPlatform(): Promise<Platform | null> {
        return platformRepo().findOne({
            where: {},
            order: {
                created: 'ASC',
            },
        })
    },
    async update(params: UpdateParams): Promise<Platform> {
        const platform = await this.getOneOrThrow(params.id)
        const federatedAuthProviders = {
            ...platform.federatedAuthProviders,
            ...(params.federatedAuthProviders ?? {}),
        }
        
        const updatedPlatform: Platform = {
            ...platform,
            federatedAuthProviders,
            ...spreadIfDefined('name', params.name),
            ...spreadIfDefined('primaryColor', params.primaryColor),
            ...spreadIfDefined('logoIconUrl', params.logoIconUrl),
            ...spreadIfDefined('fullLogoUrl', params.fullLogoUrl),
            ...spreadIfDefined('favIconUrl', params.favIconUrl),
            ...spreadIfDefined('filteredPieceNames', params.filteredPieceNames),
            ...spreadIfDefined('filteredPieceBehavior', params.filteredPieceBehavior),
            ...spreadIfDefined('cloudAuthEnabled', params.cloudAuthEnabled),
            ...spreadIfDefined('emailAuthEnabled', params.emailAuthEnabled),
            ...spreadIfDefined(
                'enforceAllowedAuthDomains',
                params.enforceAllowedAuthDomains,
            ),
            ...spreadIfDefined('allowedAuthDomains', params.allowedAuthDomains),
            ...spreadIfDefined('pinnedPieces', params.pinnedPieces),
            smtp: params.smtp,
            ...spreadIfDefined('emailProvider', params.emailProvider), // Add emailProvider support
        }
        
        if (!isNil(params.plan)) {
            const edition = system.getEdition()
            if (edition === ApEdition.COMMUNITY || edition === ApEdition.CUSTOM_CLOUD) {
                // For COMMUNITY and CUSTOM_CLOUD editions, plan updates are handled through subscription plans
                // The plan is read from platform_subscription table via getPlan()
                // No need to update here as subscription plans are managed separately
                system.globalLogger().debug({ platformId: params.id, edition }, 'Plan updates are managed through custom subscription plans')
            } else {
                // For CLOUD/ENTERPRISE editions, use EE platform plan service
                const { platformPlanService } = await import('../ee/platform/platform-plan/platform-plan.service')
                await platformPlanService(system.globalLogger()).update({
                    platformId: params.id,
                    ...params.plan,
                })
            }
        }
        return platformRepo().save(updatedPlatform)
    },
    async getOneOrThrow(id: PlatformId): Promise<Platform> {
        const platform = await platformRepo().findOneBy({
            id,
        })

        if (isNil(platform)) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityId: id,
                    entityType: 'Platform',
                    message: 'Platform not found',
                },
            })
        }

        return platform
    },
    async getOneWithPlan(id: PlatformId): Promise<PlatformWithoutSensitiveData | null> {
        const platform = await this.getOne(id)
        if (isNil(platform)) {
            return null
        }
        return {
            ...platform,
            usage: await getUsage(platform),
            plan: await getPlan(platform),
        }
    },
    async getOneWithPlanOrThrow(id: PlatformId): Promise<Omit<PlatformWithoutSensitiveData, 'usage'>> {
        const platform = await this.getOneOrThrow(id)
        return {
            ...platform,
            plan: await getPlan(platform),
        }
    },
    async getOneWithPlanAndUsageOrThrow(id: PlatformId): Promise<PlatformWithoutSensitiveData> {
        const platform = await this.getOneOrThrow(id)
        return {
            ...platform,
            usage: await getUsage(platform),
            plan: await getPlan(platform),
        }
    },
    async getOne(id: PlatformId): Promise<Platform | null> {
        return platformRepo().findOneBy({
            id,
        })
    },
}

async function getUsage(platform: Platform): Promise<PlatformUsage | undefined> {
    const edition = system.getEdition()
    // For COMMUNITY (internal) and CUSTOM_CLOUD (billed), usage is tracked via custom subscription system
    if (edition === ApEdition.COMMUNITY || edition === ApEdition.CUSTOM_CLOUD) {
        // Usage tracking can be added to custom subscription system if needed
        return undefined
    }
    return platformUsageService(system.globalLogger()).getAllPlatformUsage(platform.id)
}

// Helper function to safely convert database values to boolean
// Handles PostgreSQL boolean values that might be returned as 't'/'f', true/false, or null
function toBoolean(value: any): boolean {
    if (value === true || value === 't' || value === 'true' || value === 1) {
        return true
    }
    return false
}

// Helper function to safely convert database values to boolean, defaulting to true (for showPoweredBy)
// Handles PostgreSQL boolean values that might be returned as 't'/'f', true/false, or null
function toBooleanDefaultTrue(value: any): boolean {
    if (value === false || value === 'f' || value === 'false' || value === 0) {
        return false
    }
    return true
}

// Custom fallback plan for COMMUNITY edition (replaces OPEN_SOURCE_PLAN from EE)
const COMMUNITY_DEFAULT_PLAN: PlatformPlanLimits = {
    plan: undefined,
    includedAiCredits: 200,
    aiCreditsOverageLimit: undefined,
    aiCreditsOverageState: undefined,
    activeFlowsLimit: null,
    userSeatsLimit: null,
    projectsLimit: null,
    tablesLimit: null,
    mcpLimit: null,
    environmentsEnabled: false,
    analyticsEnabled: false,
    showPoweredBy: true,
    agentsEnabled: true,
    mcpsEnabled: true,
    tablesEnabled: true,
    todosEnabled: true,
    pagesEnabled: false,
    collectionsEnabled: false,
    auditLogEnabled: false,
    embeddingEnabled: false,
    managePiecesEnabled: false,
    manageTemplatesEnabled: false,
    customAppearanceEnabled: false,
    manageProjectsEnabled: false,
    projectRolesEnabled: false,
    customDomainsEnabled: false,
    globalConnectionsEnabled: false,
    customRolesEnabled: false,
    apiKeysEnabled: false,
    ssoEnabled: false,
    licenseKey: undefined,
    licenseExpiresAt: undefined,
    stripeCustomerId: undefined,
    stripeSubscriptionId: undefined,
    stripeSubscriptionStatus: undefined,
    stripeSubscriptionStartDate: undefined,
    stripeSubscriptionEndDate: undefined,
    stripeSubscriptionCancelDate: undefined,
    stripePaymentMethod: undefined,
    stripeBillingCycle: 'monthly',
    dedicatedWorkers: null,
}

async function getPlan(platform: Platform): Promise<PlatformPlanLimits> {
    const edition = system.getEdition()
    // Use custom subscription system for both COMMUNITY (internal) and CUSTOM_CLOUD (billed)
    if (edition === ApEdition.COMMUNITY || edition === ApEdition.CUSTOM_CLOUD) {
        // Use our custom platform subscription service
        const log = system.globalLogger()
        const subscription = await platformSubscriptionService(log).getByPlatformId(platform.id)
        
        // If subscription has a subscriptionPlanId, read features directly from the plan
        // This ensures we always have the latest features even if platform_subscription is outdated
        let planFeatures: any = null
        if (subscription?.subscriptionPlanId) {
            try {
                const { subscriptionPlanService } = await import('../custom-features/subscription-plans/subscription-plan-service')
                const plan = await subscriptionPlanService.getById(subscription.subscriptionPlanId)
                if (plan) {
                    planFeatures = plan.features
                    log.debug({ platformId: platform.id, subscriptionPlanId: subscription.subscriptionPlanId }, 'Using features from subscription plan')
                }
            } catch (error) {
                log.warn({ error, platformId: platform.id }, 'Failed to load subscription plan, using platform_subscription')
            }
        }
        
        // If no subscription plan found, try to get default plan
        if (!planFeatures && !subscription?.subscriptionPlanId) {
            try {
                const { subscriptionPlanService } = await import('../custom-features/subscription-plans/subscription-plan-service')
                const defaultPlan = await subscriptionPlanService.getDefault()
                if (defaultPlan) {
                    planFeatures = defaultPlan.features
                    log.debug({ platformId: platform.id }, 'Using features from default subscription plan')
                }
            } catch (error) {
                log.warn({ error, platformId: platform.id }, 'Failed to load default subscription plan')
            }
        }
        
        if (subscription) {
            // Use plan features if available, otherwise fall back to subscription features
            const features = planFeatures || {}
            
            // Ensure boolean values are properly set (handle null/undefined)
            const analyticsEnabled = toBoolean(planFeatures?.analyticsEnabled ?? subscription.analyticsEnabled)
            const customAppearanceEnabled = toBoolean(planFeatures?.customAppearanceEnabled ?? subscription.customAppearanceEnabled)
            const projectRolesEnabled = toBoolean(planFeatures?.projectRolesEnabled ?? subscription.projectRolesEnabled)
            
            log.debug({ 
                platformId: platform.id, 
                analyticsEnabled, 
                subscriptionAnalyticsEnabled: subscription.analyticsEnabled,
                planAnalyticsEnabled: planFeatures?.analyticsEnabled,
                customAppearanceEnabled,
                projectRolesEnabled 
            }, 'Platform plan retrieved')
            
            // Return subscription plan data
            return {
                plan: subscription.planName || undefined,
                includedAiCredits: planFeatures?.includedAiCredits ?? subscription.includedAiCredits,
                aiCreditsOverageLimit: planFeatures?.aiCreditsOverageLimit ?? subscription.aiCreditsOverageLimit ?? undefined,
                aiCreditsOverageState: subscription.aiCreditsOverageState ?? undefined,
                environmentsEnabled: toBoolean(planFeatures?.environmentsEnabled ?? subscription.environmentsEnabled),
                analyticsEnabled: analyticsEnabled,
                showPoweredBy: toBooleanDefaultTrue(planFeatures?.showPoweredBy ?? subscription.showPoweredBy),
                agentsEnabled: toBoolean(planFeatures?.agentsEnabled ?? subscription.agentsEnabled),
                mcpsEnabled: toBoolean(planFeatures?.mcpsEnabled ?? subscription.mcpsEnabled),
                tablesEnabled: toBoolean(planFeatures?.tablesEnabled ?? subscription.tablesEnabled),
                todosEnabled: toBoolean(planFeatures?.todosEnabled ?? subscription.todosEnabled),
                pagesEnabled: toBoolean(planFeatures?.pagesEnabled ?? subscription.pagesEnabled),
                collectionsEnabled: toBoolean(planFeatures?.collectionsEnabled ?? subscription.collectionsEnabled),
                auditLogEnabled: toBoolean(planFeatures?.auditLogEnabled ?? subscription.auditLogEnabled),
                embeddingEnabled: false, // Not in our custom table
                managePiecesEnabled: toBoolean(planFeatures?.managePiecesEnabled ?? subscription.managePiecesEnabled),
                manageTemplatesEnabled: toBoolean(planFeatures?.manageTemplatesEnabled ?? subscription.manageTemplatesEnabled),
                customAppearanceEnabled: customAppearanceEnabled,
                manageProjectsEnabled: false, // Not in our custom table
                projectRolesEnabled: projectRolesEnabled,
                customDomainsEnabled: toBoolean(planFeatures?.customDomainsEnabled ?? subscription.customDomainsEnabled),
                globalConnectionsEnabled: toBoolean(planFeatures?.globalConnectionsEnabled ?? subscription.globalConnectionsEnabled),
                customRolesEnabled: toBoolean(planFeatures?.customRolesEnabled ?? subscription.customRolesEnabled),
                apiKeysEnabled: toBoolean(planFeatures?.apiKeysEnabled ?? subscription.apiKeysEnabled),
                ssoEnabled: toBoolean(planFeatures?.ssoEnabled ?? subscription.ssoEnabled),
                licenseKey: undefined,
                licenseExpiresAt: undefined,
                stripeCustomerId: subscription.stripeCustomerId ?? undefined,
                stripeSubscriptionId: subscription.stripeSubscriptionId ?? undefined,
                stripeSubscriptionStatus: subscription.stripeSubscriptionStatus ?? undefined,
                stripeSubscriptionStartDate: subscription.stripeSubscriptionStartDate ?? undefined,
                stripeSubscriptionEndDate: subscription.stripeSubscriptionEndDate ?? undefined,
                stripeSubscriptionCancelDate: subscription.stripeSubscriptionCancelDate ?? undefined,
                stripePaymentMethod: subscription.stripePaymentMethod ?? undefined,
                stripeBillingCycle: subscription.stripeBillingCycle as any,
                userSeatsLimit: planFeatures?.userSeatsLimit ?? subscription.userSeatsLimit ?? null,
                projectsLimit: null, // Not in our custom table
                tablesLimit: planFeatures?.tablesLimit ?? subscription.tablesLimit ?? null,
                mcpLimit: planFeatures?.mcpLimit ?? subscription.mcpLimit ?? null,
                activeFlowsLimit: planFeatures?.activeFlowsLimit ?? subscription.activeFlowsLimit ?? null,
                dedicatedWorkers: null,
            }
        }
        
        // Fallback: Try to get default plan first, otherwise use OPEN_SOURCE_PLAN
        try {
            const { subscriptionPlanService } = await import('../custom-features/subscription-plans/subscription-plan-service')
            const defaultPlan = await subscriptionPlanService.getDefault()
            if (defaultPlan && defaultPlan.features) {
                const features = defaultPlan.features
                log.debug({ platformId: platform.id }, 'Using default subscription plan features')
                return {
                    plan: defaultPlan.name,
                    includedAiCredits: features.includedAiCredits ?? 200,
                    aiCreditsOverageLimit: features.aiCreditsOverageLimit ?? undefined,
                    aiCreditsOverageState: undefined,
                    environmentsEnabled: toBoolean(features.environmentsEnabled),
                    analyticsEnabled: toBoolean(features.analyticsEnabled),
                    showPoweredBy: toBooleanDefaultTrue(features.showPoweredBy),
                    agentsEnabled: toBoolean(features.agentsEnabled),
                    mcpsEnabled: toBoolean(features.mcpsEnabled),
                    tablesEnabled: toBoolean(features.tablesEnabled),
                    todosEnabled: toBoolean(features.todosEnabled),
                    pagesEnabled: toBoolean(features.pagesEnabled),
                    collectionsEnabled: toBoolean(features.collectionsEnabled),
                    auditLogEnabled: toBoolean(features.auditLogEnabled),
                    embeddingEnabled: false,
                    managePiecesEnabled: toBoolean(features.managePiecesEnabled),
                    manageTemplatesEnabled: toBoolean(features.manageTemplatesEnabled),
                    customAppearanceEnabled: toBoolean(features.customAppearanceEnabled),
                    manageProjectsEnabled: false,
                    projectRolesEnabled: toBoolean(features.projectRolesEnabled),
                    customDomainsEnabled: toBoolean(features.customDomainsEnabled),
                    globalConnectionsEnabled: toBoolean(features.globalConnectionsEnabled),
                    customRolesEnabled: toBoolean(features.customRolesEnabled),
                    apiKeysEnabled: toBoolean(features.apiKeysEnabled),
                    ssoEnabled: toBoolean(features.ssoEnabled),
                    licenseKey: undefined,
                    licenseExpiresAt: undefined,
                    stripeCustomerId: undefined,
                    stripeSubscriptionId: undefined,
                    stripeSubscriptionStatus: undefined,
                    stripeSubscriptionStartDate: 0,
                    stripeSubscriptionEndDate: 0,
                    stripeSubscriptionCancelDate: undefined,
                    stripePaymentMethod: undefined,
                    stripeBillingCycle: 'monthly',
                    userSeatsLimit: features.userSeatsLimit ?? null,
                    projectsLimit: null,
                    tablesLimit: features.tablesLimit ?? null,
                    mcpLimit: features.mcpLimit ?? null,
                    activeFlowsLimit: features.activeFlowsLimit ?? null,
                    dedicatedWorkers: null,
                }
            }
        } catch (error) {
            log.warn({ error, platformId: platform.id }, 'Failed to load default subscription plan, using COMMUNITY_DEFAULT_PLAN')
        }
        
        // Fallback to COMMUNITY_DEFAULT_PLAN if no subscription or default plan exists
        // Features should be disabled by default unless explicitly enabled in a subscription plan
        return {
            ...COMMUNITY_DEFAULT_PLAN,
            stripeSubscriptionStartDate: 0,
            stripeSubscriptionEndDate: 0,
            stripeBillingCycle: 'monthly',
            customAppearanceEnabled: false, // Disable branding by default - requires subscription
            projectRolesEnabled: false, // Ensure it's explicitly set
        }
    }
    
    // For CLOUD/ENTERPRISE editions, use EE platform plan service
    const { platformPlanService } = await import('../ee/platform/platform-plan/platform-plan.service')
    return platformPlanService(system.globalLogger()).getOrCreateForPlatform(platform.id)
}

type AddParams = {
    ownerId: UserId
    name: string
    primaryColor?: string
    logoIconUrl?: string
    fullLogoUrl?: string
    favIconUrl?: string
}

type NewPlatform = Omit<Platform, 'created' | 'updated'>

type UpdateParams = UpdatePlatformRequestBody & {
    id: PlatformId
    plan?: Partial<PlatformPlanLimits>
}

type ListPlatformsForIdentityParams = {
    identityId: string
}