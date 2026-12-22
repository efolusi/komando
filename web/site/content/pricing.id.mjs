// The Indonesian copy of the pricing page. Same fields as pricing.en.mjs; the sample amounts stay in US dollars, as
// the English page shows them (no rupiah amount is set yet).

export const meta = {
  title: 'Harga · Komando',
  description: 'Baris perintah, setiap pemeriksaan keamanan, dan setiap jenis target gratis. Paket berbayar menambahkan sinkronisasi, persetujuan dari ponsel, asisten AI, dan tim. Harga contoh.',
};

export const hero = {
  label: 'Harga',
  title: 'Gratis dijalankan. Bayar saat tim Anda bertambah.',
  lede: 'Baris perintah, setiap pemeriksaan keamanan, dan setiap jenis target gratis. Paket berbayar menambahkan sinkronisasi, persetujuan dari ponsel, asisten AI, dan tim.',
  noteHtml: '<b>Harga contoh.</b> Angka di halaman ini menunjukkan bentuk paketnya. Harga finalnya ditetapkan sebelum paket berbayar dibuka.',
};

export const plans = [
  { name: 'Gratis', price: '$0', per: 'Untuk pemakaian apa pun, di rumah atau di kantor', ready: true, action: 'Unduh', href: 'download/', icon: 'download',
    points: ['Baris perintah di macOS, Linux, dan Windows', 'Kedelapan jenis target', 'Brankas tersegel, persetujuan, log audit', 'Skill agen untuk Claude Code, Codex, Cursor, Gemini CLI'],
    soon: ['Aplikasi untuk Mac, iPhone, dan iPad, untuk satu orang'] },
  { name: 'Pro', pop: true, price: '$9', per: 'Per bulan. Harga contoh', ready: false, action: 'Dapatkan kabar', href: '#notify', icon: 'bell',
    points: ['Semua yang ada di Gratis', 'Sinkronisasi antarperangkat, terenkripsi ujung ke ujung', 'Kit pemulihan untuk brankas yang disinkronkan', 'Setujui dari ponsel', 'Asisten AI bawaan'] },
  { name: 'Tim', price: '$15', per: 'Per pengguna per bulan. Harga contoh', ready: false, action: 'Dapatkan kabar', href: '#notify', icon: 'bell',
    points: ['Semua yang ada di Pro', 'Brankas bersama dengan tingkat akses', 'Persetujuan oleh orang kedua'] },
  { name: 'Lisensi komersial', price: 'Tanyakan', per: 'Untuk produk sumber tertutup', ready: null, action: 'Baca lisensinya', href: 'https://github.com/sgnd/komando/blob/main/COMMERCIAL_LICENSE.md', icon: 'file-text',
    points: ['Pasang komando di produk yang tidak Anda buka kodenya', 'Untuk perusahaan yang kebijakannya tidak mengizinkan perangkat lunak AGPL', 'Kode yang sama, pemeriksaan keamanan yang sama'] },
];

export const table = {
  title: 'Bandingkan paketnya',
  lede: 'Keamanan ada di setiap paket. Paket berbeda di perangkat, orang, dan asisten.',
  caption: 'Isi setiap paket',
  head: ['Fitur', 'Gratis', 'Pro', 'Tim'],
  yes: 'Ya',
  no: 'Tidak',
  groups: [
    ['Menjangkau dan menjalankan', [
      ['Server, database, cache, antrean, storage, cluster, registry, VPN', 'yes', 'yes', 'yes'],
      ['Teks untuk orang, JSON untuk agen', 'yes', 'yes', 'yes'],
      ['Aplikasi untuk Mac, iPhone, dan iPad', 'soon', 'soon', 'soon'],
    ]],
    ['Keamanan', [
      ['Target yang dilindungi, penghenti perintah berbahaya, dry run', 'yes', 'yes', 'yes'],
      ['Jendela Izinkan sekali, dengan Touch ID di Mac', 'yes', 'yes', 'yes'],
      ['Brankas tersegel, log audit dengan rantai hash', 'yes', 'yes', 'yes'],
    ]],
    ['Perangkat dan orang', [
      ['Sinkronisasi antarperangkat', 'no', 'soon', 'soon'],
      ['Setujui dari ponsel', 'no', 'soon', 'soon'],
      ['Asisten AI bawaan', 'no', 'soon', 'soon'],
      ['Brankas bersama, tingkat akses, persetujuan oleh orang kedua', 'no', 'no', 'soon'],
    ]],
  ],
};

export const questions = {
  title: 'Pertanyaan soal harga',
  items: [
    ['Apakah baris perintahnya gratis untuk kerja?', 'Ya, untuk pemakaian apa pun, di rumah atau di kantor, dengan lisensi AGPL-3.0.'],
    ['Apakah fitur keamanan pernah berbayar?', 'Tidak. Setiap pemeriksaan keamanan tetap ada di baris perintah yang gratis.'],
    ['Apakah aplikasinya berbayar?', 'Aplikasinya gratis untuk satu orang. Sinkronisasi, persetujuan dari ponsel, asisten, dan tim adalah bagian yang berbayar.'],
    ['Bagaimana saya tahu saat Pro dibuka?', 'Pantau rilis repositorinya di GitHub. Tidak ada yang perlu didaftarkan.'],
  ],
  watch: 'Pantau rilis di GitHub',
};
