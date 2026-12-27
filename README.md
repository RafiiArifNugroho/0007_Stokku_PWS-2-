# UMKM StokKu — Backend REST API (`0007_Stokku_PWS-2-`)

Backend REST API untuk aplikasi **UMKM StokKu** (Aplikasi Pencatatan Stok Barang Sembako) yang dibangun menggunakan **Node.js**, **Express.js**, **PostgreSQL**, **Sequelize ORM**, **JWT (Access Token + Refresh Token)**, **RBAC (Admin & Staf)**, **Swagger / OpenAPI 3.0.3**, serta siap di-deploy ke **Vercel + Supabase**.

---

## Link Project & Dokumen Pengumpulan

- **Repository GitHub:** https://github.com/RafiiArifNugroho/0007_Stokku_PWS-2-
- **Live API (Vercel):** https://0007-stokku-pws-2.vercel.app/
- **Swagger UI Online:** https://0007-stokku-pws-2.vercel.app/api-docs
- **Entity Relationship Diagram (ERD):** https://docs.google.com/document/d/1QZO10aqSuaQfkbNFUjrGqJ-t7DmMFvrRvqEiFKk1hUU/edit?usp=drivesdk
- **Use Case Diagram:** https://docs.google.com/document/d/1QZO10aqSuaQfkbNFUjrGqJ-t7DmMFvrRvqEiFKk1hUU/edit?usp=drivesdk

---

## Tech Stack & Arsitektur

- **Runtime & Framework:** Node.js & Express.js
- **Database & ORM:** PostgreSQL (Supabase Cloud / Local) & Sequelize ORM
- **Keamanan:** `bcrypt` password hashing, JWT Access Token, SHA-256 hashed Refresh Token tersimpan di database, serta Middleware verifikasi token & Role-Based Access Control (`admin`, `staf`)
- **Dokumentasi API:** OpenAPI 3.0.3 (`docs/openapi.json`) & Swagger UI (`/api-docs`)
- **Deployment:** Vercel Serverless Functions (`vercel.json` + `index.js`)
- **Testing:** Node.js native test runner (`npm test`)

### Struktur Folder (Modular MVC)
```text
0007_StokKu_PWS/
├── config/
│   ├── config.js              # Konfigurasi Sequelize (PostgreSQL lokal & Supabase production)
│   └── db.js                  # Inisialisasi & sinkronisasi koneksi database
├── controller/
│   ├── authController.js      # Register, Login, Refresh Token, Logout
│   ├── categoryController.js  # CRUDS Kategori
│   ├── dashboardController.js # Ringkasan metrik stok & transaksi terbaru
│   ├── itemController.js      # CRUDS Barang + validasi satuan curah & kemasan
│   ├── profileController.js   # Lihat/ubah profil & ganti password
│   ├── reportController.js    # Laporan stok, valuasi, stok masuk, stok keluar
│   ├── stockInController.js   # CRUDS Stok Masuk (transaksi atomik)
│   ├── stockOutController.js  # CRUDS Stok Keluar (transaksi atomik + cek stok)
│   ├── supplierController.js  # CRUDS Supplier
│   └── userController.js      # CRUDS Manajemen Pengguna (khusus Admin)
├── docs/
│   ├── openapi.json           # Spesifikasi OpenAPI 3.0.3 (40 endpoint)
│   └── swagger.js             # Route /api-docs dan /openapi.json
├── middleware/
│   ├── authMiddleware.js      # authenticateToken & requireRole / requireAdmin
│   └── errorMiddleware.js     # 404 Not Found & global error handler
├── models/
│   ├── index.js               # Loader Sequelize & relasi antar model
│   ├── user.js
│   ├── category.js
│   ├── supplier.js
│   ├── item.js
│   ├── stockIn.js
│   ├── stockOut.js
│   └── refreshToken.js
├── routes/
│   └── api.js                 # Definisi seluruh endpoint /api/*
├── seeders/
│   └── seed.js                # Seeder data awal demo (Admin, Staf, Master Data, Transaksi)
├── tests/
│   └── swagger.test.js        # Automated smoke test & validator unit test
├── utils/
│   ├── response.js            # Format response JSON konsisten { success, message, data, meta }
│   └── validator.js           # Validasi satuan, tanggal, email, pagination, status stok
├── .env.example
├── .sequelizerc
├── index.js                   # Entrypoint Express (lokal & export app untuk Vercel)
├── package.json
└── vercel.json
```

---

## Ringkasan Fitur & Pemenuhan Requirement Final Project

| Kategori | Implementasi di StokKu |
|---|---|
| **Authentication** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout` dengan JWT Access Token & Refresh Token |
| **Authorization** | Role-Based Access Control (`admin` & `staf`) dengan verifikasi status aktif langsung ke database |
| **Database (7 Entitas Berelasi)** | `users`, `categories`, `suppliers`, `items`, `stock_ins`, `stock_outs`, `refresh_tokens` |
| **CRUDS Lengkap (6 Modul)** | `Categories`, `Suppliers`, `Items`, `Stock-Ins`, `Stock-Outs`, `Users` (Create, Read, Update, Delete, Search + Pagination) |
| **Fitur Tambahan** | `Dashboard` metrik stok kritis, `Reports` (stock, valuation, stock-in, stock-out), dan `Profile` |
| **Swagger / OpenAPI** | `/api-docs` & `/openapi.json` dengan Bearer Auth dan skema request/response lengkap |
| **Deployment** | Siap deploy ke Vercel + Cloud PostgreSQL Supabase |

---

## Relasi Database (ERD Ringkas)

```mermaid
erDiagram
    USERS ||--o{ STOCK_INS : "mencatat"
    USERS ||--o{ STOCK_OUTS : "mencatat"
    USERS ||--o{ REFRESH_TOKENS : "memiliki"
    CATEGORIES ||--o{ ITEMS : "mengelompokkan"
    SUPPLIERS ||--o{ ITEMS : "memasok"
    ITEMS ||--o{ STOCK_INS : "bertambah"
    ITEMS ||--o{ STOCK_OUTS : "berkurang"
```

---

## Daftar Endpoint Utama (`/api`)

- **Authentication:** `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`
- **Dashboard:** `GET /dashboard`
- **Categories (CRUDS):** `GET /categories`, `GET /categories/:id`, `POST /categories` *(Admin)*, `PUT /categories/:id` *(Admin)*, `DELETE /categories/:id` *(Admin)*
- **Suppliers (CRUDS):** `GET /suppliers`, `GET /suppliers/:id`, `POST /suppliers` *(Admin)*, `PUT /suppliers/:id` *(Admin)*, `DELETE /suppliers/:id` *(Admin)*
- **Items (CRUDS):** `GET /items`, `GET /items/:id`, `POST /items` *(Admin)*, `PUT /items/:id` *(Admin)*, `DELETE /items/:id` *(Admin)*
- **Stock-Ins (CRUDS):** `GET /stock-ins`, `GET /stock-ins/:id`, `POST /stock-ins`, `PUT /stock-ins/:id` *(Admin)*, `DELETE /stock-ins/:id` *(Admin)*
- **Stock-Outs (CRUDS):** `GET /stock-outs`, `GET /stock-outs/:id`, `POST /stock-outs`, `PUT /stock-outs/:id` *(Admin)*, `DELETE /stock-outs/:id` *(Admin)*
- **Users (CRUDS - Admin Only):** `GET /users`, `GET /users/:id`, `POST /users`, `PUT /users/:id`, `DELETE /users/:id`
- **Reports:** `GET /reports?type=stock|valuation|stock-in|stock-out`, `GET /reports/:type`
- **Profile:** `GET /profile`, `PUT /profile`, `PUT /profile/password`

---

## Cara Instalasi & Menjalankan di Lokal

1. Clone repository ini:
   ```bash
   git clone https://github.com/RafiiArifNugroho/0007_Stokku_PWS-2-.git
   cd 0007_Stokku_PWS-2-
   ```
2. Install dependensi:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi PostgreSQL lokal atau `POSTGRES_URL` dari Supabase serta `JWT_SECRET`.
4. Jalankan seeder data awal (otomatis membuat/sinkronisasi tabel PostgreSQL):
   ```bash
   npm run seed
   ```
   Akun demo setelah seeding:
   - **Admin:** `admin@stokku.com` / `admin123`
   - **Staf:** `staf@stokku.com` / `staf123`
5. Jalankan server:
   ```bash
   npm start
   ```
   atau mode development dengan auto-reload:
   ```bash
   npm run dev
   ```
6. Jalankan automated smoke test:
   ```bash
   npm test
   ```
7. Akses Swagger UI di `http://localhost:3000/api-docs` dan OpenAPI JSON di `http://localhost:3000/openapi.json`.

---

## Pengujian melalui Swagger UI

1. Buka `/api-docs`.
2. Jalankan `POST /auth/login` dengan akun demo (`admin@stokku.com` / `admin123`) atau daftar akun baru lewat `POST /auth/register`.
3. Salin nilai `data.access_token` dari response JSON.
4. Klik tombol **Authorize** di kanan atas Swagger UI, tempel token saja (tanpa kata `Bearer `), lalu klik **Authorize** dan **Close**.
5. Uji seluruh endpoint CRUDS (`categories`, `suppliers`, `items`, `stock-ins`, `stock-outs`, `users`, `dashboard`, `reports`, `profile`).

---

## Deployment ke Vercel + Supabase

1. Buat project baru di **Supabase** dan salin Connection String PostgreSQL (mode **Transaction Pooler** port `6543` atau Session Pooler).
2. Import repository GitHub ini di **Vercel**.
3. Tambahkan Environment Variables di Vercel Project Settings:
   - `NODE_ENV` = `production`
   - `POSTGRES_URL` = `postgresql://postgres.[PROJECT-REF]:[PASSWORD]@...pooler.supabase.com:6543/postgres`
   - `JWT_SECRET` = `<random-secret-key-panjang>`
   - `JWT_EXPIRES` = `15m`
   - `JWT_REFRESH_EXPIRES_DAYS` = `7`
   - `DB_SYNC_ALTER` = `true` *(opsional, bisa diubah ke `false` setelah tabel terbentuk)*
4. Klik **Deploy**, lalu jalankan seeder sekali dari lokal (dengan `POSTGRES_URL` Supabase di `.env`) menggunakan `npm run seed`.
5. Verifikasi online di `https://<domain-vercel-anda>.vercel.app/api-docs`.

---

## Log Progress Mingguan

| Minggu | Target / Pencapaian | Status |
|---|---|---|
| Minggu 1 | Inisialisasi proyek, perancangan skema database, dan SRS StokKu | Selesai |
| Minggu 2 | Migrasi ke PostgreSQL + Sequelize ORM, pemisahan arsitektur MVC (Models, Controllers, Routes, Middleware) | Selesai |
| Minggu 3 | Implementasi penuh 6 modul CRUDS, JWT Access/Refresh Token, RBAC, dan transaksi stok atomik | Selesai |
| Minggu 4 | Dokumentasi Swagger/OpenAPI 3.0.3, smoke testing, penyesuaian repo `0007_Stokku_PWS-2-`, perapian dokumentasi kode, penambahan pengujian unit validator, serta persiapan deployment Vercel + Supabase | Dalam Proses |
