/**
 * Flow Payload Configuration Component
 * 
 * Allows users to configure what data is sent to flows when triggered from blocks.
 * Supports mapping form fields, record data, and static values to flow payload.
 */

import React, { useState, useEffect, useMemo } from 'react'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Plus, Trash2, Code, FileJson, Sparkles } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useCollection } from '@/features/collections/lib/collections-hooks'

export interface PayloadMapping {
    key: string
    source: 'field' | 'record' | 'static' | 'expression'
    value: string // Field name, record property, static value, or expression
    type?: string // For field source, the field type
}

export interface FlowPayloadConfigProps {
    value?: PayloadMapping[] | string // Can be array of mappings or JSON string
    onChange?: (mappings: PayloadMapping[] | string) => void
    collectionName?: string // For field-based mappings
    recordContext?: Record<string, unknown> // Available record data
    formFields?: Array<{ name: string; label: string; type: string }> // Available form fields
    mode?: 'simple' | 'advanced' // Simple mode uses UI, advanced uses JSON editor
}

export function FlowPayloadConfig({
    value,
    onChange,
    collectionName,
    recordContext = {},
    formFields = [],
    mode = 'simple',
}: FlowPayloadConfigProps): React.ReactElement {
    const [currentMode, setCurrentMode] = useState<'simple' | 'advanced'>(mode)
    const [mappings, setMappings] = useState<PayloadMapping[]>([])
    const [jsonPayload, setJsonPayload] = useState('')
    const [jsonError, setJsonError] = useState<string | null>(null)

    const { data: collection } = useCollection(collectionName || '')

    // Parse initial value
    useEffect(() => {
        if (!value) {
            setMappings([])
            setJsonPayload('{}')
            return
        }

        if (typeof value === 'string') {
            // JSON string mode
            try {
                const parsed = JSON.parse(value)
                if (Array.isArray(parsed)) {
                    setMappings(parsed)
                    setJsonPayload(value)
                } else {
                    // Convert object to mappings
                    const converted: PayloadMapping[] = Object.entries(parsed).map(([key, val]) => ({
                        key,
                        source: typeof val === 'string' && (val.startsWith('{{') || val.startsWith('$')) 
                            ? 'expression' 
                            : 'static',
                        value: String(val),
                    }))
                    setMappings(converted)
                    setJsonPayload(value)
                }
            } catch {
                setJsonPayload(value)
            }
        } else if (Array.isArray(value)) {
            setMappings(value)
            setJsonPayload(JSON.stringify(value, null, 2))
        }
    }, [value])

    // Available field sources
    const availableFields = useMemo(() => {
        const fields: Array<{ name: string; label: string; type: string }> = []
        
        // Add collection fields
        if (collection?.fields) {
            collection.fields.forEach(field => {
                fields.push({
                    name: field.name,
                    label: field.label || field.name,
                    type: field.type,
                })
            })
        }
        
        // Add form fields
        formFields.forEach(field => {
            if (!fields.find(f => f.name === field.name)) {
                fields.push(field)
            }
        })
        
        return fields
    }, [collection, formFields])

    // Available record context keys
    const recordKeys = useMemo(() => {
        return Object.keys(recordContext)
    }, [recordContext])

    const handleMappingChange = (index: number, updates: Partial<PayloadMapping>) => {
        const newMappings = [...mappings]
        newMappings[index] = { ...newMappings[index], ...updates }
        setMappings(newMappings)
        onChange?.(newMappings)
    }

    const handleAddMapping = () => {
        const newMapping: PayloadMapping = {
            key: '',
            source: 'static',
            value: '',
        }
        const newMappings = [...mappings, newMapping]
        setMappings(newMappings)
        onChange?.(newMappings)
    }

    const handleAutoGenerate = () => {
        const generatedMappings: PayloadMapping[] = []
        
        // Generate mappings from form fields (preferred for forms)
        if (availableFields.length > 0) {
            availableFields.forEach(field => {
                // Check if mapping already exists for this field
                const existing = mappings.find(m => m.key === field.name || (m.source === 'field' && m.value === field.name))
                if (!existing) {
                    generatedMappings.push({
                        key: field.name,
                        source: 'field',
                        value: field.name,
                        type: field.type,
                    })
                }
            })
        }
        
        // Generate mappings from record context (for details blocks)
        if (recordKeys.length > 0 && availableFields.length === 0) {
            recordKeys.forEach(key => {
                // Skip if it's a complex object or already mapped
                const existing = mappings.find(m => m.key === key || (m.source === 'record' && m.value === key))
                if (!existing && typeof recordContext[key] !== 'object') {
                    generatedMappings.push({
                        key: key,
                        source: 'record',
                        value: key,
                    })
                }
            })
        }
        
        // Merge with existing mappings (keep existing, add new ones)
        const existingKeys = new Set(mappings.map(m => m.key))
        const newMappings = [
            ...mappings, // Keep existing mappings
            ...generatedMappings.filter(m => !existingKeys.has(m.key)) // Add new ones
        ]
        
        setMappings(newMappings)
        onChange?.(newMappings)
        
        // Update JSON payload in advanced mode
        if (currentMode === 'advanced') {
            setJsonPayload(JSON.stringify(newMappings, null, 2))
        }
    }

    const handleRemoveMapping = (index: number) => {
        const newMappings = mappings.filter((_, i) => i !== index)
        setMappings(newMappings)
        onChange?.(newMappings)
    }

    const handleJsonChange = (json: string) => {
        setJsonPayload(json)
        setJsonError(null)
        
        try {
            const parsed = JSON.parse(json)
            if (Array.isArray(parsed)) {
                onChange?.(parsed)
            } else {
                // Convert object to array of mappings
                const converted: PayloadMapping[] = Object.entries(parsed).map(([key, val]) => ({
                    key,
                    source: typeof val === 'string' && (val.startsWith('{{') || val.startsWith('$')) 
                        ? 'expression' 
                        : 'static',
                    value: String(val),
                }))
                onChange?.(converted)
            }
        } catch (error) {
            setJsonError(error instanceof Error ? error.message : 'Invalid JSON')
        }
    }

    const getSourceOptions = (mapping: PayloadMapping) => {
        const options = [
            { value: 'static', label: 'Static Value' },
            { value: 'expression', label: 'Expression' },
        ]

        if (availableFields.length > 0) {
            options.unshift({ value: 'field', label: 'Form Field' })
        }

        if (recordKeys.length > 0) {
            options.push({ value: 'record', label: 'Record Property' })
        }

        return options
    }

    const getValueOptions = (mapping: PayloadMapping) => {
        if (mapping.source === 'field') {
            return availableFields.map(field => ({
                value: field.name,
                label: `${field.label} (${field.type})`,
            }))
        }
        if (mapping.source === 'record') {
            return recordKeys.map(key => ({
                value: key,
                label: key,
            }))
        }
        return []
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <Label>Payload Configuration</Label>
                <div className="flex gap-2">
                    <Button
                        variant={currentMode === 'simple' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setCurrentMode('simple')}
                    >
                        Simple
                    </Button>
                    <Button
                        variant={currentMode === 'advanced' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setCurrentMode('advanced')}
                    >
                        <Code className="w-4 h-4 mr-1" />
                        JSON
                    </Button>
                </div>
            </div>

            {currentMode === 'simple' ? (
                <div className="space-y-3">
                    {mappings.length === 0 ? (
                        <Card className="border-dashed">
                            <CardContent className="pt-6">
                                <div className="text-center text-muted-foreground">
                                    <FileJson className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                    <p className="text-sm">No payload mappings configured</p>
                                    <p className="text-xs mt-1">
                                        Add mappings to control what data is sent to the flow
                                    </p>
                                    {(availableFields.length > 0 || recordKeys.length > 0) && (
                                        <p className="text-xs mt-2 text-primary font-medium">
                                            Tip: Click "Auto-Generate All Fields" to quickly map all available fields
                                        </p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    ) : (
                        mappings.map((mapping, index) => (
                            <Card key={index}>
                                <CardContent className="pt-4">
                                    <div className="grid grid-cols-12 gap-2 items-end">
                                        <div className="col-span-4">
                                            <Label className="text-xs">Key</Label>
                                            <Input
                                                value={mapping.key}
                                                onChange={(e) => handleMappingChange(index, { key: e.target.value })}
                                                placeholder="payload_key"
                                                className="h-8"
                                            />
                                        </div>
                                        <div className="col-span-3">
                                            <Label className="text-xs">Source</Label>
                                            <Select
                                                value={mapping.source}
                                                onValueChange={(source) => handleMappingChange(index, { source: source as PayloadMapping['source'] })}
                                            >
                                                <SelectTrigger className="h-8">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {getSourceOptions(mapping).map(opt => (
                                                        <SelectItem key={opt.value} value={opt.value}>
                                                            {opt.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="col-span-4">
                                            <Label className="text-xs">Value</Label>
                                            {mapping.source === 'field' || mapping.source === 'record' ? (
                                                <Select
                                                    value={mapping.value}
                                                    onValueChange={(val) => handleMappingChange(index, { value: val })}
                                                >
                                                    <SelectTrigger className="h-8">
                                                        <SelectValue placeholder="Select..." />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {getValueOptions(mapping).map(opt => (
                                                            <SelectItem key={opt.value} value={opt.value}>
                                                                {opt.label}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            ) : (
                                                <Input
                                                    value={mapping.value}
                                                    onChange={(e) => handleMappingChange(index, { value: e.target.value })}
                                                    placeholder={mapping.source === 'expression' ? '{{ field }} or $variable' : 'Value'}
                                                    className="h-8"
                                                />
                                            )}
                                        </div>
                                        <div className="col-span-1">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleRemoveMapping(index)}
                                                className="h-8 w-8 p-0"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}

                    <div className="flex gap-2">
                        {(availableFields.length > 0 || recordKeys.length > 0) && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleAutoGenerate}
                                className="flex-1"
                            >
                                <Sparkles className="w-4 h-4 mr-2" />
                                Auto-Generate All Fields
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleAddMapping}
                            className="flex-1"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Mapping
                        </Button>
                    </div>

                    <div className="text-xs text-muted-foreground space-y-1">
                        <p><strong>Field:</strong> Use a form field value</p>
                        <p><strong>Record:</strong> Use a property from the current record</p>
                        <p><strong>Static:</strong> Use a fixed value</p>
                        <p><strong>Expression:</strong> Use template syntax like {'{{ field }}'} or variables like $variable</p>
                    </div>
                </div>
            ) : (
                <div className="space-y-2">
                    {(availableFields.length > 0 || recordKeys.length > 0) && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleAutoGenerate}
                            className="w-full"
                        >
                            <Sparkles className="w-4 h-4 mr-2" />
                            Auto-Generate All Fields
                        </Button>
                    )}
                    <Textarea
                        value={jsonPayload}
                        onChange={(e) => handleJsonChange(e.target.value)}
                        placeholder='{"key": "value", "field": "{{ formField }}"}'
                        className="font-mono text-sm min-h-[200px]"
                    />
                    {jsonError && (
                        <div className="text-sm text-destructive">
                            {jsonError}
                        </div>
                    )}
                    <div className="text-xs text-muted-foreground">
                        Enter JSON object or array of mapping objects. Use {'{{ field }}'} for expressions.
                        {(availableFields.length > 0 || recordKeys.length > 0) && (
                            <span className="block mt-1">
                                Click "Auto-Generate All Fields" to quickly create mappings for all available fields.
                            </span>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

