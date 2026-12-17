/* Visual Production — the catalogue. Everything the platform shows is listed here:
 * the shop settings, the Originals, the films, the studio services, the tie-in goods and all page copy.
 * Text is written as [English, Bahasa Melayu]. */
(function (global) {
  'use strict';

  /* ── the shop: edit these ──────────────────────────────── */
  const STORE = {
    currency: 'RM',
    maxCopies: 30,
    paymentUrl: '',                          // paste a payment link (Stripe, Billplz, toyyibPay …) to take e-book sales live
    briefEmail: 'visualprint22@gmail.com',   // where "Email the brief" is addressed
    site: 'https://www.visualprintkl.com/'
  };

  /* ── who is browsing: decides the order of the shelves ─── */
  const PROFILES = [
    { id: 'family', name: ['Family', 'Keluarga'], hint: ['Stories to read and watch together', 'Kisah untuk dibaca dan ditonton bersama'], img: 'assets/sahabat/cast/siti.webp', hero: 'sahabat', rows: ['originals', 'films', 'reels', 'scenes', 'play', 'chapters', 'squad', 'goods', 'studio'] },
    { id: 'school', name: ['Teacher', 'Guru'], hint: ['Classroom sets, quizzes and big books', 'Set bilik darjah, kuiz dan buku besar'], img: 'assets/feel/fokus.webp', hero: 'yusuf', rows: ['originals', 'films', 'reels', 'play', 'scenes', 'chapters', 'goods', 'studio', 'squad'] },
    { id: 'brand', name: ['Brand', 'Jenama'], hint: ['Print, packaging, merchandise and film', 'Cetakan, pembungkusan, cenderamata dan filem'], img: 'assets/budakbola/cast/mokhtar-20.webp', hero: 'budakbola', rows: ['studio', 'films', 'reels', 'originals', 'goods', 'squad', 'scenes', 'chapters', 'play'] },
    { id: 'agency', name: ['Agency', 'Agensi'], hint: ['Publications, campaigns and events', 'Penerbitan, kempen dan acara'], img: 'assets/sahabat/cast/tuah.webp', hero: 'yusuf', rows: ['studio', 'films', 'reels', 'originals', 'scenes', 'chapters', 'play', 'goods', 'squad'] }
  ];

  /* ── YUSUF: the 15 chapters ────────────────────────────── */
  const YUSUF_CHAPTERS = [
    ['Opening', 'Pembukaan', 'Yusuf starts his day the way he always does, with Kilat, his beloved plush cat, by his side.', 'Yusuf memulakan hari dengan rutin biasa dan ditemani Kilat, patung kucing kesayangannya.'],
    ["Yusuf's World", 'Dunia Yusuf', 'Yusuf draws a world full of imagination, colour and feeling.', 'Yusuf melukis dunia yang penuh imaginasi, warna dan emosi.'],
    ['Off to School', 'Ke Sekolah', "Yusuf gets ready for school with his mother's support.", 'Yusuf bersiap ke sekolah dengan sokongan ibunya.'],
    ['Too Much, Too Loud', 'Rangsangan Deria', 'Loud sounds, crowded spaces and a change in routine leave Yusuf overwhelmed.', 'Bunyi yang kuat, suasana sesak, dan perubahan rutin membuat Yusuf tertekan.'],
    ['Misunderstood', 'Salah Faham', "Yusuf tries to show his drawing, but his classmates don't understand and barely react.", 'Yusuf cuba menunjukkan hasil lukisannya, tetapi rakan-rakannya tidak memahami dan memberi reaksi sambil lewa.'],
    ['Pulling Away', 'Menarik Diri', 'Yusuf withdraws from the group and looks for calm with Kilat.', 'Yusuf menarik diri daripada kumpulan dan mencari ketenangan bersama Kilat.'],
    ['The Imagination World', 'Dunia Imaginasi', 'With Kilat, Yusuf enters his imagination, a world full of colour and light.', 'Bersama Kilat, Yusuf memasuki dunia imaginasinya yang penuh warna dan cahaya.'],
    ['Support', 'Sokongan', 'His mother and his teacher understand what he needs. They help Yusuf find a way to communicate that suits him: drawing, visual cards and technology.', 'Ibu dan guru memahami keperluannya dan membantu Yusuf mencari cara komunikasi yang sesuai melalui lukisan, kad visual dan teknologi.'],
    ['Growing Confidence', 'Kembangkan Keyakinan', 'Yusuf begins to show what is on his mind. Little by little, his confidence grows.', 'Yusuf mula menunjukkan apa yang berada dalam fikirannya. Keyakinannya perlahan-lahan berkembang.'],
    ['The Biggest Challenge', 'Cabaran Terbesar', 'Yusuf is asked to share his work in front of the class. He faces a very big fear.', 'Yusuf diminta berkongsi hasil karyanya di hadapan kelas. Dia berdepan ketakutan yang besar.'],
    ['A Moment of Doubt', 'Saat Ragu', 'Yusuf grows anxious and almost steps back. His hand grips Kilat tight.', 'Yusuf menjadi cemas dan hampir berundur. Tangannya menggenggam Kilat erat.'],
    ['The Decision', 'Keputusan', 'But Yusuf looks at his drawing, then at Kilat, and slowly steps forward.', 'Namun, Yusuf melihat lukisannya, kemudian melihat Kilat, dan perlahan-lahan melangkah ke hadapan.'],
    ['Sharing', 'Berkongsi', 'Yusuf gives no long speech. He shows his drawing and lets his art tell the story.', 'Yusuf tidak memberi ucapan panjang. Dia menunjukkan lukisannya dan membiarkan karyanya bercerita.'],
    ['Acceptance', 'Penerimaan', "The class begins to understand and appreciate Yusuf's world through his art.", 'Kelas mula memahami dan menghargai dunia Yusuf melalui karyanya.'],
    ['Closing', 'Penutup', "Yusuf learns that having a voice doesn't always mean being able to speak. Everyone has their own way of being heard.", 'Yusuf belajar bahawa memiliki “suara” tidak semestinya bermaksud mampu berkata-kata. Setiap insan mempunyai cara tersendiri untuk didengari.']
  ];

  /* ── the titles ────────────────────────────────────────────
   * film:   a trailer drawn by js/film.js or js/trailer.js.
   * video:  a finished film as a file. src plays in full on the title page, preview is the excerpt on the billboard.
   * guest:  made by another studio, so it carries no VP mark and stays off the Originals shelf.
   * at:     on an episode, the second in the film that it jumps to (instead of opening the reader). */
  const TITLES = [
    {
      id: 'yusuf', name: 'YUSUF: A Journey of Courage', short: 'YUSUF', accent: '#ffc93c',
      kind: ['Original · Animated short + e-book', 'Original · Animasi pendek + e-buku'],
      logo: 'assets/logo/yusuf-logo.webp', logoW: 470, poster: 'assets/art/cover.jpg', key: 'assets/film/yusuf-key.jpg',
      film: 'yusuf', dur: 15, age: ['All ages', 'Semua umur'],
      video: { src: 'assets/film/yusuf.mp4', dur: 243, still: 'assets/film/yusuf-still.jpg', preview: 'assets/film/yusuf-preview.mp4', previewDur: 25 },
      meta: [['Film 4:03', 'Filem 4:03'], ['15 chapters', '15 bab'], ['BM + English', 'BM + English']], badges: ['PDF', 'EPUB'],
      syn: ['Yusuf is quiet, and the world is loud. With Kilat, his plush cat, held close, he finds a way to be heard without saying a word.', 'Yusuf pendiam, dan dunia pula begitu bising. Sambil memeluk Kilat, patung kucing kesayangannya, dia menemui cara untuk didengari tanpa sepatah kata.'],
      long: ['Yusuf starts every day the same way, with Kilat beside him and a pencil in his hand. At school the noise, the crowd and a change in routine are too much, and when he tries to share a drawing nobody understands. With his mother, his teacher and one brave step to the front of the class, Yusuf shows that a voice can be drawn as well as spoken.', 'Yusuf memulakan setiap hari dengan cara yang sama, bersama Kilat di sisi dan pensel di tangan. Di sekolah, bunyi yang kuat, suasana sesak dan perubahan rutin membuatnya tertekan, dan apabila dia cuba berkongsi lukisannya, tiada siapa yang memahami. Dengan sokongan ibu, guru dan satu langkah berani ke hadapan kelas, Yusuf menunjukkan bahawa “suara” juga boleh dilukis.'],
      facts: [[['Characters', 'Watak'], ['Yusuf, Kilat, his mother, his teacher', 'Yusuf, Kilat, ibu, guru']], [['Themes', 'Tema'], ['Empathy, inclusion, courage, hope', 'Empati, inklusiviti, keberanian, harapan']], [['This story is', 'Kisah ini'], ['Gentle, heartfelt, hopeful', 'Lembut, menyentuh hati, penuh harapan']]],
      offer: { type: 'buy', price: 19.9, label: ['Buy the e-book', 'Beli e-buku'], item: ['YUSUF: A Journey of Courage', 'YUSUF: A Journey of Courage'], sub: ['Illustrated e-book · PDF + EPUB', 'E-buku bergambar · PDF + EPUB'] },
      epLabel: ['Chapter', 'Bab'], epHead: ['The story in 15 chapters', 'Kisah dalam 15 bab'], epHint: ['Open any chapter to preview the story', 'Buka mana-mana bab untuk pratonton kisah'],
      episodes: YUSUF_CHAPTERS.map((c, i) => ({ img: 'assets/story/s' + String(i + 1).padStart(2, '0') + '.jpg', title: [c[0], c[1]], text: [c[2], c[3]] })),
      cast: [
        { img: 'assets/feel/tenang.webp', name: 'Yusuf', role: ['Quiet, imaginative, brave enough to try', 'Pendiam, imaginatif, berani mencuba'] },
        { img: 'assets/kilat/ceria.webp', name: 'Kilat', role: ['His plush cat, and his courage', 'Patung kucing kesayangan, lambang keberanian'] }
      ],
      crew: [
        [['Executive Producer', 'Penerbit Eksekutif'], 'Dr. Ainaa Farhana'],
        [['Character & Environment Artist', 'Artis Watak & Latar'], 'Faiz Irfan'],
        [['Storyboard Artist', 'Artis Papan Cerita'], 'Nur Fatasya'],
        [['3D Character Modelling & Rigging', 'Pemodelan & Rigging Watak 3D'], 'Liyana Kharudin'],
        [['3D Background Modelling', 'Pemodelan Latar 3D'], 'Liyana Kharudin'],
        [['Animator', 'Juruanimasi'], 'Liyana Kharudin'],
        [['Film Editor & Sound Mixer', 'Penyunting Filem & Pengadun Bunyi'], 'Nur Liyana'],
        [['Music Composer', 'Komposer Muzik'], 'Tengku Azzuan']
      ],
      credit: ['The animated short is complete. The e-book is still in development, so its price, formats and languages are placeholders.', 'Animasi pendek ini sudah siap. E-bukunya masih dibangunkan, jadi harga, format dan bahasa masih sementara.']
    },
    {
      id: 'istimewa', name: 'Istimewa', short: 'Istimewa', accent: '#e9a23b', guest: true,
      kind: ['Short film · Live action', 'Filem pendek · Lakonan'],
      logo: 'assets/film/istimewa-logo.webp', logoW: 430, key: 'assets/film/istimewa-key.jpg',
      age: ['Contains themes of loss', 'Mengandungi tema kehilangan'],
      video: { src: 'assets/film/istimewa.mp4', dur: 629, still: 'assets/film/istimewa-still.jpg', preview: 'assets/film/istimewa-preview.mp4', previewDur: 27.7 },
      meta: [['Film 10:29', 'Filem 10:29'], ['10 chapters', '10 bab'], ['Triple Ace Studio', 'Triple Ace Studio']], badges: ['HD'],
      syn: ['A boy, a blue toy and a house full of grown-ups with worries of their own. Then one afternoon his room is empty, and Meena runs out to find him.', 'Seorang budak, mainan birunya dan sebuah rumah penuh orang dewasa dengan kerisauan masing-masing. Pada suatu petang biliknya kosong, dan Meena berlari keluar mencarinya.'],
      long: ['He watches the world from a red and white tent, with a blue toy in his hand. Around him the grown-ups are busy: Uncle Zaki keeps his distance, Grandpa Hassan sees more than he says, and Meena carries something she has told nobody. When the boy slips out of the house, looking for him becomes a way of seeing him.', 'Dia memerhati dunia dari sebuah khemah merah putih, dengan mainan biru di tangan. Orang dewasa di sekelilingnya sibuk: Pak Cik Zaki menjauhkan diri, Datuk Hassan melihat lebih daripada yang dikatakannya, dan Meena memendam sesuatu seorang diri. Apabila budak itu keluar dari rumah, mencarinya menjadi cara untuk benar-benar melihatnya.'],
      facts: [[['Presented by', 'Dipersembahkan oleh'], ['Triple Ace Studio', 'Triple Ace Studio']], [['Directed by', 'Arahan'], ['Amanda Wambeck', 'Amanda Wambeck']], [['Screenplay', 'Lakon layar'], ['Abirami Ravi', 'Abirami Ravi']], [['Themes', 'Tema'], ['Family, patience, being seen', 'Keluarga, kesabaran, difahami']], [['Please note', 'Perhatian'], ['A child goes missing, and there is a brief scene about pregnancy loss', 'Seorang kanak-kanak hilang, dan terdapat babak ringkas tentang keguguran']]],
      offer: { type: 'project', service: 'video', items: [0], label: ['Start a film project', 'Mulakan projek filem'] },
      epLabel: ['Chapter', 'Bab'], epHead: ['Jump to a chapter', 'Terus ke bab'],
      episodes: [
        { at: 8.6, img: 'assets/film/istimewa-01.jpg', title: ['The Tent', 'Khemah'], text: ['A boy, his blue toy and a red and white tent.', 'Seorang budak, mainan birunya dan sebuah khemah merah putih.'] },
        { at: 58.1, img: 'assets/film/istimewa-02.jpg', title: ['A Full House', 'Seisi Rumah'], text: ['Everyone is home, each in a world of their own.', 'Semua ada di rumah, masing-masing dalam dunia sendiri.'] },
        { at: 135.95, img: 'assets/film/istimewa-03.jpg', title: ['By the Pool', 'Di Tepi Kolam'], text: ['He reaches for Uncle Zaki’s attention.', 'Dia cuba menarik perhatian Pak Cik Zaki.'] },
        { at: 163.95, img: 'assets/film/istimewa-04.jpg', title: ['Outside', 'Di Luar'], text: ['Grandpa Hassan and Zaki talk, and it does not go easily.', 'Datuk Hassan dan Zaki berbicara, dan suasana menjadi tegang.'] },
        { at: 227.82, img: 'assets/film/istimewa-05.jpg', title: ['An Empty Room', 'Bilik Kosong'], text: ['Meena brings a plate upstairs. Nobody is there.', 'Meena membawa sepinggan makanan ke tingkat atas. Tiada sesiapa di situ.'] },
        { at: 333.78, img: 'assets/film/istimewa-06.jpg', title: ['At the Gate', 'Di Pintu Pagar'], text: ['Meena wants answers from Zaki.', 'Meena mahukan jawapan daripada Zaki.'] },
        { at: 383.9, img: 'assets/film/istimewa-07.jpg', title: ['The Yellow Flower', 'Bunga Kuning'], text: ['A small thing on the ground, and a memory that still hurts.', 'Sesuatu yang kecil di lantai, dan kenangan yang masih menyakitkan.'] },
        { at: 433.15, img: 'assets/film/istimewa-08.jpg', title: ['Searching', 'Mencari'], text: ['Barefoot, through the park.', 'Berkaki ayam, merentas taman.'] },
        { at: 466.07, img: 'assets/film/istimewa-09.jpg', title: ['The Playground', 'Taman Permainan'], text: ['At the end of the path, a swing.', 'Di hujung jalan, sebuah buaian.'] },
        { at: 534.07, img: 'assets/film/istimewa-10.jpg', title: ['Home', 'Di Rumah'], text: ['Back at the house, it is Zaki’s turn to come closer.', 'Kembali di rumah, tiba giliran Zaki untuk mendekati.'] }
      ],
      cast: [
        { img: 'assets/film/cast-yusuf.webp', name: 'Yusuf Joshua', role: ['As his authentic self', 'Sebagai dirinya sendiri'] },
        { img: 'assets/film/cast-meena.webp', name: 'Meena', role: ['Abirami Ravi', 'Abirami Ravi'] },
        { img: 'assets/film/cast-zaki.webp', name: 'Uncle Zaki', role: ['Glazer Sim', 'Glazer Sim'] },
        { img: 'assets/film/cast-hassan.webp', name: 'Grandpa Hassan', role: ['Abd Hamid Osman', 'Abd Hamid Osman'] }
      ],
      crew: [
        [['Directed by', 'Arahan'], 'Amanda Wambeck'],
        [['Screenplay by', 'Lakon layar'], 'Abirami Ravi'],
        [['Cinematography & Editing by', 'Sinematografi & Suntingan'], 'Amanda Wambeck']
      ],
      credit: ['Istimewa is presented by Triple Ace Studio. Credits as shown in the film.', 'Istimewa dipersembahkan oleh Triple Ace Studio. Kredit seperti yang dipaparkan dalam filem.']
    },
    {
      id: 'sahabat', name: 'Sahabat Yang Setia', short: 'Sahabat Yang Setia', accent: '#9bd651',
      kind: ['Picture book · Motion trailer', 'Buku bergambar · Treler gerak'],
      logo: 'assets/sahabat/title-white.png', logoW: 560, poster: 'assets/sahabat/cover.jpg', key: 'assets/sahabat/wide-cover.jpg',
      film: 'sahabat', dur: 30, age: ['Early readers', 'Pembaca awal'],
      meta: [['8 scenes', '8 babak'], ['Trailer 0:30', 'Treler 0:30'], ['Bahasa Melayu', 'Bahasa Melayu']], badges: ['A3'],
      syn: ['Siti the cat and Tuah the rooster walk deep into the forest. When a stranger with a sweet voice comes calling at dawn, loyalty is put to the test.', 'Siti si kucing dan Tuah si ayam berjalan jauh ke dalam hutan. Apabila tetamu bersuara manis muncul pada waktu pagi, kesetiaan mereka diuji.'],
      long: ['Two best friends go for a walk and night catches them in the forest. Siti rests in a tree hollow, Tuah on a branch above. At dawn Tuah crows, and Jebon the civet hears him. A picture book about staying alert, being brave for a friend and saying thank you, with a quiz, a song, activities and a word list at the back.', 'Dua sahabat baik berjalan-jalan sehingga malam menjelang di dalam hutan. Siti berehat di dalam lubang pokok, Tuah pula di atas dahan. Menjelang pagi Tuah berkokok, dan Jebon si musang mendengarnya. Sebuah buku bergambar tentang sikap berhati-hati, keberanian demi sahabat dan ucapan terima kasih, lengkap dengan kuiz, lagu, aktiviti dan kosa kata.'],
      facts: [[['Publisher', 'Penerbit'], ['Institut Integriti Malaysia (IIM)', 'Institut Integriti Malaysia (IIM)']], [['Series', 'Siri'], ['Modul Integriti Kanak-Kanak', 'Modul Integriti Kanak-Kanak']], [['Values', 'Nilai'], ['Courage, gratitude, giving thanks, taking care', 'Keberanian, bersyukur, berterima kasih, berhati-hati']], [['Format', 'Format'], ['20 pages, A3 big book', '20 halaman, buku besar A3']], [['ISBN', 'ISBN'], ['978-967-5091-95-7', '978-967-5091-95-7']]],
      offer: { type: 'brief', label: ['Ask about copies', 'Tanya tentang naskhah'], item: ['Sahabat Yang Setia · printed copies', 'Sahabat Yang Setia · naskhah bercetak'], sub: ['A3 big book · quantity on request', 'Buku besar A3 · kuantiti atas permintaan'], img: 'assets/sahabat/cover.jpg' },
      epLabel: ['Scene', 'Babak'], epHead: ['Sahabat Yang Setia, scene by scene', 'Sahabat Yang Setia, babak demi babak'], epHint: ['The first four scenes are open to read', 'Empat babak pertama boleh dibaca'],
      episodes: [
        { img: 'assets/sahabat/wide-1.jpg', title: ['Two Friends', 'Dua Sahabat'], text: ['Siti is a cat. Tuah is a rooster. They are best friends. One day, they go for a walk in the forest.', 'Siti seekor kucing. Tuah seekor ayam. Mereka sahabat baik. Pada suatu hari, mereka berjalan-jalan di dalam hutan.'] },
        { img: 'assets/sahabat/wide-2.jpg', title: ['Nightfall', 'Malam Menjelang'], text: ['Siti and Tuah have walked a long way. Night has come. “Let’s find a place to rest,” says Tuah.', 'Sudah jauh Siti dan Tuah berjalan. Hari sudah malam. “Mari kita cari tempat rehat,” ajak Tuah.'] },
        { img: 'assets/sahabat/wide-3.jpg', title: ['A Place to Rest', 'Tempat Berehat'], text: ['“Siti, rest inside that hollow. I will rest on this branch,” says Tuah. “All right, Tuah,” Siti replies.', '“Siti, rehatlah di dalam lubang itu. Saya rehat di atas dahan ini,” kata Tuah. “Baiklah, Tuah,” jawab Siti.'] },
        { img: 'assets/sahabat/wide-4.jpg', title: ['Be Careful', 'Berhati-hati'], text: ['“This is the forest. We must be careful,” Siti reminds him. “True,” says Tuah.', '“Ini hutan. Kita mesti berhati-hati,” pesan Siti. “Betul,” balas Tuah.'] },
        { img: 'assets/sahabat/wide-5.jpg', locked: true, title: ['The Crow at Dawn', 'Kokokan Pagi'], text: ['Morning is near. Tuah crows, and someone in the bushes is listening.', 'Hari hampir pagi. Tuah berkokok, dan ada yang mendengar dari celah semak.'] },
        { img: 'assets/sahabat/wide-6.jpg', locked: true, title: ['A Sweet Voice', 'Suara yang Manis'], text: ['A stranger has kind words for Tuah. Perhaps too kind.', 'Seekor tetamu memuji Tuah. Mungkin terlalu manis pujiannya.'] },
        { img: 'assets/sahabat/wide-7.jpg', locked: true, title: ['Run, Tuah!', 'Lari, Tuah!'], text: ['What happens next takes courage.', 'Apa yang berlaku seterusnya memerlukan keberanian.'] },
        { img: 'assets/sahabat/wide-8.jpg', locked: true, title: ['Thank You, Siti', 'Terima Kasih, Siti'], text: ['Two friends learn something they will not forget.', 'Dua sahabat belajar sesuatu yang tidak akan dilupakan.'] }
      ],
      cast: [
        { img: 'assets/sahabat/cast/siti.webp', name: 'Siti', role: ['The cat. Watchful and brave', 'Si kucing. Berwaspada dan berani'] },
        { img: 'assets/sahabat/cast/tuah.webp', name: 'Tuah', role: ['The rooster. Proud of his voice', 'Si ayam. Bangga dengan suaranya'] },
        { img: 'assets/sahabat/cast/jebon.webp', name: 'Jebon', role: ['The civet. Full of sweet words', 'Si musang. Manis mulutnya'] }
      ],
      credit: ['© 2026 Institut Integriti Malaysia (IIM). First printing 2026. ISBN 978-967-5091-95-7.', '© 2026 Institut Integriti Malaysia (IIM). Cetakan pertama 2026. ISBN 978-967-5091-95-7.']
    },
    {
      id: 'budakbola', name: 'Budak Bola', short: 'Budak Bola', accent: '#ffffff',
      kind: ['Manga · In production', 'Manga · Dalam pembikinan'],
      logo: 'assets/budakbola/logo.png', logoW: 430, poster: 'assets/budakbola/detail-hero.jpg', key: 'assets/budakbola/wide-stadium.jpg', ink: true,
      film: 'budakbola', dur: 18, age: ['In production', 'Dalam pembikinan'],
      meta: [['7 characters', '7 watak'], ['Teaser 0:18', 'Tiser 0:18'], ['Bahasa Melayu', 'Bahasa Melayu']], badges: ['B&W'],
      syn: ['The stadium is on its feet for the number 10. Before the roar, there was a thirteen-year-old with a ball and a kampung field.', 'Seluruh stadium bangkit untuk nombor 10. Sebelum sorakan itu, ada seorang budak tiga belas tahun dengan sebiji bola di padang kampung.'],
      long: ['A football manga told across two ages: Mokhtar at thirteen, playing between the goalposts of a kampung field, and Mokhtar at twenty, in the national number 10 with a stadium calling his name. What you see here is the clean-sketch stage: the character sheet and the first sample page.', 'Sebuah manga bola sepak merentas dua usia: Mokhtar ketika tiga belas tahun, bermain di padang kampung, dan Mokhtar ketika dua puluh tahun, menyarung jersi nombor 10 negara sambil stadium melaungkan namanya. Yang dipaparkan di sini ialah peringkat lakaran bersih: helaian watak dan halaman contoh pertama.'],
      facts: [[['Stage', 'Peringkat'], ['Final clean sketch (sample)', 'Lakaran bersih akhir (contoh)']], [['Cast', 'Watak'], ['Mokhtar, Ayah, Ibu, Cikgu Suhaimi, Hisyam, Fauziah', 'Mokhtar, Ayah, Ibu, Cikgu Suhaimi, Hisyam, Fauziah']], [['Style', 'Gaya'], ['Black and white manga', 'Manga hitam putih']]],
      offer: { type: 'brief', label: ['Register interest', 'Daftar minat'], item: ['Budak Bola · register interest', 'Budak Bola · daftar minat'], sub: ['Manga in production · updates and pre-orders', 'Manga dalam pembikinan · berita dan prapesanan'], img: 'assets/budakbola/detail-hero.jpg' },
      epLabel: ['Panel', 'Panel'], epHead: ['Budak Bola, the first page', 'Budak Bola, halaman pertama'], epHint: ['Three panels from the sample page', 'Tiga panel daripada halaman contoh'],
      episodes: [
        { img: 'assets/budakbola/panel-1-stadium.jpg', ink: true, title: ['The Future of the Nation', 'Masa Depan Negara'], text: ['A full stadium. The number 10 on the ball. “This is the future of our nation!”', 'Stadium penuh sesak. Nombor 10 menguasai bola. “Inilah pemain masa depan negara kita!”'] },
        { img: 'assets/budakbola/panel-2-tap.jpg', ink: true, title: ['TAP!', 'TAP!'], text: ['One touch, and he is gone. “Mokhtar beats another one!”', 'Satu sentuhan, dan dia terus meluncur. “Mokhtar melepasi seorang lagi!”'] },
        { img: 'assets/budakbola/panel-3-eyes.jpg', ink: true, title: ['Where It Began', 'Di Mana Bermula'], text: ['A look in his eyes, and we are back on a kampung field with a goalpost, two friends and a ball.', 'Sekilas renungan matanya membawa kita kembali ke padang kampung, dengan tiang gol, dua rakan dan sebiji bola.'] }
      ],
      cast: [
        { img: 'assets/budakbola/cast/moktar-13.webp', name: 'Mokhtar (13)', role: ['The boy', 'Zaman budak'] },
        { img: 'assets/budakbola/cast/mokhtar-20.webp', name: 'Mokhtar (20)', role: ['The number 10', 'Nombor 10'] },
        { img: 'assets/budakbola/cast/ayah.webp', name: 'Ayah', role: ['Father', 'Bapa'] },
        { img: 'assets/budakbola/cast/ibu.webp', name: 'Ibu', role: ['Mother', 'Ibu'] },
        { img: 'assets/budakbola/cast/cikgu-suhaimi.webp', name: 'Cikgu Suhaimi', role: ['Teacher', 'Guru'] },
        { img: 'assets/budakbola/cast/hisyam.webp', name: 'Hisyam', role: ['', ''] },
        { img: 'assets/budakbola/cast/fauziah.webp', name: 'Fauziah', role: ['', ''] }
      ],
      credit: ['Budak Bola is shown at clean-sketch stage. Lettering and backgrounds are not final.', 'Budak Bola dipaparkan pada peringkat lakaran bersih. Huruf dan latar belakang belum muktamad.']
    }
  ];

  /* ── the studio: what Visual Print makes ───────────────── */
  const SERVICES = [
    { id: 'print', hue: 352, name: ['Offset & digital printing', 'Cetakan ofset & digital'], line: ['From business cards to banners', 'Daripada kad nama hingga kain rentang'],
      text: ['From business cards to banners, on offset or digital presses. The studio produces brochures, books, corporate diaries and custom souvenirs for government and private clients.', 'Daripada kad nama hingga kain rentang, dengan mesin ofset atau digital. Studio ini menghasilkan risalah, buku, diari korporat dan cenderamata untuk pelanggan kerajaan dan swasta.'],
      items: [['Business cards', 'Kad nama'], ['Brochures', 'Risalah'], ['Books & big books', 'Buku & buku besar'], ['Corporate diaries', 'Diari korporat'], ['Banners', 'Kain rentang'], ['Custom souvenirs', 'Cenderamata']] },
    { id: 'design', hue: 22, name: ['Graphic design', 'Reka bentuk grafik'], line: ['Logos, branding, campaigns', 'Logo, penjenamaan, kempen'],
      text: ['Designers who work beside the press. Logos and branding, marketing materials and website design, made to print and made to move.', 'Pereka yang bekerja di sisi mesin cetak. Logo dan penjenamaan, bahan pemasaran dan reka bentuk laman web, sedia untuk dicetak dan digerakkan.'],
      items: [['Logo & branding', 'Logo & penjenamaan'], ['Marketing materials', 'Bahan pemasaran'], ['Website design', 'Reka bentuk laman web'], ['Book layout', 'Susun atur buku'], ['Character design', 'Reka bentuk watak']] },
    { id: 'large', hue: 205, name: ['Large format printing', 'Cetakan format besar'], line: ['Events, launches, promotions', 'Acara, pelancaran, promosi'],
      text: ['Large prints for events and promotions, handled from design through to installation.', 'Cetakan besar untuk acara dan promosi, diurus daripada reka bentuk hingga pemasangan.'],
      items: [['Banners & buntings', 'Kain rentang & bunting'], ['Backdrops', 'Latar pentas'], ['Posters', 'Poster'], ['Exhibition panels', 'Panel pameran'], ['Installation', 'Pemasangan']] },
    { id: 'merch', hue: 46, name: ['Custom merchandise', 'Cenderamata tersuai'], line: ['T-shirts, mugs, character goods', 'Baju-T, mug, barangan watak'],
      text: ['Personalised merchandise for a brand, an event or a story. T-shirts and mugs, and the character goods that come out of the Originals.', 'Cenderamata tersuai untuk jenama, acara atau sesebuah kisah. Baju-T dan mug, serta barangan watak daripada siri Original.'],
      items: [['T-shirts', 'Baju-T'], ['Mugs', 'Mug'], ['Plush toys', 'Patung lembut'], ['Stickers', 'Pelekat'], ['Event kits', 'Kit acara']] },
    { id: 'pack', hue: 152, name: ['Packaging solutions', 'Penyelesaian pembungkusan'], line: ['Concept to completion', 'Konsep hingga siap'],
      text: ['Printing and design in one job: packaging that is good to look at, durable and functional, taken from concept to completion.', 'Cetakan dan reka bentuk dalam satu kerja: pembungkusan yang menarik, tahan lasak dan berfungsi, daripada konsep hingga siap.'],
      items: [['Boxes', 'Kotak'], ['Labels', 'Label'], ['Sleeves', 'Sarung'], ['Gift sets', 'Set hadiah']] },
    { id: 'video', hue: 268, name: ['Video & photography', 'Video & fotografi'], line: ['Corporate films, trailers, shorts', 'Filem korporat, treler, filem pendek'],
      text: ['Video and photography that carry a message and stay with the audience: corporate films, campaign videos, and the trailers and shorts on this platform.', 'Video dan fotografi yang menyampaikan mesej dan melekat di ingatan: filem korporat, video kempen, serta treler dan filem pendek di platform ini.'],
      items: [['Short film', 'Filem pendek'], ['Corporate film', 'Filem korporat'], ['Campaign video', 'Video kempen'], ['Animated short', 'Animasi pendek'], ['Book trailer', 'Treler buku'], ['Event coverage', 'Liputan acara'], ['Photography', 'Fotografi']],
      reel: ['JKR', 'IYRES', 'KKM'] },
    { id: 'event', hue: 320, name: ['Event organising', 'Pengurusan acara'], line: ['Venue to final bow', 'Dari lokasi hingga tirai dilabuhkan'],
      text: ['Planning from venue selection to entertainment. The team staged After Hours with Hetty Koes Endang, an edutainment dinner concert performed with sign language alongside the music.', 'Perancangan daripada pemilihan lokasi hingga hiburan. Pasukan ini mementaskan After Hours with Hetty Koes Endang, konsert makan malam edutainment yang diiringi bahasa isyarat.'],
      items: [['Dinner concerts', 'Konsert makan malam'], ['Launches', 'Majlis pelancaran'], ['School tours', 'Jelajah sekolah'], ['Screenings', 'Tayangan']] },
    { id: 'jawi', hue: 180, glyph: 'جاوي', name: ['Jawi & Arabic typesetting', 'Atur huruf Jawi & Arab'], line: ['A founding specialty', 'Kepakaran sejak awal'],
      text: ['Visual Print was one of five pioneering Bumiputera companies in typographic services, and sets Jawi and Arabic script as a specialty.', 'Visual Print ialah antara lima syarikat Bumiputera perintis dalam perkhidmatan tipografi, dengan kepakaran atur huruf Jawi dan Arab.'],
      items: [['Jawi typesetting', 'Atur huruf Jawi'], ['Arabic typesetting', 'Atur huruf Arab'], ['Bilingual books', 'Buku dwibahasa'], ['Certificates', 'Sijil']] }
  ];
  const INCLUDED = [['Print consultation', 'Konsultasi cetakan'], ['Print delivery', 'Penghantaran cetakan']];

  /* ── from screen to shelf: tie-in goods ─────────────────
   * Only the YUSUF e-book has a price. The rest are concepts that go to the studio as a brief. */
  const GOODS = [
    { id: 'yusuf-ebook', title: 'yusuf', img: 'assets/art/cover.jpg', tall: true, name: ['YUSUF e-book', 'E-buku YUSUF'], sub: ['Illustrated e-book · PDF + EPUB', 'E-buku bergambar · PDF + EPUB'], price: 19.9 },
    { id: 'sahabat-bigbook', title: 'sahabat', img: 'assets/sahabat/cover.jpg', tall: true, name: ['Sahabat Yang Setia big book', 'Buku besar Sahabat Yang Setia'], sub: ['A3 picture book for reading aloud', 'Buku bergambar A3 untuk bacaan bersama'], service: 'print' },
    { id: 'kilat-plush', title: 'yusuf', img: 'assets/art/kilat.webp', contain: true, concept: true, name: ['Kilat plush', 'Patung lembut Kilat'], sub: ['Soft, small and easy to hug', 'Lembut, kecil dan mudah dipeluk'], service: 'merch' },
    { id: 'mask-kit', title: 'sahabat', img: 'assets/sahabat/cast/siti-brave.webp', concept: true, name: ['Character mask kit', 'Kit topeng watak'], sub: ['Siti, Tuah and Jebon, for acting out the story', 'Siti, Tuah dan Jebon, untuk melakonkan semula cerita'], service: 'print' },
    { id: 'jersey-10', title: 'budakbola', img: 'assets/budakbola/detail-hero.jpg', ink: true, concept: true, name: ['Budak Bola No. 10 jersey', 'Jersi No. 10 Budak Bola'], sub: ['Kids and adult sizes', 'Saiz kanak-kanak dan dewasa'], service: 'merch' },
    { id: 'flashcards', title: 'sahabat', img: 'assets/sahabat/cast/tuah-full.webp', concept: true, name: ['Kosa kata flashcards', 'Kad imbas kosa kata'], sub: ['Five words from the story', 'Lima perkataan daripada cerita'], service: 'print' },
    { id: 'feelings-cards', title: 'yusuf', img: 'assets/feel/gembira.webp', contain: true, concept: true, name: ['Yusuf feelings cards', 'Kad perasaan Yusuf'], sub: ['Six expressions to name together', 'Enam ekspresi untuk dikenali bersama'], service: 'print' },
    { id: 'classroom-poster', title: 'sahabat', img: 'assets/sahabat/wide-8.jpg', concept: true, name: ['Classroom poster set', 'Set poster bilik darjah'], sub: ['Large format, scene by scene', 'Format besar, babak demi babak'], service: 'large' }
  ];

  /* ── play and learn ────────────────────────────────────── */
  const QUIZ = [
    { q: ['Who is Siti’s best friend?', 'Siapakah sahabat baik Siti?'], img: 'assets/sahabat/cast/siti.webp', a: [['Tuah', 'Tuah'], ['Jebon', 'Jebon'], ['Kilat', 'Kilat']], ok: 0 },
    { q: ['Who pounced on Tuah?', 'Siapakah yang menerkam Tuah?'], img: 'assets/sahabat/cast/tuah.webp', a: [['Siti the cat', 'Siti si kucing'], ['Jebon the civet', 'Jebon si musang'], ['A tiger', 'Seekor harimau']], ok: 1 },
    { q: ['Where did Tuah and Siti rest?', 'Di manakah Tuah dan Siti rehat?'], img: 'assets/sahabat/wide-3.jpg', a: [['By the stream', 'Di tepi sungai'], ['On the forest path', 'Di atas denai hutan'], ['Siti in the hollow, Tuah on the branch', 'Siti di dalam lubang, Tuah di atas dahan']], ok: 2 }
  ];
  const VOCAB = [['Sahabat', 'Friend'], ['Berehat', 'To rest'], ['Dahan', 'Branch'], ['Setia kawan', 'Loyal to friends'], ['Berkokok', 'To crow']];
  const FEELINGS = [['tenang', 'Calm', 'Tenang'], ['gembira', 'Happy', 'Gembira'], ['cemas', 'Anxious', 'Cemas'], ['sedih', 'Sad', 'Sedih'], ['fokus', 'Focused', 'Fokus'], ['tertekan', 'Overwhelmed', 'Tertekan']];

  /* ── page copy ─────────────────────────────────────────── */
  const I18N = {
    en: {
      'ident.line': 'Stories. Print. Film.',
      'gate.title': 'Who’s creating today?', 'gate.lead': 'Pick one. The shelves rearrange around what you need.', 'gate.switch': 'Switch profile',
      'nav.home': 'Home', 'nav.originals': 'Originals', 'nav.studio': 'Studio', 'nav.shop': 'Shop', 'nav.about': 'About', 'nav.reels': 'Reels', 'nav.films': 'Films',
      'reels.title': 'Reels', 'row.reels': 'Reels', 'row.reelsHint': 'Short clips from the Originals. Swipe, watch, add to bag.', 'reels.open': 'Open Reels', 'reels.close': 'Close Reels', 'reels.prev': 'Previous reel', 'reels.next': 'Next reel', 'reels.watch': 'Watch reel: {name}',
      'reels.like': 'Like', 'reels.liked': 'Liked', 'reels.share': 'Share', 'reels.more': 'Details', 'reels.copied': 'Link copied', 'reels.inBag': 'In your bag', 'reels.viewBag': 'View bag', 'reels.read': 'Read the preview', 'reels.start': 'Start your project', 'reels.pause': 'Pause the reel', 'reels.play': 'Play the reel', 'reels.studio': 'Visual Production Studio', 'reels.shareText': '{name} on Visual Production', 'search.reel': 'Reel',
      'bb.play': 'Play trailer', 'bb.watch': 'Watch the film', 'bb.more': 'More info', 'bb.pause': 'Pause the trailer', 'bb.resume': 'Play the trailer', 'bb.soundOn': 'Turn sound on', 'bb.soundOff': 'Turn sound off', 'bb.show': 'Show {name}',
      'film.pause': 'Pause', 'film.play': 'Play', 'film.replay': 'Replay', 'film.position': 'Position in the film', 'film.at': '{t} of {d}', 'film.full': 'Full screen', 'film.exitFull': 'Leave full screen', 'film.fail': 'The film could not load. Check your connection and try again.', 'film.retry': 'Try again', 'film.watch': 'Watch {name}, {d}', 'film.credits': 'Film credits',
      'row.films': 'Films, start to finish', 'row.filmsHint': 'Finished shorts you can watch in full', 'yourfilm.title': 'Your film here', 'yourfilm.text': 'A short, a campaign film or a book trailer. Tell the studio what it is about.',
      'row.originals': 'VP Originals', 'row.originalsHint': 'Stories developed, printed and filmed in-house',
      'row.studio': 'The studio: eight things we make', 'row.studioHint': 'Open one to see what you can order',
      'row.squad': 'Budak Bola: meet the squad', 'row.squadHint': 'From the character sheet',
      'row.play': 'Play and learn', 'row.playHint': 'A quiz, word cards and feelings to name together',
      'row.goods': 'From screen to shelf', 'row.goodsHint': 'Books, toys and classroom sets from the Originals',
      'row.prev': 'Scroll back', 'row.next': 'Scroll forward',
      'card.new': 'New', 'card.soon': 'In production', 'card.concept': 'Concept', 'card.quote': 'Quote on request', 'card.open': 'Open', 'card.locked': 'In the book',
      'commission.title': 'Your story here', 'commission.text': 'Have a character, a campaign or a book in mind? We can develop it, print it and film it.', 'commission.cta': 'Commission an Original',
      'included': 'Included with every job',
      'play.quiz': 'Uji Minda quiz', 'play.quizSub': 'Three questions from Sahabat Yang Setia', 'play.start': 'Start the quiz', 'play.flip': 'Tap to flip', 'play.word': 'Word card', 'play.feel': 'Yusuf feels',
      'quiz.title': 'How well do you know the story?', 'quiz.count': 'Question {n} of {t}', 'quiz.right': 'Correct!', 'quiz.wrong': 'Not quite. The answer is: {a}', 'quiz.next': 'Next question', 'quiz.finish': 'See my score',
      'quiz.score': 'You scored {n} out of {t}', 'quiz.great': 'Setia kawan! You know this story by heart.', 'quiz.ok': 'Good try. The first four scenes are open if you want to read again.', 'quiz.again': 'Play again', 'quiz.read': 'Read the story',
      'title.cast': 'Cast', 'title.shelf': 'From screen to shelf', 'title.read': 'Read a preview',
      'reader.prev': 'Previous', 'reader.next': 'Next', 'reader.count': '{label} {n} of {t}', 'reader.locked': 'This scene is in the full book', 'reader.original': 'Original text',
      'service.order': 'What you can order', 'service.kicker': 'Studio service {n} of {t}', 'service.reel': 'On the reel', 'service.reelNote': 'Client films listed on visualprintkl.com', 'service.watch': 'Watch on visualprintkl.com',
      'cta.start': 'Start a project', 'cta.brief': 'Build a brief', 'cta.add': 'Add to bag', 'cta.enquire': 'Add to brief',
      'builder.eyebrow': 'Project builder', 'builder.title': 'What are we making?', 'builder.s1': '1. Pick a service', 'builder.s2': '2. Pick what you need', 'builder.s3': '3. Size and date',
      'builder.qty': 'Quantity', 'builder.date': 'Needed by', 'builder.note': 'Anything we should know?', 'builder.docket': 'Job docket', 'builder.quote': 'Quoted by the studio after review', 'builder.add': 'Add to bag',
      'builder.dService': 'Service', 'builder.dItems': 'Items', 'builder.dQty': 'Quantity', 'builder.dDate': 'Needed by', 'builder.dNote': 'Notes', 'builder.none': 'Not chosen yet', 'builder.open': 'Flexible', 'builder.pick': 'Pick at least one item.',
      'bag.open': 'Open your bag', 'bag.title': 'Your bag', 'bag.empty': 'Nothing here yet. Add an e-book or build a brief for the studio.', 'bag.total': 'To pay now', 'bag.email': 'Your email', 'bag.go': 'Continue',
      'bag.emailErr': 'Enter a valid email address, like name@example.com.', 'bag.quoted': '{n} items will be quoted by the studio.', 'bag.quoted1': '1 item will be quoted by the studio.', 'bag.remove': 'Remove {name}', 'bag.fewer': 'One fewer', 'bag.more': 'One more', 'bag.copies': 'Copies',
      'bag.fine': 'Preview build: no payment is taken and nothing is sent until you press send in your own email app.',
      'bag.doneTitle': 'Almost there', 'bag.doneBuy': 'In the live store this step opens the payment page for {total}, and the e-book is emailed after payment. Nothing was charged.', 'bag.doneLive': 'Open the payment page to pay {total}. Your e-book is emailed after payment.',
      'bag.doneBrief': 'Your brief is ready. The button below opens your email app with everything filled in, addressed to the studio.', 'bag.mail': 'Email the brief to the studio', 'bag.pay': 'Open the payment page', 'bag.back': 'Keep browsing',
      'bag.added': 'Added to your bag', 'bag.briefSubject': 'Project brief from Visual Production',
      'search.open': 'Search', 'search.hint': 'Try “Siti”, “banner”, “Jawi” or “trailer”.', 'search.none': 'Nothing matches “{q}”. Try a character, a product or a service.', 'search.title': 'Title', 'search.service': 'Studio', 'search.good': 'Shop', 'search.cast': 'Character',
      'about.eyebrow': 'The studio', 'about.title': 'A print house since 1989. Now it tells stories too.',
      'about.p1': 'Visual Production is the story and screen side of Visual Print Sdn. Bhd. The same team that sets the type, runs the press and binds the book now develops the characters, cuts the trailer and ships the merchandise.',
      'about.p2': 'Visual Print is registered with the Ministry of Finance Malaysia and was one of five pioneering Bumiputera companies in typographic services, with specialist setting in Jawi and Arabic script.',
      'about.s1': 'years in operation', 'about.s2': 'projects delivered', 'about.s3': 'founded in Kuala Lumpur', 'about.s4': 'Jawi and Arabic typesetting',
      'foot.by': 'A platform by Visual Print Sdn. Bhd. (186281-A)', 'foot.hours': 'Monday to Friday, 9:00 am to 6:00 pm', 'foot.preview': 'Preview build. Payments are not connected, so nothing is charged.',
      'foot.rights': 'Sahabat Yang Setia © 2026 Institut Integriti Malaysia (IIM). The YUSUF e-book and Budak Bola are shown as works in development. Istimewa is presented by Triple Ace Studio.',
      'ui.close': 'Close'
    },
    ms: {
      'ident.line': 'Kisah. Cetakan. Filem.',
      'gate.title': 'Siapa yang berkarya hari ini?', 'gate.lead': 'Pilih satu. Rak akan disusun mengikut keperluan anda.', 'gate.switch': 'Tukar profil',
      'nav.home': 'Utama', 'nav.originals': 'Original', 'nav.studio': 'Studio', 'nav.shop': 'Kedai', 'nav.about': 'Tentang', 'nav.reels': 'Reels', 'nav.films': 'Filem',
      'reels.title': 'Reels', 'row.reels': 'Reels', 'row.reelsHint': 'Klip pendek daripada siri Original. Leret, tonton, tambah ke beg.', 'reels.open': 'Buka Reels', 'reels.close': 'Tutup Reels', 'reels.prev': 'Reel sebelumnya', 'reels.next': 'Reel seterusnya', 'reels.watch': 'Tonton reel: {name}',
      'reels.like': 'Suka', 'reels.liked': 'Disukai', 'reels.share': 'Kongsi', 'reels.more': 'Butiran', 'reels.copied': 'Pautan disalin', 'reels.inBag': 'Dalam beg anda', 'reels.viewBag': 'Lihat beg', 'reels.read': 'Baca pratonton', 'reels.start': 'Mulakan projek anda', 'reels.pause': 'Jeda reel', 'reels.play': 'Main reel', 'reels.studio': 'Studio Visual Production', 'reels.shareText': '{name} di Visual Production', 'search.reel': 'Reel',
      'bb.play': 'Main treler', 'bb.watch': 'Tonton filem', 'bb.more': 'Maklumat lanjut', 'bb.pause': 'Jeda treler', 'bb.resume': 'Main treler', 'bb.soundOn': 'Hidupkan bunyi', 'bb.soundOff': 'Matikan bunyi', 'bb.show': 'Papar {name}',
      'film.pause': 'Jeda', 'film.play': 'Main', 'film.replay': 'Main semula', 'film.position': 'Kedudukan dalam filem', 'film.at': '{t} daripada {d}', 'film.full': 'Skrin penuh', 'film.exitFull': 'Keluar dari skrin penuh', 'film.fail': 'Filem tidak dapat dimuatkan. Semak sambungan anda dan cuba lagi.', 'film.retry': 'Cuba lagi', 'film.watch': 'Tonton {name}, {d}', 'film.credits': 'Kredit filem',
      'row.films': 'Filem, dari mula hingga tamat', 'row.filmsHint': 'Filem pendek yang boleh ditonton sepenuhnya', 'yourfilm.title': 'Filem anda di sini', 'yourfilm.text': 'Filem pendek, filem kempen atau treler buku. Beritahu studio tentang ideanya.',
      'row.originals': 'VP Original', 'row.originalsHint': 'Kisah yang dibangunkan, dicetak dan difilemkan sendiri',
      'row.studio': 'Studio: lapan perkara yang kami hasilkan', 'row.studioHint': 'Buka satu untuk melihat apa yang boleh ditempah',
      'row.squad': 'Budak Bola: kenali pasukan', 'row.squadHint': 'Daripada helaian watak',
      'row.play': 'Main dan belajar', 'row.playHint': 'Kuiz, kad perkataan dan perasaan untuk dikenali bersama',
      'row.goods': 'Dari skrin ke rak', 'row.goodsHint': 'Buku, mainan dan set bilik darjah daripada siri Original',
      'row.prev': 'Tatal ke belakang', 'row.next': 'Tatal ke hadapan',
      'card.new': 'Baharu', 'card.soon': 'Dalam pembikinan', 'card.concept': 'Konsep', 'card.quote': 'Sebut harga atas permintaan', 'card.open': 'Buka', 'card.locked': 'Dalam buku',
      'commission.title': 'Kisah anda di sini', 'commission.text': 'Ada watak, kempen atau buku dalam fikiran? Kami boleh membangunkan, mencetak dan memfilemkannya.', 'commission.cta': 'Tempah sebuah Original',
      'included': 'Disertakan dengan setiap kerja',
      'play.quiz': 'Kuiz Uji Minda', 'play.quizSub': 'Tiga soalan daripada Sahabat Yang Setia', 'play.start': 'Mulakan kuiz', 'play.flip': 'Ketik untuk balikkan', 'play.word': 'Kad perkataan', 'play.feel': 'Perasaan Yusuf',
      'quiz.title': 'Sejauh mana anda mengenali kisah ini?', 'quiz.count': 'Soalan {n} daripada {t}', 'quiz.right': 'Betul!', 'quiz.wrong': 'Belum tepat. Jawapannya: {a}', 'quiz.next': 'Soalan seterusnya', 'quiz.finish': 'Lihat markah saya',
      'quiz.score': 'Markah anda {n} daripada {t}', 'quiz.great': 'Setia kawan! Anda benar-benar mengenali kisah ini.', 'quiz.ok': 'Cubaan yang baik. Empat babak pertama terbuka jika anda mahu membaca semula.', 'quiz.again': 'Main semula', 'quiz.read': 'Baca kisah ini',
      'title.cast': 'Watak', 'title.shelf': 'Dari skrin ke rak', 'title.read': 'Baca pratonton',
      'reader.prev': 'Sebelum', 'reader.next': 'Seterusnya', 'reader.count': '{label} {n} daripada {t}', 'reader.locked': 'Babak ini ada dalam buku penuh', 'reader.original': 'Teks asal',
      'service.order': 'Apa yang boleh ditempah', 'service.kicker': 'Perkhidmatan studio {n} daripada {t}', 'service.reel': 'Dalam gulungan', 'service.reelNote': 'Filem pelanggan yang disenaraikan di visualprintkl.com', 'service.watch': 'Tonton di visualprintkl.com',
      'cta.start': 'Mulakan projek', 'cta.brief': 'Bina taklimat', 'cta.add': 'Tambah ke beg', 'cta.enquire': 'Tambah ke taklimat',
      'builder.eyebrow': 'Pembina projek', 'builder.title': 'Apa yang kita hasilkan?', 'builder.s1': '1. Pilih perkhidmatan', 'builder.s2': '2. Pilih keperluan anda', 'builder.s3': '3. Saiz dan tarikh',
      'builder.qty': 'Kuantiti', 'builder.date': 'Diperlukan pada', 'builder.note': 'Ada apa-apa yang perlu kami tahu?', 'builder.docket': 'Doket kerja', 'builder.quote': 'Sebut harga diberikan oleh studio selepas semakan', 'builder.add': 'Tambah ke beg',
      'builder.dService': 'Perkhidmatan', 'builder.dItems': 'Item', 'builder.dQty': 'Kuantiti', 'builder.dDate': 'Diperlukan pada', 'builder.dNote': 'Nota', 'builder.none': 'Belum dipilih', 'builder.open': 'Fleksibel', 'builder.pick': 'Pilih sekurang-kurangnya satu item.',
      'bag.open': 'Buka beg anda', 'bag.title': 'Beg anda', 'bag.empty': 'Masih kosong. Tambah e-buku atau bina taklimat untuk studio.', 'bag.total': 'Bayar sekarang', 'bag.email': 'E-mel anda', 'bag.go': 'Teruskan',
      'bag.emailErr': 'Masukkan alamat e-mel yang sah, contohnya nama@contoh.com.', 'bag.quoted': '{n} item akan diberi sebut harga oleh studio.', 'bag.quoted1': '1 item akan diberi sebut harga oleh studio.', 'bag.remove': 'Buang {name}', 'bag.fewer': 'Kurangkan satu', 'bag.more': 'Tambah satu', 'bag.copies': 'Salinan',
      'bag.fine': 'Binaan pratonton: tiada bayaran diambil dan tiada apa-apa dihantar sehingga anda menekan hantar dalam aplikasi e-mel anda sendiri.',
      'bag.doneTitle': 'Hampir selesai', 'bag.doneBuy': 'Dalam kedai sebenar, langkah ini membuka halaman pembayaran untuk {total}, dan e-buku dihantar melalui e-mel selepas bayaran. Tiada caj dikenakan.', 'bag.doneLive': 'Buka halaman pembayaran untuk membayar {total}. E-buku anda dihantar melalui e-mel selepas bayaran.',
      'bag.doneBrief': 'Taklimat anda sudah sedia. Butang di bawah membuka aplikasi e-mel anda dengan semua butiran, dialamatkan kepada studio.', 'bag.mail': 'E-mel taklimat kepada studio', 'bag.pay': 'Buka halaman pembayaran', 'bag.back': 'Teruskan melayari',
      'bag.added': 'Ditambah ke beg anda', 'bag.briefSubject': 'Taklimat projek daripada Visual Production',
      'search.open': 'Cari', 'search.hint': 'Cuba “Siti”, “kain rentang”, “Jawi” atau “treler”.', 'search.none': 'Tiada padanan untuk “{q}”. Cuba nama watak, produk atau perkhidmatan.', 'search.title': 'Judul', 'search.service': 'Studio', 'search.good': 'Kedai', 'search.cast': 'Watak',
      'about.eyebrow': 'Studio', 'about.title': 'Rumah percetakan sejak 1989. Kini turut bercerita.',
      'about.p1': 'Visual Production ialah cabang cerita dan skrin Visual Print Sdn. Bhd. Pasukan yang mengatur huruf, menjalankan mesin cetak dan menjilid buku kini turut membangunkan watak, menyunting treler dan menghantar cenderamata.',
      'about.p2': 'Visual Print berdaftar dengan Kementerian Kewangan Malaysia dan merupakan antara lima syarikat Bumiputera perintis dalam perkhidmatan tipografi, dengan kepakaran atur huruf Jawi dan Arab.',
      'about.s1': 'tahun beroperasi', 'about.s2': 'projek disiapkan', 'about.s3': 'ditubuhkan di Kuala Lumpur', 'about.s4': 'atur huruf Jawi dan Arab',
      'foot.by': 'Sebuah platform oleh Visual Print Sdn. Bhd. (186281-A)', 'foot.hours': 'Isnin hingga Jumaat, 9:00 pagi hingga 6:00 petang', 'foot.preview': 'Binaan pratonton. Pembayaran belum disambungkan, jadi tiada caj dikenakan.',
      'foot.rights': 'Sahabat Yang Setia © 2026 Institut Integriti Malaysia (IIM). E-buku YUSUF dan Budak Bola dipaparkan sebagai karya yang sedang dibangunkan. Istimewa dipersembahkan oleh Triple Ace Studio.',
      'ui.close': 'Tutup'
    }
  };

  global.VP = { STORE, PROFILES, TITLES, SERVICES, INCLUDED, GOODS, QUIZ, VOCAB, FEELINGS, I18N };
})(window);
