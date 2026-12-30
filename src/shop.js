// The shop for real money. Buyers pay on a Razorpay payment page; Razorpay then tells this server, which unlocks the thing for the account.
// The shop stays shut until the secret RAZORPAY_WEBHOOK_SECRET is set in Cloudflare.
// With RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET set as well, Razorpay's window opens inside the game; without them, or if Razorpay does not answer, the payment page is used.
import { ITEMS, LIMIT } from '../public/js/store-items.js';
const PAGE = 'https://pages.razorpay.com/truecity', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const page = env => { const p = env.RAZORPAY_PAGE || PAGE; return /^https:\/\/(pages\.razorpay\.com|rzp\.io)\/[\w/-]+$/.test(p) ? p : PAGE; };
export const inside = env => /^rzp_(live|test)_\w+$/.test(env.RAZORPAY_KEY_ID || '') && !!env.RAZORPAY_KEY_SECRET;
// asks Razorpay for an order, which fixes the amount on its side; the secret key never leaves this server
export async function open(env, r) {
  if (r[0] !== 200 || !inside(env)) return r; const o = r[1], api = /^http:\/\/127\.0\.0\.1:\d+$/.test(env.RAZORPAY_API || '') ? env.RAZORPAY_API : 'https://api.razorpay.com';
  try { const a = await fetch(api + '/v1/orders', { method: 'POST', signal: AbortSignal.timeout(8000), headers: { 'content-type': 'application/json', authorization: 'Basic ' + btoa(env.RAZORPAY_KEY_ID + ':' + env.RAZORPAY_KEY_SECRET) }, body: JSON.stringify({ amount: o.rs * 100, currency: 'INR', receipt: o.code, notes: { true_city_code: o.code }, payment: { capture: 'automatic', capture_options: { automatic_expiry_period: 12, manual_expiry_period: 7200, refund_speed: 'normal' } } }) }), j = await a.json(); if (a.ok && /^order_\w+$/.test(j.id) && j.amount === o.rs * 100) return [200, { ...o, key: env.RAZORPAY_KEY_ID, order: j.id }]; console.error(JSON.stringify({ message: 'Razorpay refused an order', status: a.status, why: String(j?.error?.description || '').slice(0, 200) })); }
  catch (e) { console.error('Razorpay did not answer:', e.message); } return r;
}
export const tables = q => {
  q('CREATE TABLE IF NOT EXISTS orders (code TEXT PRIMARY KEY, who TEXT NOT NULL, item TEXT NOT NULL, rs INTEGER NOT NULL, at INTEGER NOT NULL)'); q('CREATE INDEX IF NOT EXISTS orderw ON orders (who, item)');
  q('CREATE TABLE IF NOT EXISTS pays (id TEXT PRIMARY KEY, code TEXT NOT NULL, paise INTEGER NOT NULL, at INTEGER NOT NULL)'); q('CREATE INDEX IF NOT EXISTS payc ON pays (code)');
};
// an order counts as bought while the money received for it, less what was sent back, covers its price
export const owned = (A, who) => { const L = A.sql.exec('SELECT o.item i, o.rs rs, COALESCE(SUM(p.paise), 0) got FROM orders o JOIN pays p ON p.code = o.code WHERE o.who = ? GROUP BY o.code', who).toArray(), have = new Set(L.filter(r => r.got >= r.rs * 100).map(r => r.i)); if (have.has('all')) for (const k in ITEMS) if (ITEMS[k].kind !== 'cash') have.add(k); return [...have].filter(k => ITEMS[k] && ITEMS[k].kind !== 'cash'); };
// packs of game money that are paid for, each with its own code. The game remembers which codes it has handed over
export const packs = (A, who) => A.sql.exec('SELECT o.code c, o.item i, o.rs rs, COALESCE(SUM(p.paise), 0) got FROM orders o JOIN pays p ON p.code = o.code WHERE o.who = ? GROUP BY o.code ORDER BY o.at', who).toArray().filter(r => ITEMS[r.i]?.kind === 'cash').map(r => [r.c, r.i, r.got >= r.rs * 100 ? 1 : 0]);
// begins a purchase: a code of its own, with the price fixed at this moment
export function order(A, who, item) {
  const it = Object.hasOwn(ITEMS, item) && ITEMS[item]; if (!it) return [400, { error: 'item' }]; const have = owned(A, who); if (have.includes(item)) return [409, { error: 'owned', owned: have }]; if (!A.few([['o:' + who, 20, 36e5]])) return [429, { error: 'slow' }];
  if (A.one('SELECT COALESCE(SUM(p.paise), 0) g FROM pays p JOIN orders o ON o.code = p.code WHERE o.who = ? AND p.at > ?', who, Date.now() - 30 * 864e5).g / 100 + it.rs > LIMIT) return [403, { error: 'limit', limit: LIMIT }];
  // an order that was begun and not finished is used again; one that was paid or refunded never is
  let o = A.one('SELECT code, rs FROM orders WHERE who = ? AND item = ? AND rs = ? AND COALESCE((SELECT SUM(paise) FROM pays WHERE pays.code = orders.code), 0) < rs * 100 AND NOT EXISTS (SELECT 1 FROM pays WHERE pays.code = orders.code AND paise = 0) ORDER BY at DESC LIMIT 1', who, item, it.rs);
  if (!o) { o = { code: 'TC-' + [...crypto.getRandomValues(new Uint8Array(10))].map(b => ABC[b % 32]).join(''), rs: it.rs }; A.sql.exec('INSERT INTO orders VALUES (?, ?, ?, ?, ?)', o.code, who, item, o.rs, Date.now()); }
  const got = A.one('SELECT COALESCE(SUM(paise), 0) g FROM pays WHERE code = ?', o.code).g, due = Math.max(1, Math.ceil(o.rs - got / 100)), u = page(A.env); return [200, { code: o.code, rs: due, url: `${u}?amount=${due}&true_city_code=${o.code}` }];
}
// told twice, counted once; a refund can only lower what a payment counts for
export function paid(A, p) { A.sql.exec('INSERT INTO pays VALUES (?1, ?2, ?3, ?4) ON CONFLICT (id) DO UPDATE SET paise = MIN(paise, ?3)', p.id, p.code, p.paise, Date.now()); if (!A.one('SELECT 1 x FROM orders WHERE code = ?', p.code)) console.error(JSON.stringify({ message: 'paid with an unknown True City code', payment: p.id })); return true; }
// Razorpay's own message, checked against the secret before a word of it is believed
export async function told(req, env, A) {
  const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }); if (!env.RAZORPAY_WEBHOOK_SECRET) return out({ error: 'off' }, 503); if (+(req.headers.get('content-length') || 0) > 100000) return out({ error: 'too big' }, 413);
  const body = await req.text(), sig = req.headers.get('x-razorpay-signature') || '', enc = new TextEncoder(), key = await crypto.subtle.importKey('raw', enc.encode(env.RAZORPAY_WEBHOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  if (!/^[0-9a-f]{64}$/i.test(sig) || !await crypto.subtle.verify('HMAC', key, Uint8Array.from(sig.match(/../g), x => parseInt(x, 16)), enc.encode(body))) return out({ error: 'not from Razorpay' }, 401);
  let e; try { e = JSON.parse(body); } catch { return out({ error: 'bad' }, 400); } const p = e?.payload?.payment?.entity; if (!p?.id || !/^(payment\.captured|order\.paid|refund\.(created|processed))$/.test(e.event)) return out({ ok: 'ignored' });
  const notes = Object.fromEntries(Object.entries(p.notes || {}).map(([k, v]) => [k.toLowerCase().replace(/[^a-z]/g, ''), String(v)])); if (!('truecitycode' in notes)) return out({ ok: 'not true city' }); if (p.currency !== 'INR' || !(p.status === 'captured' || p.status === 'refunded') || !Number.isInteger(p.amount)) return out({ ok: 'not paid' });
  await A.paid({ id: String(p.id).slice(0, 40), code: notes.truecitycode.trim().toUpperCase().slice(0, 40), paise: Math.max(0, p.amount - (p.amount_refunded || 0)) }); return out({ ok: 'counted' });
}
