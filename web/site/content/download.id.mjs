// The Indonesian copy of the download page. Same fields as download.en.mjs; commands and file names stay as they are.

export const meta = {
  title: 'Unduh · Komando',
  description: 'Instal baris perintah komando dengan satu baris di macOS dan Linux, atau dari zip rilisnya di Windows. Aplikasi untuk Mac, iPhone, dan iPad segera hadir.',
};

export const hero = {
  label: 'Unduh',
  title: 'Instal komando dengan satu baris',
  lede: 'Satu berkas dengan klien SSH, database, dan VPN sendiri. Installer berhenti kalau rilisnya tidak ditandatangani dengan kunci proyek.',
};

export const unix = {
  title: 'macOS dan Linux',
  body: 'Buka terminal dan tempel:',
  label: 'Perintah instal untuk macOS dan Linux',
  checkHtml: 'Lalu periksa: <code>komando version</code>',
};

export const windows = {
  title: 'Windows',
  bodyHtml: 'Unduh <code>komando_windows_amd64.zip</code> (atau <code>_arm64.zip</code>) dari halaman Rilis dan taruh <code>komando.exe</code> di folder yang ada di <code>PATH</code>. Atau jalankan baris di atas di dalam WSL.',
  action: 'Buka halaman Rilis',
};

export const releaseLabel = 'Rilis';

export const steps = {
  title: 'Tiga langkah pertama Anda',
  items: [
    ['Tambahkan server', 'Jalankan <code>komando host ssh add</code>. komando menanyakan satu hal per baris dan menunjukkan perintah yang dibuatnya.'],
    ['Uji servernya', 'Jalankan <code>komando test web1</code> untuk memastikan komando bisa menjangkau dan login ke server itu.'],
    ['Berikan ke agen Anda', 'Jalankan <code>komando agent skill install</code>, mulai ulang agennya, lalu bertanya dengan kata-kata Anda sendiri.'],
  ],
};

export const apps = {
  title: 'Aplikasinya',
  lede: 'Mesin yang sama dan aturan keamanan yang sama, dengan jendela, tab, dan sentuhan.',
  items: [
    ['laptop', 'Mac', 'Tab terminal, berkas, browser melalui VPN Anda, dan seluruh inventaris Anda.'],
    ['smartphone', 'iPhone dan iPad', 'Jangkau server saat bepergian dan setujui permintaan agen Anda.'],
    ['monitor', 'Windows dan Linux', 'Aplikasi desktop untuk dua sistem lain tempat baris perintah berjalan.'],
  ],
  watchHtml: 'Untuk tahu kapan aplikasinya dirilis, pantau <a href="https://github.com/sgnd/komando/releases">rilis di GitHub</a>.',
};
