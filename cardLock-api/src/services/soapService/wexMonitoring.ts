// src/services/soapService/wexMonitoring.ts
import { SoapIntegrationService } from './soapService.js';
import { WexSessionScheduler } from './sessionScheduler.js';
import { logger } from '../../config/logger.js';
import { WexHealthStatus } from './soap.interface.js';

export class WexMonitoringService {
  private static metrics = {
    totalLogins: 0,
    failedLogins: 0,
    sessionRefreshes: 0,
    startTime: new Date(),
    lastServiceCheck: null as Date | null,
    lastServiceError: null as string | null,
    lastServiceResponseTime: null as number | null,
  };

  /**
   * Get comprehensive WEX health status
   */
  static async getHealthStatus(): Promise<WexHealthStatus> {
    const startTime = Date.now();
    
    try {
      // Test service connectivity
      const connectionTest = await SoapIntegrationService.testConnection();
      const responseTime = Date.now() - startTime;
      
      this.metrics.lastServiceCheck = new Date();
      this.metrics.lastServiceResponseTime = responseTime;
      
      if (!connectionTest.success) {
        this.metrics.lastServiceError = connectionTest.message;
      }

      const sessionStatus = SoapIntegrationService.getSessionStatus();
      const schedulerStatus = WexSessionScheduler.getSchedulerStatus();
      const uptime = Date.now() - this.metrics.startTime.getTime();

      return {
        timestamp: new Date().toISOString(),
        service: {
          available: connectionTest.success,
          responseTime,
          lastError: this.metrics.lastServiceError || undefined,
        },
        session: {
          isLoggedIn: sessionStatus.isLoggedIn,
          loginTime: sessionStatus.loginTime,
          expiresAt: sessionStatus.expiresAt,
          timeUntilExpiry: sessionStatus.timeUntilExpiry,
          clientId: sessionStatus.clientId,
        },
        scheduler: {
          running: schedulerStatus.isRunning,
          checkInterval: schedulerStatus.checkInterval,
          lastCheck: this.metrics.lastServiceCheck || undefined,
        },
        metrics: {
          totalLogins: this.metrics.totalLogins,
          failedLogins: this.metrics.failedLogins,
          sessionRefreshes: this.metrics.sessionRefreshes,
          uptime,
        },
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      this.metrics.lastServiceError = errorMessage;
      this.metrics.lastServiceResponseTime = responseTime;

      logger.error('WEX health check failed:', { error: errorMessage });

      // Return partial status even on error
      const sessionStatus = SoapIntegrationService.getSessionStatus();
      const schedulerStatus = WexSessionScheduler.getSchedulerStatus();
      const uptime = Date.now() - this.metrics.startTime.getTime();

      return {
        timestamp: new Date().toISOString(),
        service: {
          available: false,
          responseTime,
          lastError: errorMessage,
        },
        session: {
          isLoggedIn: sessionStatus.isLoggedIn,
          loginTime: sessionStatus.loginTime,
          expiresAt: sessionStatus.expiresAt,
          timeUntilExpiry: sessionStatus.timeUntilExpiry,
          clientId: sessionStatus.clientId,
        },
        scheduler: {
          running: schedulerStatus.isRunning,
          checkInterval: schedulerStatus.checkInterval,
          lastCheck: this.metrics.lastServiceCheck || undefined,
        },
        metrics: {
          totalLogins: this.metrics.totalLogins,
          failedLogins: this.metrics.failedLogins,
          sessionRefreshes: this.metrics.sessionRefreshes,
          uptime,
        },
      };
    }
  }

  /**
   * Record successful login
   */
  static recordSuccessfulLogin(): void {
    this.metrics.totalLogins++;
    logger.debug('WEX login metric recorded', { 
      totalLogins: this.metrics.totalLogins 
    });
  }

  /**
   * Record failed login
   */
  static recordFailedLogin(error: string): void {
    this.metrics.failedLogins++;
    this.metrics.lastServiceError = error;
    logger.debug('WEX failed login metric recorded', { 
      failedLogins: this.metrics.failedLogins,
      error 
    });
  }

  /**
   * Record session refresh
   */
  static recordSessionRefresh(): void {
    this.metrics.sessionRefreshes++;
    logger.debug('WEX session refresh metric recorded', { 
      sessionRefreshes: this.metrics.sessionRefreshes 
    });
  }

  /**
   * Get simplified status for quick checks
   */
  static getSimpleStatus(): {
    status: 'healthy' | 'degraded' | 'unhealthy';
    message: string;
    isLoggedIn: boolean;
  } {
    const sessionStatus = SoapIntegrationService.getSessionStatus();
    const schedulerStatus = WexSessionScheduler.getSchedulerStatus();
    
    if (!schedulerStatus.isRunning) {
      return {
        status: 'unhealthy',
        message: 'WEX session scheduler not running',
        isLoggedIn: sessionStatus.isLoggedIn,
      };
    }

    if (!sessionStatus.isLoggedIn) {
      return {
        status: 'degraded',
        message: 'No active WEX session',
        isLoggedIn: false,
      };
    }

    const timeUntilExpiry = sessionStatus.timeUntilExpiry;
    if (timeUntilExpiry && timeUntilExpiry < 60 * 60 * 1000) { // Less than 1 hour
      return {
        status: 'degraded',
        message: 'WEX session expires soon',
        isLoggedIn: true,
      };
    }

    return {
      status: 'healthy',
      message: 'WEX integration operating normally',
      isLoggedIn: true,
    };
  }

  /**
   * Reset metrics (useful for testing or maintenance)
   */
  static resetMetrics(): void {
    this.metrics = {
      totalLogins: 0,
      failedLogins: 0,
      sessionRefreshes: 0,
      startTime: new Date(),
      lastServiceCheck: null,
      lastServiceError: null,
      lastServiceResponseTime: null,
    };
    
    logger.info('WEX monitoring metrics reset');
  }

  /**
   * Generate status report
   */
  static async generateReport(): Promise<string> {
    const health = await this.getHealthStatus();
    const simple = this.getSimpleStatus();
    
    const uptimeHours = Math.round(health.metrics.uptime / (1000 * 60 * 60) * 100) / 100;
    const successRate = health.metrics.totalLogins > 0 
      ? Math.round(((health.metrics.totalLogins - health.metrics.failedLogins) / health.metrics.totalLogins) * 100)
      : 100;

    return `
WEX Integration Status Report
============================
Generated: ${health.timestamp}
Overall Status: ${simple.status.toUpperCase()} - ${simple.message}

Service Connectivity:
- Available: ${health.service.available ? 'Yes' : 'No'}
- Response Time: ${health.service.responseTime}ms
- Last Error: ${health.service.lastError || 'None'}

Session Status:
- Logged In: ${health.session.isLoggedIn ? 'Yes' : 'No'}
- Client ID: ${health.session.clientId || 'None'}
- Login Time: ${health.session.loginTime?.toISOString() || 'Never'}
- Expires At: ${health.session.expiresAt?.toISOString() || 'Unknown'}
- Time Until Expiry: ${health.session.timeUntilExpiry ? Math.round(health.session.timeUntilExpiry / (1000 * 60)) + ' minutes' : 'N/A'}

Scheduler:
- Running: ${health.scheduler.running ? 'Yes' : 'No'}
- Check Interval: ${health.scheduler.checkInterval / (1000 * 60)} minutes
- Last Check: ${health.scheduler.lastCheck?.toISOString() || 'Never'}

Metrics:
- System Uptime: ${uptimeHours} hours
- Total Logins: ${health.metrics.totalLogins}
- Failed Logins: ${health.metrics.failedLogins}
- Success Rate: ${successRate}%
- Session Refreshes: ${health.metrics.sessionRefreshes}
`;
  }
}