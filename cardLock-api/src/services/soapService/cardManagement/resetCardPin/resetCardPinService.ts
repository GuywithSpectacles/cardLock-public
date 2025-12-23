// src/services/soapService/cardManagement/resetCardPin/resetCardPinService.ts

import { SetCardPinService } from '../../reports/SetCardPin/setCardPin.soap.service.js';
import { SoapIntegrationService } from '../../soapService.js';
import { emailService } from '../../../../utils/emailService.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';
import type {
  ResetCardPinRequest,
  ResetCardPinResponse,
} from './resetCardPin.interface.js';

export class ResetCardPinService {
  /**
   * Generate a random 4-digit PIN
   */
  private static generatePin(): string {
    // Generate random 4-digit PIN (1000-9999)
    const pin = Math.floor(1000 + Math.random() * 9000).toString();
    return pin;
  }

  /**
   * Check if PIN is the last 4 digits of card
   */
  private static isLastFourDigits(cardNumber: string, pin: string): boolean {
    const lastFour = cardNumber.slice(-4);
    return pin === lastFour;
  }

  /**
   * Reset card PIN and send email
   */
  static async resetPin(
    request: ResetCardPinRequest
  ): Promise<ResetCardPinResponse> {
    try {
      const { cardNumber, email } = request;

      logger.info('Resetting card PIN', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        email,
      });

      // Get valid WEX session
      const clientId = await SoapIntegrationService.getValidSession();

      // Generate PIN
      let newPin = this.generatePin();

      // Ensure PIN is not last 4 digits of card (WEX restriction)
      let attempts = 0;
      while (this.isLastFourDigits(cardNumber, newPin) && attempts < 10) {
        newPin = this.generatePin();
        attempts++;
      }

      if (this.isLastFourDigits(cardNumber, newPin)) {
        throw new AppError(
          'Unable to generate valid PIN. Please try again.',
          500
        );
      }

      logger.debug('Generated PIN', {
        cardNumber: cardNumber.substring(0, 10) + '...',
      });

      // Set PIN via WEX API
      const pinResponse = await SetCardPinService.setCardPin(
        clientId,
        cardNumber,
        newPin
      );

      if (!pinResponse.success) {
        throw new AppError('Failed to set card PIN', 500);
      }

      // Send email with new PIN
      await this.sendPinEmail(cardNumber, newPin, email);

      logger.info('Card PIN reset successfully', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        email,
      });

      return {
        success: true,
        message: 'PIN reset successfully. Check your email for the new PIN.',
        pin: newPin,
      };
    } catch (error) {
      logger.error('Failed to reset card PIN', {
        cardNumber: request.cardNumber.substring(0, 10) + '...',
        email: request.email,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to reset card PIN', 500);
    }
  }

  /**
   * Send PIN reset email
   */
  private static async sendPinEmail(
    cardNumber: string,
    pin: string,
    email: string
  ): Promise<void> {
    try {
      const subject = '🔐 Your Card PIN Has Been Reset';

      const html = this.generatePinEmailHTML(cardNumber, pin);
      const text = this.generatePinEmailText(cardNumber, pin);

      const mailOptions = {
        from: `"CardLock Security" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: email,
        subject,
        text,
        html,
      };

      await emailService.sendMail(mailOptions);

      logger.info('PIN reset email sent', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        email,
      });
    } catch (error) {
      logger.error('Failed to send PIN email', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      // Don't throw - PIN was set successfully, email is secondary
      logger.warn('PIN was reset successfully but email failed to send');
    }
  }

  private static generatePinEmailHTML(cardNumber: string, pin: string): string {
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
          .pin-box {
            background: white;
            border: 2px solid #0066CC;
            border-radius: 8px;
            padding: 30px;
            text-align: center;
            margin: 20px 0;
          }
          .pin-label {
            font-size: 14px;
            color: #666;
            margin-bottom: 10px;
          }
          .pin-value {
            font-size: 48px;
            font-weight: bold;
            color: #0066CC;
            letter-spacing: 8px;
            font-family: 'Courier New', monospace;
          }
          .card-info {
            background: white;
            padding: 15px;
            border-radius: 8px;
            margin: 20px 0;
          }
          .warning {
            background: #fff3cd;
            border: 1px solid #ffc107;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
            color: #856404;
          }
          .footer {
            text-align: center;
            padding: 20px;
            color: #666;
            font-size: 12px;
            border-top: 1px solid #ddd;
            margin-top: 20px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🔐 PIN Reset Confirmation</h1>
        </div>
        
        <div class="content">
          <h2>Your Card PIN Has Been Reset</h2>
          
          <div class="card-info">
            <p><strong>Card Number:</strong> •••• •••• •••• ${cardNumber.slice(-4)}</p>
            <p><strong>Reset Date:</strong> ${new Date().toLocaleString()}</p>
          </div>
          
          <div class="pin-box">
            <div class="pin-label">Your New PIN</div>
            <div class="pin-value">${pin}</div>
          </div>
          
          <div class="warning">
            <strong>⚠️ Important Security Information:</strong>
            <ul style="margin: 10px 0; padding-left: 20px;">
              <li>Do not share your PIN with anyone</li>
              <li>Memorize this PIN and delete this email</li>
              <li>Never write down your PIN near your card</li>
              <li>Change your PIN regularly for security</li>
            </ul>
          </div>
          
          <p>
            Your card PIN has been successfully reset. You can now use this new PIN at ATMs and IVR systems.
          </p>
          
          <p>
            If you did not request this PIN reset, please contact our security team immediately.
          </p>
        </div>
        
        <div class="footer">
          <p>
            This is an automated security email from CardLock.<br>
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

  private static generatePinEmailText(cardNumber: string, pin: string): string {
    return `
PIN Reset Confirmation

Your Card PIN Has Been Reset

Card Number: •••• •••• •••• ${cardNumber.slice(-4)}
Reset Date: ${new Date().toLocaleString()}

YOUR NEW PIN: ${pin}

IMPORTANT SECURITY INFORMATION:
- Do not share your PIN with anyone
- Memorize this PIN and delete this email
- Never write down your PIN near your card
- Change your PIN regularly for security

Your card PIN has been successfully reset. You can now use this new PIN at ATMs and IVR systems.

If you did not request this PIN reset, please contact our security team immediately.

---
This is an automated security email from CardLock.
Please do not reply to this email.

© ${new Date().getFullYear()} CardLock. All rights reserved.
    `;
  }
}
