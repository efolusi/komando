Snippet adalah perintah tersimpan yang punya isian kosong, misalnya "restart a service". Jalankan pada satu server atau satu grup, dan lihat jawaban tiap server. Komando datang dengan snippet siap pakai, dan Anda bisa menyimpan snippet sendiri.

## Menjalankan snippet

1. Buka **Snippets** di sidebar. Chip menyaring daftarnya: **All**, **Saved**, dan **Ready-made**. Seret garis di samping daftar untuk melebarkan atau menyempitkannya; klik dua kali mengembalikannya.
2. Klik sebuah snippet. Snippet menampilkan namanya, label yang menyebut apakah ia **Changes the server** atau **Read-only** (dan "sudo" jika memakai sudo), serta perintahnya dengan isian kosong, misalnya `{{service}}`.
3. Isi setiap isian kosong.
4. Di **Run on**, pilih server atau grup, misalnya `@production`.
5. Klik **Run on @production** (⌘↩).

Hasilnya terbuka sebagai tab: berapa server yang berhasil dan gagal, lalu tiap server dengan **Done** atau **Failed** beserta output-nya. **Run Again** menjalankannya lagi.

Cara lain:

- Klik kanan sebuah snippet dan pilih **Run On**, lalu sebuah server.
- Di **Servers**, ⋯ pada server punya **Run Snippet** › **Choose a Snippet…**, dan ⋯ pada grup punya **Run Snippet on @production…**. Snippets terbuka dengan server atau grup itu sudah terpilih di **Run on**.
- Di terminal, ⋯ › **Run a Snippet** menjalankan satu snippet di server itu.

{shot:snippet-run|Hasil restart-nginx pada @production: tiga server Done, satu Failed beserta error-nya.}

## Server yang dilindungi

Jika ada server di grup yang dilindungi dan snippet itu mengubah server, komando bertanya dulu, "This target is protected", dengan perintah persisnya dan **Run Anyway**. Ia bertanya sebelum mulai, jadi snippet berjalan di semua server atau tidak sama sekali. **Cancel** menghentikan seluruh run. Snippet bertanda **Only reads** tidak bertanya.

> Satu jawaban ya berlaku untuk seluruh run: setiap perintah di snippet, dengan isiannya, di setiap server dalam grup. Pertanyaannya mungkin tidak menyebut semuanya satu per satu. Jadi baca seluruh snippet sebelum Anda klik **Run Anyway**: buka dengan **Edit…** (atau **Duplicate…** untuk snippet siap pakai), atau jalankan `komando snippet show restart-nginx` di Terminal. `komando snippet exec restart-nginx @production --dry-run` menunjukkan apa yang akan berjalan, tanpa mengubah apa pun.

## Menyimpan snippet sendiri

1. Klik **New Snippet** di header.
2. Isi **Name**, **What it does**, dan **Command**. Tulis `{{name}}` untuk isian kosong dan `{{name=default}}` untuk isian dengan nilai bawaan.
3. **Only reads** awalnya mati, jadi snippet baru dianggap mengubah server sampai Anda menyalakannya. Nyalakan **Runs with sudo** jika perintahnya membutuhkannya; ia memakai kata sandi sudo server.
4. Klik **Save Snippet**.

## Mengubah atau menghapus snippet

⋯ di samping nama snippet, dan klik kanan pada barisnya, berisi **Copy Command**, **Duplicate…** untuk snippet apa pun (snippet siap pakai disalin, tidak pernah diubah), serta **Edit…** dan **Remove Snippet…** untuk snippet Anda sendiri. Menghapus bertanya dulu; tidak ada yang berubah di server Anda.

## Di command line

`komando snippet exec restart-nginx @production` melakukan hal yang sama.
