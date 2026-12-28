# Kode error

Setiap kode kesalahan yang diberikan Komando, dengan exit code-nya, pesan yang ditampilkannya, dan langkah berikutnya yang lazim. `hint` milik kesalahan itu sendiri menyebut apa yang dilakukan dalam kasus Anda. Halaman ini dibuat dari kode (`komando schema` mencantumkan hal yang sama di `error_codes`). [Hasil dan kesalahan](output.md) menjelaskan yang paling umum. Pesan itu adalah kata-kata Komando sendiri, jadi tetap dalam bahasa Inggris.

| Kode | Exit | Pesan | Langkah berikutnya yang lazim |
|------|------|--------------|-------------------------------|
| `APPROVAL_WINDOW_FAILED` | 1 |  | baca pesannya; `komando doctor` memeriksa pengaturan komputer ini |
| `AUDIT_TAMPERED` | 1 | the audit log chain is broken at line … | simpan salinan file dan cari tahu siapa yang mengubahnya; Komando terus menambahkan record setelahnya |
| `AUDIT_UNAVAILABLE` | 1 | the audit log cannot be written (…), so the key's command does not run | perbaiki izin file atau folder (`komando doctor` memeriksanya) |
| `AUTH_FAILED` | 4 | … has no user or password for WinRM | WinRM login dengan user dan kata sandi: `komando host winrm edit … --ask-password` (dan user di alamat, misalnya winrm://Administrator@HOST) |
| `AWS_FAILED` | 4 | AWS profile …: … | periksa profil di ~/.aws/config |
| `AWS_LOGIN_REQUIRED` | 4 | AWS profile …: … | seseorang menjalankan `komando login aws --profile …` sekali, lalu jalankan lagi |
| `AWS_PROFILE_NOT_FOUND` | 3 | there is no AWS profile … | tambahkan profil ke ~/.aws/config (atau perbaiki --option aws_profile) |
| `AZURE_FAILED` | 4 | …: … | periksa bahwa komputer ini menjangkau login.microsoftonline.com |
| `AZURE_LOGIN_REQUIRED` | 4 | …: … | atur AZURE_TENANT_ID, AZURE_CLIENT_ID, dan AZURE_CLIENT_SECRET untuk service principal, jalankan Komando di Azure dengan managed identity, atau seseorang menjalankan `az login` |
| `BAD_CA` | 2 | registry CA …: … | simpan sertifikat CA registry (PEM) dengan `komando credential token add NAME < ca.crt` |
| `BAD_FILE` | 2 | not a backup komando can read: … | beri backup yang bisa dibaca Komando: teks SQL biasa atau arsip custom pg_dump (-Fc) |
| `BAD_RELEASE` | 1 | … is … bytes, more than komando accepts; nothing was changed | laporkan di …/issues |
| `BAD_SECRET` | 2 | the password for … contains a line break | simpan kata sandi lagi tanpa jeda baris (`komando credential password add NAME`) |
| `BUCKET_NOT_FOUND` | 3 | container does not exist | periksa nama container di URL conn (`komando storage azblob show NAME`) |
| `BUILTIN_RULE` | 2 | … is a built-in rule and cannot be removed | aturan bawaan tidak bisa dihapus; matikan dengan `komando policy edit RULE --off` |
| `CACHE_AUTH` | 4 | memcached refused the login: … | periksa user di URL dan referensi kata sandi (`komando cache memcached show NAME`) |
| `CACHE_CONNECT` | 4 | cannot connect to …: … | sertifikat server tidak bisa diperiksa dengan CA komputer ini: berikan CA yang menandatanganinya dengan ?ca=credential:NAME (`komando credential token add NAME < ca.pem`), atau jangkau server --via server SSH dengan skema polos (redis://, memcached://) (`komando cache PROVIDER edit TARGET --via HOST --url ...`) |
| `CACHE_ERROR` | 5 | this memcached cannot list keys: … | jalankan memcached dengan LRU crawler menyala (bawaan sejak 1.5); `komando cache memcached raw NAME -- get KEY` bekerja tanpanya |
| `CACHE_KEY_NOT_FOUND` | 3 | no cache key named … | daftar key dengan `komando cache redis key list NAME --pattern 'pattern*'` |
| `CANCELLED` | 1 | interrupted | berhenti sebelum selesai (Ctrl-C atau sinyal); periksa apa yang tertinggal, lalu jalankan lagi |
| `CASE_NAME_CONFLICT` | 8 | … holds … and …, names that differ only by case, accent spelling or a dot or space at the end of a part; … does not tell them apart, so one would replace the o… | ganti nama salah satunya di sumber, atau lewati salah satunya dengan --exclude, lalu jalankan `komando copy SOURCE DESTINATION --sync --dry-run` lagi |
| `CA_EXISTS` | 8 | server CA … already exists | pilih nama lain, atau jalankan `komando credential certificate remove …` dulu |
| `CA_HOSTS_INVALID` | 2 | a server CA needs the server names it may vouch for | jalankan `komando credential certificate add NAME --key FILE --hosts '*.corp.example'`, dengan domain yang boleh dijamin CA itu |
| `CA_NOT_FOUND` | 3 | no server CA named … | lihat CA dengan `komando credential certificate list` |
| `CHECKSUM_MISMATCH` | 1 | … does not match checksums.txt of its release; nothing was changed | jalankan lagi, dan laporkan di …/issues bila terjadi lagi |
| `CHMOD_FAILED` | 5 | cannot set mode … on …: …; the file was not changed | server SFTP ini tidak mengizinkan pengaturan mode file, dan file barunya lebih terbuka daripada yang diminta; bila server punya shell dan sudo, coba lagi dengan --sudo |
| `CODE_WRONG` | 2 | that code does not match; nothing was changed | periksa jam ponsel dan jalankan lagi |
| `COMMAND_FAILED` | 5 | exit code … | baca output kesalahan (stderr) untuk alasannya |
| `COMMAND_NOT_FOUND` | 3 | no command … | jalankan `komando --help` untuk daftar grup, atau `komando schema --compact cluster` untuk perintah satu grup |
| `COMPOSE_COPY_FAILED` | 1 | komando cannot write its copy of the compose files on …: … | periksa bahwa folder home bisa ditulis dan punya ruang kosong: `komando host ssh exec TARGET --read-only -- df -h ~` |
| `CONFIRM_REQUIRED` | 6 | deleting group … takes … entries out of it | periksa dengan --dry-run, tanyakan kepada pengguna; setelah mereka setuju, jalankan lagi dengan --yes (Komando lalu bertanya kepada mereka di jendela di layar mereka) |
| `CONNECTION_LOST` | 4 | the connection to … was lost before the command started…; it did not run | periksa tautan dengan `komando test …`, lalu jalankan lagi |
| `CONNECTION_REFUSED` | 4 | the server refused the connection: nothing listens on that port | periksa bahwa sshd berjalan di server dan mendengarkan port ini: `komando host ssh show …` |
| `CONNECT_TIMEOUT` | 7 | connecting to … timed out | firewall menjatuhkan koneksi, atau server bersifat privat: periksa alamat dengan `komando host ssh show …`, jangkau lewat bastion atau VPN (`komando host ssh edit … --via NAME`), atau naikkan --connect-timeout pada tautan yang lambat |
| `CONN_EXISTS` | 8 | … … already exists | pakai `komando …` atau beri --overwrite untuk menggantinya |
| `CONN_UNREACHABLE` | 4 | cannot reach …: … | periksa alamat dan port dengan `komando test …`; bila hanya terjangkau dari sebuah server, set --via SERVER dengan `…` |
| `CONSUMER_GROUP_NOT_FOUND` | 3 | no consumer group named … | daftar consumer group dengan `komando queue kafka consumer list NAME` |
| `CONSUMER_NOT_FOUND` | 3 | no consumer named … | daftar consumer dengan `komando queue nats consumer list NAME`; tulis namanya sebagai STREAM/CONSUMER |
| `CREDENTIAL_EXISTS` | 8 | a … credential already has this name | pilih nama lain: key, kata sandi, dan token berbagi satu daftar nama (`komando credential list`) |
| `CREDENTIAL_IN_USE` | 8 | …: changing … would change credential …, which these entries use: …; nothing was changed | beri entri ini credential sendiri: `komando credential password add NAME`, lalu beri --credential NAME |
| `DB_AUTH` | 4 | bigquery: the stored key is not a service account key: … | --credential pada conn bigquery berisi key service account (file JSON dari konsol), atau hilangkan untuk memakai login gcloud |
| `DB_BYTES_LIMIT` | 6 | the query would read …, more than --max-bytes …, so it did not run | BigQuery menagih menurut byte yang dibaca sebuah query: pilih lebih sedikit kolom, filter pada kolom partisi atau cluster, atau, bila biaya itu memang dimaksudkan (tanyakan kepada pengguna), naikkan --max-bytes |
| `DB_CONNECT` | 4 | cannot open …: … | periksa path file di URL conn (`komando database PROVIDER show NAME`) |
| `DB_ERROR` | 5 | … (SQLSTATE …) | perbaiki SQL-nya; baca kolom tabel dari katalog dengan `komando database KIND query NAME` |
| `DB_NOT_FOUND` | 3 | … failed on … (exit …): … | periksa nama database di ujung URL conn (`komando …`) |
| `DB_PRIVILEGE` | 5 | … (error …) | user milik conn tidak punya hak ini; minta admin memberikannya, atau pakai conn dengan user admin |
| `DB_USER_EXISTS` | 8 | user … already exists | atur kata sandinya dengan `komando …` |
| `DB_USER_NOT_FOUND` | 3 | no database user named … | buat dengan `komando …` |
| `DECLINED` | 6 | not run: Allow once was clicked, but Touch ID, the Apple Watch or the Mac password did not confirm it; nothing was changed | jalankan lagi untuk ditanya lagi |
| `DELETE_FAILED` | 1 | cannot delete …: … | periksa izin file |
| `DELIVERY_LIMIT_NEAR` | 8 | subscription … moves a message to its dead-letter topic after … deliveries, and peek would count as one | jangan peek subscription ini: setiap pengiriman dihitung, dan pesan yang terkirim terlalu sering masuk ke dead-letter topic. Peek subscription dari dead-letter topic, atau naikkan maxDeliveryAttempts |
| `DEPLOY_FAILED` | 5 | …: …; komando writes through no link, so nothing was written | jadikan ~/.ssh dan file key-nya file dan folder biasa di server, lalu jalankan `komando credential key install` lagi |
| `DNS_ERROR` | 4 | the server's name does not resolve on this computer | nama itu tidak bisa diselesaikan di sini: periksa dengan `komando host ssh show …` dan perbaiki dengan `komando host ssh edit … --address ADDRESS`; nama yang hanya diselesaikan sebuah VPN butuh --via VPN itu |
| `DOCKER_ERROR` | 5 | docker on the server answered with an error | periksa bahwa Docker berjalan di sana: `komando host ssh exec TARGET --read-only -- docker info` |
| `DOCKER_MISSING` | 3 | docker not found | instal Docker di server, atau pilih server lain |
| `DOCKER_OBJECT_NOT_FOUND` | 3 |  | lihat yang ada dengan `komando host ssh exec TARGET --read-only -- docker ps -a` atau `komando cluster swarm raw NAME -- service ls` |
| `DOCKER_PERMISSION` | 5 | the login user may not use docker on the server | jalankan sebagai root dengan `komando host ssh exec TARGET --sudo -- docker ...`, atau tanyakan kepada seseorang apakah user ini perlu akses docker |
| `DOCTOR_FAILED` | 1 | some checks failed | perbaiki pemeriksaan yang ditandai ✗ (ok: false di -o json), lalu jalankan `komando doctor` lagi |
| `DRY_RUN_UNSUPPORTED` | 2 | this change cannot be previewed; run it without --dry-run to make it | jalankan lagi tanpa --dry-run untuk membuat perubahannya |
| `DUMP_FAILED` | 5 | the backup stopped before the end; no partial file is left | periksa conn dengan `komando test …`; dengan --run-on HOST, pg_dump atau mysqldump di server itu yang dijalankan |
| `DUMP_UNSUPPORTED` | 2 | komando's own dump cannot write an object (the message names it) | jalankan pg_dump di server yang punya dan bisa menjangkau database (--run-on HOST), atau dump tabel lain dengan --table |
| `EMPTY_FOLDER_CONFIRM_REQUIRED` | 6 | … lists no files in …, so --delete would remove … there in …; nothing was deleted | lihat apa yang akan hilang dengan `komando copy SOURCE DESTINATION --sync --delete --dry-run`, tanyakan kepada pengguna; setelah setuju, jalankan lagi dengan --allow-dangerous (Komando lalu menanyakannya di jendela di layar mereka) |
| `ENCODED_SECRET_INVALID` | 2 | the script or command holds a private key; komando does not send one this way | taruh key di vault dan berikan lewat credential run: `komando credential token add NAME < key`, lalu `komando credential run --env KEY=credential:NAME -- …`; untuk mencari key, kutip hanya 'PRIVATE KEY-----', bukan seluruh baris BEGIN |
| `ERROR` | 1 | an error with no more specific code (read the message) | baca pesannya; `komando doctor` memeriksa pengaturan komputer ini |
| `FAR_OWN_ADDRESS_DENIED` | 5 | the proxy does not connect a client to the far end's own addresses (loopback, its own link, unspecified) | layanan milik far end dijangkau lewat forward yang Anda simpan: `komando host ssh tunnel start TARGET -L PORT:127.0.0.1:PORT` |
| `FILE_CHANGED` | 8 | … …; nothing was added | jalankan perintah yang sama lagi (`komando copy SOURCE DESTINATION --continue`): Komando membaca panjang file lagi |
| `FILE_ERROR` | 1 | a file on this computer cannot be read or written | periksa bahwa foldernya ada dan bisa ditulis |
| `FILE_EXISTS` | 8 | … already exists on this computer | pilih DESTINATION lain, hapus file-nya, atau beri --overwrite |
| `FILE_NOT_FOUND` | 3 | identity file …: … | beri path file private key, atau daftarkan dengan `komando credential key add NAME FILE` dan pakai --key |
| `FILE_TOO_LARGE` | 8 | …:… is more than …; komando holds a copy from a pod in memory, and stopped | salin bagian yang lebih kecil, atau kemas lebih kecil dulu di pod: `komando cluster kubernetes raw NAME --write -- exec POD -- gzip PATH` |
| `FOLDER_NOT_FOUND` | 3 | no folder named … | tambahkan -p/--parents untuk membuatnya |
| `GATE_BINARY_INVALID` | 2 | the server's komando could be replaced by the paired user (owner, mode or place), so no gate line is written | perbaiki di server seperti kata pesannya, lalu jalankan `komando credential key install` lagi |
| `GATE_UNSUPPORTED` | 2 | komando on the server has no server mode (ssh-gate --here) | perbaiki di server seperti kata pesannya, lalu jalankan `komando credential key install` lagi |
| `GCP_LOGIN_REQUIRED` | 4 | …: … | seseorang menjalankan `gcloud auth application-default login` lagi, atau atur GOOGLE_APPLICATION_CREDENTIALS ke file key service account; di Google Cloud, service account milik mesin yang dipakai |
| `GROUP_EXISTS` | 8 | group … exists | pilih nama lain; untuk menggabungkan keduanya, jalankan `komando group create … @…` lalu `komando group remove …` |
| `GROUP_NOT_FOUND` | 3 | no group named … | jalankan `komando group list` untuk melihat grup |
| `GUARD_PATH_MISSING` | 3 | komando cannot tell where its own program is, so it writes no guard hook | jalankan Komando dengan path lengkapnya, seperti `/usr/local/bin/komando agent skill install`; tanpa guard: `komando agent skill install --no-guard` |
| `HELM_RELEASE_NOT_FOUND` | 3 | no Helm release named … in namespace … | lihat release dengan `komando snippet exec helm-list TARGET`, dan sebut namespace dengan --var namespace=NAME |
| `HELM_REVISION_NOT_FOUND` | 3 | … has no revision … | lihat revisi dengan `komando snippet exec helm-release TARGET --var release=NAME` |
| `HIDDEN_VALUE` | 2 | stdin holds a value komando hid ([hidden] or [credential:NAME]); uploading it would destroy the real value | ubah hanya baris yang Anda perlukan di server dengan `komando host ssh exec`, dan jangan pernah mengirim [hidden] kembali; secret dimasukkan ke file oleh seseorang |
| `HOSTKEY_MISMATCH` | 4 | host key for … changed: the server was rebuilt, or someone is intercepting the connection | kemungkinan man-in-the-middle: laporkan kepada pengguna dan jangan percayai ulang key sendiri; setelah mereka memeriksa sidik jari baru lewat jalur lain, mereka bisa menjalankan `komando host ssh trust … --reset` |
| `HOSTKEY_REVOKED` | 4 | … shows the revoked host key …; nothing was sent | key ini ada di daftar host key yang dicabut Komando: anggap server telah diretas, beri tahu pemiliknya, dan jangan percayai ulang dengan `komando host ssh trust` |
| `HOSTKEY_UNKNOWN` | 4 | host key for … is not trusted yet (host keys are strict) | bandingkan sidik jari dengan yang dilihat pemilik server, lalu jalankan `komando host ssh trust …` (agen AI bertanya kepada pengguna: pin-nya butuh persetujuan mereka) |
| `HOSTKEY_UNREADABLE` | 4 | the pinned host key for … cannot be read | seseorang memeriksa key server dan menjalankan `komando host ssh trust` untuknya di terminalnya sendiri |
| `HOST_EXISTS` | 8 | … … already exists | pakai `komando …` atau beri --overwrite untuk menggantinya |
| `HOST_IN_USE` | 8 | server … is on the --via path of … | ubah mereka dulu: … (atau --via LAIN), atau hapus mereka dalam perintah yang sama |
| `IMAGE_TAG_NOT_FOUND` | 3 | … not found; the repository has no tags | daftar repositori dengan `komando registry oci image list NAME` |
| `IMPORT_INCOMPLETE` | 1 | … not imported (see skipped) | perbaiki di sumbernya dan impor lagi: sisanya sudah masuk, dan mengimpor lagi melewatinya |
| `INSECURE_PROTOCOL` | 2 | …:// crosses the network to … without TLS, so the password and the data travel unencrypted | pakai bentuk TLS dari URL bila server punya TLS (rediss://, memcacheds://, amqps://, nats tls://, kafka tls=true, endpoint https://, ftps://, webdavs://), atau jangkau --via server SSH (`--via HOST`); kalau tidak, tambahkan ?insecure=1 untuk menerima bahwa login dan data berjalan tanpa enkripsi |
| `IS_A_DIRECTORY` | 2 | …:… is a folder, not a file | salin folder dan seluruh isinya dengan -r: `komando copy -r … …` |
| `IS_A_SYMLINK` | 8 | … is, or leads through, a link made by another user than root, or one that leads into a folder root does not own: as root, komando does not follow it | lihat ke mana link itu menuju (`komando host ssh exec TARGET --read-only -- stat PATH`), lalu tulis file itu lewat path-nya sendiri, atau tulis tanpa --sudo |
| `JOURNAL_PERMISSION` | 5 | this user may not read the system journal | baca sebagai root dengan `komando host ssh exec TARGET --sudo -- journalctl -u UNIT`, atau tanyakan kepada seseorang apakah user ini boleh membaca seluruh journal |
| `K8S_CONFLICT` | 8 | the object changed or exists already (the cluster's words follow) | objek berubah sementara itu atau sudah ada: lihat dengan `komando cluster kubernetes raw NAME -- get TYPE/NAME -o yaml`, lalu jalankan lagi |
| `K8S_CONTAINER_NOT_FOUND` | 3 |  | lihat container pod dengan `komando cluster kubernetes raw NAME -- describe pod NAME` |
| `K8S_ERROR` | 5 | the Kubernetes API answered with an error (its words follow) | baca kata-kata cluster; `komando cluster kubernetes raw NAME -- get events` menunjukkan yang baru saja salah |
| `K8S_FORBIDDEN` | 4 | listing Helm releases: … | Helm menyimpan release sebagai Secret: user kubeconfig perlu membuat daftar secret di namespace (sebut dengan --var namespace=NAME) |
| `K8S_INVALID` | 2 | the cluster refused the request as written (its words follow) | cluster menolaknya sebagaimana ditulis: periksa label selector (-l) atau YAML objek |
| `K8S_NOT_FOUND` | 3 |  | lihat yang ada dengan `komando cluster kubernetes raw NAME -- get pods` (atau deployments, services ...) |
| `K8S_POD_NOT_FOUND` | 3 | … has no running pod | periksa dengan `komando cluster kubernetes raw NAME -- get pods` |
| `KEYCHAIN_FAILED` | 5 | …; the vault still uses store.key, nothing was lost | seseorang membuka kunci keychain (agen AI bertanya kepada pengguna), lalu jalankan lagi; di Linux butuh secret-tool dan keyring |
| `KEYCHAIN_SLOW` | 1 | nothing was changed: the keychain did not answer in time, so komando could not check that … is the newest copy | jalankan lagi sebentar lagi; bila terus terjadi, jalankan `komando doctor` |
| `KEYCHAIN_TAKEN` | 8 | …; the vault still uses store.key, nothing was lost | kembalikan vault yang dipindahkan, atau setelah tidak ada vault yang butuh kunci itu, seseorang menghapus item keychain (agen AI bertanya kepada pengguna), lalu jalankan lagi |
| `KEYSCAN_FAILED` | 4 | cannot fetch host key from …: … | periksa alamat dan port dengan `komando host ssh show …` |
| `KEY_EXISTS` | 8 | key … already exists | pilih nama lain, atau jalankan `komando credential key remove …` dulu |
| `KEY_FAILED` | 1 | could not read key …: …; nothing was written | periksa key dengan `komando credential key show …`, atau hilangkan --with-keys |
| `KEY_INVALID` | 2 | cannot parse …: … | beri file private key OpenSSH atau PEM |
| `KEY_IN_USE` | 8 | server … still uses this key | beri server key lain dulu: `komando host ssh edit … --key OTHER` |
| `KEY_LINE_CONFLICT` | 8 | …: the key is there already in another line, which sshd would use first; nothing was written | hapus baris lama untuk key ini dari ~/.ssh/authorized_keys milik … di server, lalu jalankan `komando credential key install` lagi |
| `KEY_PASSPHRASE_REQUIRED` | 2 | key … is encrypted and … | muat key ke ssh-agent dengan `ssh-add PATH`, atau simpan passphrase-nya dengan `komando credential password add NAME` (hint memberi perintah lengkapnya) |
| `KEY_UNREADABLE` | 4 | cannot read key …: … | periksa path key (`komando credential key list` menampilkan key yang dikenal Komando) |
| `KEY_USER_INVALID` | 2 | the user is root (uid 0) or is not on the server, so no device key is written for it | sebut user selain root: perbaiki di server seperti kata pesannya, lalu jalankan `komando credential key install` lagi |
| `KIND_UNSUPPORTED` | 2 | …: kind … has no type | pilih jenis yang dikenal Komando: `komando --help` mencantumkan tipenya, dan --help tiap tipe mencantumkan providernya |
| `KOMANDO_MISSING` | 3 | komando is not installed on the server, so no gate line can run it | perbaiki di server seperti kata pesannya, lalu jalankan `komando credential key install` lagi |
| `KUBECONFIG` | 2 | conn …: … | impor lagi dengan `komando import kubeconfig` |
| `LOGIN_FAILED` | 4 | the login to … ended early (…) | seseorang membaca seluruh log di … |
| `MIXED_OS` | 2 | the target picks Windows servers (…) and other servers (…) | satu perintah ditulis untuk satu shell: jalankan dua kali, sekali dengan TARGET,os:windows (PowerShell) dan sekali dengan TARGET,!os:windows (sh) |
| `MOVE_FAILED` | 5 | the copy on the server (…) ended badly: …; … was kept | jalankan lagi: `komando storage s3 object move NAME … …` |
| `NAME_TAKEN` | 8 | the rename clashes: …; nothing was renamed | pilih nama lain, atau ganti nama atau hapus yang menghalangi dulu |
| `NEEDS_PERSON` | 6 | setting up the approval code shows its secret, so only a person at a terminal can do it | seseorang menjalankan `komando config approval-code` di terminalnya sendiri |
| `NEEDS_TERMINAL` | 2 | cluster kubernetes shell needs a person at a terminal | agen dan skrip memakai `komando cluster kubernetes exec` |
| `NOT_A_FOLDER` | 8 | … is a file, not a folder | sync bekerja pada folder; untuk satu file pakai `komando copy` tanpa --sync |
| `NOT_SUPPORTED` | 2 | … waits for data that keeps coming, so cache run would never return | cache run mengirim satu perintah dan mencetak satu balasannya; hilangkan BLOCK dari XREAD, dan pakai redis-cli untuk MONITOR atau SUBSCRIBE |
| `NOT_TEXT` | 2 | … is not text | salin ke komputer ini dengan `komando copy SOURCE DESTINATION` |
| `NOT_WRITABLE` | 8 | cannot replace …: …: …; nothing was changed | buat … bisa ditulis, atau instal Komando di folder lain dengan baris instal (KOMANDO_INSTALL_DIR=DIR) |
| `NO_AUTH` | 4 | no authentication method available for …: it has no key or password, and … | jalankan ssh-agent, lalu jalankan … |
| `NO_FOLDER` | 1 | cannot find the folder: … | atur HOME, atau jalankan dari folder proyek |
| `NO_JOURNAL` | 3 | journald has no log files on this server | service mungkin mencatat log ke file: baca dengan `komando host ssh exec TARGET -- tail -n 200 /var/log/...` |
| `NO_MATCHING_TARGETS` | 3 | target … picked no …, only: … | periksa namanya; `komando list` menampilkan server, conn, dan VPN yang dikenal Komando |
| `NO_PACKAGE_MANAGER` | 3 | no supported package manager on this server | Komando mengenal apt, dnf, yum, apk, zypper, dan pacman |
| `NO_PASSPHRASE` | 2 | the vault has no passphrase to take away | vault sudah menyimpan kuncinya di store.key atau keychain OS; hint menyebut yang mana |
| `NO_PUBLIC_KEY` | 2 | komando does not have the public key of … | taruh ….pub di samping key, lalu `komando credential key remove …` dan tambahkan lagi |
| `NO_SYSTEMD` | 3 | systemd is not running on this server | server ini berjalan tanpa systemd (container?); baca log dengan `komando host ssh exec TARGET -- tail -n 200 /var/log/...` atau snippet docker-logs |
| `NO_TUNNEL_NEEDED` | 2 | … has no --via, so it is reachable without a tunnel | sambungkan ke … secara langsung |
| `NO_USER_MANAGER` | 3 | the login user has no systemd user manager running on this server | manager systemd user login hanya berjalan selama mereka login, kecuali lingering menyala: seseorang dengan sudo menjalankan `komando host ssh exec TARGET --sudo -- loginctl enable-linger USER` |
| `OBJECT_NOT_FOUND` | 3 | … not found | daftar file dengan `komando storage s3 object list NAME [PREFIX]` |
| `OPEN_BIND` | 6 | the tunnel would listen on … of …, open to its network (the default 127.0.0.1 keeps it to that computer) | periksa dengan --dry-run, tanyakan kepada pengguna; setelah mereka setuju, jalankan lagi dengan --yes (Komando lalu bertanya kepada mereka di jendela di layar mereka) |
| `OPTION_LIKE_VAR` | 2 | the value of … may not start with '-' (… would be read as an option) | untuk path yang diawali -, tulis ./… |
| `OUTPUT_TRUNCATED` | 1 | the rows are more than the output size cap (--max-output) allows; nothing was printed | naikkan --max-output (byte, misalnya --max-output 104857600), atau persempit SQL dengan WHERE atau LIMIT; seluruh database disalin dengan `komando database … backup …` |
| `OVPN_UNSUPPORTED` | 2 | the OpenVPN profile has an option komando's own client does not support (the message names it) | ubah profilnya, atau laporkan opsi yang dibutuhkan di …/issues |
| `OWN_ADDRESS_DENIED` | 5 | the proxy does not connect to this computer's own addresses, and … is one | jangkau layanan di komputer ini secara langsung, bukan lewat proxy VPN; `komando vpn --help` mencantumkan jenis VPN |
| `PARTIAL_FAILURE` | 1 | some targets failed and some worked (see each result) | hasil tiap server punya exit code dan output kesalahannya sendiri (data.results di -o json) |
| `PARTIAL_TRANSFER` | 5 | … could not be copied; the other files were copied | perbaiki yang tercantum (izin?) dan jalankan lagi |
| `PARTITION_NOT_FOUND` | 3 | topic … has no partition … (it has …) | partisi bernomor mulai dari 0; lihat dengan `komando queue kafka topic show NAME …` |
| `PASSPHRASE_MISMATCH` | 2 | the two passphrases you typed differ; nothing was changed | jalankan lagi |
| `PATH_NOT_FOUND` | 3 | … does not exist; nothing was changed | periksa path sumber |
| `PERMISSION_DENIED` | 5 | …: access denied | login sebagai user yang punya haknya (Windows tidak punya sudo) |
| `PHONE_KEY_INVALID` | 2 | the key does not match the key check the phone shows; nothing was written | periksa bahwa file kunci berasal dari ponsel, lalu jalankan `komando export --for-phone --to FILE` lagi dan ketik key check yang ditampilkannya |
| `PKG_FAILED` | 5 | … failed (exit …) | baca output kesalahan (stderr) untuk pesan dari package manager |
| `POLICY_BLOCKED` | 6 | the command matches destructive rules [rm-rf]: deletes files recursively | periksa dengan --dry-run, tanyakan kepada pengguna; setelah mereka setuju, jalankan lagi dengan --allow-dangerous (Komando lalu bertanya kepada mereka di jendela di layar mereka) |
| `POLICY_MAC_FAILED` | 1 | …: …, so komando does not run (the safety rows no longer match their policy MAC) | sesuatu selain Komando mengubah perlindungan, aturan, pengaturan, atau host key yang dipin; seseorang mencari tahu apa, lalu me-restore folder Komando dari backup yang dibuat sebelumnya (`komando doctor` lalu menyebut apakah salinan itu lebih lama daripada yang diingat keychain) |
| `PORT_IN_USE` | 8 | cannot listen on 127.0.0.1:…: … | pilih port LOCAL lain (`komando host ssh tunnel list` menampilkan port yang dipegang Komando) |
| `POWERSHELL_FAILED` | 5 | the login check in PowerShell failed on … (exit …): … | Komando menjalankan setiap perintah di Windows dalam Windows PowerShell (powershell.exe): periksa bahwa ada di PATH user yang dipakai login, dan baca pesannya |
| `PREPARE_FAILED` | 1 | komando did not prepare … for this line, so it runs nothing | jalankan `komando doctor` untuk memeriksa pengaturan komputer ini, lalu laporkan bug Komando ini di https://github.com/sgnd/komando/issues |
| `PROTECTED_TARGET` | 6 | a change action on protected conn …: … | periksa dengan --dry-run, tanyakan kepada pengguna; setelah mereka setuju, jalankan lagi dengan --yes (Komando lalu bertanya kepada mereka di jendela di layar mereka) |
| `PROXY_FAILED` | 4 | proxy command for …: … | periksa bahwa program di --proxy-command sudah terinstal |
| `PROXY_NOT_FIRST` | 2 | … has a proxy command but is reached through another hop | proxy command hanya bisa memulai sebuah jalur; taruh server itu pertama di --via |
| `QUEUE_AUTH` | 4 | the brokers refused the login: … | periksa user di URL, opsi sasl=, dan referensi kata sandi (`komando queue kafka show NAME`) |
| `QUEUE_CONNECT` | 4 | cannot connect to …: … | jalankan `komando test TARGET` untuk memeriksa keterjangkauan, atau jangkau server --via server SSH yang bisa |
| `QUEUE_DENIED` | 5 | the server refused the vhost …: … | periksa vhost di path URL (%2F adalah vhost default "/") dan bahwa user punya izin di sana |
| `QUEUE_ERROR` | 5 | …: could not give back the messages peek pulled: …; nothing is lost | Pub/Sub memberikan lagi pesan itu setelah ack deadline subscription lewat |
| `QUEUE_EXISTS` | 8 | queue … already exists | pilih nama lain, atau lihat dengan `komando queue rabbitmq topic show NAME …` |
| `QUEUE_NOT_FOUND` | 3 | no queue named … | daftar queue dengan `komando queue rabbitmq topic list NAME` (butuh ?management=PORT di URL conn); vhost adalah path URL |
| `READ_FAILED` | 5 | cannot read …: … | periksa path-nya dengan `komando host ssh exec … --read-only -- Get-Item PATH` |
| `READ_ONLY_VIOLATION` | 6 | --read-only, but the command is not known to only read (…) | --read-only hanya menjalankan yang diketahui Komando hanya membaca: untuk keadaan server pakai exec --read-only dengan perintah baca; selain itu beri tahu pengguna apa yang dilakukan perintah itu, lalu jalankan tanpa --read-only (server terlindungi juga butuh --yes) |
| `REFERENCE_UNSUPPORTED` | 2 | … uses the old reference spelling, which komando no longer reads | tulis …: Komando membaca rujukan hanya sebagai credential:NAME; `komando credential list` menyebut credential yang tersimpan |
| `REGISTRY_AUTH` | 4 | the registry refused to list its repositories: … | login boleh membaca image tetapi tidak membuat daftar semua repositori: sebut satu dengan `komando registry oci image list NAME REPO`; selain itu periksa user di URL conn dan --credential-nya |
| `REGISTRY_ERROR` | 5 | the registry did not say the image's digest | jalankan lagi; bila terus gagal, registry mungkin tidak mendukung format image ini |
| `REGISTRY_RATE_LIMIT` | 5 | the registry turned the request down: too many requests (Docker Hub's pull limit) | registry membatasi jumlah permintaan yang diterimanya (Docker Hub: pull per 6 jam, lebih sedikit tanpa login); tunggu dan jalankan lagi |
| `REGISTRY_STORAGE_DENIED` | 5 | the registry sends a layer on to storage over plain http, which komando does not follow: … | sajikan storage itu lewat https, atau biarkan registry menyajikan layer-nya sendiri (registry:2: storage.redirect.disable: true; Harbor: storage_service.redirect.disable); lalu periksa dengan `komando registry oci image show NAME IMAGE` |
| `REGISTRY_TLS` | 4 | the registry's TLS certificate is for another name: … | pakai nama host yang dituju sertifikat di URL conn; dengan --via, server di jalur yang mencari nama itu (/etc/hosts miliknya berlaku) |
| `REGISTRY_UNSUPPORTED` | 5 | … has no list of every repository | sebut repositorinya: `komando registry oci image list NAME REPO` (di Docker Hub, nginx berarti library/nginx) |
| `RELEASE_SIGNATURE_INVALID` | 2 | komando … is not signed with the komando project's key; nothing was changed | jangan instal dengan cara lain, mungkin ada yang mengganti file rilis: laporkan secara privat di …/security, dan periksa lagi nanti dengan `komando update --dry-run` |
| `RELEASE_SIGNATURE_NOT_FOUND` | 3 | komando … has no signature, so komando cannot tell it comes from the komando project; nothing was changed | rilis sampai … tidak bertanda tangan: untuk tetap kembali ke salah satunya, pakai baris instal dengan KOMANDO_VERSION=… (…#install); untuk tetap di rilis bertanda tangan, jalankan `komando update` |
| `REMOTE_ERROR` | 1 | an error from outside komando with no more specific code (its words follow) | jalankan lagi dengan -o json untuk detailnya; `komando doctor` memeriksa pengaturan komputer ini |
| `REMOTE_WRITE_FAILED` | 5 | cannot write …: …; the file was not changed | periksa bahwa user boleh menulis ke folder dan disk punya ruang kosong: `komando host ssh exec TARGET --read-only -- Get-PSDrive` |
| `RENAME_FAILED` | 1 | the vault cannot rename the VPN's secrets: …; nothing was renamed | periksa bahwa vault terbuka (`komando credential list`, KOMANDO_VAULT_PASS) |
| `REPOSITORY_NOT_FOUND` | 3 | no repository named … | daftar repositori dengan `komando registry oci image list NAME` |
| `RESERVED_SECRET` | 2 | secret … belongs to komando's approval code | seseorang mengelolanya dengan `komando config approval-code` |
| `RESTORE_FAILED` | 5 | the restore stopped at a line: PostgreSQL changed nothing (one transaction), MySQL kept the statements before it | perbaiki filenya, lalu restore lagi: `komando database … restore … --from …` |
| `RESTORE_SPACE_MISSING` | 3 | not enough free space for the restore's copy; nothing was sent to the database | kosongkan … byte di … (Komando memeriksa salinan privat backup di sana sebelum database disentuh), lalu restore lagi: `komando database KIND restore NAME --from …` |
| `RESTORE_UNSUPPORTED` | 2 | line … switches to another database: … | file berpindah database (pg_dump --create atau pg_dumpall); dump satu database tanpa --create dan restore ke conn ini |
| `RESUME_CONFLICT` | 8 | … does not match the source after the copy (sha256 …, the source …); it was left as it is | salin seluruh file lagi tanpa --continue (unduhan menimpa file di sini hanya dengan --overwrite): `komando copy SOURCE DESTINATION` |
| `RESUME_UNSUPPORTED` | 2 | … cannot be continued: this kind of storage (S3, Google Cloud Storage, Azure Blob, WebDAV) stores a file whole and cannot add to one; nothing was changed | jalankan lagi tanpa --continue untuk menyalin seluruh file: `komando copy SOURCE DESTINATION` |
| `REVEAL_NEEDS_PERSON` | 6 | --reveal needs the user's yes | nilai tetap [hidden] di dry run; jalankan tanpa --dry-run untuk bertanya kepada pengguna di jendela di layar mereka |
| `REVEAL_NEEDS_TERMINAL` | 6 | --reveal only works for a person at a terminal | minta seseorang menjalankan `komando … … --reveal` di terminal; untuk memakai secret dalam perintah, rujuk (credential:…) saja |
| `REVISION_NOT_FOUND` | 3 | no earlier revision to go back to | lihat revisi dengan `komando cluster kubernetes raw NAME -- rollout history TYPE/NAME` |
| `REVOKE_FAILED` | 5 | the key could not be removed from a server's authorized_keys | jalankan lagi; untuk melihat file: `komando host ssh exec TARGET --read-only -- 'cat ~/.ssh/authorized_keys'` |
| `ROLLOUT_FAILED` | 5 | pods stuck for … | lihat sebabnya dengan `komando cluster kubernetes raw NAME -- describe …`; `-- rollout undo` kembali ke sebelumnya |
| `ROLLOUT_TIMEOUT` | 7 | not rolled out after …: … | lihat sebabnya dengan `komando cluster kubernetes raw NAME -- describe …`; `-- rollout undo` kembali ke sebelumnya |
| `RULE_NOT_FOUND` | 3 | no rule named … | lihat setiap aturan dan id-nya dengan `komando policy list` |
| `SAFETY_SETTING` | 6 | … weakens komando's safety checks | periksa dengan --dry-run, tanyakan kepada pengguna; setelah mereka setuju, jalankan lagi dengan --yes (Komando lalu bertanya kepada mereka di jendela di layar mereka) |
| `SEALED_FILE_INVALID` | 2 | … is damaged or cut short: komando cannot read it as a sealed file; nothing was imported | salin file lagi secara utuh, atau buat lagi dengan `komando export --sealed --to FILE` |
| `SEALED_FILE_UNSUPPORTED` | 2 | … is sealed for the iPhone app: only the phone whose key it was sealed to opens it; nothing was imported | di komputer lama, buat file untuk komputer ini dengan `komando export --sealed --to FILE` |
| `SECRET_DESTINATION` | 6 | an AI agent asked to send …; that needs a person's yes | periksa dengan --dry-run, tanyakan kepada pengguna; setelah mereka setuju, jalankan lagi dengan --yes (Komando lalu bertanya kepada mereka di jendela di layar mereka) |
| `SECRET_EXISTS` | 8 | secret … is used by … already; --ask-password and --ask-psk do not replace it | pakai dengan …, atau simpan yang ini dengan nama lain: `komando credential password add NAME`, lalu … |
| `SECRET_IN_ARGS` | 2 | refusing a secret value on the command line: it would be saved in shell history | jalankan `komando … NAME` dan ketik (tersembunyi), pakai --from-env VAR, atau salurkan lewat stdin |
| `SECRET_IN_USE` | 8 | secret … is used by … | arahkan entri itu ke secret lain dulu, misalnya `…`, atau ganti namanya dengan `komando credential password rename` |
| `SECRET_NOT_FOUND` | 3 | no secret named … | lihat dengan `komando credential list` |
| `SECRET_UNRESOLVED` | 3 | registry CA …: … | simpan sertifikat CA dengan `komando credential token add NAME < ca.crt` |
| `SECURITY_UNSUPPORTED` | 3 | no package manager komando knows on … | Komando mengenal apt, dnf, yum, zypper, apk, dan pacman; lihat yang dimiliki server dengan `komando host ssh exec TARGET -- cat /etc/os-release` |
| `SELF_NOT_FOUND` | 1 | cannot find the komando program that is running: … | jalankan Komando dengan path lengkapnya, misalnya /usr/local/bin/komando update |
| `SENSITIVE_FILE` | 6 | … is …, not … | pakai database sendiri; data Komando hanya dibaca lewat perintah Komando (`komando list`, `komando credential list`) |
| `SESSION_BUSY` | 8 | session … on … is still running | hentikan dulu dengan `komando host ssh exec TARGET --attach ID --stop`, lalu hapus setelah selesai |
| `SESSION_FOLDER_DENIED` | 5 | …: ~/.komando or its sessions folder is a link, a file, not the login user's, or others can write it | periksa dengan `komando host ssh exec TARGET -- 'ls -ld ~/.komando ~/.komando/sessions'`: masing-masing wajib folder biasa milik user login yang hanya ia yang boleh menulis (chmod 700) |
| `SESSION_FOLDER_MISSING` | 3 | no session … on … | periksa ID dan servernya: sesi dihapus setelah pemulainya membacanya sampai akhir, atau setelah 7 hari; `komando audit list` menampilkan exec yang memulainya |
| `SESSION_PROCESS_MISSING` | 3 | session … on … is not running: its process ended, or its PID belongs to another process now | `komando host ssh exec TARGET --attach ID` membaca bagaimana sesi berakhir; `komando host ssh exec TARGET --attach ID --remove` menghapusnya |
| `SESSION_RECORD_MISSING` | 3 | session … on … was not started from this computer | hanya komputer yang memulai jalannya yang bisa menghentikannya: jalankan `komando host ssh exec TARGET --attach ID --stop` di sana; `komando audit list` di sana menampilkan exec yang memulainya |
| `SESSION_SPACE_DENIED` | 5 | …: the home file system has less free space than the log cap plus 5 percent of the disk; nothing ran | kosongkan ruang di folder home, atau beri batas log lebih kecil: `komando host ssh exec TARGET --log-max 100MiB -- COMMAND` |
| `SESSION_START_FAILED` | 5 | …: the run in a session did not start (…) | server butuh nohup, ps, dan mkfifo: periksa dengan `komando host ssh exec TARGET -- command -v setsid nohup ps mkfifo` |
| `SESSION_STILL_BUSY` | 8 | session … on …: the signal was sent, and the run still runs | mungkin ia masih berakhir: `komando host ssh exec TARGET --attach ID --wait 1m` menunggu akhirnya; hentikan paksa dengan `komando host ssh exec TARGET --attach ID --stop --signal KILL` hanya bila ia menjebak atau mengabaikan TERM |
| `SESSION_STOP_FAILED` | 5 | …: session … was not stopped (exit …): … | proses yang dimulai dengan --sudo dihentikan lewat sudo sebagai user yang sama; bila sudo meminta kata sandi di sana, beri server kata sandi sudo-nya: `komando host ssh edit TARGET --sudo-credential NAME` |
| `SESSION_WAIT_TIMEOUT` | 7 | session … on … still running after … | proses masih berjalan: `komando host ssh exec … --attach … --offset …` membaca lanjutannya |
| `SFTP_UNAVAILABLE` | 4 | sftp: … | aktifkan subsistem sftp di sshd_config |
| `SHARED_FOLDER_CONFLICT` | 8 | … can be changed by …, not only by root and the SSH user: as root, komando does not write … there (that user could swap it for a link while root writes) | tulis sebagai … sebagai gantinya, misalnya `komando host ssh exec TARGET --sudo-user … --stdin-file FILE -c …` |
| `SHELL_IDLE_TIMEOUT` | 7 | the shell on … ended after … with no input and no output | sambung lagi (ssh -t HOST komando host ssh shell …); jalankan pekerjaan panjang dalam sesi: `komando host ssh exec … -- COMMAND` terus berjalan di sana saat koneksi putus |
| `SHORTER_SCRIPT_REQUIRED` | 6 |  | pecah menjadi bagian lebih pendek (hint menyebut perintah untuk skrip, SQL, atau file) atau minta pengguna menjalankannya di terminalnya sendiri; misalnya `komando host ssh exec TARGET --script FILE` untuk skrip |
| `SITE_URL_INVALID` | 2 |  | tulis alamat halaman sebagai https://HOST[:PORT][/PATH], tanpa user dan kata sandi di dalamnya, misalnya `komando site web add NAME https://app.example.com/` |
| `SIZE_CONFLICT` | 8 | --size said … bytes, and stdin sent …; nothing was put into place | kirim seluruh file lagi: `komando copy - DESTINATION --size N` |
| `SKIPPED` | 1 | skipped: another server failed first, and --fail-fast is on | jalankan tanpa --fail-fast untuk menjangkau setiap server |
| `SNIPPET_BUILTIN` | 8 | … is a built-in snippet | pilih nama lain; lihat `komando snippet list` |
| `SNIPPET_CHANGED` | 8 | snippet … changed while komando was starting | jalankan lagi |
| `SNIPPET_EXISTS` | 8 | snippet … exists | lihat dengan `komando snippet show NAME`, atau beri --overwrite untuk menggantinya |
| `SNIPPET_NAME_CONFLICT` | 8 | the saved snippet … has the name of a built-in snippet, so it cannot run | simpan snippet Anda dengan nama lain lewat `komando snippet create NAME COMMAND`, lalu `komando snippet remove …`; yang bawaan dijalankan dengan `komando snippet exec … TARGET` |
| `SNIPPET_NOT_FOUND` | 3 | no snippet named … | lihat dengan `komando snippet list` |
| `SNIPPET_OS_UNSUPPORTED` | 2 | snippet … has no body for … | baca sebagai teks dengan `komando host ssh exec TARGET -- COMMAND`; snippet tidak punya JSON untuk itu |
| `SNIPPET_PARSE_FAILED` | 5 | the output of snippet … did not read as … | baca sebagai teks dengan `komando host ssh exec TARGET -- COMMAND`; snippet tidak punya JSON untuk itu |
| `SNIPPET_TYPE_UNSUPPORTED` | 2 | … is a …, not a … | jalankan pada entri …; lihat dengan `komando list` |
| `SOURCE_BUILD` | 8 | this komando was built from source (version …), so update does not replace it | build ulang (git pull, lalu make build), atau instal rilis dengan baris instal: https://github.com/sgnd/komando#install |
| `SOURCE_EMPTY` | 3 | … has no files to sync, so --delete would remove everything in …; nothing was deleted | periksa path sumber |
| `SQL_HIDDEN_CODE` | 2 | -- is followed by a non-ASCII byte | taruh spasi setelah -- untuk memulai komentar: apakah ini memulai komentar bergantung pada character set server |
| `SQL_SAFE_SETTINGS_REQUIRED` | 6 | this user's queries are read as …, not ClickHouse SQL | Komando memeriksa SQL ClickHouse; pakai user yang profil pengaturannya mempertahankan dialect = 'clickhouse' (`komando database clickhouse edit TARGET --url URL`) |
| `SQL_STRING_RULES` | 2 | changing … is not allowed in komando database query | biarkan pengaturan ini: Komando memeriksa SQL dengan aturan string default server |
| `SQL_TX_CHECK_REQUIRED` | 6 | statement … (…) ended komando's transaction, so komando stopped (…) | serahkan transaksi kepada Komando, dan beri tahu pengguna: yang berjalan sebelum titik ini mungkin sudah di-commit; lihat datanya dengan `komando database KIND query NAME -- SELECT ...` |
| `SQL_TX_CONTROL` | 2 | … is not allowed in komando database query | serahkan transaksi kepada Komando: tanpa --write ia menjalankan transaksi read-only, dengan --write satu transaksi yang di-rollback oleh --dry-run |
| `SSH_GATE_NETWORK_REQUIRED` | 6 | komando … is refused for a read key without network: … | key ini ditambahkan dengan --read-only dan tanpa --network: key ini hanya menjalankan pembacaan yang tetap berada di server dan conn di daftar; seseorang menambahkan key untuk ini dengan `komando ssh-gate line --read-only --network`, atau menjalankannya di komputer Komando |
| `SSH_GATE_PATH` | 1 | komando cannot tell its own full path, which the line needs | jalankan Komando dengan path lengkapnya, misalnya /usr/local/bin/komando ssh-gate line ... |
| `SSH_GATE_READ_ONLY` | 6 | komando … is refused for a read-only key: … | key ini ditambahkan dengan --read-only dan hanya menjalankan perintah yang membaca; pakai key yang boleh mengubah, atau komputer Komando itu sendiri |
| `SSH_GATE_REFUSED` | 6 | komando … needs a person at a terminal on this computer; a key cannot run it | seseorang menjalankannya di terminal di komputer Komando itu sendiri |
| `SSH_GATE_SYNTAX` | 2 | an ssh-gate key sent more than one komando command, or a character a shell would expand (the message names it) | send one Komando command; put an argument with ; \ | & $ atau backquote di dalam tanda kutip tunggal ($ dan backquote ditolak bahkan di dalam tanda kutip ganda) |
| `SSH_KEY_NOT_FOUND` | 3 | no SSH key named … | lihat dengan `komando credential key list` |
| `SSM_FAILED` | 4 | AWS Session Manager could not open a session to the instance | periksa ID instance, agen SSM-nya, dan login AWS (`komando login aws`) |
| `STATE_CORRUPT` | 1 | nothing was changed: … | kunci tidak membuka setiap record: restore folder Komando dari backup; bila Komando lalu menyebutnya salinan yang lebih lama, jalankan `komando doctor --accept-old-copy` |
| `STORAGE_AUTH` | 4 | an azblob conn needs the storage account's key or a SAS token | simpan key akun atau token SAS dengan `komando credential token add NAME` dan beri --credential NAME |
| `STORAGE_CONNECT` | 4 | komando could not reach the bucket or file server | jalankan `komando test TARGET` untuk memeriksa keterjangkauan |
| `STORAGE_ERROR` | 5 | the file is in use | program lain membuka file itu; tutup di sana dan jalankan lagi |
| `STORAGE_TLS` | 4 | the storage server's TLS certificate does not verify: … | bila server memakai sertifikat self-signed yang dipercayai, tambahkan ?tls=skip-verify ke URL conn |
| `STORAGE_UNSUPPORTED` | 2 | … is … storage, which has no file modes | chmod berfungsi di conn SFTP; `komando list kind:storage` mencantumkan conn storage |
| `STORE_BUSY` | 8 | komando's store stayed busy for …, so the server's host key could not be checked: … | proses Komando lain sedang menulis store Komando, atau ada yang macet (`komando status` mencantumkan apa yang berjalan): tunggu sampai selesai, lalu jalankan lagi |
| `STORE_CONFLICT` | 8 | nothing was done: … was replaced, given a new key or checked again while this command ran, and this command still held it as it was | jalankan perintah lagi: Komando membuka store lagi dari awal; bila terus terjadi, jalankan `komando doctor` |
| `STORE_IN_USE` | 8 | … changed after the plan was shown; nothing was changed | jalankan `komando doctor` lagi |
| `STORE_KEY_CHANGED` | 1 | …: … | jalankan lagi: Komando lain mengubah kunci store saat yang ini berjalan |
| `STORE_MIGRATION_FAILED` | 1 | …; nothing was changed | perbaiki dengan Komando …, lalu jalankan `komando doctor` lagi |
| `STORE_NEWER` | 1 | … was made by a newer komando | Komando yang lebih baru membuat atau mengubah store ini; perbarui yang ini: `komando update` |
| `STORE_OLD_COPY` | 6 | … …: servers, rules, secrets or pinned host keys may be old | bila folder Komando sengaja di-restore dari backup, seseorang menjalankan `komando doctor --accept-old-copy` di terminalnya sendiri; kalau tidak, cari tahu siapa yang mengembalikan salinan lama atau mengubah keychain |
| `STORE_REFERENCE_UNSUPPORTED` | 2 | … …: field … still names a secret the old way | arahkan kolom itu ke credential tersimpan lagi dengan Komando …, lalu jalankan `komando doctor` |
| `STORE_REPAIR_REQUIRED` | 6 | …, so no old copy was removed: one may be the only way back to your secrets | jalankan `komando doctor` dulu dan perbaiki store; hapus salinan lama setelah store terbuka |
| `STREAM_EXISTS` | 8 | stream … already exists | pilih nama lain, atau lihat dengan `komando queue nats topic show NAME …` |
| `STREAM_NOT_FOUND` | 3 | no stream named … | daftar stream dengan `komando queue nats topic list NAME` |
| `SUBSCRIPTION_EXISTS` | 8 | subscription … already exists | pilih nama lain, atau lihat dengan `komando queue pubsub topic show NAME subscriptions/…` |
| `SUBSCRIPTION_NOT_FOUND` | 3 | no subscription named … | daftar subscription dengan `komando queue pubsub consumer list NAME`; `komando queue pubsub topic show NAME TOPIC` menampilkan milik sebuah topic |
| `SWARM_MANAGER_NOT_FOUND` | 3 | swarm service …: its manager server … is not in your list | tambahkan server manager lagi (`komando host ssh add NAME ADDRESS`), atau hapus service swarm |
| `SYMLINK_LOOP` | 8 | …: too many levels of symbolic links | sebuah link menunjuk kembali ke dirinya sendiri; lihat dengan `komando host ssh exec TARGET --read-only -- stat PATH` |
| `TABLE_NOT_FOUND` | 3 | no table named … | daftar tabel dengan `komando database KIND query NAME` pada katalog |
| `TARGET_EMPTY` | 3 | target … matched nothing | jalankan `komando list` untuk melihat server, conn, grup, dan tag |
| `TARGET_NOT_FOUND` | 3 | no server named … | lihat dengan `komando list` |
| `TIMEOUT` | 7 | redis did not answer in time | naikkan --timeout |
| `TOOL_FAILED` | 5 | kubectl exited … | baca output kesalahan (stderr) untuk sebabnya; `komando cluster kubernetes raw NAME -- get events` menampilkan masalah cluster belakangan ini |
| `TOOL_MISSING` | 3 | … is not a program on this computer: … | instal curl di server |
| `TOOL_TOO_OLD` | 5 | … failed on … (exit …): … | pg_dump … lebih tua daripada server (…): instal postgresql-client-… di tempat tool berjalan, atau sebut server yang punya dengan --run-on HOST |
| `TOO_MANY` | 8 | … objects match, more than --max-remove … | persempit --prefix atau --older-than, atau naikkan --max-remove di atas … setelah memeriksa daftarnya |
| `TOO_MANY_TAGS` | 2 | … has more than … tags | Komando memangkas repositori dengan paling banyak 10000 tag, dan --match tidak mengubahnya (setiap tag dibaca, jadi tag yang dipertahankan melindungi image-nya): hapus sebagian dulu dengan `komando registry oci image delete NAME IMAGE` |
| `TOPIC_EXISTS` | 8 | topic … already exists | pilih nama lain, atau lihat dengan `komando queue kafka topic show NAME …` |
| `TOPIC_NOT_FOUND` | 3 | no topic named … | daftar topic dengan `komando queue kafka topic list NAME` |
| `TUNNEL_FAILED` | 4 | the server refused the port forwarding (AllowTcpForwarding, address) | periksa bahwa server mengizinkan forwarding (AllowTcpForwarding di sshd_config) dan bahwa alamatnya benar |
| `TUNNEL_NOT_FOUND` | 3 | no tunnel named … | lihat dengan `komando host ssh tunnel list` |
| `TUNNEL_TIMEOUT` | 7 | tunnel did not become ready… | periksa bahwa … menjawab: `komando test …`; seseorang membaca seluruh log di … |
| `UNIT_NOT_FOUND` | 3 | no unit named … | periksa namanya dengan `komando host ssh exec TARGET -- systemctl list-units` |
| `UNKNOWN_SETTING` | 2 | komando has no setting named … | lihat pengaturan dengan `komando config show`: … |
| `UNKNOWN_VAR` | 2 | snippet … has no blank named … (…) | lihat snippet dengan `komando snippet list` |
| `UNSAFE_BACKUP` | 6 | line … is a client command, not SQL: … | file berisi perintah klien yang bisa menjalankan program atau membaca file di tempat restore berjalan; hapus baris itu bila file bukan dari dump yang tepercaya |
| `UNSAFE_PATH` | 5 | path … leads outside …; nothing outside the folder was written | ganti nama file agar tidak ada .. di path-nya |
| `UNSUPPORTED_PLATFORM` | 8 | there is no komando release for … | build Komando dari source: https://github.com/sgnd/komando#install |
| `UPLOAD_NOT_RENAMED` | 5 | could not rename the upload into place: …; the old file was removed | isi baru ada di server sebagai …: ganti namanya secara manual |
| `URL_HAS_PASSWORD` | 2 | a conn URL holds no password | hapus kata sandi dari URL, simpan dengan `komando credential password add NAME`, lalu beri --credential NAME |
| `USAGE` | 2 | --… and --unset … contradict each other | berikan salah satunya |
| `VAULT_CHANGED` | 8 | …; nothing was changed | jalankan lagi |
| `VAULT_DECRYPT` | 1 | …; nothing was lost | KOMANDO_VAULT_PASS bukan passphrase yang dipakai saat vault ini disimpan: atur yang benar (`komando doctor` menyebut mode vault mana yang dipakai) |
| `VAULT_KEY` | 1 | password for … (…): … | restore ~/.komando/store.key dari backup, atau pindahkan kembali kunci dengan `komando config vault keychain` di komputer yang keychain-nya menyimpannya; `komando doctor` memeriksa vault |
| `VAULT_LOCKED` | 1 | password for … (…): … | seseorang menjalankannya di terminal yang tidak dipakai agen AI, dengan KOMANDO_VAULT_PASS diatur hanya di sana (tidak di profil shell, yang dibaca setiap shell, termasuk shell agen); agen AI meminta pengguna menjalankannya dan tidak pernah meminta passphrase |
| `VERSION_NOT_FOUND` | 3 | komando … has no download for … | pilih versi lain dari …/releases |
| `VIA_CYCLE` | 2 | server … is in its own --via path | --via menyebut server (atau VPN) di depan server ini, bukan server itu sendiri |
| `VIA_NOT_FOUND` | 3 | no server or VPN named … | --via menerima nama server dan VPN; lihat dengan `komando list` |
| `VIA_ORDER` | 2 | …: the --via path reaches VPN … after another step | sebuah jalur bisa memakai satu VPN, sebagai langkah pertamanya |
| `VPN_CLIENT_MISSING` | 3 | … VPNs need the … program, which is not installed | instal program yang disebut pesan (macOS: `brew install NAME`; Linux: package-nya) |
| `VPN_CONFIG` | 2 | …: … | periksa bahwa file adalah konfigurasi WireGuard (wg-quick) |
| `VPN_DOWN` | 4 | VPN … did not start: … | pesan berakhir dengan lognya; `komando vpn … test …` mencoba lagi, dan seseorang membaca seluruh log di … |
| `VPN_EXISTS` | 8 | … … already exists | pakai `komando …` atau beri --overwrite untuk menggantinya |
| `VPN_IN_USE` | 8 | VPN … is on the --via path of … | ubah --via mereka dulu: `komando host ssh edit TARGET --via OTHER` |
| `VPN_KEY_IN_USE` | 8 | VPN …: its WireGuard key is in use by komando process … (VPN …, komando home …) | satu key WireGuard berjalan dalam satu sesi sekali: hentikan yang lain dengan `…`, atau beri VPN ini key sendiri dengan `komando vpn wireguard add … --config FILE` |
| `VPN_LOGIN_FAILED` | 1 | VPN …: the sign-in failed: it was for another user than … | masuk sebagai …, atau ubah user VPN dengan `komando vpn … edit … --user NAME` |
| `VPN_LOGIN_REQUIRED` | 4 | VPN … is not connected and needs a person to log in | minta seseorang menjalankan `komando vpn … start …` (butuh login mereka); lalu jalankan lagi |
| `VPN_RECONNECT_REQUIRED` | 6 | VPN … has a session that an older komando started, which cannot carry this tunnel safely; the session keeps running, and the tunnel was not started | sambungkan ulang VPN untuk memakainya: `komando vpn … stop …`, lalu `komando vpn … start …`; ini mengakhiri sambungan yang sedang memakainya, jadi biarkan seseorang yang menentukan waktunya |
| `VPN_STOP_FAILED` | 1 | could not disconnect …: … | jalankan `komando vpn … stop …` lagi; bila masih gagal, akhiri proses … sendiri |
| `WEAK_PASSPHRASE` | 2 | …; nothing was changed | jalankan lagi dengan passphrase lain |
| `WINRM_ERROR` | 5 | …: … | baca pesannya; `winrm quickconfig` di server menyiapkan WinRM, dan user butuh hak untuk memakainya (administrator, atau grup Remote Management Users) |
| `WINRM_INSECURE` | 2 | Basic login over plain HTTP sends the password unencrypted | pakai HTTPS (hilangkan tls=off), atau NTLM (hilangkan auth=basic), yang tidak pernah mengirim kata sandi |
| `WINRM_NOT_HTTPS` | 4 | …: … | server berbicara HTTP polos di sana: pakai port 5986 untuk HTTPS, atau ?tls=off bila memang tidak punya HTTPS (perintah lalu berjalan tanpa enkripsi) |
| `WINRM_TLS` | 4 | …: the WinRM server's certificate cannot be trusted: … | bila sertifikat server berasal dari CA sendiri, simpan dengan `komando credential token add NAME < ca.crt` dan tambahkan ?ca=credential:NAME ke alamat winrm://-nya (`komando host winrm edit … --address winrm://...`) |
| `WRITE_FAILED` | 1 | …; nothing was changed | periksa bahwa boleh menulis ke … |
| `WRITE_REQUIRES_FLAG` | 6 | … needs --write | perintah ini mungkin mengubah data (atau tidak diketahui sebagai pembacaan); jalankan lagi dengan --write |
| `WRONG_KIND` | 2 | … is a … …, not a … … | pakai path yang disebut hint, misalnya `komando cluster kubernetes raw NAME` untuk entri Kubernetes; URL provider lain masuk ke `komando … add` |
| `WRONG_PASSPHRASE` | 2 | that passphrase does not open the vault; nothing was changed | jalankan lagi dan ketik passphrase yang dimiliki vault sekarang |
