> Tab Updates saat ini hanya membaca. Memasang update dan tombol Reboot belum ada di aplikasi. {coming:held-screens}

Tab **Updates** menampilkan update yang sedang ditunggu server, yang security lebih dulu. Tab ini juga memberi tahu saat server perlu reboot untuk menyelesaikan update.

## Lihat yang sedang menunggu

Buka server dan klik tab **Updates**. Komando menanyakan ke server update mana yang menunggu; ini tidak mengubah apa pun.

**Updates waiting** menampilkan setiap paket: namanya, versi terpasang, versi baru, dan jenisnya. Update security bertanda **Security** dan tampil paling atas. Baris di bawah judul menulis jumlahnya, misalnya "12 updates, 3 of them for security."

**About these updates**, di kanan, menulis alat apa yang memasang paket di server (apt, dnf, dan sejenisnya), seberapa lama daftar paketnya, apakah server perlu reboot, dan service mana yang perlu di-restart setelah update.

Bila tidak ada yang menunggu, tab menulis "web-1 is up to date" dan seberapa lama daftar paketnya.

{shot:server-updates|Tab Updates di web-1 saat tidak ada yang menunggu: Updates waiting, dan About these updates.}

## Ambil daftar terbaru

Server hanya tahu update yang ada di daftar paketnya. Bila daftarnya lama, klik **Refresh** di bawah About these updates. Tombol ini mengunduh daftar terbaru dan memeriksa lagi; tidak ada yang dipasang. Di server yang dilindungi, Komando bertanya dulu.

## Pasang update

Memasang update belum ada di aplikasi. Di tempat tombolnya akan berada, tab menampilkan **Install updates** dengan "Belum ada di komando versi ini." Tab ini tidak punya kotak **Allow changes**. Pasang lewat command line (lihat di bawah).

## Reboot saat update membutuhkannya

Saat update butuh reboot, kartu di atas menulis "web-1 needs a reboot to finish an update." dan alasannya, misalnya "The new Linux kernel starts after a reboot." Tombol **Reboot…** belum ada di aplikasi: kartu itu menulis "Belum ada di komando versi ini." Reboot server lewat command line.

komando tidak pernah me-reboot server dengan sendirinya.

Update security juga akan tampil di Home. {coming:home-updates}

## Saat tidak bisa

- Sebagian alat paket (apk, zypper, pacman) tidak bisa menyebut update mana yang security lewat komando: daftarnya lalu tidak punya kolom **Kind**, dan baris di bawah judul hanya menghitung update.

## Baris System

Baris **System** di **About these updates**, serta **Right now**, **System**, dan **Up for** di Overview server, belum ada di aplikasi. {coming:held-screens}

## Di command line

`komando snippet exec pkg-security web-1` dan `komando snippet exec pkg-upgradable web-1` membaca hal yang sama, memasang lewat `komando host ssh exec web-1 --sudo -- apt-get install -y --only-upgrade PACKAGE`, dan reboot adalah `komando host ssh exec web-1 --sudo -- systemctl reboot`.
