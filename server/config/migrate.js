import { pool } from './database.js'

// Brings a database made before email login up to date. Every statement is safe to
// run again, so the server runs this on every start (no reset, no data lost).
export async function ensureSchema() {
  await pool.query(`
    ALTER TABLE IF EXISTS users
      ADD COLUMN IF NOT EXISTS email TEXT UNIQUE,
      ADD COLUMN IF NOT EXISTS password_hash TEXT,
      ADD COLUMN IF NOT EXISTS session_epoch INTEGER NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT false;

    DO $$ BEGIN
      IF to_regclass('users') IS NOT NULL THEN
        CREATE TABLE IF NOT EXISTS auth_tokens (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          purpose TEXT NOT NULL CHECK (purpose IN ('reset')),
          token_hash TEXT UNIQUE NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL,
          used_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        -- Usernames are unique ignoring case. Skipped (with a notice) if old data has
        -- names that differ only by case, instead of stopping the server.
        BEGIN
          CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_key ON users (lower(username));
        EXCEPTION WHEN unique_violation THEN
          RAISE NOTICE 'users_username_lower_key not created: some usernames differ only by case';
        END;
      END IF;
    END $$;
  `)
}
