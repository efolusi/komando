Ponsel tidak menjalankan komando sendiri. Ponsel berbicara dengan mesin tempat komando berada, lewat SSH: sebuah server, atau Mac Anda dengan Remote Login menyala.

## Pasangkan ponsel

1. Buka aplikasinya. Aplikasi menulis "Komando on call".
2. Ponsel membuat dua key, disimpan di chip aman miliknya: satu yang "Reads, without Face ID" dan satu untuk "Changes, after Face ID". Biarkan **Network checks** mati kecuali Anda membutuhkannya (lihat [Read key dan Network checks](docs:mobile/network-checks#the-read-key-and-network-checks)). Ketuk **Copy Both Lines**.
3. Tambahkan dua baris itu ke `~/.ssh/authorized_keys` di mesin yang menjalankan komando. Setiap baris membuat komando yang menentukan apa yang boleh dijalankan key itu.
4. Di bawah "2. Where komando lives", ketik `user@address`-nya lalu ketuk **Connect**.
5. Pada kali pertama, ponsel menampilkan identitas mesin itu. Jalankan perintah yang ditampilkan di mesin itu, bandingkan, lalu ketuk **It Matches, Trust This Host**.

Ponsel harus punya passcode. Tanpa passcode, aplikasi menulis "Set a passcode first: Settings → Face ID & Passcode." komando di mesin itu harus versi 0.13.0 atau lebih baru; ponsel memberi tahu dengan jelas bila versinya lebih lama. Aturan jaringan untuk read key di bawah butuh komando 0.15.0.

Untuk melihat-lihat dulu, ketuk **Try the Demo**. Demo menampilkan server dan temuan contoh, tidak ada yang nyata.


## Bila pemasangan gagal

- Mesin tidak menerima key ponsel: tambahkan baris-barisnya lagi, persis seperti yang disalin.
