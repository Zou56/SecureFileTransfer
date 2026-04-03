# Secure File Transfer App 🔒

Aplikasi mobile (React Native / Expo) sederhana untuk mengirim dan menerima file secara aman menggunakan enkripsi berstandar industri (AES-256). Aplikasi ini juga dilengkapi dengan perlindungan tambahan berupa mekanisme **Penghancuran Otomatis (Auto-Delete)** berdasarkan batas waktu kedaluwarsa.

## ✨ Fitur Utama

- **Enkripsi AES-256:** Keamanan level militer untuk memastikan file (`.enc`) tidak dapat dibongkar oleh siapapun tanpa kata sandi yang dikonfigurasikan.
- **Auto-Delete (Kedaluwarsa):** Anda dapat menempelkan umur suatu file (misalnya: 5 Menit, 1 Jam, 24 Jam). Jika file tersebut coba dibuka melampaui waktu yang dipilih, aplikasi *Decrypter* akan menolak mendekripsi dan otomatis membersihkan file tersebut demi keamanan ekstra.
- **Native Sharing:** Menggunakan kapabilitas bawaan OS pintar (*Share Sheet* pada iOS / *Share Intent* pada Android) untuk mengirimkan file rahasia melalui aplikasi komunikasi apapun seperti WhatsApp, Telegram, atau Email.
- **Berbasis Lintas Platform:** Dibangun di atas React Native Expo – berjalan mulus ganda di iOS dan Android dengan kode yang sama.

## 🛠 Teknologi (Tech Stack)
- **JavaScript & React Native:** Sebagai lapisan presentasi dan logika bisnis inti.
- **Expo Framework:** Untuk lingkungan *build* serta kemudahan modul *Native* (`expo-document-picker`, `expo-file-system`, `expo-sharing`).
- **CryptoJS:** Bertindak sebagai *crypto layer* untuk mengeksekusi proses enskripsi & dekripsi menggunakan protokol AES (simetrik).

---

## 🚀 Cara Menjalankan Secara Lokal (Development)

Aplikasi ini menggunakan Expo, sehingga pastikan Anda memiliki `Node.js` terbaru yang sudah terinstal di komputer.

1. **Instal Dependensi**
   Buka terminal di repositori ini, dan jalankan:
   ```bash
   npm install
   ```
2. **Nyalakan Server Expo**
   ```bash
   npx expo start
   ```
3. **Uji Coba di Perangkat Fisik (HP)**
   Unduh aplikasi **Expo Go** dari Play Store atau App Store. Gunakan tombol "Scan" di dalam aplikasi tersebut untuk menyorot kode QR yang tertera pada terminal komputer Anda.

---

## 📖 Cara Penggunaan

### Mengenkripsi File (Sebagai Pengirim)
1. Buka opsi **Enkripsi File**.
2. Pilih file apapun di perangkat Anda (foto, dokumen, dsb).
3. Buat dan ketik *password* unik yang kuat.
4. Pilih **Umur File** (misal: "Satu Jam").
5. Tekan **Enkripsi & Bagikan** lalu kirimkan file *.enc* tersebut kepada penerima melalui aplikasi perpesanan.

### Mendekripsi File (Sebagai Penerima)
1. Unduh dan simpan file berekstensi *.enc* yang dikirim pengirim.
2. Buka aplikasi ini dan masuk ke menu opsi **Dekripsi File**.
3. Pilih kembali file tadi dan masukkan sandi yang diberikan pengirim.
4. Jika durasi *umur file* belum habis dan *password* benar, Anda akan langsung dialihkan untuk membuka/menyimpan file ke bentuk aslinya!

---
*Didesain khusus untuk eksperimen Kriptografi Terapan Mobile.*
