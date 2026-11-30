# Service, log, Docker, package, user

Administrasi server sehari-hari, dengan hasil terstruktur sebagai ganti output terminal mentah.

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
komando logs web1 --unit nginx                                 # journal unit itu (lihat Log)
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

`logs` membaca satu sumber: journal systemd (`--unit`), sebuah file (`--file`), atau container Docker (`--container`).

```bash
komando logs web1 --unit nginx --since 30m --grep 'error|crit'
```

Jika diketik tanpa argumen, `komando logs` menanyakan server, lalu log mana dan dari berapa lama yang lalu.

```bash
komando logs web1 --unit nginx --follow                 # terus pantau; Ctrl-C untuk berhenti
komando logs web1 --unit nginx -p err --since today     # error dan yang lebih buruk
komando logs @web --file /var/log/nginx/error.log -n 50 --sudo
komando logs web1 --container api --since 10m --timestamps
```

`komando docker logs TARGET CONTAINER` membaca hal yang sama dengan `logs --container`. Flag-nya ada di [Referensi](#reference).

Tanpa `--sudo`, journal hanya menampilkan entri milik sendiri, dan komando memberi peringatan. File log yang tidak ada keluar dengan 3.

## Docker

```bash
komando docker ps web1                         # container yang berjalan (--all untuk yang berhenti juga)
komando docker logs web1 api -n 100
komando docker restart web1 api
```

```bash
komando docker stats web1                      # pemakaian CPU, memori, jaringan, dan disk
komando docker images web1
komando docker inspect web1 api                # sebuah container, image, atau objek lain secara lengkap
komando docker pull web1 nginx:1.27            # ambil sebuah image
komando docker stop web1 api                   # juga: start
komando docker rm web1 old-api --dry-run       # hapus sebuah container
komando docker exec web1 api -- php artisan migrate:status
komando docker compose web1 --dir /srv/shop -- up -d --pull always
```

- Membaca (`ps`, `stats`, `images`, `inspect`, `logs`) tidak butuh tambahan apa pun.
- `start`, `stop`, `restart`, `pull`, `compose up`, dan `docker run` lewat `docker raw` mengubah sesuatu, jadi server yang dilindungi bertanya dulu.
- Sebelum `compose up` (atau `create`, `run`, `start`, `restart`, `pull`, `build`), komando membaca file compose di server (`--file`, atau nama bawaan compose di `--dir`; paling banyak 1 MiB, tanpa sudo). Service yang mendapat server (privileged, capability atau device tambahan, jaringan atau proses host, bind `/` atau socket docker) butuh `--allow-dangerous`, begitu juga file yang tidak bisa dibaca komando atau yang menarik file lain yang tidak diperiksanya (file override ikut dibaca; lihat [Cluster](cluster.md) untuk daftar lengkap dan jeda antara pembacaan komando dan pembacaan docker).
- `rm`, `prune`, `compose down -v`, dan penghapusan lainnya menghapus untuk selamanya: di terminal, komando meminta Anda mengetik nama server; agen AI atau script menambahkan `--allow-dangerous` setelah seseorang setuju ([Keamanan](safety.md)).
- `docker exec` meneruskan kata-kata perintah apa adanya, tanpa shell, jadi image tidak butuh `sh`. Untuk pipe atau `&&`, tulis shell-nya sendiri: `-- sh -c 'ls /data | wc -l'`. Tambahkan `--read-only` bila hanya melihat; perintah diperiksa seperti untuk `exec`: hanya perintah yang diketahui komando hanya membaca yang berjalan.
- `docker raw TARGET -- ARGS...` menjalankan sub-perintah docker lainnya, dengan aturan yang sama.
- `--sudo` menjalankan docker lewat sudo, bila user Anda tidak ada di grup `docker`.

### Membebaskan ruang disk (docker prune)

```bash
komando docker prune web1 --dry-run                          # apa yang akan hilang, dengan ukuran dan total
komando docker prune web1 --older-than 30d --all --dry-run   # juga image bertag yang tidak terpakai, lebih tua dari 30 hari
komando docker prune web1 --older-than 30d                   # jalankan (meminta Anda mengetik web1)
```

`docker prune` menjalankan `docker system prune`: menghapus container yang berhenti, image dangling, jaringan yang tidak terpakai, dan build cache.

- `--dry-run` tidak mengubah apa pun. Perintah ini bertanya ke docker di server (hanya perintah yang mendaftar) dan menampilkan setiap container, image, dan volume yang akan hilang, build cache yang bisa dibebaskan docker, dan total. Ukuran image menghitung layer bersama di setiap image, jadi ruang yang benar-benar dibebaskan bisa lebih kecil.
- `--older-than 30d` mempertahankan semua yang dibuat dalam 30 hari terakhir (filter `until` milik docker).
- `--all` menghapus setiap image yang tidak dipakai container, bukan hanya yang dangling; deploy berikutnya menariknya lagi.
- `--volumes` juga menghapus volume anonim yang tidak terpakai. Itu data: lihat dry run dulu. Bersama `--older-than`, docker tidak punya filter usia untuk volume, jadi komando membaca kapan setiap volume anonim yang tidak terpakai dibuat dan hanya menghapus yang lebih tua, menurut namanya (`docker volume rm`), sesudah prune; volume yang usianya tidak bisa dibaca tetap ada. Jawabannya mencantumkannya di `volumes_removed`.
- Eksekusi sungguhan menghapus, jadi dikonfirmasi seperti `docker rm`.

## Package

`pkg` bekerja dengan apt, dnf, yum, apk, zypper, dan pacman; komando mencari tahu mana yang dipakai setiap server.

```bash
komando pkg upgradable all --refresh            # segarkan indeks package dulu
komando pkg install @web htop
```

Jika diketik tanpa argumen, `komando pkg install` menanyakan server, lalu package-nya.

```bash
komando pkg rm web1 htop
komando pkg installed web1 nginx openssl        # versi yang terinstal (semuanya tanpa nama)
komando pkg upgrade web1 --dry-run              # apa yang akan di-upgrade
komando pkg upgrade web1                        # semuanya, atau sebut package-nya
komando pkg update web1                         # hanya segarkan indeks package
```

- `install` dan `rm` melaporkan apa yang berubah (`changed: false` bila tidak ada yang perlu dikerjakan). Package yang tidak dikenal keluar dengan 3 (`PACKAGE_NOT_FOUND`).
- `upgradable` menyatakan seberapa lama indeks package, dan menyarankan `--refresh` bila lebih dari sehari. `--refresh` menulis ulang indeks package server sebagai root, jadi itu perubahan: di server yang dilindungi `pkg upgradable --refresh` dan `pkg security --refresh` butuh jawaban ya, dan dry run tidak pernah menyegarkan.
- Menghapus package yang dibutuhkan server (openssh-server, sudo, systemd, libc, dan sejenisnya) butuh `--allow-dangerous`, bagaimanapun nama ditulis (`openssh-server:amd64`, `sudo.x86_64`, `openssh.server`). Di server apt, menghapus package yang akan membawa salah satunya ikut (`libssl3` membawa openssh-server) berhenti dengan `POLICY_BLOCKED` sebelum apa pun dihapus.
- Nama package adalah nama yang persis: tanpa opsi, pola, atau `-` di akhir. Untuk `.deb` atau `.rpm` lokal, pakai `komando copy` dan `komando host ssh exec`.

### Update keamanan

`pkg security` dan `pkg upgrade --security` menangani satu putaran patch: hanya update keamanan, satu server sekali waktu, dengan melihat setiap server sebelum dan sesudahnya.

```bash
komando pkg security @web --refresh              # apa yang menunggu, dan keadaan tiap server
komando pkg upgrade @web --security --dry-run    # rencananya, dan penghentian apa pun yang akan ditemui
komando pkg upgrade @web --security              # patch, satu server sekali waktu
komando pkg upgrade @web --security --keep-going # jangan berhenti di server yang berubah
```

- `pkg security` hanya melihat. Perintah ini mencantumkan update keamanan (apt: package dari pocket `-security`; dnf dan yum: update dengan pemberitahuan keamanan; zypper: patch keamanan; pacman: yang disebut `arch-audit`, bila terinstal) dan keadaan server: container yang berjalan, unit yang gagal, update yang menunggu, apakah reboot dibutuhkan, dan service yang masih menjalankan kode lama (dari `needrestart` atau `needs-restarting`). Semuanya berasal dari pemeriksaan yang sama dengan snippet `facts`, jadi keduanya menyatakan hal yang sama.
- Sebagian repository tidak menyebut update mana yang menambal lubang keamanan: apk, pacman tanpa `arch-audit`, dan repository dnf/yum tanpa pemberitahuan keamanan (misalnya CentOS). Di sana `security_notices` bernilai false, `unclassified_updates` mencantumkan setiap update yang menunggu, dan `warnings` menyebut mengapa daftar keamanannya kosong.
- Perintah ini juga menilai OS (`os_support`, seperti di snippet `facts`). Pada OS yang sudah lewat end of life, daftar bisa kosong sementara server tidak aman: repository tidak menerbitkan perbaikan baru untuknya. komando lalu menyatakannya di `warnings`.
- `pkg upgrade --security` hanya menginstal update itu. Di server apt komando memakai `unattended-upgrade` bila terinstal (memilih origin keamanan dan mengikuti pengaturan server sendiri), kalau tidak `apt-get install --only-upgrade` untuk package yang tercantum; file konfigurasi yang berubah dipertahankan. Bila unattended-upgrades server diatur untuk reboot sendiri, komando memakai apt-get sebagai gantinya. dnf dan yum menjalankan `upgrade --security`, zypper `patch --category security`. Di server tanpa pemberitahuan keamanan, dan di pacman (Arch tidak mendukung upgrade sebagian), perintah berhenti dengan `SECURITY_UNSUPPORTED` dan tidak mengubah apa pun: pakai `komando pkg upgrade`.
- needrestart tidak me-restart service selama eksekusi. Hasilnya mencantumkan service yang perlu di-restart (`services_need_restart`): restart dengan `komando host ssh exec TARGET --sudo -- systemctl restart UNIT` saat waktunya cocok.
- Setelah setiap server, komando membandingkan keadaannya dengan sebelumnya. Container yang berjalan berkurang, unit yang baru gagal, atau package esensial yang dihapus menghentikan putaran dengan `UNEXPECTED_CHANGE` (exit 8); server lain tetap seperti semula dan dicantumkan di `not_run`. komando menunggu sampai semenit agar container kembali lebih dulu. `--keep-going` melanjutkan setelah kegagalan atau perubahan.
- komando tidak pernah mereboot. `reboot_required` menyatakan kapan server butuh reboot; lihat [Reboot](#reboot).
- Upgrade berjalan terlepas di server, jadi koneksi yang putus tidak merusaknya di tengah jalan. `--security` menunggu sampai 30 menit per server; `--timeout` mengubahnya. Setelah `TIMEOUT` upgrade tetap berjalan: jalankan `pkg security` lagi nanti untuk melihat apa yang tersisa.
- Ini perubahan seperti `pkg upgrade`: server yang dilindungi bertanya dulu. Update yang akan menghapus package esensial berhenti dengan `POLICY_BLOCKED` sebelum apa pun berubah (server apt).
- Indeks package yang usang menyembunyikan perbaikan baru: komando memperingatkan bila lebih dari sehari; tambahkan `--refresh`.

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
komando host ssh exec web1 --sudo -- usermod --unlock --expiredate '' alice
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

Untuk menambah satu, tulis file di `/etc/cron.d` dengan `fs write`. `--if-changed` membuatnya aman dijalankan lagi, dan `--backup` menyimpan salinan lama:

```bash
komando fs write db1 /etc/cron.d/nightly-backup --sudo --mode 0644 --if-changed \
  --content '0 2 * * * root /usr/local/bin/backup.sh >> /var/log/backup.log 2>&1
'
komando fs rm db1 /etc/cron.d/nightly-backup --sudo         # hapus lagi (penghapusan: seseorang mengonfirmasi)
```

- File di `/etc/cron.d` punya kolom user setelah lima kolom waktu dan diakhiri baris baru.
- `%` di dalam perintah harus ditulis `\%`: cron membaca `%` tanpa escape sebagai baris baru.
- `crontab -l -u USER` butuh sudo untuk user lain.

## Sudo

Perintah yang mengubah sesuatu memakai sudo kecuali Anda menambahkan `--no-sudo` (`pkg`, `snippet exec`): tambahkan saat Anda login sebagai root. `host ssh exec` dan perintah yang membaca memakai sudo hanya bila Anda memintanya: `--sudo` untuk `host ssh exec`, `logs`, dan `docker`.

Bila sudo meminta kata sandi yang tidak dimiliki komando, atau user yang dipakai login tidak boleh memakai sudo, perintah berhenti dengan `PERMISSION_DENIED` dan hint yang menyebut perbaikannya (`komando host ssh edit web1 --sudo-credential web1-sudo`, lihat [Kata sandi sudo](servers.md#sudo-passwords-and-the-vault)). Server tanpa sudo sama sekali memberi `TOOL_MISSING` (tambahkan `--no-sudo` sebagai root). Hal yang sama berlaku untuk `pkg`, setiap perintah `docker` dengan `--sudo` (sebagai root, hilangkan `--sudo`), dan snippet yang memakai sudo.

## Pekerjaan utuh, langkah demi langkah

Setiap langkah adalah sebuah perintah; orang dan agen AI mengetik perintah yang sama.

```bash
# sebuah service bermasalah
komando snippet exec svc-list web1                   # apa yang rusak?
komando logs web1 --unit nginx --since 30m --grep error
komando fs replace web1 /etc/nginx/nginx.conf --old A --new B --backup --dry-run
komando host ssh exec web1 --sudo --dry-run -- systemctl restart nginx
komando host ssh exec web1 --sudo -- systemctl restart nginx
komando snippet exec svc-status web1 --var unit=nginx   # sudah aktif lagi?

# satu putaran patch
komando pkg security @web --refresh                  # apa yang menunggu, dan keadaan tiap server
komando pkg upgrade @web --security --dry-run
komando pkg upgrade @web --security                  # satu server sekali waktu
komando host ssh exec web1 --sudo --dry-run -- systemctl reboot   # saat reboot_required menyatakannya

# seseorang bergabung, lalu pergi
komando host ssh exec web1 --sudo -- useradd --create-home --shell /bin/bash alice
komando host ssh exec web1 --sudo -- usermod --lock --expiredate 1 alice   # menghentikan login, menyimpan file
komando host ssh exec web1 --sudo --dry-run -- userdel --remove alice

# pekerjaan malam hari
komando fs write db1 /etc/cron.d/nightly-backup --sudo --mode 0644 --if-changed --content '0 2 * * * root /usr/local/bin/backup.sh
'
komando snippet exec cron-all db1
komando fs rm db1 /etc/cron.d/nightly-backup --sudo

# disk penuh di server Docker
komando snippet exec disk web1
komando docker prune web1 --older-than 30d --dry-run # apa yang akan hilang, dan seberapa banyak
```

## Batasan

- Snippet `svc-list` dan `svc-status` serta `logs --unit` butuh systemd; server tanpanya (kebanyakan container) berhenti dengan `NO_SYSTEMD`.
- Hanya di server apt, `pkg rm` dan `pkg upgrade --security` memeriksa apakah package esensial akan ikut hilang bersama package lain; package manager lain tidak diperiksa dengan cara ini.
- `pkg upgrade --security` tidak berjalan di apk, pacman, atau repository dnf/yum tanpa pemberitahuan keamanan: komando tidak bisa memilih hanya update keamanan di sana.
- `pkg` hanya menerima nama package yang persis; untuk `.deb` atau `.rpm` lokal, pakai `copy` dan `exec`.
- komando tidak pernah mereboot sebagai bagian dari putaran patch.
- Di Alpine, `useradd`, `usermod`, dan `userdel` butuh package `shadow`.
- `logs --unit` membaca journal sistem, bukan unit milik user sendiri.

## Pemecahan masalah

| Kode kesalahan | Artinya | Yang perlu dilakukan |
|------------|---------|----------------------|
| `UNIT_NOT_FOUND` | tidak ada service dengan nama itu (exit 3) | periksa nama dengan `komando host ssh exec TARGET -- systemctl list-units` |
| `NO_SYSTEMD` | server berjalan tanpa systemd (exit 3) | baca lognya dengan `--file` atau `komando docker logs` |
| `PERMISSION_DENIED` | sudo meminta kata sandi yang tidak dimiliki komando, atau user tidak boleh memakai sudo | simpan kata sandi sudo: `komando host ssh edit SERVER --sudo-credential NAME` |
| `TOOL_MISSING` | sudo, atau tool yang dibutuhkan perintah, tidak terinstal (exit 3) | sebagai root tambahkan `--no-sudo`; di Alpine, `komando pkg install TARGET shadow` untuk `useradd` |
| `PACKAGE_NOT_FOUND` | tidak ada package seperti itu di indeks package server | periksa nama; `komando pkg update TARGET` bila package-nya baru |
| `UNEXPECTED_CHANGE` | server berubah setelah di-patch (exit 8); sisanya belum di-patch | periksa dengan `komando docker ps` dan `komando host ssh exec TARGET -- systemctl --failed`, lalu jalankan lagi atau tambahkan `--keep-going` |
| `TIMEOUT` | upgrade `--security` berjalan lebih lama dari `--timeout`; upgrade berlanjut | jalankan `komando pkg security` nanti untuk melihat apa yang tersisa |
| `POLICY_BLOCKED` | penghapusan, reboot, atau penghapusan package esensial tanpa `--allow-dangerous` | periksa dengan `--dry-run`, tanyakan kepada seseorang, lalu tambahkan `--allow-dangerous` |

## Referensi

Flag `logs` (juga untuk `docker logs`, di tempat yang cocok):

| Flag | Fungsinya |
|------|-----------|
| `-u`, `--unit UNIT` | Membaca journal systemd service ini. |
| `--file PATH` | Membaca file log ini. |
| `-c`, `--container NAME` | Membaca log container Docker ini. |
| `-n`, `--limit N` | N baris terakhir (default 200). |
| `--grep REGEX` | Hanya baris yang cocok (extended regex, huruf besar atau kecil). |
| `--since` / `--until` | Rentang waktu: waktu mundur dari sekarang (`30m`, `2h`, `7d`), `today`, `yesterday`, atau tanggal (`'2026-01-02 10:00'`). Untuk container, `today` dan `yesterday` adalah tengah malam server sendiri. |
| `-p`, `--priority` | Prioritas journal dan yang lebih buruk: `emerg` sampai `debug`, atau 0-7. |
| `-f`, `--follow` | Terus mencetak baris baru sampai Ctrl-C. |
| `-s`, `--sudo` | Membaca seluruh journal atau file yang dilindungi. Sebagai root, komando tidak membaca file lewat link yang dibuat user server lain (`IS_A_SYMLINK`), dan `--follow` terus membaca file yang dibukanya. |
| `--timestamps` | Menampilkan kapan setiap baris log container ditulis (hanya dengan `--container`; baris journal sudah punya waktunya). |
