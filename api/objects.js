// POST   /api/objects?path=bucket/folder/file.pdf  (body = isi file)  -> unggah file
// POST   /api/objects?path=bucket/folder/.keep                        -> buat bucket / folder
// DELETE /api/objects?path=bucket/folder/file.pdf                     -> hapus file
// DELETE /api/objects?path=bucket/folder/                             -> hapus folder (atau bucket) beserta isinya
const { put, del, list } = require('@vercel/blob');
const { MAX_BYTES, EXT, ACCESS, HttpError, parsePath, readBody, send, wrap } = require('./_lib');

module.exports = wrap(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = parsePath(url.searchParams.get('path'));
  const path = url.searchParams.get('path');

  if (req.method === 'POST') {
    if (p.isDir) throw new HttpError(400, 'Gunakan nama file atau penanda .keep');
    if (p.isKeep) {
      await put(path, '.', { access: ACCESS, allowOverwrite: true, addRandomSuffix: false, contentType: 'text/plain' });
      return send(res, 200, { ok: true, path });
    }
    if (p.segs.length < 2) throw new HttpError(400, 'File harus berada di dalam bucket');
    if (!EXT.test(path)) throw new HttpError(415, 'Format ditolak (hanya PDF, DOCX, XLSX, JPG)');
    const body = await readBody(req, MAX_BYTES);
    if (!body.length) throw new HttpError(400, 'File kosong');
    const r = await put(path, body, { access: ACCESS, allowOverwrite: true, addRandomSuffix: false });
    return send(res, 200, { ok: true, path, size: body.length, url: r.downloadUrl || r.url });
  }

  if (req.method === 'DELETE') {
    if (p.isDir) {
      let cursor, urls = [];
      do {
        const r = await list({ prefix: path, limit: 1000, cursor });
        urls.push(...r.blobs.map(b => b.pathname));
        cursor = r.hasMore ? r.cursor : undefined;
      } while (cursor);
      for (let i = 0; i < urls.length; i += 100) await del(urls.slice(i, i + 100));
      return send(res, 200, { ok: true, deleted: urls.length });
    }
    await del(path);
    return send(res, 200, { ok: true, deleted: 1 });
  }
  throw new HttpError(405, 'Metode tidak diizinkan');
});
