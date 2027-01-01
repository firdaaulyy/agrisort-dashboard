# AgriSort — IoT Smart Harvest Sorting Dashboard

Dashboard pemantauan dan kendali *real-time* untuk purwarupa sistem sortir hasil panen otomatis berbasis **YOLOv26 (YOLO26n)**, **ESP32-CAM**, dan **ESP32** (*Study Case 3: AgriSort* — **Industrial Automation and Robotic Competition (IARC) XII 2026**).

---

## Fitur Utama

1. **Dashboard (*Operational Cockpit*)**
   * **Live Vision & Virtual Encoder:** Simulasi aliran konveyor dengan deteksi *bounding box* YOLO26n (`matang`, `setengah_matang`, `mentah`, dan `tidak_pasti`) serta estimasi waktu tunda aktuator ($t = d/v$ + kompensasi latensi).
   * **Mekanisme Pemilah 2 Servo (Sesuai Prototipe Fisik):**
     * **Titik A (`Servo A`):** Memutar untuk mengarahkan objek **Mentah (Hijau)** ke **Wadah A**, lalu otomatis kembali ke posisi **Home**.
     * **Titik B (`Servo B`):** Memutar hanya untuk mengarahkan objek **Setengah Matang (Kuning)** ke **Wadah B**, lalu otomatis kembali ke posisi **Home**.
     * **Ujung Konveyor (`Tanpa Servo`):** Objek **Matang (Merah)** berjalan lurus melewati Titik A dan B langsung menuju **Wadah Ujung**.
   * **Metrik Produksi & Kualitas:** Menampilkan **Total Produk**, jumlah per kategori, **Akurasi Sortir (*Yield Rate*)**, status mesin (*Siaga*, *Berjalan*, *Memisahkan*, *Galat*), dan kalibrasi langsung **Confidence Threshold** serta **Kecepatan Konveyor (PWM BTS7960)**.

2. **Laporan Sesi Sortir (Otomatis + Ekspor PDF & CSV)**
   * Setiap kali menekan **Mulai Sesi**, sistem membuat **ID Sesi unik** (`SRT-YYYYMMDD-NNN`) dan mencatat waktu mulai.
   * Saat **Sesi Selesai** ditekan, ringkasan sesi (waktu mulai, waktu selesai, durasi, total disortir, rata-rata *confidence*, *yield rate*, dan rincian per kategori) otomatis tersimpan.
   * Mendukung unduh laporan dalam format **PDF** (`jsPDF`) dan **CSV**.

3. **Pengaturan & Kalibrasi Sistem**
   * Pengaturan koneksi **Firebase Realtime Database** dan mode *offline Wi-Fi lokal*.
   * Kalibrasi jarak kamera ke servo ($d$), kompensasi latensi (ms), sudut *Home* servo, dan batas waktu *Auto-Idle*.

---

## Integrasi Firebase Realtime Database

Dashboard terhubung langsung ke **Firebase Realtime Database** melalui [firebase-sync.js](firebase-sync.js) (dengan *fallback* `localStorage` saat mode offline) menggunakan struktur node berikut:

* `devices/agrisort-01` — Status mesin *real-time*, `active_session_id`, dan *heartbeat*.
* `settings/agrisort-01` — Ambang keyakinan, PWM konveyor, dan parameter *Virtual Encoder*.
* `live_command/agrisort-01` — Perintah aktif untuk ESP32 (`target_class`, `servo_id`, `servo_angle`, `encoder_delay_ms`).
* `sorting_sessions/<session_id>` — Riwayat lengkap setiap sesi sortir.
* `detection_events/<session_id>` — Log deteksi granular per objek.

---

## Struktur Proyek

```text
agrisort-dashboard/
├── index.html         # Struktur UI 3 halaman (Dashboard, Laporan, Pengaturan)
├── styles.css         # Tema Obsidian-Emerald & styling komponen
├── app.js             # Logika simulasi 2 servo, sesi sortir, & ekspor PDF/CSV
├── firebase-sync.js   # Modul integrasi Firebase Realtime Database (SDK v11)
└── README.md          # Dokumentasi proyek
```

---

## Cara Menjalankan Secara Lokal

1. Clone repositori ini:
   ```bash
   git clone https://github.com/firdaaulyy/agrisort-dashboard.git
   cd agrisort-dashboard
   ```
2. Siapkan konfigurasi environment lokal (tidak ikut ter-commit ke Git):
   ```bash
   cp env.example.js env.js
   cp .env.example .env
   ```
   Lalu isi kredensial Firebase Anda di `env.js` (atau langsung tempel melalui menu **Pengaturan** di dashboard).
3. Jalankan *local HTTP server* menggunakan Python:
   ```bash
   python -m http.server 8765
   ```
4. Buka browser dan kunjungi `http://127.0.0.1:8765`.
