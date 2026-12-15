import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { validateAnswers } from '../src/data/recruitment.js';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

export function membershipHandler({ filename, adminEmail, passwordHash, secure = false }) {
  mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS members (id INTEGER PRIMARY KEY, name TEXT NOT NULL, roll TEXT NOT NULL UNIQUE, branch TEXT NOT NULL, section TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, joining_year INTEGER NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);`);
  const attempts = new Map();
  const columns = db.prepare('PRAGMA table_info(members)').all().map(c => c.name);
  for (const column of ['domain', 'domainReason', 'dqReason', 'suggestions']) {
    if (!columns.includes(column)) db.exec(`ALTER TABLE members ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
  }
  const hash = value => createHash('sha256').update(value).digest('hex');
  const limited = (key, max) => {
    const now = Date.now();
    for (const [k, v] of attempts) if (v.until < now) attempts.delete(k);
    const record = attempts.get(key) || { count: 0, until: now + 15 * 60 * 1000 };
    attempts.set(key, record);
    return ++record.count > max;
  };
  return async (req, res, next) => {
    const route = new URL(req.url, 'http://localhost').pathname;
    if (!route.startsWith('/api/membership/')) return next();
    res.setHeader('Cache-Control', 'no-store');
    const send = (status, data) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); };
    try {
      if (!['GET', 'POST'].includes(req.method)) return send(405, { error: 'Method not allowed' });
      if (req.method === 'POST' && (!req.headers.origin || new URL(req.headers.origin).host !== req.headers.host)) return send(403, { error: 'Invalid request origin' });
      let body = {};
      if (req.method === 'POST') {
        let raw = '';
        for await (const chunk of req) { raw += chunk; if (Buffer.byteLength(raw) > 65536) return send(413, { error: 'Request too large' }); }
        try { body = JSON.parse(raw); } catch { return send(400, { error: 'Invalid request' }); }
      }
      const ip = req.socket.remoteAddress;
      if (route.endsWith('/register') && req.method === 'POST') {
        if (limited(`join:${ip}`, 30)) return send(429, { error: 'Please wait before trying again.' });
        const answerError = validateAnswers(body);
        if (answerError) return send(400, { error: answerError });
        const fields = ['name', 'roll', 'branch', 'section', 'email', 'phone', 'domain', 'domainReason', 'dqReason', 'suggestions'];
        if (fields.some(key => typeof body[key] !== 'string')) return send(400, { error: 'Complete all fields.' });
        const member = Object.fromEntries(fields.map(key => [key, body[key].trim()]));
        member.roll = member.roll.toUpperCase(); member.email = member.email.toLowerCase();
        member.section = member.section.toUpperCase(); member.phone = member.phone.replace(/[\s()-]/g, '');
        if (member.name.length < 2 || member.name.length > 100 || !/^[A-Z0-9-]{5,24}$/.test(member.roll) || !['DS', 'CyS', 'AI&DS'].includes(member.branch) || !/^[A-Z0-9-]{1,10}$/.test(member.section) || member.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member.email) || !/^\+?[0-9]{10,15}$/.test(member.phone)) return send(400, { error: 'Check your name, roll number, email and phone number.' });
        const now = new Date();
        const year = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Kolkata' }).format(now));
        try { db.prepare('INSERT INTO members (name,roll,branch,section,email,phone,domain,domainReason,dqReason,suggestions,joining_year,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(...fields.map(key => member[key]), year, now.toISOString()); }
        catch (error) { if (error.message.includes('UNIQUE')) return send(409, { error: 'This roll number is already registered.' }); throw error; }
        return send(201, { success: true, joiningYear: year });
      }
      if (route.endsWith('/login') && req.method === 'POST') {
        if (!adminEmail || !passwordHash) return send(503, { error: 'Admin login has not been configured.' });
        if (limited(`login:${ip}`, 10)) return send(429, { error: 'Too many attempts. Try again in 15 minutes.' });
        if (typeof body.password !== 'string' || body.password.length > 256 || typeof body.email !== 'string') return send(401, { error: 'Incorrect email or password.' });
        const [salt, expected] = passwordHash.split(':');
        const actual = scryptSync(body.password, salt, 64);
        const target = Buffer.from(expected, 'hex');
        if (target.length !== actual.length || !timingSafeEqual(actual, target) || body.email.trim().toLowerCase() !== adminEmail.toLowerCase()) return send(401, { error: 'Incorrect email or password.' });
        const token = randomBytes(32).toString('hex');
        db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
        db.prepare('INSERT INTO sessions VALUES (?,?)').run(hash(token), Date.now() + 8 * 3600000);
        res.setHeader('Set-Cookie', `dq_admin=${token}; HttpOnly; SameSite=Strict; Path=/api/membership; Max-Age=28800${secure ? '; Secure' : ''}`);
        return send(200, { success: true });
      }
      const token = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('dq_admin='))?.slice(9) || '';
      const session = db.prepare('SELECT expires FROM sessions WHERE token = ?').get(hash(token));
      if (!session || session.expires < Date.now()) return send(401, { error: 'Please sign in.' });
      if (route.endsWith('/logout') && req.method === 'POST') {
        db.prepare('DELETE FROM sessions WHERE token = ?').run(hash(token));
        res.setHeader('Set-Cookie', `dq_admin=; HttpOnly; SameSite=Strict; Path=/api/membership; Max-Age=0${secure ? '; Secure' : ''}`);
        return send(200, { success: true });
      }
      if (route.endsWith('/members') && req.method === 'GET') return send(200, { members: db.prepare('SELECT * FROM members ORDER BY created_at DESC').all() });
      return send(404, { error: 'Not found' });
    } catch { return send(500, { error: 'Unable to complete this request. Please try again.' }); }
  };
}
