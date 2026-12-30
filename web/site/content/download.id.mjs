// The Indonesian copy of the download page: the same blocks and layout as download.en.mjs, in its own words. Commands
// and file names stay as they are.

export const meta = {
  title: 'Unduh · Komando',
  description: 'Instal command line Komando dengan satu baris di macOS dan Linux, atau dari zip rilisnya di Windows. Aplikasinya segera hadir.',
};

export const hero = {
  label: 'Unduh',
  title: 'Instal Komando dengan satu baris',
  lede: 'Satu file dengan klien SSH, database, dan VPN sendiri. Installer berhenti kalau rilisnya tidak ditandatangani dengan kunci proyek.',
};

export const unix = {
  title: 'macOS dan Linux',
  body: 'Buka terminal dan tempel:',
  checkHtml: 'Lalu periksa: <span class="mono ink">komando version</span>',
};

export const windows = {
  title: 'Windows',
  bodyHtml: 'Unduh <span class="mono ink">komando_windows_amd64.zip</span> (atau <span class="mono ink">komando_windows_arm64.zip</span> di komputer ARM) dan <span class="mono ink">checksums.txt</span> dari halaman Rilis. Buka PowerShell di folder tempat unduhan itu dan jalankan <span class="mono ink">Get-FileHash .\\komando_windows_amd64.zip</span> (zip arm64 di komputer ARM). Hasilnya harus sama dengan SHA-256 zip itu di checksums.txt; PowerShell mencetak huruf kapital dan checksums.txt huruf kecil, dan besar kecil huruf tidak berpengaruh. Jika berbeda, hapus zip-nya. Lalu ekstrak zip-nya, taruh komando.exe di sebuah folder, tambahkan folder itu ke Path lewat "Edit environment variables for your account", dan jalankan <span class="mono ink">komando version</span> di terminal baru.',
  action: 'Buka halaman Rilis',
};

export const steps = {
  title: 'Tiga langkah pertama Anda',
  items: [
    ['Tambahkan server', 'Jalankan <span class="mono ink">komando host ssh add</span>. Komando menanyakan satu hal per baris dan menunjukkan perintah yang dibuatnya.'],
    ['Uji servernya', 'Jalankan <span class="mono ink">komando test web1</span> untuk memastikan Komando bisa menjangkau dan login ke server itu.'],
    ['Berikan ke agen Anda', 'Jalankan <span class="mono ink">komando agent skill install</span>, mulai ulang agennya, lalu bertanya dengan kata-kata Anda sendiri.'],
  ],
};

export const apps = {
  title: 'Aplikasinya',
  lede: 'Mesin yang sama dan aturan keamanan yang sama, dengan jendela, tab, dan sentuhan.',
  items: [
    ['laptop', 'Mac', 'Tab terminal, file, browser melalui VPN Anda, dan seluruh inventaris Anda.'],
    ['smartphone', 'iPhone dan iPad', 'Jangkau server saat bepergian dan setujui permintaan agen Anda.'],
    ['monitor', 'Windows dan Linux', 'Aplikasi desktop untuk dua sistem lain tempat command line berjalan.'],
  ],
  watchHtml: 'Untuk tahu kapan aplikasinya dirilis, pantau rilis repositorinya di GitHub.',
};
