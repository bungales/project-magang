# Dokumen Rancangan Revisi INTERN-PASS
**PT Angkasa Pura Indonesia — Unit GAGS**  
**Versi Revisi:** 2.0 | Berdasarkan hasil review supervisor

---

## RINGKASAN PERUBAHAN

| # | Modul | Perubahan |
|---|-------|-----------|
| 1 | LoginPage | Hapus blok "Demo Akun" |
| 2 | AdminInterns | Tambah kolom Asal Sekolah/Universitas di tabel |
| 3 | Database | Tambah tabel `institutions` + kolom baru di `attendances` |
| 4 | AdminVerification | Wajibkan catatan saat menolak + counter penolakan |
| 5 | Blacklist Logic | Pemicu otomatis blacklist institusi setelah >3 penolakan |

---

## BAGIAN 1 — SKEMA DATABASE (ERD / SQL)

### 1.1 Tabel yang sudah ada & perubahan kolom

```sql
-- ============================================================
-- TABEL: profiles (sudah ada, perlu penambahan kolom)
-- ============================================================
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS institution_name TEXT DEFAULT NULL;
  -- Nama institusi sebagai teks bebas (diisi admin saat import)
  -- Tidak pakai FK ke institutions karena data diinput langsung

-- ============================================================
-- TABEL: attendances (sudah ada, perlu penambahan kolom)
-- ============================================================
ALTER TABLE attendances
  ADD COLUMN IF NOT EXISTS rejection_notes TEXT DEFAULT NULL,
  -- Catatan wajib diisi admin saat status = 'rejected'

  ADD COLUMN IF NOT EXISTS verified_by TEXT DEFAULT NULL,
  -- Nama/ID admin GAGS yang melakukan verifikasi

  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ DEFAULT NULL;
  -- Waktu verifikasi dilakukan
```

### 1.2 Tabel baru: institutions (Master Institusi/Sekolah)

```sql
-- ============================================================
-- TABEL BARU: institutions
-- Master daftar institusi/sekolah/universitas
-- ============================================================
CREATE TABLE IF NOT EXISTS institutions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL UNIQUE,
  -- Nama institusi, unik, diinput bebas oleh admin

  status          TEXT NOT NULL DEFAULT 'aktif'
                  CHECK (status IN ('aktif', 'blacklist')),
  -- 'aktif'     = bisa mendaftar magang
  -- 'blacklist' = diblokir dari pendaftaran baru

  rejection_count INTEGER NOT NULL DEFAULT 0,
  -- Counter akumulasi penolakan absensi dari semua intern
  -- yang berasal dari institusi ini

  blacklisted_at  TIMESTAMPTZ DEFAULT NULL,
  -- Kapan institusi ini masuk blacklist (NULL jika belum)

  blacklist_reason TEXT DEFAULT NULL,
  -- Catatan mengapa di-blacklist (otomatis: "Penolakan > 3 kali")

  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index untuk pencarian cepat berdasarkan nama
CREATE INDEX IF NOT EXISTS idx_institutions_name ON institutions (name);
CREATE INDEX IF NOT EXISTS idx_institutions_status ON institutions (status);
```

### 1.3 Tabel baru: rejection_log (Log Penolakan per Intern)

```sql
-- ============================================================
-- TABEL BARU: rejection_log
-- Rekam jejak setiap penolakan absensi — bukti audit trail
-- ============================================================
CREATE TABLE IF NOT EXISTS rejection_log (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_id   TEXT NOT NULL,
  -- ID record absensi yang ditolak (referensi ke attendances.id)

  intern_id       TEXT NOT NULL,
  -- ID intern yang absensiya ditolak

  intern_name     TEXT NOT NULL,
  institution_name TEXT,
  -- Nama institusi intern saat penolakan terjadi

  rejection_notes TEXT NOT NULL,
  -- Catatan wajib dari admin — tidak boleh kosong

  rejected_by     TEXT NOT NULL,
  -- Nama admin GAGS yang menolak

  rejected_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  total_rejections_at_time INTEGER,
  -- Berapa total penolakan intern ini saat log dibuat
  -- (snapshot untuk audit)

  triggered_blacklist BOOLEAN DEFAULT FALSE
  -- TRUE jika penolakan ini memicu blacklist institusi
);
```

### 1.4 Diagram Relasi (ERD sederhana)

```
┌─────────────────────┐         ┌──────────────────────────┐
│       profiles      │         │       institutions       │
├─────────────────────┤         ├──────────────────────────┤
│ id (PK)             │         │ id (PK)                  │
│ name                │         │ name (UNIQUE)            │
│ role                │         │ status: aktif/blacklist  │
│ unit                │  nama   │ rejection_count          │
│ area                ├────────▶│ blacklisted_at           │
│ institution_name ───┘  teks   │ blacklist_reason         │
│ intern_id           │  bebas  │ created_at               │
│ period_start        │  (JOIN) │ updated_at               │
│ period_end          │         └──────────────────────────┘
│ pic                 │
│ qr_code             │         ┌──────────────────────────┐
└─────────┬───────────┘         │      rejection_log       │
          │ id                  ├──────────────────────────┤
          │                     │ id (PK)                  │
          ▼                     │ attendance_id ───────────┼──┐
┌─────────────────────┐         │ intern_id                │  │
│     attendances     │         │ intern_name              │  │
├─────────────────────┤         │ institution_name         │  │
│ id (PK)         ◀──────────── │ rejection_notes (WAJIB)  │  │
│ user_id ─────────┘  │         │ rejected_by              │  │
│ user_name            │         │ rejected_at              │  │
│ date                 │         │ total_rejections_at_time │  │
│ shift                │         │ triggered_blacklist      │  │
│ clock_in             │         └──────────────────────────┘  │
│ clock_out            │                                        │
│ verification_status  │◀───────────────────────────────────────┘
│ rejection_notes ◀NEW │
│ verified_by     ◀NEW │
│ verified_at     ◀NEW │
└──────────────────────┘
```

---

## BAGIAN 2 — BUSINESS RULES & PSEUDOCODE

### 2.1 Alur Verifikasi Absensi (Admin GAGS)

```
FUNCTION handleVerification(attendanceId, action, notes):

  IF action == "approve":
    UPDATE attendances SET
      verification_status = 'approved',
      verified_by = currentAdmin.name,
      verified_at = now()
    WHERE id = attendanceId
    → Tampilkan toast: "Absensi disetujui ✓"

  ELSE IF action == "reject":

    // ── VALIDASI WAJIB ──────────────────────────────────
    IF notes == NULL OR notes.trim() == "":
      → Tampilkan error inline: "Catatan penolakan wajib diisi"
      → STOP — jangan simpan
    END IF

    UPDATE attendances SET
      verification_status = 'rejected',
      rejection_notes = notes,
      verified_by = currentAdmin.name,
      verified_at = now()
    WHERE id = attendanceId

    // ── LOG PENOLAKAN ───────────────────────────────────
    intern = getInternById(attendance.user_id)
    INSERT INTO rejection_log (
      attendance_id, intern_id, intern_name,
      institution_name, rejection_notes, rejected_by
    )

    // ── HITUNG TOTAL PENOLAKAN INTERN INI ───────────────
    totalRejections = COUNT(attendances)
      WHERE user_id = intern.id
      AND verification_status = 'rejected'

    // ── CEK THRESHOLD BLACKLIST ─────────────────────────
    IF totalRejections > 3:
      institutionName = intern.institution_name

      IF institutionName != NULL AND institutionName != "":
        institution = findOrCreateInstitution(institutionName)

        IF institution.status != 'blacklist':
          UPDATE institutions SET
            status = 'blacklist',
            rejection_count = totalRejections,
            blacklisted_at = now(),
            blacklist_reason = "Akumulasi penolakan absensi > 3 kali"
          WHERE name = institutionName

          UPDATE rejection_log SET triggered_blacklist = TRUE
          WHERE id = lastInsertedLogId

          → Tampilkan WARNING banner:
            "⚠ Institusi [nama] telah diblacklist otomatis
             karena penolakan absensi ${intern.name} sudah > 3 kali."
        END IF
      END IF
    END IF

    → Tampilkan toast: "Absensi ditolak — catatan tersimpan"
  END IF
END FUNCTION
```

### 2.2 Alur Import Data Intern (Admin GAGS — dari file CSV/Excel)

```
FUNCTION importInterns(rows):

  FOR EACH row IN rows:

    // Validasi dasar
    IF row.name == "" OR row.email == "":
      → Tandai baris error, skip

    // Cek duplikasi email
    IF emailAlreadyExists(row.email):
      → Tandai baris skip

    // Proses nama institusi
    institutionName = row.institution || ""

    // Simpan intern — institution_name adalah teks bebas
    CREATE profile WITH institution_name = institutionName

    // Daftarkan nama institusi ke tabel master jika belum ada
    IF institutionName != "":
      IF NOT exists in institutions WHERE name = institutionName:
        INSERT institutions (name, status) VALUES (institutionName, 'aktif')

  END FOR
END FUNCTION
```

### 2.3 Validasi QR Code Anti-Titip Absen

```
FUNCTION handleQRScan(qrCodeValue, scannerLocation):

  // 1. Cari intern berdasarkan QR
  intern = findByQrCode(qrCodeValue)
  IF intern == NULL:
    → Error: "QR Code tidak dikenali"
    → STOP

  // 2. Cek duplikasi hari ini
  existingRecord = getTodayRecord(intern.id)
  IF existingRecord != NULL AND existingRecord.clock_in != NULL:
    → Error: "Intern ini sudah absen hari ini [jam clock-in]"
    → STOP

  // 3. Cek periode aktif
  today = getTodayDate()
  IF today < intern.period_start OR today > intern.period_end:
    → Error: "Periode magang sudah berakhir atau belum dimulai"
    → STOP

  // 4. Cek blacklist institusi (opsional — peringatan non-blokir)
  institution = findInstitution(intern.institution_name)
  IF institution != NULL AND institution.status == 'blacklist':
    → Warning (non-blokir): "⚠ Institusi ini berstatus blacklist.
       Absensi tetap diproses namun akan melalui verifikasi ketat."

  // 5. Rekam absensi
  CREATE attendance record WITH:
    method = 'qr',
    verification_status = 'pending'

  → Sukses: "Clock In berhasil — [nama intern]"
END FUNCTION
```

### 2.4 Pemicu Blacklist — Flowchart Tekstual

```
[Admin klik "Tolak" pada record absensi]
        │
        ▼
[Apakah kolom Catatan diisi?]
   │ TIDAK            │ YA
   ▼                  ▼
[Blokir simpan]   [Simpan penolakan]
[Tampilkan error] [Tambah ke rejection_log]
                       │
                       ▼
              [Hitung total penolakan intern ini]
                       │
                 total > 3?
               │ TIDAK      │ YA
               ▼            ▼
           [Selesai]  [Cek institution_name intern]
                            │
                    Ada nama institusi?
                  │ TIDAK         │ YA
                  ▼               ▼
              [Selesai]   [Cari di tabel institutions]
                                  │
                          Sudah blacklist?
                        │ SUDAH       │ BELUM
                        ▼             ▼
                    [Selesai]  [UPDATE status = 'blacklist']
                               [Catat blacklisted_at]
                               [Tampilkan banner peringatan]
                               [Selesai]
```

---

## BAGIAN 3 — PERUBAHAN UI PER HALAMAN

### 3.1 LoginPage — Hapus Demo Akun

**Sebelum:**
```
┌────────────────────────────────────┐
│  [Form Login]                      │
│                                    │
│  ┌──────────────────────────────┐  │
│  │  Demo Akun:                  │  │  ← HAPUS SELURUH BLOK INI
│  │  Admin: admin@internpass.id  │  │
│  │  Intern: budi@intern.id      │  │
│  │  PIC: pic@internpass.id      │  │
│  └──────────────────────────────┘  │
└────────────────────────────────────┘
```

**Sesudah:**
```
┌────────────────────────────────────┐
│  [Form Login]                      │
│                                    │
│  (tidak ada blok demo akun)        │
└────────────────────────────────────┘
```

**Perubahan kode:** Hapus `<div>` dengan konten "Demo Akun" di bagian bawah form.

---

### 3.2 AdminInterns — Tambah Kolom Asal Sekolah

**Tabel Desktop — Sebelum:**
```
Nama | ID Magang | Unit | Area | Periode | QR | Aksi
```

**Tabel Desktop — Sesudah:**
```
Nama | ID Magang | Asal Sekolah/Univ. | Unit | Area | Periode | QR | Aksi
```

**Kartu Mobile — Sesudah:**
```
┌─────────────────────────────────┐
│ Nama Intern             [Badge] │
│ MGG-2026-001                    │
│ 🏫 Universitas Riau             │  ← BARU
│ 🏢 Unit  📍 Area                │
│ 01 Jul – 30 Sep 2026            │
│ [Edit]  [Hapus]                 │
└─────────────────────────────────┘
```

**Detail tambahan:**
- Kolom `Asal Sekolah/Univ.` menampilkan nilai `intern.institution_name`
- Jika kosong tampilkan `-`
- Jika institusi berstatus blacklist: tampilkan badge merah kecil `🚫 Blacklist` di samping nama institusi

---

### 3.3 AdminVerification — Verifikasi dengan Catatan Wajib

**Sebelum (tombol langsung):**
```
┌──────────────────────────────────────────┐
│  Budi Santoso     IT & Teknologi  Pending│
│  ...detail absensi...                    │
│                                          │
│  [✓ Setujui]  [✗ Tolak]                 │
└──────────────────────────────────────────┘
```

**Sesudah (tolak memunculkan input catatan):**
```
┌──────────────────────────────────────────┐
│  Budi Santoso     IT & Teknologi  Pending│
│  ...detail absensi...                    │
│                                          │
│  [✓ Setujui (ACC)]  [✗ Tolak]           │
│                                          │
│  ┌────────────────────────────────────┐  │
│  │ Catatan Penolakan *                │  │  ← Muncul saat "Tolak" diklik
│  │ [textarea: alasan penolakan...]    │  │
│  └────────────────────────────────────┘  │
│  [Batalkan]  [Simpan Penolakan]          │
└──────────────────────────────────────────┘
```

**Jika intern mendekati batas (penolakan = 3):**
```
│  ⚠ Peringatan: Intern ini telah ditolak 3 kali.      │
│     Penolakan berikutnya akan memicu blacklist        │
│     untuk institusi asal intern.                     │
```

**Jika blacklist terpicu (penolakan ke-4+):**
```
│  🚫 BLACKLIST AKTIF: Institusi "Universitas X" telah  │
│     diblacklist otomatis. Registrasi baru dari        │
│     institusi ini tidak lagi diizinkan.               │
```

---

### 3.4 Halaman Admin — Tab/Menu Baru: Manajemen Institusi (Opsional/Fase 2)

Jika diperlukan di masa depan, tambahkan halaman `AdminInstitutions` dengan fitur:

```
┌────────────────────────────────────────────────────┐
│  Manajemen Institusi                               │
│  Filter: [Semua ▾]  [Aktif]  [Blacklist]          │
├────────────────────────────────────────────────────┤
│  Nama Institusi     Status      Penolakan  Aksi    │
│  ─────────────────  ──────────  ─────────  ──────  │
│  Universitas Riau   ✅ Aktif    1x         [•••]   │
│  Politeknik ABC     🚫 Blacklist 5x        [Cabut] │
└────────────────────────────────────────────────────┘
```

Admin dapat **mencabut blacklist** secara manual dengan memberikan alasan.

---

## BAGIAN 4 — FILE YANG PERLU DIUBAH

| File | Jenis Perubahan |
|------|----------------|
| `src/pages/LoginPage.jsx` | Hapus blok Demo Akun |
| `src/pages/admin/AdminInterns.jsx` | Tambah kolom institution_name di tabel & kartu |
| `src/pages/admin/AdminVerification.jsx` | Tambah rejection notes modal + counter warning |
| `src/context/AttendanceContext.jsx` | Update `updateVerification()` → terima notes + trigger blacklist |
| `src/context/AuthContext.jsx` | Tambah state `institutions` + fungsi blacklist |
| `src/pages/admin/AdminImport.jsx` | Update preview tabel → tampilkan kolom Instansi |

---

## BAGIAN 5 — CATATAN IMPLEMENTASI FRONTEND (localStorage)

Karena sistem saat ini menggunakan localStorage (bukan Supabase aktif), state institusi disimpan di:

```javascript
// Key localStorage baru
'ipas-institutions'  // array of { name, status, rejection_count, blacklisted_at }

// Modifikasi key yang sudah ada
'ipas-attendance-data'  // tambahkan field rejection_notes, verified_by, verified_at
'ipas-registered-users' // field institution_name sudah ada (alias: institution)
```

### Fungsi baru yang perlu ditambahkan ke AuthContext:

```javascript
// Ambil semua institusi
getInstitutions() → array

// Cari atau buat institusi baru
findOrCreateInstitution(name) → institution object

// Trigger blacklist
triggerBlacklist(institutionName, reason) → void

// Cabut blacklist (manual oleh admin)
revokeBlacklist(institutionName) → void

// Cek apakah institusi blacklist — untuk validasi import
isBlacklisted(institutionName) → boolean
```

### Fungsi baru yang perlu ditambahkan ke AttendanceContext:

```javascript
// Verifikasi dengan notes — menggantikan updateVerification()
verifyAttendance(id, action, notes, adminName) → { success, blacklistTriggered }

// Hitung total penolakan seorang intern
countRejections(userId) → number
```
