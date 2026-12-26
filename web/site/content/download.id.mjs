// The Indonesian copy of the download page: the same blocks and layout as download.en.mjs, in its own words. Commands
// and file names stay as they are.

export const meta = {
  title: 'Unduh · Komando',
  description: 'Instal baris perintah komando dengan satu baris di macOS dan Linux, atau dari zip rilisnya di Windows. Aplikasinya segera hadir.',
};

export const hero = {
  label: 'Unduh',
  title: 'Instal komando dengan satu baris',
  lede: 'Satu file dengan klien SSH, database, dan VPN sendiri. Installer berhenti kalau rilisnya tidak ditandatangani dengan kunci proyek.',
};

export const unix = {
  title: 'macOS dan Linux',
  body: 'Buka terminal dan tempel:',
  checkHtml: 'Lalu periksa: <span class="mono ink">komando version</span>',
};

export const windows = {
  title: 'Windows',
  bodyHtml: 'Unduh <span class="mono ink">komando_windows_amd64.zip</span> (atau <span class="mono ink">komando_windows_arm64.zip</span> di komputer ARM) dari halaman Rilis dan taruh komando.exe di folder yang ada di PATH.',
  action: 'Buka halaman Rilis',
};

export const steps = {
  title: 'Tiga langkah pertama Anda',
  items: [
    ['Tambahkan server', 'Jalankan <span class="mono ink">komando host ssh add</span>. komando menanyakan satu hal per baris dan menunjukkan perintah yang dibuatnya.'],
    ['Uji servernya', 'Jalankan <span class="mono ink">komando test web1</span> untuk memastikan komando bisa menjangkau dan login ke server itu.'],
    ['Berikan ke agen Anda', 'Jalankan <span class="mono ink">komando agent skill install</span>, mulai ulang agennya, lalu bertanya dengan kata-kata Anda sendiri.'],
  ],
};

export const apps = {
  title: 'Aplikasinya',
  lede: 'Mesin yang sama dan aturan keamanan yang sama, dengan jendela, tab, dan sentuhan.',
  items: [
    ['laptop', 'Mac', 'Tab terminal, file, browser melalui VPN Anda, dan seluruh inventaris Anda.'],
    ['smartphone', 'iPhone dan iPad', 'Jangkau server saat bepergian dan setujui permintaan agen Anda.'],
    ['monitor', 'Windows dan Linux', 'Aplikasi desktop untuk dua sistem lain tempat baris perintah berjalan.'],
  ],
  watchHtml: 'Untuk tahu kapan aplikasinya dirilis, pantau rilis repositorinya di GitHub.',
};
