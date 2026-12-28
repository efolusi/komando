# VPN

Jangkau server dan database yang berada di balik VPN, bahkan beberapa VPN sekaligus, tanpa berpindah-pindah di antaranya.

Kata setelah `vpn` adalah jenisnya (`wireguard`, `openvpn`, `globalprotect`, `fortinet`, `anyconnect`, `pulse`, `f5`, `l2tp`, `ipsec`, `ikev2`, `tailscale`, `system`, `socks`, `proxy`): `komando vpn KIND add|edit|list|show|rename|remove|test|start|stop|status`. VPN hanya dijalankan dengan jenis yang dipakai saat menyimpannya; jenis lain adalah `WRONG_KIND` dan hint menyebut jalur yang cocok.

## Menjangkau server lewat VPN

```bash
komando vpn wireguard add office --config ~/Downloads/office.conf --check 10.0.0.5:22
komando host ssh add db1 admin@10.0.0.5 --via office    # server di dalam VPN
komando host ssh exec db1 -- uptime                          # menyambungkan VPN dengan sendirinya
komando test kind:vpn                               # apakah semua VPN berfungsi?
komando vpn wireguard status                                  # VPN mana yang aktif, dan apa yang memakainya
```

Di terminal, `komando vpn KIND add` yang diketik tanpa argumen bertanya selangkah demi selangkah.

```text
$ komando vpn globalprotect status
NAME     KIND           UP    SINCE   USED BY   DETAIL
corp     globalprotect  yes   2h      web1      session running
office   wireguard      -     -       db1       connects for each command
```

## VPN yang didukung

| Jenis | Apa itu | Berjalan | Mengubah jaringan komputer ini? |
|-------|---------|----------|----------------------------------|
| `wireguard` | WireGuard | di dalam Komando | tidak |
| `openvpn` | profil OpenVPN dan Pritunl | di dalam Komando | tidak |
| `anyconnect` | Cisco AnyConnect dan ocserv | di dalam Komando | tidak |
| `tailscale` | Tailscale, atau server Headscale sendiri (`--server URL`; pakai Headscale 0.29.8 atau yang lebih baru) | di dalam Komando | tidak |
| `fortinet` | Fortinet SSL VPN (FortiClient) | `openconnect` dan `ocproxy` bila terinstal, jika tidak di dalam Komando (eksperimental, lihat di bawah) | tidak |
| `globalprotect` | Palo Alto GlobalProtect | di dalam Komando tanpa `--user` (login browser); dengan `--user`, `openconnect` dan `ocproxy` bila terinstal; dicoba di Prisma Access (lihat di bawah) | tidak |
| `f5` | F5 BIG-IP SSL VPN | `openconnect` dan `ocproxy` bila terinstal, jika tidak di dalam Komando (eksperimental) | tidak |
| `pulse` | Pulse Secure / Ivanti Connect Secure | `openconnect` dan `ocproxy` bila terinstal, jika tidak di dalam Komando (eksperimental) | tidak |
| `l2tp` | L2TP/IPsec dengan pre-shared key (Windows Server, MikroTik, strongSwan + xl2tpd, banyak router) | di dalam Komando | tidak |
| `ipsec` | IPsec gaya Cisco: nama grup dan kata sandi, lalu login (XAUTH): Cisco ASA/IOS, MikroTik, strongSwan; tipe "IPSec" di macOS dan iOS | di dalam Komando | tidak |
| `ikev2` | IKEv2/IPsec, dengan pre-shared key atau login user (EAP-MSCHAPv2) yang diperiksa terhadap sertifikat server | di dalam Komando | tidak |
| `socks` | proxy SOCKS5 yang sudah berjalan (`komando host ssh tunnel start bastion -D 1080`, proxy perusahaan); dengan login: `--user` dan `--credential` | sudah berjalan | tidak |
| `proxy` | proxy HTTP yang membuat tunnel untuk koneksi (CONNECT), seperti proxy perusahaan: `--proxy-address proxy.corp:3128` atau `https://proxy.corp`, loginnya dengan `--user` dan `--credential` | sudah berjalan | tidak |
| `system` | VPN yang diatur di pengaturan komputer sendiri | oleh komputer ini | ya |

`komando vpn KIND add --help` menunjukkan flag jenis itu; `komando schema vpn KIND add` mencantumkannya untuk sebuah program (lihat [Referensi: komando schema](output.md#reference-komando-schema)).

"Di dalam Komando" berarti: tanpa program tambahan, tanpa Docker, tanpa hak admin. Route dan DNS komputer ini tetap sama, jadi dua VPN yang memakai alamat yang sama (keduanya `10.0.0.0/8`) tidak saling mengganggu. Nama di dalam VPN (`db.internal`) dicari dengan server DNS yang diberikan konfigurasi VPN itu sendiri.

## Menambah VPN

VPN yang login dengan kata sandi, pre-shared key, atau auth key membacanya dari vault: simpan dulu dengan `komando credential password add NAME` (menanyakannya, disembunyikan), lalu sebut di `--credential` atau `--psk-credential`. Atau ketik saat menambah VPN: `--ask-password` menyimpannya sebagai `credential:NAME-pass`, dan `--ask-psk` menyimpan pre-shared key sebagai `credential:NAME-psk`.

Pilih baris untuk jenis VPN:

```bash
komando vpn wireguard add office --config ~/Downloads/office.conf --check 10.0.0.5:22
komando vpn openvpn add office --config office.ovpn --user alice --credential office-pass --check 10.8.0.1:22
komando vpn globalprotect add office --portal vpn.example.com --user alice --credential office-pass --mfa
komando vpn globalprotect add office --portal vpn.example.com     # login lewat jendela browser saat `vpn KIND start`
komando vpn tailscale add office --credential ts-authkey
komando vpn l2tp add office --server vpn.example.com --psk-credential office-psk --user alice --credential office-pass --check 10.1.0.5:22
komando vpn ipsec add office --server asa.example.com --id staff --psk-credential office-group --user alice --credential office-pass
komando vpn ikev2 add office --server vpn.example.com --user alice --credential office-pass --check 10.2.0.5:22
komando vpn system add office --service "Corp VPN" --check 10.20.0.1:443
komando vpn socks add office --proxy-address 127.0.0.1:1080
komando vpn proxy add office --proxy-address proxy.corp.example:3128
```

- `--check host:port` adalah alamat yang hanya menjawab lewat VPN. `komando test` dan `komando vpn KIND start` tersambung ke sana untuk membuktikan VPN berfungsi. Selalu tambahkan satu; VPN `system` dan `openvpn` membutuhkannya. Tanpanya, VPN proxy SOCKS atau HTTP diperiksa dengan tersambung ke proxy itu sendiri.
- `--config` menerima file `.conf` WireGuard atau `.ovpn` OpenVPN. Komando menyimpannya di vault, bersama key-nya. File aslinya masih memuat private key: hapus sendiri bila tidak lagi dibutuhkan. Guard Komando menjauhkan agen AI dari file berisi key, jadi agen yang menambah VPN meminta Anda menghapus file itu dengan tangan. Secret di vault dinamai menurut VPN: `NAME-key` dan `NAME-psk` (WireGuard) atau `NAME-config` (OpenVPN). Bila secret dengan nama itu sudah ada, `vpn KIND add` berhenti dengan `SECRET_EXISTS` dan tidak menyimpan apa pun, jadi tidak pernah menggantikan secret yang dipakai server atau file. Pilih nama VPN lain, atau pindahkan secret-nya dulu (`komando credential password rename`, atau `komando credential password remove` bila VPN sebelumnya dengan nama itu yang meninggalkannya). `--overwrite` boleh memakai ulang secret milik VPN yang digantikannya, bila tidak ada yang lain memakainya, dan secret yang tidak dipakai apa pun dan sudah berisi key yang sama (file yang sama ditambahkan lagi setelah `vpn KIND remove`) juga dipakai ulang.
- Pertukaran kunci WireGuard (X25519) bukan pascakuantum. `PresharedKey` di bagian `[Peer]` menambahkan kunci simetris, yang tidak bisa dipecahkan komputer kuantum kelak dari lalu lintas yang direkam. Komando menyimpannya di vault sebagai `NAME-psk` dan memakainya di setiap koneksi. Buat di server dengan `wg genpsk` (256 bit acak), lalu tulis baris yang sama di `[Peer]` server untuk Anda dan di `.conf` Anda sebelum `vpn wireguard add`; jangan pernah mengetiknya di command line. Komando mendukung satu preshared key per VPN.
- `--credential` dan `--psk-credential` menerima nama secret yang disimpan dengan `komando credential password add NAME` (lihat [Secret](secrets.md)); penyimpanan lain (`env:VAR`, `op://...`) ditolak. Untuk Tailscale itu adalah auth key. VPN mengirimnya (dan `--psk-credential`) ke servernya setiap kali tersambung, jadi saat agen AI menambah VPN dengannya, atau mengarahkan VPN ke server atau alamat lain, seseorang mengizinkannya: `--yes` dan klik di jendela Komando, yang menyebut rujukan dan servernya (`SECRET_DESTINATION`).
- `--portal` adalah server VPN untuk `anyconnect`, `fortinet`, `globalprotect`, `f5`, dan `pulse`.
- `--auth-group` (hanya `anyconnect`) adalah grup tempat login bila server menawarkan lebih dari satu. Lihat [AnyConnect dan SSL VPN lainnya](#anyconnect-and-the-other-ssl-vpns).
- `--server` adalah server VPN untuk `l2tp`, `ipsec`, dan `ikev2`, dan `--psk-credential` pre-shared key-nya ("shared secret"; untuk `ipsec` kata sandi grup), sebagai rujukan seperti `--credential`. Lihat [Detail L2TP/IPsec, IPsec, dan IKEv2](#l2tpipsec-ipsec-and-ikev2-details).
- `--service` (hanya `system`) adalah nama VPN di pengaturan komputer ini. Dengannya, `komando vpn KIND start` menyambungkan VPN otomatis (macOS: `scutil`; Linux: NetworkManager). Tanpanya, sambungkan VPN sendiri; Komando memeriksanya dengan `--check`.
- `vpn KIND add` menerima `--label` dan `--protected` juga.

## Memakai VPN

Taruh VPN di urutan pertama `--via`. Perintah yang membutuhkannya menyambungkannya dengan sendirinya:

```bash
komando host ssh add db1 admin@10.0.0.5 --via office                        # server di dalam VPN
komando database postgres add prod-db postgres://app@10.0.0.9/app --via office,bastion # VPN, lalu bastion
komando host ssh exec db1 -- uptime
komando host ssh tunnel start prod-db                                            # buka di TablePlus, psql, ...
komando host ssh tunnel start office -D 1080                                     # proxy SOCKS di port 1080 yang lewat VPN
```

Berapa lama VPN tetap aktif bergantung pada jenisnya:

- **VPN sesi** (OpenVPN, AnyConnect dan SSL VPN lainnya, L2TP, IPsec, IKEv2, Tailscale) berjalan di latar belakang setelah tersambung, dan perintah berikutnya memakai ulang sesi itu. Saat sebuah perintah menyambungkannya sendiri, perintah itu menyatakannya dalam satu baris:

  ```text
  komando: vpn corp connected; it stays up until unused for 30m (`komando vpn globalprotect stop corp` stops it)
  ```

- **WireGuard** tersambung untuk setiap perintah, jadi tidak ada yang tetap berjalan. Setelah `komando vpn wireguard start office`, VPN WireGuard dipertahankan aktif dan dipakai ulang seperti sesi, yang menghemat satu handshake pada setiap perintah. Satu key WireGuard berjalan dalam satu sesi sekali jalan di komputer ini, untuk setiap home Komando milik user Anda. `vpn KIND start` kedua dengan key yang sama memakai ulang sesi yang berjalan bila sesi itu milik home yang sama dan menjawab (`shared_with` menyebut VPN yang dibagi); kalau tidak, perintah berhenti dengan `VPN_KEY_IN_USE`, yang menyebut proses lain dan home-nya. Dua `vpn KIND start` pada saat yang sama: yang kedua menunggu sampai 5 detik agar sesi pertama dari home yang sama naik, lalu memakainya ulang. Lock yang prosesnya sudah berakhir diambil alih. Folder lock wajib folder sungguhan milik user Anda: symlink atau folder milik user lain ditolak, dan mode yang lebih lebar diatur ke 0700. `vpn KIND stop` pada salah satunya hanya menghapus entrinya sendiri: sesi tetap berjalan untuk yang lain, dan `vpn KIND stop` yang terakhir menghentikannya. Jawabannya dan `--dry-run`-nya menyatakan yang mana.
- VPN **SOCKS, proxy HTTP, dan `system`** sudah berjalan; Komando hanya memakainya.

Sesi yang tidak dipakai selama 30 menit ditutup. Pemakaian berarti sebuah koneksi lewat VPN itu: koneksi yang tetap terbuka (`shell`, tunnel) dihitung selama masih terbuka. Untuk mengubahnya: `komando config set vpn_idle 1h` (`0` mempertahankannya aktif sampai dihentikan).

## VPN yang membutuhkan seseorang (MFA, SSO)

Tambahkan `--mfa` bila login membutuhkan seseorang: kode sekali pakai, notifikasi push, login lewat browser. Komando mengaturnya sendiri untuk SSL VPN (`anyconnect`, `globalprotect`, `fortinet`, `f5`, `pulse`) tanpa `--credential`, VPN Tailscale tanpa auth key, dan VPN `openvpn`, `l2tp`, `ipsec`, atau `ikev2` dengan `--user` tetapi tanpa `--credential`. Lalu seseorang menyambungkannya sekali:

```bash
komando vpn globalprotect start corp           # login di sini, termasuk MFA
komando host ssh exec web1 -- uptime   # perintah berikutnya (dan agen) memakai ulang sesi itu
komando vpn globalprotect stop corp
```

Jika diketik tanpa argumen di terminal, `komando vpn KIND start` menanyakan VPN mana, dengan daftar untuk dipilih.

Agen AI tidak pernah login. Tanpa sesi, agen mendapat `VPN_LOGIN_REQUIRED` (exit 4); hint menyebut `komando vpn globalprotect start corp` untuk orangnya. `komando vpn globalprotect start corp --dry-run` menampilkan `would_connect: false` dan `meta.would_be_blocked`. Komando tidak pernah menjawab MFA sendiri.

Tailscale tanpa auth key bekerja dengan cara yang sama: `komando vpn wireguard start office` menampilkan halaman login sekali, dan node tetap login setelah itu.

`vpn KIND stop` menyatakan apa akibat pemutusan itu pada server dan conn yang memakai VPN:

```text
disconnected corp
  web1 stop answering until a person runs `komando vpn globalprotect start corp`
```

VPN tanpa login seseorang disambungkan lagi oleh perintah berikutnya yang membutuhkannya (`--dry-run` menampilkan daftar yang sama lebih dulu; di JSON namanya `affects`).

## Mengelola VPN

```bash
komando vpn wireguard list                              # semua VPN
komando vpn wireguard test office                       # apakah tersambung? (sama dengan komando test office)
komando vpn wireguard show office                       # pengaturannya dan apa yang memakainya
komando vpn wireguard edit office --check 10.0.0.6:22   # ubah satu pengaturan (lihat daftar di bawah)
komando vpn wireguard status                            # mana yang aktif, sejak kapan, apa yang memakainya
komando vpn wireguard rename office office-jkt          # ganti nama; setiap jalur --via ikut
komando vpn wireguard remove office                         # hapus (beberapa nama atau selector diperbolehkan)
komando vpn socks edit tag:prod --protected        # tandai VPN sebagai dilindungi (seperti host ssh edit)
```

- `vpn wireguard status`: VPN sesi aktif selama sesinya berjalan; VPN proxy SOCKS atau HTTP saat alamatnya menjawab; VPN `system` saat alamat `--check`-nya menjawab. WireGuard tersambung untuk setiap perintah, kecuali `komando vpn KIND start` dijalankan untuknya: lalu VPN itu tetap aktif seperti sesi, dan `vpn wireguard status` menampilkan berapa lama sejak handshake WireGuard terakhir (`last_handshake_at`, `handshake_age_seconds`) dan keadaan tunnel (`tunnel_state`): `up`; `idle` bila tidak ada handshake selama 3 menit tetapi juga tidak ada yang dikirim (WireGuard tidak handshake pada tunnel yang tidak dipakai); `dead` (juga `tunnel_dead: true`) bila tidak ada handshake selama 3 menit padahal ada yang dikirim atau `PersistentKeepalive` diatur. Periksa yang `dead` dengan `komando vpn KIND test NAME`. Setiap VPN juga menyebut `needs_login`: apakah menyambungkannya butuh seseorang untuk login (MFA atau login browser, atau user tanpa kata sandi tersimpan). Selama VPN seperti itu mati, perintah di balik VPN itu berhenti dengan `VPN_LOGIN_REQUIRED`. `needs_login` adalah yang bisa diketahui Komando dari apa yang tersimpan: Komando tidak bisa tahu bahwa server akan mengajukan pertanyaan yang tidak tampak di pengaturan VPN. SSL VPN yang disimpan dengan kata sandi, atau profil OpenVPN dengan challenge, menyebut `needs_login: false` dan tetap mengakhiri sambungan script dengan `VPN_LOGIN_REQUIRED` bila server meminta kode: penghentian itu menyebut jenis pertanyaannya (`details.reason` adalah `prompt`, `details.asks` adalah `code`, `password`, `text`, `choice`, atau `notice`, atau `browser` untuk login browser), tidak pernah kata-kata server. Seseorang lalu menyambungkannya sekali dengan `komando vpn KIND start NAME`.
- `vpn KIND remove` menolak VPN yang masih ada di jalur `--via` (`VPN_IN_USE`, juga dengan `--dry-run`). Ubah jalur `--via` itu dulu. Jawabannya mencantumkan VPN yang dihapus (`removed`, selalu berupa daftar); `--dry-run` mencantumkannya sebagai `would_remove`. Key-nya tetap di vault sampai `komando credential password remove`; VPN WireGuard atau OpenVPN baru dengan nama yang sama membutuhkannya hilang dulu, kecuali ditambahkan dari file yang sama.
- `vpn KIND edit` mengubah `--check`, `--proxy-address`, `--user`, `--credential`, `--portal`, `--server`, `--psk-credential`, `--id`, `--remote-id`, `--ca`, `--service`, `--mfa`, `--legacy-crypto`, `--allow-pap`, `--notes`, `--label KEY=VALUE` (nilai kosong menghapusnya), `--protected`, serta grup dan tag: `--add-group` dan `--add-tag` menambah satu, `--rm-group` dan `--rm-tag` mencabut satu. `--unset` mengosongkan `user`, `credential`, `psk-credential`, `id`, `remote-id`, `ca`, `check`, atau `notes`; tidak menerima `mfa` atau `protected`. Agen AI yang menukar atau mengosongkan `--ca` sebuah VPN butuh jawaban ya dari seseorang (`SAFETY_SETTING`): CA lain membiarkan server lain mendapatkan login VPN itu.
- `vpn KIND edit` dan `vpn KIND remove` menerima beberapa nama atau selector (`@office`, `tag:lab`), seperti `host ssh edit` dan `host ssh remove`.
- VPN yang dilindungi (`--protected`) butuh jawaban ya dari seseorang sebelum diubah, digantikan, atau dihapus (`PROTECTED_TARGET`). Di terminal, Komando bertanya dulu; agen AI atau script menambahkan `--yes` setelah seseorang setuju. Mematikan perlindungannya (`--protected=false`) atau mematikan `--mfa` melemahkan sebuah pemeriksaan, jadi juga butuh jawaban ya itu (`SAFETY_SETTING`). Lihat [Keamanan](safety.md#what-needs-a-yes).
- Untuk memberi VPN WireGuard atau OpenVPN file konfigurasi baru, tambahkan lagi dengan `--overwrite`.
- `vpn KIND rename` menolak VPN yang sedang aktif: jalankan `komando vpn KIND stop NAME` dulu. Secret vault yang dibuat `vpn KIND add` dengan namanya (`OLD-key`, `OLD-psk`, `OLD-config`, `OLD-pass`) pindah ke nama baru bila hanya VPN ini yang memakainya, sehingga VPN baru bisa memakai nama lama.

## Detail OpenVPN

Komando punya klien OpenVPN sendiri. Klien ini mendukung UDP dan TCP, `tls-auth` dan `tls-crypt`, AES-GCM, ChaCha20-Poly1305, dan AES-CBC, serta login dengan nama user dan kata sandi, dengan sertifikat klien, atau keduanya. Sertifikat dan key-nya wajib inline di profil dan key tidak boleh punya passphrase: key terenkripsi, `pkcs12`, dan smart card ditolak.

- Profil diperiksa saat ditambahkan. Opsi yang tidak dipahami klien ditolak menurut namanya (`OVPN_UNSUPPORTED`), dan apa yang perlu diketahui seseorang tentangnya (tanpa pemeriksaan sertifikat server, di bawah) ada di `warnings` jawabannya.
- Sertifikat server wajib berasal dari `<ca>` profil. Klien juga memeriksa apa yang diminta profil, seperti OpenVPN: `remote-cert-tls server` (sertifikat wajib menyatakan serverAuth), `ns-cert-type server`, `remote-cert-eku`, `remote-cert-ku`, dan `verify-x509-name` (secara default seluruh subject wajib cocok persis, atribut demi atribut dan berurutan, seperti `"C=US, O=Corp, CN=vpn.corp.com"`).
- Profil yang tidak meminta satu pun dari ini tetap mendapat satu pemeriksaan: sertifikat server wajib ditandai untuk server (serverAuth, atau nsCertType server yang lebih lama). Kalau tidak, sertifikat user lain dari CA yang sama bisa berpura-pura menjadi server; OpenVPN sendiri hanya memperingatkan di sini. Bila sertifikat server tidak ditandai untuk keduanya, kesalahan menampilkan nama di dalamnya. Periksa nama itu dengan admin VPN, lalu tambahkan `verify-x509-name NAME name` ke profil (atau minta sertifikat diterbitkan lagi dengan serverAuth).
- Saat server mendorong `auth-token`, Komando login dengannya saat key diperbarui, jadi kode sekali pakai tidak ditanyakan lagi. Token tidak pernah dicatat di log.
- Kompresi (`comp-lzo yes`, `compress lz4`) juga ditolak: mengompresi sebelum mengenkripsi membocorkan data (serangan VORACLE). `comp-lzo no` dan `compress stub-v2` tidak masalah.
- Dengan `auth-user-pass` di profil, berikan `--user` dan `--credential`, atau tanpa `--credential`: Komando lalu mengatur `--mfa` sendiri, dan seseorang mengetik kata sandi (dengan PIN atau kode sekali pakai, untuk Pritunl) saat `komando vpn KIND start`. `--mfa` bersama `--credential` hanya menandai VPN sebagai yang harus disambungkan oleh seseorang: kata sandi tersimpan dikirim, dan tidak ada yang ditanyakan kecuali server menanyakannya. Profil OpenVPN biasa yang diekspor dari Pritunl berfungsi.
- Server yang meminta kode setelah nama user dan kata sandi dijawab oleh seseorang saat `komando vpn KIND start`, dengan dua cara yang dimiliki OpenVPN:
  - profil dengan `static-challenge "question" 0` (atau `1`, jawaban tampak saat diketik) menanyakan pertanyaannya lebih dulu, dan jawabannya dikirim ke server bersama kata sandi;
  - server yang menolak login dengan challenge (`CRV1`) ditanya lagi pada sambungan baru: pertanyaan ditampilkan, dan jawabannya kembali dengan nama user yang disebut server, tanpa kata sandi. Paling banyak 8 pertanyaan diajukan dalam satu login; challenge yang tidak meminta jawaban adalah login yang ditolak.

  Kata-kata server ditampilkan sebagai kata-kata server, dan yang Anda ketik tidak pernah dicetak, dicatat di log, diaudit, atau disimpan. Script, agen, atau aplikasi yang bertemu pertanyaan seperti itu berhenti dengan `VPN_LOGIN_REQUIRED`, yang menyebut bahwa server meminta kode (`details.asks` adalah `code`). Profil dengan `static-challenge` tetapi tanpa `auth-user-pass` mengabaikannya dan menyebutnya di `warnings`.
- Persetujuan push (Duo, Okta, aplikasi authenticator) yang jawabannya ditahan server berfungsi selama server menjawab dalam kira-kira 60 detik sejak sambungan: klien Komando memberi setiap sambungan 60 detik untuk menyelesaikan login (pengaturan `connect_timeout`, bila lebih lama), yang juga bawaan OpenVPN untuk server (`hand-window`). Waktu yang Anda pakai untuk menjawab pertanyaan di antara dua sambungan tidak dihitung: `komando vpn openvpn start` menunggu Anda, dan setiap jawaban memulai tunggunya lagi. Setelah jawaban terkirim, Komando tidak mengirim login lagi; Komando hanya mengulang `PUSH_REQUEST` setiap 3 detik sampai opsi datang. Setelah 3 detik tanpa jawaban, Komando meminta Anda menyetujui di ponsel. Komando tidak berbicara `AUTH_PENDING`, jadi server yang butuh lebih dari 60 detik mengakhiri login.
- Port lokal setiap sesi butuh login yang hanya diketahui Komando, jadi user lain di komputer ini tidak bisa memakainya.
- Komando membaca `.ovpn` dan menolak apa pun yang bisa dibaca berbeda oleh Komando dan OpenVPN (escape backslash, tanda kutip nyasar, baris terlalu panjang, inline tag yang aneh). Profil yang bergantung pada salah satu trik itu ditolak; tulis dalam bentuk biasa.

## AnyConnect dan SSL VPN lainnya

`anyconnect` berjalan di dalam Komando. Lalu lintas lewat DTLS (UDP, lebih cepat) bila server menawarkannya, dan kembali ke TLS saat UDP diblokir.

Server yang menawarkan lebih dari satu grup untuk login (daftar grup klien Cisco) ditanya: `komando vpn anyconnect start NAME` menampilkan grupnya dan Anda memilih satu. Komando tidak pernah mengambil grup pertama secara diam-diam. Untuk menyambung dari script atau agen, simpan grupnya dengan `--auth-group NAME` pada `vpn anyconnect add` atau `edit` (nilai grup, atau namanya seperti yang ditampilkan daftar: nilai dicocokkan lebih dulu, dan nama wajib menyebut satu grup saja); `vpn anyconnect show` menyebutnya sebagai `auth_group`, dan `--unset auth-group` menghapusnya. Tanpa grup tersimpan, start tanpa orang yang memilih berhenti dengan `VPN_LOGIN_REQUIRED` (`details.reason` adalah `prompt`, `details.asks` adalah `choice`). Grup tersimpan yang tidak ditawarkan server mengakhiri login, juga bila server hanya menawarkan satu grup: Komando tidak pernah login ke grup lain sebagai gantinya. Hapus grup tersimpan dan pilih lagi di `komando vpn anyconnect start`.

`fortinet`, `globalprotect`, `f5`, dan `pulse` juga punya klien sendiri di Komando. `globalprotect` sudah dicoba pada portal dan gateway Prisma Access sungguhan, dengan login browser dan Cloud Authentication Service di bawah. `fortinet`, `f5`, dan `pulse` eksperimental: ditulis menurut protokol vendor, tetapi belum dicoba pada server milik vendor. Komando memakai klien ini:

- saat program `openconnect` tidak terinstal, atau
- selalu, saat `KOMANDO_EXPERIMENTAL_VPN` menyebutnya (`KOMANDO_EXPERIMENTAL_VPN=fortinet,pulse`, atau `all`).

Kalau tidak, bila `openconnect` terinstal, Komando menjalankannya bersama `ocproxy`. Itu juga membiarkan jaringan komputer ini tidak berubah. Kedua program wajib terinstal; bila salah satu hilang, `vpn KIND start` berhenti dengan `VPN_CLIENT_MISSING` (exit 3) dan menyatakan cara menginstalnya. VPN GlobalProtect tanpa `--user` selalu memakai klien Komando sendiri: hanya klien itu yang melakukan login browser di bawah.

### GlobalProtect dengan login browser

Banyak portal GlobalProtect login lewat halaman web: login perusahaan (Microsoft, Okta, Google ...) dengan kode sekali pakai, juga saat portal memakai Cloud Authentication Service milik Palo Alto. Tambahkan VPN seperti itu hanya dengan portalnya, tanpa user dan tanpa kata sandi:

```bash
komando vpn globalprotect add corp --portal vpn.example.com
komando vpn globalprotect start corp
```

`komando vpn KIND start` menanyakan ke portal bagaimana cara loginnya. Untuk login browser, Komando membuka jendela Chrome, Edge, Brave, atau Chromium (mana pun yang ada di komputer ini) dengan profil sementara yang kosong: tidak berbagi apa pun dengan browser sendiri dan dihapus sesudahnya. Login di sana, dengan kata sandi dan kode Anda. Jendela menutup sendiri dan VPN tersambung. Perintah berikutnya, dan agen AI, memakai sesi itu; Komando tidak pernah mengetikkan kata sandi atau kode ke halaman itu.

Di Windows, Komando mencari browser di Program Files, lalu Program Files (x86), sebagaimana Windows menamainya (bukan sebagaimana environment menamainya): Chrome, lalu Edge, lalu Brave. Komando hanya memakai browser yang hanya bisa diubah, beserta foldernya, oleh administrator. Browser yang hanya diinstal di folder user Anda sendiri (AppData) tidak dipakai: program apa pun yang Anda jalankan, agen AI juga, bisa menulis di sana.

- Portal mencantumkan gateway-nya. Komando memilih yang diurutkan pertama oleh portal untuk region, dan yang berikutnya bila gateway itu tidak bisa dijangkau.
- Gateway yang tidak menerima login portal punya login sendiri. Komando menyatakannya dan menampilkannya di jendela yang sama; apakah kata sandi diketik lagi di sana bergantung pada login perusahaan.
- VPN yang disimpan dengan user (`--user`) hanya menerima login untuk user itu, di jendela Komando sendiri, lewat alamat yang ditempel maupun lewat aplikasi: `CORP\ana`, `ana@corp.example`, dan `ANA` adalah `ana`; bila `--user` memuat `@` atau `\`, seluruh namanya wajib cocok. User lain menghentikan start dengan `VPN_LOGIN_FAILED`. VPN yang disimpan tanpa user tidak membandingkan apa pun.
- Untuk login hanya sekali, berikan alamat gateway sendiri sebagai `--portal` (`komando vpn globalprotect edit corp --portal gw1.example.com`): Komando lalu melewati portal.
- Tanpa satu pun browser itu, login dibuka di browser sendiri. Halaman terakhir punya tautan atau tombol yang membuka GlobalProtect: salin alamat tautan itu (diawali `globalprotectcallback:`) dan tempel ke terminal. Komando mencetak alamat yang dibukanya (`komando: sign in at ...`). Portal yang memulai login dengan form, bukan alamat, mendapat satu alamat di `127.0.0.1`, yang menampilkan form itu sekali, sebagai halaman dengan origin sendiri (ia tidak bisa menjangkau cookie layanan lain di `127.0.0.1`). Form itu tidak memuat kata sandi. Selama browser Anda membukanya, pengguna lain di komputer ini bisa melihat alamatnya di daftar program yang berjalan dan membukanya lebih dulu. Anda lalu melihat "already opened": jalankan perintahnya lagi.
- Lewat SSH, atau di Linux tanpa layar, Komando tidak membuka jendela dan tidak memulai browser: keduanya akan muncul di layar yang tidak Anda lihat. Buka alamat yang dicetak di browser Anda sendiri dan tempel hasilnya. Alamat di `127.0.0.1` ada di komputer tempat Anda tersambung: teruskan portnya dulu (`ssh -L PORT:127.0.0.1:PORT` ke komputer itu).

### Login yang ditampilkan aplikasi desktop

`komando vpn KIND start NAME --sign-in-to-app` ditujukan bagi aplikasi desktop di macOS, bukan untuk terminal: aplikasi menampilkan login di jendelanya sendiri dan mengajukan pertanyaan server VPN di lembarnya sendiri, sebagai ganti Komando membuka jendela atau bertanya di terminal. Flag ini diterima oleh `anyconnect`, `fortinet`, `f5`, `globalprotect`, `pulse`, `openvpn`, `ipsec`, `l2tp`, dan `ikev2`. Tanpanya tidak ada yang berubah.

- Aplikasi memberikan satu ujung stream socketpair sebagai descriptor 3. Komando menulis satu baris JSON per pesan di sana, dan membaca satu baris balasan untuk sebuah halaman atau pertanyaan. stdin tidak dibaca. Secret Komando sendiri (kata sandi tersimpan, passphrase vault, cookie sesi) tidak pernah lewat di sana: kata sandi tersimpan dikirim ke server oleh Komando, dan aplikasi hanya ditanya sisanya.
- Sebuah **halaman** (`"type":"page"`, login browser GlobalProtect): `vpn`, `step`, `server` (host VPN yang dituju), `url` https atau form sebagai `html`, `answer_prefix`. Baris balasannya adalah alamat tempat login berakhir. Portal lalu gateway adalah langkah 1 dan 2; langkah ketiga ditolak.
- Sebuah **pertanyaan** (`"type":"question"`): `vpn`, `step` dan `round` (langkah server, 1 untuk portal atau satu-satunya server VPN dan 2 untuk gateway, dan pertanyaan di dalamnya), `kind` (`password`, `code`, `text`, `choice`, atau `notice`), `server` (host tujuan jawaban), `text` (kata-kata server, dibersihkan dari karakter kontrol dan arah, kira-kira 200 karakter, 2000 untuk notice), `label` (kata-kata Komando sendiri), `hidden` dan, untuk pilihan, `options`. Komando menentukan kind, `hidden`, label, dan server, tidak pernah dari kata-kata server; kata sandi selalu tersembunyi. Baris balasannya adalah jawabannya (paling banyak 4 KiB), salah satu `options` seperti yang dikirim untuk pilihan, `accept` atau `decline` untuk notice.
- **Menunggu** (`"type":"waiting"`, dengan `vpn` dan `server`): server telah menahan jawaban terakhir selama 3 detik, seperti saat orang menyetujui login di ponsel. Muncul sekali per jawaban.
- Permintaan yang membawa jawaban boleh ditahan sampai 120 detik dan tidak pernah dikirim lagi, juga saat habis waktu atau sambungannya putus: pengiriman kedua berarti push kedua di ponsel. Bila seseorang menjawab login (lewat aplikasi atau di terminal), OpenVPN menunggu sampai 120 detik untuk opsi server setelah login (`hand-window` milik server sendiri bisa mengakhirinya lebih cepat); bila tidak ada yang menyetujui push, batasnya tetap seperti semula.
- Batas-batas itu mengakhiri start dengan `VPN_LOGIN_FAILED`. Rinciannya memberi `reason` sebagai kata tetap, jadi aplikasi tidak pernah membaca teksnya: `closed` (ujung channel), `timeout` (tidak ada jawaban untuk halaman dalam 10 menit atau untuk pertanyaan dalam 5, atau jawaban yang ditahan melewati 120 detik), `not_taken` (aplikasi tidak mengambil pesan dalam 10 detik), `bad_answer` (baris sebelum halaman atau pertanyaannya, jawaban terlalu panjang atau berisi karakter kontrol, bukan login GlobalProtect, bukan salah satu opsi, lebih dari 8 pertanyaan dalam satu langkah, atau pertanyaan dari server ketiga), `bad_server_choice` (kind yang tidak ditampilkan Komando, atau opsi yang tampak sama setelah dibersihkan), `declined` (notice yang ditolak), `stopped` (perintah dihentikan), atau `wrong_user` (di bawah). Tidak ada yang ditanyakan atau dikirim lagi.
- Server yang meminta kata sandi baru (yang sudah kedaluwarsa) menghentikan start dengan `VPN_LOGIN_REQUIRED`, `reason: password_change`: ubah di terminal, lalu simpan yang baru dengan `komando credential password add NAME`. Pulse sampai ke sini bila servernya menyatakan kata sandi kedaluwarsa, AnyConnect bila form-nya meminta kata sandi baru (field kata sandi bernama `new_password`, `verify_password`, atau sejenisnya) atau PIN baru sebuah token (`new_pin`, `new_secondary_password` ...: atur di terminal; tidak ada yang disimpan untuknya). Aplikasi tidak pernah ditanya soal itu.
- Vault yang terkunci menghentikan start sebelum ada yang dikirim, dengan `AUDIT_UNAVAILABLE`, `reason: vault_locked` (store, yang menyimpan log audit, memakai kunci vault yang sama). Aplikasi tidak pernah menanyakan passphrase vault.
- Pertanyaan dari sesi VPN setelah VPN aktif (sambung ulang) tidak punya aplikasi untuk dituju: pertanyaan itu mengakhiri sesi, dan perintah berikutnya di balik VPN berhenti dengan `VPN_LOGIN_REQUIRED`.
- Flag ini ditolak untuk agen AI (`VPN_LOGIN_REQUIRED`, `reason: agent`), di terminal, di Windows dan Linux, untuk jenis yang loginnya tidak menanyakan apa pun (WireGuard, Tailscale, proxy, `system`), dan untuk SSL VPN yang login lewat `openconnect`, yang mengajukan pertanyaannya di terminal (USAGE): VPN GlobalProtect yang disimpan dengan user, atau VPN `fortinet`, `f5`, atau `pulse`, bila openconnect terinstal dan `KOMANDO_EXPERIMENTAL_VPN` tidak menyebut jenisnya. Sambungkan itu di terminal, atau pilih klien Komando sendiri dengan `KOMANDO_EXPERIMENTAL_VPN=KIND`. Program Komando sendiri tidak pernah mendapat descriptor itu.
- Apakah Komando punya fitur ini: `features` dari `komando version -o json` mencantumkan `sign_in_to_app` (halaman) dan `sign_in_to_app_questions` (pertanyaan), hanya di macOS.
- Catatan audit sebuah start menyebut cara login ditampilkan: `sign_in` adalah `app`, `window` (milik Komando sendiri), `paste`, atau `none`. Lewat aplikasi, catatan itu juga mencantumkan `questions`: jenis yang ditanyakan, berurutan. Tidak pernah teks, opsi, atau jawaban; jawaban yang diketik tersembunyi tetap tersembunyi di setiap teks kesalahan perintah itu.

## Detail L2TP/IPsec, IPsec, dan IKEv2

Ketiganya berjalan di dalam Komando: IPsec (IKE dan ESP) dan, untuk `l2tp`, L2TP dan PPP adalah kode Komando sendiri. ESP selalu lewat UDP (port 4500), jadi tidak butuh hak admin; server wajib mengizinkan UDP 500 dan 4500 serta NAT traversal (hampir semua mengizinkan).

Yang dibutuhkan dari administrator VPN, atau dari pengaturan VPN di komputer tempat VPN itu sudah berfungsi:

| Jenis | Pengaturan | Flag Komando |
|-------|------------|--------------|
| `l2tp` | server, pre-shared key ("shared secret"), nama user, kata sandi | `--server`, `--psk-credential`, `--user`, `--credential` |
| `ipsec` | server, nama grup, kata sandi grup, nama user, kata sandi | `--server`, `--id`, `--psk-credential`, `--user`, `--credential` |
| `ikev2`, login user | server, remote ID (bila bukan nama server), nama user, kata sandi; sertifikat CA bila sertifikat server bukan yang publik | `--server`, `--remote-id`, `--user`, `--credential`, `--ca FILE` |
| `ikev2`, pre-shared key | server, local ID, pre-shared key | `--server`, `--id`, `--psk-credential` |

```bash
komando credential password add office-psk          # ketik pre-shared key
komando credential password add office-pass         # ketik kata sandi Anda
komando vpn l2tp add office --server vpn.example.com --psk-credential office-psk \
  --user alice --credential office-pass --check 10.1.0.5:22
komando test office
```

- Tanpa `--credential`, seseorang mengetik kata sandi saat `komando vpn KIND start NAME` (kata sandi dengan kode sekali pakai juga berfungsi, sebagai satu string tersambung, bila server menerimanya begitu).
- Server `ipsec` (XAUTH) yang mengajukan pertanyaan setelah kata sandi, seperti kode sekali pakai, sebuah jawaban, atau kode berikutnya dari token, menanyakannya kepada seseorang di `komando vpn ipsec start NAME`: kata-kata server ditampilkan dan yang diketik dikirim ke server, tidak pernah ke log atau audit. Script atau agen yang bertemu pertanyaan seperti itu berhenti dengan `VPN_LOGIN_REQUIRED`, yang menyebut bahwa server meminta kode atau jawaban (`details.reason` adalah `prompt`, `details.asks` jenisnya). Di Windows sesi latar belakang VPN tidak bisa menyerahkan pertanyaan ke perintah yang memulainya, jadi di sana pertanyaan seperti itu tidak diajukan, dan penghentiannya sama: ketik kode tersambung ke kata sandi, bila server menerimanya begitu.
- `l2tp` login ke PPP dengan MS-CHAPv2, dan memeriksa juga bukti dari server bahwa ia mengetahui kata sandi Anda. Dengan pre-shared key yang dibagi bersama, siapa pun yang mengetahui key itu bisa berpura-pura menjadi server, jadi server yang meminta login lebih lemah diminta MS-CHAPv2 sebagai gantinya: PAP menyerahkan kata sandi Anda sendiri kepada server, dan CHAP-MD5 atau tanpa login tidak membuktikan apa pun tentang server. Server yang bersikeras berhenti dengan kesalahan yang menyatakannya. Tautan tidak pernah aktif sebelum login. Bila server tidak bisa lebih baik dan Anda menerimanya, izinkan login lemah untuk VPN itu saja: `komando vpn l2tp edit office --allow-pap`.
- `ipsec` dengan nama grup (`--id`) login dengan IKEv1 aggressive mode, seperti klien Cisco sendiri. Siapa pun yang melihat login itu bisa menebak kata sandi grup secara offline, dan dengannya berpura-pura menjadi server. Log sesi dan `komando doctor` memperingatkannya; pakai `ikev2` bila server menawarkannya.
- `ikev2` dengan login user memeriksa sertifikat server terhadap CA tepercaya di komputer ini, atau terhadap `--ca`, dan bahwa sertifikat itu dibuat atas nama server (atau `--remote-id`). Komando tidak pernah melewati pemeriksaan itu.
- Sesi tetap aktif: Komando menjawab pemeriksaan liveness dari server dan melakukan rekey, membuat key baru sendiri sebelum yang lama kedaluwarsa, dan mengetahui saat server menghilang.
- Cipher untuk IKEv1 (`l2tp`, `ipsec`): AES dengan SHA-256 atau SHA-1 dan DH group 14 (2048-bit) atau 19; ESP dengan AES-GCM atau AES-CBC. Server hanya bisa memilih salah satunya, tidak ada yang lebih lemah. 3DES dan DH group 2 dan 5 lemah (penyerang yang berdana besar bisa memecahkannya) dan tidak ditawarkan: server yang menginginkannya berhenti dengan kesalahan yang menyatakannya. Bila admin-nya tidak bisa mengubahnya, izinkan untuk VPN itu saja: `komando vpn l2tp edit office --legacy-crypto`. Cipher itu lalu ditaruh setelah yang kuat, dan log sesi memperingatkan saat server memilih salah satunya. IKEv2: AES-GCM dan AES-CBC dengan SHA-2 atau SHA-1, DH group 14, 19, 20, 31 (dan 2 untuk server lama). DES tunggal dan MD5 tidak pernah dipakai.
- `--legacy-crypto` dan `--allow-pap` membuat login lebih lemah, jadi menyalakan salah satunya butuh jawaban ya dari seseorang: di terminal, Komando bertanya dulu; agen AI atau script menambahkan `--yes` setelah seseorang setuju. Nyalakan saat menambah VPN (`komando vpn l2tp add office ... --legacy-crypto`) atau nanti dengan `komando vpn KIND edit`; `--legacy-crypto=false` dan `--allow-pap=false` mematikannya lagi. `komando doctor` mencantumkan setiap VPN yang menyalakan salah satunya.
- Saat sesi berakhir sendiri, `komando vpn wireguard status` menampilkan alasannya di `last_end`.
- Bila server tidak menjawab, jalankan `KOMANDO_IPSEC_DEBUG=1 komando vpn KIND start NAME`: log sesi lalu mencantumkan setiap pesan IKE yang dikirim dan diterima (ukuran dan tipe, tidak pernah key). Hanya mengirim dan tidak ada yang diterima berarti UDP 500 tidak tembus, atau server mengabaikan tawaran Komando.

## Batasan

- WireGuard memakai baris `MTU` di file konfigurasinya (1420 bila tidak ada). Dengan VPN yang ditumpuk di dalam satu sama lain, turunkan di sana.
- `fortinet`, `f5`, dan `pulse` eksperimental, dan login PIN atau kode sekali pakai milik Pritunl belum dicoba pada server Pritunl.
- GlobalProtect: gateway Prisma Access di balik load balancer tidak didukung. Gateway seperti itu ditolak dengan kesalahan yang menyebut gateway lain milik portal; tambahkan salah satunya sebagai `--portal` VPN.
- GlobalProtect: laporan perangkat (HIP) yang diminta sebagian perusahaan tidak didukung. VPN yang membutuhkannya tersambung tetapi mungkin tidak meneruskan lalu lintas apa pun.
- `l2tp`: secret tunnel di lapisan L2TP ("L2TP secret" atau "challenge") tidak didukung.
- Pulse/Ivanti: server yang meminta sertifikat klien (EAP-TTLS) atau Host Checker ditolak dengan kesalahan yang jelas. Lalu lintas tetap di TLS; Komando tidak memindahkannya ke UDP (ESP).
- VPN `system` mengubah route komputer ini. `vpn KIND start` membandingkan route sebelum dan sesudah, dan memperingatkan bila dua jaringan mengklaim alamat yang sama.

### Yang tidak dihubungkan proxy sebuah rute

Proxy SOCKS yang disajikan Komando untuk sebuah rute (tunnel yang dimulai dengan `-D`, atau sesi VPN sendiri) tidak menghubungkan klien ke alamat komputer ini sendiri: `localhost`, nama komputer ini, alamat loopback, antarmuka, atau link-local, sebuah zone, dan nama yang di-resolve ke salah satunya. Proxy menolak dengan `OWN_ADDRESS_DENIED`, dan klien menerima "connection not allowed".

Bila rute punya far end sendiri, proxy juga tidak menghubungkan klien ke alamat far end itu sendiri: loopback-nya (`127.0.0.0/8`, `::1`), `0.0.0.0` dan `::`, link-local-nya (`169.254.0.0/16`, `fe80::/10`, sebuah zone), alamat metadata cloud (`169.254.169.254`, `fd00:ec2::254`, dan sejenisnya), multicast dan broadcast, alamat IPv6 yang memuat salah satunya (`::ffff:127.0.0.1`), serta `localhost` atau angka dalam bentuk lain (`127.1`). Nama di-resolve di sana, tempat sambungan akan dibuat; satu jawaban seperti itu menolak namanya, dan proxy menghubungi alamat yang sudah dinilainya, tidak pernah namanya lagi. Proxy menolak dengan `FAR_OWN_ADDRESS_DENIED`, klien menerima "connection not allowed", dan kata-katanya tidak mengulang tujuan. Pada tunnel lewat server SSH, alamat lain milik server juga dihitung sebagai miliknya: alamat LAN dan publiknya, bridge seperti `172.17.0.1`, dan alamat broadcast-nya, jadi layanan yang terikat ke setiap alamat di balik firewall server tetap tertutup bagi klien. Proxy membacanya dari server (`ip -o addr show`, jika tidak `ifconfig -a`) pada sambungan klien pertama, dan lagi setelah 10 menit atau sambungan baru ke server. Alamat privat lain di jaringan far end (`10.x`, `192.168.x`) adalah tujuan sebuah rute dan tetap diizinkan. Situs yang disimpan lewat server (`komando site web add NAME URL --via web-1`) dijangkau di alamat dan port-nya, juga di alamat LAN atau publik server; tidak pernah di alamat loopback, link-local, atau metadata-nya. Untuk menjangkau layanan di loopback server sendiri, simpan forward: `komando host ssh tunnel start web-1 -L 8080:127.0.0.1:8080`.

Rute yang diperiksa:

| Rute | Alamat milik komputer ini | Alamat milik far end |
|---|---|---|
| VPN `system` | setiap tujuan, menurut alamat hasil resolve sebuah nama | (far end adalah komputer ini: kolom kiri) |
| VPN `tailscale` | setiap tujuan, menurut alamat hasil resolve sebuah nama: DNS tailnet sendiri lebih dulu, lalu resolver komputer ini untuk nama yang tidak bisa dijawab tailnet. Sesi yang dimulai Komando 0.29 atau lebih lama tidak punya pemeriksaan ini: tunnel lewat sesi itu ditolak dengan `VPN_RECONNECT_REQUIRED`, dan sesinya tetap berjalan (lihat di bawah) | (kolom kiri memuatnya) |
| VPN `socks` atau `proxy` yang alamatnya ada di komputer ini | tujuan seperti yang ditulis (tanpa lookup): alamat komputer ini, `localhost`, sebuah zone. Apa yang dilakukan proxy lokal pada nama lain adalah urusannya sendiri | (kolom kiri memuatnya) |
| VPN `socks` atau `proxy` di tempat lain | tidak diperiksa: alamat komputer ini adalah milik sisi seberang | hanya seperti yang ditulis (tanpa lookup): sebuah alamat, `localhost`, angka dalam bentuk lain. Proxy luar me-resolve nama sendiri, jadi nama yang ia resolve ke loopback-nya sendiri tidak terlihat di sini |
| WireGuard, OpenVPN, IPsec, L2TP, IKEv2, AnyConnect, GlobalProtect, Fortinet, Pulse, F5 | tidak diperiksa: mereka menyambung di dalam jaringannya sendiri | setiap tujuan, menurut jawaban DNS milik VPN itu. Sesi yang dimulai Komando 0.31 atau lebih lama tidak memeriksanya: tunnel `-D` lewat sesi itu ditolak dengan `VPN_RECONNECT_REQUIRED`, dan sesinya tetap berjalan (lihat di bawah) |
| tunnel lewat server SSH (`-D`) | tidak diperiksa: server yang menyambung, bukan komputer ini | setiap tujuan, menurut jawaban server (`getent ahosts`, resolvernya sendiri), dan alamat lain milik server itu. Bila server tidak menjalankan perintah apa pun untuk Komando, setiap nama ditolak dan hanya alamat di atas yang dinilai ([Tunnel](tunnels.md#limits)) |

Nama yang tidak ter-resolve tidak ditolak: klien menerima "host unreachable". Forward (`-L`) menuju targetnya seperti yang disimpan orang: lewat VPN `system` atau `tailscale` forward diperiksa terhadap komputer ini dengan cara yang sama, tidak pernah terhadap far end. Sesi yang dimulai Komando 0.31 atau lebih lama tidak memeriksa far end sama sekali, jadi forward lewat sesi itu berjalan seperti sebelumnya.

Tunnel tidak pernah menghentikan sesi yang sedang berjalan, termasuk sesi yang dimulai Komando versi lama: program lain mungkin memakai sesi itu, dan memulainya lagi mungkin butuh login seseorang. Tunnel `-D` lewat sesi seperti itu (tunnel apa pun lewat sesi Tailscale dari Komando 0.29 atau lebih lama) ditolak dengan `VPN_RECONNECT_REQUIRED` (exit 6), dan sesinya dibiarkan seperti semula. Sambungkan ulang VPN saat tidak ada yang membutuhkannya, dengan `komando vpn KIND stop NAME` dan `komando vpn KIND start NAME`: sesi baru punya pemeriksaan itu, dan tunnel berfungsi. Hal ini juga berlaku untuk VPN yang login dengan kata sandi tersimpan, karena menghentikan sesi mengakhiri setiap sambungan lewat sesi itu. `details` kesalahan itu menyebut VPN mana (`vpn`, `kind`) dan siapa yang login saat VPN dimulai lagi (`sign_in`: `person` untuk kode sekali pakai, push, login browser, atau kata sandi yang tidak tersimpan; `saved` saat Komando login dengan data login yang tersimpan, kecuali server menanyakan hal baru).

Alamat `--check` sebuah VPN, ditulis sebagai alamat dan port, dibiarkan lewat untuk klien kecuali alamat loopback, link-local, atau metadata milik far end. Setiap penolakan tercatat di log audit (event `proxy.refused`, dengan rute dan kodenya, tidak pernah tujuannya), paling banyak sekali semenit per kode.

## Pemecahan masalah

| Kode | Artinya | Yang perlu dilakukan |
|------|---------|----------------------|
| `VPN_DOWN` (exit 4) | VPN tidak menjawab | hint bergantung pada jenisnya: sambungkan VPN `system`; jalankan proxy SOCKS (`komando host ssh tunnel start bastion -D 1080`); periksa bahwa proxy HTTP menjawab dan membiarkan port lewat (banyak proxy perusahaan hanya mengizinkan 443); periksa bahwa endpoint WireGuard bisa dijangkau dan key-nya cocok; untuk VPN sesi, sambungkan ulang dengan `komando vpn KIND stop NAME` dan `komando vpn KIND start NAME` |
| `VPN_DOWN` saat `vpn KIND start` pada WireGuard | tidak ada yang menjawab di `--check` lewat tunnel (belum ada handshake) | periksa endpoint dan key (`komando vpn wireguard show office`) |
| `VPN_LOGIN_REQUIRED` (exit 4) | VPN butuh login dari seseorang dan tidak punya sesi | seseorang menjalankan `komando vpn KIND start NAME` |
| `VPN_RECONNECT_REQUIRED` (exit 6) | tunnel lewat sesi yang dimulai Komando versi lama; sesinya tetap berjalan | seseorang menyambungkan ulang VPN saat tidak ada yang membutuhkannya: `komando vpn KIND stop NAME`, lalu `komando vpn KIND start NAME` ([yang tidak disambungkan proxy sebuah rute](#what-a-routes-proxy-does-not-connect-to)) |
| `VPN_CLIENT_MISSING` (exit 3) | `openconnect` atau `ocproxy` tidak terinstal | instal program yang disebut pesan |
| `VPN_IN_USE` (exit 8) | `vpn KIND remove` pada VPN yang masih ada di jalur `--via` | ubah jalur `--via` itu dulu |
| `VPN_KEY_IN_USE` (exit 8) | sesi Komando lain menjalankan key WireGuard yang sama (home lain, atau yang tidak menjawab) | hentikan dengan perintah `vpn KIND stop` yang disebut hint, atau beri VPN ini key sendiri |
| `OWN_ADDRESS_DENIED` (exit 5) | proxy sebuah rute diminta alamat milik komputer ini (lihat di atas) | jangkau layanan itu secara langsung, bukan lewat VPN |
| `FAR_OWN_ADDRESS_DENIED` (exit 5) | proxy sebuah rute diminta alamat milik far end sendiri, atau nama yang tidak bisa di-resolve server tanpa `getent` (lihat di atas) | simpan forward untuk layanan itu (`-L PORT:127.0.0.1:PORT`), atau berikan alamat |
| `VPN_CONFIG` (exit 2) | pengaturan tersimpan atau file konfigurasi salah | perbaiki dengan `komando vpn wireguard add NAME ... --overwrite` |
| `OVPN_UNSUPPORTED` (exit 2) | profil OpenVPN punya opsi yang tidak didukung klien Komando | ubah profilnya; pesan menyebut opsinya |
| `SECRET_EXISTS` (exit 8) | secret vault dengan nama VPN itu sudah ada | pilih nama VPN lain, atau pindahkan secret-nya dulu |

`komando vpn KIND stop` pada VPN SOCKS memberi tahu tunnel mana yang dihentikan.
