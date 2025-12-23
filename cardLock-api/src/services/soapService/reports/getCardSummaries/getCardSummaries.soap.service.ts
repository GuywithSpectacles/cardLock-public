// src/services/soapService/reports/getCardSummaries/getCardSummaries.soap.service.ts
// PHASE 2: Get card details to enrich reject transactions

import axios from 'axios';
import { ParserOptions, parseString } from 'xml2js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { logger } from '../../../../config/logger.js';
import {
  GetCardSummariesRequest,
  GetCardSummariesResponse,
  CardSummary,
} from './getCardSummaries.soap.interface.js';

const parseXML = (xml: string, options?: ParserOptions): Promise<any> => {
  return new Promise((resolve, reject) => {
    parseString(xml, options || {}, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

export class GetCardSummariesService {
  private static readonly SOAP_ENDPOINT =
    process.env.SOAP_ENDPOINT ||
    'https://ws.efsllc.com/axis2/services/CardManagementWS/';
  private static readonly SOAP_TIMEOUT = parseInt(
    process.env.SOAP_TIMEOUT || '30000',
    10
  );

  /**
   * Fetch card summaries
   */
  static async getCardSummaries(
    clientId: string,
    type?: string,
    searchParam?: string,
    payrUse?: string
  ): Promise<GetCardSummariesResponse> {
    try {
      logger.info('Fetching WEX card summaries', {
        clientId: clientId.substring(0, 10) + '...',
        filters: { type, searchParam, payrUse },
      });

      const request: GetCardSummariesRequest = {
        clientId,
        request: {
          type,
          searchParam,
          payrUse,
        },
      };

      const soapEnvelope = this.createSoapEnvelope(request);

      logger.info('SOAP Envelope for getCardSummaries:', {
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
        validateStatus: () => true,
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

      logger.info('SOAP Response Preview:', {
        dataLength: typeof response.data === 'string' ? response.data.length : 0,
        preview: typeof response.data === 'string' ? response.data.substring(0, 500) : 'Not a string',
      });

      const result = await this.parseSoapResponse(response.data as string);

      logger.info('WEX card summaries fetched successfully', {
        count: result.cards.length,
      });

      return result;
    } catch (error) {
      logger.error('Failed to fetch WEX card summaries', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to fetch card summaries from WEX', 500);
    }
  }

  /**
   * Create SOAP envelope for getCardSummaries
   * Match SOAP UI structure with empty tags for optional fields
   */
  private static createSoapEnvelope(request: GetCardSummariesRequest): string {
    const { type, searchParam, payrUse } = request.request || {};

    const typeValue = type ? this.escapeXML(type) : '';
    const searchParamValue = searchParam ? this.escapeXML(searchParam) : '';
    const payrUseValue = payrUse ? this.escapeXML(payrUse) : '';

    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:getCardSummaries>
      <clientId>${this.escapeXML(request.clientId)}</clientId>
      <request>
        <type>${typeValue}</type>
        <searchParam>${searchParamValue}</searchParam>
        <payrUse>${payrUseValue}</payrUse>
      </request>
    </com:getCardSummaries>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  /**
   * Parse SOAP response
   */
  private static async parseSoapResponse(
    soapResponse: string
  ): Promise<GetCardSummariesResponse> {
    try {
      logger.debug('Starting SOAP response parsing for getCardSummaries');

      const parsed = (await parseXML(soapResponse, {
        explicitArray: true,
        ignoreAttrs: false,
        mergeAttrs: false,
      })) as any;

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

      const responseData = body[0]['ns5:getCardSummariesResponse'];
      if (!responseData || !Array.isArray(responseData) || responseData.length === 0) {
        logger.error('Missing getCardSummariesResponse');
        throw new AppError('Missing response data', 502);
      }

      const result = responseData[0].result;

      if (!result || !Array.isArray(result) || result.length === 0) {
        logger.info('No card summaries found');
        return {
          success: true,
          cards: [],
          totalCount: 0,
          message: 'No card summaries found',
        };
      }

      const values = result[0].value;
      if (!values || !Array.isArray(values) || values.length === 0) {
        logger.info('No card summary values found');
        return {
          success: true,
          cards: [],
          totalCount: 0,
          message: 'No card summaries found',
        };
      }

      logger.debug(`Found ${values.length} card(s) to parse`);

      const cards = values.map((val: any, index: number) => {
        try {
          return this.parseCardSummary(val);
        } catch (error) {
          logger.error(`Error parsing card summary at index ${index}:`, {
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          throw error;
        }
      });

      logger.info(`Successfully parsed ${cards.length} card summary(ies)`);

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
   * Parse individual card summary
   */
  private static parseCardSummary(data: any): CardSummary {
    return {
      cardNumber: this.parseString(data.cardNumber),
      policyNumber: this.parseNumber(data.policyNumber),
      companyXref: this.parseString(data.companyXRef),
      unitNumber: this.parseString(data.unitNumber),
      driverId: this.parseString(data.driverId),
      driverName: this.parseString(data.driverName),
      override: this.parseBoolean(data.override),
      beingOverridden: this.parseBoolean(data.beingOverridden),
      status: this.parseString(data.status),
      payrollStatus: this.parseString(data.payrollStatus),
      payrollUse: this.parseString(data.payrollUse),
      gpsid: this.parseString(data.gpsid),
      vin: this.parseString(data.vin),
      zid: this.parseString(data.zid),
      infosrc: this.parseString(data.infosrc),
      policySubfleet: this.parseString(data.policySubfleet),
      cardSubfleet: this.parseString(data.cardSubfleet),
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
    // Check for xsi:nil attribute
    if (value && value.$ && value.$['xsi:nil'] === '1') {
      return '';
    }
    if (Array.isArray(value) && value.length > 0) {
      const val = value[0];
      if (val && val.$ && val.$['xsi:nil'] === '1') {
        return '';
      }
      return String(val || '');
    }
    return String(value || '');
  }

  private static parseNumber(value: any): number {
    if (Array.isArray(value) && value.length > 0) {
      return parseFloat(value[0]) || 0;
    }
    return parseFloat(value) || 0;
  }

  private static parseBoolean(value: any): boolean {
    if (Array.isArray(value) && value.length > 0) {
      return value[0] === 'true' || value[0] === true || value[0] === '1' || value[0] === 1;
    }
    return value === 'true' || value === true || value === '1' || value === 1;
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