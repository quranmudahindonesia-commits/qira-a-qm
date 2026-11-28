# QIRA'A by quranmudah.id

Aplikasi belajar Al-Qur'an mandiri: Tahsin/Tajwid, Hafalan, Pemahaman, Mushaf Utsmani Madinah, Dashboard capaian, Membership (trial 3 hari → terkunci → Pro), dan Kelas Video khusus Pro.

## Asumsi

- Dibangun di atas TanStack Start + Lovable Cloud (bukan Next.js) karena itulah stack proyek ini.
- Masa trial 3 hari (dikonfirmasi pemilik).
- Kurikulum tahsin (makhraj, sifat, kesalahan umum, rujukan ayat, gambar anatomi) diambil dari modul PDF "My Tahsin". Latihan kata dipilih otomatis dari teks Al-Qur'an Utsmani; latihan ayat huruf mad dan kesalahan umum huruf mad disusun untuk aplikasi karena tidak ada di modul.
- Total materi tahsin = 31 huruf + 1 materi ghunnah.
- Koreksi AI mengubah rekaman menjadi teks lalu mencocokkannya per kata dengan teks ayat. Ia menandai kata yang terlewat atau tidak terdengar jelas; ia belum mengukur panjang mad, dengung, atau pantulan.
- Teks mushaf, terjemahan, dan arti per kata dari api.quran.com; tafsir Kemenag dari equran.id; murottal dari everyayah.com. Asbabun nuzul belum tersedia.
- Pembayaran masih simulasi; harga paket dan kode voucher `QIRAAPRO` adalah contoh.
- Kelas Video berisi silabus; berkas video belum ada.
- Belum ada PWA/offline dan belum ada kamus terjemahan antarmuka (i18n).
