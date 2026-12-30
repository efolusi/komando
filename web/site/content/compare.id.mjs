// The Indonesian copy of the compare page: the same blocks and layout as compare.en.mjs, in its own words. Commands
// stay as they are.

export const meta = {
  title: 'Perbandingan · Komando',
  description: 'Komando dibandingkan dengan cara manual: pekerjaan DevOps yang sama, satu alat untuk tiap target atau satu gerbang aman, dengan perintah yang sebenarnya.',
};

export const hero = {
  label: 'Perbandingan',
  title: 'Komando dibandingkan dengan cara manual',
  lede: 'Kebanyakan tim menjangkau sistemnya dengan satu alat untuk tiap jenis target dan satu folder kata sandi. Inilah pekerjaan yang sama, satu per satu, dengan perintah yang sebenarnya.',
};

export const versus = {
  byHand: { title: 'Manual, satu alat untuk tiap target', points: [
    'ssh, psql, mysql, redis-cli, kubectl, CLI cloud, dan klien VPN, masing-masing dengan login sendiri',
    'Kata sandi di file, riwayat shell, dan variabel lingkungan yang bisa dibaca agen',
    'Agen yang punya shell bisa mengubah produksi tanpa bertanya',
    'Yang terjadi tersebar di banyak log, atau tidak tercatat sama sekali',
  ] },
  withKomando: { title: 'Dengan Komando, satu gerbang', points: [
    'Satu file dengan klien SSH, database, dan VPN sendiri; setiap target dengan satu nama',
    'Kata sandi tersegel di brankas; tidak ada perintah Komando yang menunjukkannya kepada agen',
    'Target yang dilindungi menunggu persetujuan Anda di jendela di layar Anda',
    'Satu log audit, setiap catatan terantai ke catatan sebelumnya',
  ] },
};

export const jobs = {
  title: 'Pekerjaan demi pekerjaan',
  lede: 'Kolom kiri adalah cara pekerjaan itu sering dilakukan hari ini. Kolom kanan adalah perintah Komando dari dokumentasinya.',
  caption: 'Pekerjaan yang sama secara manual dan dengan Komando',
  head: ['Pekerjaan', 'Manual', 'Dengan Komando'],
  // the one other tool the docs have a page for
  switchFrom: { text: 'Pindah dari Termius? Satu halaman dokumentasi memindahkan host, kata sandi, dan key-nya ke Komando:', link: 'Pindah dari Termius' },
  rows: [
    ['Menjalankan perintah di server', '`ssh ubuntu@203.0.113.10 uptime`', '`komando host ssh exec web1 -- uptime`'],
    ['Query database', '`psql -h … -U … -c "select count(*) from users"` dengan kata sandi di variabel lingkungan', '`komando database postgres query prod-db "select count(*) from users"`; hanya membaca kecuali Anda menambahkan `--write`'],
    ['Membaca key cache', '`redis-cli -h … -a … GET session:42`', '`komando cache redis raw prod-redis -- GET session:42`'],
    ['Melihat daftar pod', '`kubectl --context prod get pods -A`', '`komando cluster kubernetes raw prod-k8s -- get pods -A`'],
    ['Melihat isi bucket', 'CLI cloud dengan key di file kredensial', '`komando storage s3 object list backups`'],
    ['Menjangkau jaringan privat', 'Klien VPN terpisah, dinyalakan manual', '`komando vpn wireguard start office`'],
    ['Meminta bantuan agen AI', 'Beri agen shell dan berharap', '`komando agent skill install`; perubahan yang dilindungi bertanya kepada Anda dulu'],
    ['Melihat apa yang sudah dilakukan', 'Riwayat shell di tiap mesin', '`komando audit list --since 2h`'],
  ],
};

export const notFor = {
  title: 'Kapan Komando bukan alat yang tepat',
  lede: 'Dikatakan terus terang supaya Anda tidak membuang waktu.',
  items: [
    ['globe', 'Anda butuh konsol web', 'Komando tidak punya aplikasi web. Komando berjalan di komputer dan ponsel Anda sendiri.'],
    ['users', 'Tim Anda harus berbagi akses hari ini', 'Brankas bersama dan persetujuan tim segera hadir. Hari ini setiap orang memegang miliknya sendiri.'],
    ['shield', 'Anda butuh sandbox untuk agen', 'Penjaga Komando memeriksa perintah agen. Penjaga itu bukan sandbox untuk semua yang dijalankan agen.'],
  ],
};
