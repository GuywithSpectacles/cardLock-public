// src/utils/dealerTransactionReportGenerator.ts

import ExcelJS from 'exceljs';
import { DealerTransactionRow } from './dealerTransactionMapper.js';
import { logger } from '../config/logger.js';

export type DealerViewFormatType = 'CSV' | 'Excel';

export interface DealerTransactionGeneratorOptions {
  reportData: DealerTransactionRow[];
  viewFormat: DealerViewFormatType;
}

export class DealerTransactionReportGenerator {
  /**
   * Generate Dealer Transaction report in requested format
   */
  static async generateReport(
    options: DealerTransactionGeneratorOptions
  ): Promise<Buffer | string> {
    const { reportData, viewFormat } = options;

    logger.info('Generating Dealer Transaction report', {
      format: viewFormat,
      totalRecords: reportData.length,
    });

    switch (viewFormat) {
      case 'Excel':
        return await this.generateExcel(reportData);
      case 'CSV':
        return this.generateCSV(reportData);
      default:
        throw new Error(`Unsupported view format: ${viewFormat}`);
    }
  }

  /**
   * Generate Excel format
   */
  private static async generateExcel(
    reportData: DealerTransactionRow[]
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CardLock API';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('Dealer Transaction Report', {
      properties: { tabColor: { argb: '0066CC' } },
    });

    // Define columns
    worksheet.columns = [
      { header: 'Card #', key: 'cardNumber', width: 20 },
      { header: 'Ticket Number', key: 'ticketNumber', width: 15 },
      { header: 'Unit', key: 'unit', width: 10 },
      { header: 'Product Code', key: 'productCode', width: 15 },
      { header: 'Contract ID', key: 'contractId', width: 12 },
      { header: 'Pos Date', key: 'posDate', width: 12 },
      { header: 'Odometer', key: 'odometer', width: 12 },
      { header: 'Address', key: 'address', width: 30 },
      { header: 'Quantity', key: 'quantity', width: 12 },
      { header: 'Base PPU', key: 'basePPU', width: 12 },
      { header: 'FET Rate', key: 'fetRate', width: 12 },
      { header: 'PFT Rate', key: 'pftRate', width: 12 },
      { header: 'Net PPU', key: 'netPPU', width: 12 },
      { header: 'Gst Hst Fnt', key: 'gstHstFnt', width: 12 },
      { header: 'Net Amount', key: 'netAmount', width: 12 },
      { header: 'Location Number', key: 'locationNumber', width: 15 },
      { header: 'Transaction Date', key: 'transactionDate', width: 15 },
      { header: 'City', key: 'city', width: 18 },
      { header: 'Province', key: 'province', width: 12 },
      { header: 'Account Number', key: 'accountNumber', width: 18 },
      { header: 'Customer Field', key: 'customerField', width: 25 },
      { header: 'MFT Rate', key: 'mftRate', width: 12 },
      { header: 'Carbon Tax rate', key: 'carbonTaxRate', width: 15 },
      { header: 'PST Amount', key: 'pstAmount', width: 12 },
      { header: 'Currency', key: 'currency', width: 10 },
      { header: 'Pos Time', key: 'posTime', width: 10 },
      { header: 'Policy', key: 'policy', width: 10 },
      { header: 'Policy Description', key: 'policyDescription', width: 20 },
    ];

    // Style headers
    worksheet.getRow(1).font = { bold: true, size: 11 };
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
    reportData.forEach((row) => {
      worksheet.addRow(row);
    });

    // Format number columns
    const numberColumns = [
      'quantity',
      'basePPU',
      'fetRate',
      'pftRate',
      'netPPU',
      'gstHstFnt',
      'netAmount',
      'mftRate',
      'carbonTaxRate',
      'pstAmount',
    ];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) {
        // Skip header
        row.eachCell((cell, colNumber) => {
          const column = worksheet.getColumn(colNumber);
          if (column.key && numberColumns.includes(column.key)) {
            cell.numFmt = column.key === 'quantity' ? '#,##0.00' : '$#,##0.0000';
          }

          // Add borders
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          };
        });
      }
    });

    // Freeze header row
    worksheet.views = [{ state: 'frozen', ySplit: 1 }];

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    const buffer = Buffer.from(arrayBuffer as ArrayBuffer);

    logger.info('Excel Dealer Transaction report generated successfully', {
      bufferSize: buffer.length,
    });

    return Buffer.from(buffer);
  }

  /**
   * Generate CSV format
   */
  private static generateCSV(reportData: DealerTransactionRow[]): string {
    const headers = [
      'Card #',
      'Ticket Number',
      'Unit',
      'Product Code',
      'Contract ID',
      'Pos Date',
      'Odometer',
      'Address',
      'Quantity',
      'Base PPU',
      'FET Rate',
      'PFT Rate',
      'Net PPU',
      'Gst Hst Fnt',
      'Net Amount',
      'Location Number',
      'Transaction Date',
      'City',
      'Province',
      'Account Number',
      'Customer Field',
      'MFT Rate',
      'Carbon Tax rate',
      'PST Amount',
      'Currency',
      'Pos Time',
      'Policy',
      'Policy Description',
    ].join(',');

    const rows = reportData.map((row) =>
      [
        row.cardNumber,
        row.ticketNumber,
        row.unit,
        row.productCode,
        row.contractId,
        row.posDate,
        row.odometer,
        `"${row.address}"`, // Escape quotes for addresses with commas
        row.quantity.toFixed(2),
        row.basePPU.toFixed(4),
        row.fetRate.toFixed(4),
        row.pftRate.toFixed(4),
        row.netPPU.toFixed(4),
        row.gstHstFnt.toFixed(2),
        row.netAmount.toFixed(2),
        row.locationNumber,
        row.transactionDate,
        row.city,
        row.province,
        row.accountNumber,
        `"${row.customerField}"`,
        row.mftRate.toFixed(4),
        row.carbonTaxRate.toFixed(4),
        row.pstAmount.toFixed(2),
        row.currency,
        row.posTime,
        row.policy,
        `"${row.policyDescription}"`,
      ].join(',')
    );

    return `${headers}\n${rows.join('\n')}`;
  }

  /**
   * Generate filename for report
   */
  static generateFilename(
    reportName: string,
    startDate: string,
    endDate: string,
    format: DealerViewFormatType
  ): string {
    const sanitizedName = reportName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const timestamp = new Date().toISOString().split('T')[0];

    const extension = format === 'Excel' ? 'xlsx' : 'csv';

    return `${sanitizedName}_${startDate}_${endDate}_${timestamp}.${extension}`;
  }

  /**
   * Get content type for format
   */
  static getContentType(format: DealerViewFormatType): string {
    switch (format) {
      case 'Excel':
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'CSV':
        return 'text/csv';
      default:
        return 'application/octet-stream';
    }
  }
}