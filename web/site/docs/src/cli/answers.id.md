# Jawaban JSON: backup, restore, user, dan queue

Lihat field dalam jawaban JSON perintah backup, restore, perubahan user, dan queue, serta tambahan dari dry run, agar bisa dibaca skrip Anda.

Aplikasi Mac dan script membaca jawaban ini dengan `-o json`. Setiap jawaban punya `ok`, `command`, `data`, dan `meta` ([Membaca hasil](output.md#read-a-result)); halaman ini mencantumkan field `data` untuk perintah di bawah, dan apa yang ditambahkan dry run. Di dalam satu output contract komando hanya menambah field, jadi field yang tercantum di sini tetap memakai nama dan tipenya ([Apakah script saya tetap berfungsi?](output.md#will-my-scripts-keep-working)).

Tabel perintah queue serta backup dan restore dibuat dari tipe Go oleh sebuah test, jadi tabel itu mencantumkan setiap field: **Tipe** adalah `teks`, `angka`, `ya atau tidak`, `daftar`, atau `objek`; **opsional** berarti field itu dihilangkan bila kosong; **Untuk** menyebut engine yang memilikinya (field yang dipakai beberapa engine menyebut setiap engine); **Arti** adalah komentar field itu di kode, dan kosong bila kode belum punya. Waktu ditulis sebagai teks RFC 3339. Field yang dimuat sebuah pesan atau daftar ditulis `messages[].offset`; objek bebas (`headers`, `config`) ditulis `headers.*`. Field perubahan user dan dry run ada di bagian di bawah.

## Jawaban sebuah dry run

`--dry-run` tidak mengubah apa pun dan menjawab dengan rencananya. `data` mempertahankan field jawaban sungguhan, dengan `dry_run: true`, dan `meta` menyebut apa yang akan ditemui jalan sungguhan:

| Field | Arti |
|---|---|
| `meta.dry_run` | `true` pada dry run |
| `meta.would_need` | flag persetujuan yang dibutuhkan jalan sungguhan (`--yes`, `--allow-dangerous`) |
| `meta.would_be_blocked` | `code`, `message`, dan `hint` dari penghentian yang akan ditemui jalan sungguhan, misalnya `POLICY_BLOCKED`; tidak ada bila tidak ada yang menghentikannya |
| `meta.body_sha256` | restore: SHA-256 file yang akan dikirim jalan sungguhan, hash yang ditampilkan jendela persetujuan |

Bagi agen AI, dry run perintah yang harus diizinkan seseorang hanya menampilkan rencananya dan tidak menjangkau server: `data` berisi `conn`, `risk`, `dry_run`, dan `note` (`nothing sent: the real run needs a person's yes first`).

Jawaban teks dry run backup atau restore adalah satu kalimat yang dibuat dari `tool`, `runs_on`, dan `file` (`dry run: would run TOOL on RUNS_ON for FILE`); JSON tidak punya field kalimat, jadi program menyusunnya dari ketiganya.

## `komando database KIND user add` dan `komando database KIND user edit`

`data` dari `komando database postgres user add CONN USER --credential NAME` (MySQL dan ClickHouse sama):

| Field | Tipe | Arti |
|---|---|---|
| `conn` | teks | nama conn |
| `user` | teks | nama user |
| `sql` | teks | pernyataannya, dengan kata sandi disembunyikan |
| `dry_run` | ya atau tidak | `true` pada dry run; pernyataan ditampilkan dan tidak ada yang berjalan |
| `done` | teks | `add` atau `edit` setelah jalan sungguhan; tidak ada pada dry run |

## Backup dan restore

Dry run dan jalan sungguhan `backup` dan `restore` menjawab dengan tabel di bawah. `bytes` adalah ukuran file: untuk `restore` ukuran file yang dibacanya, untuk `backup` ukuran yang ditulisnya (0 pada dry run). `tool` adalah program yang berjalan (`["komando"]` bila komando sendiri yang dump atau restore, jika tidak baris perintah tool itu di server yang disebut `runs_on`); `runs_on` adalah `local` atau nama server; `low_priority` bernilai `true` bila tool berjalan di bawah `nice` dan `ionice`.

## Field setiap jawaban



### `komando queue KIND info CONN`

| Field | Tipe | Untuk | Arti |
|---|---|---|---|
| `account` | objek, opsional | nats |  |
| `account.consumers` | angka | nats |  |
| `account.max_consumers` | angka | nats | -1: tanpa batas, untuk keempatnya |
| `account.max_memory` | angka | nats |  |
| `account.max_storage` | angka | nats |  |
| `account.max_streams` | angka | nats |  |
| `account.memory` | angka | nats | byte yang disimpan di stream memori |
| `account.storage` | angka | nats | byte yang disimpan di stream file |
| `account.streams` | angka | nats |  |
| `account_id` | teks, opsional | sqs | akun pemilik queue, dari URL-nya atau ?account= |
| `api_endpoint` | teks | pubsub | server yang diajak bicara komando (host:port) |
| `brokers` | daftar | kafka |  |
| `brokers[].address` | teks | kafka | seperti yang diiklankannya sendiri |
| `brokers[].controller` | ya atau tidak, opsional | kafka |  |
| `brokers[].id` | angka | kafka |  |
| `brokers[].rack` | teks, opsional | kafka |  |
| `brokers[].version` | teks, opsional | kafka | perkiraan dari versi API yang diterimanya |
| `cluster` | teks, opsional | rabbitmq | nama cluster |
| `cluster_id` | teks, opsional | kafka |  |
| `cluster_name` | teks, opsional | nats |  |
| `conn` | teks | setiap engine | nama conn |
| `connected` | teks | nats | server yang diajak bicara komando (host:port) |
| `controller` | angka | kafka | id broker, -1 bila tidak diketahui |
| `domain` | teks, opsional | nats |  |
| `endpoint` | teks | sqs | server yang diajak bicara komando (host:port) |
| `engine` | teks | setiap engine | kafka / rabbitmq / nats / sqs / pubsub |
| `jetstream` | ya atau tidak | nats | apakah akun punya JetStream (stream) |
| `management` | ya atau tidak | rabbitmq | apakah management API ditanya (?management=PORT) |
| `max_payload` | angka | nats | pesan terbesar yang diterima server, dalam byte |
| `nodes` | daftar, opsional | rabbitmq | management: node cluster |
| `nodes[].name` | teks | rabbitmq | nama |
| `nodes[].running` | ya atau tidak | rabbitmq |  |
| `nodes[].type` | teks, opsional | rabbitmq | disc atau ram |
| `platform` | teks, opsional | rabbitmq | versi Erlang |
| `product` | teks, opsional | rabbitmq | RabbitMQ, atau nama yang diberikan server yang kompatibel |
| `project` | teks | pubsub |  |
| `queues` | angka | sqs |  |
| `region` | teks | sqs |  |
| `server_id` | teks | nats |  |
| `server_name` | teks, opsional | nats |  |
| `subscription_count` | angka | pubsub |  |
| `topic_count` | angka | pubsub |  |
| `topics` | angka | kafka | tidak menghitung yang internal |
| `totals` | objek, opsional | rabbitmq | management: jumlah di seluruh cluster |
| `totals.channels` | angka | rabbitmq |  |
| `totals.connections` | angka | rabbitmq |  |
| `totals.consumers` | angka | rabbitmq |  |
| `totals.exchanges` | angka | rabbitmq |  |
| `totals.messages` | angka | rabbitmq | jumlah pesan, atau pesan yang dibaca |
| `totals.queues` | angka | rabbitmq |  |
| `totals.ready` | angka | rabbitmq |  |
| `totals.unacked` | angka | rabbitmq |  |
| `user` | teks, opsional | rabbitmq |  |
| `version` | teks, opsional | setiap engine |  |
| `vhost` | teks | rabbitmq |  |

### `komando queue KIND topic list CONN`

| Field | Tipe | Untuk | Arti |
|---|---|---|---|
| `conn` | teks | setiap engine | nama conn |
| `count` | angka | setiap engine | berapa item yang dimuat daftar |
| `topics` | daftar | setiap engine | rabbitmq: queue; nats: stream |
| `topics[].bytes` | angka | nats | ukuran dalam byte |
| `topics[].consumer_count` | angka | nats |  |
| `topics[].consumers` | angka | rabbitmq |  |
| `topics[].dead_letter_queue` | teks, opsional | sqs |  |
| `topics[].delayed` | angka | sqs | dikirim dengan penundaan yang belum lewat |
| `topics[].durable` | ya atau tidak | rabbitmq |  |
| `topics[].fifo` | ya atau tidak | sqs |  |
| `topics[].first_seq` | angka | nats |  |
| `topics[].in_flight` | angka | sqs | diterima consumer, belum dihapus (tersembunyi selama visibility timeout-nya) |
| `topics[].internal` | ya atau tidak, opsional | kafka |  |
| `topics[].last_seq` | angka | nats |  |
| `topics[].max_receive_count` | angka, opsional | sqs | penerimaan sebelum pesan masuk ke dead-letter queue |
| `topics[].message_retention` | teks, opsional | pubsub | berapa lama topic sendiri menyimpan pesan (untuk seek); "": tidak menyimpan |
| `topics[].messages` | angka | setiap engine | kafka: offset akhir dikurangi offset awal, batas atas pada topic yang dipadatkan |
| `topics[].name` | teks | setiap engine | nama |
| `topics[].num_replicas` | angka | nats |  |
| `topics[].partitions` | angka | kafka |  |
| `topics[].ready` | angka | rabbitmq | menunggu consumer |
| `topics[].replicas` | angka | kafka |  |
| `topics[].retention` | teks | nats | limits, interest, atau workqueue |
| `topics[].sealed` | ya atau tidak, opsional | nats |  |
| `topics[].state` | teks, opsional | rabbitmq | running, idle, flow, down ... |
| `topics[].storage` | teks | nats | file atau memory |
| `topics[].subjects` | daftar | nats |  |
| `topics[].subscription_count` | angka | pubsub |  |
| `topics[].type` | teks | rabbitmq | classic, quorum, atau stream |
| `topics[].unacked` | angka | rabbitmq | diberikan ke consumer, belum diakui |
| `truncated` | ya atau tidak, opsional | setiap engine | ada lebih banyak dari --limit |

### `komando queue KIND topic show CONN TOPIC`

| Field | Tipe | Untuk | Arti |
|---|---|---|---|
| `ack_deadline_seconds` | angka | pubsub | berapa lama pesan yang ditarik tetap tersembunyi sebelum diberikan lagi |
| `allowed_regions` | daftar, opsional | pubsub |  |
| `arguments` | objek, opsional | rabbitmq |  |
| `arn` | teks | sqs |  |
| `attributes` | objek, opsional | sqs | pengaturan lain, dengan nama dari SQS |
| `auto_delete` | ya atau tidak, opsional | rabbitmq |  |
| `backlog_retention` | teks | pubsub | berapa lama pesan yang tidak diakui siapa pun disimpan |
| `bytes` | angka | nats | ukuran dalam byte |
| `cluster` | objek, opsional | nats |  |
| `cluster.leader` | teks, opsional | nats |  |
| `cluster.name` | teks, opsional | nats | nama |
| `cluster.replicas` | daftar, opsional | nats |  |
| `cluster.replicas[].current` | ya atau tidak | nats | sudah menyusul leader |
| `cluster.replicas[].lag` | angka | nats | operasi di belakang leader |
| `cluster.replicas[].name` | teks | nats | nama |
| `cluster.replicas[].offline` | ya atau tidak, opsional | nats |  |
| `config` | objek | kafka | pengaturan yang berbeda dari bawaan broker |
| `conn` | teks | setiap engine | nama conn |
| `consumer_count` | angka | nats |  |
| `consumer_details` | daftar, opsional | rabbitmq |  |
| `consumer_details[].ack_required` | ya atau tidak | rabbitmq |  |
| `consumer_details[].active` | ya atau tidak | rabbitmq |  |
| `consumer_details[].connection` | teks, opsional | rabbitmq | alamat klien atau nama koneksinya |
| `consumer_details[].prefetch` | angka | rabbitmq |  |
| `consumer_details[].tag` | teks | rabbitmq |  |
| `consumer_details[].user` | teks, opsional | rabbitmq |  |
| `consumer_info` | daftar | nats |  |
| `consumer_info[].ack_floor_seq` | angka | nats | setiap pesan sampai di sini sudah diakui |
| `consumer_info[].ack_pending` | angka | nats |  |
| `consumer_info[].ack_policy` | teks | nats | explicit, all, atau none |
| `consumer_info[].consumer` | teks, opsional | nats | describe: namanya (groups dan lag menyebutnya sebagai "name") |
| `consumer_info[].delivered_seq` | angka | nats | sequence stream terakhir yang diberikan kepadanya |
| `consumer_info[].durable` | ya atau tidak | nats |  |
| `consumer_info[].filter_subjects` | daftar, opsional | nats |  |
| `consumer_info[].kind` | teks | nats | pull atau push |
| `consumer_info[].last_active` | teks, opsional | nats |  |
| `consumer_info[].paused` | ya atau tidak, opsional | nats |  |
| `consumer_info[].pending` | angka | nats |  |
| `consumer_info[].redelivered` | angka | nats |  |
| `consumer_info[].stream` | teks | nats |  |
| `consumer_info[].waiting` | angka | nats | permintaan pull yang menunggu pesan |
| `consumers` | angka | rabbitmq |  |
| `content_dedup` | ya atau tidak | sqs | fifo: hash isi pesan adalah ID deduplikasi |
| `created` | teks | nats |  |
| `created_at` | teks, opsional | sqs |  |
| `dead_letter_queue` | teks, opsional | sqs |  |
| `dead_letter_sources` | daftar | sqs | queue yang dead-letter queue-nya adalah ini |
| `dead_letter_topic` | teks, opsional | pubsub |  |
| `delay_seconds` | angka | sqs |  |
| `delayed` | angka | sqs | dikirim dengan penundaan yang belum lewat |
| `delivery` | teks | pubsub | pull, push, bigquery, atau cloud-storage |
| `deny_delete` | ya atau tidak, opsional | nats |  |
| `deny_purge` | ya atau tidak, opsional | nats |  |
| `description` | teks, opsional | nats |  |
| `detached` | ya atau tidak, opsional | pubsub |  |
| `discard` | teks | nats | old atau new: apa yang dibuang saat batas tercapai |
| `durable` | ya atau tidak, opsional | rabbitmq |  |
| `encryption` | teks | sqs | none, sqs-managed, atau kms:KEY |
| `exactly_once` | ya atau tidak | pubsub |  |
| `exclusive` | ya atau tidak, opsional | rabbitmq |  |
| `fifo` | ya atau tidak | sqs |  |
| `filter` | teks, opsional | pubsub |  |
| `first_seq` | angka | nats |  |
| `first_time` | teks, opsional | nats |  |
| `full_name` | teks | pubsub | projects/P/topics/T atau projects/P/subscriptions/S |
| `groups` | daftar | kafka |  |
| `groups[].group` | teks | kafka |  |
| `groups[].lag` | angka | kafka |  |
| `groups[].state` | teks | kafka |  |
| `id` | teks, opsional | kafka |  |
| `in_flight` | angka | sqs | diterima consumer, belum dihapus (tersembunyi selama visibility timeout-nya) |
| `internal` | ya atau tidak, opsional | kafka |  |
| `kms_key_name` | teks, opsional | pubsub |  |
| `labels` | objek, opsional | pubsub |  |
| `last_seq` | angka | nats |  |
| `last_time` | teks, opsional | nats |  |
| `limits` | objek | nats |  |
| `limits.duplicate_window` | teks, opsional | nats |  |
| `limits.max_age` | teks | nats | durasi, "0s" untuk tanpa batas |
| `limits.max_bytes` | angka | nats |  |
| `limits.max_consumers` | angka | nats |  |
| `limits.max_msg_size` | angka | nats |  |
| `limits.max_msgs` | angka | nats |  |
| `limits.max_msgs_per_subject` | angka | nats |  |
| `management` | ya atau tidak | rabbitmq |  |
| `max_delivery_attempts` | angka, opsional | pubsub | pengiriman sebelum sebuah pesan masuk ke topic dead-letter |
| `max_message_size` | angka | sqs | byte |
| `max_receive_count` | angka, opsional | sqs | penerimaan sebelum pesan masuk ke dead-letter queue |
| `message_retention` | teks, opsional | pubsub | topic: berapa lama ia menyimpan pesan sendiri |
| `messages` | angka | setiap engine | jumlah pesan, atau pesan yang dibaca |
| `mirror` | teks, opsional | nats |  |
| `modified_at` | teks, opsional | sqs |  |
| `name` | teks | setiap engine | nama |
| `node` | teks, opsional | rabbitmq |  |
| `num_deleted` | angka | nats | celah antara first_seq dan last_seq |
| `num_replicas` | angka | nats |  |
| `num_subjects` | angka | nats |  |
| `ordering` | ya atau tidak | pubsub | pesan dengan ordering key yang sama tiba berurutan |
| `partitions` | daftar | kafka |  |
| `partitions[].end_offset` | angka | kafka |  |
| `partitions[].error` | teks, opsional | kafka |  |
| `partitions[].id` | angka | kafka |  |
| `partitions[].in_sync` | daftar | kafka |  |
| `partitions[].leader` | angka | kafka | -1: tidak ada leader (offline) |
| `partitions[].messages` | angka | kafka | jumlah pesan, atau pesan yang dibaca |
| `partitions[].replicas` | daftar | kafka |  |
| `partitions[].start_offset` | angka | kafka |  |
| `policy` | teks, opsional | rabbitmq |  |
| `push_endpoint` | teks, opsional | pubsub |  |
| `ready` | angka | rabbitmq |  |
| `receive_wait` | angka | sqs | detik sebuah penerimaan menunggu pesan (long polling) |
| `replicas` | angka | kafka |  |
| `resource` | teks | pubsub | topic atau subscription |
| `retain_acked` | ya atau tidak | pubsub | pesan yang sudah diakui juga disimpan (untuk seek) |
| `retention` | teks | nats | limits, interest, atau workqueue |
| `retention_seconds` | angka | sqs | berapa lama SQS menyimpan sebuah pesan |
| `schema` | teks, opsional | pubsub |  |
| `sealed` | ya atau tidak, opsional | nats |  |
| `sources` | daftar, opsional | nats |  |
| `state` | teks, opsional | rabbitmq |  |
| `storage` | teks | nats | file atau memory |
| `subjects` | daftar | nats |  |
| `subscription` | teks | pubsub | nama pendeknya |
| `subscription_info` | daftar, opsional | pubsub | topic: subscription-nya |
| `subscription_info[].ack_deadline_seconds` | angka | pubsub | berapa lama pesan yang ditarik tetap tersembunyi sebelum diberikan lagi |
| `subscription_info[].backlog_retention` | teks | pubsub | berapa lama pesan yang tidak diakui siapa pun disimpan |
| `subscription_info[].dead_letter_topic` | teks, opsional | pubsub |  |
| `subscription_info[].delivery` | teks | pubsub | pull, push, bigquery, atau cloud-storage |
| `subscription_info[].detached` | ya atau tidak, opsional | pubsub |  |
| `subscription_info[].exactly_once` | ya atau tidak | pubsub |  |
| `subscription_info[].filter` | teks, opsional | pubsub |  |
| `subscription_info[].max_delivery_attempts` | angka, opsional | pubsub | pengiriman sebelum sebuah pesan masuk ke topic dead-letter |
| `subscription_info[].ordering` | ya atau tidak | pubsub | pesan dengan ordering key yang sama tiba berurutan |
| `subscription_info[].push_endpoint` | teks, opsional | pubsub |  |
| `subscription_info[].retain_acked` | ya atau tidak | pubsub | pesan yang sudah diakui juga disimpan (untuk seek) |
| `subscription_info[].subscription` | teks | pubsub | nama pendeknya |
| `subscription_info[].subscription_state` | teks, opsional | pubsub | active, atau resource_error bila tidak bisa mengirim |
| `subscription_info[].topic` | teks | pubsub | topic asal pesannya; _deleted-topic_ bila topic itu sudah tiada |
| `subscription_state` | teks, opsional | pubsub | active, atau resource_error bila tidak bisa mengirim |
| `tags` | objek, opsional | sqs |  |
| `topic` | teks | pubsub | topic asal pesannya; _deleted-topic_ bila topic itu sudah tiada |
| `type` | teks, opsional | rabbitmq |  |
| `unacked` | angka, opsional | rabbitmq |  |
| `url` | teks | sqs |  |
| `vhost` | teks | rabbitmq |  |
| `visibility_timeout` | angka | sqs | detik pesan yang diterima tetap tersembunyi |

### `komando queue KIND message list CONN TOPIC`

| Field | Tipe | Untuk | Arti |
|---|---|---|---|
| `conn` | teks | setiap engine | nama conn |
| `count` | angka | setiap engine | berapa item yang dimuat daftar |
| `delivery_limit` | angka, opsional | setiap engine | rabbitmq quorum queue: setelah sekian pengiriman queue membuang (atau memindahkan ke dead-letter) sebuah pesan, dan setiap peek dihitung satu; sqs: jumlah penerimaan sebelum pesan masuk ke dead-letter queue; pubsub: jumlah pengiriman sebelum pesan masuk ke topic dead-letter |
| `from` | teks | setiap engine | newest / oldest (kafka, nats) / front (rabbitmq) / sample (sqs) / pulled (pubsub) |
| `messages` | daftar | setiap engine | jumlah pesan, atau pesan yang dibaca |
| `messages[].deduplication_id` | teks, opsional | sqs | fifo |
| `messages[].deliveries` | angka, opsional | rabbitmq | quorum queue: berapa kali diberikan dan dikembalikan, peek ini termasuk |
| `messages[].delivery_attempt` | angka, opsional | pubsub | hanya dengan topic dead-letter: pengiriman sejauh ini, peek ini termasuk |
| `messages[].encoding` | teks, opsional | setiap engine | base64 bila nilainya bukan teks UTF-8 |
| `messages[].exchange` | teks | rabbitmq | "" adalah exchange bawaan |
| `messages[].first_received_at` | teks, opsional | sqs |  |
| `messages[].headers` | objek, opsional | setiap engine |  |
| `messages[].id` | teks | pubsub |  |
| `messages[].key` | teks | kafka | null: tanpa key |
| `messages[].message_group_id` | teks, opsional | sqs | fifo |
| `messages[].message_id` | teks | sqs |  |
| `messages[].offset` | angka | kafka |  |
| `messages[].ordering_key` | teks, opsional | pubsub |  |
| `messages[].partition` | angka | kafka |  |
| `messages[].properties` | objek, opsional | rabbitmq | content_type, message_id, timestamp ... |
| `messages[].publish_time` | teks, opsional | pubsub |  |
| `messages[].receive_count` | angka | sqs | berapa kali diterima, peek ini termasuk |
| `messages[].redelivered` | ya atau tidak | rabbitmq | pesan itu sudah dikirim sebelum peek ini |
| `messages[].routing_key` | teks | rabbitmq |  |
| `messages[].sent_at` | teks, opsional | sqs |  |
| `messages[].sequence` | angka | nats |  |
| `messages[].sequence_number` | teks, opsional | sqs | fifo |
| `messages[].size` | angka | setiap engine | ukuran nilai dalam byte |
| `messages[].subject` | teks | nats |  |
| `messages[].time` | teks | nats |  |
| `messages[].timestamp` | teks | kafka |  |
| `messages[].value` | teks | setiap engine |  |
| `messages[].value_truncated` | ya atau tidak, opsional | setiap engine |  |
| `more` | ya atau tidak | setiap engine | topic memuat lebih banyak dari ini |
| `partial` | ya atau tidak, opsional | setiap engine |  |
| `queue` | teks, opsional | setiap engine | rabbitmq, sqs |
| `requeued` | ya atau tidak, opsional | setiap engine | rabbitmq: pesan kembali ke queue, ditandai redelivered; pubsub: dikembalikan tanpa diakui |
| `stream` | teks, opsional | setiap engine | nats |
| `subscription` | teks, opsional | setiap engine | pubsub: pesan dibaca dari sebuah subscription |
| `topic` | teks, opsional | setiap engine | kafka |

### `komando queue KIND consumer list CONN`

| Field | Tipe | Untuk | Arti |
|---|---|---|---|
| `conn` | teks | setiap engine | nama conn |
| `count` | angka | setiap engine | berapa item yang dimuat daftar |
| `groups` | daftar | setiap engine |  |
| `groups[].ack_deadline_seconds` | angka | pubsub | berapa lama pesan yang ditarik tetap tersembunyi sebelum diberikan lagi |
| `groups[].ack_floor_seq` | angka | nats | setiap pesan sampai di sini sudah diakui |
| `groups[].ack_pending` | angka | nats |  |
| `groups[].ack_policy` | teks | nats | explicit, all, atau none |
| `groups[].backlog_retention` | teks | pubsub | berapa lama pesan yang tidak diakui siapa pun disimpan |
| `groups[].consumer` | teks, opsional | nats | describe: namanya (groups dan lag menyebutnya sebagai "name") |
| `groups[].dead_letter_topic` | teks, opsional | pubsub |  |
| `groups[].delivered_seq` | angka | nats | sequence stream terakhir yang diberikan kepadanya |
| `groups[].delivery` | teks | pubsub | pull, push, bigquery, atau cloud-storage |
| `groups[].detached` | ya atau tidak, opsional | pubsub |  |
| `groups[].durable` | ya atau tidak | nats |  |
| `groups[].error` | teks, opsional | setiap engine |  |
| `groups[].exactly_once` | ya atau tidak | pubsub |  |
| `groups[].filter` | teks, opsional | pubsub |  |
| `groups[].filter_subjects` | daftar, opsional | nats |  |
| `groups[].kind` | teks | nats | pull atau push |
| `groups[].lag` | angka | setiap engine |  |
| `groups[].last_active` | teks, opsional | nats |  |
| `groups[].max_delivery_attempts` | angka, opsional | pubsub | pengiriman sebelum sebuah pesan masuk ke topic dead-letter |
| `groups[].members` | angka | setiap engine |  |
| `groups[].name` | teks | setiap engine | nama |
| `groups[].ordering` | ya atau tidak | pubsub | pesan dengan ordering key yang sama tiba berurutan |
| `groups[].paused` | ya atau tidak, opsional | nats |  |
| `groups[].pending` | angka | nats |  |
| `groups[].protocol` | teks, opsional | setiap engine | range, roundrobin, cooperative-sticky ... |
| `groups[].push_endpoint` | teks, opsional | pubsub |  |
| `groups[].redelivered` | angka | nats |  |
| `groups[].retain_acked` | ya atau tidak | pubsub | pesan yang sudah diakui juga disimpan (untuk seek) |
| `groups[].state` | teks | setiap engine |  |
| `groups[].stream` | teks | nats |  |
| `groups[].subscription` | teks | pubsub | nama pendeknya |
| `groups[].subscription_state` | teks, opsional | pubsub | active, atau resource_error bila tidak bisa mengirim |
| `groups[].topic` | teks | pubsub | topic asal pesannya; _deleted-topic_ bila topic itu sudah tiada |
| `groups[].topics` | daftar | setiap engine |  |
| `groups[].waiting` | angka | nats | permintaan pull yang menunggu pesan |

### `komando queue KIND consumer show CONN GROUP`

| Field | Tipe | Untuk | Arti |
|---|---|---|---|
| `ack_floor_seq` | angka | nats | setiap pesan sampai di sini sudah diakui |
| `ack_pending` | angka | nats |  |
| `ack_policy` | teks | nats | explicit, all, atau none |
| `conn` | teks | setiap engine | nama conn |
| `consumer` | teks, opsional | nats | describe: namanya (groups dan lag menyebutnya sebagai "name") |
| `delivered_seq` | angka | nats | sequence stream terakhir yang diberikan kepadanya |
| `durable` | ya atau tidak | nats |  |
| `filter_subjects` | daftar, opsional | nats |  |
| `group` | teks | setiap engine |  |
| `kind` | teks | nats | pull atau push |
| `lag` | angka | setiap engine |  |
| `last_active` | teks, opsional | nats |  |
| `members` | angka | setiap engine |  |
| `partitions` | daftar | setiap engine | nats: kosong, stream tidak punya partisi |
| `partitions[].client_host` | teks, opsional | setiap engine |  |
| `partitions[].client_id` | teks, opsional | setiap engine |  |
| `partitions[].committed` | angka | setiap engine | -1: belum ada yang di-commit |
| `partitions[].end_offset` | angka | setiap engine |  |
| `partitions[].error` | teks, opsional | setiap engine |  |
| `partitions[].lag` | angka | setiap engine | -1 bila tidak bisa dihitung (lihat error) |
| `partitions[].member` | teks, opsional | setiap engine |  |
| `partitions[].partition` | angka | setiap engine |  |
| `partitions[].topic` | teks | setiap engine | topic, queue, atau stream |
| `paused` | ya atau tidak, opsional | nats |  |
| `pending` | angka | nats |  |
| `redelivered` | angka | nats |  |
| `state` | teks | setiap engine |  |
| `stream` | teks | nats |  |
| `waiting` | angka | nats | permintaan pull yang menunggu pesan |

### `komando queue KIND message create CONN TOPIC`

| Field | Tipe | Untuk | Arti |
|---|---|---|---|
| `conn` | teks | setiap engine | nama conn |
| `dry_run` | ya atau tidak, opsional | setiap engine | true pada dry run: tidak ada yang dikirim atau diubah |
| `duplicate` | ya atau tidak, opsional | nats |  |
| `id` | teks | pubsub | null pada dry run |
| `message_group_id` | teks, opsional | sqs |  |
| `message_id` | teks | sqs | null pada dry run |
| `offset` | angka | kafka | null pada dry run |
| `ordering_key` | teks, opsional | pubsub |  |
| `partition` | angka | kafka | null pada dry run tanpa --partition: dipilih saat dikirim |
| `queue` | teks, opsional | setiap engine | rabbitmq, sqs |
| `sequence` | angka | nats | null pada dry run |
| `sequence_number` | teks, opsional | sqs | fifo |
| `size` | angka | setiap engine |  |
| `stream` | teks | nats |  |
| `subject` | teks | nats |  |
| `timestamp` | teks, opsional | kafka |  |
| `topic` | teks, opsional | setiap engine | kafka |

### `komando queue KIND topic create CONN TOPIC`

| Field | Tipe | Untuk | Arti |
|---|---|---|---|
| `arguments` | objek, opsional | rabbitmq |  |
| `attributes` | objek, opsional | sqs |  |
| `config` | objek | kafka |  |
| `conn` | teks | setiap engine | nama conn |
| `discard` | teks | nats |  |
| `dry_run` | ya atau tidak, opsional | setiap engine | true pada dry run: tidak ada yang dikirim atau diubah |
| `durable` | ya atau tidak | rabbitmq |  |
| `fifo` | ya atau tidak | sqs |  |
| `full_name` | teks | pubsub |  |
| `limits` | objek | nats |  |
| `limits.duplicate_window` | teks, opsional | nats |  |
| `limits.max_age` | teks | nats | durasi, "0s" untuk tanpa batas |
| `limits.max_bytes` | angka | nats |  |
| `limits.max_consumers` | angka | nats |  |
| `limits.max_msg_size` | angka | nats |  |
| `limits.max_msgs` | angka | nats |  |
| `limits.max_msgs_per_subject` | angka | nats |  |
| `num_replicas` | angka | nats |  |
| `of_topic` | teks, opsional | pubsub | subscription: topic-nya |
| `partitions` | angka | kafka |  |
| `queue` | teks, opsional | setiap engine | rabbitmq, sqs |
| `replicas` | angka | kafka |  |
| `retention` | teks | nats |  |
| `settings` | objek, opsional | pubsub |  |
| `storage` | teks | nats |  |
| `stream` | teks | nats |  |
| `subjects` | daftar | nats |  |
| `subscription` | teks, opsional | setiap engine | pubsub |
| `topic` | teks, opsional | setiap engine | kafka |
| `type` | teks, opsional | rabbitmq | "": tipe bawaan vhost |
| `url` | teks, opsional | sqs | kosong pada dry run |
| `vhost` | teks | rabbitmq |  |

### `komando queue KIND topic delete CONN TOPIC...`

| Field | Tipe | Untuk | Arti |
|---|---|---|---|
| `conn` | teks | setiap engine | nama conn |
| `dry_run` | ya atau tidak, opsional | setiap engine | true pada dry run: tidak ada yang dikirim atau diubah |
| `topics` | daftar | setiap engine |  |
| `topics[].consumers` | angka, opsional | setiap engine |  |
| `topics[].exists` | ya atau tidak | setiap engine |  |
| `topics[].messages` | angka | setiap engine | berapa yang ada; -1: tidak diketahui (pubsub) |
| `topics[].queue` | teks, opsional | setiap engine | rabbitmq, sqs |
| `topics[].stream` | teks, opsional | setiap engine | nats |
| `topics[].subscription` | teks, opsional | setiap engine | pubsub: subscription (topic ada di Topic) |
| `topics[].topic` | teks, opsional | setiap engine | kafka |

### `komando queue KIND message delete CONN TOPIC`

| Field | Tipe | Untuk | Arti |
|---|---|---|---|
| `conn` | teks | setiap engine | nama conn |
| `dry_run` | ya atau tidak, opsional | setiap engine | true pada dry run: tidak ada yang dikirim atau diubah |
| `in_flight` | angka, opsional | setiap engine | sqs: diterima dan belum dihapus; purge menghapus ini juga |
| `messages` | angka | setiap engine | -1: tidak diketahui (pubsub) |
| `partitions` | angka, opsional | setiap engine | kafka |
| `queue` | teks, opsional | setiap engine | rabbitmq, sqs |
| `stream` | teks, opsional | setiap engine | nats |
| `subscription` | teks, opsional | setiap engine | pubsub: subscription dikosongkan |
| `topic` | teks, opsional | setiap engine | kafka |

### `komando database KIND backup CONN`, dan `database KIND restore CONN`

| Field | Tipe | Untuk | Arti |
|---|---|---|---|
| `bytes` | angka | setiap engine | ukuran dalam byte |
| `conn` | teks | setiap engine | nama conn |
| `dry_run` | ya atau tidak, opsional | setiap engine | true pada dry run: tidak ada yang dikirim atau diubah |
| `file` | teks | setiap engine |  |
| `low_priority` | ya atau tidak, opsional | setiap engine | tool berjalan di bawah nice dan ionice |
| `runs_on` | teks | setiap engine | "local", atau server yang menjalankan tool |
| `tool` | daftar, opsional | setiap engine |  |
