// src/services/soapService/reports/getCardV2/getCardV2.soap.service.ts

import axios from 'axios';
import { ParserOptions, parseString } from 'xml2js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { logger } from '../../../../config/logger.js';
import {
  GetCardV2Request,
  GetCardV2Response,
  CardV2Data,
  CardHeader,
  CardInfo,
  CardLimit,
} from './getCardV2.soap.interface.js';

const parseXML = (xml: string, options?: ParserOptions): Promise<any> => {
  return new Promise((resolve, reject) => {
    parseString(xml, options || {}, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

export class GetCardV2Service {
  private static readonly SOAP_ENDPOINT =
    process.env.SOAP_ENDPOINT ||
    'https://ws.efsllc.com/axis2/services/CardManagementWS/';
  private static readonly SOAP_TIMEOUT = parseInt(
    process.env.SOAP_TIMEOUT || '30000',
    10
  );

  /**
   * Fetch detailed card information
   */
  static async getCard(
    clientId: string,
    cardNumber: string
  ): Promise<GetCardV2Response> {
    try {
      logger.debug('Fetching WEX card details (v2)', {
        clientId: clientId.substring(0, 10) + '...',
        cardNumber: cardNumber.substring(0, 10) + '...',
      });

      const request: GetCardV2Request = {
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

      logger.debug('WEX card details fetched successfully');

      return result;
    } catch (error) {
      logger.error('Failed to fetch WEX card details', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to fetch card details from WEX', 500);
    }
  }

  /**
   * Create SOAP envelope for getCardv2
   */
  private static createSoapEnvelope(request: GetCardV2Request): string {
    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:getCardv2>
      <clientId>${this.escapeXML(request.clientId)}</clientId>
      <cardNumber>${this.escapeXML(request.cardNumber)}</cardNumber>
    </com:getCardv2>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  /**
   * Parse SOAP response
   */
  private static async parseSoapResponse(
    soapResponse: string
  ): Promise<GetCardV2Response> {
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

      const responseData = body[0]['ns5:getCardv2Response'];
      if (!responseData || !Array.isArray(responseData) || responseData.length === 0) {
        logger.error('Missing getCardv2Response');
        throw new AppError('Missing response data', 502);
      }

      const result = responseData[0].result;
      if (!result || !Array.isArray(result) || result.length === 0) {
        logger.info('No result element found - card not found');
        return {
          success: true,
          card: null,
          message: 'Card not found',
        };
      }

      const resultData = result[0];
      const card = this.parseCardV2Data(resultData);

      logger.debug('Successfully parsed card details');

      return {
        success: true,
        card,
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
   * Parse card v2 data
   */
  private static parseCardV2Data(data: any): CardV2Data {
    return {
      cardNumber: this.parseString(data.cardNumber),
      header: this.parseCardHeader(data.header?.[0] || {}),
      infos: this.parseArray(data.infos, this.parseCardInfo.bind(this)),
      limits: this.parseArray(data.limits, this.parseCardLimit.bind(this)),
      locationGroups: this.parseArray(data.locationGroups, (val: any) => this.parseNumber(val)),
      timeRestrictions: this.parseArray(data.timeRestrictions, (val: any) => val),
    };
  }

  /**
   * Parse card header
   */
  private static parseCardHeader(data: any): CardHeader {
    return {
      companyXRef: this.parseNullableString(data.companyXRef),
      handEnter: this.parseString(data.handEnter),
      infoSource: this.parseString(data.infoSource),
      limitSource: this.parseString(data.limitSource),
      locationOverride: this.parseNumber(data.locationOverride),
      locationSource: this.parseString(data.locationSource),
      overrideAllLocations: this.parseBoolean(data.overrideAllLocations),
      originalStatus: this.parseNullableString(data.originalStatus),
      payrollStatus: this.parseString(data.payrollStatus),
      override: this.parseNumber(data.override),
      policyNumber: this.parseNumber(data.policyNumber),
      status: this.parseString(data.status),
      timeSource: this.parseString(data.timeSource),
      lastUsedDate: this.parseNullableString(data.lastUsedDate),
      lastTransaction: this.parseNumber(data.lastTransaction) || null,
      payrollUse: this.parseString(data.payrollUse),
      payrollAtm: this.parseString(data.payrollAtm),
      payrollChk: this.parseString(data.payrollChk),
      payrollAch: this.parseString(data.payrollAch),
      payrollWire: this.parseString(data.payrollWire),
      payrollDebit: this.parseString(data.payrollDebit),
    };
  }

  /**
   * Parse card info (prompts)
   */
  private static parseCardInfo(data: any): CardInfo {
    return {
      infoId: this.parseString(data.infoId),
      lengthCheck: this.parseBoolean(data.lengthCheck),
      matchValue: this.parseNullableString(data.matchValue),
      maximum: this.parseNumber(data.maximum),
      minimum: this.parseNumber(data.minimum),
      reportValue: this.parseNullableString(data.reportValue),
      validationType: this.parseString(data.validationType),
      value: this.parseNumber(data.value),
    };
  }

  /**
   * Parse card limit
   */
  private static parseCardLimit(data: any): CardLimit {
    return {
      category: this.parseString(data.category),
      hours: this.parseNumber(data.hours),
      limit: this.parseNumber(data.limit),
      minHours: this.parseNumber(data.minHours),
      source: this.parseString(data.source),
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

  private static parseNumber(value: any): number {
    if (Array.isArray(value) && value.length > 0) {
      return parseFloat(value[0]) || 0;
    }
    return parseFloat(value) || 0;
  }

  private static parseBoolean(value: any): boolean {
    if (Array.isArray(value) && value.length > 0) {
      return value[0] === 'true' || value[0] === true;
    }
    return value === 'true' || value === true;
  }

  private static parseArray<T>(
    value: any,
    parser: (item: any) => T
  ): T[] {
    if (!value || !Array.isArray(value)) {
      return [];
    }
    return value.map(parser);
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