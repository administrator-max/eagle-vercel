# Eagle I — Vercel Deployment

Dashboard investasi Eagle I yang berjalan 100% gratis di Vercel Hobby tier.

## Struktur Project

```
eagle-vercel/
├── api/
│   └── auth.js          ← Serverless Function: PIN verify, session check, logout
├── public/
│   ├── index.html       ← Dashboard utama (protected)
│   ├── pin.html         ← Halaman login PIN
│   ├── robots.txt       ← Anti-crawl
│   └── static/
│       ├── css/styles.css
│       └── js/dashboard.js
├── vercel.json          ← Routing & security headers
└── .env.example         ← Template environment variables
```

## Cara Deploy ke Vercel (Gratis)

### Langkah 1 — Push ke GitHub
```bash
cd eagle-vercel
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/eagle1-dashboard.git
git push -u origin main
```

### Langkah 2 — Import di Vercel
1. Buka https://vercel.com → New Project
2. Import repository GitHub yang baru dibuat
3. **Framework Preset**: pilih "Other"
4. **Root Directory**: biarkan default (/)
5. Klik **Deploy**

### Langkah 3 — Set Environment Variables
Di Vercel Dashboard → Project Settings → Environment Variables, tambahkan:

| Key | Value |
|-----|-------|
| `DASHBOARD_PIN` | PIN 6 digit kamu (contoh: `575899`) |
| `SESSION_SECRET` | String random panjang (contoh: `eagle1-abc123-ganti-ini`) |

Setelah menambahkan env vars, klik **Redeploy**.

### Langkah 4 — Done!
Buka URL Vercel kamu → akan redirect ke `/pin` → masukkan PIN → masuk dashboard.

---

## Cara Test Lokal

Install Vercel CLI:
```bash
npm i -g vercel
```

Buat file `.env` dari template:
```bash
cp .env.example .env
```

Jalankan:
```bash
vercel dev
```

Buka http://localhost:3000

---

## Bagaimana Auth Bekerja

```
[User buka /]
    │
    ▼
[index.html: fetch GET /api/auth]
    │
    ├─ authenticated: true  → tampilkan dashboard
    └─ authenticated: false → redirect ke /pin

[User masukkan PIN di /pin]
    │
    ▼
[fetch POST /api/auth { pin: "575899" }]
    │
    ├─ PIN benar  → set cookie eagle_token (HMAC signed, 8 jam) → redirect /
    └─ PIN salah  → tampilkan error, coba lagi

[User klik Exit]
    │
    ▼
[fetch DELETE /api/auth → hapus cookie → redirect /pin]
```

Token auth adalah **HMAC-signed cookie** (bukan JWT library), tidak perlu database.
Session berlaku 8 jam, otomatis kadaluarsa.

---

## Menambah Bulan Baru

Edit `public/static/js/dashboard.js`:
1. Tambah entry baru di `periodSnapshots` untuk bulan baru
2. Tambah `<option>` di `index.html` bagian `#periodSelect`

Tidak ada perubahan lain yang diperlukan.

---

## Catatan Keamanan

- Ganti `SESSION_SECRET` dengan string random yang kuat di production
- `DASHBOARD_PIN` disimpan sebagai environment variable di Vercel, tidak hardcoded
- Cookie bersifat `HttpOnly; Secure; SameSite=Strict` — aman dari XSS
- Semua halaman memiliki header `X-Robots-Tag: noindex` — tidak terindeks Google
