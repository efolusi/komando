# Service, log, Docker, package, user

Periksa dan restart service, baca log, kelola Docker, package, dan user, dengan hasil terstruktur sebagai ganti output terminal mentah.

## Memeriksa dan me-restart service

Kebanyakan server Linux memulai dan mengawasi service-nya dengan systemd. systemd menyebut setiap service sebuah unit (`nginx`, `php8.2-fpm`).

Dua snippet membaca sebuah service, dan `systemctl` lewat `host ssh exec` mengubahnya:

```bash
komando snippet exec svc-status @web --var unit=nginx          # keadaan, PID utama, restart, memori
komando host ssh exec @web --sudo -- systemctl restart nginx
komando snippet exec svc-status @web --var unit=nginx          # sudah aktif lagi?
```

Jika diketik tanpa argumen di terminal, `komando snippet exec` menanyakan snippet-nya (dari daftar), lalu servernya.

```bash
komando snippet exec svc-list web1                             # setiap service, dengan keadaannya
komando host ssh exec web1 --sudo -- systemctl enable --now nginx
komando host ssh exec web1 --sudo -- systemctl stop old-worker
komando host ssh exec web1 --sudo -- systemctl start worker
komando host ssh exec web1 --sudo -- systemctl disable --now old-worker
komando snippet exec logs web1 --var unit=nginx                # journal unit itu (lihat Log)
```

- `systemctl` berjalan sebagai program milik server sendiri, jadi tidak ada `--wait`: baca `svc-status` sesudahnya untuk melihat bahwa service-nya aktif.
- Perubahan lewat `host ssh exec` adalah perubahan seperti yang lain: server yang dilindungi bertanya dulu. `--dry-run` menampilkan barisnya tanpa menjalankannya.
- Menghentikan, menonaktifkan, atau me-mask server SSH (`ssh`, `sshd`, `ssh.socket`) berhenti dengan `POLICY_BLOCKED` sampai seseorang menambahkan `--allow-dangerous`: Anda akan terkunci di luar.

Setelah Anda menulis atau mengubah file unit, muat ulang systemd agar membacanya:

```bash
komando host ssh exec web1 --sudo -- systemctl daemon-reload
```

Unit milik user sendiri (`~/.config/systemd/user`) memakai `systemctl --user`, sebagai user yang login dan tanpa sudo:

```bash
komando host ssh exec web1 -- systemctl --user restart syncthing
```

Manager user hanya berjalan selama user login, kecuali lingering menyala. Seseorang dengan sudo menyalakannya sekali: `loginctl enable-linger USER` di server.

## Log

Dua snippet membaca log: journal systemd sebuah service (`logs`) dan log sebuah container Docker (`docker-logs`). Keduanya memberi baris terakhir, 200 kecuali `--var limit=N` menyatakan lain.

```bash
komando snippet exec logs web1 --var unit=nginx
komando snippet exec docker-logs web1 --var container=api --var limit=50
```

Setiap pembacaan log yang lain lewat `host ssh exec`, dengan opsi milik toolnya sendiri:

```bash
komando host ssh exec web1 --sudo -c "journalctl --no-pager -u nginx --since '30m ago' -p err"
komando host ssh exec @web --sudo -- tail -n 50 /var/log/nginx/error.log
komando host ssh exec web1 -- docker logs --since 10m --timestamps api
```

`host ssh exec --sudo -- tail` membuka file sebagai root dan mengikuti link. Perintah yang sudah dihapus menolak file log yang diganti user lain di server dengan sebuah link (misalnya ke `/etc/shadow`); komando tidak lagi memeriksanya, jadi jangan baca sebagai root file yang bisa diganti user selain root.

Untuk memantau log yang terus bertambah, buka shell dengan `komando host ssh shell web1` lalu jalankan `journalctl -f` atau `tail -F` di sana.

Log sebuah container: `komando snippet exec docker-logs TARGET --var container=NAME`.

Tanpa `--sudo`, journal hanya menampilkan entri milik sendiri, dan komando memberi peringatan. Server tanpa journal memberi `NO_SYSTEMD` atau `NO_JOURNAL` (exit 3).

## Docker

komando tidak punya perintah docker. Lima snippet membaca docker, dan `host ssh exec` menjalankan semua yang lain, dengan aturan perintah merusak yang sama seperti perintah lain di server.

```bash
komando snippet exec docker-ps web1                                  # container yang berjalan
komando snippet exec docker-stats web1                               # pemakaian CPU, memori, jaringan, dan disk
komando snippet exec docker-images web1
komando snippet exec docker-logs web1 --var container=api --var limit=100
komando snippet exec docker-prune-preview web1                       # apa yang akan dibebaskan prune
```

```bash
komando host ssh exec web1 --read-only -- docker ps -a               # container yang berhenti juga
komando host ssh exec web1 --read-only -- docker inspect api
komando host ssh exec web1 -- docker restart api
komando host ssh exec web1 -- docker compose -f /srv/shop/compose.yaml up -d --pull always
komando host ssh exec web1 --sudo -- docker ps                       # user Anda tidak ada di grup docker
```

- Snippet hanya membaca, jadi server yang dilindungi tidak bertanya apa pun.
- `docker start`, `stop`, `restart`, `pull`, `compose up`, dan `docker run` mengubah sesuatu, jadi server yang dilindungi bertanya dulu.
- Sebelum `compose up` (atau `create`, `run`, `start`, `restart`, `pull`, `build`), komando membaca file compose di server (`-f`, atau nama bawaan compose di folder yang dituju baris itu; paling banyak 1 MiB, tanpa sudo). Service yang mendapat server (privileged, capability atau perangkat tambahan, jaringan atau proses host, bind `/` atau socket docker) butuh `--allow-dangerous`, begitu juga file yang tidak bisa dibaca komando atau yang menarik file lain yang tidak diperiksanya (file override ikut dibaca; lihat [Cluster](cluster.md) untuk daftar lengkap dan jeda antara pembacaan komando dan pembacaan docker).
- `docker rm`, `docker system prune`, `compose down -v`, dan penghapusan lainnya menghapus untuk selamanya: di terminal, komando meminta Anda mengetik nama server; agen AI atau script menambahkan `--allow-dangerous` setelah seseorang setuju ([Keamanan](safety.md)).
- `docker exec` menjalankan perintah di dalam container: komando memeriksa perintah yang dijalankannya juga, jadi perintah merusak di dalam container ikut berhenti.
- Di manajer Swarm pakai `komando cluster swarm raw NAME -- ...`, dengan aturan yang sama.

### Membebaskan ruang disk

```bash
komando snippet exec docker-prune-preview web1
komando host ssh exec web1 -- docker system prune -f --filter until=720h   # meminta Anda mengetik web1
```

Pratinjau bertanya ke docker di server (hanya perintah yang mendaftar) dan menampilkan setiap container yang berhenti dan image dangling yang akan dihapus `docker system prune` biasa, build cache yang bisa dibebaskan docker, dan total. Ukuran image menghitung layer bersama di setiap image, jadi ruang yang benar-benar dibebaskan bisa lebih kecil. Pratinjau tidak punya opsi usia, `--all`, atau volume: baca itu dengan `docker image ls` dan `docker volume ls` lewat `host ssh exec --read-only`.

## Package

komando tidak punya perintah untuk package. Snippet siap pakai membaca upgrade yang menunggu dan update keamanan (mereka mengenal apt, dnf, yum, apk, zypper, dan pacman, dan mencari tahu mana yang dipakai setiap server), dan package manager dijalankan lewat `host ssh exec`.

```bash
komando snippet exec pkg-upgradable web1                  # upgrade yang menunggu, dan seberapa lama indeks package
komando snippet exec pkg-security @web                    # update keamanan yang menunggu dan keadaan tiap server
komando snippet exec pkg-security-refresh @web            # sama, dengan indeks package yang disegarkan (perubahan)
komando host ssh exec web1 --sudo -- apt-get install -y htop      # package manager server sendiri
komando host ssh exec web1 --sudo -- apt-get remove -y htop
```

- `pkg-upgradable` menyatakan seberapa lama indeks package, dan memperingatkan bila lebih dari sehari. `pkg-security-refresh` menulis ulang indeks package server sebagai root, jadi itu perubahan: di server yang dilindungi butuh jawaban ya.
- Menghapus package yang dibutuhkan server (openssh-server, sudo, systemd, libc, dan sejenisnya), atau upgrade yang menghapus package yang tidak disebutnya (`dist-upgrade`, `autoremove`), berhenti dengan `POLICY_BLOCKED` sampai seseorang menambahkan `--allow-dangerous`.
- Snippet tidak menerima nama package. Untuk `.deb` atau `.rpm` lokal, pakai `komando copy` dan `komando host ssh exec`.

### Update keamanan

`pkg-security` adalah langkah pertama satu putaran patch: hanya mencantumkan update keamanan dan melihat setiap server. Ia hanya melihat.

```bash
komando snippet exec pkg-security-refresh @web   # apa yang menunggu, dan keadaan tiap server
komando snippet exec pkg-security @web           # sama, dari indeks package apa adanya
```

- Ia mencantumkan update keamanan (apt: package dari pocket `-security`; dnf dan yum: update dengan pemberitahuan keamanan; zypper: patch keamanan; pacman: yang disebut `arch-audit`, bila terinstal) dan keadaan server: container yang berjalan, unit yang gagal, update yang menunggu, apakah reboot dibutuhkan, dan service yang masih menjalankan kode lama (dari `needrestart` atau `needs-restarting`). Semuanya berasal dari pemeriksaan yang sama dengan snippet `facts`, jadi keduanya menyatakan hal yang sama.
- Sebagian repository tidak menyebut update mana yang menambal lubang keamanan: apk, pacman tanpa `arch-audit`, dan repository dnf/yum tanpa pemberitahuan keamanan (misalnya CentOS). Di sana `security_notices` bernilai false, `unclassified_updates` mencantumkan setiap update yang menunggu, dan `warnings` menyebut mengapa daftar keamanannya kosong.
- Ia juga menilai OS (`os_support`, seperti di snippet `facts`). Pada OS yang sudah lewat end of life, daftar bisa kosong sementara server tidak aman: repository tidak menerbitkan perbaikan baru untuknya. komando lalu menyatakannya di `warnings`.
- `would_remove` mencantumkan package yang akan ikut dibawa update keamanan (hanya apt, dari simulasi instalasi update yang tercantum). Bila salah satunya package yang dibutuhkan server (openssh-server, sudo, systemd, libc, dan sejenisnya), `warnings` menyatakannya. komando tidak menghentikan instalasi itu lewat `host ssh exec`: aturannya hanya membaca nama di baris perintah, bukan apa yang dihapus sebuah upgrade. Jangan instal update itu tanpa seseorang.
- Instal update dengan package manager server lewat `komando host ssh exec TARGET --sudo -- ...`, satu server sekali waktu, dan baca `pkg-security` lagi setelah masing-masing. Restart service di `services_need_restart` dengan `komando host ssh exec TARGET --sudo -- systemctl restart UNIT` saat waktunya cocok.
- komando tidak pernah mereboot sendiri. `reboot_required` menyatakan kapan server butuh reboot; lihat [Reboot](#reboot).
- Indeks package yang usang menyembunyikan perbaikan baru: komando memperingatkan bila lebih dari sehari; pakai `pkg-security-refresh`.

## Reboot

Reboot adalah `systemctl reboot` lewat `host ssh exec`. Perintah ini merusak, jadi aturan daya menghentikannya dengan `POLICY_BLOCKED` sampai seseorang setuju dan menambahkan `--allow-dangerous`.

```bash
komando host ssh exec web1 --sudo --dry-run -- systemctl reboot   # apa yang akan berjalan, dan apakah akan diblokir
komando host ssh exec web1 --sudo --allow-dangerous -- systemctl reboot
komando test web1 --wait 10m                                      # menunggu sampai SSH menjawab lagi
```

- Reboot satu server per perintah. komando tidak lagi menelusuri grup satu per satu atau memeriksa boot ID: jalankan reboot di server pertama, tunggu dengan `komando test SERVER --wait 10m`, lalu ambil server berikutnya.
- Reboot memutus koneksi, jadi perintah bisa berhenti dengan `CONNECTION_LOST` (exit 4) meskipun server menyala lagi.

## User

komando tidak punya perintah untuk akun: `useradd`, `usermod`, dan `userdel` berjalan lewat `host ssh exec`, dan aturan untuk mengunci akun dan menghapusnya tetap berlaku.

```bash
komando host ssh exec web1 -- getent passwd                   # NAME:x:UID:GID:comment:HOME:SHELL
komando host ssh exec web1 --sudo -- useradd --create-home --shell /bin/bash alice
komando host ssh exec web1 --sudo -- usermod --append --groups sudo alice   # wheel di RHEL dan Alpine
komando host ssh exec web1 --sudo -- usermod --lock --expiredate 1 alice    # key SSH juga berhenti berfungsi
komando host ssh exec web1 --sudo -c "usermod --unlock --expiredate '' alice"
komando host ssh exec web1 --sudo --dry-run -- userdel --remove alice
```

- Tulis key seorang user sebagai user itu (`su alice -c '...'`), bukan sebagai root: link di folder home tidak bisa mengarahkan tulisan ke file milik root.
- Mengunci atau menghapus `root` atau user yang dipakai komando untuk login berhenti dengan `POLICY_BLOCKED` sampai seseorang menambahkan `--allow-dangerous`: komando tidak bisa login sesudahnya untuk membatalkannya, dan root adalah akun yang memperbaiki server.
- `userdel` menghapus untuk selamanya: aturan menghentikannya dengan cara yang sama. Coba `--dry-run` dulu.
- `getent passwd` mencantumkan akun sistem juga; saring pada kolom UID.

## Pekerjaan terjadwal (cron)

Pekerjaan terjadwal adalah satu baris crontab. Baca entrinya dengan snippet `cron-all` atau `crontab`:

```bash
komando snippet exec cron-all db1                           # sistem dan user, setiap entri
komando host ssh exec db1 -- crontab -l                     # crontab user yang login
komando host ssh exec db1 --sudo -- crontab -l -u www-data  # crontab user lain
```

Untuk menambah satu, taruh file di `/etc/cron.d` dengan `komando copy`. Jalankan lagi untuk mengubahnya; file ditulis utuh, tidak pernah setengah:

```bash
komando copy ./nightly-backup db1:/etc/cron.d/nightly-backup --sudo --mode 0644
komando host ssh exec db1 --sudo -- rm /etc/cron.d/nightly-backup   # hapus lagi (penghapusan: seseorang mengonfirmasi)
```

- File di `/etc/cron.d` punya kolom user setelah lima kolom waktu dan diakhiri baris baru.
- `%` di dalam perintah harus ditulis `\%`: cron membaca `%` tanpa escape sebagai baris baru.
- `crontab -l -u USER` butuh sudo untuk user lain.

## Sudo

Perintah yang mengubah sesuatu memakai sudo kecuali Anda menambahkan `--no-sudo` (`snippet exec`): tambahkan saat Anda login sebagai root. `host ssh exec` dan perintah yang membaca memakai sudo hanya bila Anda memintanya: `--sudo` untuk `host ssh exec`.

Bila sudo meminta kata sandi yang tidak dimiliki komando, atau user yang dipakai login tidak boleh memakai sudo, perintah berhenti dengan `PERMISSION_DENIED` dan hint yang menyebut perbaikannya (`komando host ssh edit web1 --sudo-credential web1-sudo`, lihat [Kata sandi sudo](servers.md#sudo-passwords-and-the-vault)). Server tanpa sudo sama sekali memberi `TOOL_MISSING` (tambahkan `--no-sudo` sebagai root). Hal yang sama berlaku untuk perintah docker yang dijalankan dengan `host ssh exec --sudo` (sebagai root, hilangkan `--sudo`), dan snippet yang memakai sudo.

## Pekerjaan utuh, langkah demi langkah

Setiap langkah adalah sebuah perintah; orang dan agen AI mengetik perintah yang sama.

```bash
# sebuah service bermasalah
komando snippet exec svc-list web1                   # apa yang rusak?
komando host ssh exec web1 --sudo -c "journalctl --no-pager -u nginx --since '30m ago'"
komando host ssh exec web1 --sudo --dry-run -- sed -i.bak 's/A/B/' /etc/nginx/nginx.conf
komando host ssh exec web1 --sudo --dry-run -- systemctl restart nginx
komando host ssh exec web1 --sudo -- systemctl restart nginx
komando snippet exec svc-status web1 --var unit=nginx   # sudah aktif lagi?

# satu putaran patch
komando snippet exec pkg-security-refresh @web       # apa yang menunggu, dan keadaan tiap server
komando host ssh exec web1 --sudo -- apt-get install -y --only-upgrade openssl   # satu server sekali waktu
komando snippet exec pkg-security web1               # apa yang tersisa
komando host ssh exec web1 --sudo --dry-run -- systemctl reboot   # saat reboot_required menyatakannya

# seseorang bergabung, lalu pergi
komando host ssh exec web1 --sudo -- useradd --create-home --shell /bin/bash alice
komando host ssh exec web1 --sudo -- usermod --lock --expiredate 1 alice   # menghentikan login, menyimpan file
komando host ssh exec web1 --sudo --dry-run -- userdel --remove alice

# pekerjaan malam hari
komando copy ./nightly-backup db1:/etc/cron.d/nightly-backup --sudo --mode 0644
komando snippet exec cron-all db1
komando host ssh exec db1 --sudo -- rm /etc/cron.d/nightly-backup

# disk penuh di server Docker
komando snippet exec disk web1
komando snippet exec docker-prune-preview web1       # apa yang akan hilang, dan seberapa banyak
```

## Batasan

- Snippet `svc-list`, `svc-status`, dan `logs` butuh systemd; server tanpanya (kebanyakan container) berhenti dengan `NO_SYSTEMD`.
- `pkg-security` tidak bisa memilih hanya update keamanan di apk, pacman, atau repository dnf/yum tanpa pemberitahuan keamanan: ia mencantumkan setiap update yang menunggu sebagai tidak terklasifikasi.
- komando tidak pernah mereboot sebagai bagian dari putaran patch.
- Di Alpine, `useradd`, `usermod`, dan `userdel` butuh package `shadow`.
- Snippet `logs` membaca journal sistem, bukan unit milik user sendiri.

## Pemecahan masalah

| Kode kesalahan | Artinya | Yang perlu dilakukan |
|------------|---------|----------------------|
| `UNIT_NOT_FOUND` | tidak ada service dengan nama itu (exit 3) | periksa nama dengan `komando host ssh exec TARGET -- systemctl list-units` |
| `NO_SYSTEMD` | server berjalan tanpa systemd (exit 3) | baca lognya dengan `komando host ssh exec TARGET -- tail -n 200 PATH` atau snippet `docker-logs` |
| `PERMISSION_DENIED` | sudo meminta kata sandi yang tidak dimiliki komando, atau user tidak boleh memakai sudo | simpan kata sandi sudo: `komando host ssh edit SERVER --sudo-credential NAME` |
| `TOOL_MISSING` | sudo, atau tool yang dibutuhkan perintah, tidak terinstal (exit 3) | sebagai root tambahkan `--no-sudo`; di Alpine, `komando host ssh exec TARGET --sudo -- apk add shadow` untuk `useradd` |
| `POLICY_BLOCKED` | penghapusan, reboot, atau penghapusan package esensial tanpa `--allow-dangerous` | periksa dengan `--dry-run`, tanyakan kepada seseorang, lalu tambahkan `--allow-dangerous` |
