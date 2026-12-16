BUCKET STORAGE
UAS Cloud Computing - Universitas Pamulang, Sistem Informasi S-1
Semester Gasal 2026/2027
Dosen Pengampu : Subarkah Abdullah, S.Kom., M.Kom.
Nama  : Ajeng Tita Anzani
Kelas : 05SIFK001
NIM   : 241011700789

URL aplikasi:
https://ajengtitaanzani-bucket-storage-76kz.vercel.app/

ISI ARSIP
- index.html        : frontend (HTML, CSS, JavaScript)
- api/buckets.js    : backend - daftar bucket, folder, dan file (GET)
- api/objects.js    : backend - unggah file, buat bucket/folder (POST), hapus (DELETE)
- api/_lib.js       : validasi path, format file, batas ukuran, penanganan error
- seed/             : 4 berkas contoh (pdf, docx, xlsx, jpg) untuk data awal
- package.json      : dependensi backend (@vercel/blob)
- vercel.json       : konfigurasi hosting Vercel

ARSITEKTUR
Browser -> Vercel (hosting statis + Serverless Function Node.js) -> Vercel Blob (object storage)
Bucket   = awalan path teratas pada Blob   (bucket-akademik/)
Folder   = awalan path berikutnya          (bucket-akademik/Data_Nilai/)
Objek    = file                            (bucket-akademik/Data_Nilai/nilai.xlsx)
Bucket/folder kosong ditandai berkas kecil bernama ".keep".

ENDPOINT BACKEND
GET    /api/buckets                      daftar seluruh bucket, folder, file
POST   /api/buckets?action=seeded        tandai data awal sudah dibuat
POST   /api/objects?path=<path>          unggah file (body = isi file) atau buat bucket/folder (<path>/.keep)
DELETE /api/objects?path=<path>          hapus file; jika path berakhir "/" hapus folder/bucket beserta isinya

VALIDASI DI SERVER
- Format file hanya PDF, DOCX, XLSX, JPG/JPEG (selain itu ditolak, HTTP 415)
- Ukuran file maksimal 4 MB (HTTP 413)
- Nama bucket huruf kecil/angka/strip, nama folder/file tanpa karakter berbahaya dan tanpa "..".

CARA DEPLOY (VERCEL)
1. Unggah seluruh isi folder ini ke repository GitHub (termasuk folder api/ dan seed/).
2. Di dashboard Vercel: project > tab Storage > Create Database > Blob.
   Pilih akses "Public", lalu Connect ke project ini. Variabel BLOB_READ_WRITE_TOKEN
   terpasang otomatis.
3. Deploy ulang (Deployments > Redeploy). Buka URL aplikasi: data awal dibuat otomatis
   pada kunjungan pertama dan sama di semua perangkat.

Catatan: jika index.html dibuka langsung dari komputer (tanpa backend), aplikasi otomatis
berjalan dalam mode lokal memakai localStorage.
