## Settings

Settings berisi alamat dan versi mesin komando, **Forget This Computer** (**Forget This Mac** bila komando berjalan di Mac Anda; **Leave the Demo** di demo), **Import from a Computer…**, **Remove Imported Inventory** setelah Anda mengimpor sesuatu, **Upgrade**, dan Anthropic API key untuk agen (**Save Key**).

**Forget This Computer** membawa Anda kembali ke Welcome. Tombol ini juga menghapus key yang dibuat ponsel ini untuk mesin itu. Pakai juga saat mesin itu dibangun ulang dan identitasnya berubah.

### Notifikasi

Nyalakan **Notify Me** di Settings untuk diberi tahu saat forward berhenti, selama aplikasi terbuka. Notifikasi menyebut di mana kejadiannya dan apa yang terjadi. Notifikasi tidak pernah menampilkan perintah. Pemberitahuan background job yang selesai segera hadir, bersama layar Jobs. {coming:held-screens} Saat lock screen menyembunyikan pratinjau (**Show Previews** di Settings › Notifications pada iPhone), notifikasi hanya menulis "Open Komando to see what changed."

### Bawa inventaris Anda

**Import from a Computer…** membawa apa yang diketahui komando di sebuah komputer, disegel supaya hanya ponsel ini yang bisa membukanya.

1. Ketuk **Make a New Key**, lalu **Copy Key** atau **Share Key File…**.
2. Di komputer, jalankan `komando export --for-phone --to phone.kmdseal`. Perintah ini meminta key dan mencetak enam kata.
3. Di ponsel, ketuk **Choose File…** dan pilih filenya. Bandingkan enam kata itu dengan yang dicetak komputer. Bila cocok, ketuk **Words Match, Import**. Bila berbeda, itu bukan file yang Anda buat: jangan diimpor.

Untuk menghapusnya lagi dari ponsel, ketuk **Remove Imported Inventory** di Settings. Aplikasi bertanya dulu "Remove the imported inventory?". Server, koneksi, kata sandi, dan key yang Anda impor keluar dari ponsel, bersama key yang menyegelnya. komando di komputer tetap menyimpan salinannya sendiri, dan Anda bisa mengimpor lagi kapan saja.
