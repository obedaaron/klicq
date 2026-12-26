import { createHash, pbkdf2 as pbkdf2Callback, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import pg from 'pg';
import { connect as tlsConnect } from 'node:tls';

const pbkdf2 = promisify(pbkdf2Callback);
const COOKIE = 'klicqq_session';
const SESSION_DAYS = 14;
const PASSWORD_ITERATIONS = 310_000;

function sendJson(response, status, data, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  response.end(JSON.stringify(data));
}

function cookies(request) {
  const result = {};
  for (const item of String(request.headers.cookie || '').split(';')) {
    const split = item.trim().indexOf('=');
    if (split < 0) continue;
    const key = item.slice(0, split);
    try { result[key] = decodeURIComponent(item.slice(split + 1)); } catch {}
  }
  return result;
}

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

async function smtpSend({ to, subject, text }) {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASS: pass, SMTP_FROM: from } = process.env;
  const port = Number(process.env.SMTP_PORT || 465);
  if (!host || !user || !pass || !from || !Number.isInteger(port) || port < 1 || port > 65535 || process.env.SMTP_SECURE === 'false') {
    throw Object.assign(new Error('Email delivery is not configured. Set SMTP_HOST, SMTP_PORT (implicit TLS, normally 465), SMTP_USER, SMTP_PASS and SMTP_FROM.'), { status: 503 });
  }
  const socket = tlsConnect({ host, port, servername: host });
  await new Promise((resolve, reject) => { socket.once('secureConnect', resolve); socket.once('error', reject); });
  let buffer = '';
  const lines = [];
  let wake;
  socket.on('data', chunk => { buffer += chunk.toString('utf8'); let at; while ((at = buffer.indexOf('\n')) >= 0) { lines.push(buffer.slice(0, at).replace(/\r$/, '')); buffer = buffer.slice(at + 1); } wake?.(); });
  const reply = async () => {
    const out = [];
    while (true) {
      while (!lines.length) await new Promise((resolve, reject) => { wake = resolve; socket.once('error', reject); });
      const line = lines.shift(); out.push(line);
      if (/^\d{3} /.test(line)) break;
    }
    return out;
  };
  const command = async (line, expected) => { socket.write(line + '\r\n'); const lines = await reply(); if (!lines.at(-1)?.startsWith(String(expected))) throw new Error(`SMTP rejected a mail step (${lines.at(-1)?.slice(0, 3) || 'no response'}).`); };
  try {
    if (!(await reply()).at(-1)?.startsWith('220')) throw new Error('SMTP server did not greet the connection.');
    await command(`EHLO klicqq.local`, 250);
    await command('AUTH LOGIN', 334);
    await command(Buffer.from(user).toString('base64'), 334);
    await command(Buffer.from(pass).toString('base64'), 235);
    await command(`MAIL FROM:<${from}>`, 250);
    await command(`RCPT TO:<${to}>`, 250);
    await command('DATA', 354);
    const safeText = text.replace(/^\./gm, '..');
    socket.write(`From: Klicqq <${from}>\r\nTo: ${to}\r\nSubject: ${subject}\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\n${safeText}\r\n.\r\n`);
    const sent = await reply(); if (!sent.at(-1)?.startsWith('250')) throw new Error('SMTP server did not accept the message.');
    await command('QUIT', 221);
  } finally { socket.end(); }
}

function cookieHeader(token, maxAge, secure) {
  return `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

async function readJson(request, maxBytes = 20_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error('Request is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
  catch { throw Object.assign(new Error('Send valid JSON.'), { status: 400 }); }
}

function publicUser(row) {
  return { email: row.email, username: row.username, createdAt: row.created_at };
}

export async function createKlicqqBackend() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is required. Create a Neon database and add its connection string to .env.');
  const pool = new pg.Pool({ connectionString, ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : undefined, max: Number(process.env.PG_POOL_MAX || 10), idleTimeoutMillis: 30_000, connectionTimeoutMillis: 10_000 });
  const sql = (query) => { let index = 0; return query.replace(/\?/g, () => `$${++index}`); };
  const db = {
    prepare(query) {
      return {
        async get(...values) { const result = await pool.query(sql(query), values); return result.rows[0]; },
        async all(...values) { const result = await pool.query(sql(query), values); return result.rows; },
        async run(...values) { let statement = sql(query); if (/^\s*INSERT\s+INTO\s+users\b/i.test(query) && !/\bRETURNING\b/i.test(query)) statement += ' RETURNING id'; const result = await pool.query(statement, values); return { rowCount: result.rowCount, lastInsertRowid: result.rows[0]?.id }; },
      };
    },
    async exec(query) { await pool.query(query); },
  };
  const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
  await db.exec(schema);
  const limiter = new Map();
  const usernameCheckLimiter = new Map();
  const secureCookies = process.env.KLICQQ_COOKIE_SECURE === 'true';

  function limitAuth(request) {
    const ip = request.socket.remoteAddress || 'local';
    const now = Date.now();
    const entry = limiter.get(ip);
    if (!entry || now - entry.startedAt > 15 * 60_000) {
      limiter.set(ip, { startedAt: now, count: 1 });
      return;
    }
    entry.count += 1;
    if (limiter.size > 5000) {
      for (const [key, value] of limiter) if (now - value.startedAt > 15 * 60_000) limiter.delete(key);
    }
    if (entry.count > 20) throw Object.assign(new Error('Too many account attempts. Try again in 15 minutes.'), { status: 429 });
  }

  async function createSession(userId) {
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    const expires = now + SESSION_DAYS * 24 * 60 * 60_000;
    await db.prepare('INSERT INTO sessions(token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
      .run(tokenHash(token), userId, expires, now);
    return { token, expires };
  }

  async function readSession(request) {
    const token = cookies(request)[COOKIE];
    if (!token || token.length > 100) return null;
    const session = await db.prepare(`SELECT users.id, users.email, users.username, users.created_at, sessions.token_hash
      FROM sessions JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?`).get(tokenHash(token), Date.now());
    return session || null;
  }

  return async function handleApi(request, response, url) {
    if (!url.pathname.startsWith('/api/')) return false;
    const method = request.method || 'GET';
    try {
      if (url.pathname === '/api/health' && method === 'GET') {
        sendJson(response, 200, { status: 'ok', service: 'Klicqq', backend: 'Neon Postgres', version: '0.1.42' });
        return true;
      }

      if (url.pathname === '/api/projects' && method === 'GET') {
        const session = await readSession(request);
        if (!session) throw Object.assign(new Error('Sign in to open your saved projects.'), { status: 401 });
        const rows = await db.prepare('SELECT data_json FROM projects WHERE user_id = ? ORDER BY updated_at DESC').all(session.id);
        sendJson(response, 200, { projects: rows.map(row => JSON.parse(row.data_json)) });
        return true;
      }

      if (url.pathname === '/api/projects' && method === 'PUT') {
        const session = await readSession(request);
        if (!session) throw Object.assign(new Error('Sign in to save projects to the server.'), { status: 401 });
        const input = await readJson(request, 12_000_000);
        const project = input.project;
        if (!project || typeof project !== 'object' || typeof project.id !== 'string' || !project.id || project.id.length > 160) {
          throw Object.assign(new Error('Send a valid Klicqq project.'), { status: 400 });
        }
        const data = JSON.stringify(project);
        const updated = Number(project.updated) || Date.now();
        await db.prepare(`INSERT INTO projects(user_id, project_id, data_json, updated_at) VALUES (?, ?, ?, ?)
          ON CONFLICT(user_id, project_id) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at`)
          .run(session.id, project.id, data, updated);
        sendJson(response, 200, { ok: true, id: project.id });
        return true;
      }

      if (url.pathname.startsWith('/api/projects/') && method === 'DELETE') {
        const session = await readSession(request);
        if (!session) throw Object.assign(new Error('Sign in to remove a saved project.'), { status: 401 });
        const projectId = decodeURIComponent(url.pathname.slice('/api/projects/'.length));
        if (!projectId || projectId.length > 160) throw Object.assign(new Error('Invalid project id.'), { status: 400 });
        await db.prepare('DELETE FROM projects WHERE user_id = ? AND project_id = ?').run(session.id, projectId);
        sendJson(response, 200, { ok: true });
        return true;
      }

      if (url.pathname === '/api/auth/username-availability' && method === 'GET') {
        const ip = request.socket.remoteAddress || 'local';
        const now = Date.now();
        const entry = usernameCheckLimiter.get(ip);
        if (!entry || now - entry.startedAt > 15 * 60_000) usernameCheckLimiter.set(ip, { startedAt: now, count: 1 });
        else if (++entry.count > 60) throw Object.assign(new Error('Too many username checks. Wait a little and try again.'), { status: 429 });
        const username = String(url.searchParams.get('username') || '').trim().replace(/\s+/g, ' ');
        if (username.length < 2 || username.length > 30) {
          sendJson(response, 200, { valid: false, available: false, message: 'Use 2 to 30 characters.' });
          return true;
        }
        const existing = await db.prepare('SELECT id FROM users WHERE lower(username) = lower(?)').get(username);
        sendJson(response, 200, existing
          ? { valid: true, available: false, message: 'That username is already taken.' }
          : { valid: true, available: true, message: 'Username is available.' });
        return true;
      }

      if (url.pathname === '/api/auth/signup' && method === 'POST') {
        limitAuth(request);
        const input = await readJson(request);
        const username = String(input.username || '').trim().replace(/\s+/g, ' ');
        const email = String(input.email || '').trim().toLowerCase();
        const password = String(input.password || '');
        if (username.length < 2 || username.length > 30) throw Object.assign(new Error('Nickname must be between 2 and 30 characters.'), { status: 400 });
        const existingUsername = await db.prepare('SELECT id FROM users WHERE lower(username) = lower(?)').get(username);
        if (existingUsername) throw Object.assign(new Error('That username is already taken. Try another one.'), { status: 409 });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw Object.assign(new Error('Enter a valid email address.'), { status: 400 });
        if (password.length < 8 || password.length > 200) throw Object.assign(new Error('Password must be between 8 and 200 characters.'), { status: 400 });
        const salt = randomBytes(16);
        const hash = await pbkdf2(password, salt, PASSWORD_ITERATIONS, 32, 'sha256');
        const client = await pool.connect();
        let userId;
        try {
          await client.query('BEGIN');
          await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [username.toLocaleLowerCase('en-US')]);
          const duplicateUsername = await client.query('SELECT id FROM users WHERE lower(username) = lower($1) LIMIT 1', [username]);
          if (duplicateUsername.rowCount) throw Object.assign(new Error('That username is already taken. Try another one.'), { status: 409 });
          const result = await client.query('INSERT INTO users(email, username, username_changed_at, password_salt, password_hash, created_at) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id', [email, username, Date.now(), salt.toString('base64'), hash.toString('base64'), Date.now()]);
          userId = Number(result.rows[0].id);
          await client.query('COMMIT');
        } catch (error) {
          await client.query('ROLLBACK').catch(() => {});
          if (error.status) throw error;
          if (error.code === '23505' || String(error.message).toLowerCase().includes('unique')) {
            const duplicateUsername = await db.prepare('SELECT id FROM users WHERE lower(username) = lower(?)').get(username);
            if (duplicateUsername) throw Object.assign(new Error('That username was just taken. Try another one.'), { status: 409 });
            throw Object.assign(new Error('An account with this email already exists. Sign in instead.'), { status: 409 });
          }
          throw error;
        } finally {
          client.release();
        }
        const user = await db.prepare('SELECT id, email, username, created_at FROM users WHERE id = ?').get(userId);
        const session = await createSession(user.id);
        sendJson(response, 201, { user: publicUser(user) }, { 'Set-Cookie': cookieHeader(session.token, SESSION_DAYS * 24 * 60 * 60, secureCookies) });
        return true;
      }

      if (url.pathname === '/api/auth/login' && method === 'POST') {
        limitAuth(request);
        const input = await readJson(request);
        const email = String(input.email || '').trim().toLowerCase();
        const password = String(input.password || '');
        const user = await db.prepare('SELECT id, email, username, password_salt, password_hash, created_at FROM users WHERE email = ?').get(email);
        let valid = false;
        if (user && password.length <= 200) {
          const actual = await pbkdf2(password, Buffer.from(user.password_salt, 'base64'), PASSWORD_ITERATIONS, 32, 'sha256');
          const expected = Buffer.from(user.password_hash, 'base64');
          valid = actual.length === expected.length && timingSafeEqual(actual, expected);
        }
        if (!valid) throw Object.assign(new Error('Email or password is incorrect.'), { status: 401 });
        await db.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at <= ?').run(user.id, Date.now());
        const session = await createSession(user.id);
        sendJson(response, 200, { user: publicUser(user) }, { 'Set-Cookie': cookieHeader(session.token, SESSION_DAYS * 24 * 60 * 60, secureCookies) });
        return true;
      }

      if (url.pathname === '/api/auth/password-reset/request' && method === 'POST') {
        limitAuth(request);
        if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS || !process.env.SMTP_FROM) throw Object.assign(new Error('Email delivery is not configured on this Klicqq server yet. Copy .env.example to .env, add the SMTP sender settings, and restart Klicqq.'), { status: 503 });
        const input = await readJson(request);
        const email = String(input.email || '').trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw Object.assign(new Error('Enter the email address for your account.'), { status: 400 });
        const user = await db.prepare('SELECT email FROM users WHERE email = ?').get(email);
        if (user) {
          const code = String(randomBytes(4).readUInt32BE(0) % 1_000_000).padStart(6, '0');
          const expires = Date.now() + 10 * 60_000;
          await db.prepare(`INSERT INTO password_resets(email, code_hash, expires_at, attempts, reset_token_hash, reset_token_expires)
            VALUES (?, ?, ?, 0, NULL, NULL) ON CONFLICT(email) DO UPDATE SET code_hash=excluded.code_hash, expires_at=excluded.expires_at, attempts=0, reset_token_hash=NULL, reset_token_expires=NULL`)
            .run(email, tokenHash(`${email}:${code}`), expires);
          try { await smtpSend({ to: email, subject: 'Your Klicqq password reset code', text: `Your Klicqq verification code is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this message.` }); }
          catch (error) { await db.prepare('DELETE FROM password_resets WHERE email = ?').run(email); throw error; }
        }
        sendJson(response, 200, { ok: true, message: 'If an account exists for that email, a verification code has been sent.' });
        return true;
      }

      if (url.pathname === '/api/auth/password-reset/verify' && method === 'POST') {
        limitAuth(request);
        const input = await readJson(request);
        const email = String(input.email || '').trim().toLowerCase();
        const code = String(input.code || '').trim();
        const reset = await db.prepare('SELECT * FROM password_resets WHERE email = ?').get(email);
        if (!reset || reset.expires_at <= Date.now() || reset.attempts >= 5 || !/^\d{6}$/.test(code) || tokenHash(`${email}:${code}`) !== reset.code_hash) {
          if (reset && reset.expires_at > Date.now()) await db.prepare('UPDATE password_resets SET attempts = attempts + 1 WHERE email = ?').run(email);
          throw Object.assign(new Error('That code is invalid or expired. Request a new code and try again.'), { status: 400 });
        }
        const token = randomBytes(32).toString('base64url');
        await db.prepare('UPDATE password_resets SET reset_token_hash = ?, reset_token_expires = ? WHERE email = ?').run(tokenHash(token), Date.now() + 10 * 60_000, email);
        sendJson(response, 200, { resetToken: token });
        return true;
      }

      if (url.pathname === '/api/auth/password-reset/complete' && method === 'POST') {
        limitAuth(request);
        const input = await readJson(request);
        const email = String(input.email || '').trim().toLowerCase();
        const resetToken = String(input.resetToken || '');
        const password = String(input.password || '');
        if (password.length < 8 || password.length > 200) throw Object.assign(new Error('Password must be between 8 and 200 characters.'), { status: 400 });
        const reset = await db.prepare('SELECT * FROM password_resets WHERE email = ?').get(email);
        if (!reset || !reset.reset_token_hash || reset.reset_token_expires <= Date.now() || tokenHash(resetToken) !== reset.reset_token_hash) throw Object.assign(new Error('Your password reset has expired. Request a new code.'), { status: 400 });
        const salt = randomBytes(16);
        const hash = await pbkdf2(password, salt, PASSWORD_ITERATIONS, 32, 'sha256');
        const tx = await pool.connect();
        await tx.query('BEGIN');
        try {
          await tx.query('UPDATE users SET password_salt = $1, password_hash = $2 WHERE email = $3', [salt.toString('base64'), hash.toString('base64'), email]);
          await tx.query('DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = $1)', [email]);
          await tx.query('DELETE FROM password_resets WHERE email = $1', [email]);
          await tx.query('COMMIT');
        } catch (error) { await tx.query('ROLLBACK'); throw error; } finally { tx.release(); }
        sendJson(response, 200, { ok: true });
        return true;
      }

      if (url.pathname === '/api/auth/settings' && (method === 'GET' || method === 'PATCH')) {
        const session = await readSession(request);
        if (!session) throw Object.assign(new Error('Sign in again to manage account settings.'), { status: 401 });
        const stored = await db.prepare('SELECT username, username_changed_at FROM users WHERE id = ?').get(session.id);
        const changeAfter = Number(stored.username_changed_at || 0) + 15 * 24 * 60 * 60_000;
        if (method === 'GET') {
          const sessions = await db.prepare('SELECT token_hash, created_at, expires_at FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC').all(session.id, Date.now());
          sendJson(response, 200, { user: publicUser(session), usernameCanChangeAt: changeAfter, sessions: sessions.map(item => ({ current: item.token_hash === session.token_hash, createdAt: item.created_at, expiresAt: item.expires_at })) });
          return true;
        }
        const input = await readJson(request), username = String(input.username || '').trim().replace(/\s+/g, ' '), now = Date.now();
        if (username.length < 2 || username.length > 30) throw Object.assign(new Error('Nickname must be 2 to 30 characters.'), { status: 400 });
        const usernameChanged = username !== stored.username;
        if (usernameChanged && now < changeAfter) throw Object.assign(new Error('You can change your nickname once every 15 days. You can change it again on ' + new Date(changeAfter).toLocaleDateString() + '.'), { status: 429 });
        if (input.currentPassword || input.newPassword) {
          const currentPassword = String(input.currentPassword || ''), newPassword = String(input.newPassword || ''), credentials = await db.prepare('SELECT password_salt, password_hash FROM users WHERE id = ?').get(session.id);
          const check = await pbkdf2(currentPassword, Buffer.from(credentials.password_salt, 'base64'), PASSWORD_ITERATIONS, 32, 'sha256');
          if (!timingSafeEqual(check, Buffer.from(credentials.password_hash, 'base64'))) throw Object.assign(new Error('Your current password is incorrect.'), { status: 400 });
          if (newPassword.length < 8 || newPassword.length > 200) throw Object.assign(new Error('New password must be between 8 and 200 characters.'), { status: 400 });
          const salt = randomBytes(16), hash = await pbkdf2(newPassword, salt, PASSWORD_ITERATIONS, 32, 'sha256');
          await db.prepare('UPDATE users SET password_salt = ?, password_hash = ?, username = ?, username_changed_at = CASE WHEN ? THEN ? ELSE username_changed_at END WHERE id = ?').run(salt.toString('base64'), hash.toString('base64'), username, usernameChanged, now, session.id);
          await db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(session.id, session.token_hash);
        } else await db.prepare('UPDATE users SET username = ?, username_changed_at = CASE WHEN ? THEN ? ELSE username_changed_at END WHERE id = ?').run(username, usernameChanged, now, session.id);
        const user = await db.prepare('SELECT id, email, username, created_at, username_changed_at FROM users WHERE id = ?').get(session.id);
        sendJson(response, 200, { user: publicUser(user), usernameCanChangeAt: Number(user.username_changed_at || 0) + 15 * 24 * 60 * 60_000 });
        return true;
      }
      if (url.pathname === '/api/auth/sessions/revoke-others' && method === 'POST') {
        const session = await readSession(request);
        if (!session) throw Object.assign(new Error('Sign in again to manage account settings.'), { status: 401 });
        await db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(session.id, session.token_hash);
        sendJson(response, 200, { ok: true });
        return true;
      }

      if (url.pathname === '/api/auth/logout' && method === 'POST') {
        const token = cookies(request)[COOKIE];
        if (token) await db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token));
        sendJson(response, 200, { ok: true }, { 'Set-Cookie': cookieHeader('', 0, secureCookies) });
        return true;
      }

      if (url.pathname === '/api/auth/me' && method === 'GET') {
        const session = await readSession(request);
        if (!session) {
          sendJson(response, 200, { user: null });
          return true;
        }
        sendJson(response, 200, { user: publicUser(session) });
        return true;
      }

      sendJson(response, 404, { error: 'API route not found.' });
      return true;
    } catch (error) {
      const status = Number(error.status) || 500;
      if (status >= 500) console.error('Klicqq API request failed:', error);
      const code = String(error.code || '');
      const connectivityError = ['ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH'].includes(code) || /connection terminated|connection timeout/i.test(String(error.message || ''));
      const message = error.status ? error.message : connectivityError ? 'Klicqq could not reach the Neon database. Check the Internet/DNS connection and the pooled DATABASE_URL in .env, then restart the server.' : code.includes('BUSY') ? 'The account database is busy. Wait a moment and try again.' : code.includes('READONLY') ? 'The account database folder is read-only. Give the app write access to its data folder and restart it.' : 'The Klicqq backend could not complete that request. Check the server window for details.';
      sendJson(response, status, { error: message });
      return true;
    }
  };
}
