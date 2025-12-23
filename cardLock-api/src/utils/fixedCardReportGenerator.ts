// src/utils/fixedCardReportGenerator.ts

import { FixedCardRow } from './fixedCardMapper.js';
import { logger } from '../config/logger.js';

export interface FixedCardGeneratorOptions {
  reportData: FixedCardRow[];
}

export class FixedCardReportGenerator {
  /**
   * Generate Fixed Card report in CSV format
   */
  static async generateReport(
    options: FixedCardGeneratorOptions
  ): Promise<string> {
    const { reportData } = options;

    logger.info('Generating Fixed Card CSV report', {
      totalRecords: reportData.length,
    });

    return this.generateCSV(reportData);
  }

  /**
   * Generate CSV format
   */
  private static generateCSV(reportData: FixedCardRow[]): string {
    if (reportData.length === 0) {
      return 'Card #\n';
    }

    // Get headers from first row
    const headers = Object.keys(reportData[0]);
    const headerRow = headers.join(',');

    // Generate data rows
    const dataRows = reportData.map((row) => {
      return headers
        .map((header) => {
          const value = (row as any)[header];
          
          // Handle different data types
          if (value === null || value === undefined) {
            return '';
          }
          
          if (typeof value === 'string') {
            // Escape quotes and wrap in quotes if contains comma, newline, or quote
            if (value.includes(',') || value.includes('\n') || value.includes('"')) {
              return `"${value.replace(/"/g, '""')}"`;
            }
            return value;
          }
          
          if (typeof value === 'number') {
            return value.toString();
          }
          
          return String(value);
        })
        .join(',');
    });

    const csv = `${headerRow}\n${dataRows.join('\n')}`;

    logger.info('Fixed Card CSV report generated successfully', {
      size: csv.length,
    });

    return csv;
  }

  /**
   * Generate filename for report
   */
  static generateFilename(
    reportName: string,
    createdSince: string
  ): string {
    const sanitizedName = reportName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const timestamp = new Date().toISOString().split('T')[0];
    const sanitizedDate = createdSince.split('T')[0];

    return `${sanitizedName}_since_${sanitizedDate}_${timestamp}.csv`;
  }

  /**
   * Get content type for CSV format
   */
  static getContentType(): string {
    return 'text/csv';
  }
}