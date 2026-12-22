// The Indonesian copy of the security page. Same fields as security.en.mjs.

export const meta = {
  title: 'Keamanan · Komando',
  description: 'Cara komando membiarkan agen AI membantu tanpa memegang kuncinya: brankas tersegel, SSH pascakuantum, rilis bertanda tangan, log audit berantai, dan batasannya dengan kata-kata sederhana.',
};

export const hero = {
  label: 'Keamanan',
  title: 'Dibuat agar agen bisa membantu tanpa memegang kuncinya',
  lede: 'Setiap klaim di halaman ini berasal dari panduan keamanan dan kode sumber komando sendiri, yang terbuka untuk dibaca siapa pun.',
};

export const facts = [
  ['key', 'Brankas tersegel', 'Kata sandi dan kunci disegel dengan AES-256-GCM, dengan kuncinya di keychain sistem operasi Anda. Yang ditampilkan hanya namanya.'],
  ['shield-check', 'SSH pascakuantum', 'SSH lebih dulu meminta pertukaran kunci hibrida <code>mlkem768x25519-sha256</code>. Kalau kunci host server berubah, komando tidak tersambung.'],
  ['badge-check', 'Rilis bertanda tangan', 'Setiap rilis menandatangani <code>checksums.txt</code>-nya dengan Ed25519, dan installer memeriksa tanda tangannya sebelum memasang.'],
  ['eye-off', 'Tidak ada data tentang Anda yang dikirim', 'Tanpa statistik pemakaian, tanpa laporan crash. Paling sering sekali sehari komando menanyakan tag rilis terbaru ke GitHub, dan Anda bisa mematikannya.'],
  ['file-text', 'Log audit berantai', 'Setiap catatan membawa hash catatan sebelumnya. <code>komando audit check</code> menemukan catatan yang diubah, ditambahkan, atau dihapus.'],
  ['code', 'Sumber terbuka', 'Baris perintahnya berlisensi AGPL-3.0. Setiap pemeriksaan keamanan bisa dibaca, diuji, dan dibangun dari kode sumbernya.'],
];

export const checks = {
  title: 'Empat pemeriksaan sebelum ada yang berubah',
  lede: 'Berlaku untuk Anda, skrip Anda, dan agen Anda, masing-masing dengan caranya sendiri.',
  items: [
    ['Hanya membaca sampai Anda bilang lain', 'Query database, perintah Redis, dan perintah Kubernetes hanya membaca sampai Anda menambahkan `--write`. `--dry-run` menunjukkan apa yang akan berjalan tanpa mengubah apa pun.'],
    ['Perintah berbahaya dihentikan', 'Aturan menghentikan `rm -rf /var/lib`, `reboot`, atau `DROP DATABASE` sebelum berjalan. Di terminal, Anda mengetik nama yang akan dihapus; skrip menambahkan `--allow-dangerous`.'],
    ['Target yang dilindungi bertanya dulu', 'Perubahan di server, koneksi, atau VPN yang dilindungi perlu persetujuan. Skrip yang tidak membawanya berhenti dengan kode keluar 6.'],
    ['Seseorang mengizinkannya sekali', '`--yes` dari agen membuka jendela komando di layar Anda dengan perintah lengkapnya. Di Mac, Izinkan sekali baru berlaku setelah Touch ID, Apple Watch, atau kata sandi login Anda.'],
  ],
};

export const limits = {
  title: 'Batasannya, dengan kata-kata sederhana',
  lede: 'Halaman keamanan yang tidak menyebut batasan belum menceritakan semuanya.',
  items: [
    'Brankas tidak tersegel dari program lain yang berjalan sebagai pengguna Anda, termasuk shell milik agen Anda.',
    'Menyembunyikan nilai di keluaran server adalah upaya terbaik: nilai yang dikirim dalam bentuk lain bisa lolos.',
    'Penjaga menghentikan kekeliruan dan prompt injection. Penjaga tidak menghentikan program yang sengaja menyembunyikan dirinya, dan bukan sandbox.',
    'Aturan perintah berbahaya membaca perintah sebagai teks. Baris yang ditulis sehingga tidak terbaca aturan mana pun tidak dihentikan.',
  ],
  report: { title: 'Menemukan celah?', body: 'Laporkan secara pribadi, seperti yang dijelaskan SECURITY.md. Mohon jangan membuka issue publik.', action: 'Baca SECURITY.md' },
};
