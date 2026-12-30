// Accounts: an email address, a code sent to it, and one saved game. No passwords are kept. Codes and sign-in keys are stored only as hashes.
import { DurableObject } from 'cloudflare:workers';
import { send, codeMail, welcomeMail, mailReady } from './mail.js';
import { tables, owned, packs, order, paid, told, inside, open } from './shop.js';
const DAY = 864e5, hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''), hash = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('true-city:' + s))), secret = n => hex(crypto.getRandomValues(new Uint8Array(n))), MAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/, MAX = 400000;
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !d; };
export class Accounts extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; const q = s => this.sql.exec(s);
    q('CREATE TABLE IF NOT EXISTS people (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, made INTEGER NOT NULL, body TEXT, n INTEGER NOT NULL DEFAULT 0, at INTEGER)'); q('CREATE TABLE IF NOT EXISTS codes (email TEXT PRIMARY KEY, h TEXT NOT NULL, till INTEGER NOT NULL, tries INTEGER NOT NULL)'); q('CREATE TABLE IF NOT EXISTS keys (h TEXT PRIMARY KEY, who TEXT NOT NULL, till INTEGER NOT NULL)'); q('CREATE TABLE IF NOT EXISTS hits (k TEXT NOT NULL, at INTEGER NOT NULL)'); q('CREATE INDEX IF NOT EXISTS hitk ON hits (k, at)'); tables(q);
  }
  one(s, ...a) { return this.sql.exec(s, ...a).toArray()[0]; }
  // at most n of something within a time; counts this one when it is allowed
  few(L) { const now = Date.now(); for (const [k, n, ms] of L) if (this.one('SELECT count(*) c FROM hits WHERE k = ? AND at > ?', k, now - ms).c >= n) return false; for (const k of new Set(L.map(e => e[0]))) this.sql.exec('INSERT INTO hits VALUES (?, ?)', k, now); if (Math.random() < .05) { this.sql.exec('DELETE FROM hits WHERE at < ?', now - DAY); this.sql.exec('DELETE FROM codes WHERE till < ?', now); this.sql.exec('DELETE FROM keys WHERE till < ?', now); } return true; }
  async start(email, ip) {
    if (!mailReady(this.env)) return [503, { error: 'off' }]; email = String(email || '').trim().toLowerCase(); if (email.length > 120 || !MAIL.test(email)) return [400, { error: 'email' }]; if (!this.few([['m:' + email, 3, 9e5], ['m:' + email, 8, DAY], ['i:' + ip, 6, 36e5], ['i:' + ip, 20, DAY], ['all', 400, DAY]])) return [429, { error: 'slow' }];
    const code = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000); this.sql.exec('INSERT INTO codes VALUES (?, ?, ?, 0) ON CONFLICT (email) DO UPDATE SET h = excluded.h, till = excluded.till, tries = 0', email, await hash(email + ':' + code), Date.now() + 6e5);
    try { await send(this.env, email, codeMail(code)); } catch (e) { console.error('mail failed:', e.message); this.sql.exec('DELETE FROM codes WHERE email = ?', email); return [502, { error: 'mail' }]; } return [200, { ok: true }];
  }
  async verify(email, code, ip, name) {
    email = String(email || '').trim().toLowerCase(); code = String(code || '').replace(/\D/g, ''); if (!this.few([['v:' + ip, 30, 36e5]])) return [429, { error: 'slow' }]; const c = this.one('SELECT * FROM codes WHERE email = ?', email); if (!c || c.till < Date.now() || c.tries >= 5) return [400, { error: 'old' }]; this.sql.exec('UPDATE codes SET tries = tries + 1 WHERE email = ?', email); if (!same(c.h, await hash(email + ':' + code))) return [400, { error: 'code', left: 4 - c.tries }]; if (!this.sql.exec('DELETE FROM codes WHERE email = ? AND h = ? RETURNING email', email, c.h).toArray().length) return [400, { error: 'old' }];
    let p = this.one('SELECT id, n, at, body FROM people WHERE email = ?', email), fresh = !p; if (fresh) { p = { id: secret(12), n: 0, at: null, body: null }; this.sql.exec('INSERT INTO people (id, email, made) VALUES (?, ?, ?)', p.id, email, Date.now()); this.ctx.waitUntil(send(this.env, email, welcomeMail(/^Guest/.test(name) ? '' : String(name || '').replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '').slice(0, 16))).catch(e => console.error('welcome failed:', e.message))); }
    const key = secret(32); this.sql.exec('INSERT INTO keys VALUES (?, ?, ?)', await hash(key), p.id, Date.now() + 180 * DAY); return [200, { ok: true, email, fresh, n: p.n, at: p.at, save: p.body ? JSON.parse(p.body) : null }, key];
  }
  async who(key) { if (!/^[0-9a-f]{64}$/.test(key || '')) return null; const k = this.one('SELECT who FROM keys WHERE h = ? AND till > ?', await hash(key), Date.now()); return k ? this.one('SELECT * FROM people WHERE id = ?', k.who) : null; }
  async me(key, full) { const p = await this.who(key); return p ? [200, { email: p.email, n: p.n, at: p.at, ...(full && p.body ? { save: JSON.parse(p.body) } : {}) }] : [401, { error: 'signed out' }]; }
  async save(key, raw) {
    if (raw.length > MAX) return [413, { error: 'too big' }]; let m; try { m = JSON.parse(raw); } catch { return [400, { error: 'bad' }]; } const p = await this.who(key); if (!p) return [401, { error: 'signed out' }]; if (!m || typeof m.save !== 'object' || !m.save || Array.isArray(m.save)) return [400, { error: 'bad' }]; if (!m.force && m.n !== p.n) return [409, { error: 'newer', n: p.n, at: p.at, save: p.body ? JSON.parse(p.body) : null }]; if (!this.few([['s:' + p.id, 12, 6e4]])) return [429, { error: 'slow' }]; const at = Date.now(); this.sql.exec('UPDATE people SET body = ?, n = n + 1, at = ? WHERE id = ?', JSON.stringify(m.save), at, p.id); return [200, { n: p.n + 1, at }];
  }
  // the shop: what is open and owned, a new purchase, and word from Razorpay (checked before it gets here)
  get selling() { return !!this.env.RAZORPAY_WEBHOOK_SECRET && mailReady(this.env); }
  async shop(key) { const p = await this.who(key); return [200, { open: this.selling, inside: inside(this.env), me: !!p, owned: p ? owned(this, p.id) : [], packs: p ? packs(this, p.id) : [] }]; }
  async buy(key, b) { if (!this.selling) return [503, { error: 'off' }]; const p = await this.who(key); if (!p) return [401, { error: 'signed out' }]; if (b.adult !== true) return [400, { error: 'adult' }]; return open(this.env, order(this, p.id, String(b.item || ''))); }
  async paid(p) { return paid(this, p); }
  async out(key) { if (key) this.sql.exec('DELETE FROM keys WHERE h = ?', await hash(key)); return [200, { ok: true }]; }
  async forget(key) { const p = await this.who(key); if (!p) return [401, { error: 'signed out' }]; this.sql.exec('DELETE FROM keys WHERE who = ?', p.id); this.sql.exec('DELETE FROM codes WHERE email = ?', p.email); this.sql.exec('DELETE FROM people WHERE id = ?', p.id); return [200, { ok: true }]; }
}
// the questions a browser may ask; every one is a POST from the game's own page
export async function account(req, env, path) {
  if (req.method !== 'POST') return null; if (path === '/api/razorpay') return told(req, env, env.ACCOUNTS.get(env.ACCOUNTS.idFromName('all'))); const key = /(?:^|;\s*)tc_key=([0-9a-f]{64})/.exec(req.headers.get('Cookie') || '')?.[1] || '', ip = req.headers.get('CF-Connecting-IP') || '?', A = env.ACCOUNTS.get(env.ACCOUNTS.idFromName('all')), local = new URL(req.url).hostname === 'localhost'; if (+(req.headers.get('content-length') || 0) > MAX) return reply([413, { error: 'too big' }]);
  const raw = await req.text(), body = () => { try { return JSON.parse(raw) || {}; } catch { return {}; } }, cookie = (v, age) => `tc_key=${v}; Path=/api/; HttpOnly; SameSite=Strict; Max-Age=${age}${local ? '' : '; Secure'}`; if (raw.length > MAX) return reply([413, { error: 'too big' }]);
  if (path === '/api/login') { const b = body(); return reply(await A.start(b.email, ip)); } if (path === '/api/code') { const b = body(), r = await A.verify(b.email, b.code, ip, b.name); return reply(r, r[2] && cookie(r[2], 180 * 86400)); } if (path === '/api/shop') return reply(await A.shop(key)); if (path === '/api/buy') return reply(await A.buy(key, body())); if (path === '/api/me') return reply(await A.me(key, body().full)); if (path === '/api/save') return reply(await A.save(key, raw)); if (path === '/api/logout') return reply(await A.out(key), cookie('', 0)); if (path === '/api/forget') return reply(await A.forget(key), cookie('', 0)); return null;
}
const reply = ([status, o], cookie) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cookie ? { 'set-cookie': cookie } : {}) } });
