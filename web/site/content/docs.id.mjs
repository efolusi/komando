// The Indonesian copy of the docs home: the same blocks as docs.en.mjs, in Indonesian. Commands stay as they are.

export const meta = {
  title: 'Dokumentasi · Komando',
  description: 'Semua yang dikerjakan Komando, langkah demi langkah: lima menit pertama, panduan untuk agen AI, dan satu halaman untuk setiap jenis pekerjaan.',
};

export const hero = {
  label: 'Dokumentasi',
  title: 'Semua yang dikerjakan Komando, langkah demi langkah',
  lede: 'Mulai dengan lima menit, lalu temukan tugas apa pun di panduan fitur. Setiap halaman menyebut perintahnya dengan tepat.',
  search: 'Cari tugas, target, atau perintah di dokumentasi',
  searchLabel: 'Cari di dokumentasi',
  results: 'Halaman dokumentasi',
  hint: 'Ketik tugas, target, atau perintah. Ada {n} halaman.',
  found: '{n} halaman cocok.',
  found1: 'Satu halaman cocok.',
  noMatch: 'Tidak ada halaman yang cocok dengan “{q}”. Coba satu kata seperti database atau VPN, atau buka panduan fitur di bawah.',
  guide: 'Buka panduan fitur',
};

export const start = {
  title: 'Lima menit pertama Anda',
  steps: [
    ['Lihat apa yang dikerjakan Komando', 'Di terminal, Komando membuka menu dengan enam grup.', 'komando'],
    ['Tambahkan server', 'Komando bertanya satu hal per baris, lalu menunjukkan perintahnya.', 'komando host ssh add web1 ubuntu@203.0.113.10 --protected'],
    ['Uji dan lihat-lihat', 'Bisakah Komando menjangkaunya, dan server apa ini?', 'komando test web1'],
    ['Berikan ke agen AI Anda', 'Mulai ulang agennya, lalu tanyakan: kenapa web1 lambat?', 'komando agent skill install'],
  ],
  more: 'Lihat di bawah',
};

export const agents = {
  title: 'Untuk agen AI',
  lede: 'Skill-nya mengajari agen-agen ini memakai Komando.',
  names: ['Claude Code', 'Codex', 'Cursor', 'Gemini CLI'],
  chipsLabel: 'Agen yang diajari skill',
  other: 'Agen lain: setel ini di lingkungan tempat agen itu menjalankan perintah.',
  env: 'KOMANDO_AGENT=1',
  action: 'Baca AGENTS.md',
  page: 'https://github.com/sgnd/komando/blob/main/AGENTS.md',
};

export const guides = {
  title: 'Panduan fitur',
  lede: 'Satu halaman untuk setiap jenis pekerjaan.',
  open: 'Buka',
  topics: [
    ['server', 'Server', 'Jalankan perintah, sesi, file, dan tunnel.', 'docs/cli/servers/'],
    ['database', 'Database', 'Query, backup, dan restore.', 'docs/cli/databases/'],
    ['zap', 'Cache dan antrean', 'Baca key, intip topik dan pesan.', 'docs/cli/caches/'],
    ['hard-drive', 'Storage', 'Bucket dan server file.', 'docs/cli/storage/'],
    ['network', 'Cluster dan registry', 'Kubernetes, Docker Swarm, image OCI.', 'docs/cli/cluster/'],
    ['lock', 'VPN', 'Jangkau yang ada di balik jaringan privat.', 'docs/cli/vpn/'],
    ['key', 'Rahasia', 'Brankas, kunci, dan referensi kata sandi.', 'docs/shared/secrets/'],
    ['shield-check', 'Keamanan', 'Target yang dilindungi, persetujuan, log audit.', 'docs/shared/safety/'],
  ],
};
