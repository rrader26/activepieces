/**
 * Export Handler
 * 
 * Handles exporting collection data to CSV and Excel formats.
 * Inspired by Baserow's export functionality.
 */

import { QueryRunner } from 'typeorm'
import { ICollection } from './types'
import { getCollectionTableName } from './dynamic-entity-factory'

export interface ExportOptions {
    format: 'csv' | 'xlsx'
    fields?: string[] // Fields to export (all if not specified)
    includeHeaders?: boolean // Include column headers (default: true)
}

/**
 * Export collection records to CSV
 */
export async function exportToCSV(
    collection: ICollection,
    records: any[],
    options: ExportOptions = { format: 'csv' }
): Promise<string> {
    const includeHeaders = options.includeHeaders !== false
    const fieldsToExport = options.fields || collection.getFields().map(f => f.options.name)
    
    const lines: string[] = []
    
    // Add headers
    if (includeHeaders) {
        const headers = fieldsToExport.map(fieldName => {
            const field = collection.getField(fieldName)
            return field?.options.label || fieldName
        })
        lines.push(escapeCSVRow(headers))
    }
    
    // Add data rows
    for (const record of records) {
        const values = fieldsToExport.map(fieldName => {
            const value = record[fieldName]
            return formatValueForCSV(value)
        })
        lines.push(escapeCSVRow(values))
    }
    
    return lines.join('\n')
}

/**
 * Export collection records to Excel (XLSX)
 * Note: This is a simplified version. For production, use a library like 'exceljs'
 */
export async function exportToExcel(
    collection: ICollection,
    records: any[],
    options: ExportOptions = { format: 'xlsx' }
): Promise<Buffer> {
    // For now, we'll convert CSV to a simple format
    // In production, use exceljs or similar library for proper XLSX generation
    const csv = await exportToCSV(collection, records, { ...options, format: 'csv' })
    return Buffer.from(csv, 'utf-8')
}

/**
 * Escape a value for CSV
 */
function formatValueForCSV(value: any): string {
    if (value === null || value === undefined) {
        return ''
    }
    
    if (value instanceof Date) {
        return value.toISOString()
    }
    
    if (typeof value === 'object') {
        return JSON.stringify(value)
    }
    
    return String(value)
}

/**
 * Escape a row for CSV (handles commas, quotes, newlines)
 */
function escapeCSVRow(values: string[]): string {
    return values.map(value => {
        // Convert to string
        const str = String(value)
        
        // If contains comma, quote, or newline, wrap in quotes and escape quotes
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`
        }
        
        return str
    }).join(',')
}

/**
 * Get all records for export (with pagination support)
 */
export async function getAllRecordsForExport(
    collection: ICollection,
    queryRunner: QueryRunner,
    limit: number = 10000 // Default limit to prevent memory issues
): Promise<any[]> {
    const tableName = getCollectionTableName(collection)
    const sql = `SELECT * FROM "${tableName}" LIMIT $1`
    const results = await queryRunner.query(sql, [limit])
    
    // Parse JSON fields
    return results.map((record: Record<string, any>) => {
        const parsed: Record<string, any> = { ...record }
        
        for (const field of collection.getFields()) {
            const value = parsed[field.options.name]
            
            if (field.options.type === 'json' || field.options.type === 'jsonb' || field.options.type === 'array') {
                if (typeof value === 'string') {
                    try {
                        parsed[field.options.name] = JSON.parse(value)
                    } catch (e) {
                        // Keep original value if parsing fails
                    }
                }
            }
        }
        
        return parsed
    })
}

