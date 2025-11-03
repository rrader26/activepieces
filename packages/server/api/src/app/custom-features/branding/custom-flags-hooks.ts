import { FastifyRequest } from 'fastify'
import { FlagsServiceHooks } from '../../flags/flags.hooks'
import { ApFlagId } from '@activepieces/shared'
import { customBrandingService } from './custom-branding-service'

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
        // In COMMUNITY edition, platformId might be null, use 'default' as fallback
        const platformId = params.request.principal.platform?.id || 'default'

        try {
            const branding = await customBrandingService.getByPlatformId(platformId)
            if (!branding || !branding.isActive) {
                return flags
            }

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
        } catch {
            // leave default flags
        }
        return flags
    },
}


