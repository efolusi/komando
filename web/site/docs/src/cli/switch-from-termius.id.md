# Pindah dari Termius

Bawa host Termius Anda ke komando lewat file SSH config, dan temukan di mana setiap tugas sehari-hari berada setelah server Anda di sana.

Termius dan komando sama-sama menyimpan daftar server dan login ke sana lewat SSH.

## Bawa host

komando tidak membaca data Termius. komando membaca file SSH config, daftar host biasa yang dipakai `ssh` sendiri:

1. Taruh host di `~/.ssh/config`, satu blok `Host` untuk masing-masing, kalau belum ada di sana. Salin alamat, user, port, dan path key dari setiap host di Termius.
2. Lihat apa yang akan ditambahkan komando, tanpa menambahkan apa pun:
   `komando import ssh-config --dry-run`
3. Impor host itu, misalnya ke sebuah grup:
   `komando import ssh-config --group work`
4. Periksa bahwa komando bisa login ke semuanya:
   `komando test @work`

Untuk membaca file lain, tambahkan path-nya: `komando import ssh-config FILE`. Baris `ProxyJump` ikut masuk, jadi server di balik jump host tetap punya jalannya ke sana.

Mengimpor file yang sama sekali lagi tidak mengubah apa pun, dan komando mencantumkan apa saja yang tidak bisa diimpor, beserta alasannya.

## Kata sandi dan key

File SSH config tidak menyimpan kata sandi. Di terminal, komando meminta kata sandi saat server membutuhkannya, sama seperti `ssh`. Untuk menyimpannya sekali di vault komando, agar script dan agen AI juga bisa login:

```bash
komando host ssh edit web1 --ask-password      # disimpan sebagai credential:web1-pass
```

Atau beralih ke key. komando membuat key dan memasangnya di server, dengan login yang sekarang dipakai server itu:

```bash
komando credential key create deploy
komando credential key install deploy @work --set-default
```

Key yang sudah berjalan dengan `ssh` di komputer ini juga berjalan dengan komando. Selengkapnya di [Server](servers.md#log-in-with-a-key).

## Tempat tugas sehari-hari

| Tugas | Di komando |
|------|------------|
| Buka terminal di server | `komando host ssh shell web1` |
| Jalankan satu perintah di banyak server | `komando host ssh exec @web -- uptime` |
| Simpan perintah dan jalankan lagi | `komando snippet create` dan `komando snippet exec` ([Menjalankan perintah](commands.md#snippets-ready-made-and-saved-commands)) |
| Salin file ke dan dari server | `komando copy` ([File](files.md#copy-files)) |
| Salin dari satu server ke server lain | `komando copy web1:/var/backups/db.sql.gz web2:/var/backups/` |
| Forward port | `komando host ssh tunnel start db1 -L 15432:localhost:5432` ([Server privat dan tunnel](tunnels.md#forward-any-port)) |
| Menjangkau server lewat jump host | `komando host ssh add db1 admin@10.0.0.5 --via bastion` |
| Simpan kata sandi dan key | `komando credential` ([Secret](secrets.md)) |

Kalau diketik tanpa argumen di terminal, sebagian besar perintah ini menanyakan apa yang kurang, satu baris per pertanyaan.

## Yang berbeda

- **Ini command line.** Setiap tugas adalah perintah yang bisa diketik, taruh di script, atau serahkan ke agen AI. Aplikasi komando gratis untuk Mac, iPhone, dan iPad yang menjalankan perintah yang sama segera hadir; dokumentasi [Desktop](site:docs/desktop/), [Tablet](site:docs/tablet/), dan [Ponsel](site:docs/mobile/) menjelaskannya.
- **Agen AI memakainya dengan aman.** Kata sandi tetap di vault komando, dan tidak ada perintah komando yang menunjukkannya kepada agen. Hubungkan agen dengan `komando agent skill install` ([Mulai](getting-started.md#5-connect-your-ai-agent)).
- **Production bertanya dulu.** Tandai server dengan `komando host ssh edit web1 --protected`, dan setiap perubahan di server itu butuh persetujuan Anda ([Keamanan](safety.md)).
- **Lebih dari server.** Daftar yang sama menyimpan database, cache, queue, storage, cluster, dan VPN.
- **Catatan semua tindakan.** `komando audit list` menampilkan apa yang dilakukan, dan oleh siapa.

## Pindah ke komputer lain

`komando export --to komando-backup.json` menyimpan server, koneksi, VPN, dan perintah tersimpan, tanpa kata sandi. Di komputer lain, `komando import komando komando-backup.json` membawanya kembali. Detailnya ada di [Pindah ke komando dan pindah komputer](import.md#move-to-another-computer).
