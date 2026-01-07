import { initializeApp, cert, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { ILogger } from '@discord-analytics/shared';

/**
 * Firebase initialization service
 * Single Responsibility: Firebase setup and configuration
 */
export class FirebaseService {
  private app: App | null = null;
  private db: Firestore | null = null;
  private logger: ILogger;

  constructor(logger: ILogger) {
    this.logger = logger;
  }

  /**
   * Initializes Firebase Admin SDK
   */
  initialize(serviceAccountPath?: string): void {
    try {
      if (serviceAccountPath) {
        this.app = initializeApp({
          credential: cert(serviceAccountPath),
        });
      } else {
        // Use default credentials (for Cloud Run, etc.)
        this.app = initializeApp();
      }

      this.db = getFirestore(this.app);
      this.logger.info('Firebase initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Firebase', error as Error);
      throw error;
    }
  }

  /**
   * Gets Firestore instance
   */
  getFirestore(): Firestore {
    if (!this.db) {
      throw new Error('Firebase not initialized. Call initialize() first.');
    }
    return this.db;
  }

  /**
   * Gets Firebase app instance
   */
  getApp(): App {
    if (!this.app) {
      throw new Error('Firebase not initialized. Call initialize() first.');
    }
    return this.app;
  }
}
