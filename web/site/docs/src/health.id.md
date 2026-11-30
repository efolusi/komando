# Pemeriksaan kesehatan dan jaringan

Cari tahu server apa ini, apakah sehat, dan apa yang bisa dijangkaunya.

## Mengenali sebuah server

```bash
komando snippet exec facts web1
```

Jalankan snippet `facts` lebih dulu pada server yang belum dikenal. Perintah ini melaporkan OS, CPU, memori, disk, beban, alamat IP, package manager, init system, dan tool yang terinstal, sehingga orang atau agen tahu perintah mana yang cocok. Perintah ini juga menyebut apa yang perlu diperhatikan. Jika diketik tanpa argumen di terminal, `komando snippet exec` menanyakan snippet-nya, lalu servernya (dari daftar); `komando snippet exec facts @web` memeriksa banyak server sekaligus.

```text
● web1  Ubuntu 20.04.6 LTS · x86_64 · 4 cpu · 7.8 GB RAM · disk / 63% · load 0.12 · up 34d
  support:   UNSUPPORTED: no security updates
  updates:   12 pending, security unknown · index 11d old · REBOOT REQUIRED · restart needed: nginx.service
  access:    user deploy · sudo without password · 1 failed units
  docker:    docker 24.0.7 · swarm manager · 14 running
  pm2:       (deploy) api online, worker online
  ports:     22 sshd, 80 nginx, 443 nginx, 3000 node (local only)
  units:     pm2-deploy.service (active), backup.timer (active)
  warning: Ubuntu 20.04.6 LTS: standard support ended 2025-05-31 and Ubuntu Pro (ESM) is not enabled, so it gets no security updates; ...
```

| Baris | Yang diberitahukannya |
|-------|-----------------------|
| support | Apakah OS masih mendapat update keamanan: `supported`, `extended` (Ubuntu Pro ESM menyala, atau Debian LTS), `unsupported`, atau `unknown`. |
| updates | Update yang menunggu dan berapa banyak di antaranya update keamanan, dibaca dari indeks package server apa adanya (komando tidak menyegarkannya; `komando pkg update` yang melakukannya). Reboot yang dibutuhkan, dan service yang masih memakai library lama (bila `needrestart` terinstal dan komando boleh memakai sudo). |
| access | User yang dipakai login, dan apakah sudo bekerja tanpa kata sandi. |
| docker | Versi Docker, peran Swarm (manager, worker, none), dan berapa container yang berjalan. |
| pm2 | Aplikasi Node.js yang dijalankan PM2, di luar container. |
| ports | Port yang mendengarkan dan program di balik masing-masing. Tanpa root atau sudo tanpa kata sandi, hanya program milik user sendiri yang punya nama. |
| units | Service dan timer yang ditambahkan manual di `/etc/systemd/system` (bukan dari package). |

Di JSON, `disks` mencantumkan setiap file system sungguhan: `mount`, `device`, `size_mb`, `used_mb`, `avail_mb`, dan `used_pct`.

### Hanya angkanya, cepat

```bash
komando snippet exec facts-only web1 -o json
```

`--only` hanya menjalankan probe untuk bagian yang disebut, dalam sekitar satu detik, untuk aplikasi atau script yang melakukan polling: `load` (`load` 1, 5, dan 15 menit, `cpus`), `mem` (`mem_total_mb`, `mem_available_mb`, `swap_total_mb`, `swap_free_mb`), `disks` (`disks`, `disk_root_total_gb`, `disk_root_used_pct`), dan `system` (`os`, `os_version`, `os_pretty`, `uptime_sec`). Tanpa indeks package, Docker, port, unit, atau sudo; key dari bagian lain dihilangkan. Key ssh-gate yang read-only bisa menjalankannya. Nilai yang tidak dimiliki server adalah null; server tanpa `/etc/os-release` (macOS, BSD) memberi `os` dan `os_version` dari `uname`.

`facts` hanya membaca. Perintah ini tidak pernah menyegarkan indeks package atau memulai apa pun, dan memakai sudo hanya bila sudo sudah bekerja tanpa kata sandi (tidak pernah memintanya).

### Arti "unknown"

Bila komando tidak bisa membaca sesuatu, JSON menyatakan `null` (dan teks menyatakan "unknown"), tidak pernah `0` atau `false`. Ini paling penting untuk update keamanan: server yang OS-nya sudah lewat masa dukungan tidak mendapat update keamanan baru, jadi indeks package-nya tidak menunjukkan yang menunggu. komando melaporkannya sebagai unknown, dengan peringatan, bukan `0` yang menenangkan. Agen sebaiknya membaca `warnings` lebih dulu.

### Field JSON

Di JSON (`-o json`), `data` tiap server punya field berikut selain yang dasar (`os`, `os_version`, `kernel`, `cpus`, `mem_total_mb`, `tools` ...):

| Field | Artinya |
|-------|---------|
| `os_support` | `status`, `standard_support_until`, `extended_support_until`, `extended_by` (`ubuntu-pro-esm`, `debian-lts`), `past_standard_support`, `esm_enabled` (Ubuntu), `dates_checked` |
| `updates` | `total`, `security`, `source`, `index_age_days` |
| `reboot_required`, `reboot_packages` | reboot dibutuhkan, dan untuk package mana (Debian dan Ubuntu; `kernel` bila needrestart melihat kernel yang lebih baru dari yang berjalan); di dnf/yum dari `needs-restarting -r` |
| `services_need_restart` | service yang menjalankan kode lama, dari `needrestart` (atau `needs-restarting -s` di dnf/yum); `null` tanpa keduanya, atau tanpa sudo |
| `sudo_nopasswd`, `login_user` | pemeriksaan yang sama dengan `komando test` |
| `docker` | `installed`, `version`, `daemon_reachable`, `server_version`, `swarm`, `containers_running` |
| `pm2` | `daemon_users` (setiap user yang menjalankan PM2), `apps` milik user login (`name`, `status`, `pid`, `restarts`, `cpu_pct`, `memory_mb`), `other_users` |
| `listening` | `source` (`ss`, `netstat`, atau `/proc`), `process_names` (`all`, `own`, atau `none`), `ports[]` (`proto`, `address`, `port`, `process`, `pid`) |
| `custom_units` | `unit`, `enabled`, `active` untuk setiap unit yang ditambahkan manual; `failed_units` menghitung yang gagal |
| `warnings` | hal yang tidak boleh terlewat oleh agen, dalam kata-kata biasa |

Hanya nama yang disimpan, tidak pernah command line atau lingkungan (keduanya bisa memuat kata sandi), dan teks yang tampak seperti secret disembunyikan.

### Asal tanggal dukungan

komando punya tabel kecil bawaan untuk Ubuntu LTS, Debian, RHEL dan turunannya (Rocky, AlmaLinux, Oracle Linux, CentOS), Alpine, dan Amazon Linux, diambil dari halaman rilis tiap vendor (sumbernya dicantumkan di `internal/cli/host_facts_support.go`). JSON menampilkan tanggal pemeriksaannya (`os_support.dates_checked`). Rilis yang tidak ada di tabel, seperti rilis Ubuntu yang berumur pendek, adalah `unknown`. Untuk Ubuntu, komando juga bertanya ke `pro status` apakah ESM menyala.

## Memeriksa kesehatan server

komando datang dengan pemeriksaan siap pakai (recipe bawaan, yaitu snippet). Jalankan salah satunya di target mana pun:

```bash
komando snippet exec health @web                  # uptime, beban, memori, disk, service yang gagal
komando snippet list                              # semuanya, beserta apa yang dijalankannya
komando snippet list --category security          # satu kategori
komando snippet exec top-mem web1
komando snippet exec big-dirs web1 --var path=/srv
komando snippet exec oom all --var since=-2h
```

Jika diketik tanpa argumen, `komando snippet exec` menanyakan recipe, lalu targetnya.

| Kategori (`--category`) | Recipe |
|-------------------------|--------|
| system | `health`, `disk`, `inodes`, `memory`, `big-dirs`, `big-files`, `cron-all`, `time-sync` |
| process | `top-cpu`, `top-mem`, `process`, `oom` |
| network | `connections`, `firewall` |
| web | `nginx-test`, `nginx-sites`, `apache-test` |
| security | `auth-failures`, `last-logins`, `sshd-config`, `sudoers` |
| maintenance (ini mengubah sesuatu) | `apt-clean`, `drop-caches`, `journal-vacuum` |

Sebagian recipe punya isian dengan nilai default, misalnya `big-dirs` menerima `--var path=/srv --var depth=2`. `komando snippet list` menampilkan isian tiap recipe. Waktu mundur dari sekarang ditulis dengan minus (`since=-2h`), seperti yang dibaca journalctl.

Pemeriksaan yang punya perintah sendiri bukan recipe:

| Pemeriksaan | Perintah |
|-------------|----------|
| port yang mendengarkan | `komando host ssh exec TARGET --sudo -- ss -ltnp` |
| sebuah nama di DNS | `komando host ssh exec TARGET -- dig +short NAME` |
| sebuah URL menjawab | `komando host ssh exec TARGET -- curl -sSI URL` |
| unit yang gagal | `komando host ssh exec TARGET -- systemctl --failed` |
| kesalahan di journal | `komando logs TARGET -p err --since 1h --sudo` |
| update yang menunggu | `komando pkg upgradable TARGET` |
| update keamanan | `komando pkg security TARGET` |
| container | `komando docker ps TARGET --all` |
| cluster Kubernetes | `komando test CLUSTER` |
| sesi database | `komando database KIND query NAME` pada tampilan sesi server |
| sebuah cache | `komando test CONN` |
| pembersihan Docker | `komando docker prune TARGET --dry-run` |

Untuk menyimpan pemeriksaan sendiri, lihat [Recipe](commands.md#recipes-ready-made-and-saved-commands).

## Memeriksa jaringan dari server

Pemeriksaan ini berjalan *dari* server, jadi terlihat apa yang mereka lihat. Perintah `net` tidak ada lagi: jalankan alat jaringan milik server sendiri dengan `host ssh exec`.

```bash
komando host ssh exec @web -- nc -zv -w 5 10.0.0.5 5432   # bisakah tiap server membuka koneksi TCP?
komando host ssh exec web1 -- curl -sS -o /dev/null -w '%{http_code}\n' https://example.com
komando host ssh exec web1 --sudo -- ss -ltnp             # port yang mendengarkan dan prosesnya
komando host ssh exec web1 -- dig +short api.example.com
komando host ssh exec web1 -- dig +short example.com MX   # MX, TXT, CNAME, NS ...
```

- Alat itu harus ada di server (`nc`, `curl`, `ss`, `dig`). Bila tidak ada, `komando snippet exec connections web1` menampilkan koneksi yang sedang terbuka.
- `ss -ltnp` menampilkan nama proses hanya dengan `--sudo`.
- Waktu tunggu perintah adalah `--timeout` (default 5 menit).

## Batasan

- `facts` memakai sudo hanya bila sudo bekerja tanpa kata sandi; tidak pernah memintanya. Tanpa root atau sudo tanpa kata sandi, hanya program milik user sendiri di `ports` yang punya nama.
- `facts` tidak pernah menyegarkan indeks package, jadi `updates` sesegar indeks milik server itu sendiri.
- Tanggal dukungan mencakup Ubuntu LTS, Debian, RHEL dan turunannya, Alpine, dan Amazon Linux; rilis lain adalah `unknown`.
- `facts` hanya menyimpan nama, tidak pernah command line atau lingkungan.


- Recipe dengan isian menolak nilai `--var` yang diawali `-`, kecuali angka atau waktu mundur dari sekarang (lihat [Recipe](commands.md#recipes-ready-made-and-saved-commands)).

## Pemecahan masalah

| Kode kesalahan | Artinya | Yang perlu dilakukan |
|------------|---------|----------------------|
| `SNIPPET_NOT_FOUND` | tidak ada recipe dengan nama itu (exit 3) | lihat daftarnya dengan `komando snippet list`; sebagian pemeriksaan adalah perintah (tabel di atas) |
| `UNKNOWN_VAR` | `--var` menyebut isian yang tidak dimiliki recipe | periksa isiannya dengan `komando snippet list` |
