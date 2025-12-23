import nodemailer from 'nodemailer';
import { logger } from '../.../../config/logger.js';
import { AppError } from '../.../../middleware/errorHandler.js';

export interface SendReportEmailOptions {
  to: string;
  reportName: string;
  downloadUrl: string;
  startDate: string;
  endDate: string;
  transactionCount: number;
  expiresIn?: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '',
      },
    });
  }

  static isConfigured(): boolean {
    // Implement your logic to check if EmailService is configured
    // For example, check if required environment variables are set
    return (
      !!process.env.EMAIL_HOST &&
      !!process.env.EMAIL_USER &&
      !!process.env.EMAIL_PASS
    );
  }

  async verifyConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      logger.info('Email service connection verified');
      return true;
    } catch (error) {
      logger.error('Email service connection failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return false;
    }
  }

  async sendScheduledReport(options: SendReportEmailOptions): Promise<void> {
    try {
      await this.transporter.verify();
      const {
        to,
        reportName,
        downloadUrl,
        startDate,
        endDate,
        transactionCount,
        expiresIn = '7 days',
      } = options;

      const subject = `Scheduled Report: ${reportName}`;
      const html = EmailService.generateReportEmailHTML(options);
      const text = EmailService.generateReportEmailText(options);

      const mailOptions = {
        from: `"CardLock Reports" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to,
        subject,
        text,
        html,
      };

      const info = await this.transporter.sendMail(mailOptions);
      logger.info('Scheduled report email sent', {
        to,
        reportName,
        messageId: info.messageId,
        response: info.response,
      });
    } catch (error) {
      logger.error('Failed to send scheduled report email', {
        to: options.to,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new AppError('Failed to send report email', 500);
    }
  }

  async sendMail(mailOptions: any): Promise<void> {
    try {
      await this.transporter.verify();
      const info = await this.transporter.sendMail(mailOptions);
      logger.info('Email sent successfully', {
        to: mailOptions.to,
        subject: mailOptions.subject,
        messageId: info.messageId,
      });
    } catch (error) {
      logger.error('Failed to send email', {
        to: mailOptions.to,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new AppError('Failed to send email', 500);
    }
  }

  private static generateReportEmailHTML(
    options: SendReportEmailOptions
  ): string {
    const {
      reportName,
      downloadUrl,
      startDate,
      endDate,
      transactionCount,
      expiresIn = '7 days',
    } = options;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background: linear-gradient(135deg, #0066CC 0%, #0052A3 100%);
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 8px 8px 0 0;
          }
          .content {
            background: #f9f9f9;
            padding: 30px;
            border: 1px solid #ddd;
            border-top: none;
          }
          .report-details {
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
          }
          .detail-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid #eee;
          }
          .detail-row:last-child {
            border-bottom: none;
          }
          .label {
            font-weight: bold;
            color: #666;
          }
          .value {
            color: #333;
          }
          .download-button {
            display: inline-block;
            background: #0066CC;
            color: white;
            padding: 15px 40px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            margin: 20px 0;
          }
          .download-button:hover {
            background: #0052A3;
          }
          .footer {
            text-align: center;
            padding: 20px;
            color: #666;
            font-size: 12px;
            border-top: 1px solid #ddd;
            margin-top: 20px;
          }
          .warning {
            background: #fff3cd;
            border: 1px solid #ffc107;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
            color: #856404;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📊 Your Scheduled Report is Ready</h1>
        </div>
        
        <div class="content">
          <h2>Report: ${reportName}</h2>
          
          <div class="report-details">
            <div class="detail-row">
              <span class="label">Report Period:</span>
              <span class="value">${startDate} to ${endDate}</span>
            </div>
            <div class="detail-row">
              <span class="label">Total Transactions:</span>
              <span class="value">${transactionCount.toLocaleString()}</span>
            </div>
            <div class="detail-row">
              <span class="label">Generated:</span>
              <span class="value">${new Date().toLocaleString()}</span>
            </div>
          </div>
          
          <div style="text-align: center;">
            <a href="${downloadUrl}" class="download-button">
              📥 Download Report
            </a>
          </div>
          
          <div class="warning">
            <strong>⚠️ Important:</strong> This download link will expire in ${expiresIn}. Please download your report before it expires.
          </div>
          
          <p>
            Your scheduled report has been generated and is ready for download. 
            Click the button above to download the Excel file.
          </p>
          
          <p>
            If you have any questions or need assistance, please contact our support team.
          </p>
        </div>
        
        <div class="footer">
          <p>
            This is an automated email from CardLock API.<br>
            Please do not reply to this email.
          </p>
          <p>
            © ${new Date().getFullYear()} CardLock. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `;
  }

  private static generateReportEmailText(
    options: SendReportEmailOptions
  ): string {
    const {
      reportName,
      downloadUrl,
      startDate,
      endDate,
      transactionCount,
      expiresIn = '7 days',
    } = options;

    return `
Your Scheduled Report is Ready

Report: ${reportName}
Report Period: ${startDate} to ${endDate}
Total Transactions: ${transactionCount.toLocaleString()}
Generated: ${new Date().toLocaleString()}

Download your report:
${downloadUrl}

IMPORTANT: This download link will expire in ${expiresIn}. Please download your report before it expires.

Your scheduled report has been generated and is ready for download.

If you have any questions or need assistance, please contact our support team.

---
This is an automated email from CardLock API.
Please do not reply to this email.

© ${new Date().getFullYear()} CardLock. All rights reserved.
    `;
  }
}

export const emailService = new EmailService();
