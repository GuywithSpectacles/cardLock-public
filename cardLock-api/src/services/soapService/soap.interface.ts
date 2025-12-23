export interface SoapLoginRequest {
  user: string;
  password: string;
}

export interface SoapLoginResponse {
  clientId: string;
  success: boolean;
  message?: string;
}

export interface SoapCardLockLoginRequest {
  username: string;
  password: string;
}

export interface SoapCardLockLoginResponse {
  success: boolean;
  data?: {
    clientId: string;
    message: string;
    expiresIn?: number; // You might want to add session management
  };
  error?: {
    message: string;
    code: string;
  };
}

// Additional interfaces for future SOAP operations
export interface SoapConnectionTest {
  success: boolean;
  message: string;
}

export interface SoapErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
  };
}

export interface WexSession {
  clientId: string;
  loginTime: Date;
  expiresAt: Date;
  isValid: boolean;
}

export interface WexHealthStatus {
  timestamp: string;
  service: {
    available: boolean;
    responseTime?: number;
    lastError?: string;
  };
  session: {
    isLoggedIn: boolean;
    loginTime?: Date;
    expiresAt?: Date;
    timeUntilExpiry?: number;
    clientId?: string;
  };
  scheduler: {
    running: boolean;
    checkInterval: number;
    lastCheck?: Date;
  };
  metrics: {
    totalLogins: number;
    failedLogins: number;
    sessionRefreshes: number;
    uptime: number;
  };
}