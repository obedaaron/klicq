import pg from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is missing. Add the Neon connection string to .env.');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 10_000, max: 1 });
const expectedTables = ['password_resets', 'projects', 'sessions', 'users'];

try {
  await pool.query('SELECT 1');
  const result = await pool.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN ('password_resets', 'projects', 'sessions', 'users')
    ORDER BY table_name
  `);
  const present = result.rows.map(row => row.table_name);
  const missing = expectedTables.filter(table => !present.includes(table));
  console.log('Neon connection: OK');
  console.log('Klicqq tables found:', present.length ? present.join(', ') : 'none');
  if (missing.length) {
    console.error('Missing tables:', missing.join(', '));
    console.error('Run the SQL in db/schema.sql in the Neon SQL Editor, or start Klicqq to apply it.');
    process.exitCode = 1;
  }
} catch (error) {
  console.error('Neon check failed:', error.code || error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
