// src/services/reportService/excelGenerator.ts

import ExcelJS from 'exceljs';
import { Transaction } from '../services/soapService/reports/getMCTransExtLocV2/getMCTransExtLocV2.soap.interface.js';
import {
  transformWithSelectedColumns,
  DEFAULT_COLUMNS,
} from './columnMapper.js';
import { logger } from '../config/logger.js';

export interface ExcelGeneratorOptions {
  reportName: string;
  transactions: Transaction[];
  columns?: string[];
  startDate: string;
  endDate: string;
  sortedData?: Record<string, any>[];
}

export class ExcelGenerator {
  /**
   * Generate Excel file from transactions
   */
  static async generateExcelBuffer(
    options: ExcelGeneratorOptions
  ): Promise<Buffer> {
    try {
      const { reportName, transactions, columns, startDate, endDate } = options;

      logger.info('Generating Excel report', {
        reportName,
        transactionCount: transactions.length,
        columnCount: columns?.length || DEFAULT_COLUMNS.length,
      });

      // Create workbook
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'CardLock API';
      workbook.created = new Date();

      // Add worksheet
      const worksheet = workbook.addWorksheet('Transactions', {
        properties: { tabColor: { argb: '0066CC' } },
      });

      // Transform transactions with selected columns
      const columnsToUse =
        columns && columns.length > 0 ? columns : DEFAULT_COLUMNS;
      const data = transformWithSelectedColumns(transactions, columnsToUse);

      // Add headers
      worksheet.columns = columnsToUse.map((col) => ({
        header: col,
        key: col,
        width: this.getColumnWidth(col),
      }));

      // Style headers
      worksheet.getRow(1).font = { bold: true, size: 12 };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '0066CC' },
      };
      worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFF' } };
      worksheet.getRow(1).alignment = {
        vertical: 'middle',
        horizontal: 'center',
      };

      // Add data rows
      data.forEach((row) => {
        worksheet.addRow(row);
      });

      // Add borders to all cells
      worksheet.eachRow((row, rowNumber) => {
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          };
        });
      });

      // Format number columns
      this.formatNumberColumns(worksheet, columnsToUse);

      // Add summary sheet
      this.addSummarySheet(workbook, {
        reportName,
        startDate,
        endDate,
        totalTransactions: transactions.length,
        totalAmount: transactions.reduce((sum, t) => sum + t.fundedTotal, 0),
      });

      // Freeze header row
      worksheet.views = [{ state: 'frozen', ySplit: 1 }];

      // Generate buffer
      const arrayBuffer = await workbook.xlsx.writeBuffer();
      const buffer = Buffer.from(arrayBuffer as ArrayBuffer);

      logger.info('Excel report generated successfully', {
        reportName,
        bufferSize: buffer.length,
      });

      return Buffer.from(buffer);
    } catch (error) {
      logger.error('Failed to generate Excel report', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get optimal column width based on column name
   */
  private static getColumnWidth(columnName: string): number {
    // Default widths for common columns
    const widthMap: Record<string, number> = {
      'Transaction ID': 15,
      'Card Number': 18,
      'Driver Name': 20,
      Unit: 12,
      'Location Name': 25,
      'Location City': 18,
      'Transaction Date': 15,
      'Transaction Time': 15,
      Amount: 12,
      Quantity: 10,
      'Price Per Unit': 14,
    };

    return widthMap[columnName] || 15;
  }

  /**
   * Format number columns with proper number format
   */
  private static formatNumberColumns(
    worksheet: ExcelJS.Worksheet,
    columns: string[]
  ): void {
    const numberColumns = columns.filter(
      (col) =>
        col.toLowerCase().includes('amount') ||
        col.toLowerCase().includes('price') ||
        col.toLowerCase().includes('quantity') ||
        col.toLowerCase().includes('total') ||
        col.toLowerCase().includes('ppu')
    );

    numberColumns.forEach((colName) => {
      const colIndex = columns.indexOf(colName) + 1;
      const column = worksheet.getColumn(colIndex);

      column.eachCell((cell, rowNumber) => {
        if (rowNumber > 1) {
          // Skip header
          if (colName.toLowerCase().includes('quantity')) {
            cell.numFmt = '#,##0.00';
          } else {
            cell.numFmt = '$#,##0.00';
          }
        }
      });
    });
  }

  /**
   * Add summary sheet with report metadata
   */
  private static addSummarySheet(
    workbook: ExcelJS.Workbook,
    summary: {
      reportName: string;
      startDate: string;
      endDate: string;
      totalTransactions: number;
      totalAmount: number;
    }
  ): void {
    const summarySheet = workbook.addWorksheet('Summary');

    summarySheet.addRow(['Report Summary']);
    summarySheet.addRow([]);
    summarySheet.addRow(['Report Name:', summary.reportName]);
    summarySheet.addRow(['Start Date:', summary.startDate]);
    summarySheet.addRow(['End Date:', summary.endDate]);
    summarySheet.addRow(['Total Transactions:', summary.totalTransactions]);
    summarySheet.addRow([
      'Total Amount:',
      `$${summary.totalAmount.toFixed(2)}`,
    ]);
    summarySheet.addRow(['Generated At:', new Date().toISOString()]);

    // Style summary
    summarySheet.getRow(1).font = { bold: true, size: 14 };
    summarySheet.getColumn(1).width = 20;
    summarySheet.getColumn(2).width = 30;
  }

  /**
   * Generate filename for report
   */
  static generateFilename(
    reportName: string,
    startDate: string,
    endDate: string
  ): string {
    const sanitizedName = reportName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const timestamp = new Date().toISOString().split('T')[0];
    return `${sanitizedName}_${startDate}_${endDate}_${timestamp}.xlsx`;
  }
}
