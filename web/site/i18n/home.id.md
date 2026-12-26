# Home, Indonesian

The Indonesian copy of `index.html`, in its order. Each block names the English element it replaces. Product names (Komando, Komando), commands, flags and file names stay as they are.

## Head

- title: Komando, command line DevOps untuk Anda dan agen AI Anda
- description: Server, database, cache, storage, dan VPN dalam satu inventaris, dan yang Anda lindungi bertanya dulu. Gratis dan open source.

## Navigation

- Skip to content: Langsung ke konten
- Product: Produk
- Command line: Command line
- Inventory, "One list for every service": Inventaris, "Satu daftar untuk semua layanan"
- Safety, "Targets you protect ask first": Keamanan, "Target yang Anda lindungi bertanya dulu"
- Install, "macOS, Linux and Windows": Instal, "macOS, Linux, dan Windows"
- Komando apps: Aplikasi Komando
- Agent, "Runs Komando, asks first": Agen, "Menjalankan Komando, bertanya dulu"
- Editions, "Free, with an upgrade later": Edisi, "Gratis, dengan upgrade nanti"
- User guide, "How to use Komando, one page per task": Panduan, "Cara memakai Komando, satu halaman per tugas"
- Safety / Agent / Editions / Guide / Docs: Keamanan / Agen / Edisi / Panduan / Dokumentasi
- Install Komando: Instal Komando
- Latest Komando release: v0.19.0: Rilis Komando terbaru: v0.19.0

## Hero

- h1: Command line DevOps untuk Anda dan agen AI Anda
- lede: Server, database, cache, storage, dan VPN dalam satu inventaris, dan yang Anda lindungi bertanya dulu sebelum ada perubahan. Command line-nya, Komando, gratis dan open source. Aplikasi Komando (K besar) untuk Mac, iPhone, dan iPad yang menjalankannya juga gratis. Aplikasinya sudah dibuat dan sedang diuji.
- button: Baca panduan

## One command (statement)

- h2: Command line Komando menggabungkan sesi SSH, klien database, redis-cli, dan lainnya dalam satu perintah.
- line: Agen AI Anda mendapat jangkauan yang sama, dan tidak ada perintah Komando yang menunjukkan satu kata sandi pun kepadanya.
- note (English: "AI agents Komando recognises by itself. For any other agent, set KOMANDO_AGENT=1", printed under the list of agents): Komando mengenali agen AI di atas dengan sendirinya. Untuk agen lain, setel KOMANDO_AGENT=1.

## Inventory

- h2: Satu inventaris untuk semua server dan layanan
- p: Tambahkan target sekali, lalu panggil dengan namanya. Server, database, cache, storage, cluster, registry, dan VPN ada dalam satu daftar yang dibaca oleh Anda, skrip Anda, dan agen Anda.
- link: Lihat cara kerja rahasia dan output
- diagram labels: Anda / Skrip dan CI / Agen AI / Server / Database / Cache / Storage / Cluster / VPN

## Safety

- h2: Target yang Anda lindungi bertanya dulu
- p: Perintah berbahaya diblokir. Target produksi bisa dilindungi, jadi Komando bertanya dulu. Log audit lengkap mencatat apa yang dijalankan dan oleh siapa.
- steps: Lihat dulu / Tanya dulu / Cek catatannya
- link: Lihat apa yang gratis dan apa yang akan datang
- labels: Produksi / Staging

## Features

- h2: Komando menangani rahasia, output, dan riwayat dengan cara yang sama di setiap mesin.
- card 1, "Komando's keychain holds every secret": Keychain Komando menyimpan setiap rahasia. Kata sandi tetap di keychain terenkripsi milik Komando atau di password manager Anda sendiri. Agen yang dikenali Komando mendapat hasilnya dari Komando, bukan rahasianya. Program yang berjalan sebagai user Anda tetap bisa membaca kunci keychain itu: lihat [Batasan](docs/settings/#limits).
- card 2, "Every Komando answer as text or JSON": Setiap jawaban Komando dalam teks atau JSON. Orang membaca teks biasa. Skrip, job CI, dan agen menambahkan -o json dan mendapat jawaban yang sama sebagai data yang bisa diolah.
- card 3, "An audit log of every command": Log audit untuk setiap perintah. (command: komando audit list)
- card 4, "One Komando binary, clients built in": Satu binary Komando, klien sudah di dalamnya. Klien SSH, database, dan VPN-nya sendiri sudah terpasang, dalam satu file.

## Agent

- h2: Agen yang menjalankan Komando dan bertanya dulu
- p: Di aplikasi Mac dan iPhone, yang sedang diuji: tekan ⌘J di Mac, atau buka tab Agent di iPhone, lalu jelaskan masalahnya. Agen menjalankan Komando, menampilkan setiap perintah, dan bertanya sebelum mengubah apa pun, dengan Claude Opus 5.5 dan API key Anthropic milik Anda sendiri.
- link: Lihat apa yang dilakukan aplikasinya
- demo lines: Aplikasi di web-1 sedang menunggu prod-db. / Query 48213 sudah menahan tabel orders selama 14 menit.

## Editions

- h2: Gratis, dengan upgrade nanti
- p: Aplikasi Komando untuk Mac, iPhone, dan iPad sudah dibuat dan sedang diuji, tetapi belum ada tautan unduh dan belum ada tanggal. Aplikasinya akan gratis, sama seperti command line-nya, dan menjalankan Komando di mesin Anda sendiri, tanpa akun dan tanpa masa uji coba.
- free list: Gratis, semuanya lokal / Setiap perintah, dalam teks atau JSON / Tab terminal, klien database, port forwarding / Perbaikan sekali klik, agen, menu bar / Perbaikan, cek cepat, dan agen saat bepergian
- upgrade list: Upgrade, nanti / Sinkronisasi antar perangkat / Tim / AI bawaan, tanpa API key sendiri / Setujui perubahan dari ponsel
- note: Belum ada yang bisa dibeli. Komando akan mengabarkannya di sini saat upgrade siap.

## Install

- h2: Instal Komando di macOS, Linux, atau Windows
- p: Satu baris menginstal rilis v0.19.0. Datang dari v0.17? Baca dulu Update ke v0.18.0 di halaman instal: pemindahan ke format store baru dimulai dengan dry run.
- h3: macOS, Linux, dan Windows
- p: Buka terminal dan jalankan baris ini. Di Windows, unduh komando_windows_amd64.zip (atau _arm64.zip) dari rilisnya dan simpan komando.exe di folder yang ada di PATH, atau jalankan baris ini di dalam WSL.
- button: Salin perintah
- p (the label before the verify step): Periksa installer-nya dulu.
- p: Installer memastikan rilisnya ditandatangani dengan kunci proyek Komando, pemeriksaan yang sama dengan komando update.
- h3: Dengan Go 1.27.5 atau lebih baru
- p: Kalau Go sudah terpasang, baris ini membangun Komando dari kode sumbernya.

## Close

- h2: Sepuluh menit pertama Anda dengan Komando
- p: Instal Komando, tambahkan satu server, lalu login ke server itu. Gratis dan open source dengan lisensi AGPL-3.0; aplikasi Komando juga akan gratis.
- button: Baca halaman panduan pertama

## Footer

- line: Satu command line yang aman untuk pekerjaan DevOps.
- Command line: Inventaris / Keamanan / Instal / Dokumentasi / Kode sumber di GitHub
- Komando apps: Agen / Edisi / Panduan
