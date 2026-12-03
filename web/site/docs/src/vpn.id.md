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
| `wireguard` | WireGuard | di dalam komando | tidak |
| `openvpn` | profil OpenVPN dan Pritunl | di dalam komando | tidak |
| `anyconnect` | Cisco AnyConnect dan ocserv | di dalam komando | tidak |
| `tailscale` | Tailscale, atau server Headscale sendiri (`--server URL`) | di dalam komando | tidak |
| `fortinet` | Fortinet SSL VPN (FortiClient) | di dalam komando, eksperimental (lihat di bawah) | tidak |
| `globalprotect` | Palo Alto GlobalProtect | di dalam komando; dicoba di Prisma Access (lihat di bawah) | tidak |
| `f5` | F5 BIG-IP SSL VPN | di dalam komando, eksperimental | tidak |
| `pulse` | Pulse Secure / Ivanti Connect Secure | di dalam komando, eksperimental | tidak |
| `l2tp` | L2TP/IPsec dengan pre-shared key (Windows Server, MikroTik, strongSwan + xl2tpd, banyak router) | di dalam komando | tidak |
| `ipsec` | IPsec gaya Cisco: nama grup dan kata sandi, lalu login (XAUTH): Cisco ASA/IOS, MikroTik, strongSwan; tipe "IPSec" di macOS dan iOS | di dalam komando | tidak |
| `ikev2` | IKEv2/IPsec, dengan pre-shared key atau login user (EAP-MSCHAPv2) yang diperiksa terhadap sertifikat server | di dalam komando | tidak |
| `socks` | proxy SOCKS5 yang sudah berjalan (`komando host ssh tunnel start bastion -D 1080`, proxy perusahaan); dengan login: `--user` dan `--credential` | sudah berjalan | tidak |
| `proxy` | proxy HTTP yang membuat tunnel untuk koneksi (CONNECT), seperti proxy perusahaan: `--proxy-address proxy.corp:3128` atau `https://proxy.corp`, loginnya dengan `--user` dan `--credential` | sudah berjalan | tidak |
| `system` | VPN yang diatur di pengaturan komputer sendiri | oleh komputer ini | ya |

`komando vpn KIND add --help` menunjukkan flag jenis itu; `komando schema vpn KIND add` mencantumkannya untuk sebuah program (lihat [Referensi: komando schema](output.md#reference-komando-schema)).

"Di dalam komando" berarti: tanpa program tambahan, tanpa Docker, tanpa hak admin. Route dan DNS komputer ini tetap sama, jadi dua VPN yang memakai alamat yang sama (keduanya `10.0.0.0/8`) tidak saling mengganggu. Nama di dalam VPN (`db.internal`) dicari dengan server DNS yang diberikan konfigurasi VPN itu sendiri.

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
- `--config` menerima file `.conf` WireGuard atau `.ovpn` OpenVPN. komando menyimpannya di vault, bersama key-nya. File aslinya masih memuat private key, jadi hapus bila tidak lagi dibutuhkan. Secret di vault dinamai menurut VPN: `NAME-key` dan `NAME-psk` (WireGuard) atau `NAME-config` (OpenVPN). Bila secret dengan nama itu sudah ada, `vpn KIND add` berhenti dengan `SECRET_EXISTS` dan tidak menyimpan apa pun, jadi tidak pernah menggantikan secret yang dipakai server atau file. Pilih nama VPN lain, atau pindahkan secret-nya dulu (`komando credential password rename`, atau `komando credential password remove` bila VPN sebelumnya dengan nama itu yang meninggalkannya). `--overwrite` boleh memakai ulang secret milik VPN yang digantikannya, bila tidak ada yang lain memakainya, dan secret yang tidak dipakai apa pun dan sudah berisi key yang sama (file yang sama ditambahkan lagi setelah `vpn KIND remove`) juga dipakai ulang.
- Pertukaran key WireGuard (X25519) bukan pasca-kuantum. `PresharedKey` di bagian `[Peer]` menambahkan key simetris, yang tidak bisa dipecahkan komputer kuantum kelak dari lalu lintas yang direkam. komando menyimpannya di vault sebagai `NAME-psk` dan memakainya di setiap koneksi. Buat di server dengan `wg genpsk` (256 bit acak), lalu tulis baris yang sama di `[Peer]` server untuk Anda dan di `.conf` Anda sebelum `vpn wireguard add`; jangan pernah mengetiknya di command line. komando mendukung satu preshared key per VPN.
- `--credential` dan `--psk-credential` menerima nama secret yang disimpan dengan `komando credential password add NAME` (lihat [Secret](secrets.md)); penyimpanan lain (`env:VAR`, `op://...`) ditolak. Untuk Tailscale itu adalah auth key. VPN mengirimnya (dan `--psk-credential`) ke servernya setiap kali tersambung, jadi saat agen AI menambah VPN dengannya, atau mengarahkan VPN ke server atau alamat lain, seseorang mengizinkannya: `--yes` dan klik di jendela komando, yang menyebut rujukan dan servernya (`SECRET_DESTINATION`).
- `--portal` adalah server VPN untuk `anyconnect`, `fortinet`, `globalprotect`, `f5`, dan `pulse`.
- `--server` adalah server VPN untuk `l2tp`, `ipsec`, dan `ikev2`, dan `--psk-credential` pre-shared key-nya ("shared secret"; untuk `ipsec` kata sandi grup), sebagai rujukan seperti `--credential`. Lihat [Detail L2TP/IPsec, IPsec, dan IKEv2](#l2tpipsec-ipsec-and-ikev2-details).
- `--service` (hanya `system`) adalah nama VPN di pengaturan komputer ini. Dengannya, `komando vpn KIND start` menyambungkan VPN otomatis (macOS: `scutil`; Linux: NetworkManager). Tanpanya, sambungkan VPN sendiri; komando memeriksanya dengan `--check`.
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

- **WireGuard** tersambung untuk setiap perintah, jadi tidak ada yang tetap berjalan. Setelah `komando vpn wireguard start office`, VPN WireGuard dipertahankan aktif dan dipakai ulang seperti sesi, yang menghemat satu handshake pada setiap perintah. Satu key WireGuard berjalan dalam satu sesi sekali jalan di komputer ini, untuk setiap home komando milik user Anda. `vpn KIND start` kedua dengan key yang sama memakai ulang sesi yang berjalan bila sesi itu milik home yang sama dan menjawab (`shared_with` menyebut VPN yang dibagi); kalau tidak, perintah berhenti dengan `VPN_KEY_IN_USE`, yang menyebut proses lain dan home-nya. Dua `vpn KIND start` pada saat yang sama: yang kedua menunggu sampai 5 detik agar sesi pertama dari home yang sama naik, lalu memakainya ulang. Lock yang prosesnya sudah berakhir diambil alih. Folder lock wajib folder sungguhan milik user Anda: symlink atau folder milik user lain ditolak, dan mode yang lebih lebar diatur ke 0700. `vpn KIND stop` pada salah satunya hanya menghapus entrinya sendiri: sesi tetap berjalan untuk yang lain, dan `vpn KIND stop` yang terakhir menghentikannya. Jawabannya dan `--dry-run`-nya menyatakan yang mana.
- VPN **SOCKS, proxy HTTP, dan `system`** sudah berjalan; komando hanya memakainya.

Sesi yang tidak dipakai selama 30 menit ditutup. Pemakaian berarti sebuah koneksi lewat VPN itu: koneksi yang tetap terbuka (`shell`, tunnel) dihitung selama masih terbuka. Untuk mengubahnya: `komando config set vpn_idle 1h` (`0` mempertahankannya aktif sampai dihentikan).

## VPN yang membutuhkan seseorang (MFA, SSO)

Tambahkan `--mfa` bila login membutuhkan seseorang: kode sekali pakai, pemberitahuan push, login lewat browser. komando mengaturnya sendiri untuk SSL VPN (`anyconnect`, `globalprotect`, `fortinet`, `f5`, `pulse`) tanpa `--credential`, VPN Tailscale tanpa auth key, dan VPN `openvpn`, `l2tp`, `ipsec`, atau `ikev2` dengan `--user` tetapi tanpa `--credential`. Lalu seseorang menyambungkannya sekali:

```bash
komando vpn globalprotect start corp           # login di sini, termasuk MFA
komando host ssh exec web1 -- uptime   # perintah berikutnya (dan agen) memakai ulang sesi itu
komando vpn globalprotect stop corp
```

Jika diketik tanpa argumen di terminal, `komando vpn KIND start` menanyakan VPN mana, dengan daftar untuk dipilih.

Agen AI tidak pernah login. Tanpa sesi, agen mendapat `VPN_LOGIN_REQUIRED` (exit 4); hint menyebut `komando vpn globalprotect start corp` untuk orangnya. `komando vpn globalprotect start corp --dry-run` menampilkan `would_connect: false` dan `meta.would_be_blocked`. komando tidak pernah menjawab MFA sendiri.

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

- `vpn wireguard status`: VPN sesi aktif selama sesinya berjalan; VPN proxy SOCKS atau HTTP saat alamatnya menjawab; VPN `system` saat alamat `--check`-nya menjawab. WireGuard tersambung untuk setiap perintah, kecuali `komando vpn KIND start` dijalankan untuknya: lalu VPN itu tetap aktif seperti sesi, dan `vpn wireguard status` menampilkan berapa lama sejak handshake WireGuard terakhir (`last_handshake_at`, `handshake_age_seconds`) dan keadaan tunnel (`tunnel_state`): `up`; `idle` bila tidak ada handshake selama 3 menit tetapi juga tidak ada yang dikirim (WireGuard tidak handshake pada tunnel yang tidak dipakai); `dead` (juga `tunnel_dead: true`) bila tidak ada handshake selama 3 menit padahal ada yang dikirim atau `PersistentKeepalive` diatur. Periksa yang `dead` dengan `komando vpn KIND test NAME`.
- `vpn KIND remove` menolak VPN yang masih ada di jalur `--via` (`VPN_IN_USE`, juga dengan `--dry-run`). Ubah jalur `--via` itu dulu. Jawabannya mencantumkan VPN yang dihapus (`removed`, selalu berupa daftar); `--dry-run` mencantumkannya sebagai `would_remove`. Key-nya tetap di vault sampai `komando credential password remove`; VPN WireGuard atau OpenVPN baru dengan nama yang sama membutuhkannya hilang dulu, kecuali ditambahkan dari file yang sama.
- `vpn KIND edit` mengubah `--check`, `--proxy-address`, `--user`, `--credential`, `--portal`, `--server`, `--psk-credential`, `--id`, `--remote-id`, `--ca`, `--service`, `--mfa`, `--legacy-crypto`, `--allow-pap`, `--notes`, `--label KEY=VALUE` (nilai kosong menghapusnya), `--protected`, serta grup dan tag: `--add-group` dan `--add-tag` menambah satu, `--rm-group` dan `--rm-tag` mencabut satu. `--unset` mengosongkan `user`, `credential`, `psk-credential`, `id`, `remote-id`, `ca`, `check`, atau `notes`; tidak menerima `mfa` atau `protected`. Agen AI yang menukar atau mengosongkan `--ca` sebuah VPN butuh jawaban ya dari seseorang (`SAFETY_SETTING`): CA lain membiarkan server lain mendapatkan login VPN itu.
- `vpn KIND edit` dan `vpn KIND remove` menerima beberapa nama atau selector (`@office`, `tag:lab`), seperti `host ssh edit` dan `host ssh remove`.
- VPN yang dilindungi (`--protected`) butuh jawaban ya dari seseorang sebelum diubah, digantikan, atau dihapus (`PROTECTED_TARGET`). Di terminal, komando bertanya dulu; agen AI atau script menambahkan `--yes` setelah seseorang setuju. Mematikan perlindungannya (`--protected=false`) atau mematikan `--mfa` melemahkan sebuah pemeriksaan, jadi juga butuh jawaban ya itu (`SAFETY_SETTING`). Lihat [Keamanan](safety.md#what-needs-a-yes).
- Untuk memberi VPN WireGuard atau OpenVPN file konfigurasi baru, tambahkan lagi dengan `--overwrite`.
- `vpn KIND rename` menolak VPN yang sedang aktif: jalankan `komando vpn KIND stop NAME` dulu. Secret vault yang dibuat `vpn KIND add` dengan namanya (`OLD-key`, `OLD-psk`, `OLD-config`, `OLD-pass`) pindah ke nama baru bila hanya VPN ini yang memakainya, sehingga VPN baru bisa memakai nama lama.

## Detail OpenVPN

komando punya klien OpenVPN sendiri. Klien ini mendukung UDP dan TCP, `tls-auth` dan `tls-crypt`, AES-GCM, ChaCha20-Poly1305, dan AES-CBC, serta login dengan sertifikat, nama user dan kata sandi, atau keduanya.

- Profil diperiksa saat ditambahkan. Opsi yang tidak dipahami klien ditolak menurut namanya (`OVPN_UNSUPPORTED`), dan apa yang perlu diketahui seseorang tentangnya (tanpa pemeriksaan sertifikat server, di bawah) ada di `warnings` jawabannya.
- Sertifikat server wajib berasal dari `<ca>` profil. Klien juga memeriksa apa yang diminta profil, seperti OpenVPN: `remote-cert-tls server` (sertifikat wajib menyatakan serverAuth), `ns-cert-type server`, `remote-cert-eku`, `remote-cert-ku`, dan `verify-x509-name` (secara default seluruh subject wajib cocok persis, atribut demi atribut dan berurutan, seperti `"C=US, O=Corp, CN=vpn.corp.com"`).
- Profil yang tidak meminta satu pun dari ini tetap mendapat satu pemeriksaan: sertifikat server wajib ditandai untuk server (serverAuth, atau nsCertType server yang lebih lama). Kalau tidak, sertifikat user lain dari CA yang sama bisa berpura-pura menjadi server; OpenVPN sendiri hanya memperingatkan di sini. Bila sertifikat server tidak ditandai untuk keduanya, kesalahan menampilkan nama di dalamnya. Periksa nama itu dengan admin VPN, lalu tambahkan `verify-x509-name NAME name` ke profil (atau minta sertifikat diterbitkan lagi dengan serverAuth).
- Saat server mendorong `auth-token`, komando login dengannya saat key diperbarui, jadi kode sekali pakai tidak ditanyakan lagi. Token tidak pernah dicatat di log.
- Kompresi (`comp-lzo yes`, `compress lz4`) juga ditolak: mengompresi sebelum mengenkripsi membocorkan data (serangan VORACLE). `comp-lzo no` dan `compress stub-v2` tidak masalah.
- Dengan `auth-user-pass` di profil, berikan `--user` dan `--credential`, atau `--mfa` untuk mengetik kata sandi (dengan PIN atau kode sekali pakai, untuk Pritunl) saat `komando vpn KIND start`. Profil OpenVPN biasa yang diekspor dari Pritunl berfungsi.
- Port lokal setiap sesi butuh login yang hanya diketahui komando, jadi user lain di komputer ini tidak bisa memakainya.
- komando membaca `.ovpn` dan menolak apa pun yang bisa dibaca berbeda oleh komando dan OpenVPN (escape backslash, tanda kutip nyasar, baris terlalu panjang, inline tag yang aneh). Profil yang bergantung pada salah satu trik itu ditolak; tulis dalam bentuk biasa.

## AnyConnect dan SSL VPN lainnya

`anyconnect` berjalan di dalam komando. Lalu lintas lewat DTLS (UDP, lebih cepat) bila server menawarkannya, dan kembali ke TLS saat UDP diblokir.

`fortinet`, `globalprotect`, `f5`, dan `pulse` juga punya klien sendiri di komando. `globalprotect` sudah dicoba pada portal dan gateway Prisma Access sungguhan, dengan login browser dan Cloud Authentication Service di bawah. `fortinet`, `f5`, dan `pulse` eksperimental: ditulis menurut protokol vendor, tetapi belum dicoba pada server milik vendor. komando memakai klien ini:

- saat program `openconnect` tidak terinstal, atau
- selalu, saat `KOMANDO_EXPERIMENTAL_VPN` menyebutnya (`KOMANDO_EXPERIMENTAL_VPN=fortinet,pulse`, atau `all`).

Kalau tidak, bila `openconnect` terinstal, komando menjalankannya bersama `ocproxy`. Itu juga membiarkan jaringan komputer ini tidak berubah. Kedua program wajib terinstal; bila salah satu hilang, `vpn KIND start` berhenti dengan `VPN_CLIENT_MISSING` (exit 3) dan menyatakan cara menginstalnya. VPN GlobalProtect tanpa `--user` selalu memakai klien komando sendiri: hanya klien itu yang melakukan login browser di bawah.

### GlobalProtect dengan login browser

Banyak portal GlobalProtect login lewat halaman web: login perusahaan (Microsoft, Okta, Google ...) dengan kode sekali pakai, juga saat portal memakai Cloud Authentication Service milik Palo Alto. Tambahkan VPN seperti itu hanya dengan portalnya, tanpa user dan tanpa kata sandi:

```bash
komando vpn globalprotect add corp --portal vpn.example.com
komando vpn globalprotect start corp
```

`komando vpn KIND start` menanyakan ke portal bagaimana cara loginnya. Untuk login browser, komando membuka jendela Chrome, Edge, Brave, atau Chromium (mana pun yang ada di komputer ini) dengan profil sementara yang kosong: tidak berbagi apa pun dengan browser sendiri dan dihapus sesudahnya. Login di sana, dengan kata sandi dan kode Anda. Jendela menutup sendiri dan VPN tersambung. Perintah berikutnya, dan agen AI, memakai sesi itu; komando tidak pernah mengetikkan kata sandi atau kode ke halaman itu.

- Portal mencantumkan gateway-nya. komando memilih yang diurutkan pertama oleh portal untuk region, dan yang berikutnya bila gateway itu tidak bisa dijangkau.
- Gateway yang tidak menerima login portal punya login sendiri. komando menyatakannya dan menampilkannya di jendela yang sama; apakah kata sandi diketik lagi di sana bergantung pada login perusahaan.
- Untuk login hanya sekali, berikan alamat gateway sendiri sebagai `--portal` (`komando vpn globalprotect edit corp --portal gw1.example.com`): komando lalu melewati portal.
- Tanpa satu pun browser itu, login dibuka di browser sendiri. Halaman terakhir punya link atau tombol yang membuka GlobalProtect: salin alamat link itu (diawali `globalprotectcallback:`) dan tempel ke terminal.

## Detail L2TP/IPsec, IPsec, dan IKEv2

Ketiganya berjalan di dalam komando: IPsec (IKE dan ESP) dan, untuk `l2tp`, L2TP dan PPP adalah kode komando sendiri. ESP selalu lewat UDP (port 4500), jadi tidak butuh hak admin; server wajib mengizinkan UDP 500 dan 4500 serta NAT traversal (hampir semua mengizinkan).

Yang dibutuhkan dari administrator VPN, atau dari pengaturan VPN di komputer tempat VPN itu sudah berfungsi:

| Jenis | Pengaturan | Flag komando |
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

- Tanpa `--credential`, seseorang mengetik kata sandi saat `komando vpn KIND start NAME` (kata sandi dengan kode sekali pakai juga berfungsi).
- `l2tp` login ke PPP dengan MS-CHAPv2, dan memeriksa juga bukti dari server bahwa ia mengetahui kata sandi Anda. Dengan pre-shared key yang dibagi bersama, siapa pun yang mengetahui key itu bisa berpura-pura menjadi server, jadi server yang meminta login lebih lemah diminta MS-CHAPv2 sebagai gantinya: PAP menyerahkan kata sandi Anda sendiri kepada server, dan CHAP-MD5 atau tanpa login tidak membuktikan apa pun tentang server. Server yang bersikeras berhenti dengan kesalahan yang menyatakannya. Tautan tidak pernah aktif sebelum login. Bila server tidak bisa lebih baik dan Anda menerimanya, izinkan login lemah untuk VPN itu saja: `komando vpn l2tp edit office --allow-pap`.
- `ipsec` dengan nama grup (`--id`) login dengan IKEv1 aggressive mode, seperti klien Cisco sendiri. Siapa pun yang melihat login itu bisa menebak kata sandi grup secara offline, dan dengannya berpura-pura menjadi server. Log sesi dan `komando doctor` memperingatkannya; pakai `ikev2` bila server menawarkannya.
- `ikev2` dengan login user memeriksa sertifikat server terhadap CA tepercaya di komputer ini, atau terhadap `--ca`, dan bahwa sertifikat itu dibuat atas nama server (atau `--remote-id`). komando tidak pernah melewati pemeriksaan itu.
- Sesi tetap aktif: komando menjawab pemeriksaan liveness dari server dan melakukan rekey, membuat key baru sendiri sebelum yang lama kedaluwarsa, dan mengetahui saat server menghilang.
- Cipher untuk IKEv1 (`l2tp`, `ipsec`): AES dengan SHA-256 atau SHA-1 dan DH group 14 (2048-bit) atau 19; ESP dengan AES-GCM atau AES-CBC. Server hanya bisa memilih salah satunya, tidak ada yang lebih lemah. 3DES dan DH group 2 dan 5 lemah (penyerang yang berdana besar bisa memecahkannya) dan tidak ditawarkan: server yang menginginkannya berhenti dengan kesalahan yang menyatakannya. Bila admin-nya tidak bisa mengubahnya, izinkan untuk VPN itu saja: `komando vpn l2tp edit office --legacy-crypto`. Cipher itu lalu ditaruh setelah yang kuat, dan log sesi memperingatkan saat server memilih salah satunya. IKEv2: AES-GCM dan AES-CBC dengan SHA-2 atau SHA-1, DH group 14, 19, 20, 31 (dan 2 untuk server lama). DES tunggal dan MD5 tidak pernah dipakai.
- `--legacy-crypto` dan `--allow-pap` membuat login lebih lemah, jadi menyalakan salah satunya butuh jawaban ya dari seseorang: di terminal, komando bertanya dulu; agen AI atau script menambahkan `--yes` setelah seseorang setuju. Nyalakan saat menambah VPN (`komando vpn l2tp add office ... --legacy-crypto`) atau nanti dengan `komando vpn KIND edit`; `--legacy-crypto=false` dan `--allow-pap=false` mematikannya lagi. `komando doctor` mencantumkan setiap VPN yang menyalakan salah satunya.
- Saat sesi berakhir sendiri, `komando vpn wireguard status` menampilkan alasannya di `last_end`.
- Bila server tidak menjawab, jalankan `KOMANDO_IPSEC_DEBUG=1 komando vpn KIND start NAME`: log sesi lalu mencantumkan setiap pesan IKE yang dikirim dan diterima (ukuran dan tipe, tidak pernah key). Hanya mengirim dan tidak ada yang diterima berarti UDP 500 tidak tembus, atau server mengabaikan tawaran komando.

## Batasan

- WireGuard memakai baris `MTU` di file konfigurasinya (1420 bila tidak ada). Dengan VPN yang ditumpuk di dalam satu sama lain, turunkan di sana.
- `fortinet`, `f5`, dan `pulse` eksperimental, dan login PIN atau kode sekali pakai milik Pritunl belum dicoba pada server Pritunl.
- GlobalProtect: gateway Prisma Access di balik load balancer tidak didukung. Gateway seperti itu ditolak dengan kesalahan yang menyebut gateway lain milik portal; tambahkan salah satunya sebagai `--portal` VPN.
- GlobalProtect: laporan perangkat (HIP) yang diminta sebagian perusahaan tidak didukung. VPN yang membutuhkannya tersambung tetapi mungkin tidak meneruskan lalu lintas apa pun.
- `l2tp`: secret tunnel di lapisan L2TP ("L2TP secret" atau "challenge") tidak didukung.
- Pulse/Ivanti: server yang meminta sertifikat klien (EAP-TTLS) atau Host Checker ditolak dengan kesalahan yang jelas. Lalu lintas tetap di TLS; komando tidak memindahkannya ke UDP (ESP).
- VPN `system` mengubah route komputer ini. `vpn KIND start` membandingkan route sebelum dan sesudah, dan memperingatkan bila dua jaringan mengklaim alamat yang sama.

## Pemecahan masalah

| Kode | Artinya | Yang perlu dilakukan |
|------|---------|----------------------|
| `VPN_DOWN` (exit 4) | VPN tidak menjawab | hint bergantung pada jenisnya: sambungkan VPN `system`; jalankan proxy SOCKS (`komando host ssh tunnel start bastion -D 1080`); periksa bahwa proxy HTTP menjawab dan membiarkan port lewat (banyak proxy perusahaan hanya mengizinkan 443); periksa bahwa endpoint WireGuard bisa dijangkau dan key-nya cocok; untuk VPN sesi, sambungkan ulang dengan `komando vpn KIND stop NAME` dan `komando vpn KIND start NAME` |
| `VPN_DOWN` saat `vpn KIND start` pada WireGuard | tidak ada yang menjawab di `--check` lewat tunnel (belum ada handshake) | periksa endpoint dan key (`komando vpn wireguard show office`) |
| `VPN_LOGIN_REQUIRED` (exit 4) | VPN butuh login dari seseorang dan tidak punya sesi | seseorang menjalankan `komando vpn KIND start NAME` |
| `VPN_CLIENT_MISSING` (exit 3) | `openconnect` atau `ocproxy` tidak terinstal | instal program yang disebut pesan |
| `VPN_IN_USE` (exit 8) | `vpn KIND remove` pada VPN yang masih ada di jalur `--via` | ubah jalur `--via` itu dulu |
| `VPN_KEY_IN_USE` (exit 8) | sesi komando lain menjalankan key WireGuard yang sama (home lain, atau yang tidak menjawab) | hentikan dengan perintah `vpn KIND stop` yang disebut hint, atau beri VPN ini key sendiri |
| `VPN_CONFIG` (exit 2) | pengaturan tersimpan atau file konfigurasi salah | perbaiki dengan `komando vpn wireguard add NAME ... --overwrite` |
| `OVPN_UNSUPPORTED` (exit 2) | profil OpenVPN punya opsi yang tidak didukung klien komando | ubah profilnya; pesan menyebut opsinya |
| `SECRET_EXISTS` (exit 8) | secret vault dengan nama VPN itu sudah ada | pilih nama VPN lain, atau pindahkan secret-nya dulu |

`komando vpn KIND stop` pada VPN SOCKS memberi tahu tunnel mana yang dihentikan.
