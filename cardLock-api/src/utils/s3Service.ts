
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { logger } from '../.../../config/logger.js';
import { AppError } from '../.../../middleware/errorHandler.js';

export class S3Service {
  private static client: S3Client;
  private static bucketName: string;
  private static region: string;
  
  /**
   * Initialize S3 client
   */
  static initialize(): void {
    this.region = process.env.AWS_REGION || 'us-east-1';
    this.bucketName = process.env.AWS_S3_BUCKET_NAME || '';
    
    if (!this.bucketName) {
      logger.warn('S3 bucket name not configured. S3 features will be disabled.');
      return;
    }
    
    this.client = new S3Client({
      region: this.region,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      },
    });
    
    logger.info('S3 Service initialized', {
      region: this.region,
      bucket: this.bucketName,
    });
  }
  
  /**
   * Upload file to S3
   */
  static async uploadFile(
    key: string,
    buffer: Buffer,
    contentType: string = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ): Promise<{ key: string; url: string }> {
    try {
      if (!this.client) {
        throw new AppError('S3 service not initialized', 500);
      }
      
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        ServerSideEncryption: 'AES256',
      });
      
      await this.client.send(command);
      
      // Generate presigned URL (valid for 7 days)
      const url = await this.getPresignedUrl(key, 7 * 24 * 60 * 60);
      
      logger.info('File uploaded to S3', {
        key,
        size: buffer.length,
      });
      
      return { key, url };
    } catch (error) {
      logger.error('Failed to upload file to S3', {
        key,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new AppError('Failed to upload file to S3', 500);
    }
  }
  
  /**
   * Get presigned URL for file download
   */
  static async getPresignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    try {
      if (!this.client) {
        throw new AppError('S3 service not initialized', 500);
      }
      
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });
      
      const url = await getSignedUrl(this.client, command, { expiresIn });
      
      return url;
    } catch (error) {
      logger.error('Failed to generate presigned URL', {
        key,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new AppError('Failed to generate download URL', 500);
    }
  }
  
  /**
   * Delete file from S3
   */
  static async deleteFile(key: string): Promise<void> {
    try {
      if (!this.client) {
        throw new AppError('S3 service not initialized', 500);
      }
      
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });
      
      await this.client.send(command);
      
      logger.info('File deleted from S3', { key });
    } catch (error) {
      logger.error('Failed to delete file from S3', {
        key,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new AppError('Failed to delete file from S3', 500);
    }
  }
  
  /**
   * Check if file exists in S3
   */
  static async fileExists(key: string): Promise<boolean> {
    try {
      if (!this.client) {
        return false;
      }
      
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });
      
      await this.client.send(command);
      return true;
    } catch (error) {
      return false;
    }
  }
  
  /**
   * Generate S3 key for report
   */
  static generateReportKey(userId: string, reportId: string, filename: string): string {
    const date = new Date().toISOString().split('T')[0];
    return `reports/${userId}/${reportId}/${date}/${filename}`;
  }
  
  /**
   * Get bucket name
   */
  static getBucketName(): string {
    return this.bucketName;
  }
  
  /**
   * Get region
   */
  static getRegion(): string {
    return this.region;
  }
  
  /**
   * Check if S3 is configured
   */
  static isConfigured(): boolean {
    return !!(this.client && this.bucketName);
  }
}