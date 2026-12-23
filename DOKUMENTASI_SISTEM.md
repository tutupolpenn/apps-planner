# Dokumentasi Kebutuhan & Fungsi Sistem — MaintPlan

Dokumen ini merangkum kebutuhan fungsional, hak akses, arsitektur aplikasi, skema database, keamanan, konfigurasi deployment (Web/PWA & Android APK), serta cakupan pengujian yang tersedia pada **MaintPlan**.

---

## 1. Ringkasan & Tujuan Sistem

**MaintPlan** adalah aplikasi perencanaan dan pemantauan pemeliharaan mesin/alat (*Maintenance Planning & Field Control*) berbasis **React + Vite + Supabase** yang dapat dijalankan sebagai:

- **Web App / PWA** (di-hosting di Vercel)
- **Aplikasi Android (`.apk`)** melalui wrapper **Capacitor** (di-build di cloud via GitHub Actions)

### Mode Runtime (Dual-Mode)
Komposisi aplikasi di `src/app/container.js` otomatis memilih backend berdasarkan ketersediaan environment variable:

| Mode | Kondisi | Penyimpanan Data |
| --- | --- | --- |
| **Supabase Live** | `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` (atau `VITE_SUPABASE_ANON_KEY`) terisi | PostgreSQL + Supabase Auth + Realtime |
| **Mode Demo Lokal** | Variabel env Supabase kosong | Store in-memory dengan seed data (`src/infrastructure/memory/`) |

### Target Pengguna
1. **Planner:** pengguna operasional lapangan yang memantau status pekerjaan, mencatat/memperbarui progres, menambah equipment, mengelola BOM sparepart, dan mencatat riwayat perbaikan.
2. **Admin:** pengelola sistem dengan akses ke portal **Admin Console** terpisah untuk manajemen akun, edit/hapus master equipment, dan pengaturan kebijakan aplikasi.

---

## 2. Hak Akses & Role (RBAC)

Otorisasi ditegakkan di dua lapisan: **Route Guard** di frontend (`AuthGuard` & `AdminGuard`) dan **Row Level Security (RLS)** + **trigger PostgreSQL** di Supabase.

| Kemampuan | Planner Aktif | Admin Aktif | Pengguna Nonaktif / Anonim |
| --- | :---: | :---: | :---: |
| Registrasi mandiri (`/register`, jika `allow_self_register = true`) | — | — | Ya (otomatis diberi role `planner`) |
| Login & akses halaman Planner (`/`, `/equipment`, `/bom`) | Ya | Ya | Tidak |
| Melihat & menambah Equipment baru | Ya | Ya | Tidak |
| Edit & hapus master Equipment (cascade ke job, BOM, riwayat) | Tidak | Ya | Tidak |
| CRUD pekerjaan (`jobs`) & arsip 1-klik ke Riwayat Perbaikan | Ya | Ya | Tidak |
| Baca & tambah item sparepart (`bom_items`) | Ya | Ya | Tidak |
| Edit & hapus item sparepart (`bom_items`) | Tidak | Ya | Tidak |
| Baca & tambah riwayat perbaikan (`repair_histories`) | Ya | Ya | Tidak |
| Edit & hapus riwayat perbaikan (`repair_histories`) | Tidak | Ya | Tidak |
| Akses portal Admin Console (`/admin/*`) | Tidak | Ya | Tidak |
| Kelola pengguna (edit nama, ubah role, aktif/nonaktif akun) | Tidak | Ya | Tidak |
| Ubah pengaturan aplikasi (`app_settings`) | Tidak | Ya | Tidak |

### Aturan Proteksi Akun
- Akun baru dari `/register` selalu diberi role `planner` oleh trigger `private.handle_new_user()` (tidak membaca role dari `user_metadata`).
- Kebijakan `allow_self_register` ditegakkan langsung di server: jika dimatikan, `signUp` langsung tetap membuat akun berstatus `is_active = false` dan `approval_status = 'pending'` (**Menunggu Persetujuan**) sehingga tidak dapat membaca data sebelum disetujui Admin.
- Pengguna non-admin tidak dapat mengubah `role`, `is_active`, `email`, atau `approval_status` miliknya sendiri (dicegah oleh trigger `private.prevent_profile_role_escalation()`).
- Sistem melarang penonaktifan akun sendiri oleh Admin dan melarang penurunan/penonaktifan **admin aktif terakhir** (divalidasi di use case `updateUserAccess` dan di trigger database).

---

## 3. Kebutuhan Fungsional & Daftar Fitur

### 3.1 Autentikasi & Persistensi Sesi
- **Login (`/login`):** autentikasi email + password. Akun **Admin** otomatis diarahkan ke `/admin`, sedangkan **Planner** ke `/` (atau rute tujuan sebelumnya sesuai izin role). Di Mode Demo Lokal tersedia tombol cepat *Planner Demo* dan *Admin Demo*.
- **Register (`/register`):** pendaftaran akun mandiri yang memeriksa kebijakan `allow_self_register` sebelum form ditampilkan; jika dinonaktifkan Admin, halaman menampilkan pemberitahuan penutupan registrasi.
- **Remember me for 30 days (`src/lib/sessionPersistence.js`):**

| Perangkat | Pilihan Checkbox | Penyimpanan | Masa Berlaku |
| --- | --- | --- | --- |
| Desktop | Tercentang *(default)* | `localStorage` (`remember_30d`) | **30 hari**, lalu otomatis logout saat dicek / tab kembali aktif (`visibilitychange`) |
| Desktop | Tidak tercentang | `sessionStorage` (`session`) | Berakhir saat tab/browser ditutup |
| Mobile browser / PWA / Capacitor APK | Tercentang *(default)* | `localStorage` (`mobile_persistent`) | **Tanpa batas waktu di sisi klien** sampai user menekan **Logout** (didukung `autoRefreshToken: true`) |

- Instance client Supabase di `src/lib/supabase.js` disimpan sebagai singleton di `globalThis['__maintplanSupabaseClient']` agar tidak memicu duplikasi `GoTrueClient` saat Vite HMR.

### 3.2 Beranda Planner (`/`)
- **3 Kartu KPI Filter Dinamis** (`Dikerjakan`, `Tunggu Part`, `Selesai`):
  - Menampilkan ikon semantik, warna gradasi per status, angka `tabular-nums`, persentase proporsi (`sharePct%`) terhadap total KPI, dan micro-bar proporsi.
  - Indikator titik berkedip halus (`animate-pulse`) muncul untuk `Dikerjakan` dan `Tunggu Part` yang berjumlah `> 0`.
  - Klik kartu untuk memfilter daftar pekerjaan (klik ulang atau tekan **Reset** untuk menampilkan semua).
- **Pencarian Global:** mencari secara langsung lintas **Equipment**, **Pekerjaan**, dan **BOM** (dengan panel hasil cepat Equipment & BOM lengkap dengan tombol salin Part Number).
- **Kartu Pekerjaan Aktif:** menampilkan `Tag Number` (tautan ke detail alat), badge status, judul, nama/area equipment, catatan lapangan, **`ProgressWheel` ringkas (`64px`)**, serta tombol **Update Progres** (atau label arsip bila sudah dipindahkan ke riwayat).
- **Tombol Catat Pekerjaan (`+ Catat`):** tombol header di desktop dan **Floating Action Button (FAB)** kanan bawah yang ergonomis untuk jempol di mobile.
- **Sinkronisasi Realtime:** berlangganan perubahan tabel `public.jobs` melalui Supabase Realtime (`jobGateway.subscribe`).

### 3.3 Pencatatan & Update Progres Pekerjaan (`JobProgressForm`)
- **Tambah pekerjaan baru:** memilih Equipment, mengisi judul/deskripsi pekerjaan, persentase progres, status (`Dikerjakan`, `Tunggu Part`, `Selesai`), dan catatan/kendala lapangan.
- **Kontrol Persentase Fleksibel (presisi 1%):**
  - **`ProgressWheel` interaktif (`172px`, `step={1}`):** dapat digeser melingkar atau diketuk langsung (sentuhan mobile `touch-none`, drag mouse, maupun keyboard `Arrow`/`Home`/`End`) dengan pengaman *wrap-around* saat melewati posisi jam 12.
  - **Slider horizontal (`0–100`, `step={1}`)** lengkap dengan tombol **−** dan **+** untuk penyetelan halus per 1% dan skala `0%`, `50%`, `100%`.
  - **5 tombol template cepat:** `0%`, `25%`, `50%`, `75%`, `100%`.
  - **Otomasi status:** mencapai `100%` otomatis mengubah status menjadi `Selesai`; menurunkan dari `100%` ketika status `Selesai` otomatis mengembalikannya ke `Dikerjakan`.
- **Warna adaptif status:** biru (`Dikerjakan`), kuning (`Tunggu Part`), hijau (`Selesai` / `100%`).
- **Arsip 1-Klik ke Riwayat Perbaikan:** ketika mengedit pekerjaan aktif dan progres mencapai `100%`, muncul panel konfirmasi jenis perbaikan (`PM`, `CM`, `Breakdown`) dan `PIC` untuk memindahkan pekerjaan secara atomik via RPC `complete_job_to_history`.

### 3.4 Daftar & Detail Equipment (`/equipment`, `/equipment/:tagNumber`)
- **Daftar Equipment (`/equipment`):**
  - Pencarian berdasarkan Tag Number, nama alat, atau area.
  - Filter chip dinamis per Area / Unit.
  - Status kesehatan otomatis (`deriveEquipmentHealth`) dengan prioritas: **`Tunggu Part` > `Dalam Perbaikan` > `Normal`** (mengabaikan job yang sudah diarsipkan).
  - Tombol **`+ Equipment`** tersedia bagi **Planner maupun Admin** aktif (normalisasi huruf besar pada Tag Number dan pencegahan duplikasi tag).
- **Detail Equipment (`/equipment/:tagNumber`):** terdiri dari header info alat & status kesehatan plus **3 sub-tab**:
  1. **Progres:** daftar pekerjaan aktif alat tersebut dengan `ProgressWheel` (`64px`), tombol **Update Progres**, dan tombol **Ke Riwayat** langsung jika progres sudah `100%`.
  2. **BOM:** pencarian sparepart khusus alat ini, tombol **+ Sparepart**, dan tombol **Salin** Part Number 1-klik.
  3. **Riwayat:** daftar riwayat perbaikan (`PM`, `CM`, `Breakdown`) lengkap dengan tanggal, PIC, masalah, tindakan, serta tombol **Catat Riwayat** manual.

### 3.5 Pencarian BOM Lintas Equipment (`/bom`)
- Pencarian lintas seluruh equipment berdasarkan **Part Number**, nama part, spesifikasi, atau **Tag Number** alat.
- Filter chip status stok: `Semua Stok`, `Tersedia`, `Menipis`, `Kosong`.
- Tampilan responsif: kartu di mobile (`< 768px`) dan tabel ringkas di desktop (`>= 768px`).
- Tombol **Salin** Part Number 1-klik (clipboard) dengan notifikasi toast.
- Tombol **`+ Sparepart`** untuk menambahkan item BOM baru ke equipment mana pun.

### 3.6 Portal Admin Console (`/admin/*`)
1. **Ringkasan (`/admin`):** 4 kartu metrik (*Pengguna Aktif*, *Role Admin*, *Role Planner*, *Master Equipment*), ringkasan status pengaturan aktif, dan daftar modul roadmap Fase 2–3 (*Alur Approval Supervisor*, *Sinkronisasi ERP*, *Audit Trail Aktivitas*, *Analitik MTBF/MTTR*).
2. **Pengguna (`/admin/users`):** pencarian nama/email, filter (`Semua`, `Admin`, `Planner`, `Menunggu Persetujuan`, `Nonaktif`), edit nama lengkap, ubah role (`Planner` ↔ `Admin`), setujui akun pending (`Setujui & Aktifkan`), serta aktif/nonaktifkan akun (menghormati aturan proteksi admin aktif terakhir dan anti-self-deactivation).
3. **Equipment (`/admin/equipments`):** pencarian dan filter area, tambah equipment baru, edit master equipment, dan hapus equipment (dengan peringatan bahwa job, BOM, dan riwayat terkait ikut terhapus secara cascade).
4. **Pengaturan (`/admin/settings`):** saklar konfigurasi `Izinkan Registrasi Mandiri` (`allow_self_register`), `Sinkronisasi Realtime Tabel Jobs` (`realtime_jobs_enabled`), serta kartu ringkasan kebijakan keamanan RBAC/RLS.

### 3.7 Batasan Ruang Lingkup (Out of Scope MVP)
Fitur berikut sengaja **tidak** termasuk dalam versi ini:
- Transaksi pengadaan/gudang (PR/PO, mutasi stok masuk/keluar).
- Alur approval berjenjang.
- Integrasi sensor IoT / telemetri mesin.
- Penjadwalan shift & manajemen HR.
- Laporan analitik MTBF/MTTR.
- **Scan QR:** seluruh UI, dependensi (`html5-qrcode`), dan referensi pemindaian QR telah dihapus dari sistem.

---

## 4. Peta Rute & Pola UI/UX

### Daftar Rute (`src/app/router.jsx`)

| Path | Guard | Shell | Halaman |
| --- | --- | --- | --- |
| `/login` | Publik | — | `LoginPage` |
| `/register` | Publik | — | `RegisterPage` |
| `/` | `AuthGuard` | `AppShell` | `DashboardPage` |
| `/equipment` | `AuthGuard` | `AppShell` | `EquipmentListPage` |
| `/equipment/:tagNumber` | `AuthGuard` | `AppShell` | `EquipmentDetailPage` |
| `/bom` | `AuthGuard` | `AppShell` | `BomSearchPage` |
| `/admin` | `AuthGuard` + `AdminGuard` | `AdminShell` | `AdminDashboardPage` |
| `/admin/users` | `AuthGuard` + `AdminGuard` | `AdminShell` | `AdminUsersPage` |
| `/admin/equipments` | `AuthGuard` + `AdminGuard` | `AdminShell` | `AdminEquipmentsPage` |
| `/admin/settings` | `AuthGuard` + `AdminGuard` | `AdminShell` | `AdminSettingsPage` |
| `*` | — | — | Redirect ke `/` |

### Pola Desain Antarmuka
- **Navigasi Glassmorphic:**
  - `AppShell` (Planner): sidebar glass di desktop + header glass & floating bottom dock 3 tab (`Beranda`, `Equipment`, `Cari BOM`) di mobile. Admin mendapat tombol pintas ke **Admin Console**.
  - `AdminShell` (Admin): sidebar glass di desktop + header glass & floating bottom dock 4 tab (`Ringkasan`, `Pengguna`, `Equipment`, `Pengaturan`) di mobile, lengkap dengan tombol kembali ke **Mode Planner**.
- **Dialog Adaptif (`ResponsiveSheet`):** tampil sebagai *Bottom Sheet* di layar mobile (`< 768px`) dan *Centered Modal* di layar desktop (`>= 768px`).
- **Umpan Balik Instan:** komponen `Toast` untuk konfirmasi simpan/salin/hapus dan pesan error yang jelas.

---

## 5. Arsitektur Aplikasi (Clean Architecture)

Lapisan domain dan use case bebas dari ketergantungan React, DOM, maupun SDK Supabase.

```text
src/
├── domain/
│   ├── entities/          # bomItem, equipment, job, repairHistory, userProfile
│   └── gateways/          # Kontrak JSDoc port: admin, auth, bom, equipment, job, repairHistory
├── usecases/
│   ├── admin/             # loadAdminOverview, manageEquipment, updateAppSettings, updateUserAccess
│   ├── auth/              # registerUser
│   ├── bom/               # addBomItem, searchBom
│   ├── dashboard/         # loadDashboard
│   ├── equipmentDetail/   # getEquipmentDetail
│   ├── equipmentList/     # searchEquipments
│   ├── jobProgress/       # createJob, updateJobProgress, completeJobToHistory
│   └── repairHistory/     # addRepairHistory
├── infrastructure/
│   ├── memory/            # gatewayStore (clone-safe UUID), inMemoryGateways, seedData
│   └── supabase/          # supabaseGateways (mapping row <-> entity, RPC, Realtime)
├── app/                   # container.js (composition root), AuthProvider, authContext, router
├── lib/                   # supabase.js (singleton client), sessionPersistence.js
└── ui/
    ├── components/        # ProgressWheel, progressWheelMath, JobProgressForm, BomFormModal,
    │                      # EquipmentFormModal, RepairHistoryFormModal, StatusBadge, Toast
    ├── layout/            # AppShell, AdminShell, ResponsiveSheet
    └── pages/             # Login, Register, Dashboard, EquipmentList, EquipmentDetail, BomSearch
        └── admin/         # AdminDashboard, AdminUsers, AdminEquipments, AdminSettings
```

---

## 6. Skema Database, Keamanan RLS, Trigger, & RPC

File referensi skema: `supabase/schema.sql` dan contoh data: `supabase/seed.sql`.

### Tabel Utama (`public`)

| Tabel | Kolom Utama | Catatan & Relasi |
| --- | --- | --- |
| `profiles` | `id` (PK → `auth.users`), `email`, `full_name`, `role` (`planner`/`admin`), `is_active`, `approval_status` (`approved`/`pending`), `created_at`, `updated_at` | Index pada `role`, `is_active`, dan `approval_status` |
| `app_settings` | `key` (PK), `value` (`jsonb`), `updated_at` | Default: `allow_self_register: true`, `realtime_jobs_enabled: true` |
| `equipments` | `id` (UUID PK), `tag_number` (unique), `name`, `area`, `created_at` | Index pada `tag_number` dan `area` |
| `jobs` | `id` (UUID PK), `equipment_id` (FK cascade), `title`, `progress` (`0..100`), `status` (`Dikerjakan`/`Tunggu Part`/`Selesai`), `remarks`, `archived_to_history`, `updated_at` | Realtime diaktifkan via `supabase_realtime` |
| `bom_items` | `id` (UUID PK), `equipment_id` (FK cascade), `part_number`, `name`, `spec`, `qty` (`>= 0`), `stock_status` (`Tersedia`/`Menipis`/`Kosong`) | Index pada `equipment_id` dan `part_number` |
| `repair_histories` | `id` (UUID PK), `equipment_id` (FK cascade), `repair_date`, `type` (`PM`/`CM`/`Breakdown`), `problem`, `action`, `pic`, `created_at` | Index `(equipment_id, repair_date desc)` |

### Fungsi & Trigger Keamanan
- Schema `private` (tidak diekspos oleh Data API):
  - `private.is_admin()`: memeriksa apakah `auth.uid()` berstatus `role = 'admin'` dan `is_active = true`.
  - `private.is_active_user()`: memeriksa apakah `auth.uid()` berstatus `is_active = true`.
  - `private.handle_new_user()` (trigger `on_auth_user_created` pada `auth.users`): membuat baris `profiles` baru dengan role selalu `'planner'`, serta `is_active = allow_self_register` dan `approval_status = 'approved'/'pending'`.
  - `private.prevent_profile_role_escalation()` (trigger `trg_prevent_profile_role_escalation` pada `profiles`): mencegah perubahan `role`, `is_active`, `email`, atau `approval_status` oleh non-admin, menormalkan `approval_status = 'approved'` saat akun diaktifkan, serta mencegah penghilangan admin aktif terakhir.
- `public.set_jobs_updated_at()` (trigger `trg_jobs_updated_at` pada `jobs`): memperbarui kolom `updated_at` setiap update.
- **Atomic RPC:** `public.complete_job_to_history(p_job_id, p_type, p_problem, p_action, p_pic)` (`security invoker`) mengunci baris `jobs` (`FOR UPDATE`), memasukkan catatan ke `repair_histories`, dan menandai pekerjaan `progress = 100`, `status = 'Selesai'`, `archived_to_history = true` dalam satu transaksi.

### Matriks Row Level Security (RLS)

| Tabel | `SELECT` | `INSERT` | `UPDATE` | `DELETE` |
| --- | --- | --- | --- | --- |
| `profiles` | Pemilik akun atau `is_admin()` | Via trigger `auth.users` | Pemilik akun atau `is_admin()` | — |
| `app_settings` | `anon` & `authenticated` | `is_admin()` | `is_admin()` | `is_admin()` |
| `equipments` | `is_active_user()` | `is_active_user()` | `is_admin()` | `is_admin()` |
| `jobs` | `is_active_user()` | `is_active_user()` | `is_active_user()` | `is_active_user()` |
| `bom_items` | `is_active_user()` | `is_active_user()` | `is_admin()` | `is_admin()` |
| `repair_histories` | `is_active_user()` | `is_active_user()` | `is_admin()` | `is_admin()` |

*(Hak akses tabel `GRANT` untuk role Data API sudah dikonfigurasi eksplisit di `supabase/schema.sql`, dengan RLS sebagai penyaring baris.)*

---

## 7. Kebutuhan Teknis, Environment, & Deployment

### Stack Teknologi
- **Frontend:** React `19.3`, Vite `8.4`, Tailwind CSS `4.3`, React Router `7.18`, `lucide-react`
- **Backend / BaaS:** Supabase (`@supabase/supabase-js` `2.120`)
- **Mobile Wrapper:** Capacitor `9.2` (`@capacitor/core`, `@capacitor/android`, `@capacitor/cli`) — App ID `com.maintplan.app`
- **Kualitas Kode & Test:** `oxlint` `1.97`, Node native test runner (`node --test`)

### Environment Variables
Gunakan file `.env.local` (diabaikan Git) untuk lokal, serta Environment Variables / Secrets di Vercel dan GitHub Actions:

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-atau-anon-key>
```

> **Keamanan:** jangan pernah memasukkan `SUPABASE_SECRET_KEY` / `service_role` ke kode client, `.env.local`, Vercel client env, maupun GitHub Actions build APK.

### Deployment Web / PWA (Vercel)
- Dikonfigurasi melalui `vercel.json` (`framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`).
- `vite.config.js` menggagalkan build otomatis saat `VERCEL=1` atau `REQUIRE_SUPABASE_ENV=1` jika `VITE_SUPABASE_URL` atau `VITE_SUPABASE_PUBLISHABLE_KEY` kosong, agar produksi tidak diam-diam masuk Mode Demo Lokal.
- Versi aplikasi (`package.json` `1.0.0`) disuntikkan melalui `__APP_VERSION__` dan ditampilkan di `AppShell`, `AdminShell`, dan `LoginPage` (`src/lib/appVersion.js`).
- Rewrite SPA `/(.*)` → `/index.html` agar rute React Router tidak menghasilkan 404 saat dibuka langsung atau di-refresh.
- Header `Cache-Control: public, max-age=0, must-revalidate` pada `/sw.js` dan `/manifest.webmanifest`.
- Setelah deploy, perbarui **Site URL** dan **Redirect URLs** di Supabase Dashboard → *Authentication → URL Configuration*.

### Build Android APK (Capacitor + GitHub Actions)
- Konfigurasi di `capacitor.config.json` (`webDir: "dist"`, `androidScheme: "https"`, `allowMixedContent: false`).
- Service Worker PWA dimatikan otomatis di native APK (`!Capacitor.isNativePlatform()`) agar tidak mengganggu aset lokal.
- `android/app/build.gradle` mendukung signing release tetap melalui environment variable (`ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) dan kenaikan `versionCode` otomatis dari `ANDROID_VERSION_CODE` (`github.run_number`).
- Workflow `.github/workflows/build-android-apk.yml` berjalan otomatis pada `push` ke `main` atau manual via `workflow_dispatch` di runner `ubuntu-latest` (Node `24`, Java `21` Temurin via `actions/setup-java@v5`):
  1. Instalasi dependensi (`npm ci`) & validasi `npm test && npm run lint`.
  2. Validasi secrets `VITE_SUPABASE_URL` & `VITE_SUPABASE_PUBLISHABLE_KEY` (`REQUIRE_SUPABASE_ENV=1`).
  3. Build web bundle (`npm run build`) dan `npx cap sync android`.
  4. Jika 4 secrets signing tersedia (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`), workflow mem-build **`assembleRelease`** bertanda tangan tetap dan mengunggah `maintplan-android-release-apk` (`app-release.apk`), lalu menghapus keystore di step `if: always()`. Jika belum diisi, workflow memberi warning dan memakai fallback `assembleDebug`.
- File `*.keystore`, `*.jks`, folder output build, dan aset hasil sync (`android/app/build/`, `android/app/src/main/assets/public/`, `android/app/src/main/assets/capacitor.config.json`) diabaikan oleh `.gitignore`.

---

## 8. Pengujian & Perintah Operasional

### Cakupan Unit Test (`24` test lulus)

| File Test | Fokus Pengujian |
| --- | --- |
| `tests/authAndAdmin.test.js` | Register (validasi password, duplikasi, kebijakan `allowSelfRegister`), signUp langsung saat registrasi ditutup → status `pending` hingga disetujui Admin, login & blokir akun nonaktif, proteksi admin aktif terakhir & anti-self-deactivation, edit nama pengguna, serta CRUD + cascade delete equipment |
| `tests/domainAndUsecases.test.js` | Derivasi status kesehatan alat, normalisasi Tag Number, KPI & filter dashboard, update progres, arsip atomik `completeJobToHistory`, dan filter pencarian BOM |
| `tests/gatewayStore.test.js` | Pembuatan UUID otomatis dan isolasi clone baca/tulis pada in-memory store |
| `tests/progressWheelMath.test.js` | Clamping `0–100`, pemetaan sudut jam 12/3/6/9 + snapping `step`, proteksi wrap-around saat drag vs ketuk langsung, dan `stepProgress` |
| `tests/sessionPersistence.test.js` | Deteksi mobile/PWA/Capacitor, persistensi desktop 30 hari vs `sessionStorage`, persistensi mobile tanpa batas waktu hingga logout, kompatibilitas token lama, dan integrasi `inMemoryGateways` |

### Perintah yang Tersedia (`package.json`)

```bash
npm run dev       # Menjalankan server development Vite
npm test          # Menjalankan seluruh unit test (node --test tests/*.test.js)
npm run lint      # Memeriksa kualitas kode dengan Oxlint
npm run build     # Build produksi ke folder dist/
npm run preview   # Pratinjau hasil build produksi secara lokal
npm run cap:sync  # Build produksi lalu sinkronkan ke project Android (Capacitor)
```
