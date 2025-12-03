/**
 * Formula Handler
 * 
 * Handles formula field evaluation for collections.
 * Supports field references and common functions.
 * Inspired by Baserow's formula system but simplified for our use case.
 */

import { ICollection, IField } from './types'

export interface FormulaFieldOptions {
    type: 'formula'
    formula: string // Formula expression (e.g., "field1 + field2", "CONCAT(field1, ' ', field2)")
    formulaType?: 'text' | 'number' | 'boolean' | 'date' // Result type
}

/**
 * Formula function registry
 */
class FormulaFunctionRegistry {
    private functions: Map<string, Function> = new Map()

    constructor() {
        this.registerDefaultFunctions()
    }

    /**
     * Register a formula function
     */
    register(name: string, fn: Function): void {
        this.functions.set(name.toUpperCase(), fn)
    }

    /**
     * Get a formula function
     */
    get(name: string): Function | undefined {
        return this.functions.get(name.toUpperCase())
    }

    /**
     * Register default functions
     */
    private registerDefaultFunctions(): void {
        // Math functions
        this.register('SUM', (...args: number[]) => {
            return args.reduce((sum, val) => sum + (Number(val) || 0), 0)
        })
        this.register('AVG', (...args: number[]) => {
            if (args.length === 0) return 0
            const sum = args.reduce((sum, val) => sum + (Number(val) || 0), 0)
            return sum / args.length
        })
        this.register('MIN', (...args: number[]) => {
            return Math.min(...args.map(v => Number(v) || 0))
        })
        this.register('MAX', (...args: number[]) => {
            return Math.max(...args.map(v => Number(v) || 0))
        })
        this.register('COUNT', (...args: any[]) => {
            return args.filter(v => v !== null && v !== undefined).length
        })
        this.register('ROUND', (value: number, decimals: number = 0) => {
            return Math.round(Number(value) * Math.pow(10, decimals)) / Math.pow(10, decimals)
        })
        this.register('ABS', (value: number) => Math.abs(Number(value)))
        this.register('CEIL', (value: number) => Math.ceil(Number(value)))
        this.register('FLOOR', (value: number) => Math.floor(Number(value)))

        // String functions
        this.register('CONCAT', (...args: any[]) => {
            return args.map(v => String(v || '')).join('')
        })
        this.register('UPPER', (value: string) => String(value || '').toUpperCase())
        this.register('LOWER', (value: string) => String(value || '').toLowerCase())
        this.register('TRIM', (value: string) => String(value || '').trim())
        this.register('LENGTH', (value: string) => String(value || '').length)
        this.register('SUBSTRING', (value: string, start: number, length?: number) => {
            const str = String(value || '')
            if (length !== undefined) {
                return str.substring(start, start + length)
            }
            return str.substring(start)
        })
        this.register('REPLACE', (value: string, search: string, replace: string) => {
            return String(value || '').replace(new RegExp(search, 'g'), replace)
        })

        // Date functions
        this.register('NOW', () => new Date())
        this.register('TODAY', () => {
            const today = new Date()
            today.setHours(0, 0, 0, 0)
            return today
        })
        this.register('YEAR', (date: Date | string) => {
            const d = date instanceof Date ? date : new Date(date)
            return d.getFullYear()
        })
        this.register('MONTH', (date: Date | string) => {
            const d = date instanceof Date ? date : new Date(date)
            return d.getMonth() + 1
        })
        this.register('DAY', (date: Date | string) => {
            const d = date instanceof Date ? date : new Date(date)
            return d.getDate()
        })
        this.register('DATEDIFF', (date1: Date | string, date2: Date | string) => {
            const d1 = date1 instanceof Date ? date1 : new Date(date1)
            const d2 = date2 instanceof Date ? date2 : new Date(date2)
            return Math.floor((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24))
        })

        // Boolean functions
        this.register('IF', (condition: boolean, trueValue: any, falseValue: any) => {
            return condition ? trueValue : falseValue
        })
        this.register('AND', (...args: boolean[]) => {
            return args.every(v => Boolean(v))
        })
        this.register('OR', (...args: boolean[]) => {
            return args.some(v => Boolean(v))
        })
        this.register('NOT', (value: boolean) => !Boolean(value))
        this.register('ISBLANK', (value: any) => {
            return value === null || value === undefined || value === ''
        })

        // Type conversion
        this.register('TEXT', (value: any) => String(value || ''))
        this.register('NUMBER', (value: any) => Number(value) || 0)
        this.register('DATE', (value: any) => {
            if (value instanceof Date) return value
            return new Date(value)
        })
    }
}

// Global function registry instance
const functionRegistry = new FormulaFunctionRegistry()

/**
 * Evaluate a formula expression
 */
export function evaluateFormula(
    formula: string,
    record: Record<string, any>,
    collection: ICollection
): any {
    try {
        // Replace field references with actual values
        let expression = formula
        
        // Replace field references (e.g., {fieldName} or fieldName)
        for (const field of collection.getFields()) {
            const fieldName = field.options.name
            const fieldValue = record[fieldName]
            
            // Replace {fieldName} syntax
            expression = expression.replace(
                new RegExp(`\\{${fieldName}\\}`, 'g'),
                formatValueForFormula(fieldValue)
            )
            
            // Replace fieldName syntax (if not in quotes)
            // This is more complex - we'll use a simple approach
            const fieldNameRegex = new RegExp(`\\b${fieldName}\\b`, 'g')
            if (!expression.includes(`"${fieldName}"`) && !expression.includes(`'${fieldName}'`)) {
                expression = expression.replace(fieldNameRegex, formatValueForFormula(fieldValue))
            }
        }

        // Evaluate the expression using a safe evaluator
        return evaluateExpression(expression, record, collection)
    } catch (error) {
        console.error('Formula evaluation error:', error, { formula, record })
        return null
    }
}

/**
 * Format a value for use in formula expression
 */
function formatValueForFormula(value: any): string {
    if (value === null || value === undefined) {
        return 'null'
    }
    
    if (typeof value === 'string') {
        return `"${value.replace(/"/g, '\\"')}"`
    }
    
    if (typeof value === 'boolean') {
        return value ? 'true' : 'false'
    }
    
    if (value instanceof Date) {
        return `new Date("${value.toISOString()}")`
    }
    
    if (typeof value === 'number') {
        return String(value)
    }
    
    if (Array.isArray(value)) {
        return JSON.stringify(value)
    }
    
    if (typeof value === 'object') {
        return JSON.stringify(value)
    }
    
    return String(value)
}

/**
 * Evaluate a JavaScript expression safely
 * Note: This is a simplified evaluator. For production, consider using 'expr-eval' library
 */
function evaluateExpression(
    expression: string,
    record: Record<string, any>,
    collection: ICollection
): any {
    // Create a safe evaluation context with only allowed functions and values
    const functions: Record<string, Function> = {}
    const functionNames = Array.from(functionRegistry['functions'].keys())
    for (const funcName of functionNames) {
        const fn = functionRegistry.get(funcName)
        if (fn) {
            functions[funcName] = fn
        }
    }

    // Build context with functions and record values
    const context: Record<string, any> = {
        ...functions,
        ...record,
        Math: {
            abs: Math.abs,
            ceil: Math.ceil,
            floor: Math.floor,
            round: Math.round,
            max: Math.max,
            min: Math.min,
            pow: Math.pow,
            sqrt: Math.sqrt,
        },
        Date: Date,
        null: null,
        true: true,
        false: false,
    }

    // Simple expression evaluator
    // Replace function calls and field references
    let safeExpression = expression.trim()
    
    // Replace function calls (e.g., SUM(...) -> context.SUM(...))
    for (const funcName of functionNames) {
        const regex = new RegExp(`\\b${funcName}\\s*\\(`, 'gi')
        safeExpression = safeExpression.replace(regex, `context.${funcName}(`)
    }

    // Replace field references that aren't already in context
    for (const field of collection.getFields()) {
        const fieldName = field.options.name
        // Only replace if it's a valid identifier and not already a function
        if (!functions[fieldName] && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(fieldName)) {
            const regex = new RegExp(`\\b${fieldName}\\b(?!\\s*\\()`, 'g')
            safeExpression = safeExpression.replace(regex, `context.${fieldName}`)
        }
    }

    try {
        // Use Function constructor with explicit context passing (safer than eval)
        const func = new Function(
            'context',
            `"use strict"; return (${safeExpression});`
        )
        
        return func(context)
    } catch (error) {
        console.error('Formula evaluation failed:', error, { expression: safeExpression })
        return null
    }
}

/**
 * Get formula field dependencies (fields referenced in formula)
 */
export function getFormulaDependencies(
    formula: string,
    collection: ICollection
): string[] {
    const dependencies: string[] = []
    
    for (const field of collection.getFields()) {
        const fieldName = field.options.name
        
        // Check if field name appears in formula (not in quotes)
        const regex = new RegExp(`\\b${fieldName}\\b`)
        if (regex.test(formula)) {
            dependencies.push(fieldName)
        }
    }
    
    return dependencies
}

/**
 * Validate a formula expression
 */
export function validateFormula(
    formula: string,
    collection: ICollection
): { valid: boolean; error?: string } {
    if (!formula || typeof formula !== 'string') {
        return { valid: false, error: 'Formula must be a non-empty string' }
    }

    // Check for basic syntax errors
    try {
        // Try to parse as expression (basic check)
        new Function('return ' + formula)
    } catch (error: any) {
        return { valid: false, error: `Invalid formula syntax: ${error.message}` }
    }

    // Check for circular dependencies (would need dependency graph)
    // For now, we'll skip this check

    return { valid: true }
}

