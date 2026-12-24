# Pengaturan dan file

Ubah pengaturan komando, lihat di mana datanya dan kunci yang membukanya disimpan, dan pelajari cara memperbarui komando ke rilis terbaru.

## Mengubah pengaturan

```bash
komando config show                          # setiap pengaturan: KEY VALUE DEFAULT ALLOWED, dan di mana file berada
komando config get parallel
komando config set parallel 20
komando config set default_timeout 10m
komando doctor                               # periksa pengaturan, inventaris, dan keamanannya
```

Jika diketik tanpa argumen, `komando config set` menanyakan pengaturannya, lalu nilainya.

`config set` menyatakan apa yang berubah:

```text
parallel: 10 → 20
```

Di JSON, `config show` memberi setiap pengaturan di `data.keys`.

## Daftar pengaturan

| Key | Yang dikendalikannya | Nilai | Default |
|-----|----------------------|-------|---------|
| `host_key_policy` | apa yang terjadi pada server yang belum pernah dilihat komando | `accept-new` (ingat dan tampilkan fingerprint-nya), `strict` (tolak sampai Anda menjalankan `komando host ssh trust`), `off` (mematikan sebuah pemeriksaan) | `accept-new` |
| `default_user` | nama login saat server tidak punya | sebuah nama login; kosong = akun yang menjalankan komando (dari sistem, bukan `$USER`) | (kosong) |
| `default_timeout` | berapa lama perintah boleh berjalan di setiap server | durasi di atas 0 (`30s`, `5m`, `1h`) | `5m` |
| `connect_timeout` | berapa lama menunggu server menjawab | durasi di atas 0 | `15s` |
| `parallel` | berapa server yang dikerjakan sekaligus | 1 atau lebih | `10` |
| `max_output_bytes` | output yang disimpan per stream per server | 1024 atau lebih | `262144` (256 KiB) |
| `audit` | menyimpan audit log | `on`, `off` (mematikan sebuah pemeriksaan) | `on` |
| `audit_sql` | cara teks SQL disimpan di audit log | `full`, `hash` (SHA-256, sehingga query yang berulang bisa dicocokkan), `off` (mematikan sebuah pemeriksaan) | `full` |
| `audit_syslog` | juga mengirim setiap record audit ke server log pusat (SIEM) | `udp://HOST:514`, `tcp://HOST:514`, `tls://HOST:6514`, `off` (perubahan apa pun mematikan sebuah pemeriksaan) | `off` |
| `mask_personal` | di mana agen AI melihat alamat email, nomor telepon, nomor kartu, dan IBAN disembunyikan (lihat [Data pribadi](safety.md#personal-data)) | `protected`, `all`, `off` (menampilkan lebih banyak mematikan sebuah pemeriksaan) | `protected` |
| `login_for` | berapa lama `komando test TARGET` menyimpan login server untuk perintah berikutnya, termasuk milik agen AI | durasi, seperti `2h`; agen AI butuh jawaban ya dari seseorang untuk memperpanjangnya | `8h` |
| `approval_language` | bahasa jendela persetujuan (lihat [Keamanan](safety.md#the-approval-window-in-indonesian)) | `auto` (Indonesia bila bahasa sistem Anda Indonesia, kalau tidak Inggris), `en`, `id` | `auto` |
| `prompt_style` | cara komando bertanya kepada orang. `komando` yang diketik sendiri membuka menu keyboard untuk orang di terminal (tidak pernah untuk agen AI, script, pipe, atau CI); `lines` mempertahankan pertanyaan komando satu baris demi satu baris, yang dibaca screen reader berurutan | `auto` (layar terbuka bila terminal sanggup membawanya), `lines` (tidak pernah layar) | `auto` |
| `update_notice` | baris di bawah baris pertama `komando` yang diketik sendiri saat rilis yang lebih baru keluar, `newest` di `komando version -o json`, dan permintaan harian untuk tag rilis terbaru ([Instal](install.md#when-a-newer-release-is-out)) | `on`, `off` (tanpa permintaan, tanpa baris) | `on` |
| `vpn_idle` | tutup VPN yang dimulai komando setelah selama ini tanpa perintah dan tanpa koneksi terbuka melaluinya | durasi; `0` = tidak pernah menutup. Memperpanjang, atau `0`, bertanya dulu (agen AI butuh jawaban ya dari seseorang) | `30m` |

Perubahan yang mematikan sebuah pemeriksaan bertanya dulu kepada Anda di terminal (`This turns off a komando safety check: ... Continue? [y/N]`); agen AI atau script menambahkan `--yes` setelah seseorang setuju. Lihat [Apa yang butuh jawaban ya](safety.md#what-needs-a-yes).

```bash
komando config set host_key_policy strict    # tolak server yang belum Anda percayai
komando config set audit_sql hash            # jauhkan teks SQL dari riwayat
komando config set vpn_idle 0                # jangan pernah menutup VPN karena tidak terpakai
komando config set audit_syslog tls://siem.example:6514   # juga kirim audit ke server log (komando bertanya dulu)
```

Dengan `audit_syslog` diatur, setiap record audit juga dikirim ke server log saat ditulis: syslog (RFC 5424, facility authpriv, program `komando`, message id `audit`, JSON record sebagai pesan) lewat UDP, TCP, atau TLS. Log lokal tetap menjadi catatannya: bila server log tidak menjawab, komando menyatakannya sekali di stderr dan perintah dilanjutkan. Salinan di mesin lain menjaga riwayat bahkan bila seseorang dengan akun user yang sama menulis ulang file lokal.

Nilai negatif ditolak. Setiap perubahan dicatat di `komando audit list` dengan nilai lama dan barunya.

Sebagian besar pengaturan juga punya flag untuk sekali jalan: `--timeout`, `--connect-timeout`, `--parallel` (`-P`), `--max-output`, dan `--host-key-policy`. Bila tidak disebut, flag mengambil dari pengaturan: `komando schema` menampilkan flag seperti itu dengan `"default": "0"` (tidak diberikan) dan `"default_from": "setting:default_timeout"` (pengaturan yang dibacanya).

`--host-key-policy` menerima `accept-new`, `strict`, atau `off` (huruf besar atau kecil); selain itu adalah kesalahan `USAGE`, tidak pernah pemeriksaan yang lebih longgar. Flag yang lebih longgar daripada pengaturan `host_key_policy` (`accept-new` saat pengaturannya `strict`, atau `off`) butuh jawaban ya yang sama dengan melonggarkan pengaturan lewat `config set`: `SAFETY_SETTING` untuk agen AI atau script tanpa `--yes`. `--dry-run` milik agen tersambung dengan pengaturannya.

## Meminta kode sebelum perintah berisiko dari agen

Saat agen AI menambahkan `--yes`, `--allow-dangerous`, atau `--reveal`, komando membuka jendela "Allow once" di layar (lihat [Keamanan](safety.md#when-you-are-at-the-terminal)). Agar butuh lebih dari satu klik, nyalakan kode persetujuan: jendela lalu juga meminta kode 6 digit dari aplikasi authenticator di ponsel. Di Linux dan BSD permintaan tampil di jendela tersendiri, dengan jendela kedua untuk kode; keduanya memuat tag permintaan yang sama di judulnya, menutup jendela permintaan berarti Deny, dan permintaan kedua menunggu sampai jendela yang pertama tertutup.
Di macOS, jendela itu meminta Touch ID, Apple Watch, atau kata sandi login Anda sesudah **Allow once**, dan tidak memakai kode. Kodenya tetap berlaku untuk Linux, BSD, dan Windows bila memakai vault yang sama.

```bash
komando config approval-code             # menampilkan secret untuk ditambahkan ke aplikasi authenticator Anda
komando config approval-code --off       # matikan lagi (komando bertanya dulu)
```

Di desktop Linux atau BSD, kodenya wajib: program lain bisa menekan tombol jendela di sana, jadi tanpa kode komando tidak membuka jendela dan agen meminta Anda menjalankan perintahnya sendiri.

Kode menghentikan agen yang hanya bekerja lewat komando atau dikurung dalam sandbox. Program yang berjalan bebas sebagai Anda bisa membaca vault dan menghitung kode sendiri; lihat [Batasan](safety.md#limits).

Setiap kode hanya berlaku sekali. komando mengingat, di store tersegelnya, kode terakhir yang diterimanya; kode yang sama, atau yang lebih lama, tidak mengizinkan jendela kedua, bahkan dalam 30 detik yang sama. Tunggu kode berikutnya yang ditampilkan aplikasi. Kode yang diketik saat menyalakannya juga dihitung terpakai.

Secret-nya 280 bit acak, ditampilkan sebagai 56 karakter base32 (kelipatan 8, tanpa padding) dan sebagai tautan `otpauth://`. Proyek komando belum mencobanya di aplikasi authenticator mana pun. Bila aplikasi Anda menolaknya, atau kode yang ditampilkannya tidak cocok, komando menjawab `CODE_WRONG` dan tidak mengubah apa pun; beri tahu kami aplikasi mana itu.

Hanya orang di terminal yang bisa menyalakannya: secret ditampilkan sekali, di sana. Mematikannya adalah jawaban ya seperti perubahan keamanan lainnya, jadi untuk agen AI butuh jendela dan kodenya juga. `komando config show` menyatakan apakah kode itu menyala.

Di Windows, jendela hanya menghitung klik atau penekanan tombol dari mouse atau keyboard sungguhan: program lain tidak bisa menekan "Allow once" untuk Anda. Ini juga berarti screen reader atau tool lain yang menekan tombol untuk Anda tidak bisa menekannya. Di macOS, program yang punya izin Accessibility (System Settings, Privacy & Security) bisa mengklik tombol di jendela mana pun, termasuk yang ini. Jadi "Allow once" di macOS dihitung hanya sesudah Touch ID, Apple Watch, atau kata sandi login Anda, yang tidak bisa diberikan program mana pun untuk Anda, dan terminal yang punya izin itu juga mendapat jendelanya. Hanya bila pemeriksaan itu tidak bisa berjalan, terminal seperti itu tidak mendapat jendela: agen meminta Anda menjalankan perintahnya sendiri (lihat [Keamanan](safety.md#seatbelts-for-ai-agents)).

## Variabel lingkungan

| Variabel | Fungsinya |
|----------|-----------|
| `KOMANDO_HOME` | tempat komando menyimpan datanya (default `~/.komando`, di Windows `%USERPROFILE%\.komando`). Untuk agen AI, setiap perintah dengan folder lain berhenti, dry run juga (lihat [Keamanan](safety.md#seatbelts-for-ai-agents)); bila data disimpan di tempat lain, jadikan `~/.komando` sebuah link ke sana |
| `KOMANDO_VAULT_PASS` | opsional: passphrase vault, sebagai ganti kunci di keychain atau di `store.key`. Vault baru memakainya pada perubahan pertamanya, saat komando membuat store; `komando config vault passphrase` menambah atau mengubahnya nanti (lihat [di bawah](#a-passphrase-instead-of-the-keychain)). Atur hanya di terminal yang tidak dipakai agen AI ([Batasan](#limits)) |
| `KOMANDO_KEYCHAIN` | `off`: komando tidak memakai keychain, dan vault baru menyimpan kuncinya di `store.key`, kecuali orang di terminal memilih passphrase saat store dibuat (runner CI, container, test). Di Mac, path ke file keychain yang dipakai sebagai ganti keychain login, untuk kunci store dan hitungan perubahannya. Agen AI tidak bisa memindahkan keychain: `off` miliknya tidak memindahkan hitungan perubahan (pemeriksaan salinan lama), dan path-nya tidak dipakai sama sekali, jadi panggilan agen menyimpan kunci dan hitungan di keychain login. komando membuka store yang kuncinya ada di file keychain Anda sendiri hanya untuk perintah Anda, tidak pernah untuk perintah agen; program lain milik Anda tetap bisa membaca item di file itu selama file itu tidak terkunci. Sebaliknya, store yang dibuat agen menyimpan kuncinya di keychain login, jadi perintah Anda dengan `KOMANDO_KEYCHAIN` yang diatur ke sebuah file tidak menemukannya di sana |
| `KOMANDO_ACTOR` | nama yang dicatat di `komando audit list` (misalnya `claude`); tanpanya dipakai `USER` (`USERNAME` di Windows), lalu akun komputer Anda (launchd, cron) |
| `KOMANDO_OUTPUT` | output default: `json` atau `text` |
| `KOMANDO_AGENT`, `AI_AGENT` | menandai pemanggil sebagai agen AI, untuk agen yang tidak dikenal komando lewat variabelnya sendiri: output menyembunyikan secret dan `--yes`, `--allow-dangerous`, serta `--reveal` butuh seseorang yang mengizinkan (lihat [Keamanan](safety.md#seatbelts-for-ai-agents)). Nilai apa pun dihitung, juga `0` atau kosong |
| `KOMANDO_NO_DIALOG` | nilai apa pun: jangan pernah menampilkan jendela persetujuan, seperti lewat SSH. `--yes`, `--allow-dangerous`, atau `--reveal` dari agen AI lalu ditolak, dan agen meminta Anda menjalankan perintah di terminal Anda sendiri |
| `CI` | job CI (nilai apa pun kecuali `false` atau `0`): komando tidak pernah bertanya apa pun, bahkan di terminal, dan tidak pernah bertanya tentang rilis terbaru |
| `KOMANDO_UPDATE_NOTICE` | `off` (juga `0` atau `false`): tanpa permintaan harian untuk tag rilis terbaru dan tanpa baris tentangnya, apa pun isi `update_notice` ([Instal](install.md#when-a-newer-release-is-out)) |
| `KOMANDO_UPDATE_CHECK` | `1`: `komando version` boleh memulai permintaan harian untuk tag rilis terbaru, untuk aplikasi yang menampilkan `newest` (tanpanya, hanya orang di terminal yang memulainya) |
| `KOMANDO_EXPERIMENTAL` | nyalakan fitur yang masih diuji, menurut namanya (`ssm`: klien AWS Session Manager milik komando sendiri, lihat [Server](servers.md)) |
| `KOMANDO_EXPERIMENTAL_VPN` | nyalakan jenis VPN yang masih diuji (`fortinet,pulse`, atau `all`; lihat [VPN](vpn.md)) |
| `KOMANDO_IPSEC_DEBUG` | `1` menulis pertukaran IPsec ke log VPN, untuk mencari tahu mengapa server tidak menjawab |
| `KOMANDO_APPROVAL_DEBUG` | nilai apa pun: setiap jendela persetujuan macOS menambahkan apa yang dilihatnya ke `approval-debug.log` di `~/Library/Application Support/komando/run/` (mode 0600): setiap tombol yang diterimanya (disebut namanya hanya selama tombol atau script milik jendela itu sendiri memegang fokus; di kolom teks hanya digit, huruf, Tab, panah, atau lainnya), kontrol mana yang memegang fokus, kesalahan handler, bagaimana jendela berakhir dan bagaimana `osascript` keluar, beserta output kesalahannya. Teks yang ditampilkan jendela diganti dengan `[panel text]` |
| `NO_COLOR` | matikan warna di status line |

Variabel untuk password manager dan login cloud dicantumkan di [Server](servers.md).

komando mengeluarkan `KOMANDO_VAULT_PASS` dan variabel unlock password manager (`KOMANDO_KDBX_PASSWORD`, `KOMANDO_KDBX_KEYFILE`, `KOMANDO_BW_PASSWORD`, `KOMANDO_BW_CLIENT_SECRET`, `OP_CONNECT_TOKEN`, `VAULT_TOKEN`, `BAO_TOKEN`) dari lingkungannya saat dimulai: program yang dijalankannya tidak mewarisinya, dan tunnel, sesi VPN, serta login latar belakangnya mendapatkannya lewat inputnya.

## Tempat komando menyimpan datanya

Semuanya ada di `~/.komando/` (di Windows `%USERPROFILE%\.komando`; ubah dengan `KOMANDO_HOME`). Hanya Anda yang bisa membacanya:

- **macOS dan Linux:** foldernya bermode 0700 dan file-nya 0600.
- **Windows:** mode file tidak berfungsi di sana, jadi komando memberi folder itu daftar akses tersendiri: hanya user itu dan sistem, diteruskan ke setiap file di dalamnya. `komando doctor` memperingatkan file apa pun yang bisa dibuka orang lain, dan mencetak perintah `icacls` yang memperbaikinya.

komando menyimpan data tersegel dalam satu file:

| File | Isinya |
|------|--------|
| `store.db` | server, conn, VPN, key, snippet, pengaturan, secret, fingerprint server yang diingat, dan riwayat setiap tindakan, tiap record tersegel (AES-256-GCM). Hanya ID acak, jenis, versi, dan waktu perubahan yang bisa dibaca tanpa kunci |
| `store.key` | kunci store, hanya bila tidak ada keychain (tidak ada bila kunci ada di keychain atau `KOMANDO_VAULT_PASS` dipakai) |
| `store.made` | catatan bahwa folder ini pernah punya store. komando menulisnya bersama store dan menyimpannya, sehingga `store.db` yang hilang diketahui (di bawah). Tidak berisi secret |
| `runtime.json` | sesi exec, tunnel, login server, dan sesi VPN yang dimulai komando (disegel dengan kunci store; hanya terbuka dengan tanda yang disimpan store.db untuknya, sehingga salinan lama yang dikembalikan terbaca kosong) |
| `runtime.pids` | hanya process ID pekerjaan latar belakang komando sendiri, sehingga komando bisa tahu apakah masih berjalan tanpa membuka store |
| `newest.json` | tag rilis terbaru yang terakhir diketahui komando, dan kapan komando bertanya ([Instal](install.md#when-a-newer-release-is-out)). Tidak berisi secret |
| `newest.notice` | `on` atau `off`: salinan `update_notice`, agar pemberitahuan update membacanya tanpa store. `config set` menulisnya, dan perintah apa pun yang membaca store menulisnya lagi bila berbeda. Tidak berisi secret |
| `newest.lock` | hanya ada selama permintaan harian berjalan, agar dua perintah sekaligus hanya memulai satu |
| `vpn/`, `tunnels/`, `login/` | log VPN, tunnel, dan login server (yang tidak dipakai apa pun yang berjalan dihapus setelah seminggu), dan status klien VPN bawaan |

Salin `store.db` hanya saat komando tidak menjalankan apa pun, kalau tidak salinan yang diambil saat ada perubahan bisa rusak. Backup folder ini dan jaga tetap privat.

Beberapa proses komando bisa memakai store sekaligus; sebuah perubahan menunggu yang lain. Ia menunggu paling lama semenit untuk mulai dan semenit untuk menyimpan, jadi paling lama sekitar dua menit. Saat pertama menemukan proses komando lain yang memegang store (setelah sekitar 10 detik), ia mengatakannya dalam satu baris di stderr (`komando: waiting for another komando process ...`). Lewat itu perintah gagal; bila host key server diperiksa, dengan `STORE_BUSY` dan berapa lama ia menunggu.

komando hanya membaca `store.db`. Folder yang pernah punya store tetapi kehilangan `store.db` berhenti dengan `STATE_CORRUPT` sampai `store.db` dikembalikan dari backup. Hal-hal ini menunjukkan folder itu pernah punya store: `store.made`, `store.key` atau `store.key.new`, `store.db-journal`, `runtime.pids`, `runtime.json` yang tersegel, atau hitungan perubahan yang disimpan keychain untuk folder itu. Setiap store meninggalkan `store.made`, juga yang kuncinya ada di keychain (tanpa `store.key`); store buatan komando yang lebih lama mendapatkannya saat komando membukanya berikutnya. File lock tidak dihitung: perintah yang ditolak juga meninggalkannya.

Saat kunci store ada di keychain OS, keychain juga mengingat berapa banyak perubahan yang dialami store. Salinan `store.db` yang lebih lama yang dikembalikan (dari backup, atau oleh seseorang) menghentikan setiap perintah dengan `STORE_OLD_COPY`, karena server, aturan, secret, atau host key yang di-pin mungkin sudah lama. `komando doctor` dan dry run tetap berfungsi, dan hanya melihat: tidak menulis apa pun ke salinan lama, dan tidak pernah memulai store baru bila `store.db` hilang. Bila folder di-restore dengan sengaja, jalankan `komando doctor --accept-old-copy` di terminal Anda sendiri.

Key, kata sandi, dan token memakai satu daftar nama. komando v0.18.0 sampai v0.26.0 bisa membuat key dengan nama kata sandi atau token; pasangan seperti itu menghentikan setiap perintah dengan `STATE_CORRUPT`, yang menyebut kedua record dengan ID-nya, tidak pernah namanya. Di terminal Anda sendiri, `komando doctor --credential-duplicates` menampilkan setiap nama yang dipakai dua record, record mana yang lebih baru (dari key dan kata sandi atau token, key-nya; selain itu yang terakhir diubah), dan entri mana yang menjangkau setiap record (server lewat ID record, selebihnya lewat nama). `--rename RECORD-ID=NAMA-BARU`, sekali untuk setiap pasangan (`--dry-run` menampilkan rencananya dulu), menyalin `store.db` ke `store.db.before-credential-rename-WAKTU`, membaca kembali setiap record salinannya, lalu memberi record yang lebih baru nama barunya dalam satu langkah tulis bersama catatan audit-nya. Record yang lebih lama tetap memakai nama itu, jadi yang memakai nama itu menjangkaunya seperti sebelumnya; server yang menjangkau record yang lebih baru lewat ID-nya ikut pindah; value disegel lagi dengan nama barunya. Tidak ada yang dihapus. Salinan itu memuat setiap secret store, tersegel seperti `store.db`: komando tidak pernah menghapusnya sendiri. Setelah komando berfungsi lagi, `komando doctor --remove-old-copies` di terminal Anda sendiri menampilkan setiap salinan lama dengan ukuran dan umurnya, lalu menghapusnya setelah jawaban ya Anda (`--dry-run` hanya menampilkannya). Perintah itu tidak menghapus apa pun selama store tidak terbuka, atau `store.db` hilang (`STORE_REPAIR_REQUIRED`): setelah perbaikan yang gagal, salinan lama bisa jadi satu-satunya jalan kembali, jadi perbaiki store dengan `komando doctor` dulu. `komando doctor` menyebut setiap salinan dengan umurnya, perintah itu, dan baris yang menghapus file itu saja.

Dengan kunci di `store.key` atau passphrase, store dibandingkan hanya bila keychain menyimpan hitungan untuk folder ini: berarti itu backup dari sebelum `komando config vault keychain`. Bila keychain tidak bisa menyatakan apakah ia menyimpannya (terkunci, atau tidak menjawab), komando membaca store seperti itu tetapi tidak mengubah apa pun (`KEYCHAIN_FAILED`, atau `KEYCHAIN_SLOW`): mungkin itu backup tersebut. Buka kunci keychain dan jalankan lagi. Di komputer tanpa keychain yang berfungsi, seseorang mengatur `KOMANDO_KEYCHAIN=off` (`off` milik agen AI tetap bertanya ke keychain). Bila keychain menjawab bahwa ia tidak menyimpan hitungan, tidak ada yang bisa dibandingkan, dan `komando doctor` menyatakannya.

### Kunci yang dibuat dari kunci store

komando membuat satu kunci untuk setiap keperluan dari kunci store (HKDF-SHA256, satu label per keperluan). Tidak ada yang dibuat dari yang lain, jadi program yang memegang salah satunya tidak bisa membuat yang lain:

| Kunci | Menyegel atau menandatangani |
|-----|------------------------------|
| kunci baris | setiap record `store.db` dan riwayat |
| kunci nilai | nilai tiap secret, di dalam recordnya |
| kunci runtime | `runtime.json` |
| kunci tiket | tiket yang diperiksa perintah latar belakang komando |
| kunci kebijakan | MAC kebijakan atas baris keamanan (di bawah) |

Kunci baris membuka dan menyegel record. Kunci itu tidak membuka nilai secret mana pun, tidak membuat tiket, dan tidak bisa mengubah baris keamanan tanpa ketahuan.

### Baris keamanan

Sebagian isi `store.db` menentukan apa yang boleh dilakukan agen AI oleh komando, dan komando bertanya kepada seseorang sebelum melonggarkannya. Baris keamanan ini membawa MAC kebijakan: HMAC-SHA256 dengan kunci kebijakan, disimpan di sampingnya. Setiap pembacaan dan penulisan store memeriksanya, dan setiap perubahan yang dibuat komando menulisnya lagi dalam langkah yang sama.

| Record | Yang dicakup MAC |
|--------|------------------|
| server | `protected`, `forward_agent`, `proxy_command` |
| conn | `protected`, dan program login yang dipercaya seseorang saat impor (`trusted_plugin`, `plugin_program`, `plugin_search_path`) |
| VPN | `protected`, `mfa`, `legacy_crypto`, `allow_pap` |
| pengaturan | `host_key_policy`, aturan deny Anda (`extra_deny_patterns`), `audit`, `audit_sql`, `audit_syslog`, `mask_personal`, `login_for`, `vpn_idle`, `approval_code`, dan langkah kode terakhir yang diambilnya |
| host key yang di-pin | seluruhnya: key-nya, dan login-ask yang dibuat dengannya |
| host key yang dicabut | seluruhnya |
| CA host yang dipercaya | seluruhnya |
| salinan tersegel baris pengaturan | seluruhnya (mode kunci, salt, biaya scrypt) |

Nama, catatan, alamat, grup, label, dan pengaturan tampilan tidak dicakup. `--network` dan `--shell-access` milik key `ssh-gate` tidak ada di `store.db`: keduanya ada di baris key itu di `~/.ssh/authorized_keys`. Selama `extra_deny_patterns` memuat aturan, tidak ada key `--shell-access` yang membuka shell: komando tidak melihat apa yang diketik di dalamnya.

Baris keamanan yang diubah oleh selain komando menghentikan setiap perintah dengan `POLICY_MAC_FAILED`, yang menyebut barisnya. Cari tahu apa yang mengubahnya, lalu kembalikan folder dari backup yang dibuat sebelum perubahan. Saat ini setiap proses komando membuat kunci kebijakan dari kunci store, jadi MAC menghentikan program yang hanya memegang kunci baris; program yang bisa membaca kunci store (keychain, `store.key`, atau passphrase) tetap bisa membuatnya.

Store buatan komando yang lebih lama mendapat MAC kebijakannya sekali, saat komando ini pertama kali membukanya: setiap record disegel lagi di bawah kunci baris, dalam satu langkah, selagi lock store dipegang. Sesudah itu store tanpa MAC-nya berhenti dengan `POLICY_MAC_FAILED`, dan komando yang lebih lama tidak lagi membukanya (`STORE_NEWER`): update setiap komando yang memakai folder itu, dan hentikan lalu mulai lagi sesi VPN, tunnel, dan login server yang dimulai sebelum update.

### Tempat kunci vault berada

Kunci store disimpan dengan salah satu dari tiga cara: di keychain OS, di `store.key`, atau dibuat dari passphrase. `komando doctor` menyatakan mana yang dipakai, dan `komando config vault keychain` serta `komando config vault passphrase` memindahkan dan mengubahnya (lihat [Secret](secrets.md#where-they-are-kept-and-the-key)).

Vault baru menyimpan kuncinya di keychain OS, sehingga salinan folder ini tidak membuka vault:

- **macOS:** keychain login.
- **Linux:** Secret Service, lewat `secret-tool` di `/usr/bin`, `/bin`, atau `/usr/local/bin`.
- **Windows:** Credential Manager, sebagai kredensial untuk user itu di komputer ini saja (tidak berpindah ke komputer lain).

komando tidak pernah mencari tool keychain di `PATH`. komando membuat kunci pada perubahan pertama, membacanya kembali, dan baru setelah itu mengandalkannya. Kunci yang sudah dipegang keychain untuk folder ini (dari vault yang dipindahkan) dipakai, tidak pernah digantikan.

komando menyimpan kunci baru hanya bila keychain menyatakan tidak menyimpan apa pun untuk folder ini. Di Linux, collection yang terkunci menyembunyikan kuncinya dari pencarian (dan KeePassXC juga menyembunyikannya dari pencarian), sementara `secret-tool store` meminta membuka kunci collection default lalu menimpa item di sana. Jadi komando lebih dulu menanyakan ke Secret Service, lewat `gdbus` atau `busctl` dari folder sistem yang sama, apakah collection default terbuka, dan baru kemudian memeriksa bahwa `secret-tool search --all` tidak mencantumkan item apa pun.

Bila keychain tidak bisa menyimpan kunci atau tidak bisa menyatakannya, kunci masuk ke `store.key` dan `komando doctor` memperingatkan. Itu terjadi pada:

- server Linux tanpa `secret-tool` atau sesi desktop, collection default yang terkunci, atau tanpa `gdbus` atau `busctl`;
- Mac yang dijangkau lewat SSH dengan keychain terkunci, atau user Mac tanpa keychain default (`HOME` yang diubah, seperti di bawah `sudo -E`, sandbox, atau CI: komando menanyakan `security default-keychain` dulu, sehingga macOS tidak menampilkan dialog "Keychain Not Found");
- komputer Windows tanpa Credential Manager;
- item untuk folder ini yang tetap terkunci, container, atau keychain yang tidak menjawab dalam beberapa detik.

Sebelum komando membuat store baru, komando menanyakan ke keychain apakah masih mengingat hitungan perubahan untuk folder ini: berarti folder itu pernah punya store yang dihapus, dan komando tidak memulai store kosong sebagai gantinya (`STORE_OLD_COPY`, seperti untuk salinan lama di atas). Bila keychain menyatakan tidak punya hitungan, atau sama sekali tidak ada keychain (tanpa `secret-tool`, tanpa Credential Manager, `KOMANDO_KEYCHAIN=off`), store baru dimulai seperti di atas.

Bila keychain tidak bisa menyatakan (keychain terkunci lewat SSH, tanpa keychain default untuk `HOME` ini, tanpa sesi desktop untuk `secret-tool`, atau tidak menjawab dalam satu detik):

- Orang atau script di folder yang belum pernah punya store (tidak ada file yang tercantum di [Tempat komando menyimpan datanya](#where-komando-keeps-its-data), termasuk `store.made`) tetap mendapat store baru. Kuncinya masuk ke `store.key`, tidak pernah keychain, dan komando mencetak satu catatan di stderr: store dijaga hanya oleh file kuncinya. Perintah yang membuatnya dilanjutkan. Perintah berikutnya hanya membaca selama keychain tidak bisa dibaca; di komputer tanpa keychain yang berfungsi, atur `KOMANDO_KEYCHAIN=off`.
- Perintah agen AI tidak membuat store: `STORE_OLD_COPY`, atau `KEYCHAIN_SLOW` bila keychain tidak menjawab tepat waktu. Minta seseorang menjalankan perintah itu sekali di terminalnya sendiri.
- Di folder yang pernah punya store (`store.made`, `store.key`, atau file lain tadi), tidak ada perintah siapa pun yang membuatnya, siapa pun yang menjalankan. Kembalikan `store.db` dari backup. Untuk sengaja memulai store kosong setelah keychain menjawab, seseorang menjalankan `komando doctor --accept-old-copy` (bila keychain mengingat hitungan store), atau memindahkan folder itu.

Vault yang kuncinya ada di `store.key` menyimpannya di sana sampai dipindahkan: jalankan `komando config vault keychain`. Ini berfungsi sebelum atau sesudah perubahan pertama: vault mendapat kunci baru saat berpindah, disimpan hanya di keychain, sehingga salinan `store.key` yang dibuat sebelumnya (di backup atau riwayat folder yang disinkronkan) tidak membuka apa pun, bahkan secret yang ada saat itu (`--off` memindahkan kunci kembali ke `store.key`, dan komando bertanya dulu). Hanya orang di terminal yang bisa menjalankannya: agen AI atau script mendapat `NEEDS_PERSON`, karena keychain mungkin meminta dibuka kuncinya. Di Linux, perintah berhenti, dan meminta Anda membuka kunci keychain, selama collection default terkunci. Perintah menolak bila keychain sudah memegang kunci lain untuk folder ini (kemungkinan besar satu-satunya kunci dari vault yang dipindahkan): kembalikan vault itu, atau hapus item dari keychain sendiri setelah tidak ada vault yang membutuhkannya. Vault yang kuncinya ada di keychain hanya terbuka di tempat keychain itu tidak terkunci: di Mac yang dijangkau lewat SSH, buka kuncinya dulu (`security unlock-keychain`), atau pakai passphrase.

Bila keychain tidak menjawab dalam beberapa detik, komando tetap membaca store tetapi tidak mengubah apa pun: perintah yang akan mengubah sesuatu berhenti dengan `KEYCHAIN_SLOW`. Coba lagi sebentar lagi.

### Passphrase sebagai ganti keychain

`KOMANDO_VAULT_PASS` adalah cara lain melindungi vault, terutama untuk komputer tanpa keychain (server Linux tanpa `secret-tool`). Vault baru menentukan modenya pada perubahan pertamanya: dengan variabel diatur sepanjang 15 karakter atau lebih, vault mendapat passphrase itu. Mengatur atau mengubah variabel saja tidak berpengaruh pada vault yang sudah ada; `komando config vault passphrase` yang melakukannya. Vault dengan passphrase butuh passphrase itu di setiap shell yang menjalankan komando (komando meneruskannya ke proses latar belakang yang dimulainya). Atur hanya di terminal yang tidak dipakai agen AI, dan jangan di profil shell, yang dibaca setiap shell: agen dan setiap program yang dimulainya bisa membaca variabel shell-nya ([Batasan](#limits)).

Di komputer yang tidak bisa memakai keychain (tidak ada, atau tidak bisa dibaca), dan tanpa variabel itu, komando bertanya kepada orang di terminal, saat perubahan pertama membuat store, apakah store dilindungi dengan passphrase sebagai ganti `store.key`. Pertanyaannya menyebut harganya: dengan passphrase, setiap script, cron job, dan CI di komputer itu butuh `KOMANDO_VAULT_PASS`. Tidak (bawaan, Enter) mempertahankan file kunci. Agen AI, script, CI, dan `--yes` tidak pernah ditanya. Setiap kali store baru mendapat kunci di `store.key`, perintah yang membuatnya menyebutnya sekali, dengan kata-kata yang dipakai `komando doctor`: orang diminta menjalankan `komando config vault passphrase`, agen AI diminta meminta Anda.

Untuk mengubah passphrase, atau memberi passphrase pada vault yang kuncinya ada di `store.key` atau keychain, jalankan `komando config vault passphrase` di terminal. Perintah menanyakan passphrase baru dua kali (disembunyikan, 15 karakter atau lebih) dan mengenkripsi ulang setiap secret dengannya; bila ada yang tidak bisa didekripsi, tidak ada yang berubah. Bila `KOMANDO_VAULT_PASS` sudah berisi nilai yang baru, perintah menanyakan yang sekarang. `store.key` atau item keychain yang lama dihapus hanya setelah vault baru disimpan dan dibaca kembali. Lalu taruh passphrase baru di `KOMANDO_VAULT_PASS` di setiap tempat yang mengaturnya, dan mulai ulang tunnel dan sesi VPN latar belakang: keduanya masih memegang kunci lama. `--off` kembali ke kunci acak baru di `store.key` (komando bertanya dulu). Hanya orang di terminal yang bisa menjalankannya, tidak pernah agen AI. `KOMANDO_VAULT_PASS` yang diubah tanpanya tidak membuka secret apa pun (tidak ada yang hilang: atur lagi nilai yang lama); `komando doctor` menyatakannya.

Untuk pindah ke komputer lain, lihat [Pindah ke komputer lain](import.md#move-to-another-computer): `komando export` (tanpa kata sandi), atau seluruh folder setelah vault punya passphrase.

## Update komando

Untuk memperbarui komando itu sendiri, lihat [Instal, update, hapus](install.md#update).

## Batasan

Vault disegel di disk (AES-256-GCM). Bila kuncinya ada di keychain atau di balik passphrase, salinan atau backup folder ini tidak bisa membukanya (kunci di `store.key` ikut terbawa bersama folder). Kunci tidak dijauhkan dari program lain yang berjalan sebagai user Anda sendiri, termasuk agen AI dengan shell. Program seperti itu bisa membaca kunci, dan dengan kunci itu setiap secret di vault, di mana pun komando menyimpannya:

| Tempat kunci | Siapa yang bisa membacanya tanpa ditanya |
|---|---|
| keychain macOS (default di Mac) | program apa pun dari user Anda, selama keychain login tidak terkunci. Program seperti itu juga bisa melumpuhkan pemeriksaan salinan lama (`STORE_OLD_COPY`) |
| Secret Service Linux | program apa pun di sesi Anda, selama keychain tidak terkunci (KeePassXC bisa diatur agar bertanya dulu) |
| Credential Manager Windows | program apa pun dari user Anda |
| `store.key` | program apa pun dari user Anda |
| passphrase di `KOMANDO_VAULT_PASS` | shell yang menyimpannya dan setiap program yang dimulai shell itu; program lain dari user Anda juga bisa membaca lingkungan sebuah proses |

- Yang dilakukan komando: agen AI tidak mendapat perintah komando yang menampilkan sebuah nilai, dan secret yang dikirimnya ke suatu tempat hanya sampai ke tempat yang diizinkan seseorang (lihat [Keamanan](safety.md)). komando mengeluarkan `KOMANDO_VAULT_PASS` dari lingkungannya sendiri, jadi program yang dijalankannya (ssh, kubectl, client VPN) tidak mendapatkannya. Guard menolak perintah biasa yang ditulis agen untuk membaca folder komando atau item keychain-nya; ini upaya terbaik ([Keamanan](safety.md#limits)). `komando doctor` menyebut batasan ini di baris vault-nya, memperingatkan bila passphrase ada di lingkungan agen AI, dan di Mac menyebut apakah program komando ini ditandatangani dengan Developer ID.
- Yang tidak dilakukan komando: menghentikan program dari user Anda yang melewati komando dan membaca kunci sendiri; komando belum bisa mencegahnya. Di Mac, item keychain yang hanya boleh dibaca komando membutuhkan identitas komando yang tetap sama dari satu pembaruan ke pembaruan berikutnya, dan itu perlu tanda tangan Developer ID. Program macOS yang dirilis komando belum punya tanda tangan itu; `komando doctor` menyebutnya untuk program Anda.
- Yang bisa Anda lakukan:
  - Jalankan agen AI sebagai user OS lain: akun standar, bukan admin, dengan folder komando sendiri, yang dibuat komando saat pertama kali berjalan di sana. Agen dan program yang dijalankannya lalu tidak bisa membaca vault Anda. Agen bisa membaca setiap secret yang Anda simpan di vault akun itu, jadi simpan di sana hanya yang boleh dipegangnya. Container atau mesin virtual tanpa folder home dan keychain Anda memberi hasil yang sama.
  - Beri vault passphrase (`komando config vault passphrase`) dan atur `KOMANDO_VAULT_PASS` hanya di terminal yang tidak dipakai agen AI, jangan di profil shell, yang dibaca setiap shell. Jangan memulai agen AI dari terminal itu: agen akan mewarisi variabelnya. Perintah komando milik agen AI lalu berhenti dengan `VAULT_LOCKED` (hampir setiap perintah membuka store yang disegel), dan Anda menjalankannya sendiri. Cara ini menjauhkan passphrase dari shell agen; ini bukan batas seperti user terpisah.
  - Kunci keychain selama agen bekerja tanpa Anda: di Mac, `security lock-keychain` mengunci keychain login; di Linux, kunci keyring atau database KeePassXC Anda. Credential Manager Windows tidak punya kunci seperti itu. Selama terkunci, setiap program yang membaca key membutuhkan kata sandi Anda, termasuk komando. Di Mac, macOS memintanya di jendelanya sendiri, yang mungkin tidak menyebut program yang meminta: ketik kata sandinya hanya untuk perintah yang Anda mulai sendiri, karena kata sandi itu membuka keychain untuk setiap program sampai Anda menguncinya lagi. Tanpa kata sandi, komando berhenti dengan "the vault key is not in the keychain (…); unlock the keychain and run it again".
- Satu kasus yang tidak bisa dilihat komando saat menyimpan key baru: item di database KeePassXC selain yang default, selama database itu terkunci.

## Pemecahan masalah

| Kesalahan | Artinya | Yang perlu dilakukan |
|-------|---------|----------------------|
| `SAFETY_SETTING` (exit 6) | perubahan mematikan salah satu pemeriksaan komando | di terminal, komando bertanya dulu; agen AI atau script menambahkan `--yes` setelah seseorang setuju |
| `STORE_OLD_COPY` (exit 6) | salinan `store.db` yang lebih lama dikembalikan, `store.db` hilang sementara keychain mengingat hitungan perubahannya, atau keychain tidak bisa menyatakan apakah ia mengingatnya | bila di-restore dengan sengaja, jalankan `komando doctor --accept-old-copy` di terminal Anda sendiri; kalau tidak, cari tahu siapa yang mengembalikannya |
| `STATE_CORRUPT` (exit 1) yang menyebut dua record credential | dua credential memakai satu nama, yang bisa ditinggalkan komando v0.18.0 sampai v0.26.0 saat membuat key | `komando doctor --credential-duplicates` di terminal Anda sendiri (lihat [Tempat komando menyimpan datanya](#where-komando-keeps-its-data)) |
| `CREDENTIAL_EXISTS` (exit 8) | key, kata sandi, atau token sudah memakai nama itu | pilih nama lain: semuanya memakai satu daftar nama (`komando credential list`) |
| `STATE_CORRUPT` (exit 1) | `store.db` hilang di folder yang pernah punya store, atau tidak terbuka dengan kunci, atau baris pengaturannya diubah di luar komando; atau `runtime.json` tidak terbuka | untuk `store.db`: kembalikan folder dari backup, lalu `komando doctor --accept-old-copy` di terminal Anda sendiri; untuk `runtime.json`: pindahkan dan sambungkan lagi (isinya hanya VPN, login, sesi exec, dan tunnel yang berjalan); untuk baris pengaturan yang diubah: `komando doctor --reseal-meta` di terminal Anda sendiri (lihat [Pindah ke komando](import.md)) |
| `POLICY_MAC_FAILED` (exit 1) | sebuah baris keamanan (perlindungan, aturan tolak, pengaturan keamanan, host key yang di-pin, host CA, atau salinan tersegel baris pengaturan) diubah di luar komando, atau store kehilangan MAC kebijakannya; pesannya menyebut barisnya | cari tahu apa yang mengubahnya, lalu kembalikan folder dari backup yang dibuat sebelum perubahan (lihat [Baris keamanan](#safety-rows)) |
| `KEYCHAIN_SLOW` (exit 1) | keychain tidak menjawab tepat waktu, jadi tidak ada yang diubah | jalankan lagi sebentar lagi; `komando doctor` bila terus terjadi |
| `VAULT_LOCKED`, `VAULT_DECRYPT`, `VAULT_KEY` (exit 1) | vault tidak terbuka | lihat [Secret](secrets.md#troubleshooting) |
| `AUDIT_UNAVAILABLE` (exit 1) | audit log tidak bisa ditulis, jadi tidak ada yang berjalan | `komando doctor` menunjukkan alasannya |
