/**
 * Filter Operators
 * 
 * Defines filter operators for querying collection records.
 * Inspired by Baserow's filter system.
 */

/**
 * Filter Operators
 * 
 * Defines filter operators for querying collection records.
 * Inspired by Baserow's filter system.
 */

export enum FilterOperator {
    // Text operators
    EQUAL = 'equal',
    NOT_EQUAL = 'not_equal',
    CONTAINS = 'contains',
    NOT_CONTAINS = 'not_contains',
    STARTS_WITH = 'starts_with',
    ENDS_WITH = 'ends_with',
    IS_EMPTY = 'is_empty',
    IS_NOT_EMPTY = 'is_not_empty',
    
    // Number operators
    GREATER_THAN = 'greater_than',
    GREATER_THAN_OR_EQUAL = 'greater_than_or_equal',
    LESS_THAN = 'less_than',
    LESS_THAN_OR_EQUAL = 'less_than_or_equal',
    
    // Date operators
    DATE_EQUAL = 'date_equal',
    DATE_BEFORE = 'date_before',
    DATE_AFTER = 'date_after',
    DATE_ON_OR_BEFORE = 'date_on_or_before',
    DATE_ON_OR_AFTER = 'date_on_or_after',
    
    // Boolean operators
    IS_TRUE = 'is_true',
    IS_FALSE = 'is_false',
    
    // Array/relation operators
    IN = 'in',
    NOT_IN = 'not_in',
    HAS = 'has',
    HAS_NOT = 'has_not',
}

/**
 * Filter condition - a single filter rule
 */
export interface FilterCondition {
    field: string
    operator: FilterOperator
    value: any
}

/**
 * Filter group - can contain conditions and nested groups
 */
export interface FilterGroup {
    type: 'AND' | 'OR'
    conditions: (FilterCondition | FilterGroup)[]
}

/**
 * Check if an operator is valid for a field type
 */
export function isValidOperatorForFieldType(
    operator: FilterOperator,
    fieldType: string
): boolean {
    const textOperators = [
        FilterOperator.EQUAL,
        FilterOperator.NOT_EQUAL,
        FilterOperator.CONTAINS,
        FilterOperator.NOT_CONTAINS,
        FilterOperator.STARTS_WITH,
        FilterOperator.ENDS_WITH,
        FilterOperator.IS_EMPTY,
        FilterOperator.IS_NOT_EMPTY,
    ]
    
    const numberOperators = [
        FilterOperator.EQUAL,
        FilterOperator.NOT_EQUAL,
        FilterOperator.GREATER_THAN,
        FilterOperator.GREATER_THAN_OR_EQUAL,
        FilterOperator.LESS_THAN,
        FilterOperator.LESS_THAN_OR_EQUAL,
        FilterOperator.IS_EMPTY,
        FilterOperator.IS_NOT_EMPTY,
    ]
    
    const dateOperators = [
        FilterOperator.DATE_EQUAL,
        FilterOperator.DATE_BEFORE,
        FilterOperator.DATE_AFTER,
        FilterOperator.DATE_ON_OR_BEFORE,
        FilterOperator.DATE_ON_OR_AFTER,
        FilterOperator.IS_EMPTY,
        FilterOperator.IS_NOT_EMPTY,
    ]
    
    const booleanOperators = [
        FilterOperator.IS_TRUE,
        FilterOperator.IS_FALSE,
        FilterOperator.IS_EMPTY,
        FilterOperator.IS_NOT_EMPTY,
    ]
    
    const arrayOperators = [
        FilterOperator.IN,
        FilterOperator.NOT_IN,
        FilterOperator.HAS,
        FilterOperator.HAS_NOT,
        FilterOperator.IS_EMPTY,
        FilterOperator.IS_NOT_EMPTY,
    ]
    
    switch (fieldType) {
        case 'string':
        case 'text':
            return textOperators.includes(operator)
        case 'number':
        case 'integer':
        case 'float':
            return numberOperators.includes(operator)
        case 'date':
        case 'datetime':
            return dateOperators.includes(operator)
        case 'boolean':
            return booleanOperators.includes(operator)
        case 'array':
        case 'json':
        case 'jsonb':
            return arrayOperators.includes(operator)
        case 'relation':
        case 'belongsTo':
        case 'hasMany':
        case 'belongsToMany':
            return [
                FilterOperator.EQUAL,
                FilterOperator.NOT_EQUAL,
                FilterOperator.IN,
                FilterOperator.NOT_IN,
                FilterOperator.IS_EMPTY,
                FilterOperator.IS_NOT_EMPTY,
            ].includes(operator)
        default:
            return [
                FilterOperator.EQUAL,
                FilterOperator.NOT_EQUAL,
                FilterOperator.IS_EMPTY,
                FilterOperator.IS_NOT_EMPTY,
            ].includes(operator)
    }
}

