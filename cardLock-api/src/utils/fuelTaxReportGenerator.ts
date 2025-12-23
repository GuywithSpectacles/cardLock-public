// src/utils/fuelTaxReportGenerator.ts

import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { FuelTaxReportData } from './fuelTaxReportMapper.js';
import { logger } from '../config/logger.js';
import { Readable } from 'stream';

export type ViewFormatType = 'PDF' | 'CSV' | 'Excel' | 'Text';

export interface FuelTaxGeneratorOptions {
  reportData: FuelTaxReportData;
  viewFormat: ViewFormatType;
}

export class FuelTaxReportGenerator {
  /**
   * Generate fuel tax report in requested format
   */
  static async generateReport(
    options: FuelTaxGeneratorOptions
  ): Promise<Buffer | string> {
    const { reportData, viewFormat } = options;

    logger.info('Generating fuel tax report', {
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
    reportData: FuelTaxReportData
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          layout: 'landscape',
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
          logger.info('PDF fuel tax report generated successfully', {
            bufferSize: buffer.length,
          });
          resolve(buffer);
        });
        doc.on('error', reject);

        // Title
        doc
          .fontSize(20)
          .font('Helvetica-Bold')
          .text('Fuel Tax Report', { align: 'center' });

        doc.moveDown(0.5);

        // Metadata Section
        doc.fontSize(10).font('Helvetica');

        const metadata = [
          ['Carrier Name:', reportData.carrierName],
          [
            'Start Date:',
            reportData.startDate,
            'End Date:',
            reportData.endDate,
          ],
          ['Fuel Type:', reportData.fuelType],
          [
            'Carrier ID:',
            reportData.carrierId,
            'Contract Id:',
            reportData.contractId,
          ],
          ['State:', reportData.state],
          [
            'Total Records:',
            reportData.totalRecords.toString(),
            'Currency:',
            reportData.currency,
          ],
        ];

        metadata.forEach((row) => {
          const line = row.join(' ');
          doc.text(line);
        });

        doc.moveDown(1);

        // Table setup
        const tableTop = doc.y;
        const tableLeft = 50;
        const colWidths = [40, 120, 80, 40, 50, 55, 55, 45, 50, 55, 55, 60]; // Adjusted widths
        const rowHeight = 20;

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
            fontSize = 8,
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
            doc.text(text, x + 2, y + 5, {
              width: colWidths[i] - 4,
              align: i >= 7 ? 'right' : 'left', // Right-align numbers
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
          'Unit',
          'Location Name',
          'City',
          'State',
          'Invoice',
          'Post Date',
          'Tran Date',
          'PPU',
          'Volume',
          'Amount',
          'State Tax',
          'Federal Tax',
        ];

        let currentY = tableTop;
        drawRow(currentY, headers, {
          fontSize: 9,
          bold: true,
          fillColor: '#D3D3D3',
        });
        currentY += rowHeight;

        // Draw data rows grouped by state
        reportData.byState.forEach((stateData) => {
          stateData.transactions.forEach((row) => {
            // Check if we need a new page
            if (currentY > 500) {
              doc.addPage();
              currentY = 50;

              // Redraw headers on new page
              drawRow(currentY, headers, {
                fontSize: 9,
                bold: true,
                fillColor: '#D3D3D3',
              });
              currentY += rowHeight;
            }

            const rowData = [
              row.unit,
              row.locationName.substring(0, 20), // Truncate long names
              row.city,
              row.state,
              row.invoice,
              row.postDate,
              row.tranDate,
              `$${row.ppu.toFixed(2)}`,
              row.volume.toFixed(2),
              `$${row.amount.toFixed(2)}`,
              `$${row.stateTax.toFixed(2)}`,
              `$${row.federalTax.toFixed(2)}`,
            ];

            drawRow(currentY, rowData);
            currentY += rowHeight;
          });

          // State totals row
          if (currentY > 500) {
            doc.addPage();
            currentY = 50;
          }

          const stateTotalsData = [
            '',
            `${stateData.state} Totals:`,
            '',
            '',
            '',
            '',
            '',
            '',
            stateData.totals.volume.toFixed(2),
            `$${stateData.totals.amount.toFixed(2)}`,
            `$${stateData.totals.stateTax.toFixed(2)}`,
            `$${stateData.totals.federalTax.toFixed(2)}`,
          ];

          drawRow(currentY, stateTotalsData, {
            fontSize: 9,
            bold: true,
            fillColor: '#FFFF00',
          });
          currentY += rowHeight;
          currentY += 5; // Blank space
        });

        // Grand totals row
        if (currentY > 500) {
          doc.addPage();
          currentY = 50;
        }

        currentY += 10; // Extra space before grand totals

        const grandTotalsData = [
          '',
          '**PPU includes Federal Tax, and State Tax',
          '',
          '',
          '',
          '',
          'Totals:',
          '',
          reportData.grandTotals.volume.toFixed(2),
          `$${reportData.grandTotals.amount.toFixed(2)}`,
          `$${reportData.grandTotals.stateTax.toFixed(2)}`,
          `$${reportData.grandTotals.federalTax.toFixed(2)}`,
        ];

        drawRow(currentY, grandTotalsData, {
          fontSize: 10,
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
        logger.error('Failed to generate PDF fuel tax report', {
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
    reportData: FuelTaxReportData
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CardLock API';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('Fuel Tax Report', {
      properties: { tabColor: { argb: '0066CC' } },
    });

    // Header Section
    worksheet.mergeCells('A1:L1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'Fuel Tax Report';
    titleCell.font = { bold: true, size: 16 };
    titleCell.alignment = { horizontal: 'center' };

    // Metadata section
    worksheet.getCell('A2').value = 'Carrier Name:';
    worksheet.getCell('B2').value = reportData.carrierName;
    worksheet.getCell('A3').value = 'Start Date:';
    worksheet.getCell('B3').value = reportData.startDate;
    worksheet.getCell('D3').value = 'End Date:';
    worksheet.getCell('E3').value = reportData.endDate;
    worksheet.getCell('A4').value = 'Fuel Type:';
    worksheet.getCell('B4').value = reportData.fuelType;
    worksheet.getCell('A5').value = 'Carrier ID:';
    worksheet.getCell('B5').value = reportData.carrierId;
    worksheet.getCell('D5').value = 'Contract Id:';
    worksheet.getCell('E5').value = reportData.contractId;
    worksheet.getCell('A6').value = 'State:';
    worksheet.getCell('B6').value = reportData.state;
    worksheet.getCell('A7').value = 'Total Records:';
    worksheet.getCell('B7').value = reportData.totalRecords;
    worksheet.getCell('D7').value = 'Currency:';
    worksheet.getCell('E7').value = reportData.currency;

    // Make metadata bold
    ['A2', 'A3', 'D3', 'A4', 'A5', 'D5', 'A6', 'A7', 'D7'].forEach((cell) => {
      worksheet.getCell(cell).font = { bold: true };
    });

    let currentRow = 9;

    // Data headers
    const headers = [
      'Unit',
      'Location Name',
      'City',
      'State/Province',
      'Invoice',
      'Post Date',
      'Tran Date',
      'PPU',
      'Volume',
      'Amount',
      'State Tax',
      'Federal Tax',
    ];

    worksheet.getRow(currentRow).values = headers;
    worksheet.getRow(currentRow).font = { bold: true };
    worksheet.getRow(currentRow).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'D3D3D3' },
    };

    // Set column widths
    worksheet.columns = [
      { width: 12 }, // Unit
      { width: 25 }, // Location Name
      { width: 18 }, // City
      { width: 15 }, // State/Province
      { width: 12 }, // Invoice
      { width: 12 }, // Post Date
      { width: 12 }, // Tran Date
      { width: 10 }, // PPU
      { width: 12 }, // Volume
      { width: 12 }, // Amount
      { width: 12 }, // State Tax
      { width: 12 }, // Federal Tax
    ];

    currentRow++;

    // Add data grouped by state
    reportData.byState.forEach((stateData) => {
      // Add state transactions
      stateData.transactions.forEach((row) => {
        worksheet.getRow(currentRow).values = [
          row.unit,
          row.locationName,
          row.city,
          row.state,
          row.invoice,
          row.postDate,
          row.tranDate,
          row.ppu,
          row.volume,
          row.amount,
          row.stateTax,
          row.federalTax,
        ];

        // Format numbers
        worksheet.getCell(`H${currentRow}`).numFmt = '$#,##0.00'; // PPU
        worksheet.getCell(`I${currentRow}`).numFmt = '#,##0.00'; // Volume
        worksheet.getCell(`J${currentRow}`).numFmt = '$#,##0.00'; // Amount
        worksheet.getCell(`K${currentRow}`).numFmt = '$#,##0.00'; // State Tax
        worksheet.getCell(`L${currentRow}`).numFmt = '$#,##0.00'; // Federal Tax

        currentRow++;
      });

      // Add state totals row
      worksheet.getRow(currentRow).values = [
        '',
        `${stateData.state} Totals by State:`,
        '',
        '',
        '',
        '',
        '',
        '',
        stateData.totals.volume,
        stateData.totals.amount,
        stateData.totals.stateTax,
        stateData.totals.federalTax,
      ];

      worksheet.getRow(currentRow).font = { bold: true };
      worksheet.getRow(currentRow).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFF00' }, // Yellow
      };

      // Format totals
      worksheet.getCell(`I${currentRow}`).numFmt = '#,##0.00';
      worksheet.getCell(`J${currentRow}`).numFmt = '$#,##0.00';
      worksheet.getCell(`K${currentRow}`).numFmt = '$#,##0.00';
      worksheet.getCell(`L${currentRow}`).numFmt = '$#,##0.00';

      currentRow++;
      currentRow++; // Blank row between states
    });

    // Add grand totals row
    worksheet.getRow(currentRow).values = [
      '',
      '**PPU includes Federal Tax, and State Tax',
      '',
      '',
      '',
      '',
      'Totals:',
      '',
      reportData.grandTotals.volume,
      reportData.grandTotals.amount,
      reportData.grandTotals.stateTax,
      reportData.grandTotals.federalTax,
    ];

    worksheet.getRow(currentRow).font = { bold: true, size: 12 };
    worksheet.getRow(currentRow).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '90EE90' }, // Light green
    };

    // Format grand totals
    worksheet.getCell(`I${currentRow}`).numFmt = '#,##0.00';
    worksheet.getCell(`J${currentRow}`).numFmt = '$#,##0.00';
    worksheet.getCell(`K${currentRow}`).numFmt = '$#,##0.00';
    worksheet.getCell(`L${currentRow}`).numFmt = '$#,##0.00';

    // Add borders to all cells with data
    for (let row = 9; row <= currentRow; row++) {
      for (let col = 1; col <= 12; col++) {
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

    logger.info('Excel fuel tax report generated successfully', {
      bufferSize: buffer.length,
    });

    return Buffer.from(buffer);
  }

  /**
   * Generate CSV format
   */
  private static generateCSV(reportData: FuelTaxReportData): string {
    const lines: string[] = [];

    // Header
    lines.push('Fuel Tax Report');
    lines.push('');
    lines.push(`Carrier Name:,${reportData.carrierName}`);
    lines.push(
      `Start Date:,${reportData.startDate},End Date:,${reportData.endDate}`
    );
    lines.push(`Fuel Type:,${reportData.fuelType}`);
    lines.push(
      `Carrier ID:,${reportData.carrierId},Contract Id:,${reportData.contractId}`
    );
    lines.push(`State:,${reportData.state}`);
    lines.push(
      `Total Records:,${reportData.totalRecords},Currency:,${reportData.currency}`
    );
    lines.push('');

    // Column headers
    lines.push(
      'Unit,Location Name,City,State/Province,Invoice,Post Date,Tran Date,PPU,Volume,Amount,State Tax,Federal Tax'
    );

    // Data rows grouped by state
    reportData.byState.forEach((stateData) => {
      stateData.transactions.forEach((row) => {
        lines.push(
          [
            row.unit,
            `"${row.locationName}"`,
            row.city,
            row.state,
            row.invoice,
            row.postDate,
            row.tranDate,
            row.ppu.toFixed(2),
            row.volume.toFixed(2),
            row.amount.toFixed(2),
            row.stateTax.toFixed(2),
            row.federalTax.toFixed(2),
          ].join(',')
        );
      });

      // State totals
      lines.push(
        [
          '',
          `"${stateData.state} Totals by State:"`,
          '',
          '',
          '',
          '',
          '',
          '',
          stateData.totals.volume.toFixed(2),
          stateData.totals.amount.toFixed(2),
          stateData.totals.stateTax.toFixed(2),
          stateData.totals.federalTax.toFixed(2),
        ].join(',')
      );

      lines.push(''); // Blank line
    });

    // Grand totals
    lines.push(
      [
        '',
        '"**PPU includes Federal Tax, and State Tax"',
        '',
        '',
        '',
        '',
        'Totals:',
        '',
        reportData.grandTotals.volume.toFixed(2),
        reportData.grandTotals.amount.toFixed(2),
        reportData.grandTotals.stateTax.toFixed(2),
        reportData.grandTotals.federalTax.toFixed(2),
      ].join(',')
    );

    return lines.join('\n');
  }

  /**
   * Generate Text format
   */
  private static generateText(reportData: FuelTaxReportData): string {
    const lines: string[] = [];

    // Header
    lines.push('='.repeat(120));
    lines.push('FUEL TAX REPORT'.padStart(65));
    lines.push('='.repeat(120));
    lines.push('');
    lines.push(`Carrier Name: ${reportData.carrierName}`);
    lines.push(
      `Start Date: ${reportData.startDate}    End Date: ${reportData.endDate}`
    );
    lines.push(`Fuel Type: ${reportData.fuelType}`);
    lines.push(
      `Carrier ID: ${reportData.carrierId}    Contract Id: ${reportData.contractId}`
    );
    lines.push(`State: ${reportData.state}`);
    lines.push(
      `Total Records: ${reportData.totalRecords}    Currency: ${reportData.currency}`
    );
    lines.push('');
    lines.push('-'.repeat(120));

    // Column headers
    lines.push(
      [
        'Unit'.padEnd(10),
        'Location Name'.padEnd(25),
        'City'.padEnd(15),
        'State'.padEnd(6),
        'Invoice'.padEnd(10),
        'Post Date'.padEnd(12),
        'Tran Date'.padEnd(12),
        'PPU'.padStart(8),
        'Volume'.padStart(10),
        'Amount'.padStart(10),
        'State Tax'.padStart(10),
        'Federal Tax'.padStart(12),
      ].join(' ')
    );
    lines.push('-'.repeat(120));

    // Data rows grouped by state
    reportData.byState.forEach((stateData) => {
      stateData.transactions.forEach((row) => {
        lines.push(
          [
            row.unit.padEnd(10).substring(0, 10),
            row.locationName.padEnd(25).substring(0, 25),
            row.city.padEnd(15).substring(0, 15),
            row.state.padEnd(6),
            row.invoice.padEnd(10).substring(0, 10),
            row.postDate.padEnd(12),
            row.tranDate.padEnd(12),
            row.ppu.toFixed(2).padStart(8),
            row.volume.toFixed(2).padStart(10),
            row.amount.toFixed(2).padStart(10),
            row.stateTax.toFixed(2).padStart(10),
            row.federalTax.toFixed(2).padStart(12),
          ].join(' ')
        );
      });

      // State totals
      lines.push(
        [
          ''.padEnd(10),
          `${stateData.state} Totals by State:`.padEnd(25),
          ''.padEnd(15),
          ''.padEnd(6),
          ''.padEnd(10),
          ''.padEnd(12),
          ''.padEnd(12),
          ''.padStart(8),
          stateData.totals.volume.toFixed(2).padStart(10),
          stateData.totals.amount.toFixed(2).padStart(10),
          stateData.totals.stateTax.toFixed(2).padStart(10),
          stateData.totals.federalTax.toFixed(2).padStart(12),
        ].join(' ')
      );

      lines.push(''); // Blank line
    });

    lines.push('='.repeat(120));

    // Grand totals
    lines.push(
      [
        ''.padEnd(10),
        '**PPU includes Federal Tax, and State Tax'.padEnd(52),
        'Totals:'.padEnd(12),
        ''.padStart(8),
        reportData.grandTotals.volume.toFixed(2).padStart(10),
        reportData.grandTotals.amount.toFixed(2).padStart(10),
        reportData.grandTotals.stateTax.toFixed(2).padStart(10),
        reportData.grandTotals.federalTax.toFixed(2).padStart(12),
      ].join(' ')
    );

    lines.push('='.repeat(120));

    return lines.join('\n');
  }

  /**
   * Generate filename for report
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
   * Get content type for format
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
