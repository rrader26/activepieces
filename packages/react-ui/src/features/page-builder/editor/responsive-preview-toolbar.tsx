/**
 * Responsive Preview Toolbar
 * 
 * Toolbar for switching between different device preview sizes in the page editor.
 */

import React from 'react'
import { Smartphone, Tablet, Monitor, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type PreviewMode = 'desktop' | 'tablet' | 'mobile' | 'custom'

export interface DevicePreset {
    name: string
    width: number
    height: number
    icon: React.ComponentType<{ className?: string }>
}

export const DEVICE_PRESETS: Record<PreviewMode, DevicePreset> = {
    desktop: {
        name: 'Desktop',
        width: 1280,
        height: 800,
        icon: Monitor,
    },
    tablet: {
        name: 'Tablet',
        width: 768,
        height: 1024,
        icon: Tablet,
    },
    mobile: {
        name: 'Mobile',
        width: 375,
        height: 667,
        icon: Smartphone,
    },
    custom: {
        name: 'Custom',
        width: 1280,
        height: 800,
        icon: Monitor,
    },
}

export interface ResponsivePreviewToolbarProps {
    previewMode: PreviewMode
    onPreviewModeChange: (mode: PreviewMode) => void
    customWidth?: number
    customHeight?: number
    onCustomSizeChange?: (width: number, height: number) => void
    className?: string
    // Use page's configured breakpoints
    responsiveBreakpoints?: {
        mobile?: number
        tablet?: number
        desktop?: number
    }
}

export function ResponsivePreviewToolbar({
    previewMode,
    onPreviewModeChange,
    customWidth = 1280,
    customHeight = 800,
    onCustomSizeChange,
    className,
    responsiveBreakpoints,
}: ResponsivePreviewToolbarProps): React.ReactElement {
    // Use configured breakpoints or fall back to defaults
    const mobileBreakpoint = responsiveBreakpoints?.mobile || DEVICE_PRESETS.mobile.width
    const tabletBreakpoint = responsiveBreakpoints?.tablet || DEVICE_PRESETS.tablet.width
    const desktopBreakpoint = responsiveBreakpoints?.desktop || DEVICE_PRESETS.desktop.width
    
    // Create dynamic presets based on configured breakpoints
    const dynamicPresets: Record<PreviewMode, DevicePreset> = {
        ...DEVICE_PRESETS,
        mobile: {
            ...DEVICE_PRESETS.mobile,
            width: mobileBreakpoint,
        },
        tablet: {
            ...DEVICE_PRESETS.tablet,
            width: tabletBreakpoint,
        },
        desktop: {
            ...DEVICE_PRESETS.desktop,
            width: desktopBreakpoint,
        },
    }
    
    const preset = dynamicPresets[previewMode]
    const Icon = preset.icon

    return (
        <div className={cn('flex items-center gap-2 px-4 py-2 border-b bg-background', className)}>
            <div className="flex items-center gap-1">
                <span className="text-sm text-muted-foreground mr-2">Preview:</span>
                <Button
                    variant={previewMode === 'desktop' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => onPreviewModeChange('desktop')}
                    className="h-8"
                >
                    <Monitor className="w-4 h-4 mr-1" />
                    Desktop
                </Button>
                <Button
                    variant={previewMode === 'tablet' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => onPreviewModeChange('tablet')}
                    className="h-8"
                >
                    <Tablet className="w-4 h-4 mr-1" />
                    Tablet
                </Button>
                <Button
                    variant={previewMode === 'mobile' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => onPreviewModeChange('mobile')}
                    className="h-8"
                >
                    <Smartphone className="w-4 h-4 mr-1" />
                    Mobile
                </Button>
            </div>
            
            {previewMode !== 'desktop' && (
                <div className="flex items-center gap-2 ml-2 pl-2 border-l">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Icon className="w-3 h-3" />
                        <span>
                            {previewMode === 'custom' 
                                ? `${customWidth} × ${customHeight}px`
                                : `${preset.width} × ${preset.height}px`
                            }
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}

