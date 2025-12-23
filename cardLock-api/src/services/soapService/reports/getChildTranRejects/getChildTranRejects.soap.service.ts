// src/services/soapService/reports/getChildTranRejects/getChildTranRejects.soap.service.ts

import axios from 'axios';
import { ParserOptions, parseString } from 'xml2js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { logger } from '../../../../config/logger.js';
import {
  GetChildTranRejectsRequest,
  GetChildTranRejectsResponse,
  RejectTransaction,
} from './getChildTranRejects.soap.interface.js';

const parseXML = (xml: string, options?: ParserOptions): Promise<any> => {
  return new Promise((resolve, reject) => {
    parseString(xml, options || {}, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

export class GetChildTranRejectsService {
  private static readonly SOAP_ENDPOINT =
    process.env.SOAP_ENDPOINT ||
    'https://ws.efsllc.com/axis2/services/CardManagementWS/';
  private static readonly SOAP_TIMEOUT = parseInt(
    process.env.SOAP_TIMEOUT || '30000',
    10
  );

  /**
   * Fetch rejected transactions
   */
  static async getChildTranRejects(
    clientId: string,
    startDate: string,
    endDate: string
  ): Promise<GetChildTranRejectsResponse> {
    try {
      logger.debug('Fetching WEX reject transactions', {
        clientId: clientId.substring(0, 10) + '...',
        startDate,
        endDate,
      });

      const request: GetChildTranRejectsRequest = {
        clientId,
        startDate,
        endDate,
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

      logger.info('WEX reject transactions fetched successfully', {
        count: result.rejects.length,
      });

      return result;
    } catch (error) {
      logger.error('Failed to fetch WEX reject transactions', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to fetch reject transactions from WEX', 500);
    }
  }

  /**
   * Create SOAP envelope for getChildTranRejects
   */
  private static createSoapEnvelope(request: GetChildTranRejectsRequest): string {
    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:getChildTranRejects>
      <clientId>${this.escapeXML(request.clientId)}</clientId>
      <startDate>${this.escapeXML(request.startDate)}</startDate>
      <endDate>${this.escapeXML(request.endDate)}</endDate>
    </com:getChildTranRejects>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  /**
   * Parse SOAP response
   */
  private static async parseSoapResponse(
    soapResponse: string
  ): Promise<GetChildTranRejectsResponse> {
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

      const responseData = body[0]['ns5:getChildTranRejectsResponse'];
      if (!responseData || !Array.isArray(responseData) || responseData.length === 0) {
        logger.error('Missing getChildTranRejectsResponse');
        throw new AppError('Missing response data', 502);
      }

      const childTranRejects = responseData[0].childTranRejects;
      
      // Handle empty response (no rejects)
      if (!childTranRejects || !Array.isArray(childTranRejects) || childTranRejects.length === 0) {
        logger.info('No reject transactions found');
        return {
          success: true,
          rejects: [],
          totalCount: 0,
          message: 'No reject transactions found for the specified date range',
        };
      }

      logger.debug(`Found ${childTranRejects.length} reject transaction(s) to parse`);

      const rejects = childTranRejects.map((val: any, index: number) => {
        try {
          return this.parseRejectTransaction(val);
        } catch (error) {
          logger.error(`Error parsing reject transaction at index ${index}:`, {
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          throw error;
        }
      });

      logger.info(`Successfully parsed ${rejects.length} reject transaction(s)`);

      return {
        success: true,
        rejects,
        totalCount: rejects.length,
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
   * Parse individual reject transaction
   */
  private static parseRejectTransaction(data: any): RejectTransaction {
    return {
      carrierID: this.parseNumber(data.carrierID),
      tranDate: this.parseString(data.tranDate),
      cardNum: this.parseString(data.cardNum),
      invoice: this.parseString(data.invoice),
      locId: this.parseNumber(data.locId),
      locName: this.parseString(data.locName),
      locCity: this.parseString(data.locCity),
      locState: this.parseString(data.locState),
      errorCode: this.parseNumber(data.errorCode),
      errorDesc: this.parseString(data.errorDesc),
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