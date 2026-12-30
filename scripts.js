// Skrip rujukan (terjemahan Melayu daripada casting detail). K = Khidmat Pelanggan, P = Pelanggan
const SKRIP = [
`K: Helo, adakah saya bercakap dengan [Nama Pelanggan]? Saya [Nama Anda], wakil khidmat pelanggan dari [Nama Institusi]. Saya ingin mengesahkan satu maklumat pada akaun anda hari ini. Adakah anda lapang untuk bercakap sekarang? Kalau anda sedang memandu atau tidak selesa, saya boleh hubungi semula pada waktu yang sesuai.
P: Boleh sekarang, tapi awak dari organisasi mana? Kebelakangan ini banyak sangat panggilan macam ini.
K: Saya faham. Elok encik/cik pastikan dulu sumbernya betul. Ini [Nama Institusi]. Encik/cik boleh sahkan nombor ini melalui saluran rasmi kami. Untuk maklumat akaun, kami akan sahkan identiti dahulu mengikut kaedah yang encik/cik tetapkan. Saya tidak akan minta kata laluan atau kod SMS melalui telefon.
P: Baiklah, saya sahkan macam biasa. Dah disahkan, teruskan.
K: Terima kasih. Selepas pengesahan, saya lihat bayaran sebanyak RM240 bagi akaun yang berakhir 4, 8, 2, 1 masih belum diterima. Hari ini saya cuma ingin mengingatkan, dan juga bertanya: adakah bayaran sudah dibuat, atau ada keadaan terkini yang kami perlu tahu?
P: Pendapatan saya berkurang baru-baru ini, dan saya betul-betul sempit. Bukan saya tak mahu selesaikan, tapi memang tak cukup sekarang.
K: Hmm, saya faham. Pendapatan encik/cik berubah dan aliran tunai terhad buat masa ini. Tak perlu tergesa-gesa berjanji sesuatu yang susah nak ditepati. Saya cuma nak tahu, adakah sebahagian bayaran sudah dihantar tetapi belum masuk, atau memang belum diatur langsung? Supaya saya tak silap catat.
P: Belum bayar. Saya rancang tunggu pendapatan seterusnya masuk dulu, baru tengok boleh bayar sebahagian.
K: Baik, buat masa ini tiada bayaran, dan encik/cik akan uruskan selepas pendapatan seterusnya masuk. Saya akan catat dahulu. Boleh anggarkan bila? Kalau belum pasti, tak apa, beritahu sahaja. Kita jelaskan keadaan sebenar dulu, kemudian tengok apa yang boleh dibuat mengikut peraturan sedia ada.
P: Mungkin minggu depan, tapi saya tak boleh jamin. Boleh jangan desak saya buat masa ini?
K: Saya faham. Menerima peringatan berulang kali memang boleh membuat rasa tertekan. Saya akan catat permintaan encik/cik untuk dihubungi pada waktu yang sesuai, dan jangkaan minggu depan walaupun tarikh tepat belum pasti. Susulan akan dibuat mengikut proses sebenar kami. Saya tak boleh jamin semua peringatan akan terhenti sekarang, tetapi saya akan sampaikan hasrat encik/cik sepenuhnya.
P: Kalau begitu, boleh tawarkan ansuran, atau kurangkan caj?
K: Kita boleh semak dahulu sama ada encik/cik layak memohon rundingan. Sama ada ansuran atau pelarasan caj boleh diberikan, semuanya tertakluk kepada hasil semakan, jadi saya tak boleh berjanji melalui telefon. Kalau mahu, saya boleh hantar maklumat yang perlu disemak melalui saluran rasmi, supaya encik/cik boleh baca dengan jelas sebelum memutuskan.
P: Boleh hantar, tapi jangan suruh saya bayar melalui pautan yang saya tak kenal.
K: Betul, kebimbangan itu sangat munasabah. Saya akan guna saluran rasmi yang dipersetujui, dan encik/cik boleh semak sendiri di laman rasmi. Tidak perlu buat sebarang bayaran dalam panggilan ini. Sila baca bahan itu dengan teliti, dan kalau ada soalan, sahkan dengan khidmat pelanggan rasmi. Hari ini kita cuma sahkan cara komunikasi, tak perlu buat keputusan terus.
P: Baik. Kalau saya dah bayar, macam mana nak maklumkan?
K: Encik/cik boleh semak status bayaran atau maklumkan melalui saluran rasmi. Jangan hantar maklumat kad bank ke nombor yang tidak dikenali. Saya juga akan catat "perlu sahkan status selepas bayaran" sebagai susulan. Kalau bayaran sudah masuk, kami akan kemas kini mengikut rekod sebenar supaya tiada peringatan berulang.
P: Baik, hantar arahan dulu. Kalau ada perubahan minggu depan, saya hubungi.
K: Baik, saya sahkan sekali lagi: bayaran ini belum dijadualkan. Encik/cik jangka ada pendapatan minggu depan, tetapi masa tepat belum pasti, dan encik/cik mahu tahu dahulu syarat memohon rundingan. Seterusnya saya akan hantar arahan melalui saluran rasmi, dan hubungi semula mengikut cara yang encik/cik sahkan. Ada apa-apa yang saya silap faham?
P: Tak ada, itu sahaja.
K: Baik, terima kasih kerana menjelaskan keadaan. Setakat ini dahulu. Sila baca arahan itu, dan hubungi khidmat pelanggan rasmi jika perlu pengesahan. Semoga hari encik/cik berjalan lancar. Selamat tinggal.`,
`K: Helo, saya [Nama Anda] dari [Nama Institusi]. Sebelum ini encik/cik pernah bertanya tentang pinjaman peribadi melalui saluran rasmi kami, jadi saya buat panggilan susulan ringkas untuk tahu sama ada encik/cik masih perlukan maklumat. Boleh bercakap sekarang?
P: Boleh sikit, tapi saya cuma tengok-tengok, bukan kata nak buat.
K: Faham. Mencari maklumat dan memutuskan untuk memohon ialah dua perkara berbeza. Hari ini saya cuma nak tahu keperluan encik/cik, dan saya tidak akan proses permohonan hanya kerana panggilan ini. Kalau sudah tidak berminat, boleh terus beritahu dan saya akan berhenti. Waktu itu, aspek apa yang encik/cik nak tahu?
P: Mungkin ada perbelanjaan, tapi belum pasti. Yang saya risau jumlah keseluruhan yang perlu dibayar balik. Saya tak nak dengar kadar faedah rendah sahaja.
K: Itu perkara yang sangat penting. Jangan tengok satu angka kadar faedah sahaja. Jumlah pinjaman, tempoh, kadar faedah atau kos tahunan, caj yang mungkin ada, dan cara bayaran balik perlu dilihat bersama. Oleh sebab perbelanjaan belum dimuktamadkan, saya terangkan dahulu cara menyemak maklumat ini. Bila jumlah dan masa sudah pasti, baru kita tengok pelan yang sesuai.
P: Had kredit yang awak sebut tadi, maksudnya memang saya boleh pinjam sebanyak itu?
K: Bukan begitu. [Had kredit] yang dipaparkan sekarang ialah julat produk atau maklumat awal untuk rujukan. Kelulusan, had sebenar dan syarat semuanya tertakluk kepada semakan. Maklumat saringan awal tidak bermaksud pinjaman sudah diluluskan. Saya boleh bantu jelaskan mana yang sudah disahkan dan mana yang masih perlu disemak.
P: Kalau mohon, ada kesan terus ke? Saya tak nak buat sembarangan.
K: Jangan tergesa-gesa. Kebenaran yang diperlukan mungkin berbeza pada setiap langkah. Saya akan hantar proses permohonan dan petunjuk daripada laman rasmi. Sila baca dengan teliti apa yang dilakukan pada setiap langkah sebelum memutuskan untuk teruskan. Maklumat yang akan disemak atau direkod adalah mengikut makluman rasmi. Panggilan ini tidak menggantikan pengesahan encik/cik.
P: Saya risau nanti banyak caj, atau kena caj kalau bayar awal.
K: Faham. Encik/cik boleh tumpukan pada jumlah bayaran balik keseluruhan, pecahan caj, syarat bayaran awal dan liabiliti lewat bayar. Sama ada sesuatu caj wujud dan cara ia dikenakan adalah mengikut terma rasmi produk. Sebelum melihat pelan sebenar, saya tidak akan kata "mungkin ada diskaun" sebagai "percuma", dan tidak akan sebut ansuran bulanan sahaja tanpa jumlah kos.
P: Boleh terangkan lebih jelas dulu? Saya tak nak isi maklumat sekarang.
K: Boleh. Mula-mula saya akan berikan penerangan produk rasmi dan perkara untuk dibandingkan. Tak perlu isi maklumat sensitif dalam panggilan ini. Bila encik/cik pasti ada keperluan, barulah kita kenal pasti produk yang sesuai ikut tujuan, jumlah dan bayaran balik yang mampu. Selesa dengan cara ini?
P: Boleh. Saya tak nak dapat panggilan macam ni setiap hari.
K: Baik, saya akan catat pilihan komunikasi encik/cik. Mahu terima arahan dahulu dan hubungi kami sendiri kemudian, atau mahu panggilan susulan pada masa yang encik/cik tetapkan? Kalau tak mahu terima maklumat pemasaran buat masa ini, beritahu sahaja dan saya akan proses mengikut prosedur.
P: Hantar arahan dulu. Kalau perlu saya hubungi, tak payah telefon susulan.
K: Baik, ikut kehendak encik/cik: kali ini kami hantar penyata rasmi sahaja dan tidak jadualkan panggilan susulan. Ambil masa untuk bandingkan, tak perlu buat keputusan berdasarkan penerangan telefon. Kalau ada soalan tentang had kredit, kos tahunan atau caj, boleh sahkan melalui saluran rasmi.
P: Hantar melalui saluran mana?
K: Melalui [Saluran Rasmi] yang encik/cik persetujui sebelum ini. Encik/cik juga boleh buka laman rasmi institusi untuk semak sendiri. Selepas terima, pastikan sumbernya, dan jangan berikan kata laluan atau kod pengesahan kepada nombor panggilan ini. Ada isu khusus yang mahu saya tonjolkan dalam arahan itu?
P: Jumlah kos dan bayaran awal, dua itu sahaja.
K: Faham. Saya catat dua perkara itu sebagai perhatian utama. Terima kasih atas masa encik/cik. Saya akan hantar arahan selepas ini, dan encik/cik boleh hubungi kami lagi jika perlu. Semoga hari encik/cik lancar. Selamat tinggal.`,
`K: Helo, saya [Nama Anda], wakil khidmat pelanggan dari [Syarikat Logistik]. Saya hubungi untuk mengesahkan penghantaran semula bungkusan dengan nombor penjejakan berakhir [4 Digit Terakhir]. Penghantaran pagi tadi tidak berjaya, jadi kami nak tahu masa yang sesuai untuk encik/cik terima. Adakah encik/cik penerimanya, [Nama]?
P: Ya, saya. Saya tunggu sepagian, tak ada siapa pun telefon. Macam mana boleh tulis saya tak ada?
K: Tunggu sepagian lalu nampak status begitu, memang rasa tak patut. Saya catat dulu maklum balas encik/cik. Yang sistem boleh sahkan sekarang, penghantaran ini tidak selesai. Apa yang berlaku di lokasi masih perlu saya semak dengan penghantar, dan saya tak boleh simpulkan encik/cik tiada hanya berdasarkan status.
P: Jadi sekarang macam mana? Esok saya kerja, tak boleh tunggu kosong.
K: Betul, jadualnya perlu lebih khusus. Saya semak dulu slot penghantaran yang ada. Buat masa ini, [Slot A] dan [Slot B] boleh dipohon. Yang mana lebih sesuai? Kalau kedua-duanya tak sesuai, beritahu saya, saya semak pilihan lain supaya encik/cik tak perlu setuju pada masa yang tak boleh.
P: Petang mungkin boleh, tapi jangan ambil sepanjang petang saya.
K: Faham, encik/cik perlukan julat masa yang boleh disesuaikan dengan kerja. Saya akan daftarkan mengikut [tempoh masa khusus] yang boleh disahkan sistem, dan masih perlu pengesahan pihak penghantaran selepas dihantar. Keputusan akan dimaklumkan melalui [saluran rasmi]. Kalau mereka tak boleh jadualkan dalam tempoh itu, saya maklumkan dahulu sebelum buat perubahan, dan tidak akan anggap ia janji temu yang sah.
P: Alamat pun ada masalah. Navigasi selalu bawa ke pintu belakang. Dah banyak kali saya lapor.
K: Kalau begitu kita jelaskan arahan pintu masuk. Saya sahkan dulu, alamat asal ialah [Alamat], betul? Pintu mana yang penghantar patut guna, dan bagaimana nak cari encik/cik bila sampai? Terangkan macam biasa, saya tulis sebagai arahan yang senang difahami.
P: Ya, alamat betul. Masuk ikut pintu utama, bukan pintu belakang gudang. Sampai pintu utama telefon dulu.
K: Baik, saya sahkan: alamat tak berubah, pintu masuk ditukar kepada pintu utama. Bila sampai, penghantar akan hubungi encik/cik dahulu, bukan pusing ke pintu belakang gudang. Saya akan hantar arahan ini bersama permintaan penghantaran. Nombor telefon masih yang disahkan pada pesanan, ya? Kalau nak tukar, saya boleh tunjukkan cara rasmi.
P: Nombor tak perlu tukar. Boleh tinggal depan pintu sahaja? Kadang-kadang saya mesyuarat.
K: Bergantung pada syarat penghantaran bungkusan itu. Sesetengahnya perlukan tandatangan atau pengesahan penerima dan tak boleh ditinggalkan di pintu. Kalau boleh ditinggalkan dengan kebenaran encik/cik, kami sahkan lokasi dan peraturannya. Kalau tidak, saya terangkan sebabnya dan atur masa lain. Jangan anggap ia pasti boleh ditinggalkan.
P: Saya risau hilang. Elok telefon dulu.
K: Baik, kami akan hubungi untuk pengesahan sebelum menghantar, dan tidak akan tinggalkan di pintu. Tak perlu beri maklumat lain kepada penghantar lebih awal. Bila jadual disahkan, boleh semak di laman logistik rasmi. Kalau status berubah, kami hubungi semula.
P: Kalau esok masih tak sampai, saya nak hubungi siapa?
K: Boleh semak melalui khidmat pelanggan rasmi bagi bungkusan ini dan nyatakan encik/cik sudah mohon jadual semula. Saya juga simpan rekod panggilan hari ini untuk petugas seterusnya. Kalau jadual berubah, encik/cik patut dimaklumkan dahulu supaya tak tertunggu-tunggu. Oleh sebab masa belum disahkan, saya tak akan beri jaminan.
P: Baiklah. Hantar maklumat permohonan, saya semak.
K: Boleh. Saya semak sekali lagi: penghantaran dipohon pada [tempoh masa khusus], alamat asal kekal, masuk ikut pintu utama, hubungi dahulu bila sampai, dan tidak ditinggalkan di pintu. Saya akan hantar butiran permohonan dan tunggu pengesahan pihak penghantaran. Kalau ada yang tak betul, sila betulkan segera melalui saluran rasmi.
P: Ya, boleh.
K: Baik, terima kasih kerana menjelaskan pintu masuk dan masa. Saya akan laporkan dan semak hal encik/cik menunggu sia-sia hari ini, dan maklumkan keputusan jadual semula melalui saluran yang dipersetujui. Silakan sambung urusan encik/cik. Selamat tinggal.`,
`K: Helo, saya [Nama Anda], wakil khidmat pelanggan dari [Jenama atau Platform]. Saya hubungi untuk mengesahkan sama ada encik/cik sudah terima pesanan yang berakhir [Nombor Akhir Pesanan], dan jika ada apa-apa tentang produk yang perlu kami bantu. Boleh berbincang sekejap?
P: Dah terima, tapi satu barang ada kemik kat luar. Saya memang nak hubungi.
K: Minta maaf kerana barang rosak semasa diterima, tentu mengganggu. Boleh beritahu dulu, masalahnya pada bungkusan luar sahaja, atau produk itu sendiri pun rosak? Saya akan catat dengan tepat supaya encik/cik tak perlu ulang.
P: Bungkusan penyek sikit, tapi yang utama bucu produk dah serpih. Barang lain nampak elok.
K: Baik, saya sahkan: barang ini ada kerosakan jelas pada tepi dan bucu, dan setakat ini tiada masalah pada barang lain. Encik/cik lebih suka tukar dengan yang baru, atau bayaran balik? Saya nak tahu pilihan dulu, kemudian sahkan pilihan yang ada mengikut peraturan pesanan.
P: Kalau tukar lagi cepat, saya pilih tukar. Tapi jangan suruh saya bayar pos lagi.
K: Encik/cik utamakan kepantasan pertukaran dan kos penghantaran, saya sudah catat. Sama ada boleh tukar terus, dan siapa tanggung kos pulang dan hantar semula, perlu disahkan berdasarkan pesanan dan hasil semakan. Saya semak dulu peraturan selepas jualan dan sahkan semuanya sebelum teruskan, bukan berjanji sesuatu yang tak dapat ditunaikan.
P: Berapa lama semakan? Saya tak nak ambil gambar berulang kali.
K: Faham, encik/cik nak sediakan semua sekali gus. Saya akan maklumkan melalui saluran selepas jualan rasmi gambar atau maklumat yang diperlukan. Secara umum, terangkan bahagian yang rosak dan maklumat pesanan berkaitan. Kalau perlu bahan tambahan, kami akan jelaskan sebabnya supaya encik/cik tak perlu hantar perkara sama dua kali.
P: Boleh hantar gambar ke nombor ni je?
K: Sila hantar melalui ruangan selepas jualan rasmi dalam pesanan. Dengan itu bahan dan pesanan sepadan, dan encik/cik boleh semak perkembangan sendiri. Jangan hantar kata laluan bayaran, kod pengesahan atau maklumat peribadi yang tak berkaitan ke nombor yang menelefon. Saya boleh tunjukkan ruangan rasmi itu.
P: Baik. Lepas tukar, boleh pilih masa penghantaran? Waktu kerja saya tak ada di rumah.
K: Kalau pertukaran disahkan, kami akan semak sama ada tempahan slot masa tersedia mengikut stok dan aturan penghantaran. Beritahu anggaran masa yang sesuai, saya catat. Ketersediaan dan masa akhir tertakluk kepada pengesahan kemudian.
P: Kalau stok habis, saya kena tunggu je?
K: Tak perlu tunggu sahaja. Kalau selepas semakan tiada stok ganti buat masa ini, kami akan terangkan pilihan yang ada, termasuk sama ada bayaran balik boleh dibuat mengikut peraturan. Encik/cik boleh pilih selepas faham jelas, dan kami tak akan buat keputusan tanpa pengetahuan encik/cik.
P: Saya hantar gambar dulu. Tolong simpan rekod supaya tak perlu mula dari awal.
K: Boleh. Saya akan rekod maklum balas ini, keutamaan untuk pertukaran, serta kebimbangan tentang kos pos dan masa penghantaran pada pesanan ini. Petugas seterusnya boleh rujuk rekod ini. Encik/cik juga boleh semak perkembangan melalui ruangan rasmi.
P: Duit bayaran balik masuk ke mana? Kena bagi akaun baru ke?
K: Saluran dan masa bayaran balik tertakluk kepada peraturan pesanan, dan biasanya disahkan dalam proses pesanan rasmi. Baca arahan di laman itu dengan teliti. Kalau diminta bayar melalui pautan tak dikenali atau beri maklumat akaun yang tak berkaitan, berhenti dulu dan sahkan dengan khidmat pelanggan rasmi.
P: Okey, setakat itu dulu.
K: Baik, saya rumuskan: satu barang rosak di bahagian tepi, encik/cik mahu tahu dahulu proses pertukaran, dan prihatin tentang kos pos serta masa penghantaran. Seterusnya encik/cik hantar gambar melalui saluran rasmi, dan selepas semakan kami terangkan pilihan untuk disahkan. Sesuai dengan yang encik/cik fikirkan?
P: Boleh, jangan lupa hubungi saya.
K: Faham. Kami akan maklumkan perkembangan melalui saluran rasmi yang encik/cik persetujui. Terima kasih kerana menjelaskan isu ini, dan kami mohon maaf atas kesulitan. Kalau ada perkembangan, boleh tambah melalui ruangan selepas jualan pesanan. Selamat tinggal.`
];

const NAMA = ["Kutipan Kewangan", "Pemasaran Pinjaman", "Logistik Kargo", "E-dagang Runcit"];
const teks = i => `${i + 1}. ${NAMA[i]}\r\nBaca baris "Anda" sahaja. Berhenti seketika pada baris "Pelanggan".\r\n\r\n` +
  SKRIP[i].split("\n").map(l => (l.startsWith("K:") ? "Anda: " : "Pelanggan: ") + l.slice(3)).join("\r\n\r\n");

function butangSkrip(label, filename, isi) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = label;
  b.addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + isi], { type: "text/plain;charset=utf-8" }));
    a.download = filename; a.click();
  });
  return b;
}

const semua = butangSkrip("⬇ Muat turun semua skrip", "skrip-casting-MS.txt",
  SKRIP.map((_, i) => teks(i)).join("\r\n\r\n\r\n"));
document.querySelector(".scene").before(semua);

document.querySelectorAll(".scene").forEach(box => {
  const details = document.createElement("details");
  const title = document.createElement("summary");
  title.textContent = "Lihat skrip";
  const note = document.createElement("p");
  note.className = "small";
  note.textContent = "Baca bahagian berwarna biru sahaja. Baris pelanggan (kelabu) ialah isyarat: berhenti seketika. Jangan baca bulat-bulat; sampaikan secara semula jadi.";
  details.append(title, note);
  SKRIP[box.dataset.scene].split("\n").forEach(line => {
    const p = document.createElement("p");
    const cs = line.startsWith("K:");
    p.className = cs ? "cs" : "plg";
    p.textContent = (cs ? "Anda: " : "Pelanggan: ") + line.slice(3);
    details.append(p);
  });
  const i = Number(box.dataset.scene);
  box.querySelector(".rec").before(details,
    butangSkrip("⬇ Muat turun skrip", `skrip-${i + 1}-${NAMA[i].replace(/ /g, "-")}.txt`, teks(i)), " ");
});
