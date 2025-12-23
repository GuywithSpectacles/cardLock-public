// src/services/soapService/reports/getMCTransExtLocV2/getMCTransExtLocV2.service.ts

import axios from 'axios';
import { ParserOptions, parseString } from 'xml2js';
import { promisify } from 'util';
import { AppError } from '../../../../middleware/errorHandler.js';
import { logger } from '../../../../config/logger.js';
import {
  GetMCTransExtLocV2Request,
  GetMCTransExtLocV2Response,
  Transaction,
  TransactionDateRange,
  TransactionSummary,
  LineItem,
  LineTax,
  TransactionTax,
  TransactionInfo,
  MetaData
} from './getMCTransExtLocV2.soap.interface.js';

const parseXML = (xml: string, options?: ParserOptions): Promise<any> => {
  return new Promise((resolve, reject) => {
    parseString(xml, options || {}, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

export class GetMCTransExtLocV2Service {
  private static readonly SOAP_ENDPOINT =
    process.env.SOAP_ENDPOINT ||
    'https://ws.efsllc.com/axis2/services/CardManagementWS/';
  private static readonly SOAP_TIMEOUT = parseInt(
    process.env.SOAP_TIMEOUT || '30000',
    10
  );

  /**
   * Fetch transactions for a date range
   */
  static async getTransactions(
    clientId: string,
    dateRange: TransactionDateRange
  ): Promise<GetMCTransExtLocV2Response> {
    try {
      const { startDate, endDate: endDateRaw, timezone = 'America/Chicago' } = dateRange;

      // Format dates to ISO 8601 with timezone
      const begDate = this.formatDateWithTimezone(startDate, timezone, true);
      const endDate = this.formatDateWithTimezone(endDateRaw, timezone, false);

      logger.debug('Fetching WEX transactions', {
        clientId: clientId.substring(0, 10) + '...',
        begDate,
        endDate,
      });

      const request: GetMCTransExtLocV2Request = {
        clientId,
        begDate,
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

      logger.info('WEX transactions fetched successfully', {
        count: result.transactions.length,
        dateRange: { begDate, endDate },
      });

      return result;
    } catch (error) {
      logger.error('Failed to fetch WEX transactions', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to fetch transactions from WEX', 500);
    }
  }

  /**
   * Get transaction summary statistics
   */
  static generateTransactionSummary(
    transactions: Transaction[]
  ): TransactionSummary {
    const summary: TransactionSummary = {
      totalTransactions: transactions.length,
      totalAmount: 0,
      totalTax: 0,
      totalQuantity: 0,
      dateRange: {
        start: '',
        end: '',
      },
      currencies: [],
      locations: [],
      fuelTypes: [],
    };

    if (transactions.length === 0) {
      return summary;
    }

    const currencySet = new Set<string>();
    const locationMap = new Map<string, { name: string; count: number }>();
    const fuelTypeMap = new Map<string, { quantity: number; amount: number }>();

    transactions.forEach((trans) => {
      // Total amount
      summary.totalAmount += trans.fundedTotal;

      // Total tax
      trans.transTaxes.forEach((tax) => {
        summary.totalTax += tax.amount;
      });

      // Currency tracking
      currencySet.add(trans.billingCurrency);

      // Location tracking
      const locKey = trans.locationId;
      if (locationMap.has(locKey)) {
        locationMap.get(locKey)!.count++;
      } else {
        locationMap.set(locKey, {
          name: trans.locationName,
          count: 1,
        });
      }

      // Fuel type and quantity tracking
      trans.lineItems.forEach((item) => {
        summary.totalQuantity += item.quantity;

        const fuelKey = item.category;
        if (fuelTypeMap.has(fuelKey)) {
          const existing = fuelTypeMap.get(fuelKey)!;
          existing.quantity += item.quantity;
          existing.amount += item.amount;
        } else {
          fuelTypeMap.set(fuelKey, {
            quantity: item.quantity,
            amount: item.amount,
          });
        }
      });
    });

    // Date range
    const dates = transactions.map((t) => new Date(t.transactionDate));
    summary.dateRange.start = new Date(Math.min(...dates.map(d => d.getTime()))).toISOString();
    summary.dateRange.end = new Date(Math.max(...dates.map(d => d.getTime()))).toISOString();

    // Convert maps to arrays
    summary.currencies = Array.from(currencySet);
    summary.locations = Array.from(locationMap.entries()).map(([id, data]) => ({
      id,
      name: data.name,
      count: data.count,
    }));
    summary.fuelTypes = Array.from(fuelTypeMap.entries()).map(([type, data]) => ({
      type,
      quantity: data.quantity,
      amount: data.amount,
    }));

    return summary;
  }

  /**
   * Format date with timezone for SOAP request
   */
  private static formatDateWithTimezone(
    date: Date,
    timezone: string,
    isStartOfDay: boolean
  ): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    // Set time to start or end of day
    const time = isStartOfDay ? '00:00:00' : '23:59:59';

    // Get timezone offset (simplified - assumes CT = -06:00 or -05:00)
    const offset = this.getTimezoneOffset(timezone, date);

    return `${year}-${month}-${day}T${time}${offset}`;
  }

  /**
   * Get timezone offset string
   */
  private static getTimezoneOffset(timezone: string, date: Date): string {
    if (timezone === 'America/Chicago' || timezone === 'America/Regina') {
      // Check for DST (rough approximation for Central Time)
      const month = date.getMonth();
      const day = date.getDate();
      
      // DST typically runs from second Sunday in March to first Sunday in November
      // Simplified: March-October = DST
      const isDST = month >= 2 && month <= 9; // March (2) to October (9)
      
      // CDT = UTC-5, CST = UTC-6
      return isDST ? '-05:00' : '-06:00';
    }
    
    // Default to CST
    return '-06:00';
  }

  /**
   * Create SOAP envelope for getMCTransExtLocV2
   */
  private static createSoapEnvelope(request: GetMCTransExtLocV2Request): string {
    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:getMCTransExtLocV2>
      <clientId>${this.escapeXML(request.clientId)}</clientId>
      <begDate>${this.escapeXML(request.begDate)}</begDate>
      <endDate>${this.escapeXML(request.endDate)}</endDate>
    </com:getMCTransExtLocV2>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  /**
   * Parse SOAP response
   */
  private static async parseSoapResponse(
    soapResponse: string
  ): Promise<GetMCTransExtLocV2Response> {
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

      const responseData = body[0]['ns5:getMCTransExtLocV2Response'];
      if (!responseData || !Array.isArray(responseData) || responseData.length === 0) {
        logger.error('Missing getMCTransExtLocV2Response');
        throw new AppError('Missing response data', 502);
      }

      const result = responseData[0].result;
      if (!result || !Array.isArray(result) || result.length === 0) {
        logger.info('No result element found - returning empty transactions');
        return {
          success: true,
          transactions: [],
          totalCount: 0,
          message: 'No transactions found for the specified date range',
        };
      }

      // Get the value array - this contains the actual transaction data
      const resultData = result[0];
      const values = resultData.value;
      
      if (!values || !Array.isArray(values) || values.length === 0) {
        logger.info('No transaction values found');
        return {
          success: true,
          transactions: [],
          totalCount: 0,
          message: 'No transactions found',
        };
      }

      logger.debug(`Found ${values.length} transaction(s) to parse`);

      const transactions = values.map((val: any, index: number) => {
        try {
          return this.parseTransaction(val);
        } catch (error) {
          logger.error(`Error parsing transaction at index ${index}:`, {
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          throw error;
        }
      });

      logger.info(`Successfully parsed ${transactions.length} transaction(s)`);

      return {
        success: true,
        transactions,
        totalCount: transactions.length,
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
   * Parse individual transaction
   */
  private static parseTransaction(data: any): Transaction {
    return {
      ARBatchNumber: this.parseNumber(data.ARBatchNumber),
      CPNRDeliveryTP: this.parseString(data.CPNRDeliveryTP),
      MCMultiCurrency: this.parseBoolean(data.MCMultiCurrency),
      OPDataSource: this.parseString(data.OPDataSource),
      POSDate: this.parseString(data.POSDate),
      accountType: this.parseString(data.accountType),
      arNumber: this.parseString(data.arNumber),
      authCode: this.parseString(data.authCode),
      billingCountry: this.parseNumber(data.billingCountry),
      billingCurrency: this.parseString(data.billingCurrency),
      cardNumber: this.parseString(data.cardNumber),
      carrierFee: this.parseNumber(data.carrierFee),
      carrierId: this.parseString(data.carrierId),
      contractId: this.parseNumber(data.contractId),
      conversionRate: this.parseNumber(data.conversionRate),
      country: this.parseNumber(data.country),
      discAmount: this.parseNumber(data.discAmount),
      discType: this.parseString(data.discType),
      fundedTotal: this.parseNumber(data.fundedTotal),
      handEntered: this.parseBoolean(data.handEntered),
      inAddress: this.parseString(data.inAddress),
      infos: this.parseArray(data.infos, this.parseTransactionInfo.bind(this)),
      invoice: this.parseString(data.invoice),
      issuerDeal: this.parseNumber(data.issuerDeal),
      issuerFee: this.parseNumber(data.issuerFee),
      issuerId: this.parseString(data.issuerId),
      language: this.parseNumber(data.language),
      lineItems: this.parseArray(data.lineItems, this.parseLineItem.bind(this)),
      locationChainId: this.parseNumber(data.locationChainId),
      locationCountry: this.parseNumber(data.locationCountry),
      locationCurrency: this.parseString(data.locationCurrency),
      locationId: this.parseString(data.locationId),
      locationName: this.parseString(data.locationName),
      locationCity: this.parseString(data.locationCity),
      locationState: this.parseString(data.locationState),
      locationZip: this.parseString(data.locationZip),
      locationAddress: this.parseString(data.locationAddress),
      locationLongitude: this.parseString(data.locationLongitude),
      locationLatitude: this.parseString(data.locationLatitude),
      messageDLVD: this.parseString(data.messageDLVD),
      metaData: this.parseArray(data.metaData, this.parseMetaData.bind(this)),
      netTotal: this.parseNumber(data.netTotal),
      nonAreaFee: this.parseNumber(data.nonAreaFee),
      override: this.parseBoolean(data.override),
      originalTransId: this.parseNumber(data.originalTransId),
      postDiscTax: this.parseNumber(data.postDiscTax),
      preDiscTax: this.parseNumber(data.preDiscTax),
      prefTotal: this.parseNumber(data.prefTotal),
      settleAmount: this.parseNumber(data.settleAmount),
      settleId: this.parseNumber(data.settleId),
      splitBilling: this.parseBoolean(data.splitBilling),
      statementId: this.parseNumber(data.statementId),
      supplierId: this.parseString(data.supplierId),
      suprFee: this.parseNumber(data.suprFee),
      taxExemptAmount: this.parseNumber(data.taxExemptAmount),
      terminalId: this.parseString(data.terminalId),
      terminalType: this.parseString(data.terminalType),
      transactionDate: this.parseString(data.transactionDate),
      transactionId: this.parseString(data.transactionId),
      transactionType: this.parseNumber(data.transactionType),
      transTaxes: this.parseArray(data.transTaxes, this.parseTransactionTax.bind(this)),
    };
  }

  /**
   * Parse line item
   */
  private static parseLineItem(data: any): LineItem {
    return {
      amount: this.parseNumber(data.amount),
      billingFlag: this.parseNumber(data.billingFlag),
      category: this.parseString(data.category),
      cmptAmount: this.parseNumber(data.cmptAmount),
      cmptPPU: this.parseNumber(data.cmptPPU),
      discAmount: this.parseNumber(data.discAmount),
      discType: this.parseNullableString(data.discType),
      fuelType: this.parseString(data.fuelType),
      groupCategory: this.parseString(data.groupCategory),
      groupNumber: this.parseNumber(data.groupNumber),
      issuerDeal: this.parseNumber(data.issuerDeal),
      issuerDealPPU: this.parseNumber(data.issuerDealPPU),
      lineNumber: this.parseNumber(data.lineNumber),
      number: this.parseNumber(data.number),
      ppu: this.parseNumber(data.ppu),
      prodCD: this.parseString(data.prodCD),
      quantity: this.parseNumber(data.quantity),
      retailPPU: this.parseNumber(data.retailPPU),
      retailAmount: this.parseNumber(data.retailAmount),
      serviceType: this.parseNumber(data.serviceType),
      useType: this.parseNumber(data.useType),
      lineTaxes: this.parseArray(data.lineTaxes, this.parseLineTax.bind(this)),
    };
  }

  /**
   * Parse line tax
   */
  private static parseLineTax(data: any): LineTax {
    return {
      taxDescription: this.parseString(data.taxDescription),
      grossNetFlag: this.parseString(data.grossNetFlag),
      amount: this.parseNumber(data.amount),
      taxClass: this.parseNullableString(data.taxClass),
      deferralDate: this.parseNullableString(data.deferralDate),
      taxCode: this.parseString(data.taxCode),
      exemptFlag: this.parseString(data.exemptFlag),
      pstExemptAdjust: this.parseNumber(data.pstExemptAdjust),
      gstExemptAdjust: this.parseNumber(data.gstExemptAdjust),
    };
  }

  /**
   * Parse transaction tax
   */
  private static parseTransactionTax(data: any): TransactionTax {
    return {
      taxDescription: this.parseString(data.taxDescription),
      grossNetFlag: this.parseString(data.grossNetFlag),
      amount: this.parseNumber(data.amount),
      taxClass: this.parseNullableString(data.taxClass),
      deferralDate: this.parseNullableString(data.deferralDate),
      exemptFlag: this.parseString(data.exemptFlag),
      taxCode: this.parseString(data.taxCode),
    };
  }

  /**
   * Parse transaction info
   */
  private static parseTransactionInfo(data: any): TransactionInfo {
    return {
      type: this.parseString(data.type),
      value: this.parseString(data.value),
    };
  }

  /**
   * Parse metadata
   */
  private static parseMetaData(data: any): MetaData {
    return {
      typeId: this.parseString(data.typeId),
      metaData: this.parseString(data.metaData),
      description: this.parseString(data.description),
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