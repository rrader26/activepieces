import { FastifyRequest } from 'fastify'
import { FlagsServiceHooks } from '../../flags/flags.hooks'
import { ApFlagId } from '@activepieces/shared'
import { customBrandingService } from './custom-branding-service'
import { system } from '../../helper/system/system'

function shadeColor(hex: string, percent: number): string {
    // expects #RRGGBB or RRGGBB
    const clean = hex.startsWith('#') ? hex.substring(1) : hex
    if (clean.length !== 6) return `#${clean}`
    const num = parseInt(clean, 16)
    const r = (num >> 16) & 0xff
    const g = (num >> 8) & 0xff
    const b = num & 0xff
    const newR = Math.min(255, Math.max(0, Math.round(r + (percent / 100) * 255)))
    const newG = Math.min(255, Math.max(0, Math.round(g + (percent / 100) * 255)))
    const newB = Math.min(255, Math.max(0, Math.round(b + (percent / 100) * 255)))
    const toHex = (v: number) => v.toString(16).padStart(2, '0')
    return `#${toHex(newR)}${toHex(newG)}${toHex(newB)}`
}

export const customFlagsHooks: FlagsServiceHooks = {
    async modify(params: { flags: Record<string, unknown>; request: FastifyRequest }): Promise<Record<string, unknown>> {
        const flags = { ...params.flags }
        const log = system.globalLogger()
        
        // Try to get platform ID from the request principal first
        let platformId = params.request.principal.platform?.id
        
        log.debug({
            principalType: params.request.principal.type,
            platformIdFromPrincipal: platformId,
            userId: params.request.principal.type === 'USER' ? params.request.principal.id : undefined,
        }, 'Branding hook - initial platform ID lookup')
        
        // If no platform ID from principal and user is authenticated, try to get it from the user
        if (!platformId && params.request.principal.type === 'USER') {
            try {
                const { userService } = await import('../../user/user-service')
                const user = await userService.get({ id: params.request.principal.id })
                if (user?.platformId) {
                    platformId = user.platformId
                    log.debug({ platformId, userId: user.id }, 'Using platform ID from user record')
                }
            } catch (error) {
                log.warn({ error }, 'Failed to get platform ID from user')
            }
        }
        
        // If still no platform ID, try to find the oldest platform in COMMUNITY edition
        if (!platformId) {
            try {
                const { platformService } = await import('../../platform/platform.service')
                const oldestPlatform = await platformService.getOldestPlatform()
                if (oldestPlatform) {
                    platformId = oldestPlatform.id
                    log.debug({ platformId }, 'Using oldest platform ID for branding lookup')
                }
            } catch (error) {
                log.warn({ error }, 'Failed to find platform for branding')
            }
        }
        
        // If still no platform ID, use 'default' as fallback
        if (!platformId) {
            platformId = 'default'
            log.warn({ principalType: params.request.principal.type }, 'No platform ID found, using default')
        }

        try {
            const branding = await customBrandingService.getByPlatformId(platformId)
            
            // Log for debugging
            if (!branding) {
                log.debug({ platformId }, 'No branding found for platform')
                return flags
            }
            
            if (!branding.isActive) {
                log.debug({ platformId }, 'Branding exists but is not active')
                return flags
            }

            log.info({ platformId, platformName: branding.platformName, hasLogo: !!branding.logoUrl, hasIcon: !!branding.logoIconUrl }, 'Applying custom branding to flags')
            
            const primary = branding.primaryColor?.startsWith('#') ? branding.primaryColor : `#${branding.primaryColor}`
            const secondary = branding.secondaryColor ? (branding.secondaryColor.startsWith('#') ? branding.secondaryColor : `#${branding.secondaryColor}`) : undefined
            const accent = branding.accentColor ? (branding.accentColor.startsWith('#') ? branding.accentColor : `#${branding.accentColor}`) : undefined
            
            const theme = {
                websiteName: branding.platformName,
                logos: {
                    fullLogoUrl: branding.logoUrl ?? '',
                    favIconUrl: branding.faviconUrl ?? '',
                    logoIconUrl: branding.logoIconUrl ?? branding.logoUrl ?? '',
                },
                colors: {
                    primary: {
                        default: primary,
                        dark: shadeColor(primary, -10),
                        light: shadeColor(primary, 10),
                    },
                    ...(secondary && {
                        secondary: {
                            default: secondary,
                            dark: shadeColor(secondary, -10),
                            light: shadeColor(secondary, 10),
                        },
                    }),
                    ...(accent && {
                        accent: {
                            default: accent,
                            dark: shadeColor(accent, -10),
                            light: shadeColor(accent, 10),
                        },
                    }),
                },
            }

            flags[ApFlagId.THEME] = theme
            if (branding.showPoweredBy !== undefined) {
                flags[ApFlagId.SHOW_POWERED_BY_IN_FORM] = !!branding.showPoweredBy
            }
            
            log.debug({ theme }, 'Custom branding theme applied successfully')
        } catch (error) {
            const log = system.globalLogger()
            log.error({ error: error instanceof Error ? error.message : String(error), platformId }, 'Failed to apply custom branding, using default flags')
            // leave default flags
        }
        return flags
    },
}


