// The Indonesian copy of the compare page. Same fields as compare.en.mjs; commands stay as they are.

export const meta = {
  title: 'Perbandingan · Komando',
  description: 'komando dibandingkan dengan cara manual: pekerjaan DevOps yang sama, satu alat untuk tiap target atau satu gerbang aman, dengan perintah yang sebenarnya.',
};

export const hero = {
  label: 'Perbandingan',
  title: 'komando dibandingkan dengan cara manual',
  lede: 'Banyak tim menjangkau sistemnya dengan satu alat untuk tiap jenis target dan satu folder kata sandi. Inilah pekerjaan yang sama, satu per satu, dengan perintah yang sebenarnya.',
};

export const versus = {
  byHand: { title: 'Manual, satu alat untuk tiap target', points: [
    'ssh, psql, mysql, redis-cli, kubectl, CLI cloud, dan klien VPN, masing-masing dengan login sendiri',
    'Kata sandi di berkas, riwayat shell, dan variabel lingkungan yang bisa dibaca agen',
    'Agen yang punya shell bisa mengubah produksi tanpa bertanya',
    'Yang terjadi tersebar di banyak log, atau tidak tercatat sama sekali',
  ] },
  withKomando: { title: 'Dengan komando, satu gerbang', points: [
    'Satu berkas dengan klien SSH, database, dan VPN sendiri; setiap target dengan satu nama',
    'Kata sandi tersegel di brankas; tidak ada perintah komando yang menunjukkannya kepada agen',
    'Perubahan pada target yang dilindungi menunggu persetujuan Anda, di jendela di layar Anda',
    'Satu log audit, setiap catatan terantai ke catatan sebelumnya',
  ] },
};

export const jobs = {
  title: 'Pekerjaan demi pekerjaan',
  lede: 'Kolom tengah adalah cara pekerjaan itu sering dilakukan hari ini. Kolom kanan adalah perintah komando dari dokumentasinya.',
  caption: 'Pekerjaan yang sama secara manual dan dengan komando',
  head: ['Pekerjaan', 'Manual', 'Dengan komando'],
  rows: [
    ['Menjalankan perintah di server', '`ssh ubuntu@203.0.113.10 uptime`', '`komando host ssh exec web1 -- uptime`'],
    ['Query database', '`psql -h … -U … -c "select count(*) from users"`, dengan kata sandi di variabel lingkungan', '`komando database postgres query prod-db "select count(*) from users"`, yang hanya membaca sampai Anda menambahkan `--write`'],
    ['Membaca kunci cache', '`redis-cli -h … -a … GET session:42`', '`komando cache redis raw prod-redis -- GET session:42`'],
    ['Melihat daftar pod', '`kubectl --context prod get pods -A`', '`komando cluster kubernetes raw prod-k8s -- get pods -A`'],
    ['Melihat isi bucket', 'CLI cloud dengan kunci di berkas kredensial', '`komando storage s3 object list backups`'],
    ['Menjangkau jaringan privat', 'Klien VPN terpisah, dinyalakan manual', '`komando vpn wireguard start office`'],
    ['Meminta bantuan agen AI', 'Beri agen shell dan berharap', '`komando agent skill install`; perubahan pada target yang dilindungi bertanya kepada Anda dulu'],
    ['Melihat apa yang sudah dilakukan', 'Riwayat shell di tiap mesin', '`komando audit list --since 2h`'],
  ],
};

export const notFor = {
  title: 'Kapan komando bukan alat yang tepat',
  lede: 'Dikatakan terus terang supaya Anda tidak membuang waktu.',
  items: [
    ['globe', 'Anda butuh konsol web', 'komando tidak punya aplikasi web. komando berjalan di komputer Anda sendiri, dan aplikasi untuk Mac, iPhone, dan iPad segera hadir.'],
    ['users', 'Tim Anda harus berbagi akses hari ini', 'Brankas bersama dan persetujuan oleh orang kedua segera hadir. Hari ini setiap orang memegang brankasnya sendiri.'],
    ['shield', 'Anda butuh sandbox untuk agen', 'Penjaga komando memeriksa perintah yang dijalankan agen. Penjaga itu bukan sandbox untuk semua yang dilakukan agen.'],
  ],
};
