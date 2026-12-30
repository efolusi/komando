# Instal, update, hapus

Komando adalah satu file program. Halaman ini menunjukkan cara menginstalnya di macOS, Linux, dan Windows, menjaganya tetap terbaru, menyalakan tab completion, dan menghapusnya lagi.

## Instal di macOS atau Linux

Buka terminal (di macOS, aplikasi **Terminal**) dan tempel:

```bash
curl --proto '=https' --tlsv1.2 -fsSL https://raw.githubusercontent.com/sgnd/komando/v0.35.0/install.sh | KOMANDO_VERSION=v0.35.0 sh
```

Baris itu menjalankan installer rilis v0.35.0 dan menginstal persis rilis itu.

Lalu periksa bahwa Komando berjalan:

```bash
komando version
```

Muncul `command not found`? Installer menaruh Komando di folder yang belum dicari oleh terminal. Jalankan baris `export PATH=...` yang dicetaknya, lalu tambahkan baris itu ke `~/.zshrc` (macOS) atau `~/.bashrc` (Linux) agar tetap berlaku.

Ingin membaca script-nya dulu? Unduh, baca, lalu jalankan:

```bash
curl --proto '=https' --tlsv1.2 -fsSLO https://raw.githubusercontent.com/sgnd/komando/v0.35.0/install.sh
less install.sh
KOMANDO_VERSION=v0.35.0 sh install.sh
```

Baris `install.sh` di `checksums.txt` sebuah rilis adalah hash salinan script milik rilis itu sendiri, yang ada di tag-nya (`.../komando/vX.Y.Z/install.sh`). Salinan di `main` terus berubah, jadi pin dengan hash itu mengambil salinan tag, tidak pernah salinan `main`.

`KOMANDO_INSTALL_DIR=DIR` memilih foldernya. `KOMANDO_VERSION` memilih versinya; tanpanya (`sh install.sh`) installer mengambil rilis terbaru.

Installer menginstal rilis hanya bila rilis itu ditandatangani dengan key proyek Komando, pemeriksaan yang sama dengan `komando update`: orang yang mengganti file sebuah rilis tidak bisa membuatnya menginstal file itu. Tanda tangan diperiksa dengan OpenSSL 3, atau dengan perl bila OpenSSL 3 tidak ada (macOS punya perl; `openssl` bawaannya tidak bisa memeriksa jenis tanda tangan ini). Komputer yang tidak punya keduanya tidak mendapat instalasi apa pun dan diminta menginstal salah satunya. Rilis sampai 0.13.0 tidak bertanda tangan: installer mengenal checksum yang dipakai tiap rilis itu saat dirilis, menginstal salah satunya (yang diminta dengan `KOMANDO_VERSION`) hanya bila file-nya cocok, dan mengatakannya.

## Instal di Windows

1. Unduh `komando_windows_amd64.zip` (atau `komando_windows_arm64.zip` di komputer ARM) dari [Releases](https://github.com/sgnd/komando/releases).
2. Ekstrak `komando.exe` ke folder yang ada di `PATH`.
3. Buka PowerShell dan jalankan `komando version`.

Yang berbeda di Windows:

- Komando menyimpan datanya di `%USERPROFILE%\.komando`. Folder itu diberi daftar akses tersendiri: hanya user itu dan sistem yang bisa membukanya. `komando doctor` memperingatkan bila ada file di dalamnya yang membuka akses untuk orang lain.
- Kunci vault masuk ke Windows Credential Manager (lihat [Tempat Komando menyimpan datanya](settings.md#where-komando-keeps-its-data)).
- Path memakai bentuk Windows, misalnya file SQLite `sqlite://C:\data\app.db`.
- Login lewat browser (login VPN dan cloud) membuka browser default, seperti di macOS dan Linux.
- Masalah yang diketahui: di komputer Windows dengan prosesor Intel yang punya AMX, kesalahan tak terduga di dalam Komando bisa mengakhirinya dengan pesan runtime Go (`exception dispatched below goroutine stack bottom`). Itu kesalahan di runtime Windows milik Go ([Go issue 81238](https://github.com/golang/go/issues/81238)); pemakaian normal tidak mengalaminya, dan akan diperbaiki saat Go merilis perbaikannya.

Versi Linux juga bisa dijalankan di dalam [WSL](https://learn.microsoft.com/windows/wsl/install), dengan langkah macOS dan Linux di atas.

### Command line di WSL, asisten AI di Windows

Saat Komando diinstal di dalam WSL dan asisten AI Anda berjalan di Windows, asisten memanggil Komando lewat `wsl.exe`:

```bash
wsl.exe -d <distro> -- bash -lc 'komando <command> -o json'
```

Beri tahu Komando sekali bahwa agen AI menjalankannya di sana. Tambahkan `export KOMANDO_AGENT=1` ke `~/.profile` di dalam WSL, atau teruskan variabelnya dari Windows dengan `WSLENV=KOMANDO_AGENT/u` dan `KOMANDO_AGENT=1` di environment asisten. Mengisi `KOMANDO_AGENT` dengan nilai yang tidak kosong di baris yang dijalankan juga diizinkan; mengosongkannya ditolak.

Guard agen Komando membaca `wsl.exe [-d <distro>] -- <command>` dan `bash -lc '<command>'` sebagai perintah di dalamnya, dan memeriksa perintah itu seperti perintah lain. `komando agent skill install` menginstal guard untuk Claude Code, Codex, Cursor, dan Gemini CLI.

Saat command line hanya diinstal di dalam WSL, asisten yang berjalan di Windows tidak punya guard agen sendiri: instal juga build Windows, atau jalankan asisten di dalam WSL. [Keamanan](safety.md) menjelaskan lebih lanjut.

## Cara instal lainnya

- Dengan Go terinstal: `go install github.com/sgnd/komando/cmd/komando@latest`.
- Periksa bahwa arsip unduhan dibuat oleh workflow rilis Komando:

  ```bash
  gh attestation verify komando_linux_amd64.tar.gz --repo sgnd/komando
  ```

## Update

```bash
komando update --dry-run   # adakah versi yang lebih baru? (tidak mengubah apa pun)
komando update             # instal rilis terbaru
```

`update` memeriksa bahwa rilis ditandatangani oleh proyek Komando, mengunduh rilis untuk komputer ini, memeriksanya terhadap checksum bertanda tangan milik rilis itu, menjalankan program baru satu kali untuk memastikan program itu berfungsi di sini, dan baru setelah itu menggantikan yang lama. Jika ada yang gagal, Komando lama tetap ada. Server, secret, dan riwayat di `~/.komando` tidak berubah.

### Saat rilis yang lebih baru keluar

`komando` yang diketik sendiri di terminal menyebutkannya di bawah baris pertamanya, beserta perintah yang perlu dijalankan; saat Komando sudah terbaru, tidak ada yang disebutkan:

```text
A newer version is out: v0.35.0 (this is v0.26.0). Update with: komando update
```

- Untuk mengetahuinya, Komando bertanya ke GitHub paling banyak sekali sehari tentang tag rilis terbaru: permintaan yang juga dibuat `komando update`, ke `https://github.com/sgnd/komando/releases/latest`. Yang dikirim hanya permintaan itu dan versi Komando (`User-Agent: komando/VERSION`). Permintaan itu lewat `HTTPS_PROXY` Anda bila ada, seperti `komando update`.
- Permintaan berjalan di latar belakang, paling banyak sekali sehari, saat Anda menjalankan `komando` saja atau `komando version` di terminal. Script, pipe, cron, atau output JSON tidak pernah memulainya, begitu pula agen AI, CI, atau root. Tidak ada perintah yang menunggunya. Batasnya 5 detik, dan kegagalan tidak ditampilkan. Jawabannya disimpan di `~/.komando/newest.json`, terpisah dari store: membacanya tidak membuka store.
- `komando version -o json` memberi jawaban yang sama sebagai `newest` (`tag`, `newer`, `checked_at`), tanpa panggilan jaringan, untuk aplikasi. Aplikasi yang menampilkannya menetapkan `KOMANDO_UPDATE_CHECK=1` agar `version` boleh memulai permintaan harian untuknya. Untuk memeriksa sekarang, `komando update --dry-run` bertanya dan tidak mengubah apa pun. Daftar `features`-nya menyebut apa yang boleh dipakai aplikasi dari Komando ini selain perintah dan field-nya: `sign_in_to_app` adalah login VPN yang ditampilkan aplikasi sendiri, `sign_in_to_app_questions` pertanyaan server VPN yang dijawabnya ([VPN](vpn.md#a-sign-in-shown-by-the-desktop-app)).
- Baris itu hanya menyebut sebuah versi dan `komando update`. Komando tidak pernah mengunduh atau menjalankan apa pun untuknya, dan hanya menampilkan teks yang berupa tag rilis (`v1.2.3`, atau pre-release seperti `v1.2.3-rc.1`, yang hanya ditampilkan untuk Komando yang juga pre-release).
- Matikan dengan `komando config set update_notice off`, atau dengan `KOMANDO_UPDATE_NOTICE=off` (juga `0` atau `false`) untuk satu lingkungan (container, komputer offline). Saat mati, Komando tidak membuat permintaan dan tidak menampilkan baris itu. Pengaturan disimpan di store dan disalin ke `newest.notice`; perintah yang membuat store menulis salinan itu. Bila salinan itu hilang atau berbeda dari store (restore dari backup, salinan dari komputer lain), perintah berikutnya yang membaca store menulisnya lagi; sampai saat itu, salinan yang hilang dihitung sebagai mati.

Setelah update, jalankan `komando agent skill install` lagi (tanpa `sudo`), agar agen AI mendapat skill versi baru. Sebelum itu `komando doctor` menyatakan skill berasal dari versi lain.

- Komando ada di folder yang hanya bisa diubah root, seperti `/usr/local/bin`? Jalankan `sudo komando update`. Sebagai root, Komando tidak menulis apa pun di `~/.komando`.
- Di Windows, `komando.exe` yang sedang berjalan diganti namanya (Windows tidak mengizinkan program yang berjalan ditimpa) dan yang baru mengambil namanya.
- `komando update v0.35.0` menginstal versi itu (hanya rilis setelah 0.13.0 yang bertanda tangan; lihat di bawah untuk yang lebih lama). Kembali ke versi yang lebih lama bertanya dulu kepada Anda, karena Komando yang lebih lama mungkin tidak punya pemeriksaan keamanan yang dimiliki yang lebih baru. Agen AI butuh `--yes` dan "Allow once" dari Anda.
- `update` hanya menerima versi Komando. `komando update web1` adalah kesalahan yang menunjuk ke `komando host ssh exec web1 --sudo -- COMMAND`, yang menjalankan package manager di server itu.
- Tanpa versi, `update` tidak pernah mundur, bahkan saat rilis terbaru lebih lama daripada Komando yang dijalankan.
- Komando hasil build sendiri dari commit di antara rilis tidak diganti (`SOURCE_BUILD`): build ulang saja. Yang dibuild pada tag rilis (`go install ...@v0.35.0`) dihitung sebagai rilis itu.
- Dijalankan sebagai Anda, update ditulis ke audit log seperti perubahan lainnya.
- `update` hanya menginstal rilis yang ditandatangani dengan key proyek Komando, yang tertanam di Komando. Workflow rilis menandatangani `checksums.txt` (sebagai `checksums.txt.sig`), jadi orang yang mengganti file sebuah rilis tidak bisa membuat `update` menginstalnya. Rilis tanpa tanda tangan berhenti dengan `RELEASE_SIGNATURE_NOT_FOUND`, tanda tangan yang salah dengan `RELEASE_SIGNATURE_INVALID`; tidak ada yang diubah. Jangan mengakali keduanya untuk rilis baru: laporkan ([SECURITY.md](../../SECURITY.md)). Rilis sampai 0.13.0 tidak bertanda tangan, jadi `komando update v0.13.0` juga berhenti; untuk kembali ke salah satunya, pakai baris instal dengan `KOMANDO_VERSION=v0.13.0`.
- Tanda tangan mencakup versinya juga. Mulai 0.15.0, baris pertama `checksums.txt` menyebut rilis dan hari pembuatannya (`komando-release v0.35.0 2026-12-30`). `update` dan baris instal hanya menginstal rilis sebagai versi yang disebut baris itu, sehingga file bertanda tangan milik rilis lama tidak bisa lolos sebagai rilis yang lebih baru (`RELEASE_SIGNATURE_INVALID`). 0.14.0 dan 0.14.1 ditandatangani sebelum adanya baris itu: keduanya hanya terinstal bila diminta dengan versi. Pemeriksaan manual dengan `sha256sum -c checksums.txt` (atau `shasum -a 256 -c checksums.txt`) memberi peringatan tentang satu baris ini, lalu menyebut `install.sh` hilang dan gagal: barisnya adalah hash salinan script milik rilis itu sendiri (lihat di atas), yang bukan salah satu file rilis. Unduh salinan itu dulu ke samping arsipnya, maka ikut lolos; atau periksa hanya file yang Anda punya dengan `sha256sum -c --ignore-missing checksums.txt`. Arsipnya tetap lolos dengan cara mana pun.
- Batasan yang diketahui: orang yang mengendalikan unduhan bisa menyajikan rilis asli yang lebih lama sebagai yang terbaru. `update` lalu menyatakan Komando sudah terbaru (Komando tidak pernah mundur sendiri), dan baris instal menginstal rilis itu dan mencetak versi serta tanggalnya. Cocokkan keduanya dengan [halaman rilis](https://github.com/sgnd/komando/releases).
- Untuk memeriksa juga provenance build bertanda tangan dari sebuah unduhan, pakai `gh attestation verify` (lihat [Cara instal lainnya](#other-ways-to-install)).
- `update` memakai `HTTPS_PROXY`. `sudo` membuang variabel itu; pertahankan dengan `sudo --preserve-env=HTTPS_PROXY komando update`.
- `--timeout` (default 10 menit) membatasi seluruh update. Saat GitHub menjawab dengan kesalahan, Komando mencoba dua kali lagi.

Diinstal dengan `sudo` dan baris instal? Update dengan cara yang sama, dengan baris instal rilis yang Anda inginkan: `curl --proto '=https' --tlsv1.2 -fsSL https://raw.githubusercontent.com/sgnd/komando/v0.35.0/install.sh | sudo KOMANDO_VERSION=v0.35.0 sh`. Tanpa `sudo`, installer tidak bisa menulis di sana, menaruh versi baru di `~/.local/bin`, dan terminal mungkin tetap menjalankan yang lama. `komando version` menunjukkan mana yang berjalan.

## Update ke v0.35.0

v0.35.0 memperbaiki masalah keamanan pada guard; setelah update, jalankan `komando agent skill install` sekali untuk memperbarui hook guard (`komando doctor` memberi tahu saat sebuah hook membutuhkannya). Skrip dan agen AI bisa melihat guard menolak beberapa perintah yang sebelumnya diizinkan, di antaranya beberapa bentuk `trap`, beberapa mount folder home ke container, dan build di folder yang dibongkar atau di-clone oleh baris yang sama, kecuali build itu memakai kata biasa (`make`, `npm ci`, `go test ./...`); bila penolakan menyangkut sebuah file, pesannya meminta Anda menyebut file itu dengan path lengkapnya. Versi ini tidak menambah, menghapus, atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.34.0` kembali ke versi itu, sekaligus mengembalikan apa yang diperbaiki v0.35.0 ([CHANGELOG](../../CHANGELOG.md)).

## Update ke v0.34.0

v0.34.0 memperbaiki masalah keamanan pada guard dan pemeriksaan; setelah update, jalankan `komando agent skill install` sekali untuk memperbarui hook guard (`komando doctor` memberi tahu saat sebuah hook membutuhkannya). Versi ini menambah kode kesalahan `COMPOSE_COPY_FAILED`, dan penolakan guard kini diawali `komando's agent guard:` (sebelumnya `komando guard:`). Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.33.1` kembali ke versi itu, sekaligus mengembalikan celah yang ditutup v0.34.0 ([CHANGELOG](../../CHANGELOG.md)).

## Update ke v0.33.1

v0.33.1 adalah perbaikan keamanan pada guard agen: guard ini menolak lebih banyak baris yang tanda kutip, komentar, atau here-document-nya diakhiri tiap shell di tempat berbeda, hanya mengizinkan kata here-document dan `#` dalam bentuk yang sederhana, dan membaca komentar serta isi here-document untuk kedua kalinya. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.33.0` mengembalikannya, sekaligus mengembalikan celah pada guard agen yang ditutup v0.33.1 ([CHANGELOG](../../CHANGELOG.md)).

## Update ke v0.33.0

v0.33.0 mempertahankan sesi VPN yang dimulai Komando versi lama: `host ssh tunnel start NAME -D` lewat sesi itu ditolak dengan `VPN_RECONNECT_REQUIRED` (baru) alih-alih menghentikan sesinya, dan berfungsi setelah Anda menyambungkan ulang VPN (`komando vpn KIND stop NAME`, lalu `komando vpn KIND start NAME`). Versi ini memeriksa path file lokal agen AI di tempat sistem membukanya (`..` setelah sebuah link dihitung dari tujuan link itu), menjauhkan file SQLite agen AI dari folder login akun itu sendiri, dan `host ssh exec` menyimpan output perintah yang singkat. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.32.0` mengembalikannya, sekaligus mengembalikan celah pada pemeriksaan path dan guard agen yang ditutup v0.33.0 ([CHANGELOG](../../CHANGELOG.md)).

## Update ke v0.32.0

v0.32.0 membuat aplikasi macOS bisa menjawab pertanyaan server VPN saat login lewat aplikasi (`--sign-in-to-app`, fitur `sign_in_to_app_questions`), mengirim login yang membawa jawaban seseorang hanya sekali, dan membuat proxy sebuah rute (`host ssh tunnel start NAME -D`, sesi VPN sendiri) menolak alamat milik far end sendiri (`FAR_OWN_ADDRESS_DENIED`, baru). Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.31.0` mengembalikannya. Sesi VPN yang dimulai v0.31.0 atau lebih lama tetap berfungsi untuk forward (`-L`); tunnel `-D` pertama yang memakainya menghentikannya dan memulai yang baru, jadi VPN yang butuh login seseorang memintanya sekali. Setelah kembali ke v0.31.0, sesi yang dimulai v0.32.0 dimulai ulang sebelum forward lewat sesi itu menjangkau alamat milik far end lagi. Mulai v0.33.0, tunnel tidak lagi menghentikan sesi seperti itu: tunnel `-D` ditolak dengan `VPN_RECONNECT_REQUIRED`, sesinya tetap berjalan, dan `-D` berfungsi setelah Anda sendiri menyambungkan ulang VPN (`komando vpn KIND stop NAME`, lalu `komando vpn KIND start NAME`).

## Update ke v0.31.0

v0.31.0 menanyakan pertanyaan server VPN kepada orang di `vpn KIND start` untuk klien OpenVPN, IPsec, dan SSL VPN milik Komando sendiri, menanyakan grup AnyConnect mana yang dipakai untuk login (`--auth-group` menyimpannya), dan membiarkan aplikasi macOS menampilkan login GlobalProtect. Versi ini menambahkan kode kesalahan `VPN_LOGIN_FAILED`, `details.reason` dan `details.asks` pada `VPN_LOGIN_REQUIRED`, `features` di `komando version`, dan `auth_group` di `vpn anyconnect show`. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.30.2` mengembalikannya; v0.30.2 tidak memakai `--auth-group` yang tersimpan dan tidak menanyakan grup.

## Update ke v0.30.2

v0.30.2 membuat login browser GlobalProtect berfungsi di tempat yang sebelumnya tidak bisa: portal yang dimulai dengan form mendapat halaman di `127.0.0.1`, dan lewat SSH atau tanpa layar Komando mencetak alamatnya sebagai ganti membuka jendela yang tidak Anda lihat. `vpn KIND status` menambahkan `needs_login`. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.30.1` mengembalikannya.

## Update ke v0.30.1

v0.30.1 berhenti mengulang alamat atau nilai yang diketik di tempat yang salah: URL ditampilkan menurut skema dan host-nya di setiap kesalahan, hint, peringatan, dan penghentian perintahnya dan di catatan audit, dan flag yang tidak menerima nilai disebut menurut apa yang diterimanya. Teks kesalahan itu berubah; kodenya tidak. Versi ini juga membuat `list`, `show`, `status`, `export`, dan `test` membaca store lebih sedikit, yang terasa pada ribuan entri. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.30.0` mengembalikannya.

## Update ke v0.30.0

v0.30.0 menambahkan `komando site web`, yang menyimpan halaman web dengan nama beserta rute yang menjangkaunya ([Situs web](sites.md)); membuat perintah yang mengubah entri database, cache, queue, storage, cluster, registry, atau situs menerima beberapa nama atau selector; dan membuat tanda dilindungi bisa dilepas dari entri yang berbagi server dengan entri lain. Proxy yang disajikan Komando untuk sebuah rute kini memeriksa ke mana sambungan menuju (kesalahan baru `OWN_ADDRESS_DENIED`; [VPN](vpn.md)). Versi ini menambahkan `origin` ke JSON `list`, `show`, dan `add` untuk situs dan kesalahan `SITE_URL_INVALID`. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.29.0` mengembalikannya.

## Update ke v0.29.0

v0.29.0 menolak rujukan ke penyimpanan secret lain yang ditulis di `--env` (hanya `credential:NAME` yang dibaca di sana), menerapkan aturan ssh-gate untuk komputer ini pada setiap perintah yang menyambung ke sebuah conn, dan tidak lagi mengulang kata sandi yang diketik di URL, alamat, atau nama login dalam kesalahan. Versi ini menambahkan halaman jawaban JSON untuk backup, restore, perubahan user, dan perintah queue ([Jawaban JSON](answers.md)). Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.28.0` mengembalikannya.

## Update ke v0.28.0

v0.28.0 membuat `komando list` menyebut lebih banyak tentang setiap baris: `labels` bersama `tags`, `transport` (`ssh` atau `winrm`) pada server, dan `created_at` pada setiap baris, dan tabel teks mendapat kolom `LABELS`. Bagi agen AI, lebih banyak perintah `raw` pada cache meminta seseorang lebih dulu, seperti pembacaan nilai: yang jawabannya memberi tahu apakah nilai, anggota, field, atau channel yang ditebak ada, dan grup `stats` memcached yang mencantumkan alamat klien ([halaman cache](caches.md) mencantumkan apa yang meminta dan apa yang tetap bebas). Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.27.0` mengembalikannya.

## Update ke v0.27.0

v0.27.0 menambahkan `komando cache redis key list` dan `key read` untuk menelusuri cache Redis ([Daftar key dan membaca satu nilai](caches.md#list-keys-and-read-a-value-redis)). Bagi agen AI, perintah `raw` pada cache yang balasannya bisa memuat nama key atau nilai, dan `queue ... message list`, kini meminta seseorang lebih dulu, seperti `key read`; dry run agen untuk perintah yang harus diizinkan seseorang mencetak rencananya dan tidak menjangkau server. `komando doctor --remove-old-copies` menghapus salinan lama store yang ditinggalkan Komando di sampingnya, setelah jawaban ya seseorang, dan store yang dibuat di komputer tanpa keychain menyebut di mana kuncinya berada dan menawarkan passphrase lebih dulu. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.26.2` mengembalikannya.

## Update ke v0.26.2

v0.26.2 membuat `komando doctor --credential-duplicates` memilih key sebagai record yang diberi nama baru saat sebuah key memakai nama yang sama dengan kata sandi atau token, mana pun yang terakhir diubah, sehingga yang memakai nama itu tetap mendapat kata sandi atau token tersebut ([Tempat Komando menyimpan datanya](settings.md#where-komando-keeps-its-data)). Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code, dan tidak memindahkan store, jadi `komando update v0.26.1` mengembalikannya.

## Update ke v0.26.1

v0.26.1 memperbaiki store yang menghentikan setiap perintah dengan `STATE_CORRUPT` karena dua credential memakai satu nama, yang bisa terjadi sejak v0.18.0 saat key baru dibuat: `komando doctor --credential-duplicates`, di terminal Anda sendiri, menampilkan nama-nama itu dan memberi record yang lebih baru nama baru, setelah salinan store dibuat ([Tempat Komando menyimpan datanya](settings.md#where-komando-keeps-its-data)). Versi ini juga menolak nama seperti itu mulai sekarang (`CREDENTIAL_EXISTS`), dan `komando` yang diketik sendiri memberi tahu saat data tersimpan tidak bisa dibuka. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code, dan tidak memindahkan store, jadi `komando update v0.26.0` mengembalikannya.

## Update ke v0.26.0

v0.26.0 menambahkan baris yang menyebutkan rilis yang lebih baru sudah keluar, di bawah baris pertama `komando` yang diketik sendiri di terminal, dan `newest` di `komando version -o json` untuk aplikasi. Untuk mengetahuinya, Komando bertanya ke GitHub paling banyak sekali sehari, di latar belakang ([Saat rilis yang lebih baru keluar](#when-a-newer-release-is-out)); `komando config set update_notice off` mematikannya. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code, dan tidak memindahkan store, jadi `komando update v0.25.1` mengembalikannya.

## Update ke v0.25.1

v0.25.1 membuat `komando doctor` cepat lagi bila banyak credential tersimpan. Pemeriksaannya atas secret yang berupa kata umum dulu membaca seluruh vault sekali untuk setiap credential, sekarang hanya sekali. Secret yang disebutkannya tetap sama. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code, dan tidak memindahkan store, jadi `komando update v0.25.0` mengembalikannya.

## Update ke v0.25.0

v0.25.0 menambahkan `komando status --changed`: sebuah stamp yang berubah bila catatan Komando atau apa yang berjalan mungkin berubah, untuk aplikasi atau script yang membaca lagi hanya setelah ada perubahan ([Membaca lagi hanya setelah ada perubahan](commands.md#read-again-only-after-a-change)). Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code, dan tidak memindahkan store, jadi `komando update v0.24.1` mengembalikannya.

## Update ke v0.24.1

v0.24.1 membuat perintah lebih cepat bila banyak credential tersimpan. Sebelum mencetak hasil, Komando menyembunyikan setiap nilai di vault-nya dari output; dulu Komando membaca seluruh vault lagi untuk setiap nilai, sekarang hanya sekali. Nilai yang disembunyikan tetap sama. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code, dan tidak memindahkan store, jadi `komando update v0.24.0` mengembalikannya.

## Update ke v0.24.0

v0.24.0 hanya mengubah guard agen. Untuk baris shell agen AI, guard menolak bentuk-bentuk yang didaftar CHANGELOG, yang tidak bisa dibacanya dengan pasti (kata program yang berupa nilai, glob atau daftar `{a,b}` sebagai program, variabel yang dibaca lewat nama yang disusun baris itu, daftar nama variabel, dan yang lainnya), dan menyebut apa yang ditulis sebagai gantinya. Guard juga membaca lebih banyak dari apa yang dilakukan sebuah baris: variabel yang menampung output perintah pencetak atau teks yang ditulis baris, program sesudah output perintah yang ditetapkan ke variabel atau redirect `{fd}>`, dan backtick di dalam backtick. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code, dan tidak memindahkan store, jadi `komando update v0.23.1` mengembalikannya.

- **Agen AI Anda:** tulis nama program atau path lengkapnya (`go test ./...`, `~/go/bin/golangci-lint run`) dan baca satu variabel lewat namanya. Nilai yang diatur baris atau lingkungan tetap diizinkan (`X=ls; $X -la`). Jalankan `komando agent skill install` (tanpa `sudo`) agar agen AI Anda mendapat skill versi ini, yang menyebutkannya.
- **Anda:** tidak ada yang berubah bagi orang; guard hanya berjalan untuk agen AI.

## Update ke v0.23.1

v0.23.1 memperbaiki `host ssh exec` di satu server Linux atau Unix: sejak v0.18.0, run dalam sesi bisa mengembalikan output yang kosong atau terpotong, dengan exit code-nya dan tanpa peringatan, saat output itu masih ditulis. Sekarang Komando menunggu sampai 20 detik lagi untuk server yang lambat, dan bila output masih bisa bertambah, Komando menyebutnya dalam peringatan (`meta.warnings` di JSON) beserta baris `--attach ID --offset N` yang membaca sisanya. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code, dan tidak memindahkan store, jadi `komando update v0.23.0` mengembalikannya. Yang baru: field `partial` di log audit, pada run yang outputnya mungkin masih bertambah.

- **Script dan agen AI Anda:** `next_from` sekarang juga datang dengan exit 0, di samping peringatan itu: baca exit code lebih dulu. Run yang meninggalkan proses yang memegang output di grup proses lain (`setsid server &`) baru kembali setelah sekitar 23 detik, bukan 3. Jalankan `komando agent skill install` (tanpa `sudo`) agar agen AI Anda mendapat skill versi ini.
- **Output dari v0.18.0 sampai v0.23.0:** Komando tidak bisa mengetahui run mana yang terpotong. Bila output itu penting, jalankan lagi perintahnya.

## Update ke v0.23.0

v0.23.0 menghentikan lebih banyak baris yang merusak. Program yang seluruhnya berasal dari variabel atau keluaran perintah, dengan argumen panggilan yang merusak (`$RM -rf /srv/data`), berhenti pada aturan baru `unknown-program`, dan baris merusak di belakang `busybox`, `toybox`, `rtk`, `taskset`, `chrt`, atau `caffeinate` berhenti sama seperti tanpa program itu. Simulasi apt (`apt-get -s upgrade` dan ejaan lainnya) berjalan tanpa flag dalam bentuk yang dikenal aturan `pkg-implicit-remove`. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code dan tidak memindahkan store, jadi `komando update v0.22.0` mengembalikannya.

- **Script dan agen AI Anda:** script yang menjalankan baris seperti itu menambahkan `--allow-dangerous` setelah seseorang setuju; untuk agen AI, flag itu membuka jendela di layar Anda. `komando policy check -- LINE` menyebut apa yang dihadapi sebuah baris sebelum Anda menjalankannya.
- **`VAULT_LOCKED`:** hint-nya memakai kata-kata baru; kode dan exit code tetap.
- **`komando doctor`:** dua pemeriksaan baru, `security:vault_pass_agent` dan `security:code_signature` (macOS). Baca [Pengaturan dan file, Batasan](settings.md#limits) untuk siapa yang bisa membaca kunci vault dan apa yang bisa Anda lakukan.

## Update ke v0.22.0

v0.22.0 mengubah cara `host ssh exec` dan `host winrm exec` mengirim dua kata atau lebih setelah `--`: setiap kata sampai ke program server seperti yang diberikan shell Anda, tidak lagi digabung menjadi satu baris yang dipecah lagi oleh shell server. Versi ini menyimpan perintah sebagai teksnya dengan secret disembunyikan, nama perintah yang berjalan, dan sebuah hash. Versi ini tidak menghapus atau mengganti nama perintah, flag, kode kesalahan, field JSON, atau exit code apa pun dan tidak memindahkan store, jadi `komando update v0.21.0` kembali ke versi sebelumnya.

- **Script dan agen AI Anda:** cari setiap panggilan exec dengan dua kata atau lebih setelah `--` yang kata bertanda kutipnya memuat `*`, `?`, `[`, daftar kurung kurawal (`{a,b}`), `$`, backquote, `|`, `;`, `&`, `<`, atau `>`, atau diawali `~`, untuk dibaca shell server. Berikan perintah itu sebagai satu kata setelah `--`, atau dengan `-c`: `-- ls '/var/log/*.gz'` menjadi `-- 'ls /var/log/*.gz'`. Jangan menunggu kegagalan untuk menemukannya: sebuah perintah bisa berhasil pada teks harfiahnya (`-- rm -f '/tmp/*.log'` tidak menghapus apa pun dan keluar dengan 0). Sebelum perintah berjalan, Komando menyebut setiap kata seperti itu menurut nomornya, di stderr dan di `meta.warnings`.
- **Kini ditolak atau gagal:** kata yang diawali `~/` berhenti dengan `USAGE` sebelum perintah berjalan (`-- mkdir -p '~/backup'`), dan `~` tunggal hanya mendapat catatan; kata pertama `NAME=value` (`-- VAR=1 make`) adalah nama program dan gagal dengan exit 127, jadi berikan variabelnya dengan `--env NAME=VALUE`.
- **Script yang membaca `data.command` dari JSON exec:** kini isinya adalah teks perintah yang disimpan, dengan secret disembunyikan, untuk setiap pembaca JSON, seperti sebelumnya untuk agen AI. Baca `commands` untuk nama perintah yang berjalan.
- **Server Windows:** Komando menjalankan Windows PowerShell (5.1). Program native (sebuah `.exe`) menerima kata-katanya menurut aturan PowerShell: kata kosong dibuang, dan kata yang memuat `"` bisa sampai terpecah dua.
- Satu kata setelah `--`, `-c "COMMAND"`, dan kata-kata biasa (`-- systemctl restart nginx`) bekerja seperti sebelumnya, dan `meta.contract` tetap 3. Yang baru: `commands` dan `command_sha256` di exec, serta `remote_commands` dan `remote_sha256` di audit log.
- **Skill agen AI Anda:** jalankan `komando agent skill install` (tanpa `sudo`) supaya agen AI Anda mendapat skill versi ini, yang menjelaskan cara kata-kata dikirim dan apa yang disimpan.

Lalu, sesuai versi yang Anda jalankan sekarang:

- **v0.21.0:** jalankan `komando update`, lalu `komando agent skill install` dan `komando doctor`.
- **Rilis yang lebih lama:** baca [Update ke v0.21.0](#update-to-v0210) dulu, lalu jalankan tiga perintah yang sama.
- **Kembali ke v0.21.0:** `komando update v0.21.0` (perintah ini bertanya dulu; agen AI butuh `--yes` dan "Allow once" dari Anda).

## Update ke v0.21.0

v0.21.0 menambahkan SSH key yang diberikan sebagai teksnya dan pertukaran kunci di `komando test`, serta menolak setiap redirect dari https ke http polos. Versi ini tidak menghapus apa pun dan tidak memindahkan store, jadi `komando update v0.20.1` kembali ke versi sebelumnya.

- **Script dan agen AI Anda:** tidak ada yang perlu diubah. Tidak ada perintah, flag, kode kesalahan, field JSON, atau exit code yang dihapus atau diganti namanya, dan `meta.contract` tetap 3. Yang baru: kode kesalahan `REGISTRY_STORAGE_DENIED` dan field `key_exchange`. Jalankan `komando agent skill install` (tanpa `sudo`) agar agen AI Anda mendapat skill versi ini.
- **Registry yang menyajikan layer dari storage lewat http polos:** `registry oci image copy` berhenti dengan `REGISTRY_STORAGE_DENIED`. Sajikan storage itu lewat https, atau biarkan registry menyajikan layer-nya sendiri (registry:2: `storage.redirect.disable: true`).
- **Kode persetujuan yang sudah Anda pasang:** tetap berfungsi. Pasang ulang hanya bila Anda ingin secret yang lebih panjang.

Lalu, menurut apa yang Anda jalankan sekarang:

- **v0.20.0 atau v0.20.1:** jalankan `komando update`, lalu `komando agent skill install` dan `komando doctor`.
- **Rilis yang lebih lama:** baca dulu [Update ke v0.20.0](#update-to-v0200), lalu jalankan tiga perintah yang sama.
- **Kembali ke v0.20.1:** `komando update v0.20.1` (Komando bertanya dulu; agen AI butuh `--yes` dan "Allow once" dari Anda).

## Update ke v0.20.1

v0.20.1 memperbaiki mode interaktif v0.20.0: formulir tambah dari menu menanyakan kata sandi dan menyimpannya, sebuah perubahan hanya mengenai yang Anda pilih, dan kursor ada di tempat Anda mengetik. Rilis ini tidak mengubah perintah, flag, kode kesalahan, atau field JSON, dan tidak memindahkan store, jadi `komando update v0.20.0` bisa kembali.

- **Script dan agen AI Anda:** tidak perlu mengubah apa pun. `meta.contract` tetap 3. Jalankan `komando agent skill install` (tanpa `sudo`) agar agen AI Anda mendapat skill versi ini.

Lalu, menurut apa yang Anda jalankan sekarang:

- **v0.20.0:** jalankan `komando update`, lalu `komando agent skill install` dan `komando doctor`.
- **Rilis yang lebih lama:** baca dulu [Update ke v0.20.0](#update-to-v0200), lalu jalankan tiga perintah yang sama.
- **Kembali ke v0.20.0:** `komando update v0.20.0` (Komando bertanya dulu; agen AI butuh `--yes` dan "Allow once" dari Anda).

## Update ke v0.20.0

v0.20.0 menambahkan mode interaktif: `komando` yang diketik sendiri oleh seseorang di terminal membuka menu enam grup (Q atau Esc untuk keluar). Rilis ini tidak menghapus apa pun dan tidak memindahkan store, jadi `komando update v0.19.0` bisa kembali.

- **Script Anda:** tidak perlu mengubah apa pun. Tidak ada perintah, flag, kode kesalahan, field JSON, atau exit code yang dihapus atau diganti namanya, dan `meta.contract` tetap 3. Script yang menjalankan `komando` saja sementara input dan output-nya adalah terminal Anda sekarang mendapat menu: suruh ia menjalankan `komando --help`. Script yang mencocokkan teks `--help` atau pesan kesalahan membaca kata-kata baru ([changelog](../../CHANGELOG.md), 0.20.0, Changed).
- **Agen AI:** mereka tidak pernah mendapat menu. Jalankan `komando agent skill install` (tanpa `sudo`) agar mereka mendapat skill versi ini.

Lalu, menurut apa yang Anda jalankan sekarang:

- **v0.19.0:** jalankan `komando update`, lalu `komando agent skill install` dan `komando doctor`.
- **v0.18.0, v0.18.1, atau v0.18.2:** baca dulu [Update ke v0.19.0](#update-to-v0190): v0.19.0 menghapus empat perintah dan menaikkan contract output ke 3. Lalu jalankan tiga perintah yang sama.
- **Rilis 0.17 terakhir atau yang lebih lama:** ikuti [Update ke v0.18.0](#update-to-v0180), dan ambil arsip v0.20.0 untuk dry run di langkah 1.
- **Kembali ke v0.19.0:** `komando update v0.19.0` (Komando bertanya dulu; agen AI butuh `--yes` dan "Allow once" dari Anda).

## Update ke v0.19.0

v0.19.0 menghapus empat perintah: `fs`, `pkg`, `docker`, dan `logs`. Rilis ini tidak memindahkan store, jadi `komando update v0.18.2` bisa kembali. Sebelum Anda update, lihat apa yang memanggil perintah itu:

- **Script Anda:** cari di dalamnya empat perintah itu (`fs`, `pkg`, `docker` dengan alias `container` dan `ctr`, dan `logs`) dan kode kesalahan perintah-perintah itu. [Changelog](../../CHANGELOG.md) memberi pengganti untuk setiap verb di bawah 0.19.0, Breaking. `meta.contract` sekarang 3 ([Apakah script saya tetap berfungsi?](output.md#will-my-scripts-keep-working)).
- **Aplikasi Komando:** aplikasi Mac dan iPhone yang sudah dibuat hanya menerima contract 2. Dengan v0.19.0 keduanya menyatakan "This komando speaks contract 3" dan tidak menjalankan apa pun. Di komputer yang dipakai aplikasi Komando, tetap di v0.18.2 sampai ada aplikasi yang menerima contract 3.
- **Agen AI:** agen yang memanggil perintah yang sudah dihapus mendapat `USAGE` (`unknown command`); untuk `docker`, hint menyebut `komando host ssh exec SERVER -- docker ...`. Skill dan `komando guide` v0.19.0 mengarahkannya ke `host ssh exec`, `copy`, dan snippet, setelah Anda menjalankan `komando agent skill install`.
- **Key ssh-gate yang dibuat dengan `--read-only` tanpa `--network`:** key itu tidak bisa lagi membaca log atau container atau mencantumkan folder, karena `snippet exec` dan `host ssh exec` ditolak untuknya; ia masih membaca satu file dengan `komando copy SERVER:PATH -`. Tambahkan `--network` ke barisnya bila perlu, atau baca sebagai orang. Key ponsel di server menjalankan `komando ssh-gate status`, seperti di v0.18.2.

Lalu, menurut apa yang Anda jalankan sekarang:

- **v0.18.0, v0.18.1, atau v0.18.2:** jalankan `komando update`, lalu `komando agent skill install` (tanpa `sudo`) dan `komando doctor`. Bila Anda memulai agen dengan folder pengaturan yang dipindahkan oleh sebuah variabel (`CLAUDE_CONFIG_DIR`, `CODEX_HOME`, `GEMINI_CLI_HOME`), jalankan `komando agent skill install` di shell tempat variabel itu diatur.
- **Rilis 0.17 terakhir atau yang lebih lama:** store pindah ke format 3, seperti di v0.18.0. Ikuti [Update ke v0.18.0](#update-to-v0180) di bawah, dan ambil arsip v0.19.0 untuk dry run di langkah 1 (dry run-nya sama).
- **Kembali ke v0.18.2:** `komando update v0.18.2` (Komando bertanya dulu; agen AI butuh `--yes` dan "Allow once" dari Anda). Store-nya sama, dan perintah yang dihapus menjawab lagi.

## Update ke v0.18.0

v0.18.0 memindahkan store ke format baru (format 3). Perpindahan ini hanya satu arah: Anda mengetik `komando doctor` di terminal Anda sendiri (bukan lewat SSH), membaca rencananya, dan menjawab `y`. Aplikasi Komando melakukan hal yang sama lewat jendela persetujuan Komando. Perintah lain tidak mengubah apa pun pada store yang belum pindah, dan menyuruh menjalankan `komando doctor`. Store yang memuat sesuatu yang tidak bisa dibawa perpindahan itu menghentikannya, dan perbaikannya dibuat dengan rilis v0.17 terakhir. Jadi lihat dulu:

1. Jalankan dry run versi baru di samping yang Anda punya. Dry run membaca store dan tidak mengubah apa pun. Unduh arsip v0.18.0 untuk komputer Anda dari [Releases](https://github.com/sgnd/komando/releases), ekstrak ke folder baru `komando-v0-18-0`, dan jalankan di sana:

   ```bash
   ./komando doctor --dry-run
   ```

   Di Windows: `.\komando.exe doctor --dry-run`.
2. Bila jawabannya `the move to format 3 would go ahead`: update dengan `komando update`, lalu jalankan `komando doctor`. Perintah itu menampilkan rencananya (jumlahnya, backup yang dibuat lebih dulu, bahwa rilis v0.17 tidak lagi membuka store sesudah perpindahan, dan jalan kembali) dan bertanya `Move the store to format 3 now? [y/N]`. Hanya `y` yang memindahkan; jawaban lain tidak mengubah apa pun.
3. Bila jawabannya `the move to format 3 would stop`: perintah mencantumkan setiap field dan langkahnya di bawah `to fix it`. Langkah itu menyebut rilis v0.17 terakhir beserta baris instalnya, dua perintah yang dijalankan di sana, dan update sesudahnya. Lakukan, lalu ulangi langkah 1.
4. Hapus folder `komando-v0-18-0`.

Sudah update? Jalankan `komando doctor --dry-run` dulu: perintah itu tidak pernah memindahkan store. Lalu `komando doctor` dan jawab `y`. Bila perpindahan berhenti, perintah tidak menulis apa pun, tidak membuat backup, dan memberi langkah yang sama.

Kembali ke rilis v0.17 terakhir setelah perpindahan: instal rilis itu, hentikan Komando, pindahkan `store.db` ke samping, salin backup `store-v0-17-backup-YYYY-MM-DD-HHMMSS.db` ke `store.db`, lalu jalankan `komando doctor --accept-old-copy` milik rilis itu di terminal Anda sendiri.

Backup itu memuat setiap secret seperti sebelum perpindahan. Setelah store yang sudah pindah berfungsi untuk Anda, `komando doctor --remove-old-copies` di terminal Anda sendiri menampilkannya dengan ukuran dan umurnya dan menghapusnya setelah jawaban ya Anda.

## Tab completion

Tekan Tab untuk melengkapi perintah, flag, dan nama server, conn, grup, dan tag. Nyalakan sekali, lalu buka terminal baru:

```bash
echo 'source <(komando completion zsh)' >> ~/.zshrc          # zsh (macOS)
echo 'eval "$(komando completion bash)"' >> ~/.bashrc        # bash (Linux)
echo 'eval "$(komando completion bash)"' >> ~/.bash_profile  # bash di macOS
```

Untuk fish dan PowerShell, lihat `komando completion --help`.

## Menghapus Komando

1. Hentikan apa yang masih dijalankan Komando. `komando status` mencantumkannya; `komando vpn KIND stop NAME` (sekali untuk setiap VPN yang dicantumkannya) dan `komando host ssh tunnel stop --all` menghentikannya.
2. Cabut skill dan guard dari agen AI: `komando agent skill uninstall` (tambahkan `--project` di folder tempat Anda menjalankan `agent skill install --project`).
3. Simpan salinan `~/.komando` bila mungkin butuh server atau secret itu lagi (lihat [Pindah ke komputer lain](import.md#move-to-another-computer)), lalu hapus foldernya. Kunci vault ada di keychain sistem? Bila salinannya disimpan, jalankan `komando config vault keychain --off` dulu, kalau tidak salinan itu tidak bisa dibuka nanti. Kalau tidak, hapus item keychain bernama `komando vault ...` (macOS: aplikasi Keychain Access; Windows: Credential Manager).
4. Hapus programnya: `rm "$(command -v komando)"` (dengan `sudo` bila ada di `/usr/local/bin`; di Windows hapus `komando.exe`), dan baris `export PATH=...` yang ditambahkan, bila ada.

## Pemecahan masalah

| Kode error | Artinya | Yang perlu dilakukan |
|-------|---------|----------------------|
| `NOT_WRITABLE` (exit 8) | folder Komando milik root | jalankan perintah `sudo` yang diberikan petunjuk |
| `VERSION_NOT_FOUND` (exit 3) | tidak ada rilis seperti itu, atau tidak ada untuk komputer ini | lihat [daftar rilis](https://github.com/sgnd/komando/releases) |
| `CONN_UNREACHABLE` (exit 4) | GitHub tidak bisa dijangkau | periksa koneksi internet dan `HTTPS_PROXY` |
| `TIMEOUT` (exit 7) | unduhan memakan waktu lebih lama dari `--timeout`; tidak ada yang berubah | `komando update --timeout 30m` |
| `CHECKSUM_MISMATCH`, `BAD_RELEASE` (exit 1) | unduhan rusak atau tidak berjalan di sini; tidak ada yang berubah | coba lagi; laporkan bila terjadi lagi |
| `SOURCE_BUILD` | Komando ini dibuild dari source di antara rilis | build ulang dari source |
