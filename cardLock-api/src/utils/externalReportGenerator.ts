// src/utils/externalReportGenerator.ts

import PDFDocument from 'pdfkit';
import {
  ExternalReportData,
  ExternalReportRow,
  getExternalReportColumns,
} from './externalReportMapper.js';
import { logger } from '../config/logger.js';

export type ExternalReportViewFormat = 'CSV' | 'PDF';

export interface ExternalReportGeneratorOptions {
  reportData: ExternalReportData;
  viewFormat: ExternalReportViewFormat;
}

export class ExternalReportGenerator {
  /**
   * Generate external report in requested format
   */
  static async generateReport(
    options: ExternalReportGeneratorOptions
  ): Promise<Buffer | string> {
    const { reportData, viewFormat } = options;

    logger.info('Generating External Report', {
      format: viewFormat,
      totalRecords: reportData.rows.length,
    });

    switch (viewFormat) {
      case 'CSV':
        return this.generateCSV(reportData);
      case 'PDF':
        return await this.generatePDF(reportData);
      default:
        throw new Error(`Unsupported view format: ${viewFormat}`);
    }
  }

  /**
   * Generate CSV format
   */
  private static generateCSV(reportData: ExternalReportData): string {
    const lines: string[] = [];

    // CSV Header (metadata)
    lines.push(reportData.metadata.companyName);
    lines.push(
      `CUSTOMER # ${reportData.metadata.customerNumber} ESSO COMMERCIAL CARDLOCK PRICING EFFECTIVE: ${reportData.metadata.effectiveDate}`
    );
    lines.push('SIGNATURE FUEL DISTRIBUTORS PRICES EFFECTIVE AS OF DATE QUOTED');
    lines.push('PRICES SUBJECT TO CHANGE WITHOUT NOTIFICATION');
    lines.push('');

    // Column headers
    const columns = getExternalReportColumns();
    lines.push(columns.join(','));

    // Data rows
    reportData.rows.forEach((row) => {
      const values = [
        row['SITE NUMBER'],
        `"${row['NAME']}"`, // Quote name to handle commas
        row['LOCATION'],
        row['PROV.'],
        row['PRODUCT'],
        row['NET PRICE'].toFixed(2),
        row['FET'].toFixed(2),
        row['PFT'].toFixed(2),
        row['PCT'].toFixed(2),
        row['LOCAL'].toFixed(2),
        row['PRICE/LTR.'].toFixed(2),
        row['GST/HST/FNT'].toFixed(2),
        row['PST/QST'].toFixed(2),
        row['TOTAL PRICE'].toFixed(2),
        row['PRICE CHANGE'] || '',
      ];

      lines.push(values.join(','));
    });

    logger.info('CSV External Report generated successfully', {
      lines: lines.length,
    });

    return lines.join('\n');
  }

  /**
   * Generate PDF format
   */
  private static async generatePDF(
    reportData: ExternalReportData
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
          logger.info('PDF External Report generated successfully', {
            bufferSize: buffer.length,
          });
          resolve(buffer);
        });
        doc.on('error', reject);

        // Header Section
        doc.fontSize(12).font('Helvetica-Bold').text(
          reportData.metadata.companyName,
          { align: 'center' }
        );
        
        doc.fontSize(9).font('Helvetica').text(
          `CUSTOMER # ${reportData.metadata.customerNumber} ESSO COMMERCIAL CARDLOCK PRICING EFFECTIVE: ${reportData.metadata.effectiveDate}`,
          { align: 'center' }
        );
        
        doc.text('SIGNATURE FUEL DISTRIBUTORS PRICES EFFECTIVE AS OF DATE QUOTED', {
          align: 'center',
        });
        
        doc.text('PRICES SUBJECT TO CHANGE WITHOUT NOTIFICATION', {
          align: 'center',
        });

        doc.moveDown(0.5);

        // Table setup
        const tableTop = doc.y;
        const tableLeft = 30;

        // Column widths (adjusted to fit landscape page ~720px width)
        const colWidths = [45, 100, 60, 35, 80, 40, 30, 30, 30, 35, 40, 45, 40, 45, 40];
        const rowHeight = 16;

        // Helper function to draw row
        const drawRow = (
          y: number,
          data: string[],
          options: {
            fontSize?: number;
            bold?: boolean;
            fillColor?: string;
          } = {}
        ) => {
          const { fontSize = 6, bold = false, fillColor } = options;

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

          doc
            .fontSize(fontSize)
            .font(bold ? 'Helvetica-Bold' : 'Helvetica')
            .fillColor('#000000');

          let x = tableLeft;
          data.forEach((text, i) => {
            if (i < colWidths.length) {
              const align = i >= 5 ? 'right' : 'left'; // Right-align numbers
              doc.text(text, x + 2, y + 3, {
                width: colWidths[i] - 4,
                align,
                ellipsis: true,
              });
              x += colWidths[i];
            }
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

        // Column headers
        const columns = getExternalReportColumns();
        let currentY = tableTop;

        drawRow(currentY, columns, {
          fontSize: 7,
          bold: true,
          fillColor: '#D3D3D3',
        });
        currentY += rowHeight;

        // Data rows
        reportData.rows.forEach((row) => {
          if (currentY > 520) {
            doc.addPage();
            currentY = 50;

            // Redraw headers on new page
            drawRow(currentY, columns, {
              fontSize: 7,
              bold: true,
              fillColor: '#D3D3D3',
            });
            currentY += rowHeight;
          }

          const rowData = [
            row['SITE NUMBER'],
            row['NAME'].substring(0, 20),
            row['LOCATION'].substring(0, 12),
            row['PROV.'],
            row['PRODUCT'].substring(0, 15),
            row['NET PRICE'].toFixed(2),
            row['FET'].toFixed(2),
            row['PFT'].toFixed(2),
            row['PCT'].toFixed(2),
            row['LOCAL'].toFixed(2),
            row['PRICE/LTR.'].toFixed(2),
            row['GST/HST/FNT'].toFixed(2),
            row['PST/QST'].toFixed(2),
            row['TOTAL PRICE'].toFixed(2),
            row['PRICE CHANGE'] || '',
          ];

          drawRow(currentY, rowData, { fontSize: 6 });
          currentY += rowHeight;
        });

        // Footer
        doc
          .fontSize(8)
          .text(
            `Generated on ${reportData.metadata.generatedDate}`,
            30,
            doc.page.height - 25,
            { align: 'center' }
          );

        doc.end();
      } catch (error) {
        logger.error('Failed to generate PDF External Report', {
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        reject(error);
      }
    });
  }

  /**
   * Generate filename
   */
  static generateFilename(
    reportName: string,
    startDate: string,
    endDate: string,
    format: ExternalReportViewFormat
  ): string {
    const sanitizedName = reportName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const timestamp = new Date().toISOString().split('T')[0];
    const extension = format.toLowerCase();
    return `${sanitizedName}_${startDate}_${endDate}_${timestamp}.${extension}`;
  }

  /**
   * Get content type
   */
  static getContentType(format: ExternalReportViewFormat): string {
    switch (format) {
      case 'CSV':
        return 'text/csv';
      case 'PDF':
        return 'application/pdf';
      default:
        return 'application/octet-stream';
    }
  }
}