// src/utils/cronHelper.ts

import { ScheduleFrequency } from '../database/schemas/scheduledReports.schema.js';

export interface CronOptions {
  frequency?: ScheduleFrequency | null;
  timezone: string;

  // Weekly
  weeklyDays?: string[];

  // Monthly
  monthlyDay?: number;

  // Quarterly
  quarterlyStartMonth?: number;
  quarterlyStartDay?: number;

  // Yearly
  yearlyMonth?: number;
  yearlyDay?: number;
}


/**
 * Generate cron expression from schedule options
 *
 * Cron format: minute hour day month dayOfWeek
 * (node-cron supports optional seconds field, but we'll use 5-field format)
 */
export class CronHelper {
  /**
   * Generate cron expression
   */
static generateCronExpression(options: CronOptions): string | null {
  const { frequency } = options;

  if (!frequency) {
    // frequency can be null or undefined
    return null;
  }

  switch (frequency) {
    case 'daily':
      return this.generateDaily();

    case 'weekly':
      return this.generateWeekly(options.weeklyDays || []);

    case 'biweekly':
      return this.generateBiWeekly(options.weeklyDays?.[0] || 'monday');

    case 'monthly':
      return this.generateMonthly(options.monthlyDay || 1);

    case 'quarterly':
      return this.generateQuarterly(
        options.quarterlyStartMonth || 1,
        options.quarterlyStartDay || 1
      );

    case 'yearly':
      return this.generateYearly(
        options.yearlyMonth || 1,
        options.yearlyDay || 1
      );

    default:
      throw new Error(`Invalid frequency: ${frequency}`);
  }
}


  /**
   * Daily: Every day at 12:00 AM
   * Cron: 0 0 * * *
   */
  private static generateDaily(): string {
    return '0 0 * * *';
  }

  /**
   * Weekly: Specific days at 12:00 AM
   * Example: Sunday, Monday -> 0 0 * * 0,1
   */
  private static generateWeekly(days: string[]): string {
    if (!days || days.length === 0) {
      throw new Error('Weekly schedule requires at least one day');
    }

    const dayMap: Record<string, number> = {
      sunday: 0,
      monday: 1,
      tuesday: 2,
      wednesday: 3,
      thursday: 4,
      friday: 5,
      saturday: 6,
    };

    const dayNumbers = days.map((d) => dayMap[d.toLowerCase()]).sort();
    return `0 0 * * ${dayNumbers.join(',')}`; // Runs at midnight on specified days
  }

  /**
   * BiWeekly: Every two weeks on specified day at 12:00 AM
   * Note: Cron doesn't support "every 2 weeks" natively,
   * so we'll trigger weekly and handle biweekly logic in code
   */
  private static generateBiWeekly(day: string): string {
    const dayMap: Record<string, number> = {
      sunday: 0,
      monday: 1,
      tuesday: 2,
      wednesday: 3,
      thursday: 4,
      friday: 5,
      saturday: 6,
    };

    const dayNumber = dayMap[day.toLowerCase()] || 1;
    return `0 0 * * ${dayNumber}`; // Runs weekly, biweekly logic handled in code
  }

  /**
   * Monthly: Specific day of month at 12:00 AM
   * Example: Day 15 -> 0 0 15 * *
   */
  private static generateMonthly(day: number): string {
    if (day < 1 || day > 28) {
      throw new Error('Monthly day must be between 1 and 28');
    }

    return `0 0 ${day} * *`; // Runs at midnight on specified day each month
  }

  /**
   * Quarterly: Specific day/month, then every 3 months
   * Example: April 1 -> 0 0 1 4,7,10,1 *
   * (April 1, July 1, October 1, January 1)
   */
  private static generateQuarterly(startMonth: number, day: number): string {
    if (startMonth < 1 || startMonth > 12) {
      throw new Error('Quarterly start month must be between 1 and 12');
    }

    if (day < 1 || day > 28) {
      throw new Error('Quarterly day must be between 1 and 28');
    }

    // Calculate quarter months
    const months: number[] = [];
    for (let i = 0; i < 4; i++) {
      const month = ((startMonth - 1 + i * 3) % 12) + 1;
      months.push(month);
    }

    return `0 0 ${day} ${months.sort((a, b) => a - b).join(',')} *`;
  }

  /**
   * Yearly: Specific day and month at 12:00 AM
   * Example: March 15 -> 0 0 15 3 *
   */
  private static generateYearly(month: number, day: number): string {
    if (month < 1 || month > 12) {
      throw new Error('Yearly month must be between 1 and 12');
    }

    if (day < 1 || day > 28) {
      throw new Error('Yearly day must be between 1 and 28');
    }

    return `0 0 ${day} ${month} *`; // Runs at midnight on specified date each year
  }

/**
 * Calculate next run date based on cron expression
 */
static calculateNextRunDate(cronExpression: string | null, timezone: string): Date | null {
  if (!cronExpression) {
    return null;
  }

  // For simplicity, we'll calculate next run assuming UTC
  // In production, use a library like 'cron-parser' with timezone support
  const now = new Date();
  const [minute, hour, dayOfMonth, month, dayOfWeek] = cronExpression.split(' ');

  // Simple next run calculation (midnight today or tomorrow)
  const nextRun = new Date(now);
  nextRun.setHours(parseInt(hour) || 0);
  nextRun.setMinutes(parseInt(minute) || 0);
  nextRun.setSeconds(0);
  nextRun.setMilliseconds(0);

  // If time has passed today, move to tomorrow
  if (nextRun <= now) {
    nextRun.setDate(nextRun.getDate() + 1);
  }

  return nextRun;
}


  /**
   * Validate cron expression format
   */
  static isValidCronExpression(expression: string): boolean {
    const parts = expression.split(' ');

    // Must have 5 parts (minute hour day month dayOfWeek)
    if (parts.length !== 5) {
      return false;
    }

    // Basic validation (can be enhanced)
    return true;
  }

  /**
   * Check if biweekly run should execute
   * (Since cron runs weekly, we check if it's been 2 weeks since last run)
   */
  static shouldRunBiweekly(lastRunAt: Date | null): boolean {
    if (!lastRunAt) return true; // First run

    const daysSinceLastRun = Math.floor(
      (Date.now() - lastRunAt.getTime()) / (1000 * 60 * 60 * 24)
    );

    return daysSinceLastRun >= 14;
  }

  /**
   * Get human-readable schedule description
   */
  static getScheduleDescription(options: CronOptions): string {
    const { frequency } = options;

    switch (frequency) {
      case 'daily':
        return 'Every day at 12:00 AM';

      case 'weekly':
        if (!options.weeklyDays || options.weeklyDays.length === 0) {
          return 'Weekly';
        }
        const days = options.weeklyDays
          .map((d) => d.charAt(0).toUpperCase() + d.slice(1))
          .join(', ');
        return `Every ${days} at 12:00 AM`;

      case 'biweekly':
        const biweeklyDay = options.weeklyDays?.[0] || 'Monday';
        return `Every 2 weeks on ${biweeklyDay.charAt(0).toUpperCase() + biweeklyDay.slice(1)} at 12:00 AM`;

      case 'monthly':
        const day = options.monthlyDay || 1;
        return `Monthly on day ${day} at 12:00 AM`;

      case 'quarterly':
        const qMonth = options.quarterlyStartMonth || 1;
        const qDay = options.quarterlyStartDay || 1;
        const monthNames = [
          'January',
          'February',
          'March',
          'April',
          'May',
          'June',
          'July',
          'August',
          'September',
          'October',
          'November',
          'December',
        ];
        return `Quarterly starting ${monthNames[qMonth - 1]} ${qDay} at 12:00 AM`;

      case 'yearly':
        const yMonth = options.yearlyMonth || 1;
        const yDay = options.yearlyDay || 1;
        const yMonthNames = [
          'January',
          'February',
          'March',
          'April',
          'May',
          'June',
          'July',
          'August',
          'September',
          'October',
          'November',
          'December',
        ];
        return `Yearly on ${yMonthNames[yMonth - 1]} ${yDay} at 12:00 AM`;

      default:
        return 'Unknown schedule';
    }
  }
}
