# AetherOS Launcher (Apple × Windows Phone)

Hybrid OS Launcher & Lock Screen yang ringan dan dioptimalkan untuk **itel City 100 (RAM 4 GB)**.

## Fitur Utama
- **Lock Screen Depth Clock:** Jam memanjang ala iPhone dengan efek *depth layering* di belakang ilustrasi keluarga bawaan (mendukung upload wallpaper lokal + kompresi otomatis).
- **Widget Jadwal Adzan Kemenag RI:** Mengambil data dari Aladhan API untuk Jakarta (dan kota lain di Indonesia), dilengkapi hitung mundur real-time, cache harian di `localStorage`, dan tombol refresh manual.
- **Live Tiles Fungsional:** Telepon (`tel:`), Pesan/SMS (`sms:`), WhatsApp (`wa.me`), Instagram, Kamera (`getUserMedia` + simpan ke Galeri), Galeri foto lokal, Musik/Audio (file MP3 lokal + audio fokus offline), Kalender & Agenda, Kalkulator, Timer/Stopwatch, Senter layar, dan Pengaturan.
- **Mode Ringan (Lite Mode):** Menonaktifkan efek blur/bayangan berat agar mulus di perangkat RAM 4 GB.

## Cara Build APK Otomatis di GitHub
1. Push repositori ini ke GitHub (branch `main`).
2. Buka tab **Actions** → pilih **Build Android APK**.
3. Tunggu proses selesai, lalu unduh file **`app-debug.apk`** di bagian **Artifacts**.
4. Instal langsung di HP Android Anda.

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```
