// The Indonesian copy of the home page and the shell. build.mjs renders it to id/index.html and _shell/id/. Same
// fields as home.en.mjs; the release and the install script's sha256 are the English file's, so set_release.py writes
// them once. Product names, commands, flags and file names stay as they are. Words follow the skill bahasa-indonesia
// (EYD V, its glossary: Unduh, brankas) and the sibling pages: "baris perintah", "sumber terbuka". komando's own
// window words are its Indonesian catalogue (internal/cli/approval_words_id.go at the release).

export { release, installSha } from './home.en.mjs';

export const meta = {
  lang: 'id',
  title: 'Komando · ruang kerja DevOps untuk Anda dan agen AI Anda',
  description: 'Agen AI Anda menjalankan perintahnya, Anda yang memberi izin. Satu gerbang aman untuk setiap server, database, cache, antrean, bucket, cluster, dan VPN. Baris perintahnya gratis dan sumber terbuka.',
  ogDescription: 'Agen AI Anda menjalankan perintahnya, Anda yang memberi izin. Target yang dilindungi bertanya dulu, kata sandi tersegel di brankas, dan setiap perintah tercatat.',
};

export const shell = {
  brandLabel: 'Beranda Komando',
  skip: 'Langsung ke konten',
  // label adalah nama lengkap (link di footer), short kode yang tampil di tombol bahasa pada header
  switch: { hrefLang: 'en', label: 'English', short: 'EN', ariaLabel: 'Read this page in English' },
  nav: [
    { id: 'product', label: 'Produk', page: '' },
    { id: 'pricing', label: 'Harga', page: 'pricing/' },
    { id: 'compare', label: 'Perbandingan', page: 'compare/' },
    { id: 'security', label: 'Keamanan', page: 'security/' },
    { id: 'docs', label: 'Dokumentasi', page: 'docs/' },
  ],
  install: 'Instal komando',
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
        { label: 'Laporkan celah', href: 'https://github.com/sgnd/komando/blob/main/SECURITY.md' },
      ] },
      { heading: 'Dokumentasi', links: [
        { label: 'Mulai', page: 'docs/cli/getting-started/' },
        { label: 'Baris perintah', page: 'docs/cli/' },
        { label: 'Aplikasi', page: 'docs/desktop/' },
        { label: 'Untuk agen AI', page: 'docs/cli/agent-skill/' },
      ] },
      { heading: 'Proyek', links: [
        { label: 'Kode sumber di GitHub', href: 'https://github.com/sgnd/komando' },
        { label: 'Rilis', href: 'https://github.com/sgnd/komando/releases' },
        { label: 'Lisensi', href: 'https://github.com/sgnd/komando/blob/main/LICENSE' },
      ] },
    ],
    // {year} dihitung oleh build.mjs. Ketiga link-nya milik efolusi.com dan baru tampil setelah halaman draf dinyalakan.
    rights: '© {year} PT Efolusi Dunia Teknologi. Hak cipta dilindungi.',
    legal: [
      { label: 'Ketentuan platform', href: 'https://efolusi.com/id/terms' },
      { label: 'Pemberitahuan privasi', href: 'https://efolusi.com/id/privacy' },
      { label: 'Status', href: 'https://stats.uptimerobot.com/SrVLCmD6V7' },
    ],
    trademarks: 'Nama produk dan logo adalah merek dagang pemiliknya.',
  },
};

// Halaman tidak ditemukan (baris W43, W68): judul, satu kalimat, satu link ke beranda (404.html Meridian).
export const notFound = {
  title: 'Halaman tidak ditemukan',
  sub: 'Tautannya mungkin sudah usang, atau halamannya berganti nama. Kembali ke beranda.',
  home: 'Kembali ke beranda',
};

export const common = {
  copy: 'Salin',
  copyInstall: 'Salin perintah instal',
  pause: 'Jeda gerakan',
  play: 'Putar gerakan',
  ready: 'Tersedia sekarang',
  sample: 'Harga contoh, belum final',
};

// What each drawing shows, read out by a screen reader (one sentence each).
export const drawings = {
  suite: 'Satu mesin komando di tengah, terhubung ke baris perintah di laptop, yang sudah bisa dipakai hari ini, dan dengan garis putus-putus ke aplikasi di layar desktop, ponsel, dan server sinkronisasi, yang segera hadir.',
  reach: 'komando di tengah delapan petak, satu untuk setiap jenis target yang dijangkaunya: server, database, cache, antrean, storage, cluster, registry, dan VPN.',
  safe: 'Sebuah laptop yang garisnya berhenti sebelum brankas terkunci: agen tidak pernah mencapai nilai yang disimpan dan hanya melihat namanya.',
  record: 'Lima catatan berderet, masing-masing tersemat ke catatan sebelumnya: sebuah rantai yang sambungannya putus bila satu catatan diubah.',
  install: 'Sebuah laptop yang terhubung ke paket berperisai: installer memeriksa tanda tangan rilis sebelum komando masuk ke komputer.',
};

export const hero = {
  title: 'Agen AI Anda menjalankan perintahnya. Anda yang memberi izin.',
  sub: 'komando adalah ruang kerja DevOps untuk Anda dan agen AI Anda. Setiap server, database, cache, antrean, bucket, cluster, dan VPN ada di balik satu gerbang aman, dan perubahan pada target yang dilindungi menunggu persetujuan Anda.',
  primary: 'Unduh komando',
  secondary: 'Lihat sesi nyata',
  installLabel: 'Perintah instal',
  stageLabel: 'Claude Code meminta izin untuk memulai ulang nginx di web1. komando membuka jendelanya sendiri di layar Anda: Jalankan perintah di web1, Tolak atau Izinkan sekali.',
  bubble: { author: 'Claude Code', text: 'nginx di web1 tidak merespons. Anda sudah setuju, jadi saya mulai ulang.' },
  command: 'komando host ssh exec web1 --yes -- systemctl restart nginx',
  window: { panel: 'komando minta persetujuan Anda', title: 'Jalankan perintah di web1', askedBy: 'Diminta oleh Claude Code', status: 'Status: Dilindungi', deny: 'Tolak', allow: 'Izinkan sekali' },
  chips: [['web1', 'protected'], ['prod-db', 'postgres'], ['prod-k8s', 'kubernetes'], ['prod-redis', 'redis'], ['office', 'wireguard'], ['backups', 's3']],
  audit: 'Tercatat: siapa yang meminta, siapa yang mengizinkan, apa yang berjalan',
  facts: [
    ['shield-check', 'Baris perintah siap dipakai hari ini'],
    ['monitor', 'macOS, Linux, dan Windows'],
    ['message-square', 'Claude Code, Codex, Cursor, Gemini CLI'],
    ['github', 'Gratis dan sumber terbuka, AGPL-3.0'],
  ],
};

export const works = {
  title: 'Bekerja dengan yang sudah Anda jalankan',
  logos: [['postgresql', 'PostgreSQL'], ['mysql', 'MySQL'], ['mongodb', 'MongoDB'], ['clickhouse', 'ClickHouse'], ['snowflake', 'Snowflake'], ['redis', 'Redis'], ['apachekafka', 'Kafka'], ['rabbitmq', 'RabbitMQ'], ['natsdotio', 'NATS'], ['kubernetes', 'Kubernetes'], ['docker', 'Docker Swarm'], ['wireguard', 'WireGuard'], ['openvpn', 'OpenVPN'], ['tailscale', 'Tailscale']],
  more: 'Juga Oracle, SQL Server, BigQuery, memcached, Amazon S3 dan SQS, Google Cloud Storage dan Pub/Sub, Azure Blob, AnyConnect, dan GlobalProtect.',
};

export const oneCommand = {
  titleHtml: 'Baris perintah komando menggabungkan sesi SSH, klien database, <span class="nw">redis-cli</span>, konsol storage, kubectl, dan VPN dalam satu perintah.',
  ledeHtml: 'Agen AI Anda mendapat jangkauan yang sama, dan tidak ada perintah komando yang menunjukkan <strong>satu kata sandi pun</strong> kepadanya.',
  swapLabel: 'Alat yang Anda pakai sekarang dan baris komando yang mengerjakan hal yang sama',
  swap: [
    ['ssh', 'komando host ssh exec web-1 -- uptime'],
    ['psql', 'komando database postgres query prod-db "select count(*) from users"'],
    ['redis-cli', 'komando cache redis raw prod-redis -- GET session:42'],
    ['aws s3 ls', 'komando storage s3 object list backups 2026/'],
    ['kubectl', 'komando cluster kubernetes raw prod-k8s -- get pods'],
    ['wg-quick', 'komando vpn wireguard start office'],
  ],
  agentsHtml: 'Agen AI yang langsung dikenali komando. Untuk agen lain, setel <code>KOMANDO_AGENT=1</code>.',
  agents: [
    ['claude-code', 'Claude Code'],
    ['openai', 'Codex'],
    ['cursor', 'Cursor'],
    ['gemini', 'Gemini CLI'],
  ],
};

export const suite = {
  title: 'Satu ruang kerja DevOps, di setiap layar',
  lede: 'Baris perintah adalah mesinnya. Aplikasi, sinkronisasi, dan tim berjalan di mesin yang sama dengan aturan keamanan yang sama.',
  cli: {
    title: 'Baris perintah komando',
    body: 'Satu berkas untuk macOS, Linux, dan Windows, dengan klien SSH, database, dan VPN sendiri di dalamnya.',
    host: 'Tiga perintah pertama',
    lines: ['komando test web1', 'komando database postgres query prod-db "select now()"', 'komando agent skill install'],
    points: [
      'Query hanya membaca sampai Anda menambahkan <code>--write</code>; perintah berbahaya dihentikan',
      'Kata sandi tersegel di brankas yang tidak pernah ditunjukkan perintah komando kepada agen',
      'Teks untuk Anda, JSON untuk agen Anda, catatan untuk semuanya',
    ],
    primary: 'Unduh baris perintah',
    secondary: 'Baca dokumentasi',
  },
  items: [
    ['laptop', 'Aplikasi untuk Mac, iPhone, dan iPad', 'Tab terminal, berkas, dan seluruh inventaris Anda, dijalankan oleh mesin yang sama.'],
    ['smartphone', 'Setujui dari ponsel', 'Agen Anda meminta, ponsel Anda menunjukkan perintahnya, Anda mengizinkannya sekali.'],
    ['refresh-cw', 'Sinkronisasi antarperangkat', 'Terenkripsi ujung ke ujung. Server hanya menyimpan yang tidak bisa dibacanya.'],
    ['users', 'Tim', 'Brankas bersama dengan tingkat akses, dan persetujuan oleh orang kedua.'],
    ['message-square', 'Asisten AI bawaan', 'Tanyakan tentang server dengan kata-kata Anda sendiri, di dalam aplikasi.'],
  ],
};

export const session = {
  title: 'Satu perubahan di server yang dilindungi, dari awal sampai akhir',
  lede: 'Terminal agen dengan jawaban komando sendiri. Jendela komando muncul di layar Anda, bukan di layar agen.',
  host: 'Claude Code',
  lines: [
    { type: 'cmd', text: 'komando host ssh exec web1 -o json -- systemctl restart nginx' },
    { type: 'out', text: '{ "ok": false,' },
    { type: 'danger', text: '"error": { "code": "PROTECTED_TARGET",' },
    { type: 'out', text: '"message": "this changes protected server: web1",' },
    { type: 'out', text: '"hint": "check with --dry-run, ask the user; once they agree, run it again with --yes (komando then asks them in a window on their screen)" } }' },
    { type: 'cmd', text: 'echo $?' },
    { type: 'out', text: '6' },
    { type: 'info', text: 'Claude Code bertanya kepada Anda di obrolan. Anda setuju.' },
    { type: 'cmd', text: 'komando host ssh exec web1 --yes -- systemctl restart nginx' },
    { type: 'info', text: 'Di layar Anda: Izinkan sekali (di Mac, lalu Touch ID).' },
    { type: 'cmd', text: 'komando host ssh exec web1 -- systemctl is-active nginx' },
    { type: 'success', text: 'active' },
  ],
  stepsLabel: 'Empat langkahnya',
  steps: [
    ['message-square', 'Agen mencoba', 'web1 dilindungi, jadi komando menghentikan restart, keluar dengan kode 6, dan menjelaskan langkah berikutnya.'],
    ['user', 'Agen bertanya kepada Anda', 'Di obrolan. Agen menambahkan --yes hanya setelah Anda setuju.'],
    ['fingerprint', 'Anda mengizinkannya sekali', 'Jendela komando sendiri di layar Anda, dan di Mac Touch ID sesudahnya. Tolak, dan tidak ada yang berjalan.'],
    ['file-text', 'Semuanya tercatat', 'Siapa yang meminta, siapa yang mengizinkan, apa yang berjalan. komando audit check menemukan catatan yang diubah.'],
  ],
};

export const callers = {
  title: 'Siapa yang menjalankan perintah menentukan siapa yang ditanya',
  lede: 'Perintah yang sama, tiga pemanggil. komando membedakan ketiganya dan tidak pernah membiarkan agen menjawab untuk Anda.',
  cards: [
    { icon: 'user', title: 'Anda, di terminal', body: 'komando bertanya dulu. Jawaban bawaannya Tidak.', host: 'Terminal Anda',
      lines: [{ type: 'cmd', text: 'komando host ssh exec web1 -- systemctl restart nginx' }, { type: 'question', text: 'web1 (protected): about to run `komando host ssh exec web1 -- systemctl restart nginx`, which can change it. Continue? [y/N]' }] },
    { icon: 'code', title: 'Skrip atau job CI', body: 'Tidak ada pertanyaan. Perintah berhenti dengan kode keluar 6 dan sebuah kode kesalahan. Job CI tidak pernah dianggap orang.', host: 'Job CI',
      lines: [{ type: 'cmd', text: 'komando host ssh exec web1 -- systemctl restart nginx' }, { type: 'danger', text: 'PROTECTED_TARGET  exit 6' }] },
    { icon: 'message-square', title: 'Agen AI Anda', body: 'Tidak pernah ditanya di terminalnya sendiri. Dengan --yes, jendela komando terbuka di layar Anda.', host: 'Terminal agen',
      lines: [{ type: 'cmd', text: 'komando host ssh exec web1 --yes -- systemctl restart nginx' }, { type: 'info', text: 'komando minta persetujuan Anda: Tolak atau Izinkan sekali' }] },
  ],
};

export const kinds = {
  title: 'Delapan jenis target, satu cara menamainya',
  lede: 'Tambahkan target sekali. Anda, skrip Anda, dan agen Anda menjangkaunya dengan namanya.',
  rows: [
    ['server', 'Server', [], 'SSH, dengan sesi yang tetap hidup saat koneksi terputus'],
    ['database', 'Database', ['postgresql', 'mysql', 'mongodb', 'clickhouse', 'snowflake'], 'Oracle, SQL Server, BigQuery'],
    ['zap', 'Cache', ['redis'], 'Valkey, memcached'],
    ['layers', 'Antrean', ['apachekafka', 'rabbitmq', 'natsdotio'], 'SQS, Pub/Sub'],
    ['hard-drive', 'Storage', [], 'S3, Google Cloud Storage, Azure Blob, SFTP, SMB, FTP'],
    ['network', 'Cluster', ['kubernetes', 'docker'], 'Kubernetes, Docker Swarm'],
    ['package', 'Registry', [], 'Registry kontainer'],
    ['lock', 'VPN', ['wireguard', 'openvpn', 'tailscale'], 'AnyConnect, GlobalProtect, IPsec'],
  ],
};

export const vault = {
  title: 'Kata sandi tetap di brankas, jauh dari agen Anda',
  lede: 'Agen bekerja dengan nama. komando mengambil nilainya, memakainya, dan menjauhkannya dari apa yang dibaca agen.',
  chip: 'Hanya nama yang ditampilkan',
  points: [
    ['key', 'Tersegel dengan AES-256-GCM, kuncinya di keychain sistem operasi Anda', false],
    ['eye-off', 'Tidak ada perintah komando yang menunjukkan nilainya kepada agen', false],
    ['triangle-alert', 'Tidak tersegel dari program lain yang berjalan sebagai pengguna Anda', true],
  ],
};

export const record = {
  title: 'Catatan yang ketahuan saat seseorang mengubahnya',
  lede: 'Setiap perintah masuk ke log audit: siapa yang menjalankannya, agen yang mana, di mana, dan hasilnya.',
  chip: 'Setiap catatan membawa hash catatan sebelumnya',
  host: 'Pemeriksaan audit',
  lines: [{ type: 'cmd', text: 'komando audit check' }, { type: 'danger', text: 'AUDIT_TAMPERED  exit 1' }, { type: 'out', text: 'the audit log chain is broken at line …' }],
};

export const plans = {
  title: 'Gratis untuk Anda, berbayar untuk tim',
  lede: 'Keamanan tidak pernah jadi tambahan berbayar.',
  plans: [
    { name: 'Gratis', price: '$0', per: '', note: 'Baris perintah hari ini, aplikasinya saat dirilis.', ready: true,
      points: ['Setiap jenis target', 'Brankas, persetujuan, log audit', 'Skill agen untuk agen AI Anda'], action: 'Unduh', page: 'download/' },
    { name: 'Pro', pop: true, price: '$9', per: 'per bulan, contoh', note: 'Untuk satu orang di beberapa perangkat.', ready: false,
      points: ['Semua yang ada di Gratis', 'Sinkronisasi antarperangkat', 'Setujui dari ponsel, asisten AI'], action: 'Lihat Pro', page: 'pricing/' },
    { name: 'Tim', price: '$15', per: 'per pengguna per bulan, contoh', note: 'Untuk tim yang berbagi server.', ready: false,
      points: ['Semua yang ada di Pro', 'Brankas bersama dengan tingkat akses', 'Persetujuan oleh orang kedua'], action: 'Lihat Tim', page: 'pricing/' },
  ],
  compare: 'Bandingkan semua paket',
};

export const faq = {
  title: 'Pertanyaan yang pertama kali diajukan',
  lede: 'Jawabannya diambil dari README komando dan panduan keamanannya.',
  items: [
    ['Bisakah agen saya melihat kata sandi saya?', 'Tidak ada perintah komando yang menunjukkan kata sandi kepada agen, dan nilai di keluaran server disembunyikan sebaik yang bisa dilakukan komando. Brankas tidak tersegel dari program lain yang berjalan sebagai pengguna Anda, termasuk shell milik agen.'],
    ['Agen apa saja yang didukung?', '<code>komando agent skill install</code> mengajari Claude Code, Codex, Cursor, dan Gemini CLI memakai komando. Untuk agen lain, setel <code>KOMANDO_AGENT=1</code> di lingkungan tempat agen itu menjalankan perintah.'],
    ['Apakah komando mengirim data tentang saya?', 'Tidak. komando tidak punya statistik pemakaian dan laporan crash. Paling sering sekali sehari komando menanyakan tag rilis terbaru ke GitHub, dan <code>komando config set update_notice off</code> menghentikannya.'],
    ['Berapa biayanya?', 'Baris perintahnya gratis dan sumber terbuka dengan lisensi AGPL-3.0. Aplikasinya akan gratis untuk satu orang. Sinkronisasi, persetujuan dari ponsel, asisten AI, dan tim adalah paket berbayar yang segera hadir.'],
    ['Bagaimana kalau kunci host server berubah?', 'komando menolak tersambung dan menyebutkan alasannya (<code>HOSTKEY_MISMATCH</code>). Pada sambungan pertama, komando menunjukkan sidik jari kuncinya.'],
  ],
};

export const install = {
  title: 'Instal komando di macOS, Linux, atau Windows',
  copy: 'Salin perintah',
  ledeHtml: 'Satu baris memasang rilis <a href="https://github.com/sgnd/komando/releases/tag/{release}" data-release>{release}</a>. Lalu jalankan <code>komando version</code> untuk memeriksanya. Datang dari v0.17? Baca dulu <a href="docs/shared/install/#update-to-v0180">Update ke v0.18.0</a>: perpindahan ke format store yang baru diawali dengan dry run. Kode sumbernya ada di <a href="https://github.com/sgnd/komando">GitHub</a>.',
  unix: {
    title: 'macOS, Linux, dan Windows',
    body: 'Buka terminal dan jalankan baris ini. Di Windows, unduh komando_windows_amd64.zip (atau _arm64.zip) dari rilisnya dan taruh komando.exe di folder yang ada di PATH, atau jalankan baris ini di dalam WSL.',
    checkHtml: '<b>Periksa dulu.</b> Unduh skripnya, baca, lalu jalankan. sha256-nya adalah',
    signed: 'Installer memeriksa bahwa rilisnya ditandatangani dengan kunci proyek komando (pemeriksaan yang sama dengan <code>komando update</code>) dan tidak memasang apa pun kalau tidak cocok.',
  },
  go: {
    title: 'Dengan Go 1.27.5 atau yang lebih baru',
    body: 'Kalau Go sudah terpasang, baris ini membangun komando dari kode sumbernya.',
  },
};

export const closing = {
  title: 'Mulai dengan baris perintah yang gratis',
  primary: 'Unduh komando',
  secondary: 'Baca dokumentasi',
};
