> Tab Containers saat ini hanya membaca. Me-restart, menghentikan, dan menjalankan container belum ada di aplikasi. {coming:held-screens}

Server yang menjalankan Docker punya tab **Containers**. Tab ini menampilkan container, status dan log tiap container. Server tanpa Docker tidak punya tab Containers.

## Lihat container

1. Buka server dan klik tab **Containers**.
2. Klik sebuah container. Di kanan: statusnya, port, kapan dibuat, CPU dan memori, ID-nya, dan 200 baris log terakhirnya, yang terbaru di bawah. **Refresh** membaca ulang.

Chip menyaring daftar: **All**, **Running**, **Stopped**, dan **Restarting** dengan angka selama ada container yang terus restart. Tombol ⋯ milik container berisi **Copy Name** dan **Copy ID**.

{shot:containers/containers|Tab Containers di web-1, dengan shop-api terpilih dan baris log-nya.}

## Restart, stop, atau start container

Restart, Stop, dan Start belum ada di aplikasi: halaman container menulis "Start, Stop and Restart: Belum ada di komando versi ini." Jalankan lewat command line (lihat di bawah). {coming:held-screens}

## Image dan ruang kosong

Pilih **Images** di atas daftar untuk melihat image yang tersimpan di server, ukurannya, dan container mana yang memakai tiap image.

Tombol ⋯ di atas daftar berisi **Free Up Space…**. Sheet ini menampilkan apa yang akan dihapus (container yang berhenti, image tanpa nama, build cache) dan berapa ruang yang kosong. Tidak ada yang dihapus: sheet menulis "Freeing it: Belum ada di komando versi ini." Volume dan data di dalamnya selalu tetap.

## Bila ada yang salah

- "Docker would not let deploy in": user login tidak diizinkan memakai Docker. Banner menulis "Ask whoever runs web-1 to give deploy access to Docker."
- komando gagal: banner merah dengan pesannya dan **Try Again**.

## Di command line

`komando snippet exec docker-ps web-1` menampilkan container yang berjalan dan `komando snippet exec docker-logs web-1 --var container=api` membaca log sebuah container; compose, restart, dan pembersihan berjalan lewat `komando host ssh exec web-1 -- docker ...`.
