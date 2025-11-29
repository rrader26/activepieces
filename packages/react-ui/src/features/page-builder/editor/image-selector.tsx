/**
 * Image Selector Component
 * 
 * Wix-style image selector with Pexels integration and custom URL input.
 */

import React, { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Search, Loader2, Image as ImageIcon } from 'lucide-react'

export interface ImageSelectorProps {
    value?: string
    onChange: (url: string) => void
    alt?: string
    onAltChange?: (alt: string) => void
}

export function ImageSelector({ 
    value = '', 
    onChange,
    alt = '',
    onAltChange,
}: ImageSelectorProps): React.ReactElement {
    const [tab, setTab] = useState<'search' | 'custom'>('custom')
    const [searchQuery, setSearchQuery] = useState('')
    const [images, setImages] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [searchError, setSearchError] = useState<string | null>(null)
    
    // Note: In production, you'd want to use a backend proxy for Pexels API
    // to avoid exposing API keys. For now, we'll use custom URL input as default.
    
    const handleImageSelect = (imageUrl: string, imageAlt?: string) => {
        onChange(imageUrl)
        if (imageAlt && onAltChange) {
            onAltChange(imageAlt)
        }
    }
    
    return (
        <div className="space-y-4">
            <Tabs value={tab} onValueChange={(v) => setTab(v as 'search' | 'custom')}>
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="custom">Custom URL</TabsTrigger>
                    <TabsTrigger value="search">Search Images</TabsTrigger>
                </TabsList>
                
                <TabsContent value="custom" className="space-y-4 mt-4">
                    <div className="space-y-2">
                        <Label htmlFor="image-url">Image URL</Label>
                        <Input
                            id="image-url"
                            type="url"
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            placeholder="https://example.com/image.jpg"
                        />
                        <p className="text-xs text-muted-foreground">
                            Enter a direct image URL or use the search tab
                        </p>
                    </div>
                    
                    {value && (
                        <div className="border rounded-lg p-2 bg-muted/50">
                            <img
                                src={value}
                                alt="Preview"
                                className="w-full h-auto rounded max-h-48 object-contain"
                                onError={(e) => {
                                    e.currentTarget.style.display = 'none'
                                }}
                            />
                        </div>
                    )}
                </TabsContent>
                
                <TabsContent value="search" className="space-y-4 mt-4">
                    <div className="space-y-2">
                        <Label htmlFor="image-search">Search for Images</Label>
                        <div className="flex gap-2">
                            <Input
                                id="image-search"
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search for images..."
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        // TODO: Implement Pexels search
                                        // For now, show placeholder
                                        setSearchError('Image search requires Pexels API key. Use Custom URL tab instead.')
                                    }
                                }}
                            />
                            <Button
                                type="button"
                                onClick={() => {
                                    setSearchError('Image search requires Pexels API key. Use Custom URL tab instead.')
                                }}
                            >
                                <Search className="w-4 h-4" />
                            </Button>
                        </div>
                        {searchError && (
                            <p className="text-xs text-destructive">{searchError}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                            Note: Pexels integration requires API key configuration
                        </p>
                    </div>
                    
                    {images.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto">
                            {images.map((img, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => handleImageSelect(img.src.large, img.alt)}
                                    className="relative aspect-square rounded-lg overflow-hidden border-2 hover:border-primary transition-colors"
                                >
                                    <img
                                        src={img.src.medium}
                                        alt={img.alt || 'Image'}
                                        className="w-full h-full object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                    
                    {isLoading && (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                        </div>
                    )}
                </TabsContent>
            </Tabs>
            
            {onAltChange && (
                <div className="space-y-2">
                    <Label htmlFor="image-alt">Alt Text</Label>
                    <Input
                        id="image-alt"
                        type="text"
                        value={alt}
                        onChange={(e) => onAltChange(e.target.value)}
                        placeholder="Image description"
                    />
                </div>
            )}
        </div>
    )
}

