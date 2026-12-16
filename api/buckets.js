// GET  /api/buckets              -> daftar seluruh bucket beserta folder dan file
// POST /api/buckets?action=seeded -> menandai data awal sudah dibuat
const { list, put } = require('@vercel/blob');
const { ACCESS, HttpError, send, wrap } = require('./_lib');

const ORDER = ['bucket-akademik', 'bucket-dosen', 'bucket-materi', 'bucket-administrasi', 'bucket-arsip'];

async function listAll() {
  const out = [];
  let cursor;
  do {
    const r = await list({ limit: 1000, cursor });
    out.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

module.exports = wrap(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'GET') {
    const buckets = {};
    let seeded = false;
    for (const b of await listAll()) {
      const name = b.pathname;
      if (name === '.system/seeded') { seeded = true; continue; }
      if (name.startsWith('.system/')) continue;
      const i = name.indexOf('/');
      if (i < 1) continue;
      const bk = name.slice(0, i);
      const rest = name.slice(i + 1);
      (buckets[bk] = buckets[bk] || []);
      if (rest === '.keep') continue; // penanda bucket
      if (rest.endsWith('/.keep')) buckets[bk].push({ p: rest.slice(0, -5), s: 0 }); // penanda folder
      else buckets[bk].push({ p: rest, s: b.size, u: b.downloadUrl || b.url });
    }
    const names = Object.keys(buckets).sort((a, b) => {
      const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
      if (ia > -1 || ib > -1) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      return a.localeCompare(b, undefined, { numeric: true });
    });
    const sorted = {};
    names.forEach(n => (sorted[n] = buckets[n]));
    return send(res, 200, { buckets: sorted, seeded });
  }
  if (req.method === 'POST' && url.searchParams.get('action') === 'seeded') {
    await put('.system/seeded', '1', { access: ACCESS, allowOverwrite: true, addRandomSuffix: false, contentType: 'text/plain' });
    return send(res, 200, { ok: true });
  }
  throw new HttpError(405, 'Metode tidak diizinkan');
});
