# Pemeriksaan kesehatan dan jaringan

Cari tahu server apa ini, apakah sehat, dan apa yang bisa dijangkaunya lewat jaringan, dengan pemeriksaan siap pakai yang dipanggil per nama.

## Mengenali sebuah server

```bash
komando snippet exec facts web1
```

Jalankan snippet `facts` lebih dulu pada server yang belum Anda kenal. Snippet ini
melaporkan OS, CPU, memori, disk, beban, alamat IP, package manager, init
system, dan tool yang terinstal, sehingga Anda (atau agen Anda) tahu perintah
mana yang cocok. Snippet ini juga mencantumkan apa yang perlu perhatian di
`warnings`. Jika diketik tanpa argumen di terminal, `komando snippet exec`
menanyakan snippet-nya, lalu servernya (dari daftar Anda); `komando snippet exec facts @web`
memeriksa banyak server sekaligus.

Jawabannya JSON (`-o json`). Selain data dasar (`os`, `os_version`,
`kernel`, `cpus`, `mem_total_mb`, `tools` ...), `data` tiap server punya
field berikut:

| Field | Artinya |
|-------|---------|
| `os_support` | `status` (`supported`, `extended`, `unsupported`, atau `unknown`: `extended` berarti Ubuntu Pro ESM atau Debian LTS), `standard_support_until`, `extended_support_until`, `extended_by` (`ubuntu-pro-esm`, `debian-lts`), `past_standard_support`, `esm_enabled` (Ubuntu), `dates_checked` |
| `updates` | `total`, `security`, `source`, `index_age_days`: update yang menunggu, dibaca dari indeks package server apa adanya (komando tidak menyegarkannya; snippet `pkg-security-refresh` yang melakukannya) |
| `reboot_required`, `reboot_packages` | reboot dibutuhkan, dan untuk package mana (Debian dan Ubuntu; `kernel` bila needrestart melihat kernel yang lebih baru dari yang berjalan); di dnf/yum dari `needs-restarting -r` |
| `services_need_restart` | service yang menjalankan kode lama, dari `needrestart` (atau `needs-restarting -s` di dnf/yum); `null` tanpa keduanya, atau tanpa sudo |
| `sudo_nopasswd`, `login_user` | user yang dipakai login, dan apakah sudo bekerja tanpa kata sandi: pemeriksaan yang sama dengan `komando test` |
| `key_exchange` | pertukaran kunci SSH yang dipakai koneksi: `protocol` (`ssh`), `name`, `post_quantum`, dan `hint` berisi yang perlu diubah di server bila belum pascakuantum ([Standar keamanan](security-standards.md#post-quantum)); tidak ada lewat WinRM |
| `disks` | setiap file system sungguhan: `mount`, `device`, `size_mb`, `used_mb`, `avail_mb`, dan `used_pct` |
| `docker` | `installed`, `version`, `daemon_reachable`, `server_version`, `swarm` (perannya: manager, worker, none), `containers_running` |
| `pm2` | aplikasi Node.js yang dijalankan PM2, di luar container: `daemon_users` (setiap user yang menjalankan PM2), `apps` milik user login (`name`, `status`, `pid`, `restarts`, `cpu_pct`, `memory_mb`), `other_users` |
| `listening` | `source` (`ss`, `netstat`, atau `/proc`), `process_names` (`all`, `own`, atau `none`), `ports[]` (`proto`, `address`, `port`, `process`, `pid`). Tanpa root atau sudo tanpa kata sandi, hanya program milik user sendiri yang punya nama |
| `custom_units` | `unit`, `enabled`, `active` untuk setiap service atau timer yang ditambahkan manual di `/etc/systemd/system` (bukan dari package); `failed_units` menghitung yang gagal |
| `warnings` | hal yang tidak boleh terlewat oleh agen, dalam kata-kata biasa |

Hanya nama yang disimpan, tidak pernah command line atau lingkungan (keduanya
bisa memuat kata sandi), dan teks yang tampak seperti secret disembunyikan.

### Hanya angkanya, cepat

```bash
komando snippet exec facts-only web1 -o json
```

`facts-only` hanya menjalankan probe yang cepat, dalam sekitar satu detik, untuk
aplikasi atau script yang melakukan polling: `load` (`load` 1, 5, dan 15 menit,
`cpus`), `mem` (`mem_total_mb`, `mem_available_mb`, `swap_total_mb`,
`swap_free_mb`), `disks` (`disks`, `disk_root_total_gb`,
`disk_root_used_pct`), dan `system` (`os`, `os_version`, `os_pretty`,
`uptime_sec`). Tanpa indeks package, Docker, port, unit, atau sudo; key dari
bagian lain dihilangkan. Key ssh-gate yang read-only bisa menjalankannya. Nilai
yang tidak dimiliki server adalah null; server tanpa `/etc/os-release` (macOS,
BSD) memberi `os` dan `os_version` dari `uname`.

`facts` hanya membaca. Snippet ini tidak pernah menyegarkan indeks package atau
memulai apa pun, dan memakai sudo hanya bila sudo sudah bekerja tanpa kata
sandi (tidak pernah memintanya).

### Arti "unknown"

Bila komando tidak bisa membaca sesuatu, JSON menyatakan `null`, tidak pernah `0`
atau `false`. Ini paling penting untuk update keamanan: server yang OS-nya sudah
lewat masa dukungan tidak mendapat update keamanan baru, jadi indeks package-nya
tidak menunjukkan yang menunggu. komando melaporkannya sebagai unknown, dengan
peringatan, bukan `0` yang menenangkan. Agen sebaiknya membaca `warnings` lebih
dulu.

### Asal tanggal dukungan

komando punya tabel kecil bawaan untuk Ubuntu LTS, Debian, RHEL dan turunannya
(Rocky, AlmaLinux, Oracle Linux, CentOS), Alpine, dan Amazon Linux, diambil dari
halaman rilis tiap vendor (sumbernya dicantumkan di
`internal/cli/host_facts_support.go`). JSON menampilkan tanggal pemeriksaannya
(`os_support.dates_checked`). Rilis yang tidak ada di tabel, seperti rilis
Ubuntu yang berumur pendek, adalah `unknown`. Untuk Ubuntu, komando juga
bertanya ke `pro status` apakah ESM menyala.

## Memeriksa kesehatan server

komando datang dengan pemeriksaan siap pakai (snippet bawaan). Jalankan salah
satunya di target mana pun:

```bash
komando snippet exec health @web                  # uptime, beban, memori, disk, service yang gagal
komando snippet list                              # semuanya, beserta apa yang dijalankannya
komando snippet list --category security          # satu kategori
komando snippet exec top-mem web1
komando snippet exec big-dirs web1 --var path=/srv
komando snippet exec oom all --var since=-2h
```

Jika diketik tanpa argumen, `komando snippet exec` menanyakan snippet-nya, lalu
targetnya.

| Kategori (`--category`) | Snippet |
|-------------------------|---------|
| system | `health`, `disk`, `inodes`, `memory`, `big-dirs`, `big-files`, `cron-all`, `time-sync` |
| process | `top-cpu`, `top-mem`, `process`, `oom` |
| network | `connections`, `firewall` |
| web | `nginx-test`, `nginx-sites`, `apache-test` |
| security | `auth-failures`, `last-logins`, `sshd-config`, `sudoers` |
| maintenance (ini mengubah sesuatu) | `apt-clean`, `drop-caches`, `journal-vacuum` |

Sebagian snippet punya isian dengan nilai default, misalnya `big-dirs` menerima
`--var path=/srv --var depth=2`. `komando snippet list` menampilkan isian tiap
snippet. Waktu mundur dari sekarang ditulis dengan minus (`since=-2h`), seperti
yang dibaca journalctl.

Pemeriksaan yang punya perintah sendiri tidak ada di tabel di atas:

| Pemeriksaan | Perintah |
|-------------|----------|
| port yang mendengarkan | `komando host ssh exec TARGET --sudo --read-only -- ss -tlnp` |
| sebuah nama di DNS | `komando host ssh exec TARGET -- getent hosts NAME` |
| sebuah URL menjawab | `komando host ssh exec TARGET -c "curl -sS -o /dev/null -w '%{http_code}\n' URL"` |
| service, unit yang gagal | `komando snippet exec svc-list TARGET` |
| satu service | `komando snippet exec svc-status TARGET --var unit=nginx` |
| kesalahan di journal | `komando host ssh exec TARGET --sudo -c "journalctl --no-pager -p err --since '1h ago'"` |
| update yang menunggu | `komando snippet exec pkg-upgradable TARGET` |
| update keamanan | `komando snippet exec pkg-security TARGET` |
| container | `komando snippet exec docker-ps TARGET` |
| cluster Kubernetes | `komando test CLUSTER` |
| sesi database | `komando database KIND query NAME` pada tampilan sesi server |
| sebuah cache | `komando test CONN` |
| pembersihan Docker | `komando snippet exec docker-prune-preview TARGET` |

Untuk menyimpan pemeriksaan sendiri, lihat [Snippet](commands.md#snippets-ready-made-and-saved-commands).

## Memeriksa jaringan dari server

Pemeriksaan ini berjalan *dari* server Anda, jadi Anda melihat apa yang mereka
lihat:

```bash
komando host ssh exec @web -- nc -z -w 5 10.0.0.5 5432    # bisakah tiap server membuka koneksi TCP?
komando host ssh exec web1 -c "curl -sS -o /dev/null -w '%{http_code}\n' https://example.com"
komando host ssh exec web1 --sudo --read-only -- ss -tlnp  # PROTO ... ADDRESS PROCESS
komando host ssh exec web1 -- getent hosts api.example.com
komando host ssh exec web1 -- dig +short MX example.com   # MX, TXT, CNAME, NS ... (butuh dig di server)
```

- `ss` menampilkan port yang mendengarkan; tambahkan `--sudo` untuk melihat nama
  prosesnya. Sistem kecil seperti busybox memakai `netstat`.
- `getent hosts` menampilkan alamat yang akan dituju server. `dig` menerima jenis
  record (A, AAAA, CNAME, MX, NS, TXT, SOA, SRV, PTR, atau CAA) dan harus
  terinstal di server.
- Batasnya adalah milik programnya sendiri: `nc -w 5` menyerah pada sebuah port
  setelah 5 detik, `curl --max-time 15` pada sebuah URL setelah 15 detik.
- Perintah yang tidak dikenal komando sebagai perintah baca saja bukan
  read-only: server yang dilindungi bertanya dulu.

## Batasan

- `facts` memakai sudo hanya bila sudo bekerja tanpa kata sandi; tidak pernah
  memintanya. Tanpa root atau sudo tanpa kata sandi, hanya program milik user
  sendiri di `ports` yang punya nama.
- `facts` tidak pernah menyegarkan indeks package, jadi `updates` sesegar indeks
  milik server itu sendiri.
- Tanggal dukungan mencakup Ubuntu LTS, Debian, RHEL dan turunannya, Alpine, dan
  Amazon Linux; rilis lain adalah `unknown`.
- `facts` hanya menyimpan nama, tidak pernah command line atau lingkungan.
- Snippet dengan isian menolak nilai `--var` yang diawali `-`, kecuali angka atau
  waktu mundur dari sekarang (lihat [Snippet](commands.md#snippets-ready-made-and-saved-commands)).

## Pemecahan masalah

| Kode kesalahan | Artinya | Yang perlu dilakukan |
|------------|---------|----------------------|
| `SNIPPET_NOT_FOUND` | tidak ada snippet dengan nama itu (exit 3) | lihat daftarnya dengan `komando snippet list`; sebagian pemeriksaan adalah perintah (tabel di atas) |
| `UNKNOWN_VAR` | `--var` menyebut isian yang tidak dimiliki snippet | periksa isiannya dengan `komando snippet list` |
