// src/services/soapService/sessionScheduler.ts
import { SoapIntegrationService } from './soapService.js';
import { logger } from '../../config/logger.js';

export class WexSessionScheduler {
  private static intervalId: NodeJS.Timeout | null = null;
  private static readonly CHECK_INTERVAL = parseInt(
    process.env.WEX_SESSION_REFRESH_INTERVAL || '3600000', 
    10
  ); // Default 1 hour

  /**
   * Start the background session monitor
   */
  static startScheduler(): void {
    if (this.intervalId) {
      logger.warn('WEX session scheduler already running');
      return;
    }

    logger.info('Starting WEX session background scheduler', {
      checkInterval: this.CHECK_INTERVAL / 1000 / 60 + ' minutes'
    });

    // Initial session establishment
    this.performInitialLogin();

    // Set up periodic checks
    this.intervalId = setInterval(async () => {
      try {
        await this.performScheduledCheck();
      } catch (error) {
        logger.error('Scheduled session check failed:', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }, this.CHECK_INTERVAL);

    // Handle process shutdown
    process.on('SIGINT', () => this.stopScheduler());
    process.on('SIGTERM', () => this.stopScheduler());
  }

  /**
   * Stop the background scheduler
   */
  static stopScheduler(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      logger.info('WEX session scheduler stopped');
    }
  }

  /**
   * Perform initial login when server starts
   */
  private static async performInitialLogin(): Promise<void> {
    try {
      logger.info('Performing initial WEX login on server startup');
      await SoapIntegrationService.getValidSession();
      logger.info('Initial WEX login completed successfully');
    } catch (error) {
      logger.error('Initial WEX login failed:', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      // Don't throw - let the scheduler retry later
    }
  }

  /**
   * Perform scheduled session check and refresh
   */
  private static async performScheduledCheck(): Promise<void> {
    const sessionStatus = SoapIntegrationService.getSessionStatus();
    
    logger.debug('Scheduled WEX session check', {
      isLoggedIn: sessionStatus.isLoggedIn,
      timeUntilExpiry: sessionStatus.timeUntilExpiry ? 
        Math.round(sessionStatus.timeUntilExpiry / 1000 / 60) + ' minutes' : 'N/A'
    });

    if (sessionStatus.isLoggedIn && sessionStatus.timeUntilExpiry) {
      const hoursUntilExpiry = sessionStatus.timeUntilExpiry / (1000 * 60 * 60);
      
      // Refresh if less than 2 hours until expiry
      if (hoursUntilExpiry < 2) {
        logger.info('Proactively refreshing WEX session (expires soon)', {
          hoursUntilExpiry: Math.round(hoursUntilExpiry * 100) / 100
        });
        await SoapIntegrationService.refreshSessionIfNeeded();
      }
    } else if (!sessionStatus.isLoggedIn) {
      // Session is invalid, establish new one
      logger.info('No valid WEX session, establishing new session');
      try {
        await SoapIntegrationService.getValidSession();
        logger.info('New WEX session established successfully');
      } catch (error) {
        logger.error('Failed to establish new WEX session during scheduled check:', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
  }

  /**
   * Get scheduler status
   */
  static getSchedulerStatus(): {
    isRunning: boolean;
    checkInterval: number;
    nextCheckIn?: number;
  } {
    return {
      isRunning: this.intervalId !== null,
      checkInterval: this.CHECK_INTERVAL,
      nextCheckIn: this.intervalId ? this.CHECK_INTERVAL : undefined
    };
  }

  /**
   * Force immediate session check
   */
  static async forceCheck(): Promise<void> {
    logger.info('Forcing immediate WEX session check');
    await this.performScheduledCheck();
  }
}