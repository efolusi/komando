# Secret

Simpan kata sandi, passphrase key, atau token sekali, lalu rujuk sebagai `credential:NAME` alih-alih mengetiknya. komando menampilkan nilai yang tersimpan hanya kepada orang yang memintanya dengan `--reveal` (`credential password show`, `credential key show`), di terminal atau setelah "Allow once" di jendela komando, dan tidak pernah kepada agen AI.

## Menyimpan kata sandi dan memakainya

```bash
komando credential password add web1-pass                          # ketik atau tempel setelah prompt, tidak ada yang ditampilkan
komando host ssh edit web1 --credential web1-pass
komando test web1
komando credential list                                   # nama, kapan berubah, apa yang memakainya
```

`komando credential list -o json` mencetak `data.credentials`: satu baris untuk setiap credential tersimpan, dengan `name`, `kind` (`password`, `token`, atau `key`), `updated_at`, dan `used_by`. Satu baris tidak pernah memuat nilai. `add` menyimpan nama baru sebagai jenis perintah yang Anda pakai (`credential password add` atau `credential token add`); nama yang sudah tersimpan tetap pada jenisnya, dan penggantian nama juga tidak mengubahnya.

Jika diketik tanpa argumen, `komando credential password add` menanyakan nama, lalu nilainya (disembunyikan).

## Menyimpan satu secret

Di terminal, `komando credential password add NAME` menanyakan nilainya dan menyembunyikannya saat Anda mengetik atau menempel:

```text
Paste or type the value for web1-pass, then press Enter (it stays hidden):
```

Tempel *setelah* prompt muncul. Teks yang diketik sebelum prompt muncul sudah tampil di layar, jadi komando tidak memakainya, dan mengatakannya: `Note: what was typed before this question showed was not used.` Jika teks itu adalah secret-nya, bersihkan layar dan ketik lagi. Nilai berisi beberapa baris (key, sertifikat) dimasukkan lewat stdin:

```bash
komando credential password add web1-pass                   # bertanya, disembunyikan
komando credential password add db-pass --from-env DB_PASS  # dari variabel lingkungan
pbpaste | komando credential password add vpn-pass          # dari clipboard (xclip -o di Linux)
komando credential token add tls-key < server.key        # nilai berisi beberapa baris
```

- Nilai di command line (`komando credential password add NAME VALUE`) ditolak dengan `SECRET_IN_ARGS`: nilai itu akan tertinggal di riwayat shell.
- Tempelan lebih dari satu baris di prompt berhenti dengan `USAGE` dan tidak menyimpan apa pun: kalau tidak, shell akan menjalankan baris lainnya.
- Nilai kosong (pipe kosong, variabel kosong, Enter di prompt) berhenti dengan `USAGE` dan tidak menyimpan apa pun.
- Dari pipe, pindah baris di akhir bukan bagian dari nilai. Spasi dipertahankan; komando memperingatkan bila nilai diawali atau diakhiri spasi.
- `credential password add` pada nama yang sudah ada menggantikan nilainya. Bila server atau conn yang dilindungi memakainya, komando bertanya dulu kepada Anda; agen AI atau script menambahkan `--yes` setelah seseorang setuju.
- `credential password add NAME --new` hanya menyimpan secret baru: bila NAMA sudah ada di vault, perintah berhenti dengan `SECRET_EXISTS` (exit 8) dan nilai yang tersimpan tetap. Nilainya masuk seperti tanpa `--new`. Bila beberapa perintah komando menyimpan nama yang sama dengan `--new` bersamaan, tepat satu yang menyimpannya dan yang lain berhenti dengan `SECRET_EXISTS`. Dengan `--dry-run` jawabannya sama: `SECRET_EXISTS` untuk nama yang sudah dipakai, `"action": "would_store"` untuk nama yang masih bebas.

```bash
komando credential token add api-token --new --from-env TOKEN   # tidak pernah menggantikan yang ada
```

## Memakai secret

Setiap flag credential (`--credential`, `--sudo-credential`, `--psk-credential`, dan `--passphrase-credential`) menerima nama credential yang tersimpan:

```bash
komando host ssh edit web1 --sudo-credential web1-sudo
komando database postgres add prod-db postgres://app@10.0.0.5/shop --credential prod-db-pass
komando credential key add work ~/.ssh/id_work --passphrase-credential work-pass
komando host ssh exec web1 --env DB_PASS=credential:prod-db-pass -- ./migrate.sh
```

Flag credential hanya menerima nama credential yang tersimpan: rujukan ke penyimpanan lain (`env:VAR`, `op://`) di sana ditolak dengan `USAGE`, dan nilainya tidak diulang. Untuk satu perintah (`--env`), rujukan juga bisa membaca kata sandi yang disimpan tim di tempat lain: `env:VAR`, `file:PATH`, HashiCorp Vault atau OpenBao (`vault:PATH#FIELD`), secret manager AWS, Google, dan Azure (`aws-sm:`, `gcp-sm:`, `azure-kv:`), 1Password Connect (`op://`), Bitwarden atau Vaultwarden (`bw://`), dan file KeePass (`kdbx:`). Lihat [Kata sandi dari password manager](servers.md#passwords-from-your-password-manager) untuk masing-masing dan login yang dipakainya. komando membaca nilai seperti itu hanya saat membutuhkannya dan tidak pernah menyimpannya.

## Menjalankan program di komputer ini dengan secret

```bash
komando credential run --env PGPASSWORD=credential:prod-db-pass -- psql -h 10.0.0.5 -U app shop
komando credential run -e AWS_SECRET_ACCESS_KEY=credential:aws-ci -e AWS_REGION=eu-west-1 -- terraform plan
```

`komando credential run` memulai program setelah `--` di komputer ini, dengan nilai `--env` di lingkungannya. komando membaca `credential:NAME` dari vault tepat sebelum program dimulai, jadi nilainya tidak pernah ada di baris perintah atau riwayat shell Anda. Program dimulai tanpa shell, dan mendapat lingkungan Anda tanpa variabel `KOMANDO_*` milik komando sendiri dan nilai yang membuka vault.

- Nilai vault yang dicetak program tampil sebagai `[credential:NAME]`.
- komando keluar dengan kode keluar program. Di Linux dan macOS, program yang dihentikan sinyal N membuat komando keluar dengan 128+N (143 untuk `SIGTERM`), seperti shell.
- `SIGTERM` atau `SIGHUP` ke komando diteruskan ke program, jadi program tidak terus berjalan dengan secret. Ctrl-C di terminal sampai ke program dengan sendirinya, satu kali. Ctrl-C kedua langsung mengakhiri komando dan mengakhiri program lebih dulu. Di Windows komando mengakhiri program.
- Di Linux program mendapat `SIGTERM` saat komando mati, juga karena `SIGKILL`. Di macOS dan Windows, komando yang dimatikan dengan cara itu meninggalkan program tetap berjalan dengan secret.
- komando menunggu 3 detik setelah program keluar sampai outputnya berakhir. Proses latar belakang peninggalan program yang masih memegang output diputus saat itu, dan komando keluar.
- Baris output yang lebih panjang dari 256 KiB dipotong, tetapi tidak pernah di dalam nilai tersembunyi sampai 1 MiB atau pola yang disamarkan seperti `password=...`. Private key yang terbuka di titik potong disembunyikan dari baris `BEGIN` sampai baris `END` (paling banyak 16 KiB lagi).
- Audit log mencatat path program, nama variabel, dan nama secret, tidak pernah nilainya.
- `--dry-run` menampilkan path program dan secret mana yang masuk ke variabel mana, dan tidak membaca nilai apa pun. Dry run tidak bertanya kepada siapa pun: persetujuan yang dibutuhkan eksekusi sungguhan ada di `meta.would_need` dan `meta.would_be_blocked`.
- Rujukan dalam bentuk apa pun (`credential:`, `env:`, `file:`, `vault:`, `op://`, ...) di argumen program ditolak: taruh di `--env`. URL `file://` bukan rujukan dan lolos. Ini penjaga terhadap kesalahan, bukan batas keamanan: komando tidak pernah menguraikan rujukan di argumen. komando menemukan `credential:` di mana saja, tetapi bentuk lain hanya di awal argumen atau setelah `=`, jadi `-penv:PW` diteruskan apa adanya.
- Agen AI butuh jawaban ya dari seseorang untuk setiap secret (`SECRET_DESTINATION`): program bisa mencetak nilai dalam bentuk yang tidak dikenali penyamaran. Jendela menyebut secret-nya, path lengkap program, variabel `--env` lainnya, dan menyatakan bila program Anda mana pun bisa menggantikan program itu.
- Dalam eksekusi agen AI dengan secret, program mendapat `HOME`, `USER`, dan `LOGNAME` dari akun Anda (`USERPROFILE` di Windows), bukan dari lingkungan agen, ditambah `LANG`, `LC_*`, `TERM`, `TMPDIR`, `TZ`, folder sistem Windows, `PATH` sistem, dan nilai `--env`-nya. Pager, editor, helper askpass, atau proxy yang diatur agen bisa meneruskan nilainya.
- Dalam eksekusi itu, nilai `--env` biasa dari agen boleh menambah variabel tetapi tidak pernah menggantikan variabel yang diatur komando (`HOME`, `PATH`, `USER`, `LANG`, `LC_*`, ..., dalam huruf besar atau kecil), dan tidak boleh mengatur apa yang menentukan kode atau pengaturan mana yang dimuat program (`USAGE`): `LD_PRELOAD`, `DYLD_*`, `NODE_OPTIONS`, `PYTHON*`, `BASH_ENV`, pager (`*PAGER`), `EDITOR`, `VISUAL`, helper askpass, file rc (`PSQLRC`, `*RC`), proxy (`*_proxy`), `GIT_*`, `SSH_*`, `XDG_*`, file konfigurasi sebuah tool (`KUBECONFIG`, `DOCKER_CONFIG`, `*_CONFIG_FILE`, `AWS_*_FILE`, `NPM_CONFIG_*`), toolchain yang memilih binary (`CC`, `CXX`, `GOFLAGS`, `GOTOOLCHAIN`, `CARGO_*`, `RUSTC_WRAPPER`, `JAVA_HOME`, `MAVEN_OPTS`, `GRADLE_OPTS`), dan sejenisnya. Variabel seperti `PGHOST`, `AWS_REGION`, atau `TF_VAR_*` lolos. Jendela menampilkan nilai `--env` biasa.
- Di Linux, bila akun Anda tidak ada di `/etc/passwd` (hanya LDAP atau sssd yang mengenalnya), komando tidak bisa membaca `HOME` akun Anda. Program lalu mendapat `HOME` sementara yang kosong, yang dihapus komando sesudahnya, dan komando menyatakannya di stderr.
- Bila file program berubah antara pemeriksaan dan awal eksekusi, komando berhenti (`TOOL_MISSING`) dan program tidak berjalan. Di Linux komando memulai file yang diperiksanya, lewat file yang terbuka.
- Risiko yang diterima: program di folder yang bisa ditulis program Anda mana pun (milik Homebrew, npm, `~/.local/bin`) tidak ditolak, karena di sanalah tool seperti `wrangler` berada. Untuk agen AI, jendela menyebut path lengkapnya dan memperingatkan bahwa program itu bisa digantikan, dan seseorang yang memutuskan.
- Secret yang dipakai server, conn, atau VPN yang dilindungi juga bertanya kepada orang di terminal, seperti perubahan pada server yang dilindungi.

## Memeriksa secret

```bash
komando credential password show web1-pass      # apakah ada, apa yang memakainya, peringatan soal spasi (tanpa nilai)
```

komando tidak punya perintah yang membandingkan nilai yang diketik dengan yang tersimpan. Orang yang ragu pada sebuah nilai mengaturnya lagi dengan `credential password add`, atau membacanya dengan `credential password show --reveal`.

## Melihat nilai lagi

```bash
komando credential password show web1-pass --reveal            # cetak (seseorang, di terminal)
komando credential password show web1-pass --reveal | pbcopy   # atau salin
komando credential key show deploy --reveal > deploy.key     # private key dari key yang dibuat komando
```

- **Di terminal**, komando mencetak nilainya: Anda sendiri yang mengetik perintahnya.
- **Dari program tanpa terminal**, seperti aplikasi Komando untuk Mac, komando lebih dulu bertanya kepada Anda di jendelanya sendiri, menyebut secret, perintah, dan program yang memulainya ("Started from: Komando"). Nilai ditampilkan hanya setelah **Allow once**; dengan `komando config approval-code` menyala, jendela juga meminta kode 6 digit. Desktop Linux atau BSD hanya mendapat jendela itu bersama kode persetujuan, dan tanpa layar perintah berhenti dengan `REVEAL_NEEDS_TERMINAL`: jalankan di terminal.
- **komando tidak pernah menunjukkan nilai atau private key kepada agen AI**, bahkan dengan jawaban ya dari Anda: komando menolak dengan `REVEAL_NEEDS_TERMINAL` dan tidak membuka jendela. Agen memakai `credential:NAME` dalam sebuah perintah. Key lewat `ssh-gate` (aplikasi iPhone dan iPad) juga ditolak.
- Dry run tidak menampilkan nilai dan tidak bertanya kepada siapa pun.
- Setiap nilai yang ditampilkan masuk ke audit log, sebagai `credential.password.reveal`, `credential.token.reveal`, atau `credential.key.reveal`, dengan cara Anda mengizinkannya (`via`: `terminal` atau `window`) dan program yang memulai komando (`started_from`); setiap penolakan juga masuk ke sana, dengan nama secret atau key-nya. Nilainya tidak pernah.
- `credential key show --reveal` hanya mencetak key yang disimpan komando di store tersegelnya (dibuat dengan `credential key create`, atau ditempel atau dikirim lewat pipe dengan `credential key add NAME`); untuk key yang ditambahkan dari file, komando menyebut file itu.

## Mengganti nama dan menghapus

```bash
komando credential password rename vpn-password office-vpn-pass --dry-run   # apa yang akan berubah
komando credential password rename vpn-password office-vpn-pass             # setiap server, conn, key, dan VPN ikut
komando credential password remove old-pass other-old-pass                      # semuanya, atau tidak sama sekali
```

- `credential password rename` mengarahkan setiap server, conn, key, dan VPN yang memakai `credential:OLD` ke `credential:NEW` dalam satu langkah (juga opsi URL conn seperti `?ca=credential:OLD`). Script dan file milik sendiri tidak diubah.
- Bila BARU sudah ada, tambahkan `--overwrite`; apa yang memakai BARU lalu mendapat nilai LAMA. Bila server atau conn yang dilindungi memakai BARU, komando bertanya dulu kepada Anda (`--yes` untuk agen AI atau script).
- `credential password remove` ditolak selama ada yang memakai sebuah nama (`SECRET_IN_USE` mencantumkan apa yang memakainya); arahkan pemakainya ke secret lain dulu, atau ganti namanya.
- Secret yang dihapus tidak punya salinan, jadi di terminal Anda mengetik nama secret-nya dulu (beberapa sekaligus: jumlahnya). Agen AI atau script menambahkan `--allow-dangerous` setelah seseorang setuju (kalau tidak, `POLICY_BLOCKED`).

## Tempat penyimpanan, dan key-nya

Secret disegel dengan AES-256-GCM di `~/.komando/store.db`. Key yang membukanya ada di keychain OS (keychain macOS, Secret Service Linux, Credential Manager Windows), atau di `~/.komando/store.key` bila tidak ada keychain, atau berasal dari passphrase di `KOMANDO_VAULT_PASS`. Keychain dan passphrase menjauhkan vault dari salinan `~/.komando` (`store.key` ikut terbawa bersamanya). Tidak satu pun menjauhkannya dari program yang berjalan sebagai user Anda, termasuk shell agen AI: lihat [Pengaturan dan file](settings.md#limits) untuk siapa yang bisa membaca key dan apa yang bisa Anda lakukan.

```bash
komando doctor                       # mana dari ketiganya yang dipakai, dan peringatan apa pun
komando config vault keychain              # pindahkan key dari store.key ke keychain
komando config vault keychain --off        # pindahkan kembali ke store.key (komando bertanya dulu)
komando config vault passphrase            # beri store sebuah passphrase, atau ubah
komando config vault passphrase --off      # kembali ke key acak di store.key (komando bertanya dulu)
komando config vault passphrase --dry-run
```

komando memakai keychain dengan sendirinya hanya saat store baru membuat key-nya, dan untuk menyimpan hitungan perubahan store di samping key yang ada di sana. komando membiarkan keychain dengan `KOMANDO_KEYCHAIN=off` (CI, container, test), di tempat yang tidak punya tool keychain, dan di Mac yang user-nya tidak punya keychain default (`HOME` yang diubah): key lalu masuk ke `store.key`, dan `komando doctor` menyatakannya. komando tidak pernah membuat macOS menanyakan di mana menyimpannya. `KOMANDO_KEYCHAIN=off` milik agen AI tetap membiarkan komando membaca dan menaikkan hitungan perubahan: agen tidak bisa mematikan pemeriksaan salinan lama dengan cara itu. Agen juga tidak bisa mengarahkan komando ke keychain lain: path `KOMANDO_KEYCHAIN` miliknya (file keychain di Mac) tidak dipakai, jadi panggilannya menyimpan key dan hitungan di keychain login. komando membuka store yang key-nya ada di file keychain Anda sendiri hanya untuk perintah Anda, tidak pernah untuk perintah agen; program lain milik Anda tetap bisa membaca item di file itu selama file itu tidak terkunci.

Perintah-perintah ini mengubah tempat key berada, jadi hanya orang di terminal yang menjalankannya (`NEEDS_PERSON` untuk agen AI atau script); `--dry-run` menampilkan pratinjaunya untuk siapa pun. `--off` mematikan sebuah pemeriksaan, jadi komando bertanya dulu; script menambahkan `--yes`. Detail: [Pengaturan dan file](settings.md#where-the-vaults-key-lives).

komando mengeluarkan `KOMANDO_VAULT_PASS` dan variabel unlock password manager dari lingkungannya saat dimulai, sehingga tidak ada program yang dijalankannya mewarisinya (lihat [Variabel lingkungan](settings.md#environment-variables)).

## Untuk agen AI

Tidak ada perintah yang menampilkan nilai tersimpan kepada agen: output menampilkan `[credential:NAME]` atau `[hidden]`. Penyembunyian itu upaya terbaik, bukan tembok (lihat [Batasan](#limits)): komando menyembunyikan nilai tersimpan sebagaimana nilai itu ditulis, juga yang di-encode base64 atau URL, dan nilai yang juga ada di server atau tabel yang bisa dibaca agen bisa muncul kembali dalam bentuk lain. Agar nilai tidak sampai ke agen, jauhkan dari server tempat agen bekerja, sebut kolom data pribadi di `mask_columns`, dan batasi hak user database.

| Agen ingin | Agen menjalankan | Atau mendapat |
|---|---|---|
| menyimpan kata sandi yang diketahui pengguna | meminta pengguna menjalankan `komando credential password add NAME` | `NEEDS_PERSON` |
| menyimpan token yang dibuat sebuah program | `echo "$TOKEN" \| komando credential token add NAME` atau `--from-env VAR` | |
| menambahkan SSH key | `komando credential key add NAME FILE` untuk file key; untuk teks key, meminta pengguna menjalankan `komando credential key add NAME` dan menempelnya | `NEEDS_PERSON`, juga lewat pipe |
| melihat pratinjau perubahan | perintah yang sama dengan `--dry-run` | `meta.would_be_blocked` menyebut apa yang dibutuhkan eksekusi sungguhan |
| memakai secret | `credential:NAME` di sebuah flag | `SECRET_DESTINATION`: seseorang mengizinkan ke mana secret itu pergi |
| mengganti nama, menghapus | `credential password rename`, `credential password remove` | |
| membaca nilai | bertanya kepada pengguna (`credential password show --reveal`, `credential key show --reveal`) | `REVEAL_NEEDS_TERMINAL`, `NEEDS_PERSON` |

Agen tidak pernah meminta kata sandi di chat: hint menyebut perintah yang dijalankan pengguna di terminalnya sendiri. Teks private key tidak melewati agen, bahkan lewat pipe, berbeda dengan token: agen akan mengirimnya dari konteksnya sendiri (lalu key itu ada di transkrip) atau dari file (lalu `credential key add NAME FILE` yang menambahkan file itu).

## Batasan

- Menyembunyikan nilai di output server adalah upaya terbaik (lihat [Keamanan](safety.md#limits)); nilai yang tidak boleh pernah dilihat agen tempatnya di luar server dan tabel yang bisa dibacanya.
- Nilai vault yang berupa kata umum (seperti `shared`) disembunyikan di mana pun kata itu muncul, termasuk di catatan komando sendiri. Itu sisi yang aman: nilainya tidak pernah tampil. `credential password add`, `import`, `vpn KIND add`, dan `doctor` memperingatkan nilai yang hanya berisi huruf dan lebih pendek dari 10 karakter, atau kata sandi yang umum; pakai nilai yang lebih panjang, atau tambahkan angka atau simbol.
- Secret dari password manager (`vault:`, `op://` ...) dibaca saat dibutuhkan dan tidak pernah disimpan, jadi manager itu wajib bisa dijangkau setiap kali.
- Vault yang key-nya ada di keychain hanya terbuka di tempat keychain itu tidak terkunci. Folder yang disalin hanya membuka secret-nya dengan passphrase (lihat [Pindah ke komputer lain](import.md#copy-the-folder-everything-with-passwords)).
- Program yang berjalan sebagai user Anda sendiri, termasuk shell agen AI, bisa membaca key di setiap platform; lihat [Pengaturan dan file](settings.md#limits) untuk caranya dan apa yang bisa Anda lakukan.

## Pemecahan masalah

| Kesalahan | Artinya | Yang perlu dilakukan |
|-------|---------|----------------------|
| `SECRET_IN_ARGS` (exit 2) | nilai ada di command line | `komando credential password add NAME`, lalu ketik setelah prompt |
| `USAGE` (exit 2) | nilai kosong, atau tempelan beberapa baris | ketik lagi, atau berikan beberapa baris lewat stdin: `komando credential token add NAME < FILE` |
| `SECRET_NOT_FOUND`, `SECRET_UNRESOLVED` (exit 3) | tidak ada secret dengan nama itu, atau rujukan yang tidak bisa dibaca | `komando credential list` |
| `SECRET_EXISTS` (exit 8) | `credential password rename` ke nama yang sudah dipakai, atau `credential password add --new` pada nama yang sudah tersimpan | pilih nama lain; untuk menggantikannya, tambahkan `--overwrite` (rename) atau jalankan `komando credential password add NAME` tanpa `--new` |
| `SECRET_IN_USE` (exit 8) | `credential password remove` pada secret yang masih dipakai sesuatu | arahkan pemakainya ke secret lain, atau `credential password rename` |
| `NEEDS_PERSON` (exit 6) | hanya orang yang bisa melakukan ini (`credential password add` untuk agen, `config vault keychain`, `config vault passphrase`) | orangnya menjalankannya di terminalnya sendiri |
| `VAULT_LOCKED` (exit 1) | vault punya passphrase dan `KOMANDO_VAULT_PASS` belum diatur | jalankan perintahnya di terminal yang tidak dipakai agen AI, dengan `KOMANDO_VAULT_PASS` diatur hanya di sana dan tidak di profil shell (agen AI bertanya kepada pengguna) |
| `VAULT_DECRYPT` (exit 1) | `KOMANDO_VAULT_PASS` bukan passphrase vault ini | atur yang benar; tidak ada yang hilang. `komando doctor` menyebut mode mana yang dipakai |
| `VAULT_KEY` (exit 1) | key hilang: `store.key` tidak ada, atau item keychain ada di komputer lain | pulihkan `~/.komando/store.key` dari backup, atau jalankan `komando config vault keychain` di komputer yang keychain-nya menyimpan key itu |
| `KEYCHAIN_SLOW` (exit 1) | keychain tidak menjawab tepat waktu, jadi tidak ada yang diubah | jalankan lagi sebentar lagi; `komando doctor` bila terus terjadi |
| `KEYCHAIN_FAILED` (exit 5) | keychain tidak bisa dibaca, jadi komando tidak bisa memeriksa apakah store adalah salinan terbaru; tidak ada yang diubah | seseorang membuka kunci keychain (agen AI bertanya kepada pengguna), lalu jalankan lagi; di komputer tanpa keychain yang berfungsi, seseorang mengatur `KOMANDO_KEYCHAIN=off` |
