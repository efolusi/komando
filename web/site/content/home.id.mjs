// The Indonesian copy of the home page and the shell. build.mjs renders it to id/index.html and _shell/id/. Same
// fields and the same layout as home.en.mjs, in its own words; the release is the English file's, so set_release.py
// writes it once. Product names, commands, flags and file names stay as they are. Words follow the skill
// bahasa-indonesia (EYD V, its glossary: Unduh, brankas, Kesalahan) and the sibling pages: "command line", "sumber
// terbuka". komando's own window words are its Indonesian catalogue (internal/cli/approval_words_id.go at the release).

import { release } from './home.en.mjs';

export { release };

import { CONTACT, NEW_ISSUE, RELEASES } from './contact.mjs';

export const meta = {
  lang: 'id',
  title: 'Komando · ruang kerja DevOps untuk Anda dan agen AI Anda',
  description: 'Satu gerbang aman untuk setiap server, database, cache, queue, bucket, cluster, dan VPN. Agen AI bekerja; perubahan yang dilindungi menunggu persetujuan Anda.',
  ogDescription: 'Agen AI Anda menjalankan perintahnya, Anda yang memberi izin. Target yang dilindungi bertanya dulu, kata sandi tersegel di brankas, dan setiap perintah tercatat.',
};

export const shell = {
  brandLabel: 'Beranda Komando',
  skip: 'Lewati ke konten',
  navLabel: 'Utama',
  menu: 'Buka menu',
  menuClose: 'Tutup menu',
  download: 'Unduh',
  switch: { hrefLang: 'en', code: 'EN', label: 'English' },
  nav: [
    { id: 'product', label: 'Produk', page: '' },
    { id: 'pricing', label: 'Harga', page: 'pricing/' },
    { id: 'compare', label: 'Perbandingan', page: 'compare/' },
    { id: 'docs', label: 'Dokumentasi', page: 'docs/' },
  ],
  footer: {
    tagline: 'Ruang kerja DevOps untuk Anda dan agen AI Anda. Setiap server, database, dan cluster di balik satu gerbang aman.',
    columns: [
      { heading: 'Produk', links: [
        { label: 'Ikhtisar', page: '' },
        { label: 'Harga', page: 'pricing/' },
        { label: 'Perbandingan', page: 'compare/' },
        { label: 'Unduh', page: 'download/' },
      ] },
      { heading: 'Kepercayaan', links: [
        { label: 'Keamanan', page: 'security/' },
        { label: 'Batasan', page: 'security/#limits' },
        { label: 'Laporkan celah', page: 'https://github.com/sgnd/komando/blob/main/SECURITY.md' },
      ] },
      { heading: 'Dokumentasi', links: [
        { label: 'Mulai', page: 'docs/cli/getting-started/' },
        { label: 'Panduan fitur', page: 'docs/#guides' },
        { label: 'Untuk agen AI', page: 'docs/#agents' },
      ] },
      { heading: 'Proyek', links: [
        { label: 'Kode sumber di GitHub', page: 'https://github.com/sgnd/komando' },
        { label: 'Rilis', page: RELEASES },
        { label: 'Laporkan masalah', page: NEW_ISSUE },
        { label: CONTACT, page: `mailto:${CONTACT}` },
        { label: 'Lisensi', page: 'https://github.com/sgnd/komando/blob/main/LICENSE' },
      ] },
    ],
    rights: '© {year} PT Efolusi Dunia Teknologi. Command line Komando adalah perangkat lunak bebas dengan lisensi AGPL-3.0.',
    legal: [
      { label: 'Ketentuan platform', href: 'https://efolusi.com/id/terms' },
      { label: 'Pemberitahuan privasi', href: 'https://efolusi.com/id/privacy' },
      { label: 'Status', href: 'https://stats.uptimerobot.com/SrVLCmD6V7' },
    ],
    star: 'Bintangi di GitHub',
    starLabel: 'Komando di GitHub',
  },
};

// Halaman tidak ditemukan: judul, satu kalimat, satu link ke beranda (404.html Meridian).
export const notFound = {
  title: 'Halaman tidak ditemukan',
  sub: 'Tautannya mungkin sudah usang, atau halamannya berganti nama. Kembali ke beranda.',
  home: 'Kembali ke beranda',
};

export const common = {
  copy: 'Salin',
  copied: 'Tersalin',
  copiedStatus: 'Perintah instal tersalin.',
  commandCopied: 'Perintah tersalin: komando host ssh exec web1 --yes -- systemctl restart nginx.',
  copiedLine: 'Tersalin: {line}.',
  blockedStatus: 'Browser memblokir clipboard. Perintahnya sudah terpilih: tekan Cmd-C atau Ctrl-C.',
  copyInstall: 'Salin perintah instal',
  ready: 'Tersedia sekarang',
  soon: 'Segera hadir',
};

export const drawings = {
  hero: 'Agen AI Anda meminta izin memulai ulang nginx di web1; Komando menahannya di gerbang sampai Anda mengklik Izinkan sekali di layar Anda sendiri, lalu mencatat siapa yang meminta dan siapa yang mengizinkan.',
  suite: 'Satu mesin Komando di tengah, terhubung ke command line di laptop, yang sudah bisa dipakai hari ini, dan dengan garis putus-putus ke aplikasi di layar desktop, ponsel, dan server sinkronisasi, yang segera hadir.',
  reach: 'Komando di tengah delapan petak: server, database, cache, queue, storage, cluster, registry, dan VPN.',
  safe: 'Sebuah laptop yang terhubung ke kartu berisi nama di depan brankas terkunci: agen hanya melihat namanya, tidak pernah melihat nilai yang disimpan.',
  record: 'Lima catatan berderet, masing-masing tersemat ke catatan sebelumnya: sebuah rantai yang sambungannya putus bila satu catatan diubah.',
  install: 'Sebuah laptop yang terhubung ke paket berperisai: installer memeriksa tanda tangan rilis sebelum Komando masuk ke komputer.',
};

export const hero = {
  title: 'Agen AI Anda menjalankan perintahnya. Anda yang memberi izin.',
  sub: 'Komando adalah ruang kerja DevOps untuk Anda dan agen AI Anda. Setiap server, database, cache, queue, bucket, cluster, dan VPN ada di balik satu gerbang aman, dan perubahan yang dilindungi menunggu Anda.',
  primary: 'Unduh Komando',
  secondary: 'Tonton sesi nyata',
  installShort: 'curl -fsSL …/sgnd/komando/main/install.sh | sh',
  bubble: { author: 'Claude Code', text: 'nginx di web1 tidak merespons. Anda sudah setuju, jadi saya mulai ulang.' },
  command: 'komando host ssh exec web1 --yes -- systemctl restart nginx',
  window: { label: 'Jendela persetujuan Komando: Jalankan perintah di web1, Tolak atau Izinkan sekali', panel: 'komando minta persetujuan Anda', title: 'Jalankan perintah di web1', askedBy: 'Diminta oleh Claude Code', status: 'Status: Dilindungi', deny: 'Tolak', allow: 'Izinkan sekali' },
  chips: [['web1', 'protected'], ['prod-db', 'postgres'], ['prod-k8s', 'kubernetes'], ['prod-redis', 'redis'], ['office', 'wireguard'], ['backups', 's3']],
  chipsLabel: 'Target pada gambar',
  audit: 'Tercatat: siapa yang meminta, siapa yang mengizinkan, apa yang berjalan',
  factsHtml: [
    ['shield-check', `Siap produksi: CLI <span data-release>${release}</span>`],
    ['monitor', 'macOS, Linux, dan Windows'],
    ['message-square', 'Claude Code, Codex, Cursor, Gemini CLI'],
    ['github', 'Gratis dan sumber terbuka, AGPL-3.0'],
  ],
};

export const works = {
  title: 'Bekerja dengan yang sudah Anda jalankan',
  logos: ['postgresql', 'mongodb', 'clickhouse', 'snowflake', 'redis', 'apachekafka', 'rabbitmq', 'natsdotio', 'kubernetes', 'docker', 'wireguard', 'openvpn', 'tailscale'],
  more: 'Juga MySQL, Oracle, SQL Server, BigQuery, Memcached, Amazon S3 dan SQS, Google Cloud Storage dan Pub/Sub, Azure Blob, Cisco AnyConnect, dan GlobalProtect.',
};

export const suite = {
  title: 'Satu ruang kerja DevOps, di setiap layar',
  lede: 'Command line adalah mesinnya dan sudah siap hari ini. Aplikasi, sinkronisasi, dan tim berjalan di mesin yang sama dengan aturan keamanan yang sama.',
  cli: {
    title: 'Command line Komando',
    body: 'Satu file untuk macOS, Linux, dan Windows, dengan klien SSH, database, dan VPN sendiri di dalamnya.',
    lines: ['komando test web1', 'komando database postgres query prod-db "select now()"', 'komando agent skill install'],
    points: [
      'Hanya membaca kecuali Anda bilang lain; perintah berbahaya dihentikan',
      'Kata sandi tersegel di brankas yang tidak bisa dibaca agen Anda lewat Komando',
      'Teks untuk Anda, JSON untuk agen Anda, catatan untuk semuanya',
    ],
    primary: 'Unduh CLI',
    secondary: 'Baca dokumentasi',
  },
  items: [
    ['laptop', 'Aplikasi untuk Mac, iPhone, dan iPad', 'Tab terminal, file, dan seluruh inventaris Anda, dijalankan oleh mesin yang sama.'],
    ['smartphone', 'Setujui dari ponsel', 'Agen Anda meminta; ponsel Anda menunjukkan perintahnya; Anda mengizinkannya sekali.'],
    ['refresh-cw', 'Sinkronisasi antarperangkat', 'Terenkripsi ujung ke ujung. Server hanya menyimpan yang tidak bisa dibacanya.'],
    ['users', 'Tim', 'Brankas bersama dengan peran, persetujuan tim, dan kit pemulihan.'],
    ['message-square', 'Asisten AI bawaan', 'Tanyakan tentang server dengan kata-kata Anda sendiri, di dalam aplikasi.'],
  ],
};

export const session = {
  title: 'Satu perubahan di server yang dilindungi, dari awal sampai akhir',
  lede: 'Terminal agen dengan pesan Komando sendiri. Jendelanya, dan di Mac pemeriksaan Touch ID, muncul di layar Anda, bukan di layar agen.',
  tab: 'Claude Code',
  asks: 'Claude Code bertanya kepada Anda di obrolan. Anda setuju.',
  screen: 'Di layar Anda: Izinkan sekali, lalu di Mac Touch ID.',
  stepsLabel: 'Empat langkahnya',
  step: 'Langkah',
  steps: [
    ['message-square', 'Agen mencoba', 'web1 dilindungi, jadi Komando menghentikan restart, keluar dengan kode 6, dan menjelaskan langkah berikutnya.'],
    ['user', 'Agen bertanya kepada Anda', 'Di obrolan. Agen menambahkan `--yes` hanya setelah Anda setuju.'],
    ['fingerprint', 'Anda mengizinkannya sekali', 'Jendela Komando sendiri di layar Anda, lalu di Mac Touch ID. Tolak, dan tidak ada yang berjalan.'],
    ['file-text', 'Semuanya tercatat', 'Siapa yang meminta, siapa yang mengizinkan, apa yang berjalan. `komando audit check` menemukan catatan yang diubah.'],
  ],
};

export const callers = {
  title: 'Siapa yang menjalankan perintah menentukan siapa yang ditanya',
  lede: 'Perintah yang sama, tiga pemanggil. Komando membedakan ketiganya dan tidak pernah membiarkan agen menjawab untuk Anda.',
  cards: [
    ['user', 'Anda, di terminal', 'Komando bertanya dulu. Jawaban bawaannya Tidak.', 'web1 (protected): about to run `komando host ssh exec web1 -- systemctl restart nginx`, which can change it. Continue? [y/N]'],
    ['code', 'Skrip atau job CI', 'Tidak ada pertanyaan. Berhenti dengan kode keluar 6 dan kode error. Job CI bukan orang.', '  "ok": false,\n  "error": {\n    "code":\u00a0"PROTECTED_TARGET",\n    …'],
    ['message-square', 'Agen AI Anda', 'Tidak ditanya di terminalnya. Dengan `--yes`, jendela terbuka di layar Anda.', 'Jalankan perintah di web1\nDiminta oleh Claude Code\nPerintah: systemctl restart nginx\n[\u00a0Tolak\u00a0]  [\u00a0Izinkan\u00a0sekali\u00a0]'],
  ],
};

export const kinds = {
  title: 'Setiap target, satu cara menamainya',
  lede: 'Tambahkan target sekali. Anda, skrip Anda, dan agen Anda menjangkaunya dengan namanya.',
  rows: [
    ['server', 'Server', 'docs/cli/servers/', [':SSH', ':WinRM'], false],
    ['database', 'Database', 'docs/cli/databases/', ['postgresql', 'mongodb', 'clickhouse'], true],
    ['zap', 'Cache', 'docs/cli/caches/', [':Redis', ':Memcached', ':Valkey'], true],
    ['layers', 'Queue', 'docs/cli/queues/', ['apachekafka', 'rabbitmq', 'natsdotio'], true],
    ['hard-drive', 'Storage', 'docs/cli/storage/', [':S3', ':GCS', ':Azure Blob'], true],
    ['network', 'Cluster', 'docs/cli/cluster/', ['kubernetes', 'docker:Docker Swarm'], false],
    ['package', 'Registry', 'docs/cli/registry/', [':Docker Hub', ':GHCR', ':Harbor'], true],
    ['lock', 'VPN', 'docs/cli/vpn/', ['wireguard', 'openvpn', 'tailscale'], true],
    ['globe', 'Situs', 'docs/cli/sites/', [':Halaman internal lewat bastion atau VPN'], false],
    ['key-round', 'Credential store', 'docs/cli/servers/#passwords-from-your-password-manager', [':AWS Secrets Manager', ':HashiCorp Vault'], true, true],
  ],
  more: 'dan lainnya',
};

export const vault = {
  title: 'Kata sandi tetap di brankas, jauh dari agen Anda',
  lede: 'Agen bekerja dengan nama. Komando mengambil nilainya, memakainya, dan menjauhkannya dari apa yang dibaca agen.',
  chip: 'Hanya nama yang ditampilkan',
  points: [
    ['key', 'Tersegel dengan AES-256-GCM, kuncinya di keychain sistem operasi Anda', false],
    ['eye-off', 'Tidak ada perintah Komando yang menunjukkan nilainya kepada agen', false],
    ['triangle-alert', 'Tidak tersegel dari program lain yang berjalan sebagai pengguna Anda', true],
  ],
  // the Security page left the header's links (one header for every product site); it keeps this link and the footer's
  more: 'Cara Komando menjaga keamanan Anda',
};

export const record = {
  title: 'Catatan yang ketahuan saat seseorang mengubahnya',
  lede: 'Setiap perintah masuk ke log audit: siapa yang menjalankannya, agen yang mana, di mana, dan hasilnya.',
  chip: 'Setiap catatan membawa hash catatan sebelumnya',
};

export const plans = {
  title: 'Gratis untuk Anda, berbayar untuk tim',
  lede: 'Keamanan tidak pernah jadi tambahan berbayar.',
  plans: [
    { name: 'Gratis', price: '$0', per: '', note: 'Command line hari ini, aplikasinya saat dirilis.', ready: true,
      points: ['Setiap jenis target', 'Brankas, persetujuan, log audit', 'Skill agen untuk agen AI Anda'], action: 'Unduh', page: 'download/' },
    { name: 'Pro', pop: true, price: '$9', per: 'per bulan', note: 'Untuk satu orang di beberapa perangkat.', ready: false,
      points: ['Semua yang ada di Gratis', 'Sinkronisasi antarperangkat', 'Setujui dari ponsel, asisten AI'], action: 'Lihat Pro', page: 'pricing/' },
    { name: 'Tim', price: '$15', per: 'per pengguna per bulan', note: 'Untuk tim yang berbagi server.', ready: false,
      points: ['Semua yang ada di Pro', 'Brankas bersama dengan peran', 'Persetujuan tim, kit pemulihan'], action: 'Lihat Tim', page: 'pricing/' },
  ],
  compare: 'Bandingkan semua paket',
};

export const faq = {
  title: 'Pertanyaan yang pertama kali diajukan',
  lede: 'Jawabannya diambil dari README dan panduan keamanan.',
  // the words of the lede that link their source
  sources: [['README', 'https://github.com/sgnd/komando#readme'], ['panduan keamanan', 'docs/shared/safety/']],
  items: [
    ['Apa itu Komando?', 'Komando adalah command line DevOps yang gratis dan sumber terbuka, untuk pekerjaan yang Anda lakukan bersama agen AI Anda. Server, database, cache, queue, bucket, cluster, dan VPN Anda ada di balik satu gerbang aman: kata sandi tetap di brankasnya, dan perubahan pada target yang Anda lindungi menunggu persetujuan Anda.'],
    ['Bisakah agen saya melihat kata sandi saya?', 'Tidak ada perintah Komando yang menunjukkan kata sandi kepada agen, dan nilai di keluaran server disembunyikan sebaik yang bisa dilakukan Komando. Brankas tidak tersegel dari program lain yang berjalan sebagai pengguna Anda.'],
    ['Agen apa saja yang didukung?', '<code>komando agent skill install</code> mengajari Claude Code, Codex, Cursor, dan Gemini CLI memakai Komando. Untuk agen lain, setel <code>KOMANDO_AGENT=1</code> di lingkungan tempat agen itu menjalankan perintah.'],
    ['Apakah Komando mengirim data tentang saya?', 'Tidak. Komando tidak punya statistik pemakaian dan laporan crash. Paling sering sekali sehari Komando menanyakan tag rilis terbaru ke GitHub, dan <code>komando config set update_notice off</code> menghentikannya.'],
    ['Berapa biayanya?', 'Command line-nya gratis dan sumber terbuka dengan lisensi AGPL-3.0. Aplikasinya akan gratis untuk satu orang. Sinkronisasi, persetujuan dari ponsel, asisten AI, dan tim adalah paket berbayar yang segera hadir.'],
    ['Di sistem apa saja Komando berjalan?', 'Command line-nya berjalan di macOS, Linux, dan Windows. Di macOS dan Linux, satu baris memasangnya; di Windows, ambil zip dari halaman rilis. Aplikasi Komando untuk desktop, tablet, dan ponsel segera hadir.'],
    ['Bagaimana kalau host key server berubah?', 'Komando menolak tersambung dan menyebutkan alasannya (<code>HOSTKEY_MISMATCH</code>). Pada sambungan pertama, Komando menunjukkan sidik jari key-nya.'],
  ],
};

export const closing = {
  title: 'Mulai dengan command line yang gratis',
  primary: 'Unduh Komando',
  secondary: 'Baca dokumentasi',
};
