# Cluster (Kubernetes dan Docker Swarm)

Lihat dan ubah apa yang berjalan di Kubernetes dan Docker Swarm dengan satu set perintah. `kubectl` atau `docker` tidak dibutuhkan di komputer ini: komando berbicara ke cluster sendiri.

## Melihat sebuah cluster

```bash
komando import kubeconfig                  # satu conn per context kubeconfig (lihat Menambah cluster)
komando cluster kubernetes rename my-ctx-name prod-k8s # beri nama pendek (impor menamainya menurut context)
komando test prod-k8s                      # bisakah komando menjangkaunya dan login?
komando cluster kubernetes raw prod-k8s -- get nodes
komando cluster kubernetes raw prod-k8s -- get pods -A
```

Setiap perintah cluster adalah `cluster kubernetes raw` (atau `cluster swarm raw`) dengan perintah aslinya setelah `--`. Lihat [Apa pun lainnya yang bisa dilakukan kubectl atau docker](#anything-else-kubectl-or-docker-can-do).

## Menambah cluster

### Kubernetes

komando membaca kubeconfig (file login yang dipakai `kubectl`, biasanya `~/.kube/config`) dan menambahkan satu conn per context (satu cluster dan user di file itu):

```bash
komando import kubeconfig --dry-run           # lihat apa yang akan ditambahkan
komando import kubeconfig                     # membaca $KUBECONFIG, kalau tidak ~/.kube/config
komando cluster kubernetes edit prod-k8s --via bastion # API server di jaringan privat? jangkau seperti yang lain
```

Jika diketik tanpa argumen di terminal, `komando cluster kubernetes add` menanyakan file kubeconfig.

Cara login bekerja:

- komando menyimpan kubeconfig setiap context di vault.
- komando membuat sendiri login EKS dan GKE (`aws eks get-token`, `aws-iam-authenticator`, `gke-gcloud-auth-plugin`), jadi program itu tidak dibutuhkan. Login tersebut dibuat dari login AWS atau Google Cloud komputer ini dan dikirim ke server milik kubeconfig, jadi agen AI butuh jawaban ya dari seseorang (`--yes`) untuk mengimpor kubeconfig seperti itu. Login hanya dikirim lewat https dengan sertifikat server yang diperiksa: server di `http://`, atau `insecure-skip-tls-verify` tanpa CA, berhenti dengan kesalahan penggunaan.
- Program login lain yang disebut kubeconfig berjalan di komputer ini, jadi agen AI butuh jawaban ya dari seseorang (`--yes`) untuk mengimpornya, seperti `--proxy-command` milik server.
- Impor sendiri mencatat file mana program itu (path lengkapnya) dan `PATH` saat impor. Perintah agen AI menjalankan file itu dengan `PATH` tersebut, folder home yang sebenarnya, dan hanya beberapa variabel biasa (user, bahasa, layar, folder temp) dari lingkungannya sendiri: apa yang dibutuhkan program di luar itu masuk ke `env` kubeconfig. Bila file itu bisa diganti oleh program milik user yang sama (`bin` milik Homebrew, `~/.local/bin`, atau di Windows folder di bawah Program Files yang oleh installer dibuat bisa ditulis semua user) dan isinya berubah, misalnya setelah update, agen ditanya lagi sampai kubeconfig diimpor ulang.
- Impor yang dibuat agen AI dengan jawaban ya Anda tidak mempercayai apa pun untuk selanjutnya: perintah cluster-nya bertanya kepada Anda setiap kali, dan setelah jawaban ya program berjalan dengan `PATH` sistem. Impor kubeconfig sendiri untuk mempercayainya.
- Bila program itu hilang, perintah cluster berhenti dengan `TOOL_MISSING` (exit 3) dan `installHint` milik kubeconfig. Bila program berjalan tetapi tidak bisa login (mungkin ia ingin seseorang login dulu), perintah berhenti dengan `LOGIN_FAILED` (exit 4).
- Setelah seseorang mengimpor (atau mengizinkan) sebuah kubeconfig, agen memakai conn tanpa bertanya. Bila kubeconfig di vault berubah ke program lain atau apa pun di blok cluster-nya (server, CA-nya, `tls-server-name`, `proxy-url`, `insecure-skip-tls-verify`; `credential password add`), atau membaca token dari file lokal (`tokenFile`), setiap perintah agen bertanya lagi, pembacaan juga, sampai seseorang mengimpornya lagi. Ini berlaku untuk login EKS dan GKE juga.

komando memeriksa sertifikat API server terhadap CA milik kubeconfig. Context dengan `insecure-skip-tls-verify` dan tanpa CA melewati pemeriksaan itu, seperti kubectl; impor menyebutkannya di catatannya, karena loginnya menuju siapa pun yang menjawab di alamat itu. Dengan CA, sertifikat selalu diperiksa, bahkan bila `insecure-skip-tls-verify` juga diatur.

Untuk menambah satu cluster secara manual, simpan dulu kubeconfig-nya di vault, lalu sebut dengan `cluster kubernetes add` (perintah ini menolak URL yang bukan cluster):

```bash
komando credential token add prod-kubeconfig < prod.kubeconfig
komando cluster kubernetes add prod-k8s k8s://api.cluster.example:6443 --credential prod-kubeconfig
```

### Docker Swarm

Swarm dijangkau lewat server manager: tambahkan manager sebagai server dan beri tag `swarm`:

```bash
komando host ssh add swarm1 admin@10.0.0.10 --tag swarm
komando host ssh edit swarm1 --add-tag swarm     # manager yang sudah ada di daftar Anda
```

`komando cluster swarm raw swarm1 -- ...` menjalankan perintah docker di manager itu (lihat [Apa pun lainnya](#anything-else-kubectl-or-docker-can-do)). Perintah `cluster swarm` lainnya (add, edit, list, remove, rename, show, test) menunggu entri Swarm yang diberikan pemindahan data tersimpan (baris C483).

### Menghapus cluster dari komando

```bash
komando cluster kubernetes remove prod-k8s # komando melupakannya; cluster-nya tidak disentuh
komando credential password remove prod-kubeconfig        # kubeconfig-nya, setelah tidak ada yang memakainya
```

`cluster kubernetes remove` mencantumkan secret vault yang tidak lagi dipakai apa pun (`secrets_unused`). Cluster-nya tidak disentuh.

## Membaca dan mengubah apa yang berjalan

```bash
komando cluster kubernetes raw prod-k8s -- get pods -n shop
komando cluster kubernetes raw prod-k8s -- get deploy -A
komando cluster kubernetes raw prod-k8s -- get pods -l app=api -n shop
komando cluster kubernetes raw prod-k8s -- describe deployment/api -n shop
komando cluster kubernetes raw prod-k8s -- get events -n shop --field-selector type=Warning
komando cluster kubernetes raw prod-k8s -- logs deploy/api -n shop --tail 100
komando cluster kubernetes raw prod-k8s --write -- set image deployment/api api=ghcr.io/acme/api:1.4.3 -n shop
komando cluster kubernetes raw prod-k8s -- rollout status deployment/api -n shop
komando cluster kubernetes raw prod-k8s --write -- rollout undo deployment/api -n shop
komando cluster kubernetes raw prod-k8s --write -- scale deployment/api --replicas=3 -n shop
komando cluster kubernetes raw prod-k8s --write -- rollout restart deployment/api -n shop
komando cluster kubernetes raw prod-k8s --write -- apply -f app.yaml --dry-run=server

komando cluster swarm raw swarm1 -- service ls
komando cluster swarm raw swarm1 -- service ps web
komando cluster swarm raw swarm1 --write -- service scale web=3
```

- Di cluster yang dilindungi, perubahan bertanya kepada seseorang di terminal; agen AI atau script menambahkan `--yes` setelah seseorang setuju (tanpanya: `PROTECTED_TARGET`, exit 6).
- Delete, drain, dan scale ke 0 juga butuh `--allow-dangerous`. komando tidak lagi meminta seseorang mengetik nama objek: flag itu adalah jawaban ya tambahan.
- Kata-kata setelah `--` adalah milik kubectl (atau docker), jadi `-n` di sana adalah flag namespace milik kubectl. Tanpanya, default kubectl sendiri berlaku: namespace context kubeconfig, kalau tidak `default`. Ubah secara permanen dengan `komando cluster kubernetes edit prod-k8s --option namespace=shop`.
- Perintah raw berjalan pada satu cluster sekali jalan. Untuk beberapa cluster, jalankan di masing-masing.

### Release Helm (read-only)

Release Helm sebuah cluster adalah Secret berlabel `owner=helm` yang menyimpan release sebagai JSON gzip. Bila dibaca lewat raw, Secret disembunyikan, jadi dua snippet bawaan mendekodenya tanpa program `helm`:

| Snippet | Yang diberikan |
|---------|----------------|
| `helm-list` | release di namespace conn (revisi terbaru masing-masing): nama, namespace, revisi, status, chart, versi aplikasi. `--var namespace=NAME` menyebut namespace lain, `--var all-namespaces=1` membaca setiap namespace |
| `helm-release` | satu release (`--var release=NAME`, `--var namespace=NAME`, `--var revision=N`): status, catatan, riwayat revisi, dan values saat diinstal (`values`, dan `values_all` dengan default chart) |

Jalankan dengan `komando snippet exec helm-list TARGET` dan `komando snippet exec helm-release TARGET --var release=NAME`. Keduanya hanya membaca; install, upgrade, dan rollback tetap di `helm`. User kubeconfig wajib bisa mendaftar Secret di sana (kalau tidak, `K8S_FORBIDDEN`).

## Bekerja di dalam pod

```bash
komando cluster kubernetes exec prod-k8s deploy/api --namespace shop --read-only -- cat /app/config.yml
komando cluster kubernetes exec prod-k8s api-7d9f-x2 -c api --namespace shop -- php artisan cache:clear
komando cluster kubernetes tunnel start prod-k8s svc/api 8080:80 --namespace shop   # 127.0.0.1:8080 sampai Ctrl-C
komando cluster kubernetes shell prod-k8s deploy/api --namespace shop          # interaktif, untuk manusia
```

- `cluster kubernetes exec` menjalankan satu perintah (tidak interaktif). Filter perintah berbahaya memeriksanya, seperti `exec` di server. `--read-only` menyatakan perintah hanya melihat, diperiksa seperti untuk `exec`: hanya perintah yang diketahui komando hanya membaca yang berjalan (`cat`, `ls`, `printenv` ...); yang lain ditolak (`READ_ONLY_VIOLATION`; lihat [Menjalankan perintah](commands.md#protected-servers-and---read-only)).
- `cluster kubernetes tunnel start` membuat port pod atau service bisa dijangkau di komputer ini saja (127.0.0.1). Untuk service, port service diteruskan ke port pod di baliknya. Ctrl-C atau `--timeout` mengakhirinya dengan normal. Apa yang lewat di sana melewati pemeriksaan komando, jadi cluster yang dilindungi bertanya dulu (`--yes`), dan audit log mencatat forward itu.
- `cluster kubernetes shell` membuka terminal di dalam pod (bash, kalau tidak sh) untuk manusia, dan bertanya dulu di cluster yang dilindungi. Agen mendapat `NEEDS_TERMINAL` dan memakai `cluster kubernetes exec`.
- komando berbicara protokol exec dan port-forward Kubernetes sendiri: WebSocket, dan SPDY pada cluster yang lebih lama dari Kubernetes 1.30, seperti kubectl. Pod atau service yang tidak ada adalah "not found" (exit 3).

## Apa pun lainnya yang bisa dilakukan kubectl atau docker

```bash
komando cluster kubernetes raw prod-k8s -- get pods -A -o wide
komando cluster kubernetes raw prod-k8s --write -- rollout undo deployment/api -n shop
komando cluster swarm raw swarm1 -- service ps web
```

Di Kubernetes, `cluster kubernetes raw` adalah kubectl milik komando sendiri. Perintah ini memahami perintah kubectl dan mencetak apa yang dicetak kubectl, lewat jalur `--via` milik conn, tanpa kubectl terinstal. Di Swarm perintah dikirim ke docker di manager. Kata-kata setelah `--` adalah milik kubectl (atau docker), jadi `-n` di sana adalah flag namespace milik kubectl.

- Perintah ini hanya membaca kecuali ditambahkan `--write`. Delete, drain, scale ke 0, dan sejenisnya juga butuh `--allow-dangerous`.
- File (`apply -f`, `create -f`) dinilai menurut isinya. File yang memberi hak (Role, ClusterRole atau binding-nya, konfigurasi webhook, APIService, Secret token service account, ConfigMap `aws-auth` milik EKS) atau membuka node untuk sebuah pod (`hostPID`, `hostNetwork`, `hostIPC`, container privileged, capability tambahan, volume `hostPath`, pod di `kube-system` yang berjalan sebagai salah satu service account-nya) juga butuh `--allow-dangerous`, seperti `create clusterrolebinding` dan `run --privileged`. Begitu juga objek yang dipasang controller dengan hak miliknya sendiri: `HelmChart` k3s, `Application`, `ApplicationSet`, atau `AppProject` milik Argo CD, `Kustomization` atau `HelmRelease` milik Flux. Hal yang sama berlaku untuk file stack Swarm yang servicenya privileged, menambah capability atau device, berbagi namespace server, atau me-mount `/`, socket docker, folder sistem atau kredensial. komando membaca setiap file sekali, jadi file yang dinilai adalah file yang dikirim.
- `label` yang menetapkan `pod-security.kubernetes.io/enforce=privileged` pada sebuah namespace, atau menghapus label itu, dan `set serviceaccount` juga butuh `--allow-dangerous`. Namespace di manifest (`apply -f`, `run -- apply|create -f`) dengan label itu dibaca dengan aturan yang sama. Namespace yang menetapkan label `pod-security.kubernetes.io/` lain tetapi tidak menyebut `enforce` dihitung sebagai menghapusnya: `apply` membuang label yang ditetapkan apply terakhir. Namespace tanpa label pod-security tidak dinilai, karena komando tidak bisa melihat label yang aktif dan manifest seperti itu umum. Menurunkan `enforce` ke `baseline` tidak dinilai, seperti pada `label`.
- `-k` (`--kustomize`) ditolak: komando memeriksa setiap manifest yang dikirimnya dan tidak merender kustomize. Render dulu (`kubectl kustomize DIR > app.yaml`) lalu berikan `-f app.yaml`.
- File compose atau stack yang sudah ada di server (`stack deploy -c FILE`, `docker compose -f FILE up`, atau nama file compose bawaan bila tanpa `-f`, beserta file override-nya) dibaca di sana lebih dulu (paling banyak 1 MiB, tanpa sudo) dan dinilai dengan cara yang sama. Ini juga dihitung berbahaya, karena komando tidak bisa memeriksa ke mana arahnya: file yang tidak bisa dibaca, `include:`, `extends:` dengan `file:` lain, `privileged` yang diserahkan ke variabel, dan `COMPOSE_FILE` di `.env` folder itu.
- Penilaian membaca file sesaat sebelum docker membacanya. Orang yang bisa mengubah file itu di server bisa menukarnya di antara keduanya: penilaian ini menghentikan kesalahan agen dan file yang memang sudah berbahaya, bukan orang yang sudah bisa menulis di sana.
- `--dry-run` mengirim perubahan ke server sebagai dry run server-side (`apply`, `create`, `delete`, `scale`, `patch`, ...). Perintah yang tidak bisa di-dry-run oleh server (`exec`, `cp`, `create token`, `config view`, `get` nilai Secret untuk seseorang) hanya ditampilkan, tidak dijalankan.
- Untuk agen AI, nilai Secret dan nilai env yang namanya seperti secret (`DB_PASSWORD`) tampil tersembunyi di output `get`, jadi `get secret -o yaml` adalah pembacaan untuk mereka. `apply`, `create`, dan `replace` menolak file yang masih memuat nilai tersembunyi (`HIDDEN_VALUE`): ubah satu field dengan `set image` atau `patch` sebagai gantinya.
- Untuk agen AI, file di komputer ini yang akan menuju cluster (`-f`, `--from-file`, `cp` ke pod) tidak boleh berupa secret menurut namanya (`.env`, key) kecuali orangnya mengizinkan `--reveal`, dan tidak pernah folder komando sendiri (`SENSITIVE_FILE`).
- `delete -f FILE` menghapus setiap objek di namespace yang disebut file-nya, dan menolak `-n` yang menyatakan lain. Nama kosong ditolak.
- `cp POD:SRC DST` menulis hanya di dalam DST, tidak pernah ke folder `.git`, dan melewati link dan device, seperti kubectl cp. Perintah ini membawa paling banyak 512 MiB (`FILE_TOO_LARGE`): komando memeriksa setiap nama sebelum menulis apa pun, jadi menyimpan salinan di memori. Untuk agen AI, perintah menyalin seperti `copy`: file yang merupakan secret menurut namanya (`.env`, private key) ditolak (`SENSITIVE_FILE`; bila SRC sendiri bernama begitu, sebelum komando membaca pod), file teks ditulis dengan nilai secret-nya `[hidden]`, dan file biner atau yang lebih besar yang memuat nilai vault ditolak; tidak ada yang ditulis bila ada file yang ditolak.
- Di Swarm, `docker run`, `create`, dan `service create|update` yang memberi container akses ke server (`--privileged`, `--cap-add`, device, jaringan atau proses host, `--volumes-from`, bind `/`, socket docker, folder sistem atau kredensial) juga butuh `--allow-dangerous`, begitu juga `plugin install|create|enable|set` dan `volume create` yang berupa folder host.
- Berhenti di `--timeout` (default 5 menit). Watch (`get -w`) atau follow (`logs -f`) yang berakhir di sana berakhir dengan normal. `logs -f` mencetak baris saat datang dan mengikuti semua pod terpilih sekaligus (`--max-log-requests`, 5 secara default).
- File stack Swarm dikirim ke manager sebagai file yang sudah ada di sana: taruh di manager, lalu `stack deploy -c FILE` membacanya di sana. Raw tidak bisa mengirim file lewat standard input.
- Sesi punya perintah sendiri: `cluster kubernetes tunnel start` (port-forward) dan `cluster kubernetes shell` (`exec -it`).
- Perintah yang tidak dikenalnya mendapat "did you mean". Perintah yang dikenalnya ada di [Referensi](#reference).

## Batasan

- `cluster kubernetes raw` mengenal perintah kubectl sendiri, bukan plugin kubectl (krew). `edit` ditolak (ambil YAML, ubah, lalu `apply -f`), dan dari `config` hanya `current-context` dan `get-contexts` yang berfungsi.
- komando tidak bisa tahu service account mana di luar `kube-system` yang punya hak besar (namespace milik operator sendiri, `argocd`, `flux-system`), dan tidak tahu bila namespace default sebuah kubeconfig adalah `kube-system`.
- Helm: komando hanya membaca release; install, upgrade, dan rollback tetap di `helm`.

## Pemecahan masalah

| Kode | Artinya | Yang perlu dilakukan |
|------|---------|----------------------|
| `TOOL_MISSING` (exit 3) | program login yang disebut kubeconfig tidak terinstal | instal; kesalahan menampilkan `installHint` milik kubeconfig |
| `LOGIN_FAILED` (exit 4) | program login berjalan tetapi tidak bisa login | seseorang login dengan program itu, lalu jalankan lagi |
| `CONN_UNREACHABLE` (exit 4) | API server tidak menjawab | `komando test prod-k8s`, dan periksa jalur `--via` atau VPN-nya |
| `K8S_FORBIDDEN` (exit 4) | user kubeconfig tidak boleh melakukan ini (Helm: mendaftar Secret) | beri user itu haknya, atau sebut satu namespace dengan `--namespace` |
| `K8S_INVALID` (exit 2) | cluster menolak permintaan atau file sebagaimana ditulis | baca kata-kata cluster di pesan; perbaiki YAML atau selector `-l` |
| `K8S_POD_NOT_FOUND` (exit 3) | workload tidak punya pod yang berjalan untuk dibaca atau dijalankan di dalamnya | `komando cluster kubernetes raw prod-k8s -- get pods -n shop` |
| `NOT_SWARM_MANAGER` (exit 3) | server bukan manager Swarm | sebut sebuah manager; `komando host ssh exec swarm1 --read-only -- docker node ls` menunjukkan apakah server itu manager |
| `ROLLOUT_FAILED` (exit 5), `ROLLOUT_TIMEOUT` (exit 7) | versi baru tidak naik | `komando cluster kubernetes raw prod-k8s -- describe deployment/api -n shop`, lalu `-- rollout undo` |
| `HIDDEN_VALUE` (exit 2) | file memuat nilai yang disembunyikan komando dari agen AI | hilangkan entri tersembunyi, atau ubah satu field dengan `cluster kubernetes raw ... --write -- set image` atau `patch` |
| `NEEDS_TERMINAL` (exit 2) | `cluster kubernetes shell` butuh seseorang | agen dan script memakai `cluster kubernetes exec` |

## Referensi

Perintah kubectl yang dikenal `cluster kubernetes raw`:

| Kelompok | Perintah |
|----------|----------|
| Baca | `get` (tabel server, `-o wide\|name\|json\|yaml\|jsonpath=...\|custom-columns=...`, `-w`, `-l`, `-A`), `describe`, `logs`, `events`, `top`, `explain`, `version`, `api-resources`, `api-versions`, `cluster-info`, `auth can-i`, `auth whoami`, `wait` |
| Rollout | `rollout status\|history\|undo\|restart\|pause\|resume`, `set image`, `scale` |
| Ubah | `apply`, `diff`, `create` (`-f`, namespace, configmap, secret, deployment, job, cronjob, service, role, rolebinding, token), `replace`, `delete`, `patch`, `label`, `annotate` |
| Node | `cordon`, `uncordon`, `drain`, `taint` |
| Pod | `run`, `exec`, `cp`, `debug` |
| Lainnya | `certificate approve\|deny`, `config` |
