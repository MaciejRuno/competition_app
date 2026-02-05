import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database file path
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../data/scoring.db');

/**
 * Initialize SQLite database connection
 * Creates tables if they don't exist
 */
export function initDatabase() {
    const db = new Database(DB_PATH);
    
    // Enable foreign keys
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    
    // Create tables
    createTables(db);
    
    console.log('Database initialized at:', DB_PATH);
    return db;
}

/**
 * Create database tables
 */
function createTables(db) {
    // Competitions table
    db.exec(`
        CREATE TABLE IF NOT EXISTS competitions (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            created_by TEXT,
            guest_weight REAL DEFAULT 0.5,
            status TEXT DEFAULT 'lobby',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
    
    // Users table (participants in competitions)
    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            competition_id TEXT NOT NULL,
            nickname TEXT NOT NULL,
            is_guest INTEGER DEFAULT 0,
            joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (competition_id) REFERENCES competitions(id) ON DELETE CASCADE
        )
    `);
    
    // Stages table
    db.exec(`
        CREATE TABLE IF NOT EXISTS stages (
            id TEXT PRIMARY KEY,
            competition_id TEXT NOT NULL,
            name TEXT NOT NULL,
            weight REAL NOT NULL DEFAULT 1.0,
            max_score INTEGER DEFAULT 10,
            type TEXT DEFAULT 'normal',
            allow_participant_scoring INTEGER DEFAULT 1,
            ranking_config TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (competition_id) REFERENCES competitions(id) ON DELETE CASCADE
        )
    `);
    
    // Votes table
    db.exec(`
        CREATE TABLE IF NOT EXISTS votes (
            id TEXT PRIMARY KEY,
            stage_id TEXT NOT NULL,
            voter_id TEXT NOT NULL,
            target_id TEXT NOT NULL,
            score INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (stage_id) REFERENCES stages(id) ON DELETE CASCADE,
            FOREIGN KEY (voter_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (target_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE(stage_id, voter_id, target_id)
        )
    `);
    
    // Create indexes for better query performance
    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_users_competition ON users(competition_id);
        CREATE INDEX IF NOT EXISTS idx_stages_competition ON stages(competition_id);
        CREATE INDEX IF NOT EXISTS idx_votes_stage ON votes(stage_id);
        CREATE INDEX IF NOT EXISTS idx_votes_voter ON votes(voter_id);
        CREATE INDEX IF NOT EXISTS idx_votes_target ON votes(target_id);
    `);
    
    // Migration: Add is_guest column to existing databases
    try {
        db.exec(`ALTER TABLE users ADD COLUMN is_guest INTEGER DEFAULT 0`);
    } catch {
        // Column already exists, ignore error
    }
    
    // Migration: Add guest_weight column to existing databases
    try {
        db.exec(`ALTER TABLE competitions ADD COLUMN guest_weight REAL DEFAULT 0.5`);
    } catch {
        // Column already exists, ignore error
    }
    
    // Migration: Add type column to stages table
    try {
        db.exec(`ALTER TABLE stages ADD COLUMN type TEXT DEFAULT 'normal'`);
    } catch {
        // Column already exists, ignore error
    }
    
    // Migration: Add allow_participant_scoring column to stages table
    try {
        db.exec(`ALTER TABLE stages ADD COLUMN allow_participant_scoring INTEGER DEFAULT 1`);
    } catch {
        // Column already exists, ignore error
    }
    
    // Migration: Add ranking_config column to stages table
    try {
        db.exec(`ALTER TABLE stages ADD COLUMN ranking_config TEXT`);
    } catch {
        // Column already exists, ignore error
    }
    
    // Migration: Add matchmaking_config column to stages table
    try {
        db.exec(`ALTER TABLE stages ADD COLUMN matchmaking_config TEXT`);
    } catch {
        // Column already exists, ignore error
    }
    
    // Migration: Add status column to competitions table
    try {
        db.exec(`ALTER TABLE competitions ADD COLUMN status TEXT DEFAULT 'lobby'`);
    } catch {
        // Column already exists, ignore error
    }
    
    // Migration: Set existing competitions to 'active' status (they were created before lobby mode)
    try {
        db.exec(`UPDATE competitions SET status = 'active' WHERE status IS NULL OR status = ''`);
    } catch {
        // Ignore error
    }
    
    // Matches table for matchmaking stages
    db.exec(`
        CREATE TABLE IF NOT EXISTS matches (
            id TEXT PRIMARY KEY,
            stage_id TEXT NOT NULL,
            round INTEGER NOT NULL,
            match_number INTEGER NOT NULL,
            participant_a TEXT,
            participant_b TEXT,
            score_a INTEGER DEFAULT 0,
            score_b INTEGER DEFAULT 0,
            winner TEXT,
            status TEXT DEFAULT 'pending',
            next_match_id TEXT,
            is_bye INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (stage_id) REFERENCES stages(id) ON DELETE CASCADE
        )
    `);
    
    // Create indexes for matches
    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_matches_stage ON matches(stage_id);
        CREATE INDEX IF NOT EXISTS idx_matches_next ON matches(next_match_id);
    `);
    
    // Registered users table for nickname reservation
    db.exec(`
        CREATE TABLE IF NOT EXISTS registered_users (
            id TEXT PRIMARY KEY,
            nickname TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            email TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
    
    // Create index for nickname lookups
    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_registered_users_nickname ON registered_users(nickname);
    `);
}

// Export singleton instance
let dbInstance = null;

export function getDatabase() {
    if (!dbInstance) {
        dbInstance = initDatabase();
    }
    return dbInstance;
}

export default getDatabase;
