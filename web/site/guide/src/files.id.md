Salin file antara Mac ini dan sebuah server, atau dari satu server ke server lain, dan lihat setiap salinan selesai.

## Buka Files

- Klik **Files** di sidebar (⌘4). Files menampilkan dua sisi yang terakhir Anda pakai.
- Di **Hosts**, klik ⋯ milik server (atau klik kanan barisnya) dan pilih **Files**. Di terminal, klik ⋯ di toolbar dan pilih **Files**. Atau tekan ⌘K lalu ketik nama server ("Open Files on web-1").
- Untuk koneksi storage (SFTP, S3, dan sejenisnya), pilih **Browse Files** di ⋯ barisnya di **Connections**.

Files punya dua sisi, dengan daftar **Transfers** di bawahnya. Tiap sisi menampilkan This Mac, sebuah server, atau sebuah koneksi storage. Server atau storage yang Anda buka dari sebuah menu masuk ke sisi kanan, dengan This Mac di kiri. Klik nama di bagian atas sebuah sisi, yang punya dua panah kecil, untuk memilih apa yang ditampilkan sisi itu. Panah melingkar di antara tombol salin menukar kedua sisi.

Di bawah namanya, tiap sisi punya **Home**, **Up one folder** (⌘↑), folder-folder dari path-nya (klik salah satunya untuk membukanya), dan ikon mata yang menampilkan file tersembunyi (⇧⌘.). Klik dua kali sebuah folder untuk membukanya. Klik ujung path yang kosong untuk mengetik path, atau tekan ⇧⌘G.

{shot:files/files|Files untuk web-1: Mac ini di kiri, server di kanan, dan daftar Transfers di bawah.}

Folder server ditampilkan hanya-baca. Komando membacanya dengan `host ssh exec --read-only`.

## Salin file

1. Pilih satu file atau folder, atau lebih, di salah satu sisi.
2. Klik **Copy to web-1** untuk mengirimnya dari This Mac ke server, atau **Copy to This Mac** untuk membawanya kembali. Nama tombolnya menyebut ke mana salinan pergi. Pintasannya ⌥⌘→ (kiri ke kanan) dan ⌥⌘← (kanan ke kiri). Di jendela yang sempit tombol hanya menampilkan panahnya, dan namanya ada di tooltip. Anda juga bisa menyeret pilihan ke sisi lain. Dua sisi yang sama-sama menampilkan This Mac tidak bisa saling menyalin: pakai Finder.
3. Tiap salinan mendapat baris di bawah **Transfers**: itemnya, ke mana perginya, dan satu kata di kanan. **Done** bila selesai, **Asks first** selama komando menunggu jawaban ya dari Anda, atau alasan kegagalannya, berwarna merah.

Tiap baris punya satu tombol: **Cancel** selama salinan berjalan, **Retry** setelah gagal atau dibatalkan, dan **Show** setelah selesai. **Show** membuka foldernya di Finder, atau Files di server tujuannya. **Clear Finished** mengosongkan daftar. Panah di bagian kepala melipat daftar.

Seret file dari Finder ke sisi server atau storage untuk mengunggahnya, atau dari salah satu sisi itu ke Finder untuk mengunduhnya. Folder dikirim utuh.

Centang **Only copy changed files** untuk mengirim hanya file baru dan file yang berubah dari sebuah folder. Ini butuh This Mac di salah satu sisi. Di jendela yang sempit pilihan ini ada di ⋯.

## Ubah file di This Mac atau di storage

Klik kanan sebuah item, atau pilihan, untuk membuka menunya. Menu itu bekerja pada item yang Anda klik, atau pada seluruh pilihan bila item itu bagian darinya.

- **Copy to …**: penyalinan di atas.
- **Rename…** (satu item) dan **Move…**: di This Mac dan di storage. Di bucket (S3, Google Cloud Storage, Azure Blob) keduanya tidak ditawarkan untuk folder.
- **Copy to a Group…** (satu item di This Mac): mengirimnya ke setiap server dalam sebuah grup. Pilih **Group** dan **Folder on each server**; folder juga punya **Only copy changed files**. Server yang dilindungi bertanya dulu, sekali.
- **Copy Paths**, **Reveal in Finder** (di This Mac), dan **Copy Link for 1 Hour** (file di storage).
- **New Folder…**: di This Mac dan di storage yang punya folder. Bucket tidak punya folder kosong, jadi tidak menawarkannya.
- **Delete…**: di This Mac item dipindahkan ke Trash, ditanyakan dulu, dan Anda bisa mengembalikannya. Di storage Komando bertanya dulu dengan perintah komando yang persis, menulis "This can't be undone", dan tombolnya **Delete**.

File server tidak bisa di-rename, dipindahkan, dihapus, atau diberi folder baru dari Files: status bar menulis "Changing a server's files: Not in this version of komando." {coming:held-screens}

## Lainnya

Tombol ⋯ di kanan toolbar juga berisi **Go to Folder…**, **Show Hidden Files**, **Show Only web-1** (sisi yang dipakai, sendirian), dan **Reload**.

## Bila ada yang salah

- Server atau storage yang dilindungi: status bar menulis "web-1 is protected: changes ask first". Salinan yang menambah atau mengganti file, dan perubahan dari menu, bertanya dulu, dengan perintah komando yang persis dan **Run Anyway**. **Cancel** membuat barisnya bertulis "Not uploaded".
- Download ke file yang sudah ada di Mac ini bertanya "Replace app.log on this Mac?" dengan **Replace**.
- Salinan yang gagal menulis alasannya, dengan warna merah, di barisnya sendiri. **Retry** menjalankan salinan yang sama lagi.

## Salin antara dua server

Pilih server di tiap sisi lalu salin silang: komando menyalin file dari satu server ke server lain, lewat Mac ini, dan tidak menyimpan apa pun di sini. **Only copy changed files** hanya bisa dipakai bila Mac ini ada di salah satu sisi.

## Di command line

`komando copy` (dengan `-r` untuk folder dan `--sync` untuk menyamakan folder) melakukan hal yang sama, dan `komando host ssh exec web-1 --read-only -- ls -la PATH` (atau `cat PATH`) mencantumkan dan membaca file di server.
