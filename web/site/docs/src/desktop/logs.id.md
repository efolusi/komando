Tab **Logs** membaca apa yang dicatat server selama berjalan: system journal-nya, log satu service, atau sebuah file log. Anda bisa membaca baris terakhir. Mengikuti baris baru saat masuk belum ada di aplikasi. {coming:held-screens}

## Baca log

1. Buka server dan klik tab **Logs**.
2. Di menu pertama, pilih apa yang dibaca:
   - **System Journal**: semua yang dicatat systemd di server. Ini pilihan bawaan.
   - **Service…**: log satu service. Ketik namanya, misalnya `nginx`, lalu tekan Return.
   - **Log file…**: sebuah file. Ketik path lengkapnya, misalnya `/var/log/nginx/error.log`, lalu tekan Return.
3. Di menu kedua, pilih jumlahnya: **Last 100 lines**, **Last 200 lines** (bawaan), **Last 1,000 lines**, atau rentang waktu: **Last 15 minutes**, **Last hour**, atau **Last 24 hours**. File log tidak punya waktu, jadi pilih jumlah baris untuknya.

Setiap baris menampilkan waktu, program yang menulisnya, dan teksnya. Peringatan tampil kuning dan galat tampil merah. Baris terbaru ada di bawah.

{shot:server-logs|Tab Logs di web-1: system journal, 200 baris terakhir.}

## Ikuti baris baru

Mengikuti belum ada di aplikasi: status bar menulis "Follow: Belum ada di komando versi ini." Klik **Refresh** (⌘R) untuk membaca ulang, atau ikuti log lewat command line (lihat di bawah).

## "Cut short"

Bila server punya lebih banyak baris daripada yang Anda minta, status bar memberi tahu, misalnya "Cut short: only the last 200 lines. Pick more lines to see further back." Pilih angka lebih besar di menu kedua untuk membaca lebih jauh ke belakang.

## Bila ada yang salah

- Hanya sebagian log yang tampil: banner kuning menulis "You see only what this login user may read. The log may hold more.", dengan **Read with sudo**. Tombol ini membaca ulang sumber itu lewat `sudo` di server.
- komando gagal: banner merah dengan pesan dan sarannya, dan **Try Again**. Bila log butuh root, banner juga punya **Read with sudo**.

## Di command line

`komando snippet exec logs web-1 --var unit=nginx` membaca journal sebuah service, `komando host ssh exec web-1 --sudo -- tail -n 200 PATH` membaca sebuah file, dan `journalctl -f` di `komando host ssh shell web-1` mengikuti log yang terus bertambah.
