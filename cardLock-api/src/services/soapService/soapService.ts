// src/services/soapService/soapService.ts
import axios, { AxiosError, isAxiosError } from 'axios';
import { parseString } from 'xml2js';
import { promisify } from 'util';
import { AppError } from '../../middleware/errorHandler.js';
import { logger } from '../../config/logger.js';
import { SoapLoginRequest, SoapLoginResponse, WexSession } from './soap.interface.js';

const parseXML = promisify(parseString);

export class SoapIntegrationService {
  private static readonly SOAP_ENDPOINT =
    process.env.SOAP_ENDPOINT ||
    'https://ws.efsllc.com/axis2/services/CardManagementWS/';
  private static readonly SOAP_TIMEOUT = parseInt(
    process.env.SOAP_TIMEOUT || '30000',
    10
  );

  // WEX Session Management
  private static currentSession: WexSession | null = null;
  private static loginInProgress = false;
  private static readonly SESSION_DURATION_HOURS = 21; // Sessions expire around 3AM CT daily
  private static readonly MAX_RETRY_ATTEMPTS = 3;
  private static readonly RETRY_DELAY_MS = 2000;

  // WEX Credentials from environment
  private static readonly WEX_CREDENTIALS = {
    user: process.env.WEX_USER || 'styndall',
    password: process.env.WEX_PASSWORD || 'Signature2028',
  };

  /**
   * Get valid WEX session - handles automatic re-login
   */
  static async getValidSession(): Promise<string> {
    // Check if current session is valid
    if (this.isSessionValid()) {
      logger.debug('Using existing valid WEX session', {
        clientId: this.currentSession!.clientId.substring(0, 10) + '...',
        expiresAt: this.currentSession!.expiresAt,
      });
      return this.currentSession!.clientId;
    }

    // If another request is already logging in, wait for it
    if (this.loginInProgress) {
      logger.info('Login in progress, waiting...');
      await this.waitForLoginCompletion();
      if (this.isSessionValid()) {
        return this.currentSession!.clientId;
      }
    }

    // Perform fresh login
    logger.info('WEX session expired or invalid, performing fresh login');
    return await this.performWexLogin();
  }

  /**
   * Check if current session is valid
   */
  private static isSessionValid(): boolean {
    if (!this.currentSession) {
      return false;
    }

    const now = new Date();
    const isExpired = now >= this.currentSession.expiresAt;

    if (isExpired) {
      logger.info('WEX session expired', {
        expiresAt: this.currentSession.expiresAt,
        currentTime: now,
      });
      this.currentSession = null;
      return false;
    }

    return this.currentSession.isValid;
  }

  /**
   * Perform WEX login with retry logic
   */
  private static async performWexLogin(): Promise<string> {
    if (this.loginInProgress) {
      throw new AppError('Login already in progress', 429);
    }

    this.loginInProgress = true;
    let lastError: Error | null = null;

    try {
      for (let attempt = 1; attempt <= this.MAX_RETRY_ATTEMPTS; attempt++) {
        try {
          logger.info(
            `WEX login attempt ${attempt}/${this.MAX_RETRY_ATTEMPTS}`
          );

          const result = await this.login(this.WEX_CREDENTIALS);

          // Calculate expiration time (next 3:00 AM CT)
          const expiresAt = this.calculateSessionExpiry();

          this.currentSession = {
            clientId: result.clientId,
            loginTime: new Date(),
            expiresAt,
            isValid: true,
          };

          logger.info('WEX login successful', {
            clientId: result.clientId.substring(0, 10) + '...',
            expiresAt,
            attempt,
          });

          return result.clientId;
        } catch (error) {
          lastError = error as Error;
          logger.warn(`WEX login attempt ${attempt} failed`, {
            error: error instanceof Error ? error.message : 'Unknown error',
            attempt,
          });

          // Don't retry on authentication errors (4xx)
          if (error instanceof AppError && error.statusCode < 500) {
            break;
          }

          // Wait before retry (except on last attempt)
          if (attempt < this.MAX_RETRY_ATTEMPTS) {
            await this.delay(this.RETRY_DELAY_MS * attempt);
          }
        }
      }

      throw lastError || new AppError('All WEX login attempts failed', 503);
    } finally {
      this.loginInProgress = false;
    }
  }

  /**
   * Calculate when session expires (next 3:00 AM CT)
   */
  private static calculateSessionExpiry(): Date {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);

    // Set to 3:00 AM CT (8:00 AM UTC accounting for CST/CDT)
    const isDST = this.isDaylightSavingTime(now);
    const utcOffset = isDST ? 7 : 8; // CDT = UTC-5, CST = UTC-6

    tomorrow.setUTCHours(utcOffset, 0, 0, 0);

    // If it's already past 3 AM today, set for tomorrow
    if (now.getUTCHours() >= utcOffset) {
      tomorrow.setDate(tomorrow.getDate() + 1);
    }

    return tomorrow;
  }

  /**
   * Check if date is in Daylight Saving Time (rough approximation)
   */
  private static isDaylightSavingTime(date: Date): boolean {
    const year = date.getFullYear();
    const march = new Date(year, 2, 1); // March
    const november = new Date(year, 10, 1); // November

    // Find second Sunday in March
    const secondSundayMarch = new Date(march);
    secondSundayMarch.setDate(14 - secondSundayMarch.getDay());

    // Find first Sunday in November
    const firstSundayNovember = new Date(november);
    firstSundayNovember.setDate(7 - firstSundayNovember.getDay());

    return date >= secondSundayMarch && date < firstSundayNovember;
  }

  /**
   * Wait for ongoing login to complete
   */
  private static async waitForLoginCompletion(
    maxWaitMs = 10000
  ): Promise<void> {
    const startTime = Date.now();

    while (this.loginInProgress && Date.now() - startTime < maxWaitMs) {
      await this.delay(100);
    }

    if (this.loginInProgress) {
      throw new AppError('Login timeout - too many concurrent requests', 408);
    }
  }

  /**
   * Invalidate current session (for error recovery)
   */
  static invalidateSession(): void {
    if (this.currentSession) {
      logger.info('Invalidating WEX session', {
        clientId: this.currentSession.clientId.substring(0, 10) + '...',
      });
      this.currentSession.isValid = false;
      this.currentSession = null;
    }
  }

  /**
   * Execute SOAP operation with automatic session management
   */
  static async executeWithValidSession<T>(
    operation: (clientId: string) => Promise<T>,
    operationName = 'SOAP operation'
  ): Promise<T> {
    let attempt = 1;
    const maxAttempts = 2; // Only retry once for session issues

    while (attempt <= maxAttempts) {
      try {
        const clientId = await this.getValidSession();
        return await operation(clientId);
      } catch (error) {
        // Check if error indicates invalid session
        const isSessionError = this.isSessionRelatedError(error);

        if (isSessionError && attempt < maxAttempts) {
          logger.warn(`${operationName} failed with session error, retrying`, {
            attempt,
            error: error instanceof Error ? error.message : 'Unknown error',
          });

          this.invalidateSession();
          attempt++;
          await this.delay(1000); // Brief delay before retry
          continue;
        }

        throw error;
      }
    }

    throw new AppError(
      `${operationName} failed after ${maxAttempts} attempts`,
      503
    );
  }

  /**
   * Check if error is session-related
   */
  private static isSessionRelatedError(error: any): boolean {
    if (!(error instanceof Error)) return false;

    const message = error.message.toLowerCase();
    return (
      message.includes('invalidclientid') ||
      message.includes('expired') ||
      message.includes('unauthorized') ||
      message.includes('authentication')
    );
  }

  /**
   * Get session status for monitoring
   */
  static getSessionStatus(): {
    isLoggedIn: boolean;
    clientId?: string;
    loginTime?: Date;
    expiresAt?: Date;
    timeUntilExpiry?: number;
  } {
    if (!this.currentSession) {
      return { isLoggedIn: false };
    }

    const now = new Date();
    const timeUntilExpiry =
      this.currentSession.expiresAt.getTime() - now.getTime();

    return {
      isLoggedIn: this.isSessionValid(),
      clientId: this.currentSession.clientId.substring(0, 10) + '...',
      loginTime: this.currentSession.loginTime,
      expiresAt: this.currentSession.expiresAt,
      timeUntilExpiry: Math.max(0, timeUntilExpiry),
    };
  }

  /**
   * Background session refresh (call this periodically)
   */
  static async refreshSessionIfNeeded(): Promise<void> {
    if (!this.currentSession) return;

    const now = new Date();
    const timeUntilExpiry =
      this.currentSession.expiresAt.getTime() - now.getTime();
    const oneHourMs = 60 * 60 * 1000;

    // Refresh if expiring within 1 hour
    if (timeUntilExpiry < oneHourMs && timeUntilExpiry > 0) {
      logger.info('Proactively refreshing WEX session before expiry');
      try {
        await this.getValidSession();
      } catch (error) {
        logger.error('Proactive session refresh failed', {
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
  }

  // Existing methods with session management wrapper...

  /**
   * Login to SOAP web service (original method)
   */
  static async login(
    credentials: SoapLoginRequest
  ): Promise<SoapLoginResponse> {
    try {
      // Validate input lengths according to SOAP API specs
      if (credentials.user.length > 25) {
        throw new AppError(
          'Username exceeds maximum length of 25 characters',
          400
        );
      }

      if (credentials.password.length > 30) {
        throw new AppError(
          'Password exceeds maximum length of 30 characters',
          400
        );
      }

      const soapEnvelope = this.createLoginSoapEnvelope(credentials);

      logger.debug('Calling SOAP login service', {
        user: credentials.user,
        endpoint: this.SOAP_ENDPOINT,
      });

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
          responseData:
            typeof response.data === 'string'
              ? response.data.substring(0, 500)
              : response.data,
        });

        if (response.status === 500 && typeof response.data === 'string') {
          const faultDetails = await this.parseSoapFault(response.data);
          if (faultDetails) {
            throw new AppError(`SOAP Fault: ${faultDetails}`, 401);
          }
        }

        throw new AppError(
          `SOAP service returned HTTP ${response.status}`,
          response.status >= 500 ? 502 : 401
        );
      }

      const result = await this.parseSoapResponse(response.data as string);

      logger.info('SOAP login successful', {
        user: credentials.user,
        clientId: result.clientId.substring(0, 10) + '...',
      });

      return result;
    } catch (error) {
      logger.error('SOAP login failed', {
        user: credentials.user,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      if (isAxiosError(error)) {
        if (error.code === 'ECONNABORTED') {
          throw new AppError('SOAP service timeout', 504);
        }
        if (error.code === 'ECONNREFUSED') {
          throw new AppError('SOAP service connection refused', 503);
        }
        if (error.code === 'ENOTFOUND') {
          throw new AppError('SOAP service not found', 503);
        }
        if (error.response?.status === 500) {
          throw new AppError('SOAP service internal error', 502);
        }
        throw new AppError('SOAP service unavailable', 503);
      }

      throw new AppError('Failed to authenticate with external service', 500);
    }
  }

  /**
   * Test connection with session status
   */
  static async testConnection(): Promise<{
    success: boolean;
    message: string;
    session?: any;
  }> {
    try {
      const wsdlUrl = this.SOAP_ENDPOINT.endsWith('/')
        ? this.SOAP_ENDPOINT + '?wsdl'
        : this.SOAP_ENDPOINT + '?wsdl';

      const testResponse = await axios.get(wsdlUrl, {
        timeout: 10000,
        headers: { 'User-Agent': 'Node.js SOAP Client' },
        validateStatus: (status) => status < 500,
      });

      const success = testResponse.status === 200;
      let message = success
        ? 'SOAP service is reachable and WSDL is available'
        : `SOAP service returned status ${testResponse.status}`;

      const sessionStatus = this.getSessionStatus();

      return {
        success,
        message: `${message}. Session: ${sessionStatus.isLoggedIn ? 'Active' : 'Inactive'}`,
        session: sessionStatus,
      };
    } catch (error) {
      return {
        success: false,
        message: `SOAP service connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        session: this.getSessionStatus(),
      };
    }
  }

  // Helper methods
  private static delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private static createLoginSoapEnvelope(
    credentials: SoapLoginRequest
  ): string {
    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:login>
      <user>${this.escapeXML(credentials.user)}</user>
      <password>${this.escapeXML(credentials.password)}</password>
    </com:login>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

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

  private static async parseSoapResponse(
    soapResponse: string
  ): Promise<SoapLoginResponse> {
    try {
      console.log('=== PARSING SOAP RESPONSE ===', soapResponse.length);

      const parsed = (await parseXML(soapResponse)) as any;

      // Navigate to the response based on your working debug output
      const envelope = parsed['soapenv:Envelope'];
      if (!envelope) {
        throw new AppError('No SOAP envelope found', 502);
      }

      const body = envelope['soapenv:Body'];
      if (!body || !Array.isArray(body)) {
        throw new AppError('No SOAP body found', 502);
      }

      const bodyContent = body[0];
      const loginResponse = bodyContent['ns5:loginResponse'];

      if (!loginResponse || !Array.isArray(loginResponse)) {
        console.log('Available keys in body:', Object.keys(bodyContent));
        throw new AppError('Missing login response in SOAP response', 502);
      }

      const responseData = loginResponse[0];
      const resultArray = responseData.result;

      if (
        !resultArray ||
        !Array.isArray(resultArray) ||
        resultArray.length === 0
      ) {
        console.log('Response data:', responseData);
        throw new AppError('No client ID in SOAP response', 401);
      }

      const clientId = resultArray[0];

      if (!clientId || typeof clientId !== 'string') {
        throw new AppError('Invalid client ID format', 401);
      }

      console.log(
        'Successfully extracted clientId:',
        clientId.substring(0, 10) + '...'
      );

      return {
        clientId: clientId.trim(),
        success: true,
        message: 'Login successful',
      };
    } catch (error) {
      console.log('SOAP parsing error:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to parse SOAP response', 502);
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
