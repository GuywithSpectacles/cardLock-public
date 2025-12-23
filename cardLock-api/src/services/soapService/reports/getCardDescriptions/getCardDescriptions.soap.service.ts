// src/services/soapService/reports/getCardDescriptions/getCardDescriptions.soap.service.ts

import axios from 'axios';
import { ParserOptions, parseString } from 'xml2js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { logger } from '../../../../config/logger.js';
import {
  GetCardDescriptionsRequest,
  GetCardDescriptionsResponse,
  CardDescription,
} from './getCardDescriptions.soap.interface.js';

const parseXML = (xml: string, options?: ParserOptions): Promise<any> => {
  return new Promise((resolve, reject) => {
    parseString(xml, options || {}, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

export class GetCardDescriptionsService {
  private static readonly SOAP_ENDPOINT =
    process.env.SOAP_ENDPOINT ||
    'https://ws.efsllc.com/axis2/services/CardManagementWS/';
  private static readonly SOAP_TIMEOUT = parseInt(
    process.env.SOAP_TIMEOUT || '30000',
    10
  );

  /**
   * Fetch card descriptions created since a certain date
   */
  static async getCardDescriptions(
    clientId: string,
    createdSince: string
  ): Promise<GetCardDescriptionsResponse> {
    try {
      logger.debug('Fetching WEX card descriptions', {
        clientId: clientId.substring(0, 10) + '...',
        createdSince,
      });

      const request: GetCardDescriptionsRequest = {
        clientId,
        createdSince,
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

      logger.info('WEX card descriptions fetched successfully', {
        count: result.cards.length,
      });

      return result;
    } catch (error) {
      logger.error('Failed to fetch WEX card descriptions', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to fetch card descriptions from WEX', 500);
    }
  }

  /**
   * Create SOAP envelope for getCardDescriptions
   */
  private static createSoapEnvelope(request: GetCardDescriptionsRequest): string {
    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:getCardDescriptions>
      <clientId>${this.escapeXML(request.clientId)}</clientId>
      <createdSince>${this.escapeXML(request.createdSince)}</createdSince>
    </com:getCardDescriptions>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  /**
   * Parse SOAP response
   */
  private static async parseSoapResponse(
    soapResponse: string
  ): Promise<GetCardDescriptionsResponse> {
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

      const responseData = body[0]['ns5:getCardDescriptionsResponse'];
      if (!responseData || !Array.isArray(responseData) || responseData.length === 0) {
        logger.error('Missing getCardDescriptionsResponse');
        throw new AppError('Missing response data', 502);
      }

      const result = responseData[0].result;
      if (!result || !Array.isArray(result) || result.length === 0) {
        logger.info('No result element found - returning empty cards');
        return {
          success: true,
          cards: [],
          totalCount: 0,
          message: 'No cards found',
        };
      }

      // Get the value array
      const resultData = result[0];
      const values = resultData.value;

      if (!values || !Array.isArray(values) || values.length === 0) {
        logger.info('No card values found');
        return {
          success: true,
          cards: [],
          totalCount: 0,
          message: 'No cards found',
        };
      }

      logger.debug(`Found ${values.length} card(s) to parse`);

      const cards = values.map((val: any, index: number) => {
        try {
          return this.parseCardDescription(val);
        } catch (error) {
          logger.error(`Error parsing card at index ${index}:`, {
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          throw error;
        }
      });

      logger.info(`Successfully parsed ${cards.length} card(s)`);

      return {
        success: true,
        cards,
        totalCount: cards.length,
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
   * Parse individual card description
   */
  private static parseCardDescription(data: any): CardDescription {
    return {
      cardNumber: this.parseString(data.cardNumber),
      companyXRef: this.parseNullableString(data.companyXRef),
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
  private static parseString(value: any): string {
    if (Array.isArray(value) && value.length > 0) {
      return String(value[0] || '');
    }
    return String(value || '');
  }

  private static parseNullableString(value: any): string | null {
    if (Array.isArray(value) && value.length > 0) {
      const val = value[0];
      if (val && typeof val === 'object' && val.$?.['xsi:nil'] === '1') {
        return null;
      }
      return String(val || '');
    }
    return null;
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