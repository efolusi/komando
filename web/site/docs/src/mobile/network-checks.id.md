## Read key dan Network checks

Ponsel memakai dua key, keduanya di chip amannya:

- **Read key** bekerja tanpa Face ID. Key ini hanya bisa membaca.
- **Change key** hanya bekerja setelah Face ID. Key ini dipakai saat Anda mengubah sesuatu.

Dengan komando 0.15.0 dan yang lebih baru, read key juga dijauhkan dari jaringan. Key ini bisa membaca kondisi server Anda, tetapi tidak bisa membuat server atau komputer komando menghubungi alamat lain. Jadi read key yang dicuri atau ditipu tidak bisa mengirim data Anda ke tempat lain.

### Yang berjalan tanpa Network checks

- Home, Targets, dan Activity.
- **Test Connection**.

**Right now** di server (CPU, memori, dan disk), pemeriksaan cepat **Health** dan **Disk** yang dibaca dengan cara ini, dan pemeriksaan **Services** belum ada di aplikasi. {coming:held-screens}

### Yang butuh Network checks

- Network checks, seperti `curl` atau `nc` yang dijalankan di server, yang menjangkau jaringan dari sana.
- Menjalankan snippet selain health dan disk dari Shortcuts.

Tanpa Network checks, pemeriksaan seperti itu berhenti dan memberi tahu, dengan pesan dari komando sendiri. Tidak ada yang berjalan.

### Nyalakan Network checks

Network checks adalah sakelar di Welcome, di atas **Copy Both Lines**. Awalnya mati.

1. Di Settings, ketuk **Forget This Computer** (**Forget This Mac** bila komando berjalan di Mac Anda), atau mulai dari Welcome.
2. Nyalakan **Network checks**.
3. Ketuk **Copy Both Lines**.
4. Di komputer komando, buka `~/.ssh/authorized_keys`. Hapus baris read lama milik ponsel, lalu tempel baris-baris baru.
5. Di ponsel, ketik alamatnya lalu ketuk **Connect**.

Settings lalu menulis apa yang boleh dilakukan read key: "Reads only, no network" atau "Reads, with network checks".

### Saat baris dan sakelar tidak cocok

Saat memasangkan, aplikasi memeriksa bahwa baris read key di komputer komando cocok dengan sakelarnya. Bila tidak cocok, tidak ada yang dipasangkan dan aplikasi menulis, misalnya, "The read key's line on mac-mini does not allow network checks, but Network checks is on here." Ini terjadi bila baris lama untuk key yang sama masih ada di `authorized_keys` (baris pertama yang berlaku), atau bila Anda mengubah sakelar setelah menyalin baris-barisnya.

Hapus baris lama dan tempel lagi baris-barisnya, atau ubah sakelar agar cocok dengan baris yang ingin Anda pertahankan.

### Setelah Anda memperbarui komando

Tarik ke bawah untuk refresh di ponsel. Ponsel membaca ulang versi komando setiap kali refresh, jadi Anda tidak perlu memasangkan lagi.

Dengan komando yang lebih lama dari 0.15.0, tidak ada yang berubah: read key membaca seperti sebelumnya, sakelar tidak berpengaruh, dan Settings menulis "Reads only".
