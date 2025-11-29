/**
 * Map Block Component
 * 
 * Displays an interactive map with location support.
 * Can use coordinates (lat/lng) or addresses.
 */

import React, { useMemo } from 'react'
import { BlockInstance } from '../types'
import { MapPin, Loader2 } from 'lucide-react'
import { useCollection, useCollectionRecord } from '@/features/collections/lib/collections-hooks'
import { useSearchParams } from 'react-router-dom'

export interface MapBlockProps {
    block: BlockInstance
    onUpdate?: (updates: Partial<BlockInstance>) => void
    readonly?: boolean
}

export function MapBlock({ 
    block, 
    onUpdate,
    readonly = false 
}: MapBlockProps): React.ReactElement {
    const [searchParams] = useSearchParams()
    const latitude = block.schema?.['x-component-props']?.latitude
    const longitude = block.schema?.['x-component-props']?.longitude
    const address = block.schema?.['x-component-props']?.address
    const zoom = block.schema?.['x-component-props']?.zoom || 13
    const height = block.schema?.['x-component-props']?.height || '400px'
    
    // Support for collection-based location fields
    const collectionName = block.schema?.['x-component-props']?.collectionName || ''
    const latitudeField = block.schema?.['x-component-props']?.latitudeField || ''
    const longitudeField = block.schema?.['x-component-props']?.longitudeField || ''
    const addressField = block.schema?.['x-component-props']?.addressField || ''
    const recordId = block.schema?.['x-component-props']?.recordId || searchParams.get('recordId') || searchParams.get('id') || ''
    
    const { data: collection } = useCollection(collectionName, { enabled: !!collectionName })
    const { data: recordData, isLoading: recordLoading } = useCollectionRecord(
        collectionName,
        recordId,
        { enabled: !!collectionName && !!recordId }
    )
    
    // Determine coordinates and address
    const finalLatitude = useMemo(() => {
        if (latitude !== undefined) return latitude
        if (recordData?.record && latitudeField) {
            return parseFloat(recordData.record[latitudeField])
        }
        return null
    }, [latitude, recordData, latitudeField])
    
    const finalLongitude = useMemo(() => {
        if (longitude !== undefined) return longitude
        if (recordData?.record && longitudeField) {
            return parseFloat(recordData.record[longitudeField])
        }
        return null
    }, [longitude, recordData, longitudeField])
    
    const finalAddress = useMemo(() => {
        if (address) return address
        if (recordData?.record && addressField) {
            return recordData.record[addressField]
        }
        return null
    }, [address, recordData, addressField])
    
    // Generate Google Maps embed URL
    const mapUrl = useMemo(() => {
        if (finalLatitude !== null && finalLongitude !== null) {
            return `https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6d-s6Y4cwwu7x0k&q=${finalLatitude},${finalLongitude}&zoom=${zoom}`
        } else if (finalAddress) {
            return `https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6d-s6Y4cwwu7x0k&q=${encodeURIComponent(finalAddress)}&zoom=${zoom}`
        }
        return null
    }, [finalLatitude, finalLongitude, finalAddress, zoom])
    
    if (recordLoading) {
        return (
            <div className="flex items-center justify-center border-2 border-dashed border-muted-foreground/50 rounded p-8 bg-muted/20" style={{ minHeight: height }}>
                <div className="text-center text-muted-foreground">
                    <Loader2 className="w-12 h-12 mx-auto mb-2 animate-spin" />
                    <p className="text-sm">Loading map location...</p>
                </div>
            </div>
        )
    }
    
    if (!mapUrl) {
        return (
            <div className="flex items-center justify-center border-2 border-dashed border-muted-foreground/50 rounded p-8 bg-muted/20" style={{ minHeight: height }}>
                <div className="text-center text-muted-foreground">
                    <MapPin className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No location specified</p>
                    {!readonly && (
                        <p className="text-xs mt-1">Configure location in properties panel</p>
                    )}
                </div>
            </div>
        )
    }
    
    return (
        <div className={readonly ? '' : 'relative group'}>
            <iframe
                width="100%"
                height={height}
                style={{ border: 0, borderRadius: '0.5rem' }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                src={mapUrl}
                className={readonly ? '' : 'hover:outline hover:outline-2 hover:outline-primary/50 transition-all'}
            />
            {!readonly && (
                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity rounded flex items-center justify-center pointer-events-none">
                    <span className="text-xs text-primary font-medium bg-background px-2 py-1 rounded shadow border border-border">
                        Click to edit map
                    </span>
                </div>
            )}
        </div>
    )
}

