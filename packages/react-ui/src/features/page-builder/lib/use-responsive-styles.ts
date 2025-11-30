/**
 * Responsive Styles Hook
 * 
 * Utility hook and functions for applying responsive styles to blocks
 * based on current viewport breakpoint.
 */

import { useEffect, useState } from 'react'
import { PageDefinition } from './pages-api'

export type Breakpoint = 'mobile' | 'tablet' | 'desktop'

export interface ResponsiveStyles {
    desktop?: Record<string, any>
    tablet?: Record<string, any>
    mobile?: Record<string, any>
    visibility?: {
        desktop?: boolean
        tablet?: boolean
        mobile?: boolean
    }
}

/**
 * Get current breakpoint based on window width and page breakpoint configuration
 */
export function getCurrentBreakpoint(
    pageBreakpoints?: PageDefinition['responsiveBreakpoints']
): Breakpoint {
    if (typeof window === 'undefined') {
        return 'desktop'
    }
    
    const width = window.innerWidth
    const mobileBreakpoint = pageBreakpoints?.mobile || 768
    const tabletBreakpoint = pageBreakpoints?.tablet || 1024
    const desktopBreakpoint = pageBreakpoints?.desktop || 1280
    
    if (width < mobileBreakpoint) {
        return 'mobile'
    } else if (width < tabletBreakpoint) {
        return 'tablet'
    } else {
        return 'desktop'
    }
}

/**
 * Get styles for current breakpoint, with fallback to desktop/base styles
 */
export function getResponsiveStyles(
    styles: ResponsiveStyles | Record<string, any> | undefined,
    breakpoint: Breakpoint
): Record<string, any> {
    if (!styles) {
        return {}
    }
    
    // If styles is a flat object (backward compatibility), return as-is
    if (!('desktop' in styles) && !('tablet' in styles) && !('mobile' in styles)) {
        return styles as Record<string, any>
    }
    
    const responsiveStyles = styles as ResponsiveStyles
    
    // Get styles for current breakpoint, with fallback chain
    switch (breakpoint) {
        case 'mobile':
            return responsiveStyles.mobile || responsiveStyles.tablet || responsiveStyles.desktop || {}
        case 'tablet':
            return responsiveStyles.tablet || responsiveStyles.desktop || {}
        case 'desktop':
        default:
            return responsiveStyles.desktop || {}
    }
}

/**
 * Check if block should be visible at current breakpoint
 */
export function isVisibleAtBreakpoint(
    styles: ResponsiveStyles | Record<string, any> | undefined,
    breakpoint: Breakpoint
): boolean {
    if (!styles || !('visibility' in styles)) {
        return true // Default to visible if no visibility settings
    }
    
    const responsiveStyles = styles as ResponsiveStyles
    const visibility = responsiveStyles.visibility || {}
    
    switch (breakpoint) {
        case 'mobile':
            return visibility.mobile !== false
        case 'tablet':
            return visibility.tablet !== false
        case 'desktop':
        default:
            return visibility.desktop !== false
    }
}

/**
 * Convert styles object to inline CSS string
 */
export function stylesToCss(styles: Record<string, any>): React.CSSProperties {
    const css: React.CSSProperties = {}
    
    for (const [key, value] of Object.entries(styles)) {
        if (value === undefined || value === null) {
            continue
        }
        
        // Convert camelCase to kebab-case for CSS properties
        const cssKey = key.replace(/([A-Z])/g, '-$1').toLowerCase()
        
        // Handle special cases
        if (cssKey === 'font-size' && typeof value === 'string' && value.endsWith('px')) {
            css.fontSize = value
        } else if (cssKey === 'line-height' && typeof value === 'string') {
            css.lineHeight = value
        } else if (cssKey === 'font-family') {
            css.fontFamily = value
        } else if (cssKey === 'font-weight') {
            css.fontWeight = value
        } else if (cssKey === 'text-align') {
            css.textAlign = value as any
        } else if (cssKey === 'color') {
            css.color = value
        } else if (cssKey === 'background-color') {
            css.backgroundColor = value
        } else if (cssKey === 'padding') {
            css.padding = value
        } else if (cssKey === 'margin') {
            css.margin = value
        } else if (cssKey === 'width') {
            css.width = value
        } else if (cssKey === 'height') {
            css.height = value
        } else if (cssKey === 'display') {
            css.display = value as any
        } else {
            // Generic CSS property
            ;(css as any)[cssKey] = value
        }
    }
    
    return css
}

/**
 * Hook to get current breakpoint and responsive styles
 */
export function useResponsiveStyles(
    styles: ResponsiveStyles | Record<string, any> | undefined,
    pageBreakpoints?: PageDefinition['responsiveBreakpoints']
) {
    const [breakpoint, setBreakpoint] = useState<Breakpoint>(() => 
        getCurrentBreakpoint(pageBreakpoints)
    )
    
    useEffect(() => {
        const handleResize = () => {
            setBreakpoint(getCurrentBreakpoint(pageBreakpoints))
        }
        
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [pageBreakpoints])
    
    const responsiveStyles = getResponsiveStyles(styles, breakpoint)
    const isVisible = isVisibleAtBreakpoint(styles, breakpoint)
    const cssStyles = stylesToCss(responsiveStyles)
    
    return {
        breakpoint,
        styles: responsiveStyles,
        cssStyles,
        isVisible,
    }
}

