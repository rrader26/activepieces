/**
 * Responsive Settings Dialog
 * 
 * Dialog for configuring responsive design settings for pages.
 */

import React, { useState, useEffect } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { PageDefinition } from '../lib/pages-api'

export interface ResponsiveSettingsDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    page: PageDefinition
    onSave: (settings: {
        containerWidth?: 'full' | 'container' | 'custom'
        customContainerWidth?: number
        responsiveBreakpoints?: {
            mobile?: number
            tablet?: number
            desktop?: number
        }
    }) => void
}

export function ResponsiveSettingsDialog({
    open,
    onOpenChange,
    page,
    onSave,
}: ResponsiveSettingsDialogProps): React.ReactElement {
    const [containerWidth, setContainerWidth] = useState<'full' | 'container' | 'custom'>(
        page.containerWidth || 'container'
    )
    const [customContainerWidth, setCustomContainerWidth] = useState<number>(
        page.customContainerWidth || 1280
    )
    const [mobileBreakpoint, setMobileBreakpoint] = useState<number>(
        page.responsiveBreakpoints?.mobile || 768
    )
    const [tabletBreakpoint, setTabletBreakpoint] = useState<number>(
        page.responsiveBreakpoints?.tablet || 1024
    )
    const [desktopBreakpoint, setDesktopBreakpoint] = useState<number>(
        page.responsiveBreakpoints?.desktop || 1280
    )

    useEffect(() => {
        if (open && page) {
            setContainerWidth(page.containerWidth || 'container')
            setCustomContainerWidth(page.customContainerWidth || 1280)
            setMobileBreakpoint(page.responsiveBreakpoints?.mobile || 768)
            setTabletBreakpoint(page.responsiveBreakpoints?.tablet || 1024)
            setDesktopBreakpoint(page.responsiveBreakpoints?.desktop || 1280)
        }
    }, [open, page])

    const handleSave = () => {
        onSave({
            containerWidth,
            customContainerWidth: containerWidth === 'custom' ? customContainerWidth : undefined,
            responsiveBreakpoints: {
                mobile: mobileBreakpoint,
                tablet: tabletBreakpoint,
                desktop: desktopBreakpoint,
            },
        })
        onOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Responsive Design Settings</DialogTitle>
                    <DialogDescription>
                        Configure how your page displays on different screen sizes
                    </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-6 py-4">
                    {/* Container Width */}
                    <div className="space-y-2">
                        <Label htmlFor="containerWidth">Container Width</Label>
                        <Select
                            value={containerWidth}
                            onValueChange={(value) => setContainerWidth(value as 'full' | 'container' | 'custom')}
                        >
                            <SelectTrigger id="containerWidth">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="full">Full Width</SelectItem>
                                <SelectItem value="container">Container (Responsive)</SelectItem>
                                <SelectItem value="custom">Custom Width</SelectItem>
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                            {containerWidth === 'full' && 'Content spans the full width of the viewport'}
                            {containerWidth === 'container' && 'Content is contained with responsive max-width (default: 1280px)'}
                            {containerWidth === 'custom' && 'Set a custom maximum width for the content container'}
                        </p>
                    </div>

                    {/* Custom Container Width */}
                    {containerWidth === 'custom' && (
                        <div className="space-y-2">
                            <Label htmlFor="customContainerWidth">Custom Container Width (px)</Label>
                            <Input
                                id="customContainerWidth"
                                type="number"
                                min="320"
                                max="2560"
                                value={customContainerWidth}
                                onChange={(e) => setCustomContainerWidth(parseInt(e.target.value) || 1280)}
                            />
                            <p className="text-xs text-muted-foreground">
                                Maximum width of the content container in pixels
                            </p>
                        </div>
                    )}

                    {/* Breakpoints */}
                    <div className="space-y-4">
                        <Label>Responsive Breakpoints</Label>
                        <p className="text-xs text-muted-foreground mb-4">
                            Define screen width breakpoints for mobile, tablet, and desktop views
                        </p>
                        
                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="mobileBreakpoint">Mobile (px)</Label>
                                <Input
                                    id="mobileBreakpoint"
                                    type="number"
                                    min="320"
                                    max="1024"
                                    value={mobileBreakpoint}
                                    onChange={(e) => setMobileBreakpoint(parseInt(e.target.value) || 768)}
                                />
                                <p className="text-xs text-muted-foreground">
                                    Max width for mobile
                                </p>
                            </div>
                            
                            <div className="space-y-2">
                                <Label htmlFor="tabletBreakpoint">Tablet (px)</Label>
                                <Input
                                    id="tabletBreakpoint"
                                    type="number"
                                    min="768"
                                    max="1920"
                                    value={tabletBreakpoint}
                                    onChange={(e) => setTabletBreakpoint(parseInt(e.target.value) || 1024)}
                                />
                                <p className="text-xs text-muted-foreground">
                                    Max width for tablet
                                </p>
                            </div>
                            
                            <div className="space-y-2">
                                <Label htmlFor="desktopBreakpoint">Desktop (px)</Label>
                                <Input
                                    id="desktopBreakpoint"
                                    type="number"
                                    min="1024"
                                    max="2560"
                                    value={desktopBreakpoint}
                                    onChange={(e) => setDesktopBreakpoint(parseInt(e.target.value) || 1280)}
                                />
                                <p className="text-xs text-muted-foreground">
                                    Min width for desktop
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handleSave}>
                        Save Settings
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

