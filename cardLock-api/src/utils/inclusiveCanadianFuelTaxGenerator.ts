// src/utils/inclusiveCanadianFuelTaxGenerator.ts

import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { InclusiveCanadianFuelTaxReportData } from './inclusiveCanadianFuelTaxMapper.js';
import { logger } from '../config/logger.js';

export type ViewFormatType = 'PDF' | 'CSV' | 'Excel' | 'Text';

export interface InclusiveCanadianFuelTaxGeneratorOptions {
  reportData: InclusiveCanadianFuelTaxReportData;
  viewFormat: ViewFormatType;
}

export class InclusiveCanadianFuelTaxGenerator {
  /**
   * Generate report in requested format
   */
  static async generateReport(
    options: InclusiveCanadianFuelTaxGeneratorOptions
  ): Promise<Buffer | string> {
    const { reportData, viewFormat } = options;

    logger.info('Generating Inclusive Canadian Fuel Tax report', {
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
    reportData: InclusiveCanadianFuelTaxReportData
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CardLock API';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('Inclusive Canadian Fuel Tax', {
      properties: { tabColor: { argb: '0066CC' } },
    });

    // Header Section
    worksheet.mergeCells('A1:U1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'Inclusive Canadian Fuel Tax Report';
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
    worksheet.getCell('A6').value = 'Currency:';
    worksheet.getCell('B6').value = reportData.currency;
    worksheet.getCell('A7').value = 'State:';
    worksheet.getCell('B7').value = reportData.state;
    worksheet.getCell('D7').value = 'Total Records:';
    worksheet.getCell('E7').value = reportData.totalRecords;

    // Make metadata bold
    ['A2', 'A3', 'D3', 'A4', 'A5', 'D5', 'A6', 'A7', 'D7'].forEach((cell) => {
      worksheet.getCell(cell).font = { bold: true };
    });

    let currentRow = 9;

    // Data headers (matching PDF screenshot)
    const headers = [
      'Unit',
      'Location Name',
      'State/Province',
      'City',
      'Invoice',
      'Card Number',
      'Post Date',
      'Tran Date',
      'Product',
      'PPU',
      'Volume',
      'Amount',
      'Total Excise',
      'Prov Sls',
      'Prov Rd',
      'GST/HST/FNT',
      'PCT',
      'VTT',
      'CAP',
      'PST',
      'FTR',
    ];

    worksheet.getRow(currentRow).values = headers;
    worksheet.getRow(currentRow).font = { bold: true, size: 9 };
    worksheet.getRow(currentRow).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '4472C4' }, // Blue header
    };
    worksheet.getRow(currentRow).font = { bold: true, color: { argb: 'FFFFFF' } };

    // Set column widths
    worksheet.columns = [
      { width: 10 }, // Unit
      { width: 25 }, // Location Name
      { width: 15 }, // State/Province
      { width: 15 }, // City
      { width: 10 }, // Invoice
      { width: 20 }, // Card Number
      { width: 12 }, // Post Date
      { width: 12 }, // Tran Date
      { width: 12 }, // Product
      { width: 8 },  // PPU
      { width: 10 }, // Volume
      { width: 12 }, // Amount
      { width: 10 }, // Total Excise
      { width: 10 }, // Prov Sls
      { width: 10 }, // Prov Rd
      { width: 12 }, // GST/HST/FNT
      { width: 8 },  // PCT
      { width: 8 },  // VTT
      { width: 8 },  // CAP
      { width: 8 },  // PST
      { width: 8 },  // FTR
    ];

    currentRow++;

    // Add data grouped by state
    reportData.byState.forEach((stateData) => {
      // Add state transactions
      stateData.transactions.forEach((row) => {
        worksheet.getRow(currentRow).values = [
          row.unit,
          row.locationName,
          row.state,
          row.city,
          row.invoice,
          row.cardNumber,
          row.postDate,
          row.tranDate,
          row.product,
          row.ppu,
          row.volume,
          row.amount,
          row.totalExcise,
          row.provSls,
          row.provRd,
          row.gstHstFnt,
          row.pct,
          row.vtt,
          row.cap,
          row.pst,
          row.ftr,
        ];

        // Format numbers (columns J-U)
        for (let col = 10; col <= 21; col++) {
          const cell = worksheet.getCell(currentRow, col);
          cell.numFmt = col === 10 ? '$#,##0.00' : '#,##0.00';
        }

        currentRow++;
      });

      // Add state totals row
      worksheet.getRow(currentRow).values = [
        '',
        `${stateData.state} Totals:`,
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        stateData.totals.volume,
        stateData.totals.amount,
        stateData.totals.totalExcise,
        stateData.totals.provSls,
        stateData.totals.provRd,
        stateData.totals.gstHstFnt,
        stateData.totals.pct,
        stateData.totals.vtt,
        stateData.totals.cap,
        stateData.totals.pst,
        stateData.totals.ftr,
      ];

      worksheet.getRow(currentRow).font = { bold: true };
      worksheet.getRow(currentRow).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFF00' }, // Yellow
      };

      // Format totals
      for (let col = 11; col <= 21; col++) {
        worksheet.getCell(currentRow, col).numFmt = '#,##0.00';
      }

      currentRow++;
      currentRow++; // Blank row between states
    });

    // Add grand totals row
    worksheet.getRow(currentRow).values = [
      '',
      'Grand Totals:',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      reportData.grandTotals.volume,
      reportData.grandTotals.amount,
      reportData.grandTotals.totalExcise,
      reportData.grandTotals.provSls,
      reportData.grandTotals.provRd,
      reportData.grandTotals.gstHstFnt,
      reportData.grandTotals.pct,
      reportData.grandTotals.vtt,
      reportData.grandTotals.cap,
      reportData.grandTotals.pst,
      reportData.grandTotals.ftr,
    ];

    worksheet.getRow(currentRow).font = { bold: true, size: 12 };
    worksheet.getRow(currentRow).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '90EE90' }, // Light green
    };

    // Format grand totals
    for (let col = 11; col <= 21; col++) {
      worksheet.getCell(currentRow, col).numFmt = '#,##0.00';
    }

    // Add borders to all data cells
    for (let row = 9; row <= currentRow; row++) {
      for (let col = 1; col <= 21; col++) {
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

    logger.info('Excel Inclusive Canadian Fuel Tax report generated successfully', {
      bufferSize: buffer.length,
    });

    return Buffer.from(buffer);
  }

  /**
   * Generate PDF format
   */
  private static async generatePDF(
    reportData: InclusiveCanadianFuelTaxReportData
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          layout: 'landscape',
          margins: { top: 30, bottom: 30, left: 30, right: 30 },
        });

        const chunks: Buffer[] = [];

        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => {
          const buffer = Buffer.concat(chunks);
          logger.info('PDF Inclusive Canadian Fuel Tax report generated', {
            bufferSize: buffer.length,
          });
          resolve(buffer);
        });
        doc.on('error', reject);

        // Title
        doc.fontSize(16).font('Helvetica-Bold').text('Inclusive Canadian Fuel Tax Report', {
          align: 'center',
        });
        doc.moveDown(0.3);

        // Metadata
        doc.fontSize(8).font('Helvetica');
        const metadata = [
          ['Carrier Name:', reportData.carrierName, 'Start Date:', reportData.startDate],
          ['End Date:', reportData.endDate, 'Currency:', reportData.currency],
          ['Fuel Type:', reportData.fuelType],
          ['Carrier ID:', reportData.carrierId, 'Contract Id:', reportData.contractId],
          ['State:', reportData.state, 'Total Records:', reportData.totalRecords.toString()],
        ];

        metadata.forEach((row) => {
          doc.text(row.join(' '));
        });

        doc.moveDown(0.5);

        // Simplified table for PDF (too many columns for landscape)
        const tableTop = doc.y;
        const colWidths = [30, 80, 30, 40, 50, 40, 40, 35, 35, 35, 35, 35, 35, 35, 35, 35];
        const rowHeight = 15;

        const drawRow = (y: number, data: string[], options: any = {}) => {
          const { fontSize = 6, fillColor, bold = false } = options;

          if (fillColor) {
            doc.rect(30, y, colWidths.reduce((a, b) => a + b, 0), rowHeight).fill(fillColor);
          }

          doc.fontSize(fontSize).font(bold ? 'Helvetica-Bold' : 'Helvetica').fillColor('#000000');

          let x = 30;
          data.forEach((text, i) => {
            doc.text(text, x + 2, y + 4, {
              width: colWidths[i] - 4,
              align: i >= 9 ? 'right' : 'left',
              ellipsis: true,
            });
            x += colWidths[i];
          });

          // Draw borders
          doc.strokeColor('#000000').lineWidth(0.5);
          let borderX = 30;
          colWidths.forEach((width) => {
            doc.moveTo(borderX, y).lineTo(borderX, y + rowHeight).stroke();
            borderX += width;
          });
          doc.moveTo(borderX, y).lineTo(borderX, y + rowHeight).stroke();
          doc.moveTo(30, y).lineTo(30 + colWidths.reduce((a, b) => a + b, 0), y).stroke();
          doc.moveTo(30, y + rowHeight).lineTo(30 + colWidths.reduce((a, b) => a + b, 0), y + rowHeight).stroke();
        };

        // Headers
        const headers = [
          'Unit', 'Location', 'ST', 'City', 'Card#', 'Post', 'Tran', 
          'Prod', 'Vol', 'Amt', 'Exc', 'PSls', 'GST', 'VTT', 'CAP', 'PST'
        ];

        let currentY = tableTop;
        drawRow(currentY, headers, { fontSize: 7, bold: true, fillColor: '#4472C4' });
        currentY += rowHeight;

        // Data rows (simplified for space)
        reportData.byState.forEach((stateData) => {
          stateData.transactions.forEach((row) => {
            if (currentY > 520) {
              doc.addPage();
              currentY = 50;
              drawRow(currentY, headers, { fontSize: 7, bold: true, fillColor: '#4472C4' });
              currentY += rowHeight;
            }

            const rowData = [
              row.unit.substring(0, 6),
              row.locationName.substring(0, 15),
              row.state,
              row.city.substring(0, 10),
              row.cardNumber.substring(row.cardNumber.length - 6),
              row.postDate.substring(5),
              row.tranDate.substring(5),
              row.product.substring(0, 4),
              row.volume.toFixed(1),
              row.amount.toFixed(0),
              row.totalExcise.toFixed(0),
              row.provSls.toFixed(0),
              row.gstHstFnt.toFixed(0),
              row.vtt.toFixed(0),
              row.cap.toFixed(0),
              row.pst.toFixed(0),
            ];

            drawRow(currentY, rowData, { fontSize: 6 });
            currentY += rowHeight;
          });

          // State totals
          if (currentY > 520) {
            doc.addPage();
            currentY = 50;
          }

          const stateTotals = [
            '', `${stateData.state} Total`, '', '', '', '', '', '',
            stateData.totals.volume.toFixed(1),
            stateData.totals.amount.toFixed(0),
            stateData.totals.totalExcise.toFixed(0),
            stateData.totals.provSls.toFixed(0),
            stateData.totals.gstHstFnt.toFixed(0),
            stateData.totals.vtt.toFixed(0),
            stateData.totals.cap.toFixed(0),
            stateData.totals.pst.toFixed(0),
          ];

          drawRow(currentY, stateTotals, { fontSize: 7, bold: true, fillColor: '#FFFF00' });
          currentY += rowHeight + 3;
        });

        // Grand totals
        if (currentY > 520) {
          doc.addPage();
          currentY = 50;
        }

        const grandTotals = [
          '', 'Grand Totals', '', '', '', '', '', '',
          reportData.grandTotals.volume.toFixed(1),
          reportData.grandTotals.amount.toFixed(0),
          reportData.grandTotals.totalExcise.toFixed(0),
          reportData.grandTotals.provSls.toFixed(0),
          reportData.grandTotals.gstHstFnt.toFixed(0),
          reportData.grandTotals.vtt.toFixed(0),
          reportData.grandTotals.cap.toFixed(0),
          reportData.grandTotals.pst.toFixed(0),
        ];

        drawRow(currentY, grandTotals, { fontSize: 8, bold: true, fillColor: '#90EE90' });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Generate CSV format
   */
  private static generateCSV(reportData: InclusiveCanadianFuelTaxReportData): string {
    const lines: string[] = [];

    // Header
    lines.push('Inclusive Canadian Fuel Tax Report');
    lines.push('');
    lines.push(`Carrier Name:,${reportData.carrierName}`);
    lines.push(`Start Date:,${reportData.startDate},End Date:,${reportData.endDate}`);
    lines.push(`Fuel Type:,${reportData.fuelType}`);
    lines.push(`Carrier ID:,${reportData.carrierId},Contract Id:,${reportData.contractId}`);
    lines.push(`Currency:,${reportData.currency}`);
    lines.push(`State:,${reportData.state},Total Records:,${reportData.totalRecords}`);
    lines.push('');

    // Column headers
    lines.push(
      'Unit,Location Name,State/Province,City,Invoice,Card Number,Post Date,Tran Date,Product,PPU,Volume,Amount,Total Excise,Prov Sls,Prov Rd,GST/HST/FNT,PCT,VTT,CAP,PST,FTR'
    );

    // Data rows
    reportData.byState.forEach((stateData) => {
      stateData.transactions.forEach((row) => {
        lines.push(
          [
            row.unit,
            `"${row.locationName}"`,
            row.state,
            row.city,
            row.invoice,
            row.cardNumber,
            row.postDate,
            row.tranDate,
            row.product,
            row.ppu.toFixed(2),
            row.volume.toFixed(2),
            row.amount.toFixed(2),
            row.totalExcise.toFixed(2),
            row.provSls.toFixed(2),
            row.provRd.toFixed(2),
            row.gstHstFnt.toFixed(2),
            row.pct.toFixed(2),
            row.vtt.toFixed(2),
            row.cap.toFixed(2),
            row.pst.toFixed(2),
            row.ftr.toFixed(2),
          ].join(',')
        );
      });

      // State totals
      lines.push(
        [
          '',
          `"${stateData.state} Totals:"`,
          '', '', '', '', '', '', '', '',
          stateData.totals.volume.toFixed(2),
          stateData.totals.amount.toFixed(2),
          stateData.totals.totalExcise.toFixed(2),
          stateData.totals.provSls.toFixed(2),
          stateData.totals.provRd.toFixed(2),
          stateData.totals.gstHstFnt.toFixed(2),
          stateData.totals.pct.toFixed(2),
          stateData.totals.vtt.toFixed(2),
          stateData.totals.cap.toFixed(2),
          stateData.totals.pst.toFixed(2),
          stateData.totals.ftr.toFixed(2),
        ].join(',')
      );
      lines.push('');
    });

    // Grand totals
    lines.push(
      [
        '', '"Grand Totals:"',
        '', '', '', '', '', '', '', '',
        reportData.grandTotals.volume.toFixed(2),
        reportData.grandTotals.amount.toFixed(2),
        reportData.grandTotals.totalExcise.toFixed(2),
        reportData.grandTotals.provSls.toFixed(2),
        reportData.grandTotals.provRd.toFixed(2),
        reportData.grandTotals.gstHstFnt.toFixed(2),
        reportData.grandTotals.pct.toFixed(2),
        reportData.grandTotals.vtt.toFixed(2),
        reportData.grandTotals.cap.toFixed(2),
        reportData.grandTotals.pst.toFixed(2),
        reportData.grandTotals.ftr.toFixed(2),
      ].join(',')
    );

    return lines.join('\n');
  }

  /**
   * Generate Text format
   */
  private static generateText(reportData: InclusiveCanadianFuelTaxReportData): string {
    const lines: string[] = [];
    const width = 150;

    lines.push('='.repeat(width));
    lines.push('INCLUSIVE CANADIAN FUEL TAX REPORT'.padStart(width / 2 + 17));
    lines.push('='.repeat(width));
    lines.push('');
    lines.push(`Carrier Name: ${reportData.carrierName}`);
    lines.push(`Start Date: ${reportData.startDate}  End Date: ${reportData.endDate}`);
    lines.push(`Fuel Type: ${reportData.fuelType}`);
    lines.push(`Carrier ID: ${reportData.carrierId}  Contract Id: ${reportData.contractId}`);
    lines.push(`Currency: ${reportData.currency}`);
    lines.push(`State: ${reportData.state}  Total Records: ${reportData.totalRecords}`);
    lines.push('');
    lines.push('-'.repeat(width));

    // Simplified text output
    lines.push('Unit  Location              ST  City         Card#          Product  Volume    Amount');
    lines.push('-'.repeat(width));

    reportData.byState.forEach((stateData) => {
      stateData.transactions.forEach((row) => {
        lines.push(
          [
            row.unit.padEnd(6),
            row.locationName.substring(0, 20).padEnd(20),
            row.state.padEnd(4),
            row.city.substring(0, 12).padEnd(12),
            row.cardNumber.substring(row.cardNumber.length - 10).padEnd(15),
            row.product.substring(0, 8).padEnd(8),
            row.volume.toFixed(2).padStart(8),
            row.amount.toFixed(2).padStart(10),
          ].join(' ')
        );
      });

      lines.push(
        [
          ''.padEnd(6),
          `${stateData.state} Totals:`.padEnd(20),
          ''.padEnd(4),
          ''.padEnd(12),
          ''.padEnd(15),
          ''.padEnd(8),
          stateData.totals.volume.toFixed(2).padStart(8),
          stateData.totals.amount.toFixed(2).padStart(10),
        ].join(' ')
      );
      lines.push('');
    });

    lines.push('='.repeat(width));
    lines.push(
      [
        ''.padEnd(6),
        'Grand Totals:'.padEnd(52),
        reportData.grandTotals.volume.toFixed(2).padStart(8),
        reportData.grandTotals.amount.toFixed(2).padStart(10),
      ].join(' ')
    );
    lines.push('='.repeat(width));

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