# File

Baca, ubah, dan salin file di server dengan aman, pindahkan atau hapus, dan jaga sebuah folder tetap sama antara komputer ini dan server.

## Membaca, mengubah, memindahkan, dan menghapus file

komando tidak punya perintah sendiri untuk satu file di server. Jalankan program yang mengerjakannya lewat [`komando host ssh exec`](system.md), yang memeriksa perintahnya, menyembunyikan secret dari agen AI, dan menyimpan audit log. Kata-kata perintahnya ditaruh setelah `--`.

| Untuk | Jalankan |
|---|---|
| membaca file | `komando host ssh exec web1 --read-only -- cat /etc/nginx/nginx.conf` |
| membaca akhir sebuah log | `komando host ssh exec web1 --read-only -- tail -n 50 /var/log/syslog` |
| membaca file yang hanya bisa dibaca root | `komando host ssh exec web1 --sudo -- cat /var/log/auth.log` |
| mencantumkan folder | `komando host ssh exec web1 --read-only -- ls -la /var/www` |
| pemilik, mode, ukuran, hash | `komando host ssh exec web1 --read-only -- stat /etc/hosts` (dan `sha256sum /etc/hosts`) |
| menulis seluruh file | `komando copy ./app.env web1:/etc/app/.env --sudo --mode 0640` |
| mengubah satu baris | `komando host ssh exec web1 --sudo -c "sed -i.bak 's/worker_connections 768;/worker_connections 4096;/' /etc/nginx/nginx.conf"` |
| membatalkan perubahan itu | `komando host ssh exec web1 --sudo -- mv /etc/nginx/nginx.conf.bak /etc/nginx/nginx.conf` |
| membuat, memindahkan, atau mengubah mode | `komando host ssh exec web1 --sudo -- mkdir -p /srv/app/releases` (`mv -n`, `chmod 0640`) |
| menghapus | `komando host ssh exec web1 -- rm /tmp/old.tar.gz` |

Beri tanda kutip pada `~` (`'~/app/.env'`) agar shell Anda sendiri tidak meng-expand-nya. Di server Windows jalankan bentuk PowerShell, misalnya `Get-Content`, `Get-ChildItem`, dan `Copy-Item` ([Server Windows](windows.md)).

Yang perlu diketahui:

- Seluruh file dikirim dengan `komando copy`, di bawah: file ditulis di samping file lama lalu dipindahkan ke tempatnya, sehingga server tidak pernah melihat setengah file. `--mode` mengatur mode; file yang sudah ada mempertahankan modenya sendiri. Salinan ke folder yang tidak ada berhenti dengan `FOLDER_NOT_FOUND`: tambahkan `-p` (`--parents`).
- Perubahan dengan `sed -i.bak` menyimpan file lama sebagai `PATH.bak` (perubahan kedua menimpanya). `sed -i` milik GNU mengganti link dengan file biasa: tambahkan opsi `sed` GNU yang mengikuti symbolic link bila path-nya berupa link. Sebagai root (`--sudo`), perintah itu mengikuti link yang dibuat user lain, sedangkan `komando copy --sudo` menolaknya. Periksa perubahan sebelum berlaku dengan `--dry-run` (menampilkan perintahnya dan tidak menjalankan apa pun), dan file konfigurasi dengan pemeriksaan bawaan programnya (`nginx -t`, `sshd -t`, `visudo -cf`).
- `rm` menghapus untuk selamanya: agen AI atau script menambahkan `--allow-dangerous` setelah seseorang setuju (kalau tidak, `POLICY_BLOCKED`; `--dry-run` menampilkan perintahnya). Lihat [Keamanan](safety.md).
- Untuk agen AI, file yang dibaca lewat `exec` menampilkan setiap secret sebagai `[hidden]` (upaya terbaik: lihat [Keamanan](safety.md#limits)). `komando copy`, dan `exec` dengan `--script` atau `--stdin-file`, menolak teks yang memuat `[hidden]` atau `[credential:NAME]` (`HIDDEN_VALUE`), karena itu akan merusak nilai sebenarnya. `exec` tidak membaca kata-kata yang Anda ketik setelah `--`: perintah yang menulis teks seperti itu sendiri, misalnya dengan `printf` atau `sed`, tidak dihentikan. Ubah hanya baris yang Anda perlukan, jangan pernah mengetik `[hidden]` ke dalam perintah, dan minta seseorang mengatur secret.
- Untuk menaruh satu file di banyak server pakai `komando copy`.

## Menyalin file

`komando copy SUMBER TUJUAN` menyalin file antara komputer ini, server, dan conn [storage](storage.md), ke kedua arah, dan dari satu server atau conn ke yang lain. Path jarak jauh ditulis `TARGET:PATH`; `TARGET:` saja, atau `TARGET:~/x`, adalah folder home user yang dipakai login. Conn storage juga berfungsi (`backups:2026/db.sql.gz`). Sisi mana yang jauh menentukan arahnya, seperti pada `scp`.

```bash
komando copy ./release.tar.gz @web:/tmp/release.tar.gz      # ke banyak server sekaligus
komando copy web1:/var/log/nginx/error.log ./logs/
```

Jika diketik tanpa argumen, `komando copy` menanyakan dari mana, ke mana, dan apakah itu folder.

```bash
komando copy ./nginx.conf web1:/etc/nginx/nginx.conf --sudo  # file milik root
komando copy ./run.sh web1:/opt/app/bin/run.sh --mode 0755 -p
komando copy ./site web1:/var/www/site -r                    # sebuah folder
komando copy web1:/var/log/secure ./logs/ --sudo      # file yang hanya bisa dibaca root
komando copy @web:/etc/nginx/nginx.conf ./configs/    # → ./configs/<server>/nginx.conf
```

Tujuan server tanpa path (`web1:`) adalah folder home user yang dipakai login, dan file mempertahankan namanya sendiri. Tujuan di komputer ini yang berupa folder (`./logs/`) juga mempertahankan nama.

Salinan ke server yang menimpa file yang ada mempertahankan mode file itu (`.env` 0600 tetap 0600); file baru mendapat mode file lokal. `--mode` mengaturnya.

Bentuk lain dari perintah yang sama:

```bash
komando copy ./app.tar.gz @web:/tmp/app.tar.gz
komando copy -r ./site web1:/var/www/site
komando copy web1:/var/log/nginx/error.log ./logs/
```

TARGET bisa berupa [target](targets.md) apa pun (`tag:edge:/srv/site`, `label:env=prod:/tmp/x`), server yang belum ditambahkan beserta portnya (`root@10.0.0.5:2222:/tmp/x`), atau alamat IPv6 dalam kurung siku (`[2001:db8::1]:/tmp/x`).

File lokal yang namanya punya titik dua (`a:b.txt`) dibaca sebagai lokal bila ada; kalau tidak tulis `./a:b.txt`. Penyalinan satu file melaporkan `sha256` sehingga bisa diperiksa.

### Mengalirkan file lewat stdout atau stdin

Tujuan `-` mengalirkan satu file ke stdout, dan `-` sebagai sumber membacanya dari stdin. Tidak ada yang disimpan di komputer ini sepanjang jalan, sehingga aplikasi (atau ponsel lewat [ssh-gate](safety.md)) bisa membaca dan menulis file dengannya. SSH key ssh-gate dihitung sebagai agen AI, jadi alirannya mempertahankan aturan di bawah untuk agen: file di atas 16 MiB ditolak, dan file teks tiba dengan nilai secret sebagai `[hidden]` (salinan seperti itu tidak bisa diunggah kembali). `--progress` tidak cocok dengan tujuan `-`.

```bash
komando copy web1:/etc/nginx/nginx.conf - > nginx.conf
komando copy backups:reports/q3.pdf - | open -f
komando copy web1:/var/log/app.log - | grep ERROR
komando copy - web1:/etc/app/motd < motd.txt
komando copy - backups:photos/2026/a.jpg --size 2483117 < a.jpg
pg_dump app | komando copy - backups:dumps/app.sql
```

- **stdout milik file.** Dengan tujuan `-`, stdout membawa byte file apa adanya, biner juga, dan tidak ada yang lain, apa pun kata `-o`. Jawaban komando sendiri menuju stderr: dengan `-o json` satu envelope di akhir, hasil atau kesalahan, dan exit code menyatakan yang mana. Hasilnya adalah `{"host": "web1", "path": "/etc/nginx/nginx.conf", "to": "stdout", "bytes": 1234, "sha256": "…"}` (`conn` dan `key` untuk storage). Di mode teks tidak ada yang dinyatakan bila berhasil.
- Bila aliran terputus, byte yang sudah ada di stdout tetap di sana: exit code bukan 0 dan envelope di stderr menyatakan alasannya. Bandingkan `bytes` dan `sha256` bila perlu yakin.
- **Unggahan dari stdin** menuju satu server atau conn, ke DEST, yang wajib menyebut file-nya (stdin tidak punya nama). Di server, isinya menuju file sementara yang dipindahkan ke tempatnya hanya di akhir; object store menyelesaikan unggahan hanya di akhir aliran. Hasilnya punya `"file": "-"`, `bytes`, dan `sha256`.
- `--size N` menyatakan berapa byte yang dikirim stdin. Aliran yang berakhir lebih awal, atau mengirim lebih banyak, berhenti dengan `SIZE_CONFLICT` (exit 8) dan tidak mengganti apa pun. Tanpanya, apa pun yang tiba sampai stdin menutup adalah filenya: berikan `--size` setiap kali pengirim bisa terputus.
- Isi yang memuat nilai yang disembunyikan komando (`[hidden]`, `[credential:NAME]`) ditolak (`HIDDEN_VALUE`): salinan yang disamarkan akan merusak nilai sebenarnya.
- Untuk agen AI, komando membaca seluruh aliran sebelum bertanya, sampai 16 MiB (lebih dari itu ditolak dengan `FILE_TOO_LARGE`: tulis ke file dan unggah file itu). Jendela persetujuan menampilkan teks yang akan ditulis, seperti pada `exec --stdin-file -`. Teks yang terlalu panjang untuk jendela, bukan teks, atau memuat sesuatu yang tampak seperti secret ditolak di tempat komando akan bertanya; server yang tidak butuh persetujuan menerimanya seperti unggahan mana pun. Byte yang dikirim adalah byte yang ditampilkan.
- `--continue`, `-r`, dan beberapa server tidak cocok dengan `-` (`USAGE`). Aliran dari server dibaca sebagai user SSH; baca file yang hanya bisa dibaca root dengan `komando host ssh exec TARGET --sudo -- cat PATH`. Unggahan dari stdin menerima `--sudo`, `-p`, dan `--mode` seperti unggahan mana pun.
- `--dry-run` menyatakan apa yang akan terjadi dan tidak membaca apa pun, dari stdin atau dari server; ia menjawab di stdout, seperti setiap dry run.
- Untuk agen AI, aliran mempertahankan apa yang dipertahankan unduhan ke file, sebelum satu byte pun ditulis: teks dengan nilai secret sebagai `[hidden]` (hasilnya menyatakan `masked`, tanpa `sha256`), file biner yang memuat nilai vault, secret, atau data pribadi yang disembunyikan komando ditolak (`SENSITIVE_FILE`), dan apa pun di atas 16 MiB ditolak (`FILE_TOO_LARGE`), karena byte di stdout tidak bisa ditarik kembali.

### Menyalin antara dua server atau conn

Dengan `TARGET:PATH` di kedua sisi, `copy` menyalin dari satu server atau conn [storage](storage.md) ke yang lain: server ke server, storage ke storage, atau satu masing-masing.

```bash
komando copy web1:/var/backups/db.sql.gz web2:/var/backups/
komando copy -r web1:/var/www/site backups:sites/
komando copy backups:2026/db.sql.gz dr-backups:2026/
```

- Data mengalir lewat komputer ini, dari sumber langsung ke tujuan, dan tidak pernah disimpan di disknya. Server tidak perlu saling menjangkau.
- Setiap sisi adalah satu server atau satu conn (tanpa `@group`).
- File di tujuan digantikan, seperti unggahan menggantikannya (`replaced: true`); file baru di server mendapat mode sumber. `-p` dan `--mode` berfungsi seperti untuk unggahan ke server.
- Satu file melaporkan `sha256`-nya; hasilnya juga menyebut `source`. Folder (`-r`) mengikuti aturan di bawah.
- Tujuan yang dilindungi bertanya sekali, seperti unggahan ke sana. Audit log punya satu record untuk seluruh salinan: sumber, tujuan, ukuran, dan `sha256`.
- Agen AI menyalin file yang merupakan secret menurut namanya (`.env`, private key) hanya setelah pengguna mengizinkan (`--reveal`), seperti untuk unduhan.
- `--progress` menulis baris yang sama dengan unggahan.

### Melanjutkan salinan yang terputus (--continue)

`--continue` pada `copy` (juga antara dua tempat jarak jauh) melanjutkan satu file besar dari tempat salinan sebelumnya berhenti:

```bash
komando copy web1:/var/backups/db.sql.gz . --continue
komando copy ./db.sql.gz web1:/var/backups/db.sql.gz --continue
komando copy web1:/var/backups/db.sql.gz web2:/var/backups/ --continue
```

- Saat tujuan memiliki sebagian file, komando memeriksa bagian itu terhadap bagian yang sama dari sumber (sha256), hanya mengirim sisanya, lalu memeriksa seluruh file terhadap sumber. Hasilnya menyatakan berapa banyak yang sudah ada (`continued_from_bytes`) dan `sha256` file.
- Dengan `--continue`, file ditulis di tempat, bukan dengan nama sementara, sehingga salinan yang berhenti lagi bisa dilanjutkan lagi. Perintah tidak pernah menulis lewat symbolic link (`USAGE`): sebut file-nya sendiri.
- Tujuan yang lebih panjang dari sumber, atau berbeda darinya, berhenti dengan `RESUME_CONFLICT` (exit 8) dan tidak disentuh. Salin lagi tanpa `--continue` (unduhan butuh `--overwrite` untuk menggantikannya).
- File utuh hanya diperiksa; tidak ada yang dikirim.
- Server menghitung jumlahnya sendiri (`sha256sum` atau `shasum`), jadi bagian yang sudah disalin tidak berjalan lagi. Pada akun yang hanya SFTP, atau dari storage, komando membaca bagian itu sekali lagi untuk memeriksanya.
- S3, Google Cloud Storage, Azure Blob, dan WebDAV menyimpan file secara utuh dan tidak bisa menambah ke satu file: `RESUME_UNSUPPORTED` (exit 2). Conn storage SFTP, FTP, FTPS, dan SMB bisa.
- `--continue` menerima satu file, tidak pernah `-r` (pakai `copy --sync`, yang hanya mengirim apa yang kurang), `--sudo`, atau `--overwrite`, dan butuh server Linux atau Unix lain.
- Agen AI mendapat file teks sampai 16 MiB dengan nilai secret ditampilkan sebagai `[hidden]`, yang tidak bisa dilanjutkan (`RESUME_UNSUPPORTED`). File yang lebih besar yang memuat nilai dari vault komando berhenti dengan `SENSITIVE_FILE`, dan bagian yang ditambahkan eksekusi itu dihapus lagi.

### Menyalin folder

Folder (`-r`) mengikuti satu aturan, sehingga menjalankan salinan yang sama dua kali memberi hasil yang sama:

| Perintah | Hasil |
|---|---|
| `copy -r site web1:/var/www/site` | `/var/www/site` adalah salinannya; jalankan lagi dan diperbarui di tempat (tidak pernah `site/site`) |
| `copy -r site/ web1:/var/www/html` | *isi* `site` masuk ke `html` |
| `copy -r site web1:/var/www/html` (html sudah ada) | `/var/www/html/site` |

Salinan ke conn [storage](storage.md) mengikuti aturan yang sama: tanpa tujuan, `copy ./site backups: -r` menaruh folder di bawah `site/`, dan tujuan yang diakhiri `/` dihitung sebagai folder yang sudah ada.

Folder yang diberikan sebagai symbolic link (`./current -> releases/42`) disalin sebagai folder yang disebutnya, seperti `scp -r`. Symbolic link di dalam folder tidak disalin; dicantumkan sebagai `skipped`. Bila sebagian file di dalam folder tidak bisa dibaca, sisanya tetap disalin; hasilnya mencantumkan kegagalan di `errors` dan komando keluar dengan 5.

### Apa yang digantikan sebuah salinan

- Unduhan tidak pernah menggantikan file yang sudah ada di komputer ini. Satu file berhenti dengan `FILE_EXISTS` (exit 8); folder (`-r`), dari server atau dari storage, mempertahankan file itu, menyalin sisanya, dan menyatakan berapa banyak yang dipertahankan (`kept`). Tambahkan `--overwrite` bila memang bermaksud menggantikannya.
- Unggahan menggantikan file di server dan menyatakannya (`replaced: true`).
- Setiap file, kedua arah, ditulis dengan nama sementara dulu dan dipindahkan ke tempatnya saat lengkap, sehingga koneksi yang putus tidak pernah meninggalkan setengah file (kecuali dengan `--continue`, di atas, yang sengaja menulis di tempat). (Memindahkan file baru ke tempatnya di server menjadikan user SSH sebagai pemiliknya; pakai `--sudo` untuk satu file yang pemiliknya perlu tetap.)

### File besar dan Ctrl-C

- Di terminal, file 8 MiB atau lebih yang menuju atau dari satu server menampilkan progresnya di stderr (`app.tar.gz: 120.0 of 512.0 MB`). Tidak ada yang ditampilkan bila stderr bukan terminal, atau untuk agen AI; stdout tidak pernah mendapatkannya.
- Program yang menggambar progress bar sendiri (aplikasi, script, agen AI) menambahkan `--progress` ke `copy` dengan `-o json`. Output kesalahan (stderr) lalu mendapat satu objek JSON per baris, paling banyak sekitar empat per detik, dan satu terakhir saat perintah berakhir; hasil di stdout tetap seperti semula. Totalnya `null` selama komando belum bisa mengetahuinya (folder dari server dibaca saat disalin). Baris di stderr yang bukan JSON (peringatan) bukan progress: lewati. Tanpa `-o json`, `--progress` tidak mengubah apa pun.

  ```
  {"event":"progress","file":"site/index.html","bytes_done":1048576,"bytes_total":4194304,"files_done":3,"files_total":12}
  {"event":"done","file":"site/app.js","bytes_done":4194304,"bytes_total":4194304,"files_done":12,"files_total":12,"ok":true}
  ```

  `file` adalah file yang sedang disalin (di dalam folder, path-nya di folder itu); hitungan mencakup setiap server dalam eksekusi. Baris hanya memuat nama dan hitungan, tidak pernah isi file.
- Ctrl-C menghentikan salinan, atau sync, dalam sekejap. File yang sedang disalin tidak ditinggalkan, file yang sudah disalin tetap, dan komando keluar dengan 1 dan `CANCELLED`. Jalankan perintah yang sama lagi untuk menyelesaikan: `copy --sync` hanya mengirim apa yang masih kurang. Menutup terminal menghentikannya dengan cara yang sama. Ctrl-C kedua mengakhiri komando seketika, dan tetap menghapus file yang setengah tersalin (dan file sementara lain atau profil browser login yang dibuat eksekusi ini).
- Untuk salinan yang mungkin memakan waktu lebih dari beberapa menit, atau lewat tautan yang tidak stabil, jalankan di server dengan `komando host ssh exec`: perintah berjalan di session yang bertahan saat koneksi putus.

## Menjaga folder tetap sinkron (copy --sync)

`copy --sync` menyalin folder satu arah dan hanya mengirim apa yang baru atau berubah, jadi eksekusi kedua cepat. Satu sisi adalah folder di komputer ini. Sisi lain adalah server (banyak sekaligus) atau conn [storage](storage.md):

```bash
komando copy ./site @web:/var/www/site --sync --exclude .git --dry-run   # setiap file yang akan disentuh
komando copy ./site @web:/var/www/site --sync --exclude .git
komando copy ./site web1:/var/www/site --sync --delete --dry-run          # juga hapus apa yang tidak lagi dimiliki ./site
komando copy web1:/var/log/app ./logs/web1 --sync                         # dari server ke sini
komando copy ./backups backups:2026/ --sync --exclude '*.tmp'             # ke conn storage
komando copy backups:2026/ ./restore --sync                               # dari storage ke sini
```

- File dihitung berubah bila ukuran atau modenya berbeda, atau bila lebih baru di sumber. Mode dan waktu modifikasi juga disalin.
- Setiap file ditulis dengan nama sementara dan dipindahkan ke tempatnya.
- Folder tujuan yang belum ada dibuat (`--dry-run` menyatakannya).
- `--exclude` melewati nama atau path (shell glob, bisa diulang).
- `--delete` menghapus file untuk selamanya: di terminal, komando meminta Anda mengetik tujuannya (`web1:/var/www/site`); agen AI atau script menambahkan `--allow-dangerous` setelah seseorang setuju.
- Sumber yang tidak ada adalah kesalahan (`PATH_NOT_FOUND`, exit 3), dan `--delete` tidak pernah berjalan dari sumber kosong, jadi salah ketik tidak bisa mengosongkan tujuan.
- Key sumber yang tidak bisa disimpan komputer ini sebagai path yang sama (bagian kosong seperti `a//b/x`, `.` atau `..`, garis miring di salah satu ujung) menghentikan seluruh sync sebelum apa pun disalin atau dihapus (`UNSAFE_PATH`, exit 5). Ganti nama objeknya, atau sync sebuah prefix tanpa objek itu.
- Di storage conn yang menyimpan file dalam folder (SFTP, FTP), prefix yang ditulis dengan `/./` atau `//` menghentikan sync sebelum apa pun disalin atau dihapus (`UNSAFE_PATH`). Tulis sebagai `a/b`. Folder di URL conn seperti itu dibaca sebagai satu ejaan (`srv//site` adalah `srv/site`).
- Folder server boleh ditulis dengan `/./`, `//`, atau `/` atau `/.` di akhir, dan folder kerja user SSH sebagai `.` atau `./`: itu folder yang sama, dan file-filenya dinamai dari sana. Daftar yang masih menyebut file di luar folder menghentikan sync sebelum apa pun disalin atau dihapus (`UNSAFE_PATH`).
- `--delete` mempertahankan file tujuan yang namanya sama dengan nama file sumber dalam huruf besar dan kecil yang lain (`dir/x.txt` di samping `dir/X.txt` milik sumber, `strasse` di samping `Straße`, seperti yang dilipat macOS), atau dengan aksen yang ditulis dengan cara lain (`é` sebagai satu huruf atau sebagai `e` dan sebuah aksen), atau dengan titik atau spasi di akhir sebuah bagian nama (`dir./x.txt` di samping `dir/x.txt`, seperti yang ditulis Windows): di macOS dan Windows itu file yang ditulis salinan.
- Sumber dengan dua file yang namanya hanya berbeda dalam huruf besar dan kecil (`a/X.txt` dan `a/x.txt`) atau dalam cara menulis aksen menghentikan sync ke folder di macOS atau Windows, yang secara default tidak membedakannya, sebelum apa pun disalin atau dihapus; di Windows begitu juga dua nama yang hanya berbeda dalam titik atau spasi di akhir sebuah bagian (`dir./x.txt`, `dir/x.txt`) (`CASE_NAME_CONFLICT`, exit 8). Ganti nama salah satunya, atau lewati salah satunya dengan `--exclude`.
- `--delete` juga berhenti sebelum mengosongkan folder yang dicantumkan sumber sebagai kosong sementara tujuan masih punya file di dalamnya (`EMPTY_FOLDER_CONFIRM_REQUIRED`, exit 6): daftar yang terpotong, misalnya oleh koneksi FTP yang putus, tampak persis seperti itu. Kesalahan mencantumkan setiap folder dan berapa banyak file yang akan hilang (`error.details.folders` di JSON).
  - Di terminal, komando meminta Anda mengetik folder itu.
  - Agen AI menambahkan `--allow-dangerous` setelah seseorang setuju; komando lalu menyebut folder itu di jendelanya. `--emptied` tidak menggantikan jendela itu untuk agen.
  - Script menyebut setiap folder yang dikosongkannya dengan sengaja: `--emptied old-assets` (bisa diulang). `--allow-dangerous` saja tidak cukup di sini: eksekusi tanpa pengawas adalah yang akan kehilangan file tanpa ada yang melihat. Nama folder yang tidak cocok dengan apa pun adalah kesalahan.
  - Cara lain: hapus folder di tujuan lebih dulu (`komando host ssh exec web1 -- rm -r /var/www/site/old-assets`, atau `komando storage s3 object delete CONN --prefix old-assets/`), lalu sync.
- Symbolic link di dalam folder tidak disalin; dicantumkan sebagai `skipped`. Folder yang diberikan sebagai link, di komputer ini atau di server (`current -> releases/42`), di-sync sebagai folder yang disebutnya.
- Ctrl-C menghentikannya dalam sekejap; file yang sudah disalin tetap, dan eksekusi berikutnya mengirim sisanya.
- `--sudo` menulis di server sebagai root, untuk folder yang tidak bisa ditulis user SSH (`komando copy ./conf.d web1:/etc/nginx/conf.d --sync --sudo`): setiap file masuk seperti `copy --sudo` menaruhnya, ditahan di `/tmp` milik user SSH (hanya mereka yang bisa membacanya), diperiksa oleh root dan dipasang dengan mode file sumber, mempertahankan pemilik file yang sudah ada. Folder yang bisa diubah user lain menghentikannya (`SHARED_FOLDER_CONFLICT`). Folder wajib bisa dibaca user SSH, dan `--sudo` untuk folder yang menuju server (untuk membaca file yang hanya bisa dibaca root, pakai `copy --sudo`).

Untuk satu file, pakai `komando copy` tanpa `--sync`.

## Batasan

- `--sudo` pada salinan hanya berfungsi untuk satu file (unduhan sampai 512 MiB). Untuk folder milik root, unggah ke tempat milik sendiri dan pindahkan dengan `komando host ssh exec web1 --sudo -- cp -r /tmp/site/. /var/www/site/`.
- Symbolic link di dalam folder tidak disalin oleh `copy -r` atau `copy --sync`.
- Penulisan `--sudo` ditolak ke folder yang bisa diubah user server lain (menurut pemilik, grup, mode, atau access list: `SHARED_FOLDER_CONFLICT`); tulis file seperti itu sebagai user tersebut.
- Di server Windows, `copy --sync` dan salinan folder belum berfungsi ([Server Windows](windows.md)).
- Penyamaran secret untuk agen AI adalah upaya terbaik.

## Pemecahan masalah

| Kode kesalahan | Artinya | Yang perlu dilakukan |
|------------|---------|----------------------|
| `HIDDEN_VALUE` | teks atau file memuat nilai yang disembunyikan komando dari agen AI (`[hidden]`, `[credential:NAME]`) | ubah hanya baris yang Anda perlukan di server dengan `komando host ssh exec`; seseorang mengatur secret |
| `FOLDER_NOT_FOUND` | folder untuk file baru tidak ada | tambahkan `-p` (`--parents`) |
| `FILE_EXISTS` | unduhan akan menggantikan file | tambahkan `--overwrite` bila memang bermaksud begitu |
| `PATH_NOT_FOUND` | sumber salinan atau sync tidak ada | periksa path-nya |
| `PERMISSION_DENIED` | user yang dipakai login tidak boleh membaca atau menulis file | tambahkan `--sudo` |
| `SHARED_FOLDER_CONFLICT` | `--sudo` ke folder yang bisa diubah user server lain | tulis file sebagai user itu, tanpa `--sudo` |
| `CHMOD_FAILED` | server SFTP tidak mengizinkan pengaturan mode, dan file barunya lebih terbuka daripada yang diminta | tulis tanpa `--mode`, atau di server yang mengizinkannya |
| `POLICY_BLOCKED` | `rm`, `rm -r`, atau `copy --sync --delete` dari agen AI atau script tanpa `--allow-dangerous` | periksa dengan `--dry-run`, tanyakan kepada seseorang, lalu tambahkan `--allow-dangerous` |
| `EMPTY_FOLDER_CONFIRM_REQUIRED` | `copy --sync --delete` akan mengosongkan folder yang dicantumkan sumber sebagai kosong | periksa sumbernya; script menambahkan `--emptied FOLDER`, agen AI bertanya kepada seseorang dan menambahkan `--allow-dangerous` |
| `CASE_NAME_CONFLICT` | `copy --sync` ke folder di macOS atau Windows, dari sumber dengan dua nama yang hanya berbeda dalam huruf besar dan kecil, ejaan aksen, atau (di Windows) titik atau spasi di akhir sebuah bagian | ganti nama salah satunya di sumber, atau `--exclude` salah satunya |
| `CANCELLED` | Ctrl-C menghentikan salinan atau sync | jalankan perintah yang sama lagi untuk menyelesaikan |
| `SIZE_CONFLICT` | unggahan dari stdin mengirim jumlah byte yang lain dari `--size` | kirim seluruh file lagi; tidak ada yang diganti |
| `RESUME_CONFLICT` | `--continue` menemukan tujuan yang lebih panjang dari sumber, atau yang berbeda darinya, sebelum salinan atau lewat jumlahnya sesudahnya | salin lagi tanpa `--continue` |
| `FILE_CHANGED` | file berubah saat `--continue` menyalinnya | jalankan perintah yang sama lagi |
| `RESUME_UNSUPPORTED` | `--continue` ke S3, Google Cloud Storage, Azure Blob, atau WebDAV, yang tidak bisa menambah ke file | salin lagi tanpa `--continue` |
