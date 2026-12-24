# Mulai

komando adalah satu program yang dijalankan di terminal. Di halaman ini Anda menginstalnya, menambah satu server, memeriksa bahwa komando bisa login, melihat-lihat isi server itu, lalu menghubungkan agen AI.

## 1. Instal komando

Salin baris instal dari [Instal komando dalam satu baris](site:download/) di halaman unduhan, lalu tempel ke terminal (di macOS, aplikasi **Terminal**). Untuk Windows dan cara instal lain, baca [Instal, update, hapus](install.md).

Lalu periksa bahwa komando berjalan:

```bash
komando version
```

Muncul `command not found`? Installer menaruh komando di folder yang belum dicari oleh terminal. Jalankan baris `export PATH=...` yang dicetaknya, lalu tambahkan baris itu ke `~/.zshrc` (macOS) atau `~/.bashrc` (Linux) agar tetap berlaku.

## 2. Tambah server

Ketik `komando` saja dan pilih Servers, atau ketik `komando host ssh add`, lalu jawab pertanyaannya di satu layar: nama, alamat, user, port, cara komando login, dan apakah ini production. Isi pengaturan `prompt_style` dengan `lines` bila Anda ingin satu pertanyaan per baris. komando menampilkan perintah lengkapnya sebelum menjalankannya, jadi lain kali bisa diketik sendiri:

```bash
komando host ssh add web1 ubuntu@203.0.113.10
```

Kalau `ssh` sudah berjalan di komputer ini, biasanya komando juga berjalan: komando memakai key yang sama dan ssh-agent yang sama. Selengkapnya tentang login ada di [Server](servers.md).

Sudah punya daftar server di `~/.ssh/config`? Bawa semuanya sekaligus. Dry run menampilkan dulu apa yang akan ditambahkan:

```bash
komando import ssh-config --dry-run
komando import ssh-config
```

Sumber lain, seperti file `.env`, `~/.pgpass`, atau PuTTY, ada di [Pindah ke komando dan pindah komputer](import.md).

## 3. Periksa dan lihat-lihat

```bash
komando test web1      # bisakah komando login?
komando snippet exec facts web1     # server apa ini, dan apa yang perlu diperhatikan?
```

Snippet `facts` melaporkan OS, CPU, memori, disk, beban, package manager, dan tool yang terinstal. Perintah ini juga menyebut apa yang perlu diperhatikan, misalnya OS yang tidak lagi mendapat update keamanan. Selengkapnya di [Pemeriksaan kesehatan dan jaringan](health.md).

Jalankan satu perintah, atau buka shell di server:

```bash
komando host ssh exec web1 -- uptime
komando host ssh shell web1
```

Semua yang ada setelah `--` adalah perintah yang berjalan di server. [Menjalankan perintah](commands.md) juga menjelaskan tugas panjang dan perintah tersimpan.

## 4. Lindungi production

Tandai server production sebagai protected. Setelah itu setiap perubahan di server itu bertanya dulu kepada Anda, di terminal:

```bash
komando host ssh edit web1 --protected
```

[Keamanan](safety.md) menjelaskan apa yang dihentikan komando, dan apa yang perlu dilakukan saat komando menghentikan Anda.

## 5. Hubungkan agen AI

```bash
komando agent skill install
```

Perintah ini menghubungkan agen (Claude Code, Codex, Cursor, atau Gemini CLI) ke komando. Kata sandi tetap di vault komando, dan tidak ada perintah komando yang menunjukkannya kepada agen. Jalankan lagi setiap kali selesai `komando update`. [Skill agen](agent-skill.md) menjelaskan apa yang dipasangnya dan apa yang tetap bertanya dulu kepada Anda.

## Langkah berikutnya

- [Target](targets.md): bekerja di satu server, satu grup, satu tag, atau semuanya sekaligus.
- [File](files.md): membaca, mengubah, dan menyalin file dengan aman.
- [Database](databases.md) dan [Cache](caches.md): query keduanya dari command line yang sama.
- [Glosarium](glossary.md): kata-kata yang dipakai komando, dalam bahasa sehari-hari.
