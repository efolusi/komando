// The Indonesian copy of the pricing page: the same blocks and layout as pricing.en.mjs (the approved design of round
// 4), in its own words.

import { CONTACT, NEW_ISSUE, RELEASES } from './contact.mjs';

export const meta = {
  title: 'Harga · Komando',
  description: 'Command line Komando gratis dan sumber terbuka. Pro (sinkronisasi, persetujuan dari ponsel, asisten AI) dan Tim (brankas bersama) segera hadir.',
};

export const hero = {
  label: 'Harga',
  title: 'Gratis dijalankan. Bayar saat tim Anda bertambah.',
  lede: 'Command line, setiap pemeriksaan keamanan, dan setiap target gratis. Paket menambahkan sinkronisasi, persetujuan dari ponsel, asisten AI, dan tim.',
  noteHtml: '<b class="ink">Pro dan Tim segera hadir.</b> Pantau rilisnya di GitHub untuk tahu hari paketnya dibuka. Paket Gratis sudah bisa Anda pakai hari ini.',
};

export const plans = [
  { name: 'Gratis', price: '$0', per: 'Untuk satu orang, selamanya', ready: true, action: 'Unduh', href: 'download/',
    points: ['Command line di macOS, Linux, dan Windows', 'Semua jenis target', 'Brankas tersegel, persetujuan, log audit', 'Skill agen untuk Claude Code, Codex, Cursor, Gemini CLI', 'Aplikasi untuk Mac, iPhone, dan iPad saat dirilis'] },
  { name: 'Pro', pop: true, price: '$9', per: 'Per bulan', ready: false, action: 'Pantau rilis', href: RELEASES, icon: 'bell',
    points: ['Semua yang ada di Gratis', 'Sinkronisasi antarperangkat, terenkripsi ujung ke ujung', 'Setujui dari ponsel', 'Asisten AI bawaan'] },
  { name: 'Tim', price: '$15', per: 'Per pengguna per bulan', ready: false, action: 'Pantau rilis', href: RELEASES, icon: 'bell',
    points: ['Semua yang ada di Pro', 'Brankas bersama dengan tingkat akses', 'Persetujuan tim dan aturan dua orang', 'Kit pemulihan, dua dari beberapa orang'] },
  { name: 'Lisensi komersial', price: 'Hubungi kami', per: 'Untuk produk sumber tertutup', ready: null, contact: CONTACT, action: 'Baca lisensinya', href: 'https://github.com/sgnd/komando/blob/main/COMMERCIAL_LICENSE.md',
    points: ['Pasang Komando di produk yang tidak Anda buka kodenya', 'Untuk perusahaan yang tidak bisa memakai perangkat lunak AGPL', 'Kode yang sama, pemeriksaan keamanan yang sama'] },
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
      ['Brankas bersama, peran, persetujuan tim', 'no', 'no', 'soon'],
    ]],
  ],
};

export const questions = {
  title: 'Pertanyaan soal harga',
  items: [
    ['Apakah command line-nya gratis untuk kerja?', 'Ya, untuk keperluan apa pun, di rumah atau di kantor, dengan lisensi AGPL-3.0.'],
    ['Apakah fitur keamanan pernah berbayar?', 'Tidak. Setiap pemeriksaan keamanan tetap ada di command line yang gratis.'],
    ['Apakah aplikasinya berbayar?', 'Aplikasinya gratis untuk satu orang. Sinkronisasi, asisten, dan tim adalah bagian yang berbayar.'],
    ['Bagaimana saya tahu saat Pro dibuka?', 'Pantau rilis repositorinya di GitHub. Tidak ada yang perlu didaftarkan.'],
  ],
};
