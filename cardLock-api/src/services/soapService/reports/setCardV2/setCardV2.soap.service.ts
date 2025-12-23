// src/services/soapService/reports/setCardV2/setCardV2.soap.service.ts

import axios from 'axios';
import { ParserOptions, parseString } from 'xml2js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { logger } from '../../../../config/logger.js';
import {
  SetCardV2Request,
  SetCardV2Response,
} from './setCardV2.soap.interface.js';
import type { CardV2Data, CardInfo, CardLimit } from '../getCardV2/getCardV2.soap.interface.js';

const parseXML = (xml: string, options?: ParserOptions): Promise<any> => {
  return new Promise((resolve, reject) => {
    parseString(xml, options || {}, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

export class SetCardV2Service {
  private static readonly SOAP_ENDPOINT =
    process.env.SOAP_ENDPOINT ||
    'https://ws.efsllc.com/axis2/services/CardManagementWS/';
  private static readonly SOAP_TIMEOUT = parseInt(
    process.env.SOAP_TIMEOUT || '30000',
    10
  );

  /**
   * Update card information
   */
  static async setCard(
    clientId: string,
    card: CardV2Data
  ): Promise<SetCardV2Response> {
    try {
      logger.info('Updating WEX card', {
        clientId: clientId.substring(0, 10) + '...',
        cardNumber: card.cardNumber.substring(0, 10) + '...',
      });

      const request: SetCardV2Request = {
        clientId,
        card,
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

      logger.info('WEX card updated successfully');

      return result;
    } catch (error) {
      logger.error('Failed to update WEX card', {
        cardNumber: card.cardNumber.substring(0, 10) + '...',
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to update card', 500);
    }
  }

  /**
   * Create SOAP envelope for setCardv2
   */
  private static createSoapEnvelope(request: SetCardV2Request): string {
    const { clientId, card } = request;
    const h = card.header;

    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:setCardv2>
      <clientId>${this.escapeXML(clientId)}</clientId>
      <card>
        <cardNumber>${this.escapeXML(card.cardNumber)}</cardNumber>
        <header>
          ${h.companyXRef ? `<companyXRef>${this.escapeXML(h.companyXRef)}</companyXRef>` : '<companyXRef/>'}
          <handEnter>${this.escapeXML(h.handEnter)}</handEnter>
          <infoSource>${this.escapeXML(h.infoSource)}</infoSource>
          <limitSource>${this.escapeXML(h.limitSource)}</limitSource>
          <locationOverride>${h.locationOverride}</locationOverride>
          <locationSource>${this.escapeXML(h.locationSource)}</locationSource>
          <overrideAllLocations>${h.overrideAllLocations}</overrideAllLocations>
          ${h.originalStatus ? `<originalStatus>${this.escapeXML(h.originalStatus)}</originalStatus>` : '<originalStatus/>'}
          <payrollStatus>${this.escapeXML(h.payrollStatus)}</payrollStatus>
          <override>${h.override}</override>
          <policyNumber>${h.policyNumber}</policyNumber>
          <status>${this.escapeXML(h.status)}</status>
          <timeSource>${this.escapeXML(h.timeSource)}</timeSource>
          ${h.lastUsedDate ? `<lastUsedDate>${this.escapeXML(h.lastUsedDate)}</lastUsedDate>` : '<lastUsedDate/>'}
          ${h.lastTransaction ? `<lastTransaction>${h.lastTransaction}</lastTransaction>` : '<lastTransaction/>'}
          <payrollUse>${this.escapeXML(h.payrollUse)}</payrollUse>
          <payrollAtm>${this.escapeXML(h.payrollAtm)}</payrollAtm>
          <payrollChk>${this.escapeXML(h.payrollChk)}</payrollChk>
          <payrollAch>${this.escapeXML(h.payrollAch)}</payrollAch>
          <payrollWire>${this.escapeXML(h.payrollWire)}</payrollWire>
          <payrollDebit>${this.escapeXML(h.payrollDebit)}</payrollDebit>
        </header>
        ${this.buildInfosXML(card.infos)}
        ${this.buildLimitsXML(card.limits || [])}
        ${this.buildLocationGroupsXML(card.locationGroups || [])}
        ${this.buildTimeRestrictionsXML(card.timeRestrictions || [])}
      </card>
    </com:setCardv2>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  private static buildInfosXML(infos: CardInfo[]): string {
    return infos
      .map(
        (info) => `
        <infos>
          <infoId>${this.escapeXML(info.infoId)}</infoId>
          <lengthCheck>${info.lengthCheck}</lengthCheck>
          ${info.matchValue ? `<matchValue>${this.escapeXML(info.matchValue)}</matchValue>` : '<matchValue/>'}
          <maximum>${info.maximum}</maximum>
          <minimum>${info.minimum}</minimum>
          ${info.reportValue ? `<reportValue>${this.escapeXML(info.reportValue)}</reportValue>` : '<reportValue/>'}
          <validationType>${this.escapeXML(info.validationType)}</validationType>
          <value>${info.value}</value>
        </infos>`
      )
      .join('');
  }

  private static buildLimitsXML(limits: CardLimit[]): string {
    return limits
      .map(
        (limit) => `
        <limits>
          <hours>${limit.hours}</hours>
          <limit>${limit.limit}</limit>
          <limitId>${this.escapeXML(limit.category)}</limitId>
          <minHours>${limit.minHours}</minHours>
        </limits>`
      )
      .join('');
  }

  private static buildLocationGroupsXML(groups: number[]): string {
    return groups.map((group) => `<locationGroups>${group}</locationGroups>`).join('');
  }

  private static buildTimeRestrictionsXML(restrictions: any[]): string {
    return restrictions
      .map(
        (r) => `
        <timeRestrictions>
          <beginTime>${r.beginTime || ''}</beginTime>
          <day>${r.day || 0}</day>
          <endTime>${r.endTime || ''}</endTime>
        </timeRestrictions>`
      )
      .join('');
  }

  /**
   * Parse SOAP response
   */
  private static async parseSoapResponse(
    soapResponse: string
  ): Promise<SetCardV2Response> {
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

      const responseData = body[0]['ns5:setCardv2Response'];
      if (!responseData) {
        throw new AppError('Missing setCardv2Response', 502);
      }

      return {
        success: true,
        message: 'Card updated successfully',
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