# AgriSort — IoT Smart Harvest Sorting Dashboard

Dashboard pemantauan dan kendali *real-time* untuk purwarupa sistem sortir hasil panen otomatis berbasis **YOLOv26 (YOLO26n)**, **ESP32-CAM**, dan **ESP32** (*Study Case 3: AgriSort* — **Industrial Automation and Robotic Competition (IARC) XII 2026**).

## Fitur Utama
- **3 Halaman Terintegrasi (Sidebar Navigation):**
  1. **Dashboard:** *Operational cockpit* untuk pemantauan *Live Vision* (ESP32-CAM + YOLO26n), mekanisme pemisah 3 wadah (*Matang*, *Setengah Matang*, *Mentah*) dengan servo kembali ke posisi *Home* (`90°`), penghitung *real-time*, status mesin (*Siaga*, *Berjalan*, *Memisahkan*, *Galat*), dan kontrol *Confidence Threshold* / PWM konveyor.
  2. **Laporan:** Rekaman otomatis setiap sesi sortir (ID Sesi unik `SRT-YYYYMMDD-NNN`, waktu mulai, waktu selesai, durasi, jumlah total, rata-rata keyakinan, dan rincian per kategori) dengan fitur unduh **PDF** dan **CSV**.
  3. **Pengaturan:** Konfigurasi mode sinkronisasi (*Firebase RTDB + Wi-Fi Lokal* / *Offline Wi-Fi Lokal*), alamat perangkat ESP32, serta kalibrasi *Virtual Encoder* ($t = d/v$) dan *Auto-Idle*.

## Cara Menjalankan Secara Lokal
```bash
python -m http.server 8765
```
Lalu buka `http://127.0.0.1:8765` di browser.
