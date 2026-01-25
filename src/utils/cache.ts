/**
 * Simple In-Memory Cache with TTL Support
 * Stores key-value pairs with optional time-to-live
 */

interface CacheEntry {
  value: unknown;
  expiresAt?: number;
}

class Cache {
  private store: Map<string, CacheEntry> = new Map();

  /**
   * Get value from cache if not expired
   */
  get(key: string): unknown {
    const entry = this.store.get(key);

    if (!entry) {
      return null;
    }

    // Check if expired
    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return null;
    }

    return entry.value;
  }

  /**
   * Set value in cache with optional TTL (in seconds)
   */
  set(key: string, value: unknown, ttlSeconds?: number): void {
    const entry: CacheEntry = { value };

    if (ttlSeconds) {
      entry.expiresAt = Date.now() + ttlSeconds * 1000;
    }

    this.store.set(key, entry);
  }

  /**
   * Delete key from cache
   */
  delete(key: string): void {
    this.store.delete(key);
  }

  /**
   * Clear entire cache
   */
  clear(): void {
    this.store.clear();
  }

  /**
   * Check if key exists and is not expired
   */
  has(key: string): boolean {
    const entry = this.store.get(key);

    if (!entry) {
      return false;
    }

    // Check if expired
    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return false;
    }

    return true;
  }
}

// Singleton instance
export const cache = new Cache();
