# Menjalankan perintah

Jalankan perintah dan script di satu atau banyak server, jalankan tugas panjang dalam sesi, dan simpan perintah yang sering dipakai.

## Menjalankan perintah

```bash
komando host ssh exec web1 -- uptime
```

```text
 10:42:01 up 34 days,  2:11,  1 user,  load average: 0.12, 0.08, 0.05
```

Jika diketik tanpa argumen di terminal, `komando host ssh exec` menanyakan server (dari daftar), lalu perintahnya.

Semua yang ada setelah `--` adalah perintahnya, dan perintah itu berjalan di semua server terpilih secara paralel. Satu kata adalah satu baris untuk login shell server, sama seperti `-c`: `exec @web -- 'df -h / | tail -1'`. Dua kata atau lebih adalah perintah beserta argumennya seperti yang diberikan shell Anda: komando memberi tanda kutip pada setiap kata untuk shell server (sh, atau PowerShell di server Windows), jadi `exec web1 -- grep -c -F 'a b' /etc/hosts` mencari `a b`, dan kata kosong tetap menjadi argumen kosong. `*`, `~`, `$`, `|`, atau `;` di dalam kata-kata itu adalah teks di server: agar shell server membacanya (pola, folder home server, variabel, pipe), berikan barisnya sebagai satu kata (`-- 'ls /var/log/*.gz'`) atau dengan `-c`. Sebelum perintah berjalan, komando menyebut setiap kata seperti itu (juga kata yang memuat `[` atau daftar kurung kurawal seperti `{a,b}`) di stderr dan di `meta.warnings`, menurut nomornya setelah `--` dan karakter yang dimuatnya, karena sebuah perintah bisa berhasil pada teks harfiahnya tanpa berkata apa pun: `-- rm -f '/tmp/*.log'` tidak menghapus apa pun dan keluar dengan 0. Kata yang diawali `~/` ditolak dengan `USAGE` sebelum perintah berjalan: tidak ada program yang membacanya sebagai folder home, dan `mkdir -p` akan membuat folder bernama `~`. `~` tunggal (`tr '~' _`) hanya mendapat catatan. Kata pertama `NAME=value` adalah nama program di server (exit 127): berikan variabelnya dengan `--env NAME=VALUE`. Di server Windows, perintah milik PowerShell sendiri menerima kata-katanya persis, dan membaca `*` dan `~` di path sendiri. komando menjalankan Windows PowerShell di sana (`powershell`, 5.1), yang meneruskan kata ke program native (sebuah `.exe`) menurut aturannya sendiri: kata kosong dibuang, dan kata yang memuat `"` bisa sampai ke program terpecah dua. `policy check -- WORDS` membaca kata-kata itu seperti exec mengirimnya ke server Unix. Flag komando sendiri ditulis sebelum `--`: `exec web1 -- uptime --dry-run` ditolak, karena `--dry-run` di sana akan menjadi bagian dari perintah dan perintahnya benar-benar berjalan. Bila perintah di server menerima flag seperti itu sendiri (`apt-get upgrade --dry-run`), berikan sebagai satu string dengan `-c`.

`--` wajib ada: `komando host ssh exec web1 apt-get install -y nginx` adalah kesalahan penggunaan (exit 2) dan tidak menjalankan apa pun, karena komando akan membaca `-y` sebagai `--yes` miliknya sendiri. Hal yang sama berlaku untuk setiap perintah yang menyerahkan kata-kata ke program lain: `cluster kubernetes exec`, `cluster kubernetes shell`, `cluster kubernetes raw`, dan `cache redis raw`.

```bash
komando host ssh exec @web -P 20 -- 'df -h / | tail -1'           # sampai 20 server sekaligus
komando host ssh exec tag:prod --sudo -- systemctl is-active nginx
komando host ssh exec db1 --read-only -- 'df -h /var/lib/postgresql'   # SQL sendiri: komando database postgres query
komando host ssh exec web1 -c "grep -c -F -x 'a b' /tmp/list.txt"       # tanda kutip di dalamnya: satu string dengan -c
```

| Flag | Fungsinya |
|------|-----------|
| `-c`, `--cmd 'COMMAND'` | Berikan perintah sebagai satu string, bukan setelah `--`. |
| `-s`, `--sudo` / `--sudo-user NAME` | Jalankan sebagai root, atau sebagai user lain (memakai kata sandi `--sudo-credential` server bila diatur). |
| `-C`, `--dir PATH` | Jalankan di folder ini di server. |
| `-e`, `--env KEY=VALUE` | Ekspor sebuah variabel lebih dulu (bisa diulang; koma tetap menjadi bagian nilai). |
| `--timeout 10m` | Batas waktu per server (default 5m). |
| `-P`, `--parallel 20` | Berapa server sekaligus (default 10). |
| `--fail-fast` | Jangan mulai server lagi setelah kegagalan pertama. |
| `--stream` | Cetak output secara langsung, saat datang, satu baris utuh sekali waktu (di JSON: satu event per baris). |
| `--stdin-file FILE` | Kirim file lokal sebagai input perintah (`-` = input komando sendiri). |
| `--pty` | Beri perintah sebuah terminal (sebagian tool membutuhkannya). |
| `--read-only` | Nyatakan perintah hanya melihat (lihat di bawah). |

### Hasil dan exit code

Setiap server mendapat output, kesalahan, exit code, dan waktu jalannya sendiri. Bila perintah gagal di server mana pun, komando keluar dengan 5. Bila komando tidak bisa tersambung atau login, komando keluar dengan 4, kecuali saat server tidak menjawab dalam `--connect-timeout` (`CONNECT_TIMEOUT`): itu keluar dengan 7, seperti timeout lainnya.

Dengan `-o text`, satu server dicetak seperti `ssh`: outputnya, errornya, dan penutup `Error: server web1 failed (exit 3)` saat gagal. Beberapa server mendapat satu blok masing-masing:

```text
=== web1 [ok, exit 0]
active
=== web2 [failed: exit 3]
[stderr] inactive
Error: 1 of 2 failed: web2 (exit 3)
```

Dengan `--fail-fast`, server yang tidak pernah dimulai dilaporkan sebagai skipped, bukan gagal. Dengan `--parallel 1`, server berjalan satu per satu, menurut urutan nama. Output yang lebih panjang dari `--max-output` (256 KiB per stream) dipotong, dan komando menyatakannya.

### Saat koneksi putus

Kadang tautan ke server putus saat perintah berjalan: VPN terputus, Wi-Fi berganti, firewall memutus koneksi. komando lalu tidak bisa tahu bagaimana perintah berakhir. Hasil server itu menyatakannya:

- kode kesalahan `CONNECTION_LOST`, exit code 4 (server lain mempertahankan hasilnya sendiri; exit code terburuk yang menang, seperti biasa);
- output yang tiba sebelum putus, dengan `exit_code` -1 (tidak diketahui);
- di mode teks: `=== web2 [failed: connection lost, outcome unknown]`.

Perintah mungkin masih berjalan di server, atau mungkin sudah selesai. Jangan jalankan lagi dulu (upgrade atau migrasi dua kali bisa merugikan). Lihat dulu, dengan perintah read-only: file lognya, `ps`, atau perubahan yang seharusnya dibuatnya:

```bash
komando host ssh exec web2 --read-only -- 'tail -20 /var/log/unattended-upgrades/unattended-upgrades.log'
komando host ssh exec web2 --read-only -- 'ps -ef | grep -v grep | grep apt'
```

Bila server berhenti menjawab (VPN yang hilang tanpa kabar), komando mengetahuinya dalam sekitar semenit alih-alih menunggu `--timeout`.

Ini berbeda dari:

| Apa yang terjadi | Kode kesalahan | Exit |
|------------------|-----------|------|
| tidak bisa tersambung sama sekali (perintah tidak pernah dimulai) | `CONN_UNREACHABLE`, `CONNECTION_REFUSED`, `AUTH_FAILED`, ... | 4 |
| tautan putus sebelum perintah dimulai (tidak berjalan) | `CONNECTION_LOST`, pesan menyatakan "it did not run" | 4 |
| tautan putus saat perintah berjalan (hasil tidak diketahui) | `CONNECTION_LOST` | 4 |
| perintah berjalan dan gagal | `COMMAND_FAILED` (per server: `exit_code`-nya) | 5 |
| perintah berjalan lebih lama dari `--timeout` (komando menghentikannya) | `TIMEOUT` | 7 |

Di satu server Linux atau Unix, [sesi](#long-tasks-sessions) tetap berjalan di server, menyimpan output dan exit code-nya di sana, dan `--attach ID` membaca lanjutannya setelah putus.

### Server yang dilindungi dan `--read-only`

Di server yang dilindungi, perintah bertanya dulu (di terminal, komando bertanya kepada Anda; agen AI atau script menambahkan `--yes` setelah seseorang setuju; lihat [Keamanan](safety.md)), kecuali ditambahkan `--read-only` untuk menyatakan perintah hanya melihat.

`--read-only` adalah allowlist yang ketat, di setiap server: perintah berjalan hanya bila komando mengetahui setiap bagiannya hanya membaca. Yang lain ditolak dengan `READ_ONLY_VIOLATION`; hilangkan `--read-only` dan konfirmasikan perubahannya. Yang lolos:

- Tool baca biasa: `cat`, `tail`, `head`, `ls`, `stat`, `df`, `du`, `free`, `uptime`, `ps`, `grep`, `wc`, `id`, `jq`, dan sejenisnya, juga dalam pipe, loop `for`, atau setelah `sh -c`.
- Tool yang ditentukan opsinya, dengan opsi yang diketahui komando membaca: `find` tanpa `-delete`/`-exec`, `sed -n`, `sort`, `awk` yang hanya mencetak, `journalctl`, `dmesg`, `ss`, `tar -t`, `openssl x509`. Opsi panjang ditulis lengkap (`--quiet`, bukan `--qui`): tool membaca nama yang dipersingkat sebagai opsi apa pun yang diawali itu, `sed --in` sebagai `--in-place`.
- Perintah dengan sub-perintah, dalam bentuk yang membaca: `systemctl status`, `is-active`, `list-units`, `show`; `docker ps`, `logs`, `inspect`, `stats`; `kubectl get`, `describe`, `logs`, `top`; `ip addr`, `ip route`; `iptables -L`/`-S`; `apt list`, `dpkg -l`, `rpm -q`; `nginx -t`, `sshd -T`. Sub-perintah yang tidak dikenal komando ditolak, tidak diloloskan.
- `sudo -n`, `sudo -u USER`, `timeout 10`, `nice`, `env NAME=VALUE`, `time`, dan `xargs` (dengan tool baca biasa) di depan perintah seperti itu, serta `set -e`, `-u`, dan `-o pipefail`.

Yang tidak lolos, selain perubahan yang jelas (`rm`, `tee`, `> file`, `sed -i`, `systemctl restart`, `apt install`): program yang tidak dikenal komando (tool buatan sendiri, `curl`, `wget`, `nc`), `git` (konfigurasi repository sendiri bisa menjalankan program pada `git status` atau `git diff`), opsi atau sub-perintah yang belum dikenalnya, `kubectl --kubeconfig` dan pengaturan klien lainnya, `sudo -E`, kurung kurawal tanpa kutip (`{a,b}`), `${x@P}` dan expansion lain yang dievaluasi bash, `let`, `printf -v`, `test -v`, `set -x`, `psql` dan `mysql` (tidak ada yang menahannya pada transaksi read-only; pakai `komando database KIND query`, yang menahannya), dan mengatur variabel dengan nama huruf besar (`PATH`, `PS4`, `TAR_OPTIONS`, `KUBECONFIG` ...: program membaca nama seperti itu sebagai pengaturan atau kode) dengan `NAME=`, `export`, `read`, `for`, atau `-e`. Pakai nama dengan huruf kecil (`-e dir=/var/log -- 'du -sh $dir'`); `LANG`, `LC_*`, `TZ`, `TERM`, dan `COLUMNS` tidak masalah. Perintah yang memakai nilai `-e` tidak punya tanda kutip ganda: di `"$dir"` nilainya satu kata yang tidak bisa diperiksa komando. Nilai dengan `*`, `?`, `[`, `{`, `~`, atau backslash ditolak: bash akan meng-expand-nya menjadi nama yang tidak terlihat komando. `kubectl config view --raw` juga ditolak: perintah itu mencetak kredensial kubeconfig. Untuk keadaan server, pembacaan komando sendiri tidak butuh perintah shell sama sekali: `komando snippet exec logs`, `snippet exec docker-ps`. `cluster kubernetes exec` memeriksa `--read-only`-nya dengan cara yang sama.

Perintah yang tidak bisa diikuti komando ditolak dengan cara yang sama: `eval`, `source`, nama perintah di dalam variabel (`$X file`), shell atau python yang membaca script yang tidak terlihat (`... | sh`, `python3 -c`). Teks setelah `sh -c` atau `bash -lc` diperiksa seperti perintahnya. Dengan `--stdin-file`, inputnya juga diperiksa, jadi `--read-only --stdin-file check.sh -- 'bash -s'` berfungsi bila script hanya melihat. `exec --script --read-only` membutuhkan shell sebagai interpreter (`sh`, `bash -eu`). Argumen script (`--arg`, atau kata setelah `bash -s --`) ditolak di bawah `--read-only`: taruh nilainya di dalam script. Argumen yang tidak terlihat pemeriksaan (`find /data $X`) ditolak untuk perintah yang argumennya menentukan apa yang dilakukannya (`find`, `sed`, `sort`, `kubectl` ...); nilai `-e` diisi lebih dulu. Input lain (CSV untuk `wc`) adalah data dan tidak dibaca sebagai perintah.

komando memblokir perintah yang merusak (`rm -rf /`, `mkfs`, `reboot`, `DROP DATABASE`, ...) di mana pun kecuali seseorang mengizinkannya. Lihat [Keamanan](safety.md).

### Meneruskan kata sandi ke perintah

Kata sandi untuk perintah jarak jauh bisa datang dari vault, sehingga tidak pernah diketik atau ditampilkan: `-e DB_PASS=credential:prod-db`. komando mengisi nilainya dalam perjalanan ke server. Nilai itu menuju perintah lewat inputnya, bukan command line-nya, jadi user lain di server tidak melihatnya di `ps` dan tidak ditulis ke log sudo. Nilai yang bukan dari vault ada di command line seperti biasa.

### Waktu, ukuran, dan flag KEY=VALUE

Setiap flag yang menerima waktu membacanya dengan cara yang sama: angka dan satuan, seperti `30s`, `10m`, `2h`, `1h30m`, atau `7d`. Angka tanpa satuan ditolak (`--older-than 30` bisa berarti detik atau hari), kecuali `0`.

Setiap flag ukuran (`--max-bytes`, `--max-output`) menerima byte (`1048576`) atau ukuran dengan satuan: `256KiB`, `10MB`, `1GB`. KB dan KiB sama-sama berarti 1024 byte, MB dan MiB sama-sama 1024 KiB.

Flag KEY=VALUE (`--env`, `--label`, `--option`) menerima satu pasangan setiap kali; ulangi untuk lebih banyak: `--label team=ops --label env=prod`. Nilai mempertahankan komanya (`--option hosts=a,b`), dan `KEY=` kedua setelah koma ditolak, jadi `--option a=on,b=x` tidak pernah dibaca sebagai satu nilai.

### Berapa banyak: `--limit`

Setiap perintah daftar menerima `-n/--limit N`, jumlah item paling banyak yang ditampilkan (di perintah `cluster` hanya `--limit`, karena `-n` di sana adalah namespace). Perintah yang berjalan di beberapa server menghitung per server. Tanpa `--limit`, daftar menampilkan seperti biasanya: semuanya, atau default yang disebut help-nya (`audit` 50). `--limit 0` menampilkan semuanya di tempat help menyatakannya. Saat daftar berhenti di batasnya, JSON punya `meta.truncated: true` dan `-o text` mencetak di stderr `Note: showing the first N; --limit 0 shows all` (sebagian perintah menaruh catatan potongnya sendiri di outputnya).

### Nama lain

Help menampilkan satu nama per perintah. Bentuk jamak dan kata yang sering diketik orang (`servers`, `databases`, `ls` untuk `list`) menemukan perintah yang sama, dan `komando schema NAME` menyatakan perintah mana yang dijalankan sebuah nama.

## Menjalankan script lokal

`komando host ssh exec TARGET --script FILE` mengirim file script dari komputer ini ke server dan menjalankannya. Tidak ada yang tertinggal di disk server.

```bash
komando host ssh exec @web --script ./deploy.sh --arg v1.2.3 --sudo
komando host ssh exec db1 --script ./backup.py --interpreter python3
```

Interpreter berasal dari baris `#!` script, atau dari `--interpreter` (kalau tidak, `sh`). Nilai `--arg` sampai ke script sebagai `$1`, `sys.argv[1]`, `$ARGV[0]`, dan seterusnya, untuk sh, bash, python, perl, ruby, dan node sama saja. Script dikirim sebagai input interpreter, jadi `--stdin-file` dan `--pty` tidak cocok dengan `--script`. Lewat `env` (`#!/usr/bin/env -S bash -e`), program setelah opsi env sendiri adalah interpreter, dengan argumennya. Script yang memuat nilai yang disembunyikan komando (`[hidden]`) ditolak (`HIDDEN_VALUE`), begitu juga file seperti itu yang diberikan ke `exec --stdin-file`.

## Tugas panjang (sesi)

Di satu server Linux atau Unix (tanpa `--pty`), `exec` menjalankan perintah dalam *sesi* di server. Sesi terus berjalan bila Anda terputus, dan menyimpan output serta exit code-nya di sana. `exec` mencetak ID sesi lebih dulu (baris JSON pertama), menunggu `--wait` (default 1 menit), lalu mengembalikan output dan exit code. Bila proses masih berjalan, `exec` keluar dengan 7 (`SESSION_WAIT_TIMEOUT`) dengan `next_from`, byte tempat pembacaan dilanjutkan.

```bash
komando host ssh exec web1 -- 'tar czf /backup/www.tgz /var/www'
komando host ssh exec web1 --sudo --wait 10m -- 'apt-get update && apt-get -y upgrade'
komando host ssh exec db1 --script ./migrate.sh --arg v2           # script dari komputer ini
komando host ssh exec db1 --sudo-user postgres --stdin-file ./fix.sql -- 'psql app'
komando host ssh exec web1 --log-max 100MiB -- ./noisy.sh          # server menyimpan output sebanyak ini paling banyak
komando host ssh exec web1 --attach ID                             # baca sisanya, tunggu --wait sampai selesai
komando host ssh exec web1 --attach ID --offset 4096               # hanya yang baru: next_from dari pembacaan terakhir
komando host ssh exec web1 --attach ID1,ID2                        # beberapa sesi di server yang sama
komando host ssh exec web1 --attach ID --stop                      # hentikan (TERM; --signal KILL untuk penghentian paksa)
komando host ssh exec web1 --attach ID --remove                    # hapus folder sesi yang sudah selesai
```

Baik diketahui:

- `--attach` bekerja pada satu server, yaitu server yang disebut exec yang memulai sesi.
- Sesi yang sudah berakhir dan dibaca sampai akhir dihapus oleh yang memulainya; sesi lain dibersihkan setelah 7 hari.
- Bila run tidak meninggalkan proses di grup prosesnya sendiri (process group), `exec` menunggu sampai 20 detik lagi untuk server yang lambat menulis output. Bila run berakhir saat outputnya mungkin masih ditulis (proses yang dimulainya di latar belakang masih memegang output itu, atau server tetap lambat), `exec` menyebutnya dalam peringatan (`meta.warnings` di JSON, dengan `next_from`): output yang ditampilkan mungkin belum lengkap. Sesi itu lalu tetap ada sampai sebuah pembacaan menemukan outputnya utuh, dan `--attach ID --offset N` membaca sisanya setelah penulisnya selesai; `next_from` lalu datang juga dengan exit 0. Di server tanpa `setsid`, komando tidak bisa mengetahuinya dan memberi peringatan setelah 3 detik. Proses yang memegang output di grup proses lain (`setsid server &`) membuat `exec` baru kembali setelah sekitar 23 detik; dengan `--wait` yang lebih pendek dari itu, `exec` keluar dengan 7 dan `--attach ID` memberi exit code-nya.
- `--stop` dan `--remove` adalah perubahan: server yang dilindungi bertanya dulu, dan key read-only tidak boleh memakainya, begitu juga `--read-only` (`USAGE`). `--stop` hanya berfungsi dari komputer yang memulai proses (di tempat lain `SESSION_RECORD_MISSING`); proses yang dimulai dengan `--sudo` dihentikan lewat sudo sebagai user yang sama. `--remove` menolak sesi yang berjalan (`SESSION_BUSY`): hentikan dulu.
- Proses yang dihentikan menyimpan outputnya sampai penghentian, dan `--attach ID` menyatakan bahwa ia dihentikan dan dengan sinyal apa. `--signal KILL` tidak memberi proses kesempatan berakhir: output yang masih dipegang server bisa hilang. Setelah penghentian atau `--timeout`, bila sebuah proses dari run itu bertahan lebih lama dan masih memegang output terbuka, sampai 4 KiB output terakhir run itu bisa hilang: tidak ada yang menulis ke sesi setelah ia berakhir. `--signal` menerima TERM atau KILL: proses dalam sesi mengabaikan INT dan QUIT (ia berjalan di latar belakang) dan HUP (nohup). Proses yang masih berjalan 5 detik setelah penghentian memberi `SESSION_STILL_BUSY`: mungkin ia masih berakhir, jadi tunggu dengan `--attach ID --wait`; pakai `--signal KILL` hanya bila ia menjebak atau mengabaikan TERM.
- Sesi menggabungkan stdout dan stderr menjadi satu output: hasil `exec` satu server tidak punya stderr terpisah.
- `--sudo` memakai kata sandi `--sudo-credential` server bila ada. Kata sandi dikirim sebagai input (tidak pernah di command line) dan menunggu di file privat yang hanya bisa dibaca user sesi. Proses lebih dulu menanyakan ke sudo apakah butuh kata sandi: bila tidak, file dihapus tanpa dibaca; bila ya, sudo membacanya sebelum perintah dimulai. Bagaimanapun perintah tidak pernah bisa membacanya.
- Folder sesi adalah `~/.komando/sessions/ID` di server, dimiliki user login (folder 0700, file 0600). Folder yang berupa link, atau yang bisa ditulis orang lain, ditolak (`SESSION_FOLDER_DENIED`).
- Proses di beberapa server (`@web`), dengan `--pty`, atau di server Windows tidak berada dalam sesi: ia berakhir bersama koneksi. Jalankan sekali per server, atau tanpa `--pty`, untuk mendapat sesi.
- Saat koneksi putus (`CONNECTION_LOST`), proses dalam sesi tetap berjalan: baca dengan `--attach ID`, jangan jalankan lagi.

## Snippet (perintah siap pakai dan tersimpan)

Snippet adalah perintah tersimpan. komando datang dengan yang siap pakai (`health`, `disk`, `memory`, dan lainnya; lihat [Kesehatan](health.md)), dan snippet sendiri bisa disimpan di sampingnya.

```bash
komando snippet list                                  # bawaan dan tersimpan
komando snippet list --category saved                 # hanya milik Anda sendiri
komando snippet create restart-app 'systemctl restart {{app}}' --needs-sudo
komando snippet create disk-of 'df -h {{path=/}}' --read-only --desc 'Disk use of a path'
komando snippet exec restart-app @web --var app=shop
komando snippet exec disk-of web1 --var path=/srv
komando snippet remove disk-of
```

- `{{app}}` adalah isian yang diisi dengan `--var app=...`. `{{path=/}}` punya nilai default.
- komando memperlakukan snippet sebagai perubahan, jadi server yang dilindungi bertanya dulu, kecuali disimpan dengan `--read-only` karena hanya melihat. Snippet read-only diperiksa seperti `exec --read-only` saat disimpan. Bila, dengan isiannya terisi, snippet tidak lagi lolos pemeriksaan itu, snippet berjalan sebagai perubahan.
- Nilai `--var` tidak boleh diawali `-`, karena program akan membacanya sebagai opsi (`OPTION_LIKE_VAR`). Tulis path seperti itu sebagai `./-name`. Angka atau waktu relatif (`-5`, `-2h`) tidak masalah.
- Nama bawaan (`disk`, `health`, ...) tidak bisa dipakai ulang. Ganti snippet buatan sendiri dengan `--overwrite`.
- `--var` yang tidak punya isian di snippet ditolak (`UNKNOWN_VAR`), jadi salah ketik tidak pernah menjalankan snippet dengan nilai default-nya.
- `snippet exec --no-sudo` melewati sudo bahkan saat snippet memintanya.

## Di terminal: komando menanyakan apa yang kurang

Hanya ada satu cara memakai komando: `komando NOUN VERB [TARGET] [FLAGS]`. Di terminal Anda sendiri, hilangkan sesuatu dan komando menanyakannya, satu baris sekali waktu, di layar biasa (scrollback menyimpannya):

```text
$ komando host ssh show
   1  web1  ubuntu@10.0.0.5
   2  web2  ubuntu@10.0.0.6
TARGET: 1
$ komando host ssh show web1
...
Next time: komando host ssh show web1
```

- Komando hanya menanyakan apa yang dibutuhkan perintah: argumen yang kurang, flag yang wajib, dan beberapa nilai yang membuat perintah tidak berguna tanpanya (SQL dari `database KIND query`, perintah dari `exec`). Labelnya adalah nama sebenarnya: `CONN (database):`, `TARGET:`, `--old:`. `?` menjelaskan pertanyaannya; Enter mengambil default di dalam kurung siku.
- Daftar berasal dari apa yang diketahui komando: nomor memilih satu baris, sebagian nama mempersempit daftar, dan selector (`@web`, `tag:db`) atau nama baru diambil seperti diketik. Dengan satu item yang tidak dilindungi, komando memakainya dan menyatakannya (`Using prod-db (the only one of your databases)`); yang dilindungi tidak pernah dipilihkan otomatis. Dengan nol, komando menyatakan cara menambahkannya.
- Komando lalu menampilkan seluruh baris (`$ komando ...`). Pembacaan langsung berjalan. Perubahan bertanya `Run it? [y/N, d = --dry-run first]` (Enter berarti Tidak; `d` menampilkan apa yang akan dilakukannya dan bertanya lagi). Yang menghapus untuk selamanya meminta Anda mengetik nama apa yang hilang (atau jumlahnya). Target yang dilindungi menanyakan pertanyaan lazimnya ``web1 (protected): about to run `komando ...`, which can change it. Continue? [y/N]`` sebagai gantinya.
- `komando host ssh add` (atau `vpn KIND add`, `database KIND add`, `cache redis add`, `queue kafka add`, `storage s3 add`, `cluster kubernetes add`, `registry oci add`) yang diketik tanpa argumen menanyakan pertanyaan khas jenis itu: jenis apa, nama, alamat atau bagian URL, user, port, cara login, dan apakah ini production. Kata sandi tidak pernah ditanyakan di sini: perintahnya menanyakannya sendiri, disembunyikan (`--ask-password`). Kata sandi yang ditempel bersama alamat (`root:secret@10.0.0.5`) dikeluarkan sebelum digambar. Setelah penambahan, `komando test` menunjukkan bahwa server menjawab; bila tidak, komando menyebut perintah untuk mengubah, menguji lagi, atau menghapusnya.
- Ctrl-C pada sebuah pertanyaan menghentikannya dan tidak ada yang berjalan. komando tidak pernah menambahkan `--yes`, `--allow-dangerous`, `--reveal`, atau `--write`.
- Setelah perintah yang dijalankan berakhir dengan baik, komando bisa menyebut apa yang biasanya berikutnya, dalam satu baris di stderr dengan paling banyak tiga perintah (`Next: komando test prod-db`). Setiap add, edit, rename, dan remove punya satu. Tidak ada "berikutnya" yang dicetak di stdout; script dan agen membaca `data.next`. `komando host ssh show web1` (`database KIND show`, `vpn KIND show`, `group list GROUP`, `credential key show`, `credential password show`, `config get`) berakhir dengan perintah untuk item itu.

`komando` saja menampilkan perintah menurut kelompok, START lebih dulu. Perintah yang diketik lengkap berjalan seperti biasanya. Tidak ada yang pernah ditanyakan kepada agen AI, script, pipe, job CI (`CI` diatur), terminal dumb (`TERM=dumb`), atau output JSON: mereka mendapat kesalahan `USAGE` biasa yang menyebut apa yang kurang.

## Shell interaktif (untuk manusia)

```bash
komando host ssh shell web1             # login, dengan status line lebih dulu
komando host ssh shell web1 --dry-run   # menampilkan server, alamat, user, dan jalur --via; tidak menyambung apa pun
```

`shell` membawa Anda login ke server, lewat jalur `--via`-nya (VPN dan bastion) bila punya. Di dalam shell Anda bisa mengetik apa pun, jadi di server yang dilindungi komando bertanya `[y/N]` dulu, seperti `database KIND shell` pada conn yang dilindungi. Shell butuh orang di terminal: agen dan script mendapat `NEEDS_TERMINAL` dan memakai `exec` sebagai gantinya.

### Di mana saya? (status line)

Saat perintah diketik sendiri, komando mencetak satu baris yang menyatakan di mana Anda bekerja, sebelum tersambung. Ini dilakukan untuk perintah yang Anda tetap di dalamnya: `shell`, `database KIND shell`, `cluster kubernetes shell`, `cluster kubernetes tunnel start`, dan `cluster kubernetes raw -- logs -f`.

```text
komando: shell on web1 (deploy@10.0.1.5) via vpn office → bastion
komando: shell on db1 (root@10.0.0.5) · PROTECTED
komando: psql on prod-db (read-only) via bastion
komando: forwarding 127.0.0.1:8080 → svc/api:80 on prod-k8s (Ctrl-C stops)
komando: following logs on web1, web2 (Ctrl-C stops)
```

- `via` adalah jalan ke sana: VPN lebih dulu, lalu bastion.
- Server atau database yang dilindungi menyatakan `PROTECTED`, dengan warna merah kecuali `NO_COLOR` diatur.
- Di terminal yang tidak bisa menampilkannya (`TERM=dumb`, atau locale seperti `LANG=C` yang bukan UTF-8), komando menulis tanda di baris miliknya sendiri (kesalahan, hint, peringatan) dalam ASCII: `+` untuk ✓, `x` untuk ✗, `*` untuk ●, `->` untuk →, `-` untuk ·. Hasil (file, baris, baris log) selalu ditampilkan apa adanya.
- Saat `shell` atau `database KIND shell` berakhir, satu baris lagi menyatakan bagaimana: `komando: left web1 (exit 0, 12m)` atau `komando: connection to web1 lost after 3m`.
- Saat perintah menyambungkan VPN dengan sendirinya, komando menyatakan bahwa VPN tetap aktif dan cara menghentikannya.

Baris-baris ini menuju stderr, dan hanya untuk orang di terminal. Agen, script, dan pipe tidak pernah mendapatkannya, dan output JSON tidak berubah.

## Melihat apa yang masih berjalan

Sebagian hal terus berjalan setelah perintah yang memulainya: VPN (dari `vpn KIND start`, atau disambungkan oleh sebuah perintah), login server yang disimpan `komando test`, tunnel, atau sesi exec di server. `komando status` mencantumkan semuanya:

```bash
komando status
```

```text
KIND    NAME                   DETAIL                                             SINCE
vpn     office                 used 3m ago, closes in 26m if unused               42m
login   web1                   kept for 7h more (`komando test web1 --end` ends it)   1h
aws     dev,ops                SSO login, kept for 3h more (`komando logout aws --profile dev` ends it)   1h
tunnel  t1108-195255-ab12cd34  127.0.0.1:5433 → prod-db                            2h
exec    mfrggzdfmztwq2lknnwg23tpobyxe43uovwgy3tjnrswy5dxnzsxs  web1: tar czf /backup/www.tgz /var/www             15m
exec sessions run on their servers: `komando host ssh exec TARGET --attach ID` shows how one ended or reads on
```

Bila tidak ada yang berjalan, komando menyatakan `nothing running: no VPN sessions, server logins, tunnels or exec sessions`.

- Perintah ini tidak menghubungi apa pun, jadi cepat dan berfungsi offline.
- Sesi exec tetap ada di daftar sampai `komando host ssh exec TARGET --attach ID --remove` (atau pembacaan sampai akhir oleh yang memulainya) menghapusnya. Apakah masih berjalan hanya diketahui di servernya, yang ditanyakan `--attach ID`.
- Agen mendapat hal yang sama sebagai JSON (`vpns`, `logins`, `aws_logins`, `tunnels`, `exec_sessions`). `status --changed` hanya memberi `stamp` ([Membaca lagi hanya setelah ada perubahan](#read-again-only-after-a-change)).
- VPN yang menganggur menutup setelah `vpn_idle` (lihat [Pengaturan](settings.md)).

### Menampilkannya di prompt shell

`komando status --short` mencetak catatan singkat seperti `vpn:2 tun:1` (berapa VPN dan tunnel yang aktif), atau tidak ada bila tidak ada yang berjalan, sehingga prompt bisa menampilkannya terus-menerus. Tambahkan sendiri; komando tidak pernah mengubah file shell.

zsh (juga dengan oh-my-zsh), di `~/.zshrc`:

```zsh
setopt PROMPT_SUBST
RPROMPT='$(komando status --short)'
```

bash, di `~/.bashrc`:

```bash
PS1='$(p=$(komando status --short); [ -n "$p" ] && echo "[$p] ")'"$PS1"
```

starship, di `~/.config/starship.toml`:

```toml
[custom.komando]
command = "komando status --short"
when = true
```

Perintah ini hanya membaca nomor proses yang disimpan komando di samping store-nya (tanpa nama, tanpa kunci, tanpa jaringan, tanpa menulis apa pun), tidak mencetak JSON dan tidak pernah gagal, jadi aman dijalankan pada setiap prompt. Ini petunjuk cepat: VPN yang baru saja crash bisa tetap tampil sampai perintah komando berikutnya. `komando status` adalah pemeriksaan penuhnya.

### Membaca lagi hanya setelah ada perubahan

`komando status --changed` mencetak sebuah stamp yang berubah bila catatan komando (server, credential, pengaturan, log audit) atau apa yang berjalan (sesi VPN, tunnel, login) mungkin berubah. Aplikasi atau script yang menampilkan data komando menyimpan stamp terakhir, menjalankan perintah ini sesering yang perlu, dan membaca sisanya lagi hanya bila stamp-nya baru:

```bash
komando status --changed -o json
```

```json
{
  "ok": true,
  "command": "status",
  "data": { "stamp": "3f9c0a61d2e84b7a9c15e2f0b6d47a83" },
  "meta": { "contract": 3, "version": "…", "duration_ms": 4 }
}
```

Dalam teks, perintah ini hanya mencetak stamp-nya. Stamp dihitung dari file saja (file store, file apa yang berjalan, dan versi komando): perintah ini tidak pernah membuka store, jadi tidak meminta kunci atau passphrase dan biayanya kira-kira satu kali komando dijalankan. Penulisan, perubahan apa yang berjalan, restore, pemindahan store, dan update komando masing-masing mengubahnya.

Stamp adalah petunjuk untuk menggambar ulang layar, bukan pemeriksaan:

- Stamp yang sama berarti catatan kemungkinan besar tidak berubah. Penulisan pada saat yang sama dengan ukuran file yang sama adalah satu-satunya yang bisa terlewat, jadi baca lagi juga dengan timer lambat (misalnya setiap lima menit) dan setiap kali pengguna bertindak.
- Stamp tidak melihat proses VPN atau tunnel yang berhenti sendiri, atau login AWS IAM Identity Center yang dibuat di luar komando (`aws sso login`): `komando status` adalah pemeriksaan penuhnya.
- Stamp tidak pernah menyatakan bahwa suatu nilai masih berlaku atau bahwa tidak ada orang lain yang mengubah store. Stamp tidak memberi tahu apa pun yang tidak bisa dibaca proses milik Anda dari waktu file itu sendiri.

`--changed` dan `--short` menjawab pertanyaan yang berbeda: berikan salah satunya.

## Batasan

- `--` sebelum kata-kata perintah wajib ada untuk setiap perintah yang menyerahkan kata-kata ke program lain; flag komando sendiri ditulis sebelumnya.
- Output yang lebih panjang dari `--max-output` (256 KiB per stream) dipotong.
- `--timeout` berlaku per server (default 5m); sesi adalah jalan untuk melewatinya (ia berlanjut setelah `--wait`).
- `--read-only` hanya menjalankan perintah yang diketahui komando hanya membaca, di setiap target; argumen script (`--arg`, kata setelah `bash -s --`) ditolak di bawahnya.
- `exec --script` tidak bisa digabung dengan `--stdin-file` atau `--pty`.
- Nilai `--var` snippet tidak boleh diawali `-` (kecuali angka atau waktu mundur dari sekarang).
- Nama snippet bawaan tidak bisa dipakai ulang untuk snippet sendiri.
- `shell` dan pertanyaan untuk argumen yang kurang butuh orang di terminal: tidak ada yang ditanyakan kepada agen AI, script, pipe, job CI (`CI` diatur), terminal dumb (`TERM=dumb`), atau output JSON.
- `komando status` mencantumkan sesi exec dari catatan komando sendiri; hanya `host ssh exec TARGET --attach ID` yang bertanya ke server.

## Pemecahan masalah

| Kode kesalahan | Artinya | Yang perlu dilakukan |
|------------|---------|----------------------|
| `USAGE` | argumen hilang, atau kata-kata perintah tidak ada setelah `--` (exit 2) | baca contoh di kesalahan; taruh perintah setelah `--` |
| `COMMAND_FAILED` | perintah berjalan dan gagal di sebuah server (exit 5) | baca output dan `exit_code` server itu |
| `CONNECTION_LOST` | tautan putus; perintah mungkin masih berjalan, atau sudah selesai (exit 4) | lihat dulu dengan perintah read-only; proses dalam sesi tetap berjalan: `host ssh exec --attach ID` membacanya |
| `CONNECT_TIMEOUT` | server tidak menjawab dalam `--connect-timeout` (exit 7) | periksa alamat dan jalur `--via` |
| `TIMEOUT` | perintah berjalan lebih lama dari `--timeout`; komando menghentikannya (exit 7) | naikkan `--timeout`, atau jalankan dalam sesi (ia berlanjut setelah `--wait`) |
| `READ_ONLY_VIOLATION` | `--read-only`, tetapi perintah mengubah sesuatu atau komando tidak bisa mengikutinya (exit 6) | hilangkan `--read-only`; server yang dilindungi lalu bertanya dulu |
| `HIDDEN_VALUE` | script atau `--stdin-file` memuat nilai yang disembunyikan komando (`[hidden]`) | taruh `credential:NAME` di `-e` sebagai gantinya |
| `SESSION_WAIT_TIMEOUT` | proses dalam sesi masih berjalan setelah `--wait` (exit 7) | `komando host ssh exec TARGET --attach ID --offset N` membaca lanjutannya |
| `SESSION_BUSY` | `--remove` pada sesi yang berjalan | `--attach ID --stop` dulu |
| `SESSION_NOT_FOUND` | tidak ada sesi dengan ID itu | ID adalah baris JSON pertama dari exec; `komando audit` menunjukkannya |
| `OPTION_LIKE_VAR` | nilai `--var` snippet diawali `-` | tulis path seperti itu sebagai `./-name` |
| `UNKNOWN_VAR` | snippet tidak punya isian dengan nama itu | periksa isiannya dengan `komando snippet list` |
| `NEEDS_TERMINAL` | `shell` tanpa orang di terminal | pakai `komando host ssh exec` |
