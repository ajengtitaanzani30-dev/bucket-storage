// Utilitas bersama untuk fungsi serverless (file berawalan "_" tidak dijadikan endpoint).
const MAX_BYTES = 4 * 1024 * 1024; // batas aman body request serverless Vercel (4,5 MB)
const EXT = /\.(pdf|docx|xlsx|jpe?g)$/i; // format yang diizinkan sesuai soal
const SEG = /^[A-Za-z0-9._()\- ]{1,100}$/;
const BUCKET = /^[a-z0-9][a-z0-9-]{2,62}$/;
const ACCESS = process.env.BLOB_ACCESS === 'private' ? 'private' : 'public';

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Memecah dan memvalidasi path objek: <bucket>/<folder>/.../<nama>
function parsePath(raw) {
  if (typeof raw !== 'string' || !raw || raw.length > 400) throw new HttpError(400, 'Path tidak valid');
  const isDir = raw.endsWith('/');
  const segs = raw.split('/');
  if (isDir) segs.pop();
  if (segs.length < 1 || segs.length > 8) throw new HttpError(400, 'Kedalaman folder tidak valid');
  segs.forEach((s, i) => {
    const keep = s === '.keep' && i === segs.length - 1 && i > 0;
    if (keep) return;
    if (!SEG.test(s) || s === '.' || s === '..' || s.startsWith('.')) throw new HttpError(400, 'Nama tidak valid: ' + s);
  });
  if (!BUCKET.test(segs[0])) throw new HttpError(400, 'Nama bucket harus huruf kecil/angka/strip (min. 3 karakter)');
  return { segs, isDir, isKeep: segs[segs.length - 1] === '.keep' };
}

function configured() {
  return !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

async function readBody(req, max) {
  const len = Number(req.headers['content-length'] || 0);
  if (len > max) throw new HttpError(413, 'Ukuran file melebihi batas 4 MB');
  const chunks = [];
  let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > max) throw new HttpError(413, 'Ukuran file melebihi batas 4 MB');
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

function wrap(fn) {
  return async (req, res) => {
    try {
      if (!configured()) throw new HttpError(503, 'Blob Store belum terhubung ke project (BLOB_READ_WRITE_TOKEN tidak ada)');
      await fn(req, res);
    } catch (e) {
      send(res, e.status || 500, { error: e.message || 'Kesalahan server' });
    }
  };
}

module.exports = { MAX_BYTES, EXT, ACCESS, HttpError, parsePath, readBody, send, wrap };
