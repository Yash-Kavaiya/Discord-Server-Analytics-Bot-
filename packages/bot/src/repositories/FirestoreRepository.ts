import { Firestore } from 'firebase-admin/firestore';
import { IDataRepository, ILogger } from '@discord-analytics/shared';

/**
 * Generic Firestore repository implementation
 * Single Responsibility: Only handles Firestore operations
 */
export class FirestoreRepository<T> implements IDataRepository<T> {
  protected db: Firestore;
  protected collectionName: string;
  protected logger: ILogger;

  constructor(db: Firestore, collectionName: string, logger: ILogger) {
    this.db = db;
    this.collectionName = collectionName;
    this.logger = logger;
  }

  /**
   * Saves an entity to Firestore
   */
  async save(id: string, data: T): Promise<void> {
    try {
      await this.db.collection(this.collectionName).doc(id).set(this.toFirestore(data));
      this.logger.debug(`Saved document ${id} to ${this.collectionName}`);
    } catch (error) {
      this.logger.error(`Failed to save document ${id}`, error as Error);
      throw error;
    }
  }

  /**
   * Finds an entity by ID
   */
  async find(id: string): Promise<T | null> {
    try {
      const doc = await this.db.collection(this.collectionName).doc(id).get();
      if (!doc.exists) {
        return null;
      }
      return this.fromFirestore(doc.data()!);
    } catch (error) {
      this.logger.error(`Failed to find document ${id}`, error as Error);
      throw error;
    }
  }

  /**
   * Updates an entity
   */
  async update(id: string, data: Partial<T>): Promise<void> {
    try {
      await this.db.collection(this.collectionName).doc(id).update(this.toFirestore(data));
      this.logger.debug(`Updated document ${id} in ${this.collectionName}`);
    } catch (error) {
      this.logger.error(`Failed to update document ${id}`, error as Error);
      throw error;
    }
  }

  /**
   * Deletes an entity
   */
  async delete(id: string): Promise<void> {
    try {
      await this.db.collection(this.collectionName).doc(id).delete();
      this.logger.debug(`Deleted document ${id} from ${this.collectionName}`);
    } catch (error) {
      this.logger.error(`Failed to delete document ${id}`, error as Error);
      throw error;
    }
  }

  /**
   * Finds multiple entities by query
   */
  async findMany(query: Record<string, any>): Promise<T[]> {
    try {
      let ref: any = this.db.collection(this.collectionName);

      // Build query
      for (const [field, value] of Object.entries(query)) {
        ref = ref.where(field, '==', value);
      }

      const snapshot = await ref.get();
      return snapshot.docs.map((doc: any) => this.fromFirestore(doc.data()));
    } catch (error) {
      this.logger.error('Failed to query documents', error as Error);
      throw error;
    }
  }

  /**
   * Converts data to Firestore format (handles Dates)
   */
  protected toFirestore(data: any): any {
    const result: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value instanceof Date) {
        result[key] = value;
      } else if (typeof value === 'object' && value !== null) {
        result[key] = this.toFirestore(value);
      } else {
        result[key] = value;
      }
    }
    return result;
  }

  /**
   * Converts Firestore data to application format
   */
  protected fromFirestore(data: any): T {
    return data as T;
  }
}
