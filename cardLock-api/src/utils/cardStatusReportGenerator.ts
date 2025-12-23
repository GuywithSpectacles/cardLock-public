// src/utils/cardStatusReportGenerator.ts
// COMPLETE VERSION: Handles CardStatusReportData with metadata

import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import {
  CardStatusRow,
  CardStatusReportData,
  getCardStatusColumns,
  createEmptyCardStatusRow,
} from './cardStatusMapper.js';
import { logger } from '../config/logger.js';

export type CardStatusViewFormat = 'PDF' | 'Excel';

export interface CardStatusGeneratorOptions {
  reportData: CardStatusReportData;
  viewFormat: CardStatusViewFormat;
}

export class CardStatusReportGenerator {
  /**
   * Generate card status report in requested format
   */
  static async generateReport(
    options: CardStatusGeneratorOptions
  ): Promise<Buffer> {
    const { reportData, viewFormat } = options;

    logger.info('Generating Card Status report', {
      format: viewFormat,
      totalRecords: reportData.totalRecords,
    });

    switch (viewFormat) {
      case 'Excel':
        return await this.generateExcel(options);
      case 'PDF':
        return await this.generatePDF(options);
      default:
        throw new Error(`Unsupported view format: ${viewFormat}`);
    }
  }

  /**
   * Generate Excel format
   */
  private static async generateExcel(
    options: CardStatusGeneratorOptions
  ): Promise<Buffer> {
    const { reportData } = options;
    const rows = reportData.cards;
    
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CardLock API';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('Card Status Report', {
      properties: { tabColor: { argb: '0066CC' } },
    });

    // Title
    worksheet.mergeCells('A1:U1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'Card Status Report';
    titleCell.font = { bold: true, size: 16 };
    titleCell.alignment = { horizontal: 'center' };

    // Metadata
    worksheet.getCell('A2').value = 'Carrier Name:';
    worksheet.getCell('B2').value = reportData.carrierName;
    worksheet.getCell('F2').value = 'Carrier ID:';
    worksheet.getCell('G2').value = reportData.carrierId;
    
    worksheet.getCell('A3').value = 'Status Filter:';
    worksheet.getCell('B3').value = reportData.status;
    worksheet.getCell('D3').value = 'Generated:';
    worksheet.getCell('E3').value = new Date().toLocaleString();
    
    worksheet.getCell('A4').value = 'Total Records:';
    worksheet.getCell('B4').value = reportData.totalRecords;

    // Make metadata bold
    ['A2', 'F2', 'A3', 'D3', 'A4'].forEach((cell) => {
      worksheet.getCell(cell).font = { bold: true };
    });

    let currentRow = 6;

    // Get columns
    const columns = getCardStatusColumns();

    // Column headers
    worksheet.getRow(currentRow).values = columns;
    worksheet.getRow(currentRow).font = { bold: true, size: 10 };
    worksheet.getRow(currentRow).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'D3D3D3' },
    };

    // Set column widths
    worksheet.columns = columns.map((col) => {
      if (col === 'Card Number') return { width: 22 };
      if (col === 'Carrier Name' || col === 'Driver Name') return { width: 25 };
      if (col === 'Last Used Date/Time') return { width: 20 };
      if (col === 'X-Ref') return { width: 18 };
      return { width: 15 };
    });

    currentRow++;

    // Handle empty data - add one empty row so Excel structure is valid
    if (rows.length === 0) {
      const emptyRow = createEmptyCardStatusRow();
      const rowValues = columns.map((col) => {
        const value = emptyRow[col as keyof CardStatusRow];
        return value !== undefined && value !== null ? value : '';
      });

      worksheet.getRow(currentRow).values = rowValues;
      currentRow++;
    } else {
      // Add data rows
      rows.forEach((row) => {
        const rowValues = columns.map((col) => {
          const value = row[col as keyof CardStatusRow];
          return value !== undefined && value !== null ? value : '';
        });

        worksheet.getRow(currentRow).values = rowValues;

        // Format numbers
        columns.forEach((col, index) => {
          if (
            col.includes('Cash Advance') ||
            col.includes('Balance') ||
            col.includes('Hours')
          ) {
            const cellAddress = worksheet.getCell(
              currentRow,
              index + 1
            ).address;
            worksheet.getCell(cellAddress).numFmt = '#,##0.00';
          }
        });

        currentRow++;
      });
    }

    // Add borders
    for (let row = 6; row < currentRow; row++) {
      for (let col = 1; col <= columns.length; col++) {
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

    logger.info('Excel Card Status report generated successfully', {
      bufferSize: buffer.length,
      isEmpty: rows.length === 0,
    });

    return buffer;
  }

  /**
   * Generate PDF format
   */
  private static async generatePDF(
    options: CardStatusGeneratorOptions
  ): Promise<Buffer> {
    const { reportData } = options;
    const rows = reportData.cards;

    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          layout: 'landscape',
          margins: { top: 50, bottom: 50, left: 50, right: 50 },
        });

        const chunks: Buffer[] = [];
        doc.on('data', (c) => chunks.push(c));
        doc.on('end', () => {
          resolve(Buffer.concat(chunks));
        });
        doc.on('error', reject);

        // Title
        doc.fontSize(18).font('Helvetica-Bold').text('Card Status Report', { align: 'center' });
        doc.moveDown(0.5);

        // Metadata
        doc.fontSize(9).font('Helvetica');
        doc.text(`Carrier Name: ${reportData.carrierName}    Carrier ID: ${reportData.carrierId}`);
        doc.text(`Status Filter: ${reportData.status}    Generated: ${new Date().toLocaleString()}`);
        doc.text(`Total Records: ${reportData.totalRecords}`);
        doc.moveDown(1);

        // Columns (dynamic)
        const columns = getCardStatusColumns();

        if (!columns || columns.length === 0) {
          doc.fontSize(10).text('No columns defined', { align: 'center' });
          doc.end();
          return;
        }

        // Determine usable width
        const pageWidth = doc.page?.width ?? 792;
        const leftMargin = doc.page?.margins?.left ?? 50;
        const rightMargin = doc.page?.margins?.right ?? 50;
        const availableWidth = Math.max(100, pageWidth - leftMargin - rightMargin);

        const HEADER_FONT = 6;
        const ROW_FONT = 5;
        const ROW_HEIGHT = 16;
        const tableTopStart = doc.y;
        const tableLeft = leftMargin;

        // Column weights (adjust based on importance)
        const defaultWeights: number[] = [
          2, // Card Number
          1, // Status
          1, // Policy #
          1, // Infos Source
          1, // Driver ID
          2, // Driver Name
          1, // X-Ref
          1, // Payr-Status
          1, // Override
          1, // Limit Source
          1, // Card Cash Advance
          1, // Card Hours
          1, // Card Min Hours
          1, // Policy Cash Advance
          1, // Hand Enter
          1, // Day Of Week
          2, // Last Used Date/Time
          1, // Smart Funds Balance
          1, // Expire Date
          1, // Carrier ID
          2, // Carrier Name
        ];

        const weights = columns.map((_, i) => defaultWeights[i] ?? 1);
        const totalWeight = weights.reduce((s, w) => s + (isFinite(w) && w > 0 ? w : 1), 0) || 1;

        const MIN_COL_WIDTH = 28;
        let rawWidths = weights.map((w) => Math.max(MIN_COL_WIDTH, Math.floor((w / totalWeight) * availableWidth)));

        // Adjust totals so they exactly match availableWidth
        let sumWidths = rawWidths.reduce((s, v) => s + v, 0);
        let delta = availableWidth - sumWidths;
        let idx = 0;
        while (delta !== 0) {
          const adjust = delta > 0 ? 1 : -1;
          const pos = idx % rawWidths.length;
          if (adjust < 0 && rawWidths[pos] + adjust < MIN_COL_WIDTH) {
            idx++;
            continue;
          }
          rawWidths[pos] += adjust;
          delta -= adjust;
          idx++;
          if (idx > rawWidths.length * 10) break;
        }

        const colWidths = rawWidths.map((w) => (isFinite(w) && w > 0 ? w : MIN_COL_WIDTH));

        // Helper: draw a single row
        const drawRow = (
          y: number,
          data: string[],
          opts?: { fontSize?: number; bold?: boolean; fillColor?: string }
        ) => {
          const fontSize = opts?.fontSize ?? ROW_FONT;
          const bold = !!opts?.bold;
          const fillColor = opts?.fillColor;

          if (!isFinite(y)) return;

          if (fillColor) {
            doc.rect(tableLeft, y, availableWidth, ROW_HEIGHT).fill(fillColor);
          }

          doc.fontSize(fontSize).font(bold ? 'Helvetica-Bold' : 'Helvetica').fillColor('#000000');

          let x = tableLeft;

          for (let i = 0; i < columns.length; i++) {
            const width = colWidths[i] ?? MIN_COL_WIDTH;
            const safeWidth = isFinite(width) && width > 0 ? width : MIN_COL_WIDTH;
            const text = String((data[i] ?? ''));
            const safeX = isFinite(x + 1) ? x + 1 : tableLeft;
            const safeY = isFinite(y + 4) ? y + 4 : y;

            doc.text(text, safeX, safeY, {
              width: Math.max(0, safeWidth - 2),
              align: 'left',
              ellipsis: true,
              lineBreak: false,
            });

            doc.strokeColor('#000000').lineWidth(0.3);
            doc.moveTo(x, y).lineTo(x, y + ROW_HEIGHT).stroke();

            x += safeWidth;
          }

          doc.moveTo(x, y).lineTo(x, y + ROW_HEIGHT).stroke();
          doc.moveTo(tableLeft, y).lineTo(tableLeft + availableWidth, y).stroke();
          doc.moveTo(tableLeft, y + ROW_HEIGHT).lineTo(tableLeft + availableWidth, y + ROW_HEIGHT).stroke();
        };

        // Draw header row
        let cursorY = tableTopStart;
        const headerValues = columns.map((c) => String(c ?? ''));
        drawRow(cursorY, headerValues, { fontSize: HEADER_FONT, bold: true, fillColor: '#D3D3D3' });
        cursorY += ROW_HEIGHT;

        // Empty data case
        if (!rows || rows.length === 0) {
          doc.moveDown(1);
          doc.fontSize(10).font('Helvetica').fillColor('#666666').text(
            'No cards found matching the specified criteria.',
            { align: 'center' }
          );
          doc.fontSize(8).fillColor('#000000').text(
            `Generated on ${new Date().toLocaleString()}`,
            50,
            doc.page.height - 30,
            { align: 'center' }
          );
          doc.end();
          return;
        }

        // Render data rows with pagination
        for (const row of rows) {
          const bottomThreshold = doc.page.height - doc.page.margins.bottom - ROW_HEIGHT - 20;
          if (cursorY > bottomThreshold) {
            doc.addPage();
            cursorY = doc.page.margins.top;
            drawRow(cursorY, headerValues, { fontSize: HEADER_FONT, bold: true, fillColor: '#D3D3D3' });
            cursorY += ROW_HEIGHT;
          }

          const rowData = columns.map((colName) => {
            const raw = (row as any)[colName];
            if (raw instanceof Date) return raw.toLocaleString();
            if (raw === null || typeof raw === 'undefined') return '';
            if (typeof raw === 'object') {
              try {
                return JSON.stringify(raw);
              } catch {
                return String(raw);
              }
            }
            return String(raw);
          });

          drawRow(cursorY, rowData);
          cursorY += ROW_HEIGHT;
        }

        // Footer
        doc.fontSize(8).fillColor('#000000').text(
          `Generated on ${new Date().toLocaleString()}`,
          50,
          doc.page.height - 30,
          { align: 'center' }
        );

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Generate filename
   */
  static generateFilename(
    reportName: string,
    format: CardStatusViewFormat
  ): string {
    const sanitizedName = reportName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const timestamp = new Date().toISOString().split('T')[0];
    const extension = format === 'Excel' ? 'xlsx' : 'pdf';
    return `${sanitizedName}_${timestamp}.${extension}`;
  }

  /**
   * Get content type
   */
  static getContentType(format: CardStatusViewFormat): string {
    switch (format) {
      case 'Excel':
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'PDF':
        return 'application/pdf';
      default:
        return 'application/octet-stream';
    }
  }
}