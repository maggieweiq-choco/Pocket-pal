import './dotenv.js'
import pg from 'pg'

// pg reads PGHOST, PGUSER, PGPASSWORD, etc. from the environment when DATABASE_URL is not set
const connectionString = process.env.DATABASE_URL || undefined
const host = connectionString || process.env.PGHOST || 'localhost'
const isLocal = /localhost|127\.0\.0\.1/.test(host)

export const pool = new pg.Pool({
  connectionString,
  max: Number(process.env.PGPOOL_MAX) || 10,
  ssl: isLocal ? false : { rejectUnauthorized: false }
})

export async function withTransaction(fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
