/**
 * Database Service
 * SQLite database for storing request/response logs
 * Credentials are never stored - only sanitized data
 */

import { Database } from 'bun:sqlite';
import path from 'path';

let db: Database | null = null;

/**
 * Initialize database connection
 */
export function initializeDatabase(): Database {
  if (db) return db;

  const dataDir = path.join(process.cwd(), 'data');
  const dbPath = path.join(dataDir, 'proxy_logs.db');

  // Create data directory if it doesn't exist
  try {
    const fs = require('fs');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  } catch (error) {
    console.warn('⚠️  Could not create data directory:', error);
  }

  db = new Database(dbPath);

  // Enable foreign keys
  db.exec('PRAGMA foreign_keys = ON');

  // Create tables
  createTables();

  console.log(`✅ Database initialized: ${dbPath}`);
  return db;
}

/**
 * Get database instance
 */
export function getDatabase(): Database {
  if (!db) {
    return initializeDatabase();
  }
  return db;
}

/**
 * Create database tables
 */
function createTables(): void {
  if (!db) return;

  // Providers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS providers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      base_url TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Requests table
  db.exec(`
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      provider_id TEXT NOT NULL,
      request_hash TEXT NOT NULL UNIQUE,
      method TEXT NOT NULL,
      url TEXT NOT NULL,
      query_params TEXT,
      body TEXT,
      headers TEXT,
      api_key_id TEXT,
      app_name TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (provider_id) REFERENCES providers(id)
    )
  `);

  // Responses table
  db.exec(`
    CREATE TABLE IF NOT EXISTS responses (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL UNIQUE,
      status_code INTEGER NOT NULL,
      headers TEXT,
      body TEXT,
      body_preview TEXT,
      response_time_ms INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (request_id) REFERENCES requests(id)
    )
  `);

  // Request cache table (for deduplication)
  db.exec(`
    CREATE TABLE IF NOT EXISTS request_cache (
      request_hash TEXT PRIMARY KEY,
      latest_response_id TEXT NOT NULL,
      hit_count INTEGER DEFAULT 1,
      last_hit_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (latest_response_id) REFERENCES responses(id)
    )
  `);

  // API Keys table (v0.0.2+)
  db.exec(`
    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      proxy_auth_key TEXT UNIQUE NOT NULL,
      app_name TEXT NOT NULL,
      title TEXT,
      description TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME
    )
  `);

  // Create indexes for faster queries
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_requests_provider ON requests(provider_id);
    CREATE INDEX IF NOT EXISTS idx_requests_hash ON requests(request_hash);
    CREATE INDEX IF NOT EXISTS idx_requests_api_key ON requests(api_key_id);
    CREATE INDEX IF NOT EXISTS idx_responses_request ON responses(request_id);
    CREATE INDEX IF NOT EXISTS idx_cache_hash ON request_cache(request_hash);
    CREATE INDEX IF NOT EXISTS idx_api_keys_proxy_key ON api_keys(proxy_auth_key);
    CREATE INDEX IF NOT EXISTS idx_api_keys_status ON api_keys(status);
  `);

  console.log('📊 Database tables created');
}

/**
 * Close database connection
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    console.log('🔌 Database connection closed');
  }
}

/**
 * Execute query with parameters
 */
export function query<T = unknown>(sql: string, params?: unknown[]): T[] {
  const database = getDatabase();
  const stmt = database.prepare(sql);
  return (params ? stmt.all(...params) : stmt.all()) as T[];
}

/**
 * Execute single row query
 */
export function queryOne<T = unknown>(sql: string, params?: unknown[]): T | null {
  const database = getDatabase();
  const stmt = database.prepare(sql);
  return ((params ? stmt.get(...params) : stmt.get()) as T) || null;
}

/**
 * Execute insert/update/delete
 */
export function execute(sql: string, params?: unknown[]): { changes: number; lastInsertRowid: number } {
  const database = getDatabase();
  const stmt = database.prepare(sql);
  return (params ? stmt.run(...params) : stmt.run()) as {
    changes: number;
    lastInsertRowid: number;
  };
}

