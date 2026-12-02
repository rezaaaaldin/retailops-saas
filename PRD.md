# Product Requirements Document (PRD)

## RetailOps --- Retail Operations & Business Intelligence Platform

**Dokumen:** PRD.md\
**Versi:** 1.0\
**Status:** Draft --- baseline untuk implementasi MVP\
**Tanggal:** 22 November 2026

------------------------------------------------------------------------

## 1. Ringkasan Produk

RetailOps adalah platform SaaS untuk membantu perusahaan retail
mengelola persediaan, aktivitas penjualan, dan memahami performa bisnis
melalui laporan serta analitik operasional yang terintegrasi.

RetailOps dirancang sebagai satu aplikasi yang dapat digunakan oleh
banyak perusahaan. Setiap perusahaan memiliki ruang data sendiri
sehingga produk, pengguna, stok, transaksi, dan laporan milik satu
perusahaan tidak dapat diakses oleh perusahaan lain.

Produk memiliki tiga area utama:

1.  **Inventory Management** --- pengelolaan produk, kategori, supplier,
    lokasi penyimpanan, stok, dan pergerakan persediaan.
2.  **Sales Management** --- pencatatan transaksi penjualan, item
    transaksi, pembayaran yang dicatat secara operasional, dan riwayat
    penjualan.
3.  **Retail Analytics** --- dashboard dan laporan untuk memahami
    penjualan, persediaan, produk, dan performa cabang.

RetailOps ditujukan untuk berbagai jenis usaha retail, dari toko
independen hingga bisnis dengan beberapa cabang. Produk harus cukup
generik agar tidak terkunci pada satu kategori retail.

### 1.1 Prinsip Produk

-   **Operational clarity:** pengguna dapat memahami kondisi stok dan
    penjualan tanpa proses yang rumit.
-   **Reliable records:** perubahan stok dan transaksi harus tercatat
    serta dapat ditelusuri.
-   **Tenant isolation:** data setiap perusahaan harus terisolasi.
-   **Location-aware operations:** stok dan penjualan selalu terkait
    dengan lokasi operasional.
-   **Useful analytics:** laporan harus membantu menjawab pertanyaan
    bisnis, bukan sekadar menampilkan banyak grafik.
-   **Progressive complexity:** fitur lanjutan hanya ditampilkan ketika
    relevan dengan konfigurasi perusahaan.

------------------------------------------------------------------------

## 2. Problem Statement

Bisnis retail membutuhkan pencatatan yang konsisten untuk mengetahui
produk yang tersedia, pergerakan stok, transaksi penjualan, dan performa
usaha. Ketika data tersebut tersebar di spreadsheet atau aplikasi
terpisah, pemilik dan pengelola kesulitan memperoleh gambaran
operasional yang utuh.

RetailOps bertujuan menyediakan satu sistem yang menghubungkan data
persediaan dan penjualan sehingga aktivitas operasional tercatat dengan
rapi dan hasilnya dapat dianalisis.

------------------------------------------------------------------------

## 3. Target Pengguna

### 3.1 Segmen Utama

-   Toko retail independen dengan satu lokasi operasional.
-   Bisnis retail kecil dan menengah yang memiliki beberapa cabang.
-   Pemilik usaha yang membutuhkan visibilitas atas penjualan dan
    persediaan.
-   Admin atau staf yang menjalankan aktivitas operasional harian.

### 3.2 Jenis Bisnis

RetailOps tidak dibatasi pada satu jenis produk. Contoh penggunaan
meliputi toko kelontong, toko pakaian, toko perlengkapan rumah, toko
elektronik, dan jenis retail lain yang memiliki katalog produk serta
transaksi penjualan.

Perbedaan kebutuhan khusus tiap industri tidak menjadi fokus MVP. Model
produk harus mendukung atribut produk umum, SKU, kategori, harga, stok,
dan satuan dasar.

------------------------------------------------------------------------

## 4. Tujuan dan Ukuran Keberhasilan

### 4.1 Tujuan MVP

1.  Perusahaan dapat mengatur profil dan struktur lokasi operasionalnya.
2.  Pengguna dapat mengelola katalog produk dan supplier.
3.  Pengguna dapat mencatat penerimaan, pengeluaran, penyesuaian, dan
    transfer stok yang relevan.
4.  Pengguna dapat mencatat transaksi penjualan per lokasi.
5.  Owner dan Admin dapat memantau kondisi bisnis melalui dashboard dan
    laporan.
6.  Perusahaan demo dapat memperlihatkan skenario single-location dan
    multi-branch secara realistis.

### 4.2 Indikator Keberhasilan Produk

MVP dianggap memenuhi tujuan awal apabila:

-   Perusahaan baru dapat disiapkan tanpa mengubah kode aplikasi.
-   Data antarperusahaan tidak dapat saling terlihat atau dimodifikasi.
-   Pengguna dapat menyelesaikan alur produk → stok → penjualan →
    laporan.
-   Saldo stok dapat direkonsiliasi dari riwayat pergerakan stok.
-   Transaksi yang sudah selesai tidak dapat diubah secara diam-diam.
-   Dashboard menampilkan angka yang konsisten dengan data transaksi dan
    persediaan.
-   Fitur cabang hanya muncul ketika perusahaan menggunakan lebih dari
    satu lokasi.

------------------------------------------------------------------------

## 5. Ruang Lingkup MVP

### 5.1 Termasuk dalam MVP

**A. Company & Workspace** - Pembuatan dan pengaturan profil
perusahaan. - Pengaturan nama perusahaan, logo (opsional), zona waktu,
mata uang, dan informasi dasar. - Pemisahan data berdasarkan
tenant/perusahaan. - Pengaturan struktur lokasi operasional. -
Pengelolaan pengguna dan role dalam perusahaan.

**B. Product & Catalog** - CRUD produk. - SKU atau kode produk yang unik
dalam satu perusahaan. - Nama produk, kategori, deskripsi opsional,
satuan, harga jual, dan status aktif. - Pengelolaan kategori produk. -
Pencarian, filter, dan pagination katalog. - Validasi agar SKU tidak
duplikat dalam satu perusahaan.

**C. Supplier** - CRUD supplier. - Nama supplier, kontak, nomor telepon,
email, alamat, dan catatan opsional. - Supplier dapat dikaitkan dengan
aktivitas penerimaan stok.

**D. Inventory** - Saldo stok per produk dan lokasi. - Penerimaan
stok. - Pengeluaran stok dengan alasan. - Penyesuaian stok dengan alasan
wajib dan jejak audit. - Riwayat pergerakan stok. - Peringatan stok
rendah berdasarkan batas minimum produk per lokasi (jika
dikonfigurasi). - Transfer stok antar lokasi untuk perusahaan
multi-location. - Status transfer: draft, in-transit (bila diperlukan
oleh desain implementasi), received, cancelled. - Stok tidak boleh
berubah tanpa catatan pergerakan yang sesuai.

**E. Sales** - Pembuatan transaksi penjualan pada lokasi aktif. -
Penambahan beberapa produk dalam satu transaksi. - Kuantitas, harga jual
saat transaksi, diskon tingkat item atau transaksi (jika diaktifkan),
subtotal, dan total. - Pencatatan metode dan status pembayaran secara
operasional. - Pengurangan stok berdasarkan transaksi yang berhasil
diselesaikan. - Riwayat transaksi dan detail transaksi. - Nomor
transaksi unik dalam perusahaan. - Pembatalan atau void transaksi
melalui proses yang tercatat, bukan penghapusan permanen.

**F. Retail Analytics** - Ringkasan penjualan. - Jumlah transaksi. -
Rata-rata nilai transaksi (average transaction value). - Produk terlaris
berdasarkan kuantitas dan/atau nilai penjualan. - Tren penjualan
berdasarkan hari, minggu, dan bulan. - Ringkasan stok dan produk dengan
stok rendah. - Nilai persediaan, jika metode valuasi yang dipilih telah
ditetapkan. - Filter rentang tanggal dan lokasi. - Perbandingan antar
lokasi untuk perusahaan multi-branch. - Ekspor laporan dasar ke CSV.

**G. Demo Environment** - Dua perusahaan demo dengan data historis
sekitar 12 bulan. - Akun demo untuk role Owner, Admin, dan Staff. - Data
demo tidak boleh bercampur dengan data tenant lain. - Skenario demo
harus menunjukkan perbedaan single-location dan multi-branch.

### 5.2 Tidak Termasuk dalam MVP

-   Billing, subscription, invoicing SaaS, dan payment gateway untuk
    menagih pelanggan RetailOps.
-   Integrasi marketplace atau e-commerce.
-   Integrasi akuntansi dan perpajakan.
-   Payroll dan human resource management.
-   Procurement workflow yang kompleks dan purchase order bertingkat.
-   Loyalty program, membership, dan customer CRM mendalam.
-   Prediksi permintaan, rekomendasi otomatis, atau AI forecasting.
-   Aplikasi mobile native.
-   Offline-first synchronization.
-   Serial number, batch/lot, expiry tracking, dan warranty tracking
    khusus industri.
-   Multi-currency dalam satu perusahaan.
-   Kustomisasi workflow per tenant.
-   Role Analyst terpisah.

Fitur yang tidak termasuk MVP tidak boleh dibangun sebagai bagian inti
tanpa keputusan produk baru.

------------------------------------------------------------------------

## 6. Struktur Perusahaan dan Lokasi

RetailOps harus mendukung dua konfigurasi perusahaan melalui satu
aplikasi.

### 6.1 Perusahaan A --- Single Location

Contoh: **Nusantara Mart**

-   Satu perusahaan.
-   Satu lokasi operasional utama.
-   Satu gudang utama pada konfigurasi demo awal.
-   Penjualan dan persediaan dicatat pada lokasi tersebut.
-   Tidak perlu menu pengelolaan cabang tambahan.
-   Dashboard menampilkan ringkasan perusahaan yang pada praktiknya sama
    dengan lokasi tunggal.

### 6.2 Perusahaan B --- Multi-Branch

Contoh: **Urban Living Store**

-   Satu perusahaan.
-   Dua cabang operasional.
-   Setiap cabang memiliki saldo stok sendiri.
-   Penjualan dikaitkan dengan cabang tempat transaksi terjadi.
-   Pengguna dengan izin yang sesuai dapat melihat ringkasan gabungan
    atau memfilter data per cabang.
-   Transfer stok antar cabang harus tercatat sebagai proses pengiriman
    dan penerimaan.

### 6.3 Keputusan Lokasi

-   Setiap perusahaan wajib memiliki minimal satu lokasi operasional.
-   Lokasi operasional adalah unit utama untuk mengaitkan transaksi
    penjualan dan saldo stok.
-   Perusahaan single-location tetap menggunakan entitas lokasi yang
    sama, tetapi antarmuka tidak perlu menampilkan fitur manajemen
    cabang yang tidak relevan.
-   Perusahaan multi-branch dapat memiliki lebih dari satu lokasi.
-   Istilah UI dapat menggunakan **Lokasi** sebagai istilah umum;
    gunakan **Cabang** ketika konteks bisnisnya memang cabang toko.
-   Jangan membuat dua implementasi aplikasi yang berbeda untuk
    single-location dan multi-branch.

### 6.4 Gudang

Untuk MVP, model data sebaiknya memisahkan lokasi operasional dan gudang
agar dapat dikembangkan. Namun, pengalaman awal dapat mengasumsikan satu
gudang utama per lokasi. Jangan memaksakan pengelolaan banyak gudang
jika belum dibutuhkan oleh alur MVP.

------------------------------------------------------------------------

## 7. Role dan Hak Akses

RetailOps menggunakan **tiga role utama**:

1.  Owner
2.  Admin
3.  Staff

Tidak ada role Analyst khusus. Kebutuhan dashboard, analisis, dan
laporan dimasukkan ke dalam kewenangan Admin dan Owner.

### 7.1 Owner

Pemilik perusahaan dan pemegang kendali tertinggi tenant.

-   Melihat seluruh data perusahaan.
-   Mengakses seluruh dashboard dan laporan.
-   Mengelola profil dan konfigurasi perusahaan.
-   Mengelola lokasi/cabang.
-   Mengelola pengguna dan menetapkan role.
-   Mengelola produk, kategori, supplier, dan persediaan.
-   Melihat, membuat, dan mengelola transaksi sesuai aturan sistem.
-   Melihat performa gabungan dan per lokasi.
-   Melihat audit log aktivitas penting.

Owner tidak boleh mengakses data tenant lain.

### 7.2 Admin

Pengelola operasional perusahaan.

-   Mengelola produk dan kategori.
-   Mengelola supplier.
-   Mengelola stok dan pergerakan persediaan.
-   Mengelola lokasi/cabang sesuai izin yang diberikan Owner.
-   Mengelola pengguna operasional sesuai kewenangannya.
-   Mencatat dan mengelola transaksi penjualan.
-   Mengakses dashboard, analitik, dan laporan.
-   Mengekspor laporan.
-   Melihat data seluruh perusahaan atau lokasi yang menjadi cakupan
    aksesnya.

Admin tidak boleh mengambil alih kepemilikan perusahaan atau menghapus
Owner utama.

### 7.3 Staff

Pelaksana aktivitas operasional harian.

-   Melihat katalog produk.
-   Melihat stok pada lokasi yang diizinkan.
-   Mencatat transaksi penjualan pada lokasi yang diizinkan.
-   Melakukan penerimaan atau pengeluaran stok jika diberikan izin.
-   Melihat riwayat transaksi dan aktivitas yang relevan dengan
    pekerjaannya.
-   Tidak memiliki akses ke konfigurasi perusahaan dan pengelolaan role.
-   Tidak memiliki akses otomatis ke laporan strategis seluruh
    perusahaan.

### 7.4 Pembatasan Akses Tambahan

Role menentukan tingkat kewenangan umum. Sistem juga harus mendukung
pembatasan berdasarkan modul dan lokasi tanpa membuat role baru.

Contoh: - Staff A hanya dapat melakukan penjualan di Cabang 1. - Staff B
dapat mencatat penerimaan stok di Cabang 2. - Admin dapat mengakses
seluruh cabang atau hanya cabang tertentu sesuai penugasan. - Owner
dapat melihat semua cabang.

Untuk MVP, permission tambahan dapat dibuat sebagai kumpulan izin
sederhana. Hindari membangun permission builder yang kompleks.

### 7.5 Prinsip Authorization

-   Semua pemeriksaan hak akses wajib dilakukan di backend/database,
    bukan hanya menyembunyikan tombol di frontend.
-   Pengguna hanya dapat mengakses tenant tempat akun tersebut menjadi
    anggota.
-   Cakupan lokasi harus divalidasi pada setiap operasi yang terkait
    lokasi.
-   Akses ditolak secara default jika izin tidak tersedia.
-   Perubahan role dan izin harus tercatat.

------------------------------------------------------------------------

## 8. User Stories dan Acceptance Criteria

### 8.1 Workspace dan Pengguna

**US-01 --- Mengatur perusahaan**

Sebagai Owner, saya ingin mengatur informasi perusahaan agar workspace
sesuai dengan identitas bisnis.

Acceptance criteria: - Owner dapat melihat dan mengubah informasi dasar
perusahaan. - Data perusahaan terikat pada tenant yang benar. - Field
wajib divalidasi. - Pengguna tenant lain tidak dapat membaca atau
mengubah profil perusahaan tersebut.

**US-02 --- Mengundang dan mengelola pengguna**

Sebagai Owner/Admin yang diberi izin, saya ingin mengelola pengguna agar
aktivitas dapat dibagi kepada tim.

Acceptance criteria: - Owner dapat menambahkan pengguna ke tenant. -
Role yang tersedia hanya Owner, Admin, dan Staff. - Pengguna hanya dapat
menjadi anggota tenant yang secara eksplisit mengundangnya. - Admin
tidak dapat menghapus atau menurunkan kewenangan Owner utama. -
Perubahan role tercatat dalam audit log.

### 8.2 Produk dan Supplier

**US-03 --- Mengelola produk**

Sebagai Admin, saya ingin menambahkan dan memperbarui produk agar
katalog selalu relevan.

Acceptance criteria: - Produk memiliki nama dan SKU/kode unik per
tenant. - Produk dapat dikelompokkan ke kategori. - Produk dapat
diaktifkan atau dinonaktifkan. - Produk yang sudah memiliki riwayat
transaksi tidak dihapus secara permanen melalui operasi normal. -
Perubahan harga tidak mengubah harga historis pada transaksi lama.

**US-04 --- Mengelola supplier**

Sebagai Admin, saya ingin menyimpan informasi supplier agar asal
penerimaan barang dapat ditelusuri.

Acceptance criteria: - Admin dapat membuat, melihat, memperbarui, dan
menonaktifkan supplier. - Supplier dapat dikaitkan dengan penerimaan
stok. - Supplier milik tenant lain tidak dapat dipilih.

### 8.3 Persediaan

**US-05 --- Melihat stok**

Sebagai Staff/Admin, saya ingin melihat stok produk pada lokasi yang
diizinkan agar dapat mengetahui ketersediaan barang.

Acceptance criteria: - Stok ditampilkan per produk dan lokasi. -
Pengguna tidak dapat melihat lokasi di luar cakupan izinnya. - Stok
rendah ditandai berdasarkan minimum stock yang dikonfigurasi. - Nilai
stok konsisten dengan ledger pergerakan stok.

**US-06 --- Mencatat pergerakan stok**

Sebagai Admin atau Staff yang diberi izin, saya ingin mencatat stok
masuk, keluar, dan penyesuaian agar catatan persediaan akurat.

Acceptance criteria: - Setiap pergerakan memiliki produk, lokasi,
kuantitas, jenis, waktu, dan pengguna pencatat. - Penyesuaian
membutuhkan alasan. - Kuantitas tidak boleh nol atau negatif. - Sistem
menolak pengeluaran stok yang melebihi stok tersedia, kecuali kebijakan
negative stock secara eksplisit diaktifkan. - Riwayat pergerakan tidak
dapat dihapus atau diubah tanpa mekanisme koreksi yang tercatat.

**US-07 --- Transfer stok antar cabang**

Sebagai Admin, saya ingin memindahkan stok antar lokasi agar persediaan
dapat diseimbangkan.

Acceptance criteria: - Transfer hanya tersedia jika tenant memiliki
lebih dari satu lokasi. - Lokasi asal dan tujuan harus berbeda. -
Transfer memiliki status dan riwayat. - Stok lokasi asal berkurang
sesuai aturan saat barang dikirim. - Stok lokasi tujuan bertambah ketika
barang diterima. - Transfer yang dibatalkan atau dikoreksi meninggalkan
jejak audit.

### 8.4 Penjualan

**US-08 --- Mencatat penjualan**

Sebagai Staff, saya ingin mencatat transaksi penjualan agar aktivitas
penjualan tersimpan dan stok terbarui.

Acceptance criteria: - Transaksi terikat pada tenant dan lokasi aktif. -
Transaksi dapat memiliki beberapa item. - Harga pada detail transaksi
disimpan sebagai snapshot. - Total dihitung oleh sistem, bukan dipercaya
dari nilai total yang dikirim frontend. - Transaksi yang berhasil
diselesaikan mengurangi stok secara konsisten. - Sistem mencegah stok
berkurang dua kali akibat pengiriman request berulang. - Nomor transaksi
unik dalam tenant.

**US-09 --- Melihat riwayat transaksi**

Sebagai Owner/Admin, saya ingin melihat dan memfilter transaksi agar
dapat meninjau aktivitas penjualan.

Acceptance criteria: - Transaksi dapat difilter berdasarkan tanggal,
lokasi, status, dan nomor transaksi. - Detail transaksi menampilkan
item, kuantitas, harga, diskon (jika ada), total, metode pembayaran, dan
status. - Transaksi yang dibatalkan tetap terlihat dengan status dan
alasan pembatalan.

### 8.5 Analytics

**US-10 --- Melihat ringkasan bisnis**

Sebagai Owner/Admin, saya ingin melihat dashboard agar dapat memahami
kondisi bisnis.

Acceptance criteria: - Dashboard menyediakan filter periode. - Dashboard
menampilkan total penjualan, jumlah transaksi, dan rata-rata nilai
transaksi. - Dashboard menampilkan tren penjualan. - Dashboard
menampilkan produk terlaris dan ringkasan stok. - Angka dashboard
mengikuti filter lokasi dan periode. - Pengguna hanya melihat data
sesuai cakupan tenant dan lokasi. - Nilai agregat dapat ditelusuri ke
data transaksi yang menjadi sumbernya.

**US-11 --- Membandingkan cabang**

Sebagai Owner/Admin perusahaan multi-branch, saya ingin membandingkan
performa cabang agar dapat memahami perbedaan kinerja.

Acceptance criteria: - Perbandingan cabang hanya muncul untuk tenant
dengan beberapa lokasi. - Data setiap cabang dapat ditampilkan
berdampingan. - Pengguna dapat memilih periode analisis. - Perbandingan
menggunakan definisi metrik yang sama untuk seluruh cabang.

**US-12 --- Mengekspor laporan**

Sebagai Owner/Admin, saya ingin mengekspor laporan agar dapat melakukan
analisis lanjutan.

Acceptance criteria: - Pengguna dapat mengekspor data sesuai filter
aktif. - File ekspor tidak memuat data tenant atau lokasi yang tidak
berhak diakses pengguna. - Kolom dan format angka konsisten dengan
tampilan laporan.

------------------------------------------------------------------------

## 9. Kebutuhan Dashboard dan Analitik

Dashboard harus mengutamakan keterbacaan dan konteks. Jangan menampilkan
semua metrik sekaligus tanpa prioritas.

### 9.1 Ringkasan Utama

-   Total penjualan dalam periode.
-   Jumlah transaksi.
-   Rata-rata nilai transaksi.
-   Produk terlaris.
-   Produk dengan stok rendah.

### 9.2 Analisis Penjualan

-   Tren penjualan berdasarkan waktu.
-   Penjualan berdasarkan produk/kategori.
-   Penjualan berdasarkan lokasi.
-   Jumlah transaksi dan rata-rata nilai transaksi.
-   Perbandingan dengan periode sebelumnya sebagai fitur opsional jika
    definisinya jelas.

### 9.3 Analisis Persediaan

-   Stok tersedia per produk dan lokasi.
-   Produk di bawah batas minimum.
-   Riwayat stok masuk dan keluar.
-   Pergerakan stok antar lokasi.
-   Nilai persediaan hanya ditampilkan jika metode penilaian persediaan
    telah disepakati dan diterapkan konsisten.

### 9.4 Definisi Metrik

Definisi metrik harus didokumentasikan dan digunakan konsisten di
seluruh dashboard, laporan, dan ekspor.

-   **Gross sales:** nilai penjualan sebelum pengurangan yang
    didefinisikan sistem.
-   **Net sales:** penjualan setelah diskon dan pengembalian/void sesuai
    aturan bisnis.
-   **Transaction count:** jumlah transaksi berstatus selesai dalam
    periode.
-   **Average transaction value:** net sales dibagi transaction count.
-   **Units sold:** total kuantitas item dari transaksi selesai,
    dikurangi kuantitas yang dikembalikan jika retur sudah didukung.

Jangan mencampur transaksi draft, gagal, atau dibatalkan ke dalam metrik
penjualan selesai.

------------------------------------------------------------------------

## 10. Alur Utama Produk

### 10.1 Setup Perusahaan

1.  Owner membuat atau menerima workspace perusahaan.
2.  Owner melengkapi profil perusahaan.
3.  Sistem membuat satu lokasi operasional utama.
4.  Owner menambahkan lokasi lain jika perusahaan memiliki cabang.
5.  Owner mengundang Admin dan Staff.
6.  Admin menyiapkan kategori, produk, dan supplier.

### 10.2 Penerimaan Stok

1.  Admin/Staff berizin memilih lokasi.
2.  Pengguna memilih supplier (opsional sesuai sumber stok).
3.  Pengguna memilih produk dan kuantitas.
4.  Sistem memvalidasi input.
5.  Pengguna mengonfirmasi penerimaan.
6.  Sistem membuat catatan pergerakan stok dan memperbarui saldo.

### 10.3 Penjualan

1.  Staff memilih lokasi kerja.
2.  Staff menambahkan produk ke transaksi.
3.  Sistem memeriksa stok dan menghitung subtotal serta total.
4.  Staff mencatat metode/status pembayaran.
5.  Staff menyelesaikan transaksi.
6.  Sistem menyimpan transaksi dan mengurangi stok secara atomik.
7.  Data transaksi masuk ke dashboard dan laporan.

### 10.4 Transfer Antar Lokasi

1.  Admin memilih lokasi asal dan tujuan.
2.  Admin memilih produk dan kuantitas.
3.  Sistem memvalidasi stok di lokasi asal.
4.  Transfer dikonfirmasi dan status berubah sesuai proses.
5.  Lokasi tujuan menerima barang.
6.  Sistem mencatat pergerakan keluar dan masuk yang saling terhubung.

------------------------------------------------------------------------

## 11. Aturan Bisnis dan Integritas Data

1.  Setiap record operasional harus memiliki identitas tenant.
2.  Setiap saldo stok harus terkait dengan produk dan lokasi.
3.  Setiap transaksi penjualan harus terkait dengan tenant dan lokasi.
4.  SKU unik dalam satu tenant, bukan harus unik secara global.
5.  Harga pada transaksi adalah snapshot pada waktu transaksi.
6.  Perubahan harga produk tidak mengubah transaksi historis.
7.  Pergerakan stok harus menjadi sumber audit perubahan saldo.
8.  Transaksi selesai tidak boleh diedit secara diam-diam.
9.  Koreksi transaksi dilakukan melalui void, pembatalan, atau mekanisme
    reversal yang tercatat.
10. Operasi yang mengubah transaksi dan stok harus konsisten secara
    transaksional.
11. Pengiriman request berulang tidak boleh membuat transaksi atau
    pergerakan stok ganda.
12. Data yang memiliki referensi historis sebaiknya
    dinonaktifkan/diarsipkan, bukan dihapus permanen.
13. Semua tanggal transaksi disimpan dengan standar waktu yang konsisten
    dan ditampilkan mengikuti zona waktu perusahaan.
14. Perhitungan total dan validasi stok dilakukan di sisi server.
15. Sistem harus mendefinisikan kebijakan stok negatif secara eksplisit
    sebelum implementasi penjualan.

------------------------------------------------------------------------

## 12. Kebutuhan Non-Fungsional

### 12.1 Keamanan

-   Isolasi tenant wajib diterapkan pada semua jalur akses data.
-   Otorisasi dilakukan di server/database.
-   Kredensial dan secret tidak boleh disimpan di source code.
-   Input pengguna divalidasi dan disanitasi.
-   Aksi sensitif dicatat dalam audit log.
-   Data tenant tidak boleh bocor melalui pencarian, ekspor, agregasi,
    atau endpoint laporan.

### 12.2 Performa

-   Halaman daftar harus menggunakan pagination.
-   Pencarian dan filter harus dilakukan secara efisien di sisi server
    untuk data besar.
-   Dashboard tidak boleh memuat seluruh transaksi mentah ke browser.
-   Query analitik perlu menggunakan agregasi dan indeks yang sesuai.
-   Target performa numerik dapat ditetapkan setelah baseline deployment
    dan volume data diketahui.

### 12.3 Reliability

-   Perubahan transaksi dan stok harus atomik.
-   Sistem harus memiliki penanganan error yang jelas.
-   Operasi kritis harus aman terhadap retry.
-   Data demo harus dapat di-reset atau di-seed secara konsisten untuk
    kebutuhan demonstrasi.

### 12.4 Usability dan Accessibility

-   Antarmuka harus responsif untuk desktop, tablet, dan layar ponsel.
-   Form memiliki label, validasi, dan pesan kesalahan yang jelas.
-   Status transaksi dan stok tidak hanya dibedakan dengan warna.
-   Navigasi dan istilah harus konsisten.
-   Tabel data harus mendukung pencarian, filter, sorting yang relevan,
    dan pagination.

### 12.5 International Readiness

-   Simpan kode dan teks dengan dukungan Unicode.
-   Format tanggal, angka, dan mata uang mengikuti pengaturan
    perusahaan.
-   Jangan hardcode format Rupiah atau Bahasa Indonesia ke logika
    bisnis.
-   MVP dapat menggunakan Bahasa Indonesia sebagai bahasa awal, dengan
    struktur yang memungkinkan lokalisasi berikutnya.

------------------------------------------------------------------------

## 13. Prinsip UX dan Arah Visual

RetailOps harus terasa seperti perangkat lunak operasional bisnis yang
dirancang dengan matang, bukan template dashboard generik atau antarmuka
yang tampak dihasilkan AI.

### 13.1 Arah Desain

-   Profesional, tenang, fungsional, dan berorientasi pada data.
-   Prioritaskan hierarki informasi daripada dekorasi.
-   Gunakan layout konsisten dan kepadatan informasi yang sesuai untuk
    pekerjaan operasional.
-   Gunakan warna aksen secara terbatas untuk tindakan utama dan status
    penting.
-   Gunakan tipografi yang mudah dibaca, dengan perbedaan ukuran dan
    bobot yang terukur.
-   Gunakan ikon hanya jika memperjelas fungsi; hindari ikon dekoratif
    yang tidak bermakna.

### 13.2 Hindari AI-Slop UI

Jangan menggunakan pola berikut secara otomatis: - Gradient besar
sebagai dekorasi utama. - Glow, glassmorphism, blur, dan bayangan
berlebihan. - Kartu statistik berulang dengan ikon acak dan angka besar
tanpa konteks. - Sudut terlalu membulat pada semua elemen. - Terlalu
banyak badge warna-warni. - Grafik dekoratif yang tidak membantu
keputusan. - Copywriting generik seperti "Unlock your potential" atau
"Welcome to your business journey". - Layout dashboard yang hanya berisi
kumpulan kartu tanpa prioritas. - Animasi yang tidak memberi umpan balik
fungsional.

### 13.3 Pola Antarmuka

-   Gunakan sidebar atau navigasi utama yang stabil pada desktop.
-   Navigasi menyesuaikan role dan konfigurasi tenant.
-   Halaman daftar menggunakan tabel yang nyaman untuk data operasional.
-   Form menggunakan pengelompokan field yang jelas.
-   Detail transaksi dan pergerakan stok harus mudah ditelusuri.
-   Berikan empty state yang menjelaskan tindakan berikutnya.
-   Berikan loading, success, error, dan confirmation state yang
    konsisten.
-   Hindari modal untuk form panjang; gunakan halaman atau panel yang
    sesuai.
-   Dashboard harus menyediakan filter periode dan lokasi yang terlihat
    jelas.

### 13.4 Konsistensi

Sebelum membuat halaman baru, gunakan komponen dan token desain yang
telah ditetapkan. Jangan membuat gaya visual baru untuk setiap modul.

------------------------------------------------------------------------

## 14. Navigasi dan Struktur Halaman Awal

Struktur berikut adalah baseline, bukan batasan implementasi final.

**Umum** - Login - Pemilihan workspace (jika pengguna tergabung di
beberapa perusahaan)

**Workspace** - Overview - Products - Categories - Suppliers -
Inventory - Stock Overview - Stock Movements - Stock Transfers (hanya
multi-location) - Sales - Transactions - New Sale - Reports - Sales
Reports - Inventory Reports - Settings - Company Profile - Locations
(tampilkan jika relevan) - Users & Roles

Owner dan Admin dapat mengakses Overview serta Reports. Staff hanya
melihat halaman yang diperlukan untuk tugas dan izin operasionalnya.

------------------------------------------------------------------------

## 15. Data Demo

RetailOps harus memiliki dua tenant demo dengan data historis sekitar 12
bulan.

### 15.1 Tenant Demo A --- Nusantara Mart

-   Model: single-location.
-   Satu lokasi operasional.
-   Satu gudang utama.
-   Contoh katalog toko kebutuhan sehari-hari.
-   Data produk, stok, supplier, dan transaksi yang realistis.
-   Tidak menampilkan menu transfer antar cabang.

### 15.2 Tenant Demo B --- Urban Living Store

-   Model: multi-branch.
-   Dua cabang.
-   Stok terpisah untuk masing-masing cabang.
-   Memiliki transaksi pada kedua cabang.
-   Memiliki beberapa contoh transfer stok.
-   Dashboard dapat menampilkan performa gabungan dan per cabang.

### 15.3 Kualitas Data Demo

-   Data harus konsisten secara matematis dan operasional.
-   Stok akhir harus sesuai dengan saldo awal ditambah/kurang
    pergerakan.
-   Total penjualan harus sesuai dengan item transaksi.
-   Tren historis harus memiliki variasi yang masuk akal, bukan angka
    acak tanpa pola.
-   Akun demo harus diberi label yang jelas.
-   Data demo tidak boleh digunakan sebagai data tenant pengguna
    sungguhan.

------------------------------------------------------------------------

## 16. Kebutuhan Audit dan Riwayat Aktivitas

Audit log diperlukan untuk tindakan yang berdampak pada data bisnis,
sekurang-kurangnya:

-   Perubahan role dan izin pengguna.
-   Perubahan profil dan konfigurasi perusahaan.
-   Pembuatan atau perubahan produk penting.
-   Penyesuaian stok.
-   Penerimaan dan pengeluaran stok.
-   Transfer stok.
-   Penyelesaian, pembatalan, atau void transaksi.

Audit record minimal mencatat aktor, tenant, jenis tindakan, entitas
terkait, waktu, dan ringkasan perubahan yang relevan. Jangan menyimpan
secret atau informasi autentikasi sensitif ke audit log.

------------------------------------------------------------------------

## 17. Risiko dan Keputusan yang Harus Dikunci

Beberapa keputusan implementasi perlu ditetapkan sebelum atau selama
tahap technical design. PRD ini tidak mengarang keputusan teknis yang
belum disepakati.

1.  **Metode valuasi persediaan:** FIFO, weighted average, atau metode
    lain. Jika belum dipilih, jangan tampilkan nilai persediaan sebagai
    angka akuntansi yang definitif.
2.  **Kebijakan stok negatif:** apakah transaksi penjualan boleh
    diselesaikan ketika stok tidak mencukupi.
3.  **Retur penjualan:** apakah retur masuk MVP atau ditangani sebagai
    reversal/void sederhana terlebih dahulu.
4.  **Status pembayaran:** apakah MVP hanya mencatat pembayaran yang
    diterima secara manual atau mendukung pembayaran sebagian.
5.  **Gudang per lokasi:** MVP mengasumsikan satu gudang utama per
    lokasi, tetapi kebutuhan banyak gudang perlu dikonfirmasi.
6.  **Pendaftaran tenant:** apakah tenant dibuat melalui proses
    onboarding internal/admin platform atau registrasi mandiri.
7.  **Batas izin Staff:** modul dan lokasi yang dapat diakses harus
    dapat ditetapkan dengan model permission sederhana.
8.  **Penghapusan tenant dan retensi data:** kebijakan penghapusan dan
    backup perlu ditetapkan sebelum production.

Jika keputusan belum tersedia, coding agent harus: - Tidak menebak
aturan bisnis yang berdampak pada integritas data. - Menggunakan
implementasi paling sederhana yang tidak mengunci pilihan masa depan. -
Menandai asumsi dalam dokumentasi. - Meminta klarifikasi sebelum
membangun perilaku yang berisiko mengubah saldo stok atau nilai
transaksi.

------------------------------------------------------------------------

## 18. Prioritas Implementasi

Urutan implementasi yang disarankan:

### Phase 1 --- Foundation

-   Authentication.
-   Tenant/workspace.
-   Membership dan tiga role.
-   Company profile.
-   Location.
-   Tenant isolation dan authorization.

### Phase 2 --- Catalog

-   Products.
-   Categories.
-   Suppliers.

### Phase 3 --- Inventory

-   Stock balance.
-   Stock movement ledger.
-   Stock receiving dan adjustment.
-   Low-stock indicator.
-   Transfer antar lokasi.

### Phase 4 --- Sales

-   Sales transaction.
-   Transaction items.
-   Payment recording.
-   Atomic stock deduction.
-   Transaction history dan void/correction flow.

### Phase 5 --- Analytics

-   Overview dashboard.
-   Sales reports.
-   Inventory reports.
-   Location comparison.
-   CSV export.

### Phase 6 --- Demo Readiness

-   Dua tenant demo.
-   Seed data historis 12 bulan.
-   Akun demo Owner, Admin, dan Staff.
-   End-to-end test untuk skenario single-location dan multi-branch.

------------------------------------------------------------------------

## 19. Definition of Done MVP

MVP dapat dianggap selesai ketika seluruh kondisi berikut terpenuhi:

-   [ ] Pengguna dapat login dan hanya mengakses tenant yang menjadi
    keanggotaannya.
-   [ ] Tenant single-location dapat beroperasi tanpa menu cabang yang
    tidak relevan.
-   [ ] Tenant multi-branch dapat mengelola dua lokasi dengan stok
    terpisah.
-   [ ] Owner, Admin, dan Staff memiliki akses sesuai definisi role.
-   [ ] Pembatasan modul dan lokasi ditegakkan di backend/database.
-   [ ] Produk, kategori, dan supplier dapat dikelola.
-   [ ] Penerimaan, pengeluaran, penyesuaian, dan transfer stok
    tercatat.
-   [ ] Riwayat pergerakan stok dapat ditelusuri.
-   [ ] Penjualan tersimpan dan mengurangi stok secara konsisten.
-   [ ] Transaksi historis tidak berubah ketika harga produk diperbarui.
-   [ ] Dashboard dan laporan konsisten dengan transaksi sumber.
-   [ ] Ekspor laporan menghormati batas tenant dan lokasi.
-   [ ] Audit log mencatat aktivitas penting.
-   [ ] Dua tenant demo memiliki data yang realistis dan konsisten.
-   [ ] Tampilan responsif, jelas, dan tidak menggunakan pola visual
    AI-slop.
-   [ ] Tidak ada billing, subscription, atau payment gateway SaaS dalam
    MVP.

------------------------------------------------------------------------

## 20. Instruksi untuk Coding Agent

Gunakan PRD ini sebagai sumber kebutuhan produk utama.

1.  Jangan mengembangkan fitur di luar ruang lingkup MVP tanpa meminta
    persetujuan.
2.  Jangan menambah role Analyst. Gunakan tiga role: Owner, Admin, dan
    Staff.
3.  Jangan menganggap semua perusahaan memiliki cabang. Setiap tenant
    memiliki minimal satu lokasi; lokasi tambahan bersifat opsional.
4.  Jangan membuat aplikasi terpisah untuk tenant single-location dan
    multi-branch.
5.  Terapkan isolasi tenant dan authorization pada sisi server/database,
    bukan hanya frontend.
6.  Semua operasi stok dan transaksi harus menjaga integritas data serta
    memiliki audit trail.
7.  Jangan mengarang keputusan bisnis yang belum ditetapkan pada Bagian
    17.
8.  Ikuti arah UX pada Bagian 13. Hindari dashboard generik, dekorasi
    berlebihan, dan pola AI-slop.
9.  Prioritaskan alur end-to-end yang berfungsi daripada membuat banyak
    halaman placeholder.
10. Jika implementasi membutuhkan keputusan yang belum tercakup, ajukan
    pertanyaan yang spesifik sebelum melanjutkan.
11. Jaga agar dokumentasi implementasi tetap sinkron dengan perubahan
    yang telah disetujui pada PRD.
12. Sebelum menyelesaikan setiap fase, jalankan test yang relevan dan
    laporkan hasil serta keterbatasannya.

**Prinsip akhir:** bangun RetailOps sebagai software operasional retail
yang dapat dipercaya. Kejelasan alur, konsistensi data, keamanan
antarperusahaan, dan kegunaan laporan lebih penting daripada banyaknya
fitur atau efek visual.
