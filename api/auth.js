// api/auth.js — Vercel Serverless Function
// Replaces Express session auth with stateless HMAC-signed cookie token
// Runs free on Vercel Hobby tier — no server needed

import { createHmac } from 'crypto';

const PIN    = process.env.DASHBOARD_PIN;
const SECRET = process.env.SESSION_SECRET || 'eagle1-secret';
const TTL    = 8 * 60 * 60 * 1000; // 8 hours ms

// ── Token helpers ──────────────────────────────────────────────
function sign(payload) {
  const b64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig  = createHmac('sha256', SECRET).update(b64).digest('base64url');
  return `${b64}.${sig}`;
}

function verify(token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  const expected = createHmac('sha256', SECRET).update(b64).digest('base64url');
  if (expected !== sig) return null;
  try {
    const payload = JSON.parse(Buffer.from(b64, 'base64url').toString());
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function getToken(req) {
  const cookie = req.headers.cookie || '';
  const match  = cookie.match(/eagle_token=([^;]+)/);
  return match ? match[1] : null;
}

function securityHeaders(res) {
  res.setHeader('X-Robots-Tag',           'noindex, nofollow, noarchive, nosnippet');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options',        'DENY');
  res.setHeader('Referrer-Policy',        'no-referrer');
  res.setHeader('Cache-Control',          'no-store');
}

// ── Handler ────────────────────────────────────────────────────
export default function handler(req, res) {
  securityHeaders(res);

  // POST /api/auth — verify PIN, set cookie
  if (req.method === 'POST') {
    if (!PIN) {
      return res.status(500).json({ ok: false, error: 'Server misconfigured: DASHBOARD_PIN not set' });
    }
    const body = req.body || {};
    const entered = (body.pin || '').trim();
    if (!entered) {
      return res.status(400).json({ ok: false, error: 'PIN required' });
    }
    if (entered !== PIN) {
      return res.status(401).json({ ok: false, error: 'Invalid PIN' });
    }
    const token = sign({ ok: true, exp: Date.now() + TTL });
    res.setHeader('Set-Cookie',
      `eagle_token=${token}; HttpOnly; Secure; SameSite=Strict; Max-Age=${TTL / 1000}; Path=/`
    );
    return res.status(200).json({ ok: true });
  }

  // GET /api/auth — check current session
  if (req.method === 'GET') {
    const payload = verify(getToken(req));
    return res.status(200).json({ authenticated: !!payload });
  }

  // DELETE /api/auth — logout
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', 'eagle_token=; HttpOnly; Secure; SameSite=Strict; Max-Age=0; Path=/');
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
