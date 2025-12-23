// src/services/soapService/reports/getCardRefreshingLimits/getCardRefreshingLimits.soap.service.ts

import axios from 'axios';
import { ParserOptions, parseString } from 'xml2js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { logger } from '../../../../config/logger.js';
import {
  GetCardRefreshingLimitsRequest,
  GetCardRefreshingLimitsResponse,
  CardRefreshingLimits,
} from './getCardRefreshingLimits.soap.interface.js';

const parseXML = (xml: string, options?: ParserOptions): Promise<any> => {
  return new Promise((resolve, reject) => {
    parseString(xml, options || {}, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

export class GetCardRefreshingLimitsService {
  private static readonly SOAP_ENDPOINT =
    process.env.SOAP_ENDPOINT ||
    'https://ws.efsllc.com/axis2/services/CardManagementWS/';
  private static readonly SOAP_TIMEOUT = parseInt(
    process.env.SOAP_TIMEOUT || '30000',
    10
  );

  /**
   * Fetch refreshing limits for a card
   * Returns null if policy doesn't allow refreshing limits
   */
  static async getCardRefreshingLimits(
    clientId: string,
    cardNumber: string
  ): Promise<GetCardRefreshingLimitsResponse> {
    try {
      logger.debug('Fetching WEX card refreshing limits', {
        clientId: clientId.substring(0, 10) + '...',
        cardNumber: cardNumber.substring(0, 10) + '...',
      });

      const request: GetCardRefreshingLimitsRequest = {
        clientId,
        cardNumber,
      };

      const soapEnvelope = this.createSoapEnvelope(request);

      const response = await axios.post(this.SOAP_ENDPOINT, soapEnvelope, {
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          SOAPAction: '""',
          Accept: 'text/xml',
          'User-Agent': 'Node.js SOAP Client',
        },
        timeout: this.SOAP_TIMEOUT,
        validateStatus: (status) => status < 600, // Accept all status codes
      });

      // Check for SOAP fault (policy doesn't allow refreshing limits)
      if (response.status === 500 && typeof response.data === 'string') {
        const faultDetails = await this.parseSoapFault(response.data);
        
        // If fault contains "does not allow Refreshing Limits", return null gracefully
        if (faultDetails && faultDetails.toLowerCase().includes('does not allow refreshing limits')) {
          logger.debug('Card policy does not allow refreshing limits', {
            cardNumber: cardNumber.substring(0, 10) + '...',
          });
          
          return {
            success: true,
            limits: null,
            message: 'Policy does not allow refreshing limits',
          };
        }
        
        // Other SOAP faults are actual errors
        throw new AppError(`SOAP Fault: ${faultDetails}`, 502);
      }

      if (response.status >= 400) {
        logger.error('SOAP HTTP Error:', {
          status: response.status,
          statusText: response.statusText,
        });

        throw new AppError(
          `SOAP service returned HTTP ${response.status}`,
          response.status >= 500 ? 502 : 400
        );
      }

      const result = await this.parseSoapResponse(response.data as string);

      logger.debug('WEX card refreshing limits fetched successfully');

      return result;
    } catch (error) {
      // If it's our graceful null response, pass it through
      if (error instanceof AppError && error.message.includes('does not allow refreshing limits')) {
        return {
          success: true,
          limits: null,
          message: 'Policy does not allow refreshing limits',
        };
      }

      logger.error('Failed to fetch WEX card refreshing limits', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to fetch card refreshing limits from WEX', 500);
    }
  }

  /**
   * Create SOAP envelope for getCardRefreshingLimits
   */
  private static createSoapEnvelope(request: GetCardRefreshingLimitsRequest): string {
    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:getCardRefreshingLimits>
      <clientId>${this.escapeXML(request.clientId)}</clientId>
      <cardNumber>${this.escapeXML(request.cardNumber)}</cardNumber>
    </com:getCardRefreshingLimits>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  /**
   * Parse SOAP response
   */
  private static async parseSoapResponse(
    soapResponse: string
  ): Promise<GetCardRefreshingLimitsResponse> {
    try {
      logger.debug('Starting SOAP response parsing');

      const parsed = (await parseXML(soapResponse, {
        explicitArray: true,
        ignoreAttrs: false,
        mergeAttrs: false,
      })) as any;

      // Navigate the SOAP envelope
      const envelope = parsed['soapenv:Envelope'];
      if (!envelope) {
        logger.error('No SOAP envelope found in response');
        throw new AppError('No SOAP envelope found', 502);
      }

      const body = envelope['soapenv:Body'];
      if (!body || !Array.isArray(body) || body.length === 0) {
        logger.error('No SOAP body found');
        throw new AppError('No SOAP body found', 502);
      }

      const responseData = body[0]['ns5:getCardRefreshingLimitsResponse'];
      if (!responseData || !Array.isArray(responseData) || responseData.length === 0) {
        logger.error('Missing getCardRefreshingLimitsResponse');
        throw new AppError('Missing response data', 502);
      }

      const result = responseData[0].result;
      if (!result || !Array.isArray(result) || result.length === 0) {
        logger.info('No result element found - returning null limits');
        return {
          success: true,
          limits: null,
          message: 'No refreshing limits found',
        };
      }

      const resultData = result[0];
      const limits = this.parseRefreshingLimits(resultData);

      logger.debug('Successfully parsed refreshing limits');

      return {
        success: true,
        limits,
      };
    } catch (error) {
      logger.error('SOAP response parsing error:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to parse SOAP response', 502);
    }
  }

  /**
   * Parse refreshing limits
   */
  private static parseRefreshingLimits(data: any): CardRefreshingLimits {
    return {
      dayCntLimit: this.parseNumber(data.dayCntLimit),
      dayAmtLimit: this.parseNumber(data.dayAmtLimit),
      weekCntLimit: this.parseNumber(data.weekCntLimit),
      weekAmtLimit: this.parseNumber(data.weekAmtLimit),
      monCntLimit: this.parseNumber(data.monCntLimit),
      monAmtLimit: this.parseNumber(data.monAmtLimit),
    };
  }

  /**
   * Parse SOAP fault
   */
  private static async parseSoapFault(soapFault: string): Promise<string> {
    try {
      const parsed = (await parseXML(soapFault)) as any;
      const envelope = parsed['soapenv:Envelope'] || parsed['soap:Envelope'];
      const fault =
        envelope?.['soapenv:Body']?.[0]?.['soapenv:Fault']?.[0] ||
        envelope?.['soap:Body']?.[0]?.['soap:Fault']?.[0];

      if (fault) {
        const faultString = fault['faultstring']?.[0] || 'Unknown fault';
        const faultCode = fault['faultcode']?.[0] || 'Unknown code';
        return `${faultCode}: ${faultString}`;
      }

      return 'Unable to parse SOAP fault';
    } catch (error) {
      return 'Failed to parse SOAP fault';
    }
  }

  // Helper parsing methods
  private static parseNumber(value: any): number {
    if (Array.isArray(value) && value.length > 0) {
      return parseFloat(value[0]) || 0;
    }
    return parseFloat(value) || 0;
  }

  private static escapeXML(unsafe: string): string {
    if (typeof unsafe !== 'string') {
      return String(unsafe);
    }
    return unsafe
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}