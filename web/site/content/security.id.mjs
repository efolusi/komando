// The Indonesian copy of the security page: the same blocks and layout as security.en.mjs, in its own words, with the
// same correction of the fourth check (Touch ID only on a Mac). Every claim is from sgnd/komando at the release the home
// page names.

export const meta = {
  title: 'Keamanan · Komando',
  description: 'Cara komando membiarkan agen AI membantu tanpa memegang kuncinya: brankas tersegel, SSH pascakuantum, pembaruan bertanda tangan, log audit berantai, dan batasannya dengan kata-kata sederhana.',
};

export const hero = {
  label: 'Keamanan',
  title: 'Dibuat agar agen bisa membantu tanpa memegang kuncinya',
  lede: 'Setiap klaim di halaman ini berasal dari panduan keamanan dan kode sumber komando sendiri, yang terbuka untuk dibaca siapa pun.',
};

export const facts = [
  ['key', 'Brankas tersegel', 'Kata sandi, kunci, dan token disegel dengan AES-256-GCM. Kuncinya ada di keychain sistem operasi Anda. Yang ditampilkan hanya namanya.'],
  ['shield-check', 'SSH pascakuantum', 'SSH lebih memilih pertukaran kunci hibrida <code>mlkem768x25519-sha256</code>. Kalau kunci host server berubah, komando tidak mau tersambung.'],
  ['badge-check', 'Pembaruan bertanda tangan', 'Setiap rilis menandatangani <code>checksums.txt</code>-nya dengan Ed25519, dan installer memeriksa tanda tangannya.'],
  ['eye-off', 'Tidak ada data tentang Anda yang dikirim', 'Tanpa statistik pemakaian, tanpa laporan crash. Paling sering sekali sehari komando menanyakan tag rilis terbaru ke GitHub, dan Anda bisa mematikannya.'],
  ['file-text', 'Log audit berantai', 'Setiap catatan membawa hash catatan sebelumnya. <code>komando audit check</code> menemukan catatan yang diubah, ditambahkan, atau dihapus.'],
  ['code', 'Sumber terbuka', 'Baris perintahnya berlisensi AGPL-3.0. Setiap pemeriksaan keamanan bisa dibaca, diuji, dan dibangun dari kode sumbernya.'],
];

export const checks = {
  title: 'Empat pemeriksaan sebelum ada yang berubah',
  lede: 'Berlaku untuk Anda, skrip Anda, dan agen Anda, masing-masing dengan caranya sendiri.',
  items: [
    ['Hanya membaca kecuali Anda bilang lain', 'Query database dan perintah cache hanya membaca sampai Anda menambahkan --write. --dry-run tidak mengubah apa pun.'],
    ['Perintah berbahaya dihentikan', 'rm -rf /, reboot, atau DROP TABLE menunggu sampai seseorang mengizinkannya, dan Anda mengetik nama yang akan dihapus.'],
    ['Target yang dilindungi bertanya dulu', 'Setiap perubahan di server atau koneksi yang dilindungi perlu persetujuan. Satu target yang dilindungi menghentikan seluruh perintah sebelum apa pun berjalan.'],
    ['Seseorang mengizinkannya sekali', '--yes dari agen membuka jendela komando di layar Anda. Anda mengklik Izinkan sekali, lalu di Mac mengonfirmasi dengan Touch ID.'],
  ],
};

export const limits = {
  title: 'Batasannya, dengan kata-kata sederhana',
  lede: 'Halaman keamanan yang tidak menyebut batasan belum menceritakan semuanya.',
  items: [
    'Brankas tidak tersegel dari program lain yang berjalan sebagai pengguna Anda, termasuk shell milik agen Anda.',
    'Menyembunyikan nilai di keluaran server adalah upaya terbaik: nilai yang dikirim dalam bentuk lain bisa lolos.',
    'Penjaga agen memeriksa perintah yang dijalankan agen. Penjaga itu bukan sandbox.',
    'Pencocokan teks bisa melewatkan path yang disusun dari variabel; jendela persetujuan tetap menunjukkan perintahnya utuh.',
  ],
  report: { title: 'Menemukan celah?', body: 'Laporkan secara pribadi, seperti yang dijelaskan SECURITY.md. Mohon jangan membuka issue publik.', action: 'Baca SECURITY.md' },
};
