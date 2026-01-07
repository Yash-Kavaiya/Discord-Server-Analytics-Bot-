/**
 * Generic repository interface for data operations
 */
export interface IDataRepository<T> {
  /**
   * Saves an entity
   */
  save(id: string, data: T): Promise<void>;

  /**
   * Finds an entity by ID
   */
  find(id: string): Promise<T | null>;

  /**
   * Updates an entity
   */
  update(id: string, data: Partial<T>): Promise<void>;

  /**
   * Deletes an entity
   */
  delete(id: string): Promise<void>;

  /**
   * Finds multiple entities by query
   */
  findMany(query: Record<string, any>): Promise<T[]>;
}
