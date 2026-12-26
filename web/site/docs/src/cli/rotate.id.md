# Rotasi key dan kata sandi, dan saat seseorang pergi

Ganti key atau kata sandi di semua tempat Komando memakainya, dengan urutan yang benar, dan cabut akses saat seseorang pergi.

## Rotasi key SSH

Buat key baru, pasang di server, pastikan setiap server bisa login dengannya, dan baru setelah itu cabut key lama:

```bash
komando credential key create deploy-2                          # pasangan key baru, disegel di penyimpanan komando
komando credential key install deploy-2 @web --set-default    # di server, dan sejak itu komando login dengannya
komando test @web                                 # setiap server tetap bisa login
komando credential key uninstall deploy @web --dry-run          # berapa baris yang dimiliki key lama
komando credential key uninstall deploy @web                    # cabut key lama dari server
komando credential key remove deploy                             # lalu dari komando (ditolak selama ada server yang memakainya)
```

Jika diketik tanpa argumen, `komando credential key install` menanyakan key, lalu server.

Key yang dipakai server dengan user berbeda punya satu salinan per user (`deploy-admin` di samping `deploy`; `komando credential key list` menampilkannya). Setiap salinan dirotasi dan dihapus dengan namanya sendiri: `credential key remove deploy` tidak menyentuh `deploy-admin`.

`credential key uninstall` berhenti sebelum mencabut key yang masih dipakai Komando sendiri untuk login (Anda akan mengunci diri sendiri). Di terminal, ketik nama key itu untuk melanjutkan. Agen AI atau script menambahkan `--allow-dangerous` setelah seseorang setuju.

## Rotasi kata sandi server

Ganti kata sandi di server seperti biasa, lalu berikan yang baru ke Komando. Nilai lama diganti di bawah nama yang sama, jadi setiap server yang memakainya ikut berubah:

```bash
komando host ssh edit web1 --ask-password        # ketik yang baru (disimpan sebagai credential:web1-pass)
komando test web1
```

Untuk kata sandi yang dipakai bersama oleh beberapa server, jalankan `komando credential password add NAME` dengan nama secret-nya (`komando credential list` menunjukkan apa yang memakai tiap secret).

## Rotasi kata sandi database

Simpan kata sandi baru dengan nama baru, minta database menerimanya, arahkan conn ke sana, periksa, lalu hapus yang lama:

```bash
komando credential password add prod-db-pass-2                                 # kata sandi baru, diketik sekali
komando database postgres user edit prod-db app --credential prod-db-pass-2 --allow-dangerous   # database menerimanya (sebagai verifier SCRAM)
komando database postgres edit prod-db --credential prod-db-pass-2    # sejak itu komando login dengannya
komando test prod-db
komando credential password remove prod-db-pass                                    # yang lama
```

Pada conn yang dilindungi, `database postgres user edit` dan `database postgres edit` bertanya dulu kepada Anda di terminal. Agen AI atau script menambahkan `--yes` setelah seseorang setuju (lihat [Keamanan](safety.md#what-needs-a-yes)).

## Saat seseorang pergi

1. Cabut SSH key mereka dari setiap server, lewat file public key atau barisnya:

   ```bash
   komando credential key uninstall ~/keys/alice.pub all --dry-run
   komando credential key uninstall ~/keys/alice.pub all
   ```

2. Kunci akun mereka sendiri di server (atau hapus nanti):

   ```bash
   komando host ssh exec all --sudo -- usermod --lock alice
   ```

3. Ganti setiap kata sandi yang mereka tahu: `komando credential list` menunjukkan tiap secret dan apa yang memakainya; rotasi seperti di atas.
4. Apakah mereka tahu passphrase vault? Beri passphrase baru: `komando config vault passphrase` (lalu atur `KOMANDO_VAULT_PASS` yang baru di setiap tempat yang memakainya).
5. Lihat apa yang mereka lakukan dengan Komando:

   ```bash
   komando audit list --actor alice --since 30d
   ```

`--actor` cocok dengan nama di `KOMANDO_ACTOR`, agen AI (`claude`, `codex` ...), atau akun komputer yang menjalankan Komando.

## Batasan

- `credential key remove` ditolak selama masih ada server yang memakai key itu: arahkan server tersebut ke key baru dulu (`credential key install --set-default` melakukannya).
- `credential key uninstall` menghapus key dari `~/.ssh/authorized_keys` milik user yang dipakai login, atau milik `--user NAME` (dengan sudo). Key di file user lain tidak disentuh.
- `audit list --actor` hanya menemukan apa yang dilakukan lewat Komando.

## Pemecahan masalah

| Kode error | Artinya | Yang perlu dilakukan |
|-------|---------|----------------------|
| `POLICY_BLOCKED` (exit 6) | `credential key uninstall` pada key yang dipakai Komando untuk login | deploy key lain dengan `--set-default` dulu |
| `KEY_IN_USE` (exit 8) | `credential key remove` pada key yang masih dipakai server | arahkan server ke key lain dulu |
| `KEY_EXISTS` (exit 8) | `credential key create` ke nama yang sudah dipakai | pilih nama lain, atau jalankan `komando credential key remove NAME` dulu |
| `PROTECTED_TARGET`, `PROTECTED_TARGET` (exit 6) | perubahan di server atau conn yang dilindungi | di terminal, Komando bertanya dulu; script menambahkan `--yes` |
| `AUTH_FAILED` (exit 4) | key atau kata sandi baru tidak bisa login | periksa sebelum mencabut yang lama; lihat [Hasil dan kesalahan](output.md#troubleshooting) |
