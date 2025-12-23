// src/utils/stateProvinceVolumeReportGenerator.ts

import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { StateProvinceVolumeReportData } from './stateProvinceVolumeMapper.js';
import { logger } from '../config/logger.js';

export type StateProvinceViewFormatType = 'CSV' | 'Excel' | 'PDF' | 'Text';

export interface StateProvinceVolumeGeneratorOptions {
  reportData: StateProvinceVolumeReportData;
  viewFormat: StateProvinceViewFormatType;
}

export class StateProvinceVolumeReportGenerator {
  /**
   * Generate State/Province Volume report in requested format
   */
  static async generateReport(
    options: StateProvinceVolumeGeneratorOptions
  ): Promise<Buffer | string> {
    const { reportData, viewFormat } = options;

    logger.info('Generating State/Province Volume report', {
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
   * Generate PDF format
   */
  private static async generatePDF(
    reportData: StateProvinceVolumeReportData
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          layout: 'portrait',
          margins: {
            top: 50,
            bottom: 50,
            left: 50,
            right: 50,
          },
        });

        const chunks: Buffer[] = [];

        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => {
          const buffer = Buffer.concat(chunks);
          logger.info('PDF State/Province Volume report generated successfully', {
            bufferSize: buffer.length,
          });
          resolve(buffer);
        });
        doc.on('error', reject);

        // Title
        doc
          .fontSize(20)
          .font('Helvetica-Bold')
          .text('State/Province Volume Summary Report', { align: 'center' });

        doc.moveDown(0.5);

        // Metadata Section
        doc.fontSize(10).font('Helvetica');

        const metadata = [
          ['Carrier:', reportData.carrier],
          ['Contract Id:', reportData.contractId.toString()],
          ['Carrier Id:', reportData.carrierId],
          ['Start Date:', reportData.startDate, 'End Date:', reportData.endDate],
          ['Fuel Type:', reportData.fuelType],
          ['Total Records:', reportData.totalRecords.toString()],
          ['Generated:', new Date().toLocaleString()],
        ];

        metadata.forEach((row) => {
          const line = row.join(' ');
          doc.text(line);
        });

        doc.moveDown(1);

        // Table setup
        const tableTop = doc.y;
        const tableLeft = 50;
        const colWidths = [120, 120, 120, 150]; // State/Province, Volume, Amount, Currency/Unit
        const rowHeight = 25;

        // Helper function to draw a row
        const drawRow = (
          y: number,
          data: string[],
          options: {
            fontSize?: number;
            font?: string;
            fillColor?: string;
            bold?: boolean;
          } = {}
        ) => {
          const {
            fontSize = 10,
            font = 'Helvetica',
            fillColor,
            bold = false,
          } = options;

          // Draw background
          if (fillColor) {
            doc
              .rect(
                tableLeft,
                y,
                colWidths.reduce((a, b) => a + b, 0),
                rowHeight
              )
              .fill(fillColor);
          }

          // Draw text
          doc
            .fontSize(fontSize)
            .font(bold ? 'Helvetica-Bold' : font)
            .fillColor('#000000');

          let x = tableLeft;
          data.forEach((text, i) => {
            doc.text(text, x + 5, y + 7, {
              width: colWidths[i] - 10,
              align: i >= 1 ? 'right' : 'left', // Right-align numbers
              ellipsis: true,
            });
            x += colWidths[i];
          });

          // Draw borders
          doc.strokeColor('#000000').lineWidth(0.5);
          let borderX = tableLeft;
          colWidths.forEach((width) => {
            doc
              .moveTo(borderX, y)
              .lineTo(borderX, y + rowHeight)
              .stroke();
            borderX += width;
          });
          doc
            .moveTo(borderX, y)
            .lineTo(borderX, y + rowHeight)
            .stroke();
          doc
            .moveTo(tableLeft, y)
            .lineTo(tableLeft + colWidths.reduce((a, b) => a + b, 0), y)
            .stroke();
          doc
            .moveTo(tableLeft, y + rowHeight)
            .lineTo(
              tableLeft + colWidths.reduce((a, b) => a + b, 0),
              y + rowHeight
            )
            .stroke();
        };

        // Draw table headers
        const headers = [
          'State/Province',
          'Volume',
          'Amount',
          'Currency/Unit Measure',
        ];

        let currentY = tableTop;
        drawRow(currentY, headers, {
          fontSize: 11,
          bold: true,
          fillColor: '#0066CC',
        });
        currentY += rowHeight;

        // Draw data rows
        reportData.byStateProvince.forEach((row) => {
          // Check if we need a new page
          if (currentY > 700) {
            doc.addPage();
            currentY = 50;

            // Redraw headers on new page
            drawRow(currentY, headers, {
              fontSize: 11,
              bold: true,
              fillColor: '#0066CC',
            });
            currentY += rowHeight;
          }

          const rowData = [
            row.stateProvince,
            row.volume.toFixed(2),
            `${row.amount.toFixed(2)}`,
            `${row.currency}/${row.unitMeasure}`,
          ];

          drawRow(currentY, rowData);
          currentY += rowHeight;
        });

        // Grand totals row
        if (currentY > 700) {
          doc.addPage();
          currentY = 50;
        }

        currentY += 10; // Extra space before grand totals

        const grandTotalsData = [
          'Total:',
          reportData.totals.volume.toFixed(2),
          `${reportData.totals.amount.toFixed(2)}`,
          '',
        ];

        drawRow(currentY, grandTotalsData, {
          fontSize: 12,
          bold: true,
          fillColor: '#90EE90',
        });

        // Footer
        doc
          .fontSize(8)
          .text(
            `Generated on ${new Date().toLocaleString()}`,
            50,
            doc.page.height - 30,
            { align: 'center' }
          );

        doc.end();
      } catch (error) {
        logger.error('Failed to generate PDF State/Province Volume report', {
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        reject(error);
      }
    });
  }

  /**
   * Generate Excel format
   */
  private static async generateExcel(
    reportData: StateProvinceVolumeReportData
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CardLock API';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('State Province Volume', {
      properties: { tabColor: { argb: '0066CC' } },
    });

    // Add report header information
    worksheet.addRow(['State/Province Volume Summary Report']);
    worksheet.addRow([]);
    worksheet.addRow(['Carrier:', reportData.carrier]);
    worksheet.addRow(['Contract Id:', reportData.contractId]);
    worksheet.addRow(['Carrier Id:', reportData.carrierId]);
    worksheet.addRow(['Start Date:', reportData.startDate]);
    worksheet.addRow(['End Date:', reportData.endDate]);
    worksheet.addRow(['Fuel Type:', reportData.fuelType]);
    worksheet.addRow(['Total Records:', reportData.totalRecords]);
    worksheet.addRow(['Generated:', new Date().toLocaleString()]);
    worksheet.addRow([]);

    // Style header section
    worksheet.getCell('A1').font = { bold: true, size: 14 };
    for (let i = 3; i <= 10; i++) {
      worksheet.getCell(`A${i}`).font = { bold: true };
    }

    // Add column headers
    const headerRow = worksheet.addRow([
      'State/Province',
      'Volume',
      'Amount',
      'Currency/Unit Measure',
    ]);

    headerRow.font = { bold: true, size: 11 };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '0066CC' },
    };
    headerRow.font = { bold: true, color: { argb: 'FFFFFF' } };
    headerRow.alignment = {
      vertical: 'middle',
      horizontal: 'center',
    };

    // Add data rows
    reportData.byStateProvince.forEach((row) => {
      worksheet.addRow([
        row.stateProvince,
        row.volume,
        row.amount,
        `${row.currency}/${row.unitMeasure}`,
      ]);
    });

    // Add totals row
    const totalRow = worksheet.addRow([
      'Total:',
      reportData.totals.volume,
      reportData.totals.amount,
      '',
    ]);
    totalRow.font = { bold: true };

    // Format number columns
    worksheet.getColumn(2).numFmt = '#,##0.00';
    worksheet.getColumn(3).numFmt = '#,##0.00';

    // Set column widths
    worksheet.getColumn(1).width = 20;
    worksheet.getColumn(2).width = 15;
    worksheet.getColumn(3).width = 15;
    worksheet.getColumn(4).width = 25;

    // Add borders to data section
    const startRow = 12;
    const endRow = startRow + reportData.byStateProvince.length;

    for (let row = startRow; row <= endRow + 1; row++) {
      for (let col = 1; col <= 4; col++) {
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

    logger.info('Excel State/Province Volume report generated successfully', {
      bufferSize: buffer.length,
    });

    return Buffer.from(buffer);
  }

  /**
   * Generate CSV format
   */
  private static generateCSV(reportData: StateProvinceVolumeReportData): string {
    const lines: string[] = [];

    // Header information
    lines.push('State/Province Volume Summary Report');
    lines.push('');
    lines.push(`Carrier:,${reportData.carrier}`);
    lines.push(`Contract Id:,${reportData.contractId}`);
    lines.push(`Carrier Id:,${reportData.carrierId}`);
    lines.push(`Start Date:,${reportData.startDate}`);
    lines.push(`End Date:,${reportData.endDate}`);
    lines.push(`Fuel Type:,${reportData.fuelType}`);
    lines.push(`Total Records:,${reportData.totalRecords}`);
    lines.push(`Generated:,${new Date().toLocaleString()}`);
    lines.push('');

    // Column headers
    lines.push('State/Province,Volume,Amount,Currency/Unit Measure');

    // Data rows
    reportData.byStateProvince.forEach((row) => {
      lines.push(
        `${row.stateProvince},${row.volume.toFixed(2)},${row.amount.toFixed(2)},${row.currency}/${row.unitMeasure}`
      );
    });

    // Totals
    lines.push(
      `Total:,${reportData.totals.volume.toFixed(2)},${reportData.totals.amount.toFixed(2)},`
    );

    return lines.join('\n');
  }

  /**
   * Generate Text format
   */
  private static generateText(reportData: StateProvinceVolumeReportData): string {
    const lines: string[] = [];

    // Header
    lines.push('State/Province Volume Summary Report');
    lines.push('='.repeat(80));
    lines.push('');
    lines.push(`Carrier:        ${reportData.carrier}`);
    lines.push(`Contract Id:    ${reportData.contractId}`);
    lines.push(`Carrier Id:     ${reportData.carrierId}`);
    lines.push(`Start Date:     ${reportData.startDate}`);
    lines.push(`End Date:       ${reportData.endDate}`);
    lines.push(`Fuel Type:      ${reportData.fuelType}`);
    lines.push(`Total Records:  ${reportData.totalRecords}`);
    lines.push(`Generated:      ${new Date().toLocaleString()}`);
    lines.push('');
    lines.push('='.repeat(80));
    lines.push('');

    // Column headers
    lines.push(
      `${'State/Province'.padEnd(20)}${'Volume'.padStart(15)}${'Amount'.padStart(15)}  Currency/Unit`
    );
    lines.push('-'.repeat(80));

    // Data rows
    reportData.byStateProvince.forEach((row) => {
      lines.push(
        `${row.stateProvince.padEnd(20)}${row.volume.toFixed(2).padStart(15)}${row.amount.toFixed(2).padStart(15)}  ${row.currency}/${row.unitMeasure}`
      );
    });

    // Totals
    lines.push('-'.repeat(80));
    lines.push(
      `${'Total:'.padEnd(20)}${reportData.totals.volume.toFixed(2).padStart(15)}${reportData.totals.amount.toFixed(2).padStart(15)}`
    );

    return lines.join('\n');
  }

  /**
   * Generate filename for report
   */
  static generateFilename(
    reportName: string,
    startDate: string,
    endDate: string,
    format: StateProvinceViewFormatType
  ): string {
    const sanitizedName = reportName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const timestamp = new Date().toISOString().split('T')[0];

    const extensionMap: Record<StateProvinceViewFormatType, string> = {
      Excel: 'xlsx',
      CSV: 'csv',
      Text: 'txt',
      PDF: 'pdf',
    };

    const extension = extensionMap[format];

    return `${sanitizedName}_${startDate}_${endDate}_${timestamp}.${extension}`;
  }

  /**
   * Get content type for format
   */
  static getContentType(format: StateProvinceViewFormatType): string {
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