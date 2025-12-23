// src/utils/transactionSortUtils.ts
// NEW FILE: Handles sorting transactions by multiple columns

import { Transaction } from '../services/soapService/reports/getMCTransExtLocV2/getMCTransExtLocV2.soap.interface.js';
import { ColumnValue } from './columnMapper.js';
import { logger } from '../config/logger.js';

export interface SortRule {
  column: string;
  order: 'asc' | 'desc';
}

/**
 * Parse sortBy string into SortRule array
 * Format: "Driver Name:asc,Amount:desc,Transaction Date:asc"
 * 
 * @param sortByString - Comma-separated sort rules
 * @returns Array of sort rules
 */
export function parseSortRules(sortByString?: string): SortRule[] {
  if (!sortByString || sortByString.trim() === '') {
    return [];
  }

  const rules = sortByString.split(',').map(rule => {
    const [column, order] = rule.split(':').map(s => s.trim());
    
    if (!column || !order) {
      throw new Error(`Invalid sort rule format: "${rule}". Expected "Column:asc" or "Column:desc"`);
    }
    
    if (order !== 'asc' && order !== 'desc') {
      throw new Error(`Invalid sort order "${order}". Must be "asc" or "desc"`);
    }
    
    return { column, order: order as 'asc' | 'desc' };
  });

  // Validate max 5 columns
  if (rules.length > 5) {
    throw new Error(`Maximum 5 columns can be selected for sorting. You provided ${rules.length}`);
  }

  return rules;
}

/**
 * Sort transformed data (Record<string, ColumnValue>[]) by multiple columns
 * 
 * @param data - Array of row objects (from transformWithSelectedColumns)
 * @param sortRules - Array of sort rules
 * @returns Sorted array
 */
export function sortTransformedData(
  data: Record<string, ColumnValue>[],
  sortRules: SortRule[]
): Record<string, ColumnValue>[] {
  if (!sortRules || sortRules.length === 0) {
    return data; // No sorting
  }

  logger.debug('Sorting data', {
    dataLength: data.length,
    sortRules,
  });

  // Create a copy to avoid mutating original
  const sortedData = [...data];

  sortedData.sort((a, b) => {
    // Apply each sort rule in order (multi-level sort)
    for (const rule of sortRules) {
      const { column, order } = rule;
      
      const aVal = a[column];
      const bVal = b[column];
      
      // Handle null/undefined values (always sort to end)
      if (aVal == null && bVal == null) continue;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      
      // Compare values
      const comparison = compareValues(aVal, bVal);
      
      if (comparison !== 0) {
        return order === 'asc' ? comparison : -comparison;
      }
      
      // If equal, continue to next sort rule
    }
    
    return 0; // All sort rules resulted in equality
  });

  logger.debug('Data sorted successfully', {
    sortedCount: sortedData.length,
  });

  return sortedData;
}

/**
 * Compare two values (handles strings, numbers, dates)
 * 
 * @param a - First value
 * @param b - Second value
 * @returns -1 if a < b, 1 if a > b, 0 if equal
 */
function compareValues(a: ColumnValue, b: ColumnValue): number {
  // Both are numbers
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  
  // Both are booleans
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return a === b ? 0 : a ? 1 : -1;
  }
  
  // Convert to strings for comparison
  const aStr = String(a);
  const bStr = String(b);
  
  // Try to parse as dates
  const aDate = new Date(aStr);
  const bDate = new Date(bStr);
  
  if (!isNaN(aDate.getTime()) && !isNaN(bDate.getTime())) {
    // Both are valid dates
    return aDate.getTime() - bDate.getTime();
  }
  
  // Try to parse as numbers (for string numbers like "123.45")
  const aNum = parseFloat(aStr);
  const bNum = parseFloat(bStr);
  
  if (!isNaN(aNum) && !isNaN(bNum)) {
    return aNum - bNum;
  }
  
  // Fall back to alphabetical comparison (case-insensitive)
  return aStr.toLowerCase().localeCompare(bStr.toLowerCase());
}

/**
 * Validate that sort columns exist in selected columns
 * 
 * @param sortRules - Array of sort rules
 * @param selectedColumns - Array of selected column names
 * @throws Error if sort column not in selected columns
 */
export function validateSortColumns(
  sortRules: SortRule[],
  selectedColumns: string[]
): void {
  for (const rule of sortRules) {
    if (!selectedColumns.includes(rule.column)) {
      throw new Error(
        `Sort column "${rule.column}" is not in selected columns. ` +
        `Available columns: ${selectedColumns.join(', ')}`
      );
    }
  }
}

/**
 * Format sort rules for display
 * 
 * @param sortRules - Array of sort rules
 * @returns Human-readable string
 */
export function formatSortRules(sortRules: SortRule[]): string {
  if (!sortRules || sortRules.length === 0) {
    return 'No sorting';
  }
  
  return sortRules
    .map(rule => `${rule.column} (${rule.order.toUpperCase()})`)
    .join(', ');
}