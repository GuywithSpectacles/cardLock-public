// test/integration/transactionController.test.ts

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import express from 'express';

// This is a template - adjust imports based on your actual setup
// Adjust the import path to match your project structure
import app from '../../app'; // Adjust path to where your Express app is exported

describe('Transaction Controller Integration Tests', () => {
  let authToken: string;
  const baseUrl = '/api/v1/reports/transactions';
  const startDate = '2025-09-14T00:00:00-05:00';
  const endDate = '2025-10-13T23:59:59-05:00';

  beforeAll(async () => {
    // Setup: Login and get auth token
    // authToken = await getAuthToken();
    authToken = 'test-token'; // Replace with actual auth
  });

  describe('GET /transactions - Basic Retrieval', () => {
    it('should return transactions with default filters', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.count).toBeGreaterThan(0);
      expect(response.body.filters).toBeDefined();
    });

    it('should return 401 without authentication', async () => {
      await request(app)
        .get(baseUrl)
        .query({ startDate, endDate })
        .expect(401);
    });

    it('should return 400 with invalid date format', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate: 'invalid-date', endDate })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });

    it('should return 400 when start date is after end date', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ 
          startDate: '2025-10-13T00:00:00-05:00', 
          endDate: '2025-09-14T00:00:00-05:00' 
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.error.message).toContain('Start date must be before');
    });

    it('should return 400 when date range exceeds 90 days', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ 
          startDate: '2025-01-01T00:00:00-05:00', 
          endDate: '2025-06-01T00:00:00-05:00' 
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.error.message).toContain('cannot exceed 90 days');
    });
  });

  describe('GET /transactions - Display Features', () => {
    it('should mask card numbers by default', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const firstTransaction = response.body.data[0];
      expect(firstTransaction.cardNumber).toMatch(/\*{5,}/); // Contains asterisks
    });

    it('should show full card numbers when flag is true', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, showFullCardNumber: 'true' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const firstTransaction = response.body.data[0];
      expect(firstTransaction.cardNumber).not.toMatch(/\*/); // No asterisks
      expect(firstTransaction.cardNumber).toMatch(/^\d{16,19}$/); // Full number
    });

    it('should filter by currency', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, currency: 'CAD' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.billingCurrency).toBe('CAD');
      });
    });

    it('should show only negative amounts', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, showOnlyNegative: 'true' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.fundedTotal).toBeLessThan(0);
      });
    });
  });

  describe('GET /transactions - Match By Filters', () => {
    it('should filter by unit', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, unit: '7534' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.filters.unit).toBe('7534');
      expect(response.body.filteredCount).toBeLessThanOrEqual(response.body.totalCount);
    });

    it('should filter by multiple units', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, unit: '7534,7535' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.filters.unit).toBe('7534,7535');
    });

    it('should filter by driver ID', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, driverId: '1234' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.filters.driverId).toBe('1234');
    });

    it('should filter by city (partial match)', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, city: 'VICT' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.locationCity.toLowerCase()).toContain('vict');
      });
    });

    it('should filter by city (exact match)', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, city: 'VICTORIA', cityExactMatch: 'true' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.locationCity).toBe('VICTORIA');
      });
    });

    it('should filter by location ID', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, locationId: '519384' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.locationId).toBe('519384');
      });
    });

    it('should filter by chain', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, chain: '10' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.locationChainId).toBe(10);
      });
    });

    it('should filter by state/province', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, stateProvince: 'BC' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.locationState).toBe('BC');
      });
    });

    it('should filter by country', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, country: 'Canada' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.country).toBe(67); // Canada code
      });
    });

    it('should filter by invoice (partial)', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, invoice: '169' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.invoice).toContain('169');
      });
    });

    it('should filter by invoice (exact)', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, invoice: '1690', invoiceExactMatch: 'true' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.invoice).toBe('1690');
      });
    });

    it('should filter by odometer range', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, odometerMin: '500', odometerMax: '2000' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.filters.odometerMin).toBe(500);
      expect(response.body.filters.odometerMax).toBe(2000);
    });

    it('should return 400 if odometer min > max', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, odometerMin: '5000', odometerMax: '1000' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.error.message).toContain('Odometer min must be less');
    });

    it('should filter by contract', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, contract: '3731' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.contractId).toBe(3731);
      });
    });

    it('should filter by AR number', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ startDate, endDate, arNumber: '1690177600008' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((transaction: any) => {
        expect(transaction.arNumber).toBe('1690177600008');
      });
    });

    it('should apply combined filters', async () => {
      const response = await request(app)
        .get(baseUrl)
        .query({ 
          startDate, 
          endDate, 
          currency: 'CAD',
          city: 'VICTORIA',
          unit: '7534',
          stateProvince: 'BC'
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.filters.currency).toBe('CAD');
      expect(response.body.filters.city).toBe('VICTORIA');
      expect(response.body.filters.unit).toBe('7534');
      expect(response.body.filters.stateProvince).toBe('BC');
      
      response.body.data.forEach((transaction: any) => {
        expect(transaction.billingCurrency).toBe('CAD');
        expect(transaction.locationCity).toBe('VICTORIA');
        expect(transaction.locationState).toBe('BC');
      });
    });
  });

  describe('GET /transactions/excel-format - Default Columns', () => {
    it('should return data in Excel format with default columns', async () => {
      const response = await request(app)
        .get(`${baseUrl}/excel-format`)
        .query({ startDate, endDate })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.format).toBe('excel');
      expect(response.body.columns).toHaveLength(18);
      expect(response.body.columns).toContain('Driver Name');
      expect(response.body.columns).toContain('Unit');
      expect(response.body.columns).toContain('Amount');
    });

    it('should have all default columns in data', async () => {
      const response = await request(app)
        .get(`${baseUrl}/excel-format`)
        .query({ startDate, endDate })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const firstRow = response.body.data[0];
      expect(firstRow).toHaveProperty('Driver Name');
      expect(firstRow).toHaveProperty('Unit');
      expect(firstRow).toHaveProperty('Transaction ID');
      expect(firstRow).toHaveProperty('Amount');
      expect(firstRow).toHaveProperty('GST Amount');
    });
  });

  describe('GET /transactions/excel-format - Custom Columns', () => {
    it('should return only selected columns', async () => {
      const columns = 'Driver Name,Unit,Transaction ID,Amount';
      const response = await request(app)
        .get(`${baseUrl}/excel-format`)
        .query({ startDate, endDate, columns })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.columns).toEqual(['Driver Name', 'Unit', 'Transaction ID', 'Amount']);
      
      const firstRow = response.body.data[0];
      expect(Object.keys(firstRow)).toHaveLength(4);
      expect(firstRow).toHaveProperty('Driver Name');
      expect(firstRow).toHaveProperty('Unit');
      expect(firstRow).toHaveProperty('Transaction ID');
      expect(firstRow).toHaveProperty('Amount');
    });

    it('should support transaction columns', async () => {
      const columns = 'Transaction ID,Authorization Code,Invoice,Contract ID';
      const response = await request(app)
        .get(`${baseUrl}/excel-format`)
        .query({ startDate, endDate, columns })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const firstRow = response.body.data[0];
      expect(firstRow).toHaveProperty('Transaction ID');
      expect(firstRow).toHaveProperty('Authorization Code');
      expect(firstRow).toHaveProperty('Invoice');
      expect(firstRow).toHaveProperty('Contract ID');
    });

    it('should support tax columns', async () => {
      const columns = 'Transaction ID,GST Amount,PST Amount,FET Amount';
      const response = await request(app)
        .get(`${baseUrl}/excel-format`)
        .query({ startDate, endDate, columns })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const firstRow = response.body.data[0];
      expect(firstRow).toHaveProperty('GST Amount');
      expect(firstRow).toHaveProperty('PST Amount');
      expect(firstRow).toHaveProperty('FET Amount');
    });

    it('should support location columns', async () => {
      const columns = 'Location Name,Location City,Location State/Province,Chain ID';
      const response = await request(app)
        .get(`${baseUrl}/excel-format`)
        .query({ startDate, endDate, columns })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const firstRow = response.body.data[0];
      expect(firstRow).toHaveProperty('Location Name');
      expect(firstRow).toHaveProperty('Location City');
      expect(firstRow).toHaveProperty('Location State/Province');
      expect(firstRow).toHaveProperty('Chain ID');
    });

    it('should support prompt columns', async () => {
      const columns = 'Driver ID,Odometer,Trip Number,Purchase Order Number';
      const response = await request(app)
        .get(`${baseUrl}/excel-format`)
        .query({ startDate, endDate, columns })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const firstRow = response.body.data[0];
      expect(firstRow).toHaveProperty('Driver ID');
      expect(firstRow).toHaveProperty('Odometer');
      expect(firstRow).toHaveProperty('Trip Number');
      expect(firstRow).toHaveProperty('Purchase Order Number');
    });

    it('should support product columns', async () => {
      const columns = 'Transaction ID,All Diesel - Amount,All Diesel - Quantity,ULSD - Amount';
      const response = await request(app)
        .get(`${baseUrl}/excel-format`)
        .query({ startDate, endDate, columns })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const firstRow = response.body.data[0];
      expect(firstRow).toHaveProperty('All Diesel - Amount');
      expect(firstRow).toHaveProperty('All Diesel - Quantity');
      expect(firstRow).toHaveProperty('ULSD - Amount');
    });

    it('should handle unknown columns gracefully', async () => {
      const columns = 'Transaction ID,Unknown Column,Amount';
      const response = await request(app)
        .get(`${baseUrl}/excel-format`)
        .query({ startDate, endDate, columns })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const firstRow = response.body.data[0];
      expect(firstRow).toHaveProperty('Transaction ID');
      expect(firstRow).toHaveProperty('Unknown Column');
      expect(firstRow['Unknown Column']).toBeNull();
      expect(firstRow).toHaveProperty('Amount');
    });
  });

  describe('GET /transactions/excel-format - With Filters', () => {
    it('should apply filters before column transformation', async () => {
      const columns = 'Unit,Amount';
      const response = await request(app)
        .get(`${baseUrl}/excel-format`)
        .query({ startDate, endDate, unit: '7534', columns })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.filters.unit).toBe('7534');
      response.body.data.forEach((row: any) => {
        expect(row.Unit).toBe('7534');
      });
    });

    it('should combine multiple filters with custom columns', async () => {
      const columns = 'Transaction ID,Location City,Amount,GST Amount';
      const response = await request(app)
        .get(`${baseUrl}/excel-format`)
        .query({ 
          startDate, 
          endDate, 
          currency: 'CAD',
          city: 'VICTORIA',
          columns 
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.data.forEach((row: any) => {
        expect(row['Location City']).toBe('VICTORIA');
      });
    });
  });

  describe('GET /transactions/export/csv', () => {
    it('should export transactions as CSV', async () => {
      const response = await request(app)
        .get(`${baseUrl}/export/csv`)
        .query({ startDate, endDate })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.header['content-type']).toContain('text/csv');
      expect(response.header['content-disposition']).toContain('attachment');
      expect(response.text).toContain('Driver Name');
      expect(response.text).toContain('Transaction ID');
    });

    it('should apply filters to CSV export', async () => {
      const response = await request(app)
        .get(`${baseUrl}/export/csv`)
        .query({ startDate, endDate, unit: '7534' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.header['content-type']).toContain('text/csv');
      const lines = response.text.split('\n');
      expect(lines.length).toBeGreaterThan(1); // Header + data
    });
  });

  describe('Performance Tests', () => {
    it('should handle requests within acceptable time', async () => {
      const startTime = Date.now();
      
      await request(app)
        .get(baseUrl)
        .query({ startDate, endDate })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(5000); // 5 seconds max
    });

    it('should handle complex filter combinations efficiently', async () => {
      const startTime = Date.now();
      
      await request(app)
        .get(baseUrl)
        .query({ 
          startDate, 
          endDate,
          currency: 'CAD',
          city: 'VICTORIA',
          unit: '7534,7535',
          stateProvince: 'BC',
          chain: '10'
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(6000); // 6 seconds max for complex query
    });
  });
});
