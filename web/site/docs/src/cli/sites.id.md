# Situs web

Simpan halaman web yang sering dibuka dengan nama, beserta rute yang menjangkaunya, misalnya dashboard di balik bastion atau jaringan privat.

Simpan halaman web yang sering Anda buka dengan nama, beserta rute yang menjangkaunya: dasbor internal di balik bastion, halaman admin di jaringan privat, halaman status di internet. Situs yang disimpan didaftar, dikelompokkan, diberi tag, diganti namanya, dilindungi, dan dihapus seperti entri lain. [Semua dokumen](README.md)

## Menyimpan situs

```bash
komando site web add grafana https://grafana.corp.example/d/overview --via bastion
komando site web add wiki https://wiki.corp.example/
komando site web list
```

- Alamat diawali `https://` atau `http://`. Halaman di dalamnya (`/d/overview`) adalah tempat situs dimulai; query (`?team=ops`) ikut disimpan.
- **Alamat tidak memuat nama user dan kata sandi.** `https://alice@host/` dan `https://alice:secret@host/`, serta `password=` di query-nya, ditolak dengan `SITE_URL_INVALID`; teksnya tidak pernah mengulang apa yang Anda ketik. Kata sandi sebuah halaman disimpan di Vault, bukan di alamatnya.
- `--via` menyebut rutenya: server (bastion) atau VPN, seperti entri lain ([Server privat dan tunnel](tunnels.md), [VPN](vpn.md)). Tanpanya, halaman dijangkau dari komputer ini. Selama sebuah situs menyebut server atau VPN, server atau VPN itu tidak bisa dihapus (`HOST_IN_USE`, `VPN_IN_USE`).
- Situs dengan alamat privat (alamat IP, `localhost`, nama dengan satu label atau berakhiran `.lan`, `.local`, atau `.internal`) dan tanpa `--via` disimpan seperti yang lain. Halaman ini tidak menolaknya. Situs belum menyimpan login; bila nanti menyimpannya, login tidak akan diisikan ke situs yang beralamat privat dan tanpa rute.
- Tambahkan `--group`, `--tag`, `--label`, dan `--notes` seperti pada entri lain, dan `--protected` agar setiap perubahan padanya meminta jawaban ya lebih dulu.

## Origin

Origin sebuah situs adalah skema, host, dan port, tidak lebih: tanpa path, tanpa query, tanpa nama user.

| Yang Anda ketik | Origin-nya |
|---|---|
| `https://Grafana.Corp.Example:443/d/overview?x=1` | `https://grafana.corp.example` |
| `http://grafana.corp.example:80/` | `http://grafana.corp.example` |
| `https://grafana.corp.example:8443/` | `https://grafana.corp.example:8443` |
| `http://127.1:3000/` | `http://127.0.0.1:3000` |
| `https://[::1]/` | `https://[::1]` |

Port dihilangkan bila itu port bawaan skemanya (443 untuk `https`, 80 untuk `http`). Host ditulis dengan satu cara: huruf kecil, nama dalam huruf lain sebagai bentuk `xn--`, tanpa titik di akhir (alamat disimpan tanpanya), alamat IP seperti yang dibaca browser (`127.1` adalah `127.0.0.1`). Alamat IPv6 yang sebenarnya alamat IPv4 (`[::ffff:127.0.0.1]`) ditolak: tulis alamat IPv4-nya. Alamat yang tidak bisa dibaca dengan satu cara ditolak, tidak ditebak. `list` dan `show` mencetak origin di JSON sebagai `origin`.

## Melihat, mengubah, memeriksa

```bash
komando site web show grafana -o json
komando site web edit grafana --url https://grafana.corp.example/d/other --via bastion,jump
komando site web edit grafana --add-tag dashboards
komando site web rename grafana grafana-prod
komando site web test grafana
komando site web remove wiki
komando list kind:web
```

- `test` memeriksa bahwa rutenya aktif dan host menjawab di port-nya. Perintah ini tidak mengirim permintaan ke halamannya, jadi tidak membaca isi halaman; `komando test @group` juga menjangkau situs.
- `remove` hanya melupakan situsnya.

Situs belum menyimpan login: isinya alamat dan rute.

## Kesalahan

| Kode | Artinya |
|---|---|
| `SITE_URL_INVALID` (2) | Alamat memuat nama user atau kata sandi, tidak punya host, port yang salah, atau host yang tidak bisa dibaca. |
| `HOST_IN_USE`, `VPN_IN_USE` (8) | Sebuah situs masih menjangkau halamannya lewat server atau VPN itu. |

Semua kode kesalahan: [Kode kesalahan](error-codes.md).
