// src/services/soapService/reports/getCardSummariesV2/getCardSummariesV2.soap.service.ts

import axios from 'axios';
import { ParserOptions, parseString } from 'xml2js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { logger } from '../../../../config/logger.js';
import {
  GetCardSummariesV2Request,
  GetCardSummariesV2Response,
  CardSummary,
} from './getCardSummariesV2.soap.interface.js';

const parseXML = (xml: string, options?: ParserOptions): Promise<any> => {
  return new Promise((resolve, reject) => {
    parseString(xml, options || {}, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

export class GetCardSummariesV2Service {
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
    payrUse: 'B' | 'P' | 'N' = 'B'
  ): Promise<GetCardSummariesV2Response> {
    try {
      logger.debug('Fetching WEX card summaries', {
        clientId: clientId.substring(0, 10) + '...',
        payrUse,
      });

      const request: GetCardSummariesV2Request = {
        clientId,
        payrUse,
        filter: {
          type: 'STATUS',
          searchParam: 'A', // Active cards only
        },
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

      logger.info('WEX card summaries fetched successfully', {
        count: result.cards.length,
      });

      return result;
    } catch (error) {
      logger.error('Failed to fetch WEX card summaries', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to fetch card summaries from WEX', 500);
    }
  }

  /**
   * Create SOAP envelope for getCardSummariesV2
   */
  private static createSoapEnvelope(request: GetCardSummariesV2Request): string {
    const filterClause = request.filter
      ? `<filter>
           <clause>
             <type>${this.escapeXML(request.filter.type)}</type>
             <searchParam>${this.escapeXML(request.filter.searchParam)}</searchParam>
           </clause>
         </filter>`
      : '';

    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:getCardSummariesV2>
      <clientId>${this.escapeXML(request.clientId)}</clientId>
      <request>
        <payrUse>${this.escapeXML(request.payrUse)}</payrUse>
        ${filterClause}
      </request>
    </com:getCardSummariesV2>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  /**
   * Parse SOAP response
   */
  private static async parseSoapResponse(
    soapResponse: string
  ): Promise<GetCardSummariesV2Response> {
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

      const responseData = body[0]['ns5:getCardSummariesV2Response'];
      if (!responseData || !Array.isArray(responseData) || responseData.length === 0) {
        logger.error('Missing getCardSummariesV2Response');
        throw new AppError('Missing response data', 502);
      }

      const result = responseData[0].result;

      // Handle empty response
      if (!result || !Array.isArray(result) || result.length === 0) {
        logger.info('No card summaries found');
        return {
          success: true,
          cards: [],
          totalCount: 0,
          message: 'No card summaries found',
        };
      }

      logger.debug(`Found ${result.length} card(s) to parse`);

      const cards = result.map((val: any, index: number) => {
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
      companyXref: this.parseString(data.companyXref),
      unitNumber: this.parseString(data.unitNumber),
      driverId: this.parseString(data.driverId),
      driverName: this.parseString(data.driverName),
      override: this.parseBoolean(data.override),
      beingOverridden: this.parseBoolean(data.beingOverridden),
      status: this.parseString(data.status),
      payrollStatus: this.parseString(data.payrollStatus),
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