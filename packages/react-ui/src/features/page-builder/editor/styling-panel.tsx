/**
 * Styling Panel Component
 * 
 * Wix-style styling panel for blocks with typography, colors, spacing, and layout controls.
 * Supports per-breakpoint responsive styling (mobile, tablet, desktop).
 */

import React, { useState } from 'react'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { BlockInstance } from '../blocks/types'
import { Smartphone, Tablet, Monitor } from 'lucide-react'

export interface StylingPanelProps {
    block: BlockInstance
    onUpdate: (updates: Partial<BlockInstance>) => void
}

type Breakpoint = 'desktop' | 'tablet' | 'mobile'

export function StylingPanel({ block, onUpdate }: StylingPanelProps): React.ReactElement {
    const [currentBreakpoint, setCurrentBreakpoint] = useState<Breakpoint>('desktop')
    
    // Get styles structure: { desktop: {...}, tablet: {...}, mobile: {...}, visibility: {...} }
    const allStyles = block.schema?.['x-component-props']?.styles || {}
    
    // Get base styles (for backward compatibility) or breakpoint-specific styles
    const baseStyles = allStyles.desktop || allStyles.tablet || allStyles.mobile || allStyles
    const desktopStyles = allStyles.desktop || baseStyles
    const tabletStyles = allStyles.tablet || baseStyles
    const mobileStyles = allStyles.mobile || baseStyles
    
    // Get visibility settings per breakpoint
    const visibility = allStyles.visibility || {
        desktop: true,
        tablet: true,
        mobile: true,
    }
    
    // Get current breakpoint styles
    const currentStyles = currentBreakpoint === 'desktop' 
        ? desktopStyles 
        : currentBreakpoint === 'tablet' 
        ? tabletStyles 
        : mobileStyles
    
    const updateStyle = (key: string, value: any, breakpoint?: Breakpoint) => {
        const targetBreakpoint = breakpoint || currentBreakpoint
        const newStyles = { ...allStyles }
        
        // Initialize breakpoint styles if they don't exist
        if (!newStyles[targetBreakpoint]) {
            newStyles[targetBreakpoint] = {}
        }
        
        // Update the style for the target breakpoint
        newStyles[targetBreakpoint] = {
            ...newStyles[targetBreakpoint],
            [key]: value,
        }
        
        onUpdate({
            schema: {
                ...block.schema,
                'x-component-props': {
                    ...block.schema?.['x-component-props'],
                    styles: newStyles,
                },
            },
        })
    }
    
    const updateVisibility = (breakpoint: Breakpoint, visible: boolean) => {
        const newStyles = { ...allStyles }
        newStyles.visibility = {
            ...visibility,
            [breakpoint]: visible,
        }
        
        onUpdate({
            schema: {
                ...block.schema,
                'x-component-props': {
                    ...block.schema?.['x-component-props'],
                    styles: newStyles,
                },
            },
        })
    }
    
    return (
        <div className="space-y-4">
            {/* Breakpoint Selector */}
            <div className="space-y-2">
                <Label>Responsive Breakpoint</Label>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => setCurrentBreakpoint('desktop')}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md border transition-colors ${
                            currentBreakpoint === 'desktop'
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-background border-border hover:bg-muted'
                        }`}
                    >
                        <Monitor className="w-4 h-4" />
                        <span className="text-sm">Desktop</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setCurrentBreakpoint('tablet')}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md border transition-colors ${
                            currentBreakpoint === 'tablet'
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-background border-border hover:bg-muted'
                        }`}
                    >
                        <Tablet className="w-4 h-4" />
                        <span className="text-sm">Tablet</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setCurrentBreakpoint('mobile')}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md border transition-colors ${
                            currentBreakpoint === 'mobile'
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-background border-border hover:bg-muted'
                        }`}
                    >
                        <Smartphone className="w-4 h-4" />
                        <span className="text-sm">Mobile</span>
                    </button>
                </div>
            </div>
            
            {/* Visibility Controls */}
            <div className="space-y-2 pb-4 border-b">
                <Label>Visibility</Label>
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Monitor className="w-4 h-4 text-muted-foreground" />
                            <Label htmlFor="visibility-desktop" className="text-sm font-normal">
                                Show on Desktop
                            </Label>
                        </div>
                        <Switch
                            id="visibility-desktop"
                            checked={visibility.desktop !== false}
                            onCheckedChange={(checked) => updateVisibility('desktop', checked)}
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Tablet className="w-4 h-4 text-muted-foreground" />
                            <Label htmlFor="visibility-tablet" className="text-sm font-normal">
                                Show on Tablet
                            </Label>
                        </div>
                        <Switch
                            id="visibility-tablet"
                            checked={visibility.tablet !== false}
                            onCheckedChange={(checked) => updateVisibility('tablet', checked)}
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Smartphone className="w-4 h-4 text-muted-foreground" />
                            <Label htmlFor="visibility-mobile" className="text-sm font-normal">
                                Show on Mobile
                            </Label>
                        </div>
                        <Switch
                            id="visibility-mobile"
                            checked={visibility.mobile !== false}
                            onCheckedChange={(checked) => updateVisibility('mobile', checked)}
                        />
                    </div>
                </div>
            </div>
            
            <Tabs defaultValue="typography" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="typography">Typography</TabsTrigger>
                    <TabsTrigger value="colors">Colors</TabsTrigger>
                    <TabsTrigger value="spacing">Spacing</TabsTrigger>
                    <TabsTrigger value="layout">Layout</TabsTrigger>
                </TabsList>
            
            <TabsContent value="typography" className="space-y-4 mt-4">
                <div className="space-y-2">
                    <Label htmlFor="font-family">Font Family</Label>
                    <Select
                        value={currentStyles.fontFamily || 'inherit'}
                        onValueChange={(value) => updateStyle('fontFamily', value)}
                    >
                        <SelectTrigger id="font-family">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="inherit">Inherit</SelectItem>
                            <SelectItem value="Arial">Arial</SelectItem>
                            <SelectItem value="Helvetica">Helvetica</SelectItem>
                            <SelectItem value="Times New Roman">Times New Roman</SelectItem>
                            <SelectItem value="Georgia">Georgia</SelectItem>
                            <SelectItem value="Verdana">Verdana</SelectItem>
                            <SelectItem value="Courier New">Courier New</SelectItem>
                            <SelectItem value="Poppins">Poppins</SelectItem>
                            <SelectItem value="Roboto">Roboto</SelectItem>
                            <SelectItem value="Open Sans">Open Sans</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="font-size">Font Size</Label>
                    <div className="flex items-center gap-2">
                        <Slider
                            id="font-size"
                            min={8}
                            max={72}
                            step={1}
                            value={[parseInt(currentStyles.fontSize) || 16]}
                            onValueChange={([value]) => updateStyle('fontSize', `${value}px`)}
                            className="flex-1"
                        />
                        <Input
                            type="number"
                            value={parseInt(currentStyles.fontSize) || 16}
                            onChange={(e) => updateStyle('fontSize', `${e.target.value}px`)}
                            className="w-20"
                            min={8}
                            max={72}
                        />
                    </div>
                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="font-weight">Font Weight</Label>
                    <Select
                        value={currentStyles.fontWeight || 'normal'}
                        onValueChange={(value) => updateStyle('fontWeight', value)}
                    >
                        <SelectTrigger id="font-weight">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="100">Thin (100)</SelectItem>
                            <SelectItem value="300">Light (300)</SelectItem>
                            <SelectItem value="400">Normal (400)</SelectItem>
                            <SelectItem value="500">Medium (500)</SelectItem>
                            <SelectItem value="600">Semi Bold (600)</SelectItem>
                            <SelectItem value="700">Bold (700)</SelectItem>
                            <SelectItem value="800">Extra Bold (800)</SelectItem>
                            <SelectItem value="900">Black (900)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="text-align">Text Align</Label>
                    <Select
                        value={currentStyles.textAlign || 'left'}
                        onValueChange={(value) => updateStyle('textAlign', value)}
                    >
                        <SelectTrigger id="text-align">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="left">Left</SelectItem>
                            <SelectItem value="center">Center</SelectItem>
                            <SelectItem value="right">Right</SelectItem>
                            <SelectItem value="justify">Justify</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="line-height">Line Height</Label>
                    <div className="flex items-center gap-2">
                        <Slider
                            id="line-height"
                            min={0.5}
                            max={3}
                            step={0.1}
                            value={[parseFloat(currentStyles.lineHeight) || 1.5]}
                            onValueChange={([value]) => updateStyle('lineHeight', value.toString())}
                            className="flex-1"
                        />
                        <Input
                            type="number"
                            value={parseFloat(currentStyles.lineHeight) || 1.5}
                            onChange={(e) => updateStyle('lineHeight', e.target.value)}
                            className="w-20"
                            min={0.5}
                            max={3}
                            step={0.1}
                        />
                    </div>
                </div>
            </TabsContent>
            
            <TabsContent value="colors" className="space-y-4 mt-4">
                <div className="space-y-2">
                    <Label htmlFor="color">Text Color</Label>
                    <div className="flex items-center gap-2">
                        <Input
                            id="color"
                            type="color"
                            value={currentStyles.color || '#000000'}
                            onChange={(e) => updateStyle('color', e.target.value)}
                            className="w-20 h-10"
                        />
                        <Input
                            type="text"
                            value={currentStyles.color || '#000000'}
                            onChange={(e) => updateStyle('color', e.target.value)}
                            className="flex-1"
                            placeholder="#000000"
                        />
                    </div>
                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="background-color">Background Color</Label>
                    <div className="flex items-center gap-2">
                        <Input
                            id="background-color"
                            type="color"
                            value={currentStyles.backgroundColor || '#ffffff'}
                            onChange={(e) => updateStyle('backgroundColor', e.target.value)}
                            className="w-20 h-10"
                        />
                        <Input
                            type="text"
                            value={currentStyles.backgroundColor || '#ffffff'}
                            onChange={(e) => updateStyle('backgroundColor', e.target.value)}
                            className="flex-1"
                            placeholder="#ffffff"
                        />
                    </div>
                </div>
            </TabsContent>
            
            <TabsContent value="spacing" className="space-y-4 mt-4">
                <div className="space-y-2">
                    <Label htmlFor="padding">Padding</Label>
                    <Input
                        id="padding"
                        type="text"
                        value={currentStyles.padding || '0'}
                        onChange={(e) => updateStyle('padding', e.target.value)}
                        placeholder="e.g., 10px or 10px 20px"
                    />
                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="margin">Margin</Label>
                    <Input
                        id="margin"
                        type="text"
                        value={currentStyles.margin || '0'}
                        onChange={(e) => updateStyle('margin', e.target.value)}
                        placeholder="e.g., 10px or 10px 20px"
                    />
                </div>
            </TabsContent>
            
            <TabsContent value="layout" className="space-y-4 mt-4">
                <div className="space-y-2">
                    <Label htmlFor="width">Width</Label>
                    <Input
                        id="width"
                        type="text"
                        value={currentStyles.width || 'auto'}
                        onChange={(e) => updateStyle('width', e.target.value)}
                        placeholder="e.g., 100%, 500px, auto"
                    />
                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="height">Height</Label>
                    <Input
                        id="height"
                        type="text"
                        value={currentStyles.height || 'auto'}
                        onChange={(e) => updateStyle('height', e.target.value)}
                        placeholder="e.g., 100%, 300px, auto"
                    />
                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="display">Display</Label>
                    <Select
                        value={currentStyles.display || 'block'}
                        onValueChange={(value) => updateStyle('display', value)}
                    >
                        <SelectTrigger id="display">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="block">Block</SelectItem>
                            <SelectItem value="inline">Inline</SelectItem>
                            <SelectItem value="inline-block">Inline Block</SelectItem>
                            <SelectItem value="flex">Flex</SelectItem>
                            <SelectItem value="grid">Grid</SelectItem>
                            <SelectItem value="none">None</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </TabsContent>
        </Tabs>
        </div>
    )
}

