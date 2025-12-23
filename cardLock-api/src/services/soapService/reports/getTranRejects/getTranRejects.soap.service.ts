// src/services/soapService/reports/getTranRejects/getTranRejects.soap.service.ts
// PHASE 1: Focus on getting getTranRejects working ONLY

import axios from 'axios';
import { ParserOptions, parseString } from 'xml2js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { logger } from '../../../../config/logger.js';
import {
  GetTranRejectsRequest,
  GetTranRejectsResponse,
  RejectTransaction,
} from './getTranRejects.soap.interface.js';

const parseXML = (xml: string, options?: ParserOptions): Promise<any> => {
  return new Promise((resolve, reject) => {
    parseString(xml, options || {}, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

export class GetTranRejectsService {
  private static readonly SOAP_ENDPOINT =
    process.env.SOAP_ENDPOINT ||
    'https://ws.efsllc.com/axis2/services/CardManagementWS/';
  private static readonly SOAP_TIMEOUT = parseInt(
    process.env.SOAP_TIMEOUT || '30000',
    10
  );

  /**
   * Format date to WEX expected format: YYYY-MM-DDThh:mm:ss.000-hh:mm
   * Example: 2025-10-01T00:00:00.000-05:00
   */
  private static formatDateForWex(dateStr: string): string {
    const date = new Date(dateStr);
    
    // Get UTC components
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    const hours = String(date.getUTCHours()).padStart(2, '0');
    const minutes = String(date.getUTCMinutes()).padStart(2, '0');
    const seconds = String(date.getUTCSeconds()).padStart(2, '0');
    
    // Get timezone offset
    const offset = -date.getTimezoneOffset();
    const offsetHours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0');
    const offsetMinutes = String(Math.abs(offset) % 60).padStart(2, '0');
    const offsetSign = offset >= 0 ? '+' : '-';
    
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.000${offsetSign}${offsetHours}:${offsetMinutes}`;
  }

  /**
   * Fetch rejected transactions using getTranRejects API
   */
  static async getTranRejects(
    clientId: string,
    startDate: string,
    endDate: string,
    cardNum?: string,
    invoice?: string,
    locationId?: string
  ): Promise<GetTranRejectsResponse> {
    try {
      // Format dates for WEX
      const formattedStartDate = this.formatDateForWex(startDate);
      const formattedEndDate = this.formatDateForWex(endDate);

      logger.info('Fetching WEX reject transactions (getTranRejects)', {
        clientId: clientId.substring(0, 10) + '...',
        originalDates: { startDate, endDate },
        formattedDates: { formattedStartDate, formattedEndDate },
        filters: { cardNum, invoice, locationId },
      });

      const request: GetTranRejectsRequest = {
        clientId,
        search: {
          startDate: formattedStartDate,
          endDate: formattedEndDate,
          cardNum,
          invoice,
          locationId,
        },
      };

      const soapEnvelope = this.createSoapEnvelope(request);

      // Log the full SOAP envelope for debugging
      logger.info('SOAP Envelope for getTranRejects:', {
        envelope: soapEnvelope,
      });

      const response = await axios.post(this.SOAP_ENDPOINT, soapEnvelope, {
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          SOAPAction: '""',
          Accept: 'text/xml',
          'User-Agent': 'Node.js SOAP Client',
        },
        timeout: this.SOAP_TIMEOUT,
        validateStatus: () => true, // Accept all status codes to inspect response
      });

      logger.info('SOAP Response Status:', {
        status: response.status,
        statusText: response.statusText,
      });

      if (response.status >= 400) {
        logger.error('SOAP HTTP Error:', {
          status: response.status,
          statusText: response.statusText,
          fullResponse: response.data,
        });

        if (response.status === 500 && typeof response.data === 'string') {
          const faultDetails = await this.parseSoapFault(response.data);
          if (faultDetails) {
            logger.error('SOAP Fault Details:', { faultDetails });
            throw new AppError(`SOAP Fault: ${faultDetails}`, 502);
          }
        }

        throw new AppError(
          `SOAP service returned HTTP ${response.status}`,
          response.status >= 500 ? 502 : 400
        );
      }

      // Log successful response for debugging
      logger.info('SOAP Response Preview:', {
        dataLength: typeof response.data === 'string' ? response.data.length : 0,
        preview: typeof response.data === 'string' ? response.data.substring(0, 1000) : 'Not a string',
      });

      const result = await this.parseSoapResponse(response.data as string);

      logger.info('WEX reject transactions fetched successfully', {
        count: result.rejects.length,
      });

      return result;
    } catch (error) {
      logger.error('Failed to fetch WEX reject transactions', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to fetch reject transactions from WEX', 500);
    }
  }

  /**
   * Create SOAP envelope for getTranRejects
   * IMPORTANT: WEX requires <search> wrapper AND empty tags for optional fields
   * Match SOAP UI structure exactly
   */
  private static createSoapEnvelope(request: GetTranRejectsRequest): string {
    const { search } = request;

    // Always include all fields, use empty tags if no value (matching SOAP UI)
    const cardNumValue = search.cardNum ? this.escapeXML(search.cardNum) : '';
    const invoiceValue = search.invoice ? this.escapeXML(search.invoice) : '';
    const locationIdValue = search.locationId ? this.escapeXML(search.locationId) : '';

    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:getTranRejects>
      <clientId>${this.escapeXML(request.clientId)}</clientId>
      <search>
        <startDate>${this.escapeXML(search.startDate)}</startDate>
        <endDate>${this.escapeXML(search.endDate)}</endDate>
        <cardNum>${cardNumValue}</cardNum>
        <invoice>${invoiceValue}</invoice>
        <locationId>${locationIdValue}</locationId>
      </search>
    </com:getTranRejects>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  /**
   * Parse SOAP response
   */
  private static async parseSoapResponse(
    soapResponse: string
  ): Promise<GetTranRejectsResponse> {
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

      const responseData = body[0]['ns5:getTranRejectsResponse'];
      if (!responseData || !Array.isArray(responseData) || responseData.length === 0) {
        logger.error('Missing getTranRejectsResponse');
        throw new AppError('Missing response data', 502);
      }

      const result = responseData[0].result;
      
      // Handle empty response (no rejects)
      if (!result || !Array.isArray(result) || result.length === 0) {
        logger.info('No reject transactions found');
        return {
          success: true,
          rejects: [],
          totalCount: 0,
          message: 'No reject transactions found for the specified date range',
        };
      }

      // Extract values array
      const values = result[0].value;
      if (!values || !Array.isArray(values) || values.length === 0) {
        logger.info('No reject transaction values found');
        return {
          success: true,
          rejects: [],
          totalCount: 0,
          message: 'No reject transactions found for the specified date range',
        };
      }

      logger.debug(`Found ${values.length} reject transaction(s) to parse`);

      const rejects = values.map((val: any, index: number) => {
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
      tranDate: this.parseString(data.tranDate),
      cardNum: this.parseString(data.cardNum),
      invoice: this.parseString(data.invoice),
      locId: this.parseNumber(data.locId),
      locName: this.parseString(data.locName),
      locCity: this.parseString(data.locCity),
      locState: this.parseString(data.locState),
      errorCode: this.parseNumber(data.errorCode),
      errorDesc: this.parseString(data.errorDesc),
      unit: this.parseOptionalString(data.unit),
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

  private static parseOptionalString(value: any): string {
    // Check for xsi:nil attribute
    if (value && value.$ && value.$['xsi:nil'] === '1') {
      return '';
    }
    if (Array.isArray(value) && value.length > 0) {
      const val = value[0];
      if (val && val.$ && val.$['xsi:nil'] === '1') {
        return '';
      }
      return val ? String(val) : '';
    }
    return value ? String(value) : '';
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