// src/services/soapService/reports/SetCardPin/setCardPin.soap.service.ts

import axios from 'axios';
import { ParserOptions, parseString } from 'xml2js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { logger } from '../../../../config/logger.js';
import {
  SetCardPinRequest,
  SetCardPinResponse,
} from './setCardPin.soap.interface.js';

const parseXML = (xml: string, options?: ParserOptions): Promise<any> => {
  return new Promise((resolve, reject) => {
    parseString(xml, options || {}, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

export class SetCardPinService {
  private static readonly SOAP_ENDPOINT =
    process.env.SOAP_ENDPOINT ||
    'https://ws.efsllc.com/axis2/services/CardManagementWS/';
  private static readonly SOAP_TIMEOUT = parseInt(
    process.env.SOAP_TIMEOUT || '30000',
    10
  );

  /**
   * Set card PIN
   */
  static async setCardPin(
    clientId: string,
    cardNum: string,
    newPin: string
  ): Promise<SetCardPinResponse> {
    try {
      logger.info('Setting card PIN', {
        clientId: clientId.substring(0, 10) + '...',
        cardNum: cardNum.substring(0, 10) + '...',
      });

      const request: SetCardPinRequest = {
        clientId,
        cardNum,
        newPin,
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
        validateStatus: (status) => status < 500,
      });

      if (response.status >= 400) {
        logger.error('SOAP HTTP Error:', {
          status: response.status,
          statusText: response.statusText,
        });

        if (response.status === 500 && typeof response.data === 'string') {
          const faultDetails = await this.parseSoapFault(response.data);
          if (faultDetails) {
            throw new AppError(`SOAP Fault: ${faultDetails}`, 502);
          }
        }

        throw new AppError(
          `SOAP service returned HTTP ${response.status}`,
          response.status >= 500 ? 502 : 400
        );
      }

      const result = await this.parseSoapResponse(response.data as string);

      logger.info('Card PIN set successfully');

      return result;
    } catch (error) {
      logger.error('Failed to set card PIN', {
        cardNum: cardNum.substring(0, 10) + '...',
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to set card PIN', 500);
    }
  }

  /**
   * Create SOAP envelope for setCardPin
   */
  private static createSoapEnvelope(request: SetCardPinRequest): string {
    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:setCardPin>
      <clientId>${this.escapeXML(request.clientId)}</clientId>
      <cardNum>${this.escapeXML(request.cardNum)}</cardNum>
      <newPin>${this.escapeXML(request.newPin)}</newPin>
    </com:setCardPin>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  /**
   * Parse SOAP response
   */
  private static async parseSoapResponse(
    soapResponse: string
  ): Promise<SetCardPinResponse> {
    try {
      const parsed = (await parseXML(soapResponse, {
        explicitArray: true,
        ignoreAttrs: false,
        mergeAttrs: false,
      })) as any;

      const envelope = parsed['soapenv:Envelope'];
      if (!envelope) {
        throw new AppError('No SOAP envelope found', 502);
      }

      const body = envelope['soapenv:Body'];
      if (!body || !Array.isArray(body) || body.length === 0) {
        throw new AppError('No SOAP body found', 502);
      }

      const responseData = body[0]['ns5:setCardPinResponse'];
      if (!responseData) {
        throw new AppError('Missing setCardPinResponse', 502);
      }

      const result = responseData[0]?.result?.[0];
      
      // Check for error (-1 indicates error)
      if (result === '-1') {
        throw new AppError('WEX returned error: PIN cannot be the last 4 digits of card', 400);
      }

      return {
        success: true,
        pin: result || '',
        message: 'Card PIN set successfully',
      };
    } catch (error) {
      logger.error('SOAP response parsing error:', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to parse SOAP response', 502);
    }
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