// src/utils/rejectTransactionGenerator.ts

import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { RejectTransactionReportData } from './rejectTransactionMapper.js';
import { logger } from '../config/logger.js';

export type ViewFormatType = 'PDF' | 'CSV' | 'Excel' | 'Text';

export interface RejectTransactionGeneratorOptions {
  reportData: RejectTransactionReportData;
  viewFormat: ViewFormatType;
}

export class RejectTransactionGenerator {
  /**
   * Generate report in requested format
   */
  static async generateReport(
    options: RejectTransactionGeneratorOptions
  ): Promise<Buffer | string> {
    const { reportData, viewFormat } = options;

    logger.info('Generating Reject Transaction report', {
      format: viewFormat,
      totalRecords: reportData.totalRecords,
    });

    switch (viewFormat) {
      case 'Excel':
        return await this.generateExcel(reportData);
      case 'CSV':
        return this.generateCSV(reportData);
      case 'Text':
        return this.generateText(reportData);
      case 'PDF':
        return await this.generatePDF(reportData);
      default:
        throw new Error(`Unsupported view format: ${viewFormat}`);
    }
  }

  /**
   * Generate Excel format
   */
  private static async generateExcel(
    reportData: RejectTransactionReportData
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CardLock API';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('Reject Transaction Report', {
      properties: { tabColor: { argb: 'FF0000' } }, // Red for rejects
    });

    // Header Section
    worksheet.mergeCells('A1:N1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'Reject Transaction Report';
    titleCell.font = { bold: true, size: 16 };
    titleCell.alignment = { horizontal: 'center' };

    // Metadata
    worksheet.getCell('A2').value = 'Carrier Name:';
    worksheet.getCell('B2').value = reportData.carrierName;
    worksheet.getCell('F2').value = 'Carrier ID:';
    worksheet.getCell('G2').value = reportData.carrierId;
    
    worksheet.getCell('A3').value = 'Start Date:';
    worksheet.getCell('B3').value = reportData.startDate;
    worksheet.getCell('D3').value = 'End Date:';
    worksheet.getCell('E3').value = reportData.endDate;
    
    worksheet.getCell('A4').value = 'Total Records:';
    worksheet.getCell('B4').value = reportData.totalRecords;

    // Make metadata bold
    ['A2', 'F2', 'A3', 'D3', 'A4'].forEach((cell) => {
      worksheet.getCell(cell).font = { bold: true };
    });

    let currentRow = 6;

    // Headers
    const headers = [
      'Date Time',
      'Card Number',
      'Invoice',
      'Location ID',
      'Location Name',
      'Location City',
      'State/Province',
      'Error Code',
      'Error Description',
      'Unit',
      'Driver ID',
      'Driver Name',
      'Policy',
      'Policy Name',
    ];

    worksheet.getRow(currentRow).values = headers;
    worksheet.getRow(currentRow).font = { bold: true, size: 10 };
    worksheet.getRow(currentRow).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF6B6B' }, // Light red header
    };
    worksheet.getRow(currentRow).font = { bold: true, color: { argb: 'FFFFFF' } };

    // Column widths
    worksheet.columns = [
      { width: 18 }, // Date Time
      { width: 20 }, // Card Number
      { width: 10 }, // Invoice
      { width: 12 }, // Location ID
      { width: 25 }, // Location Name
      { width: 18 }, // Location City
      { width: 12 }, // State/Province
      { width: 10 }, // Error Code
      { width: 35 }, // Error Description
      { width: 12 }, // Unit
      { width: 15 }, // Driver ID
      { width: 20 }, // Driver Name
      { width: 8 },  // Policy
      { width: 25 }, // Policy Name
    ];

    currentRow++;

    // Data rows
    reportData.rejects.forEach((reject) => {
      worksheet.getRow(currentRow).values = [
        reject.dateTime,
        reject.cardNumber,
        reject.invoice,
        reject.locationId,
        reject.locationName,
        reject.locationCity,
        reject.state,
        reject.errorCode,
        reject.errorDescription,
        reject.unit,
        reject.driverId,
        reject.driverName,
        reject.policy || '',
        reject.policyName,
      ];
      currentRow++;
    });

    // Add borders
    for (let row = 6; row < currentRow; row++) {
      for (let col = 1; col <= 14; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      }
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    const buffer = Buffer.from(arrayBuffer as ArrayBuffer);

    logger.info('Excel Reject Transaction report generated', {
      bufferSize: buffer.length,
    });

    return buffer;
  }

  /**
   * Generate PDF format
   */
  private static async generatePDF(
    reportData: RejectTransactionReportData
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          layout: 'landscape',
          margins: { top: 30, bottom: 30, left: 20, right: 20 },
        });

        const chunks: Buffer[] = [];

        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => {
          const buffer = Buffer.concat(chunks);
          logger.info('PDF Reject Transaction report generated', {
            bufferSize: buffer.length,
          });
          resolve(buffer);
        });
        doc.on('error', reject);

        // Title
        doc.fontSize(14).font('Helvetica-Bold').text('Reject Transaction Report', {
          align: 'center',
        });
        doc.moveDown(0.3);

        // Metadata
        doc.fontSize(8).font('Helvetica');
        doc.text(`Carrier Name: ${reportData.carrierName}    Carrier ID: ${reportData.carrierId}`);
        doc.text(`Start Date: ${reportData.startDate}    End Date: ${reportData.endDate}`);
        doc.text(`Total Records: ${reportData.totalRecords}`);
        doc.moveDown(0.5);

        // Table (simplified for PDF width constraints)
        const tableTop = doc.y;
        const colWidths = [40, 50, 25, 25, 80, 50, 25, 25, 120, 35, 40, 60, 25, 70];
        const rowHeight = 14;

        const drawRow = (y: number, data: string[], options: any = {}) => {
          const { fontSize = 6, fillColor, bold = false } = options;

          if (fillColor) {
            doc.rect(20, y, colWidths.reduce((a, b) => a + b, 0), rowHeight).fill(fillColor);
          }

          doc.fontSize(fontSize).font(bold ? 'Helvetica-Bold' : 'Helvetica').fillColor('#000000');

          let x = 20;
          data.forEach((text, i) => {
            doc.text(text, x + 2, y + 3, {
              width: colWidths[i] - 4,
              align: 'left',
              ellipsis: true,
            });
            x += colWidths[i];
          });

          // Borders
          doc.strokeColor('#000000').lineWidth(0.5);
          let borderX = 20;
          colWidths.forEach((width) => {
            doc.moveTo(borderX, y).lineTo(borderX, y + rowHeight).stroke();
            borderX += width;
          });
          doc.moveTo(borderX, y).lineTo(borderX, y + rowHeight).stroke();
          doc.moveTo(20, y).lineTo(20 + colWidths.reduce((a, b) => a + b, 0), y).stroke();
          doc.moveTo(20, y + rowHeight).lineTo(20 + colWidths.reduce((a, b) => a + b, 0), y + rowHeight).stroke();
        };

        // Headers
        const headers = [
          'Date/Time', 'Card#', 'Inv', 'Loc', 'Location', 'City', 'ST',
          'Err', 'Error Description', 'Unit', 'Driver ID', 'Driver', 'Pol', 'Policy'
        ];

        let currentY = tableTop;
        drawRow(currentY, headers, { fontSize: 6, bold: true, fillColor: '#FF6B6B' });
        currentY += rowHeight;

        // Data rows
        reportData.rejects.forEach((reject) => {
          if (currentY > 520) {
            doc.addPage();
            currentY = 50;
            drawRow(currentY, headers, { fontSize: 6, bold: true, fillColor: '#FF6B6B' });
            currentY += rowHeight;
          }

          const rowData = [
            reject.dateTime.substring(0, 16),
            reject.cardNumber.substring(reject.cardNumber.length - 10),
            reject.invoice,
            reject.locationId,
            reject.locationName.substring(0, 20),
            reject.locationCity.substring(0, 12),
            reject.state,
            reject.errorCode.toString(),
            reject.errorDescription.substring(0, 30),
            reject.unit.substring(0, 8),
            reject.driverId.substring(0, 10),
            reject.driverName.substring(0, 15),
            reject.policy ? reject.policy.toString() : '',
            reject.policyName.substring(0, 18),
          ];

          drawRow(currentY, rowData, { fontSize: 5 });
          currentY += rowHeight;
        });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Generate CSV format
   */
  private static generateCSV(reportData: RejectTransactionReportData): string {
    const lines: string[] = [];

    // Header
    lines.push('Reject Transaction Report');
    lines.push('');
    lines.push(`Carrier Name:,${reportData.carrierName},Carrier ID:,${reportData.carrierId}`);
    lines.push(`Start Date:,${reportData.startDate},End Date:,${reportData.endDate}`);
    lines.push(`Total Records:,${reportData.totalRecords}`);
    lines.push('');

    // Column headers
    lines.push(
      'Date Time,Card Number,Invoice,Location ID,Location Name,Location City,State/Province,Error Code,Error Description,Unit,Driver ID,Driver Name,Policy,Policy Name'
    );

    // Data rows
    reportData.rejects.forEach((reject) => {
      lines.push(
        [
          reject.dateTime,
          reject.cardNumber,
          reject.invoice,
          reject.locationId,
          `"${reject.locationName}"`,
          reject.locationCity,
          reject.state,
          reject.errorCode,
          `"${reject.errorDescription}"`,
          reject.unit,
          reject.driverId,
          `"${reject.driverName}"`,
          reject.policy || '',
          `"${reject.policyName}"`,
        ].join(',')
      );
    });

    return lines.join('\n');
  }

  /**
   * Generate Text format
   */
  private static generateText(reportData: RejectTransactionReportData): string {
    const lines: string[] = [];
    const width = 140;

    lines.push('='.repeat(width));
    lines.push('REJECT TRANSACTION REPORT'.padStart(width / 2 + 12));
    lines.push('='.repeat(width));
    lines.push('');
    lines.push(`Carrier Name: ${reportData.carrierName}    Carrier ID: ${reportData.carrierId}`);
    lines.push(`Start Date: ${reportData.startDate}    End Date: ${reportData.endDate}`);
    lines.push(`Total Records: ${reportData.totalRecords}`);
    lines.push('');
    lines.push('-'.repeat(width));

    // Headers
    lines.push(
      'Date/Time        Card#              Inv   Location           City           ST  Err  Error Description          Unit      Driver'
    );
    lines.push('-'.repeat(width));

    // Data rows
    reportData.rejects.forEach((reject) => {
      lines.push(
        [
          reject.dateTime.substring(0, 16).padEnd(17),
          reject.cardNumber.substring(reject.cardNumber.length - 12).padEnd(19),
          reject.invoice.padEnd(6),
          reject.locationName.substring(0, 18).padEnd(19),
          reject.locationCity.substring(0, 14).padEnd(15),
          reject.state.padEnd(4),
          reject.errorCode.toString().padStart(3),
          reject.errorDescription.substring(0, 26).padEnd(27),
          reject.unit.substring(0, 10).padEnd(10),
          reject.driverName.substring(0, 15),
        ].join(' ')
      );
    });

    lines.push('='.repeat(width));

    return lines.join('\n');
  }

  /**
   * Generate filename
   */
  static generateFilename(
    reportName: string,
    startDate: string,
    endDate: string,
    format: ViewFormatType
  ): string {
    const sanitizedName = reportName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const timestamp = new Date().toISOString().split('T')[0];
    const extension = format === 'Excel' ? 'xlsx' : format.toLowerCase();
    return `${sanitizedName}_${startDate}_${endDate}_${timestamp}.${extension}`;
  }

  /**
   * Get content type
   */
  static getContentType(format: ViewFormatType): string {
    switch (format) {
      case 'Excel':
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'CSV':
        return 'text/csv';
      case 'Text':
        return 'text/plain';
      case 'PDF':
        return 'application/pdf';
      default:
        return 'application/octet-stream';
    }
  }
}