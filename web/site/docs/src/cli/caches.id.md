# Cache

Baca dan ubah key di cache yang kompatibel dengan Redis (Redis, Valkey, KeyDB, Dragonfly) dan memcached dengan aman.

## Menambah cache

```bash
komando cache redis add prod-redis redis://default@10.0.0.7:6379/0 --via web1 --ask-password
komando test prod-redis                       # bisakah komando menjangkaunya dan login?
```

Jika diketik tanpa argumen, `komando cache redis add` menanyakan setiap bagian selangkah demi selangkah.

URL-nya `redis://USER@HOST:PORT/DB`; pakai `rediss://` untuk TLS. Kata sandi masuk ke vault, tidak pernah ke URL: `--ask-password` menanyakannya (disembunyikan), atau simpan dulu lalu rujuk:

```bash
komando credential password add prod-redis-pass            # tiap kata sandi sekali, diketik tersembunyi
komando cache redis add prod-redis redis://default@10.0.0.7:6379/0 --via web1 --credential prod-redis-pass
```

`--via` menjangkau cache lewat bastion atau VPN, seperti conn lainnya (lihat [Tunnel](tunnels.md) dan [VPN](vpn.md)).

Di terminal, perintah yang tidak menyebut cache menanyakan hanya bagian itu, dengan daftar cache untuk dipilih, lalu menampilkan perintah lengkapnya. Agen AI, script, atau pipe tidak pernah mendapat pertanyaan: perintah yang sama berhenti dengan `USAGE` (exit 2) dan hint berisi contoh (`komando cache redis raw prod-redis -- GET session:42`).

### Enkripsi (TLS)

`redis://` langsung lewat jaringan (tanpa `--via`, bukan ke komputer ini) mengirim kata sandi dan data tanpa enkripsi, jadi `cache redis add` (dan `cache redis edit --url`) menolaknya dengan `INSECURE_PROTOCOL`: pakai `rediss://` atau `--via`, atau tambahkan `?insecure=1` untuk menerima bahwa lalu lintasnya bisa dibaca di jalan (untuk agen AI butuh jawaban ya dari seseorang). Hal yang sama berlaku untuk `memcached://`. Conn seperti itu yang sudah ada di daftar tetap berfungsi; `komando doctor` memperingatkannya dan mencetak baris yang mengubahnya.

`rediss://` dan `memcacheds://` memeriksa sertifikat server terhadap CA tepercaya di komputer ini, atau terhadap CA sendiri dengan `?ca=credential:NAME` (CA privat, atau milik cloud):

```bash
komando credential token add prod-redis-ca < ca.pem
komando cache redis add prod-redis 'rediss://default@cache.internal:6380/1?ca=credential:prod-redis-ca' --credential prod-redis-pass
```

### Redis Cluster dan Sentinel

Tambahkan Redis Cluster (atau cluster Valkey, atau ElastiCache dan MemoryDB dalam mode cluster) lewat alamat satu node dengan `?cluster=1`: komando menemukan node lainnya dari sana. Di balik Sentinel, tambahkan alamat satu Sentinel dengan `?sentinel=` dan nama master: komando menanyakan ke Sentinel di mana master sekarang, sehingga failover tidak butuh perubahan.

```bash
komando cache redis add sessions 'rediss://default@clustercfg.sessions.abc123.cache.amazonaws.com:6379?cluster=1' --credential sessions-pass
komando cache redis add jobs-redis 'redis://default@sentinel1:26379/0?sentinel=mymaster&sentinels=sentinel2,sentinel3' --via web1 --credential jobs-redis-pass
```

- Di Cluster, perintah untuk satu key menuju node yang menyimpannya, dan `DEL` atas key dari slot berbeda berjalan satu per satu. `cache redis raw -- DBSIZE` menjumlahkan setiap master.
- Sentinel mendengarkan di 26379 bila URL tidak menyebut port. Sentinel tambahan ditulis di `sentinels=HOST[:PORT],...`. Kata sandinya untuk Redis; bila Sentinel juga memintanya, tambahkan `&sentinel_auth=same`.
- Lewat `--via`, setiap node dan Sentinel dijangkau lewat bastion atau VPN yang sama, dengan TLS untuk `rediss://`.

Apa yang tidak bisa dilakukan Cluster ada di bawah [Batasan](#limits).

## Daftar key dan membaca satu nilai (Redis)

`cache redis key list` mendaftar key satu halaman demi satu halaman, dan `key read` mencetak nilai satu key. Keduanya hanya membaca. Bagi agen AI keduanya seketat query yang merusak (di bawah):

```bash
komando cache redis key list prod-redis --pattern 'session:*' --details
komando cache redis key list prod-redis --pattern 'session:*' --details --cursor 48213
komando cache redis key read prod-redis user:42
komando cache redis key read prod-redis leaderboard --count 10
```

```text
session:041  string  expires in 3600s  length 64  112 bytes
session:042  hash  expires never  length 3  160 bytes
more: komando cache redis key list prod-redis --cursor 48213
```

- `key list` memakai SCAN, tidak pernah KEYS, jadi cache besar tidak terblokir. Satu halaman berisi kira-kira `--limit` key (bawaan 100, paling banyak 1000), dalam kumpulan SCAN utuh, sehingga di satu server tidak ada key yang hilang di antara halaman. `next_cursor` (`--cursor`) melanjutkan dari tempat halaman berhenti; halaman terakhir tidak punya.
- `--details` menambahkan tipe, time to live, memori (`MEMORY USAGE`, dengan sampling bawaan server), dan panjang setiap key, dalam dua kali bolak-balik untuk seluruh halaman, dan memuat paling banyak 100 key per halaman. Di Redis 7.2 ke atas, details tidak mengubah data LRU dan LFU key (`CLIENT NO-TOUCH`); server yang lebih lama menghitungnya sebagai akses, jadi scan dengan details bisa mengubah key mana yang dibuang lebih dulu. Key yang tidak pernah kedaluwarsa tertulis `expires: never`, tidak pernah -1. Field yang ditolak server (ACL tanpa `MEMORY`, Redis sebelum 4.0) dihilangkan; key yang dihapus setelah scan bertipe `none`.
- Satu halaman dibatasi waktu: `--timeout`, atau 10 detik. Halaman yang kehabisan waktu mengembalikan key yang sudah didapat, dengan cursor untuk melanjutkan; bila waktu habis sebelum details, key dicantumkan tanpa details dan itu disebut dalam peringatan.
- `key list` tidak pernah membaca nilai. `key read` membaca satu nilai menurut tipenya, paling banyak `--count` item (100, paling banyak 10000) dari hash, list, set, sorted set (dengan skor), atau stream, dalam satu anggaran byte, `--max-bytes` (64 KiB, paling banyak 16 MiB): byte sebuah string, atau field, nilai, anggota, dan entri sebuah koleksi bersama-sama. Ukuran diperiksa sebelum setiap pembacaan bila server bisa menyebutnya: `STRLEN` untuk string, `HSTRLEN` untuk setiap field hash (Redis 7.4 ke atas, dengan `HSCAN ... NOVALUES`), dan `MEMORY USAGE` key untuk sisanya, yang menentukan berapa item yang diminta satu pembacaan berentang. Untuk list, set, sorted set, stream, dan hash sebelum Redis 7.4, anggaran itu hanya usaha terbaik: Redis tidak bisa menyebut ukuran satu item sebelum mengirimnya, dan `MEMORY USAGE` mengambil sampel beberapa item, jadi bisa melewatkan item besar. Satu pembacaan meminta paling banyak 16 item dan berhenti pada item pertama yang tidak muat; bila server tidak bisa menyebut ukuran apa pun (tidak ada `MEMORY` di ACL), pembacaan satu item per kali. Nilai yang dipotong tertulis `truncated`; baca yang lebih besar dalam bagian-bagian dengan `raw` (`GETRANGE`, `LRANGE`, `HSCAN`), yang meminta hal yang sama dari agen AI.
- Di Cluster, `key list` memindai satu master demi satu master; cursor menyebut masternya. Bila master berubah di antara halaman, master itu dipindai lagi dari awal, dengan peringatan. Key yang slot-nya pindah ke master yang sudah dipindai saat Anda berpindah halaman (resharding) tidak tercantum, dan tidak ada yang memberi tahu: daftar ulang dari awal setelahnya. Sentinel membaca master saat ini. Valkey menjawab dengan cara yang sama.
- JSON hanya memuat teks: di `-o json`, byte nama key atau nilai yang bukan UTF-8 tampil sebagai U+FFFD, jadi nama seperti itu mungkin bukan nama key yang persis.
- Bagi agen AI kedua perintah seketat query yang merusak: nama dan nilai key bisa memuat token sesi aktif dan data pribadi yang tidak dibedakan oleh nama atau bentuk apa pun, jadi agen menambahkan `--allow-dangerous` dan Anda menjawab ya di jendela persetujuan; di conn yang dilindungi agen juga menambahkan `--yes`, yang ditanyakan di jendela yang sama. `--dry-run` agen tidak mengirim apa pun ke cache dan tidak membuka jendela, flag apa pun yang ditambahkannya: perintah ini menampilkan apa yang akan ditanyakan oleh jalan sungguhan. Bagi Anda, dan bagi aplikasi Mac yang bertindak untuk Anda, keduanya hanya membaca.
- Yang masih disembunyikan output adalah yang bisa dikenali komando: nilai vault-nya, untuk semua orang; untuk agen AI juga yang bernama atau berbentuk secret (field hash bernama `password` atau `token`, nilai yang tampak seperti key). ID sesi yang buram tidak punya keduanya, itulah sebabnya agen bertanya dulu.
- memcached tidak punya cara mendaftar key satu halaman demi satu halaman: pakai `cache memcached raw NAME -- lru_crawler metadump all` (di bawah).

## Melihat data dan mengubahnya

Setiap perintah cache lainnya adalah `cache redis raw` (atau `cache memcached raw`) dengan perintah aslinya setelah `--`. Perintah ini hanya membaca kecuali ditambahkan `--write`:

```bash
komando cache redis raw prod-redis -- GET session:42
komando cache redis raw prod-redis -- HGETALL user:42
komando cache redis raw prod-redis -- INFO memory
komando cache redis raw prod-redis -- SCAN 0 MATCH 'session:*' COUNT 100
komando cache redis raw prod-redis --write -- SET maintenance on EX 1800
```

- Conn yang dilindungi bertanya kepada orang di terminal sebelum setiap perubahan; agen AI atau script menambahkan `--yes` setelah seseorang setuju (tanpanya: `PROTECTED_TARGET`, exit 6).
- Redis tidak bisa membatalkan, jadi `--dry-run` tidak mengirim perubahan sama sekali: perintah ini menampilkan apa yang akan dikirim.
- Jangan pernah memakai `KEYS`: perintah itu memblokir server pada cache besar. Pakai `SCAN`.
- Perintah yang menghapus key (`DEL`, `UNLINK`, `FLUSHALL`, ...) juga butuh `--allow-dangerous`, dan key yang dihapus tidak bisa kembali. Di terminal, komando tidak lagi meminta Anda mengetik nama key: flag `--allow-dangerous` adalah jawaban ya tambahan dari orangnya. Lihat [Keamanan](safety.md#what-needs-a-yes).

## Perintah Redis lainnya

`cache redis raw` mengirim perintah apa pun. Perintah ini hanya membaca kecuali ditambahkan `--write`:

```bash
komando cache redis raw prod-redis -- HGETALL user:42
komando cache redis raw prod-redis -- ZREVRANGE leaderboard 0 9 WITHSCORES
komando cache redis raw prod-redis --write -- EXPIRE session:42 3600
komando cache redis raw prod-redis -- "GET feature:dark-mode"   # satu baris dalam tanda kutip, dipecah seperti redis-cli
```

Bagi agen AI, perintah yang balasannya bisa memuat nama key, nilai, atau data klien lain meminta hal yang sama seperti `key read`: `--allow-dangerous` dan jawaban ya Anda di jendela persetujuan, dan `--yes` juga di conn yang dilindungi. Itu berlaku untuk setiap pembacaan nilai, dan setiap penulisan yang juga mengembalikan nilainya (`GETEX`, `GETSET`, `SET ... GET`, pop dan move, memcached `gat`). Yang bebas hanya:

- pembacaan ukuran dan status: `PING`, `ECHO`, `INFO`, `DBSIZE`, `TIME`, `LASTSAVE`, `ROLE`, `COMMAND`, `TYPE`, `TTL`, `PTTL`, `EXPIRETIME`, `PEXPIRETIME`, `EXISTS`, `STRLEN`, `LLEN`, `HLEN`, `SCARD`, `ZCARD`, `XLEN`, `MEMORY USAGE` dan `STATS`, `OBJECT ENCODING` dan `FREQ`, `LATENCY`, serta `CLUSTER INFO`, `SLOTS`, dan `SHARDS`; untuk memcached `version` dan `stats` dengan penghitungnya (`stats slabs`, `items`, `sizes`, `settings`, `extstore`, `proxy`, dan `reset`, yang butuh `--write`); `stats conns` menyebut alamat klien, dan `stats cachedump` serta `stats detail dump` menyebut key, jadi ketiganya meminta. `EXISTS` dan `TYPE` pada nama key yang ditebak agen memberi tahu agen apakah key itu ada;
- penulisan yang hanya menjawab OK, sebuah panjang, sebuah ID, atau jumlah key yang disentuhnya, dengan `--write`: `SET` (tanpa `GET` atau syarat pada nilai tersimpan), `EXPIRE` dan perintah `EXPIRE` lainnya, `PERSIST`, push, `XADD`, dan sejenisnya; untuk memcached `set`, `add`, `replace`, `append`, `prepend`, `cas`, dan `touch`. Penulisan yang jumlahnya memberi tahu apakah anggota, field, nilai, atau ID yang ditebak ada di sana meminta seperti pembacaan: `SADD`, `SREM`, `SMOVE`, `LREM`, `HSET`, `HSETNX`, `HDEL`, `ZADD`, `ZREM`, `ZREMRANGEBYSCORE`, `ZREMRANGEBYRANK`, `ZREMRANGEBYLEX`, `XDEL`, `XACK`, dan `PFADD`; begitu juga `PUBLISH` dan `SPUBLISH` (keduanya menjawab berapa klien yang mendengarkan channel yang ditebak), `HSTRLEN` (menjawab 0 untuk field yang tidak ada), dan `SET` dengan `IFEQ`, `IFNE`, `IFDEQ`, atau `IFDNE` (menjawab apakah nilai yang ditebak adalah yang tersimpan).

`DEL` dan `UNLINK`, serta memcached `delete`, tidak bebas: keduanya menghapus key, jadi bagi agen AI keduanya meminta seseorang seperti penghapusan lain di bawah.

Bagi Anda, setiap pembacaan hanya membaca.

Perintah yang menghapus, mengosongkan, memblokir, menjalankan script, atau mengonfigurasi ulang server (`DEL`, `FLUSHALL`, `KEYS`, `EVAL`, `CONFIG SET`, `SHUTDOWN`, ...) bersifat merusak, jadi butuh `--allow-dangerous`. Kesalahan menyebut perintah yang lebih aman sebagai gantinya (`SCAN` untuk `KEYS`).

- Script read-only (`EVAL_RO`, `EVALSHA_RO`, `FCALL_RO`) dihitung sebagai script: tidak bisa menulis, tetapi yang berputar membuat Redis menjawab `BUSY` kepada setiap klien sampai seseorang mengirim `SCRIPT KILL` (`FUNCTION KILL` untuk `FCALL_RO`).
- Kode modul juga dihitung: fungsi Redis Stack (`TFCALL`, `TFCALLASYNC`) dan RedisGears (`RG.PYEXECUTE`, `RG.TRIGGER`).
- Administrasi Cluster dan Sentinel juga dihitung: `CLUSTER MEET`, `ADDSLOTS`, `FLUSHSLOTS`, `REPLICATE` (node membuang datanya sendiri), `SENTINEL SET`, `FAILOVER`, `REMOVE`, `CONFIG SET`, dan sejenisnya. `CLUSTER NODES`, `CLUSTER REPLICAS`, `SENTINEL MASTERS`, `SENTINEL GET-MASTER-ADDR-BY-NAME`, dan `SENTINEL CONFIG GET` hanya membaca.
- Begitu juga perintah yang menghapus key dengan cara lain: `FT.DROPINDEX ... DD`, `FT.DROP` tanpa `KEEPDOCS`, dan `SET` atau `GETEX` dengan waktu `EXAT` atau `PXAT` yang sudah lewat.
- `FUNCTION LOAD REPLACE` dan `TFUNCTION LOAD REPLACE` juga dihitung: keduanya menukar kode di balik fungsi yang sudah dipanggil aplikasi. `FUNCTION LOAD` biasa hanya butuh `--write`.
- `CONFIG GET` hanya membaca. Untuk agen AI, nilai pengaturan kata sandi (`requirepass`, `masterauth`, `tls-key-file-pass`, ...) dan hash kata sandi di `ACL LIST` dan `ACL GETUSER` tampil sebagai `[hidden]`, bahkan bila kata sandinya sebuah kata seperti `yes`. Field hash yang namanya seperti secret (`password`, `token`, ...) disembunyikan dengan cara yang sama lewat RESP2 dan RESP3.

## Memeriksa, mengubah, mengganti nama, atau menghapus cache

Cache adalah sebuah conn, dan penyedianya punya perintah yang sama untuknya (di sini `cache redis`):

```bash
komando test prod-redis                       # bisakah komando menjangkaunya dan login?
komando cache redis show prod-redis           # URL, jalan masuk, dan rujukan kata sandinya
komando cache redis edit prod-redis --via web2 # jangkau dengan cara lain
komando cache redis edit prod-redis --protected # setiap perubahan lalu butuh jawaban ya dari seseorang
komando cache redis rename prod-redis sessions-redis
komando cache redis remove prod-redis          # hapus dari daftar Anda (cache-nya tidak disentuh)
```

### Backup cache

komando tidak punya perintah backup untuk cache. Redis menyimpan snapshot-nya sendiri, yang lalu bisa diambil dari servernya:

```bash
komando cache redis raw prod-redis --write -- BGSAVE
komando copy web1:/var/lib/redis/dump.rdb ./ --sudo
```

## memcached

Perintah yang sama berfungsi dengan memcached. URL-nya `memcached://HOST:11211`; pakai `memcacheds://` untuk TLS. Untuk server yang dijalankan dengan `memcached -Y`, berikan user di URL dan kata sandi sebagai rujukan:

```bash
komando cache memcached add prod-memcached memcached://cache.internal:11211 --via web1
komando cache memcached add app-memcached memcached://app@cache.internal:11211 --via web1 --credential app-memcached-pass
komando cache memcached raw prod-memcached -- get session:42
komando cache memcached raw prod-memcached -- lru_crawler metadump all   # key-nya, lewat LRU crawler memcached
komando cache memcached raw prod-memcached -- stats slabs
```

- `cache memcached raw` mengirim satu baris perintah dan hanya membaca kecuali `--write`. `flush_all` dan perintah yang mengubah atau menghentikan server bersifat merusak.
- Perintah penyimpanan (`set`, `add`, `replace`, `append`, `cas`, ...) butuh blok data, yang tidak dikirim raw: komando tidak bisa menyimpan nilai memcached (kehilangan yang sudah diketahui akibat dihapusnya `cache set`, baris C496). `SET` Redis berfungsi.
- Baris dipecah pada spasi seperti cara memcached membacanya, dan kata perintah dikirim dalam huruf kecil.

## Batasan

- `cache redis raw` mencetak satu balasan, jadi perintah yang tidak pernah berhenti mengirim (`MONITOR`, `SUBSCRIBE`, `PSUBSCRIBE`, `XREAD ... BLOCK`) berhenti dengan `NOT_SUPPORTED`. Di memcached, `watch` tidak pernah kembali, jadi berhenti dengan cara yang sama.
- Di memcached, pindah baris atau karakter kontrol lain di baris `cache memcached raw` berhenti dengan `USAGE` (akan memulai perintah kedua).
- Cluster hanya punya database 0.
- Di Cluster, `SCAN`, `RANDOMKEY`, `KEYS`, `FLUSHALL`, `FLUSHDB`, dan `SWAPDB` hanya akan menjangkau satu master, jadi berhenti dengan `NOT_SUPPORTED` (untuk memindai atau mengosongkan, tambahkan setiap master sebagai conn tersendiri). Perintah atas beberapa key dari slot berbeda (`MGET a b`) gagal dengan `CROSSSLOT`: pakai satu perintah per key, atau `{tag}` yang sama di nama key.
- Mencantumkan key di memcached butuh LRU crawler (menyala secara default sejak memcached 1.5).
- komando tidak punya perintah backup untuk cache (lihat [Backup cache](#back-up-a-cache)).

## Pemecahan masalah

| Kesalahan | Artinya | Yang perlu dilakukan |
|-------|---------|----------------------|
| `CACHE_CONNECT` | komando tidak bisa menjangkau cache, atau tidak bisa memeriksa sertifikatnya | `komando test prod-redis`; untuk CA privat tambahkan `?ca=credential:NAME`, atau jangkau `--via` sebuah server |
| `CACHE_AUTH` | cache menolak login | periksa user di URL dan rujukan kata sandi (`komando cache redis show prod-redis`) |
| `CACHE_ERROR` | memcached tidak bisa mencantumkan key | jalankan memcached dengan LRU crawler menyala; `get KEY` berfungsi tanpanya |
| `INSECURE_PROTOCOL` | `redis://` atau `memcached://` melewati jaringan tanpa enkripsi | pakai `rediss://` atau `memcacheds://`, atau `--via`, atau tambahkan `?insecure=1` |
| `NOT_SUPPORTED` | perintah yang tidak pernah kembali, atau yang tidak bisa dijalankan Cluster di semua master | hint menyebut apa yang dipakai sebagai gantinya |
| `POLICY_BLOCKED` | perintah merusak tanpa `--allow-dangerous` (exit 6) | jalankan di terminal, atau tambahkan flag setelah seseorang setuju |
| `PROTECTED_TARGET` | perubahan pada cache yang dilindungi tanpa `--yes` (exit 6) | jalankan di terminal, atau tambahkan flag setelah seseorang setuju |
| `USAGE` | argumen hilang atau salah (exit 2) | hint menunjukkan contoh lengkap |

Setiap kode ada di [Kode kesalahan](error-codes.md).

## Referensi

### Output

Output teks (`-o text`) tampak seperti `redis-cli`: satu item per baris, bernomor, balasan bersarang diberi indentasi. String diberi tanda kutip bila berisi spasi, tanda kutip, atau karakter kontrol (pindah baris tampil sebagai `\n`), jadi nilai tidak pernah merusak tata letak. Entri hash atau map tampil sebagai `name: value`.

JSON menyimpan nilai persis apa adanya; nilai biner datang sebagai `{"base64": "..."}`.
