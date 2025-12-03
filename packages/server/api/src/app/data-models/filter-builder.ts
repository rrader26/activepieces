/**
 * Filter Builder
 * 
 * Builds SQL WHERE clauses from filter conditions.
 * Supports complex nested filters with AND/OR groups.
 */

import { FilterCondition, FilterGroup, FilterOperator } from './filter-operators'
import { ICollection } from './types'

export interface FilterBuilderOptions {
    collection: ICollection
    tableName: string
    paramIndex?: number
}

export class FilterBuilder {
    private collection: ICollection
    private tableName: string
    private paramIndex: number
    private params: any[] = []
    private whereClauses: string[] = []

    constructor(options: FilterBuilderOptions) {
        this.collection = options.collection
        this.tableName = options.tableName
        this.paramIndex = options.paramIndex || 1
    }

    /**
     * Build SQL WHERE clause from filter group
     */
    build(filter: FilterGroup | FilterCondition | null | undefined): {
        sql: string
        params: any[]
    } {
        if (!filter) {
            return { sql: '', params: [] }
        }

        this.params = []
        this.whereClauses = []
        this.paramIndex = 1

        this.processFilter(filter)

        const sql = this.whereClauses.length > 0
            ? `WHERE ${this.whereClauses.join(' AND ')}`
            : ''

        return { sql, params: this.params }
    }

    /**
     * Process a filter (condition or group)
     */
    private processFilter(filter: FilterGroup | FilterCondition): void {
        if ('type' in filter) {
            // It's a FilterGroup
            this.processGroup(filter)
        } else {
            // It's a FilterCondition
            this.processCondition(filter)
        }
    }

    /**
     * Process a filter group
     */
    private processGroup(group: FilterGroup): void {
        const clauses: string[] = []

        for (const condition of group.conditions) {
            const subBuilder = new FilterBuilder({
                collection: this.collection,
                tableName: this.tableName,
                paramIndex: this.paramIndex,
            })

            subBuilder.processFilter(condition)
            clauses.push(...subBuilder.whereClauses)
            this.params.push(...subBuilder.params)
            this.paramIndex = subBuilder.paramIndex
        }

        if (clauses.length > 0) {
            const joined = group.type === 'OR'
                ? clauses.join(' OR ')
                : clauses.join(' AND ')
            this.whereClauses.push(`(${joined})`)
        }
    }

    /**
     * Process a filter condition
     */
    private processCondition(condition: FilterCondition): void {
        const field = this.collection.getField(condition.field)
        if (!field) {
            return // Skip unknown fields
        }

        const fieldName = `"${condition.field}"`
        const operator = condition.operator
        const value = condition.value

        let clause: string | null = null

        switch (operator) {
            case FilterOperator.EQUAL:
                if (value === null || value === undefined) {
                    clause = `${fieldName} IS NULL`
                } else {
                    clause = `${fieldName} = $${this.paramIndex}`
                    this.params.push(value)
                    this.paramIndex++
                }
                break

            case FilterOperator.NOT_EQUAL:
                if (value === null || value === undefined) {
                    clause = `${fieldName} IS NOT NULL`
                } else {
                    clause = `${fieldName} != $${this.paramIndex}`
                    this.params.push(value)
                    this.paramIndex++
                }
                break

            case FilterOperator.CONTAINS:
                clause = `${fieldName}::text ILIKE $${this.paramIndex}`
                this.params.push(`%${value}%`)
                this.paramIndex++
                break

            case FilterOperator.NOT_CONTAINS:
                clause = `${fieldName}::text NOT ILIKE $${this.paramIndex}`
                this.params.push(`%${value}%`)
                this.paramIndex++
                break

            case FilterOperator.STARTS_WITH:
                clause = `${fieldName}::text ILIKE $${this.paramIndex}`
                this.params.push(`${value}%`)
                this.paramIndex++
                break

            case FilterOperator.ENDS_WITH:
                clause = `${fieldName}::text ILIKE $${this.paramIndex}`
                this.params.push(`%${value}`)
                this.paramIndex++
                break

            case FilterOperator.IS_EMPTY:
                clause = `(${fieldName} IS NULL OR ${fieldName} = '' OR ${fieldName} = '[]'::jsonb)`
                break

            case FilterOperator.IS_NOT_EMPTY:
                clause = `(${fieldName} IS NOT NULL AND ${fieldName} != '' AND ${fieldName} != '[]'::jsonb)`
                break

            case FilterOperator.GREATER_THAN:
                clause = `${fieldName} > $${this.paramIndex}`
                this.params.push(value)
                this.paramIndex++
                break

            case FilterOperator.GREATER_THAN_OR_EQUAL:
                clause = `${fieldName} >= $${this.paramIndex}`
                this.params.push(value)
                this.paramIndex++
                break

            case FilterOperator.LESS_THAN:
                clause = `${fieldName} < $${this.paramIndex}`
                this.params.push(value)
                this.paramIndex++
                break

            case FilterOperator.LESS_THAN_OR_EQUAL:
                clause = `${fieldName} <= $${this.paramIndex}`
                this.params.push(value)
                this.paramIndex++
                break

            case FilterOperator.DATE_EQUAL:
                clause = `DATE(${fieldName}) = DATE($${this.paramIndex})`
                this.params.push(value)
                this.paramIndex++
                break

            case FilterOperator.DATE_BEFORE:
                clause = `${fieldName} < $${this.paramIndex}`
                this.params.push(value)
                this.paramIndex++
                break

            case FilterOperator.DATE_AFTER:
                clause = `${fieldName} > $${this.paramIndex}`
                this.params.push(value)
                this.paramIndex++
                break

            case FilterOperator.DATE_ON_OR_BEFORE:
                clause = `${fieldName} <= $${this.paramIndex}`
                this.params.push(value)
                this.paramIndex++
                break

            case FilterOperator.DATE_ON_OR_AFTER:
                clause = `${fieldName} >= $${this.paramIndex}`
                this.params.push(value)
                this.paramIndex++
                break

            case FilterOperator.IS_TRUE:
                clause = `${fieldName} = true`
                break

            case FilterOperator.IS_FALSE:
                clause = `${fieldName} = false`
                break

            case FilterOperator.IN:
                if (Array.isArray(value) && value.length > 0) {
                    const placeholders = value.map(() => {
                        const placeholder = `$${this.paramIndex}`
                        this.paramIndex++
                        return placeholder
                    })
                    clause = `${fieldName} IN (${placeholders.join(', ')})`
                    this.params.push(...value)
                }
                break

            case FilterOperator.NOT_IN:
                if (Array.isArray(value) && value.length > 0) {
                    const placeholders = value.map(() => {
                        const placeholder = `$${this.paramIndex}`
                        this.paramIndex++
                        return placeholder
                    })
                    clause = `${fieldName} NOT IN (${placeholders.join(', ')})`
                    this.params.push(...value)
                }
                break

            case FilterOperator.HAS:
                // For JSON/array fields - check if value exists in array
                clause = `${fieldName} @> $${this.paramIndex}::jsonb`
                this.params.push(JSON.stringify([value]))
                this.paramIndex++
                break

            case FilterOperator.HAS_NOT:
                clause = `NOT (${fieldName} @> $${this.paramIndex}::jsonb)`
                this.params.push(JSON.stringify([value]))
                this.paramIndex++
                break

            default:
                // Unknown operator - skip
                break
        }

        if (clause) {
            this.whereClauses.push(clause)
        }
    }
}

