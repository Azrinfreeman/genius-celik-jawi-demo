(function () {
  "use strict";

  const LEVEL_ART = {
    letters: "assets/level-letters.svg",
    trace: "assets/level-trace.svg",
    story: "assets/level-story.svg"
  };

  const levels = [
    {
      id: "level1",
      number: 1,
      title: "Level 1: Learn Jawi Letters and Sounds",
      title_ms: "Tahap 1: Belajar Huruf Jawi dan Bunyi",
      shortTitle: "Letters and Sounds",
      shortTitle_ms: "Huruf dan Bunyi",
      description: "Tap all Jawi letters, learn their names, then try a simple letter quiz.",
      description_ms: "Ketik kesemua huruf Jawi, pelajari namanya, kemudian cuba kuiz huruf yang mudah.",
      purpose: "Recognize basic Jawi letter shapes and connect each letter with its sound or name.",
      purpose_ms: "Mengenali bentuk huruf Jawi asas dan menghubungkan setiap huruf dengan bunyi atau namanya.",
      image: LEVEL_ART.letters,
      stageId: "letters-sounds",
      stageName: "Learning and Letter Quiz",
      stageName_ms: "Pembelajaran dan Kuiz Huruf",
      maxStageCount: 1
    },
    {
      id: "level2",
      number: 2,
      title: "Level 2: Listen and Choose the Letter",
      title_ms: "Tahap 2: Dengar dan Pilih Huruf",
      shortTitle: "Listen and Choose",
      shortTitle_ms: "Dengar dan Pilih",
      description: "Hear or see a letter name, then tap the correct Jawi letter.",
      description_ms: "Dengar atau lihat nama huruf, kemudian ketik huruf Jawi yang betul.",
      purpose: "Improve listening skills and strengthen the sound-to-shape connection.",
      purpose_ms: "Meningkatkan kemahiran mendengar dan mengukuhkan hubungan bunyi-ke-bentuk.",
      image: LEVEL_ART.letters,
      stageId: "listen-choose",
      stageName: "Listening Challenge",
      stageName_ms: "Cabaran Mendengar",
      maxStageCount: 1
    },
    {
      id: "level3",
      number: 3,
      title: "Level 3: Trace the Jawi Letter",
      title_ms: "Tahap 3: Surih Huruf Jawi",
      shortTitle: "Trace Letter",
      shortTitle_ms: "Surih Huruf",
      description: "Trace a large Jawi letter using mouse, touch, or tablet pen.",
      description_ms: "Surih huruf Jawi yang besar menggunakan tetikus, sentuhan, atau pen tablet.",
      purpose: "Practice writing motion and remember Jawi letter shapes through drawing.",
      purpose_ms: "Berlatih gerakan menulis dan mengingati bentuk huruf Jawi melalui lukisan.",
      image: LEVEL_ART.trace,
      stageId: "trace-letter",
      stageName: "Tracing Practice",
      stageName_ms: "Latihan Menyurih",
      maxStageCount: 1
    },
    {
      id: "level4",
      number: 4,
      title: "Level 4: Jawi Letter Puzzle",
      title_ms: "Tahap 4: Teka-teki Huruf Jawi",
      shortTitle: "Letter Puzzle",
      shortTitle_ms: "Teka-teki Huruf",
      description: "Drag puzzle pieces into place to complete a Jawi letter.",
      description_ms: "Seret kepingan teka-teki ke tempatnya untuk melengkapkan huruf Jawi.",
      purpose: "Build visual recognition and problem-solving through a letter puzzle.",
      purpose_ms: "Membina pengecaman visual dan penyelesaian masalah melalui teka-teki huruf.",
      image: LEVEL_ART.letters,
      stageId: "letter-puzzle",
      stageName: "Puzzle Completion",
      stageName_ms: "Penyelesaian Teka-teki",
      maxStageCount: 1
    },
    {
      id: "level5",
      number: 5,
      title: "Level 5: Find the Hidden Jawi Letter",
      title_ms: "Tahap 5: Cari Huruf Jawi Tersembunyi",
      shortTitle: "Hidden Letter",
      shortTitle_ms: "Huruf Tersembunyi",
      description: "Find hidden Jawi letters inside a colorful scene.",
      description_ms: "Cari huruf Jawi yang tersembunyi di dalam pemandangan yang berwarna-warni.",
      purpose: "Improve focus, observation, and visual letter recognition.",
      purpose_ms: "Meningkatkan fokus, pemerhatian, dan pengecaman huruf visual.",
      image: LEVEL_ART.letters,
      stageId: "hidden-letter",
      stageName: "Hidden Letter Hunt",
      stageName_ms: "Carian Huruf Tersembunyi",
      maxStageCount: 1
    },
    {
      id: "level6",
      number: 6,
      title: "Level 6: Jawi Balloon Pop",
      title_ms: "Tahap 6: Letup Belon Jawi",
      shortTitle: "Balloon Pop",
      shortTitle_ms: "Letup Belon",
      description: "Pop the balloon that contains the correct Jawi letter.",
      description_ms: "Letupkan belon yang mengandungi huruf Jawi yang betul.",
      purpose: "Practice quick recognition with active, playful revision.",
      purpose_ms: "Berlatih pengecaman pantas dengan semakan yang aktif dan menyeronokkan.",
      image: LEVEL_ART.letters,
      stageId: "balloon-pop",
      stageName: "Balloon Pop Challenge",
      stageName_ms: "Cabaran Letup Belon",
      maxStageCount: 1
    },
    {
      id: "level7",
      number: 7,
      title: "Level 7: Jawi Memory Card Match",
      title_ms: "Tahap 7: Padanan Kad Memori Jawi",
      shortTitle: "Memory Match",
      shortTitle_ms: "Padanan Memori",
      description: "Flip cards and match Jawi letters with their letter names.",
      description_ms: "Terbalikkan kad dan padankan huruf Jawi dengan nama hurufnya.",
      purpose: "Improve memory while reinforcing letter names and shapes.",
      purpose_ms: "Meningkatkan ingatan sambil mengukuhkan nama dan bentuk huruf.",
      image: LEVEL_ART.letters,
      stageId: "memory-match",
      stageName: "Card Matching",
      stageName_ms: "Padanan Kad",
      maxStageCount: 1
    },
    {
      id: "level8",
      number: 8,
      title: "Level 8: Arrange Jawi Letters in Order",
      title_ms: "Tahap 8: Susun Huruf Jawi Mengikut Urutan",
      shortTitle: "Letter Order",
      shortTitle_ms: "Urutan Huruf",
      description: "Drag Jawi letters into the correct alphabet order.",
      description_ms: "Seret huruf Jawi ke dalam urutan abjad yang betul.",
      purpose: "Learn alphabet progression and sequencing.",
      purpose_ms: "Pelajari perkembangan dan urutan abjad.",
      image: LEVEL_ART.letters,
      stageId: "letter-order",
      stageName: "Ordering Train",
      stageName_ms: "Kereta Api Urutan",
      maxStageCount: 1
    },
    {
      id: "level9",
      number: 9,
      title: "Level 9: Build a Simple Jawi Word",
      title_ms: "Tahap 9: Bina Perkataan Jawi Mudah",
      shortTitle: "Build Word",
      shortTitle_ms: "Bina Perkataan",
      description: "Use Jawi letters to build a simple word that matches a picture.",
      description_ms: "Gunakan huruf Jawi untuk membina perkataan mudah yang sepadan dengan gambar.",
      purpose: "Introduce simple Jawi spelling and letter combinations.",
      purpose_ms: "Memperkenalkan ejaan Jawi mudah dan gabungan huruf.",
      image: LEVEL_ART.trace,
      stageId: "build-word",
      stageName: "Word Builder",
      stageName_ms: "Pembina Perkataan",
      maxStageCount: 1
    },
    {
      id: "level10",
      number: 10,
      title: "Level 10: Read a Simple Jawi Word",
      title_ms: "Tahap 10: Baca Perkataan Jawi Mudah",
      shortTitle: "Read Word",
      shortTitle_ms: "Baca Perkataan",
      description: "Tap a Jawi word to read it, then choose the matching picture.",
      description_ms: "Ketik perkataan Jawi untuk membacanya, kemudian pilih gambar yang sepadan.",
      purpose: "Connect Jawi words with meaning and build early reading skills.",
      purpose_ms: "Menghubungkan perkataan Jawi dengan makna dan membina kemahiran membaca awal.",
      image: LEVEL_ART.story,
      stageId: "read-word",
      stageName: "Word Reading",
      stageName_ms: "Bacaan Perkataan",
      maxStageCount: 1
    },
    {
      id: "level11",
      number: 11,
      title: "Level 11: Read a Short Jawi Story",
      title_ms: "Tahap 11: Baca Cerita Jawi Pendek",
      shortTitle: "Short Story",
      shortTitle_ms: "Cerita Pendek",
      description: "Read a short Jawi story, tap words, and answer one question.",
      description_ms: "Baca cerita Jawi pendek, ketik perkataan, dan jawab satu soalan.",
      purpose: "Read Jawi in context and understand simple words in a story.",
      purpose_ms: "Membaca Jawi dalam konteks dan memahami perkataan mudah dalam cerita.",
      image: LEVEL_ART.story,
      stageId: "short-story",
      stageName: "Story Reading",
      stageName_ms: "Bacaan Cerita",
      maxStageCount: 10
    },
    {
      id: "level12",
      number: 12,
      title: "Level 12: Jawi Adventure Quiz",
      title_ms: "Tahap 12: Kuiz Pengembaraan Jawi",
      shortTitle: "Adventure Quiz",
      shortTitle_ms: "Kuiz Pengembaraan",
      description: "Complete a final mixed quiz with letters, sounds, words, and reading.",
      description_ms: "Lengkapkan kuiz campuran terakhir dengan huruf, bunyi, perkataan, dan bacaan.",
      purpose: "Review everything learned and celebrate completing the Jawi adventure.",
      purpose_ms: "Semak semua yang dipelajari dan raikan penamatan pengembaraan Jawi.",
      image: LEVEL_ART.story,
      stageId: "adventure-quiz",
      stageName: "Final Adventure",
      stageName_ms: "Pengembaraan Akhir",
      maxStageCount: 1
    },
    {
      id: "level13",
      number: 13,
      title: "Level 13: Jawi Post Office",
      title_ms: "Tahap 13: Pejabat Pos Jawi",
      shortTitle: "Jawi Post Office",
      shortTitle_ms: "Pejabat Pos Jawi",
      description: "Read each Jawi word and deliver the mail to the matching picture mailbox.",
      description_ms: "Baca setiap perkataan Jawi dan hantar surat ke peti gambar yang betul.",
      purpose: "Build reading fluency by connecting a complete Jawi word to its meaning in a playful scene.",
      purpose_ms: "Membina kelancaran membaca dengan menghubungkan perkataan Jawi lengkap kepada maksudnya dalam suasana yang menyeronokkan.",
      image: LEVEL_ART.story,
      stageId: "post-office",
      stageName: "Mail Delivery",
      stageName_ms: "Penghantaran Surat",
      maxStageCount: 5
    },
    {
      id: "level14",
      number: 14,
      title: "Level 14: Jawi Word Forge",
      title_ms: "Tahap 14: Tempa Perkataan Jawi",
      shortTitle: "Word Forge",
      shortTitle_ms: "Tempa Perkataan",
      description: "Build a Jawi word tile by tile to power the village lantern.",
      description_ms: "Bina perkataan Jawi keping demi keping untuk menyalakan tanglung kampung.",
      purpose: "Sequence Jawi letters into a complete word and connect spelling with meaning.",
      purpose_ms: "Menyusun huruf Jawi menjadi perkataan lengkap dan menghubungkan ejaan dengan maksud.",
      image: LEVEL_ART.trace,
      stageId: "word-forge",
      stageName: "Word Building",
      stageName_ms: "Pembinaan Perkataan",
      maxStageCount: 5
    },    {
      id: "level15",
      number: 15,
      title: "Level 15: Jawi Sentence Garden",
      title_ms: "Tahap 15: Taman Ayat Jawi",
      shortTitle: "Sentence Garden",
      shortTitle_ms: "Taman Ayat",
      description: "Arrange Jawi word tiles to grow a complete sentence.",
      description_ms: "Susun kepingan perkataan Jawi untuk menumbuhkan ayat lengkap.",
      purpose: "Connect familiar Jawi words in the correct order and read a complete sentence.",
      purpose_ms: "Menghubungkan perkataan Jawi yang biasa dalam urutan betul dan membaca ayat lengkap.",
      image: LEVEL_ART.story,
      stageId: "sentence-garden",
      stageName: "Sentence Building",
      stageName_ms: "Pembinaan Ayat",
      maxStageCount: 5
    },    {
      id: "level16",
      number: 16,
      title: "Level 16: Jawi Story Sequencer",
      title_ms: "Tahap 16: Penyusun Cerita Jawi",
      shortTitle: "Story Sequencer",
      shortTitle_ms: "Penyusun Cerita",
      description: "Arrange complete Jawi sentences to guide a story across the bridge.",
      description_ms: "Susun ayat Jawi lengkap untuk membawa cerita merentasi jambatan.",
      purpose: "Understand simple narrative order and connect sentences into a meaningful sequence.",
      purpose_ms: "Memahami urutan cerita mudah dan menghubungkan ayat menjadi urutan yang bermakna.",
      image: LEVEL_ART.story,
      stageId: "story-sequencer",
      stageName: "Story Ordering",
      stageName_ms: "Susunan Cerita",
      maxStageCount: 4
    },  ];

  const worldChapters = [
    {
      id: "chapter1",
      order: 1,
      title_en: "Letter Grove",
      title_ms: "Rimba Huruf",
      description_en: "Meet, hear, trace, and solve Jawi letters.",
      description_ms: "Kenali, dengar, surih, dan selesaikan huruf Jawi.",
      levelIds: ["level1", "level2", "level3", "level4"],
      theme: "grove",
      art: {
        background: "assets/village/chapter-letter-grove.webp",
        fallbackClass: "chapter-art-grove",
        position: "center 52%",
        decorativeAlt: ""
      }
    },
    {
      id: "chapter2",
      order: 2,
      title_en: "Discovery Trail",
      title_ms: "Laluan Teroka",
      description_en: "Notice, choose, remember, and order letters.",
      description_ms: "Cari, pilih, ingat, dan susun huruf Jawi.",
      levelIds: ["level5", "level6", "level7", "level8"],
      theme: "trail",
      art: {
        background: "assets/village/chapter-discovery-trail.webp",
        fallbackClass: "chapter-art-trail",
        position: "center 50%",
        decorativeAlt: ""
      }
    },
    {
      id: "chapter3",
      order: 3,
      title_en: "Reading Quarter",
      title_ms: "Pekan Bacaan",
      description_en: "Build words, read them, and understand a short story.",
      description_ms: "Bina perkataan, baca, dan fahami cerita pendek.",
      levelIds: ["level9", "level10", "level11", "level12"],
      theme: "quarter",
      art: {
        background: "assets/village/chapter-reading-quarter.webp",
        fallbackClass: "chapter-art-quarter",
        position: "center 48%",
        decorativeAlt: ""
      }
    },
    {
      id: "chapter4",
      order: 4,
      title_en: "Story Finale",
      title_ms: "Kampung Cerita",
      description_en: "Use Jawi in missions, words, sentences, and story order.",
      description_ms: "Gunakan Jawi dalam misi, perkataan, ayat, dan susunan cerita.",
      levelIds: ["level13", "level14", "level15", "level16"],
      theme: "finale",
      art: {
        background: "assets/village/chapter-story-finale.webp",
        fallbackClass: "chapter-art-finale",
        position: "center 50%",
        decorativeAlt: ""
      }
    }
  ];

  const worldLocations = [
    { levelId: "level1", chapterId: "chapter1", orderInChapter: 1, landmark: "gate", icon: "ا", title_en: "Welcome Gate", title_ms: "Pintu Selamat Datang", x: 18, y: 68, worldX: 8, worldY: 67, color: "gold" },
    { levelId: "level2", chapterId: "chapter1", orderInChapter: 2, landmark: "sound-garden", icon: "♪", title_en: "Sound Garden", title_ms: "Taman Bunyi", x: 40, y: 44, worldX: 20, worldY: 49, color: "sky" },
    { levelId: "level3", chapterId: "chapter1", orderInChapter: 3, landmark: "writing-tree", icon: "✎", title_en: "Writing Tree", title_ms: "Pokok Menulis", x: 64, y: 62, worldX: 32, worldY: 64, color: "green" },
    { levelId: "level4", chapterId: "chapter1", orderInChapter: 4, landmark: "puzzle-pond", icon: "?", title_en: "Puzzle Pond", title_ms: "Kolam Teka-teki", x: 84, y: 38, worldX: 43, worldY: 43, color: "purple" },
    { levelId: "level5", chapterId: "chapter2", orderInChapter: 1, landmark: "hidden-jungle", icon: "★", title_en: "Hidden Jungle", title_ms: "Rimba Tersembunyi", x: 18, y: 68, worldX: 54, worldY: 59, color: "pink" },
    { levelId: "level6", chapterId: "chapter2", orderInChapter: 2, landmark: "balloon-hill", icon: "ب", title_en: "Balloon Hill", title_ms: "Bukit Belon", x: 40, y: 44, worldX: 65, worldY: 37, color: "orange" },
    { levelId: "level7", chapterId: "chapter2", orderInChapter: 3, landmark: "memory-market", icon: "م", title_en: "Memory Market", title_ms: "Pasar Memori", x: 64, y: 62, worldX: 76, worldY: 53, color: "blue" },
    { levelId: "level8", chapterId: "chapter2", orderInChapter: 4, landmark: "letter-train", icon: "→", title_en: "Letter Train", title_ms: "Kereta Api Huruf", x: 84, y: 38, worldX: 88, worldY: 34, color: "red" },
    { levelId: "level9", chapterId: "chapter3", orderInChapter: 1, landmark: "word-workshop", icon: "ک", title_en: "Word Workshop", title_ms: "Bengkel Perkataan", x: 18, y: 68, worldX: 78, worldY: 76, color: "teal" },
    { levelId: "level10", chapterId: "chapter3", orderInChapter: 2, landmark: "reading-library", icon: "ڤ", title_en: "Reading Library", title_ms: "Perpustakaan Bacaan", x: 40, y: 44, worldX: 63, worldY: 82, color: "indigo" },
    { levelId: "level11", chapterId: "chapter3", orderInChapter: 3, landmark: "story-house", icon: "ر", title_en: "Story House", title_ms: "Rumah Cerita", x: 64, y: 62, worldX: 48, worldY: 76, color: "violet" },
    { levelId: "level12", chapterId: "chapter3", orderInChapter: 4, landmark: "adventure-bridge", icon: "ج", title_en: "Adventure Bridge", title_ms: "Jambatan Pengembaraan", x: 84, y: 38, worldX: 32, worldY: 84, color: "amber" },
    { levelId: "level13", chapterId: "chapter4", orderInChapter: 1, landmark: "post-office", icon: "✉", title_en: "Jawi Post Office", title_ms: "Pejabat Pos Jawi", x: 18, y: 68, worldX: 15, worldY: 84, color: "coral" },
    { levelId: "level14", chapterId: "chapter4", orderInChapter: 2, landmark: "word-forge", icon: "ت", title_en: "Word Forge", title_ms: "Tempa Perkataan", x: 40, y: 44, worldX: 7, worldY: 67, color: "gold" },
    { levelId: "level15", chapterId: "chapter4", orderInChapter: 3, landmark: "sentence-garden", icon: "❀", title_en: "Sentence Garden", title_ms: "Taman Ayat", x: 64, y: 62, worldX: 27, worldY: 23, color: "green" },
    { levelId: "level16", chapterId: "chapter4", orderInChapter: 4, landmark: "story-bridge", icon: "چ", title_en: "Story Bridge", title_ms: "Jambatan Cerita", x: 84, y: 38, worldX: 46, worldY: 21, color: "violet" },
  ];
  const voiceFile = (fileName) => `voices/${fileName}`;

  // The 37-letter Jawi alphabet in DBP order. Letters marked jawiOnly are the
  // six added to the Arabic set for Malay sounds. Kaf uses the Jawi form (U+06A9)
  // that appears in every Jawi word. A null audio falls back to speech synthesis.
  const jawiLetters = [
    { letter: "\u0627", name: "Alif", sound: "a", audio: voiceFile("alif.mp3") },
    { letter: "\u0628", name: "Ba", sound: "b", audio: voiceFile("ba.mp3") },
    { letter: "\u062A", name: "Ta", sound: "t", audio: voiceFile("ta.mp3") },
    { letter: "\u0629", name: "Ta Marbutah", sound: "t / h", audio: voiceFile("ta-marbutah.mp3") },
    { letter: "\u062B", name: "Tha", sound: "th", audio: voiceFile("tha.mp3") },
    { letter: "\u062C", name: "Jim", sound: "j", audio: voiceFile("jim.mp3") },
    { letter: "\u0686", name: "Ca", sound: "c", audio: voiceFile("ca.mp3"), jawiOnly: true },
    { letter: "\u062D", name: "Ha", sound: "h", audio: voiceFile("ha.mp3") },
    { letter: "\u062E", name: "Kha", sound: "kh", audio: voiceFile("kha.mp3") },
    { letter: "\u062F", name: "Dal", sound: "d", audio: voiceFile("dal.mp3") },
    { letter: "\u0630", name: "Zal", sound: "z", audio: voiceFile("zal.mp3") },
    { letter: "\u0631", name: "Ra", sound: "r", audio: voiceFile("ra.mp3") },
    { letter: "\u0632", name: "Zai", sound: "z", audio: voiceFile("zai.mp3") },
    { letter: "\u0633", name: "Sin", sound: "s", audio: voiceFile("sin.mp3") },
    { letter: "\u0634", name: "Syin", sound: "sy", audio: voiceFile("syin.mp3") },
    { letter: "\u0635", name: "Sad", sound: "s", audio: voiceFile("sad.mp3") },
    { letter: "\u0636", name: "Dad", sound: "d", audio: voiceFile("dad.mp3") },
    { letter: "\u0637", name: "Ta Tebal", sound: "t", audio: voiceFile("ta-tebal.mp3") },
    { letter: "\u0638", name: "Za Tebal", sound: "z", audio: voiceFile("za-tebal.mp3") },
    { letter: "\u0639", name: "Ain", sound: "ain", audio: voiceFile("ain.mp3") },
    { letter: "\u063A", name: "Ghain", sound: "gh", audio: voiceFile("ghain.mp3") },
    { letter: "\u06A0", name: "Nga", sound: "ng", audio: voiceFile("nga.mp3"), jawiOnly: true },
    { letter: "\u0641", name: "Fa", sound: "f", audio: voiceFile("fa.mp3") },
    { letter: "\u06A4", name: "Pa", sound: "p", audio: voiceFile("pa.mp3"), jawiOnly: true },
    { letter: "\u0642", name: "Qaf", sound: "q", audio: voiceFile("qaf.mp3") },
    { letter: "\u06A9", name: "Kaf", sound: "k", audio: voiceFile("kaf.mp3") },
    { letter: "\u0762", name: "Ga", sound: "g", audio: voiceFile("ga.mp3"), jawiOnly: true },
    { letter: "\u0644", name: "Lam", sound: "l", audio: voiceFile("alphabet/21_lam.wav") },
    { letter: "\u0645", name: "Mim", sound: "m", audio: voiceFile("alphabet/22_mim.wav") },
    { letter: "\u0646", name: "Nun", sound: "n", audio: voiceFile("alphabet/23_nun.wav") },
    { letter: "\u0648", name: "Wau", sound: "w / u / o", audio: voiceFile("alphabet/24_wau.wav") },
    { letter: "\u06CF", name: "Va", sound: "v", audio: voiceFile("va.mp3"), jawiOnly: true },
    { letter: "\u0647", name: "Ha Simpul", sound: "h", audio: voiceFile("ha-simpul.mp3") },
    { letter: "\u0621", name: "Hamzah", sound: "stop", audio: voiceFile("alphabet/25_hamzah.wav") },
    { letter: "\u064A", name: "Ya", sound: "y / i / e", audio: voiceFile("alphabet/26_ya.wav") },
    { letter: "\u0649", name: "Ye", sound: "e", audio: voiceFile("ye.mp3") },
    { letter: "\u06BD", name: "Nya", sound: "ny", audio: voiceFile("nya.mp3"), jawiOnly: true }
  ];

  // Early activities use the first twelve Arabic-shaped letters, as before.
  const basicLetters = jawiLetters.filter((item) => !item.jawiOnly && item.letter !== "\u0629").slice(0, 12);

  const words = [
    { id: "father", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["\u0627", "\u0648"], jawi: "\u0627\u0628\u0648", roman: "abu", meaning: "father", meaning_ms: "ayah", picture: "Father", picture_ms: "Ayah", icon: "\uD83D\uDC68", audio: voiceFile("abu.mp3") },
    { id: "mother", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["\u0627", "\u064A", "\u0648"], jawi: "\u0627\u064A\u0628\u0648", roman: "ibu", meaning: "mother", meaning_ms: "ibu", picture: "Mother", picture_ms: "Ibu", icon: "\uD83D\uDC69", audio: voiceFile("ibu.mp3") },
    { id: "sibling", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["\u0627", "\u062F", "\u064A", "\u0642"], jawi: "\u0627\u062F\u064A\u0642", roman: "adik", meaning: "younger sibling", meaning_ms: "adik", picture: "Sibling", picture_ms: "Adik", icon: "\uD83D\uDC67", audio: voiceFile("adik.mp3") },
    { id: "older-brother", theme: "family", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["\u0627", "\u0628", "\u06A0"], jawi: "\u0627\u0628\u06A0", roman: "abang", meaning: "older brother", meaning_ms: "abang", picture: "Older brother", picture_ms: "Abang", icon: "\uD83D\uDC66", audio: voiceFile("abang.mp3") },
    { id: "book", theme: "school", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["\u0628", "\u0648", "\u06A9"], jawi: "\u0628\u0648\u06A9\u0648", roman: "buku", meaning: "book", meaning_ms: "buku", picture: "Book", picture_ms: "Buku", icon: "\uD83D\uDCD6", audio: voiceFile("buku.mp3") },
    { id: "read", theme: "school", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["\u0628", "\u0627", "\u0686"], jawi: "\u0628\u0627\u0686\u0627", roman: "baca", meaning: "read", meaning_ms: "baca", picture: "Reading", picture_ms: "Baca", icon: "\uD83D\uDCDA", audio: voiceFile("baca.mp3") },
    { id: "class", theme: "school", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["\u06A9", "\u0644", "\u0633"], jawi: "\u06A9\u0644\u0633", roman: "kelas", meaning: "class", meaning_ms: "kelas", picture: "Classroom", picture_ms: "Kelas", icon: "\uD83C\uDFEB", audio: voiceFile("kelas.mp3") },
    { id: "ball", theme: "play", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["\u0628", "\u0648", "\u0644"], jawi: "\u0628\u0648\u0644\u0627", roman: "bola", meaning: "ball", meaning_ms: "bola", picture: "Ball", picture_ms: "Bola", icon: "\u26BD", audio: voiceFile("bola.mp3") },
    { id: "play", theme: "play", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["\u0645", "\u0627", "\u064A", "\u0646"], jawi: "\u0645\u0627\u064A\u0646", roman: "main", meaning: "play", meaning_ms: "main", picture: "Playing", picture_ms: "Main", icon: "\uD83C\uDFC3", audio: voiceFile("main.mp3") },
    { id: "run", theme: "play", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["\u0644", "\u0627", "\u0631", "\u064A"], jawi: "\u0644\u0627\u0631\u064A", roman: "lari", meaning: "run", meaning_ms: "lari", picture: "Running", picture_ms: "Lari", icon: "\uD83C\uDFC3", audio: voiceFile("lari.mp3") },
    { id: "house", theme: "home", difficulty: 2, recommendedLevel: "level10", confusionLetters: ["\u0631", "\u0648", "\u0645", "\u0647"], jawi: "\u0631\u0648\u0645\u0647", roman: "rumah", meaning: "house", meaning_ms: "rumah", picture: "House", picture_ms: "Rumah", icon: "\uD83C\uDFE0", audio: voiceFile("rumah.mp3") },
    { id: "door", theme: "home", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["\u06A4", "\u064A", "\u0646", "\u062A", "\u0648"], jawi: "\u06A4\u064A\u0646\u062A\u0648", roman: "pintu", meaning: "door", meaning_ms: "pintu", picture: "Door", picture_ms: "Pintu", icon: "\uD83D\uDEAA", audio: voiceFile("pintu.mp3") },
    { id: "chair", theme: "home", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["\u06A9", "\u0631", "\u0648", "\u0633", "\u064A"], jawi: "\u06A9\u0631\u0648\u0633\u064A", roman: "kerusi", meaning: "chair", meaning_ms: "kerusi", picture: "Chair", picture_ms: "Kerusi", icon: "\uD83E\uDE91", audio: voiceFile("kerusi.mp3") },
    { id: "rice", theme: "food", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["\u0646", "\u0627", "\u0633", "\u064A"], jawi: "\u0646\u0627\u0633\u064A", roman: "nasi", meaning: "rice", meaning_ms: "nasi", picture: "Rice", picture_ms: "Nasi", icon: "\uD83C\uDF5A", audio: voiceFile("nasi.mp3") },
    { id: "eat", theme: "food", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["\u0645", "\u0627", "\u06A9", "\u0646"], jawi: "\u0645\u0627\u06A9\u0646", roman: "makan", meaning: "eat", meaning_ms: "makan", picture: "Eating", picture_ms: "Makan", icon: "\uD83C\uDF7D\uFE0F", audio: voiceFile("makan.mp3") },
    { id: "cat", theme: "animals", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["\u06A9", "\u0648", "\u0686", "\u064A", "\u06A0"], jawi: "\u06A9\u0648\u0686\u064A\u06A0", roman: "kucing", meaning: "cat", meaning_ms: "kucing", picture: "Cat", picture_ms: "Kucing", icon: "\uD83D\uDC31", audio: voiceFile("kucing.mp3") },
    { id: "fish", theme: "animals", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["\u0627", "\u064A", "\u06A9", "\u0646"], jawi: "\u0627\u064A\u06A9\u0646", roman: "ikan", meaning: "fish", meaning_ms: "ikan", picture: "Fish", picture_ms: "Ikan", icon: "\uD83D\uDC1F", audio: voiceFile("ikan.mp3") },
    { id: "bird", theme: "animals", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["\u0628", "\u0648", "\u0631", "\u06A0"], jawi: "\u0628\u0648\u0631\u0648\u06A0", roman: "burung", meaning: "bird", meaning_ms: "burung", picture: "Bird", picture_ms: "Burung", icon: "\uD83D\uDC26", audio: voiceFile("burung.mp3") },
    { id: "cow", theme: "animals", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["\u0644", "\u0645", "\u0628", "\u0648"], jawi: "\u0644\u0645\u0628\u0648", roman: "lembu", meaning: "cow", meaning_ms: "lembu", picture: "Cow", picture_ms: "Lembu", icon: "\uD83D\uDC04", audio: voiceFile("lembu.mp3") },
    { id: "rabbit", theme: "animals", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["\u0627", "\u0631", "\u0646", "\u0628"], jawi: "\u0627\u0631\u0646\u0628", roman: "arnab", meaning: "rabbit", meaning_ms: "arnab", picture: "Rabbit", picture_ms: "Arnab", icon: "\uD83D\uDC07", audio: voiceFile("arnab.mp3") }
  ];

  const sentenceMissions = [
    { id: "sentence1", prompt_en: "Help Abu read the book.", prompt_ms: "Bantu Abu membaca buku.", roman: "Abu baca buku.", jawi: "\u0627\u0628\u0648 \u0628\u0627\u0686\u0627 \u0628\u0648\u06A9\u0648", icon: "\uD83D\uDCD6", words: [{ id: "sentence1-word1", jawi: "\u0627\u0628\u0648", roman: "Abu" }, { id: "sentence1-word2", jawi: "\u0628\u0627\u0686\u0627", roman: "baca" }, { id: "sentence1-word3", jawi: "\u0628\u0648\u06A9\u0648", roman: "buku" }] },
    { id: "sentence2", prompt_en: "Prepare the rice for Ibu.", prompt_ms: "Sediakan nasi untuk Ibu.", roman: "Ibu makan nasi.", jawi: "\u0627\u064A\u0628\u0648 \u0645\u0627\u06A9\u0646 \u0646\u0627\u0633\u064A", icon: "\uD83C\uDF5A", words: [{ id: "sentence2-word1", jawi: "\u0627\u064A\u0628\u0648", roman: "Ibu" }, { id: "sentence2-word2", jawi: "\u0645\u0627\u06A9\u0646", roman: "makan" }, { id: "sentence2-word3", jawi: "\u0646\u0627\u0633\u064A", roman: "nasi" }] },
    { id: "sentence3", prompt_en: "Build a playful sentence about Adik.", prompt_ms: "Bina ayat bermain tentang Adik.", roman: "Adik suka bola.", jawi: "\u0627\u062f\u064A\u0642 \u0633\u0648\u06A0\u0627 \u0628\u0648\u0644\u0627", icon: "\u26BD", words: [{ id: "sentence3-word1", jawi: "\u0627\u062f\u064A\u0642", roman: "Adik" }, { id: "sentence3-word2", jawi: "\u0633\u0648\u06A0\u0627", roman: "suka" }, { id: "sentence3-word3", jawi: "\u0628\u0648\u0644\u0627", roman: "bola" }] },
    { id: "sentence4", prompt_en: "Tell the garden what the cat sees.", prompt_ms: "Beritahu taman apa yang kucing nampak.", roman: "Kucing nampak ikan.", jawi: "\u06A9\u0648\u0686\u064A\u06A0 \u0646\u0645\u06A4\u0642 \u0627\u064A\u06A9\u0646", icon: "\uD83D\uDC31", words: [{ id: "sentence4-word1", jawi: "\u06A9\u0648\u0686\u064A\u06A0", roman: "Kucing" }, { id: "sentence4-word2", jawi: "\u0646\u0645\u06A4\u0642", roman: "nampak" }, { id: "sentence4-word3", jawi: "\u0627\u064A\u06A9\u0646", roman: "ikan" }] },
    { id: "sentence5", prompt_en: "Help the rabbit find its meal.", prompt_ms: "Bantu arnab mencari makanannya.", roman: "Arnab makan nasi.", jawi: "\u0627\u0631\u0646\u0628 \u0645\u0627\u06A9\u0646 \u0646\u0627\u0633\u064A", icon: "\uD83D\uDC07", words: [{ id: "sentence5-word1", jawi: "\u0627\u0631\u0646\u0628", roman: "Arnab" }, { id: "sentence5-word2", jawi: "\u0645\u0627\u06A9\u0646", roman: "makan" }, { id: "sentence5-word3", jawi: "\u0646\u0627\u0633\u064A", roman: "nasi" }] }
  ];
  const storySequences = [
    { id: "sequence1", prompt_en: "Help Abu find the right story path.", prompt_ms: "Bantu Abu mencari laluan cerita yang betul.", icon: "\uD83D\uDCD6", sentences: [{ id: "sequence1-sentence1", jawi: "\u0627\u0628\u0648 \u0628\u0627\u0686\u0627 \u0628\u0648\u06A9\u0648.", roman: "Abu baca buku." }, { id: "sequence1-sentence2", jawi: "\u0628\u0648\u06A9\u0648 \u0627\u064A\u062A \u062F\u064A \u06A9\u0644\u0633.", roman: "Buku itu di kelas." }, { id: "sequence1-sentence3", jawi: "\u0627\u0628\u0648 \u0633\u0648\u06A0\u0627 \u0628\u0648\u06A9\u0648.", roman: "Abu suka buku." }] },
    { id: "sequence2", prompt_en: "Guide Ibu from the kitchen to the table.", prompt_ms: "Bimbing Ibu dari dapur ke meja.", icon: "\uD83C\uDF5A", sentences: [{ id: "sequence2-sentence1", jawi: "\u0627\u064A\u0628\u0648 \u0645\u0627\u06A9\u0646 \u0646\u0627\u0633\u064A.", roman: "Ibu makan nasi." }, { id: "sequence2-sentence2", jawi: "\u0646\u0627\u0633\u064A \u0627\u064A\u062A \u0645\u0627\u0646\u064A\u0633.", roman: "Nasi itu manis." }, { id: "sequence2-sentence3", jawi: "\u0627\u064A\u0628\u0648 \u0633\u0648\u06A0\u0627 \u0646\u0627\u0633\u064A.", roman: "Ibu suka nasi." }] },
    { id: "sequence3", prompt_en: "Follow the ball through the playground.", prompt_ms: "Ikuti bola di taman permainan.", icon: "\u26BD", sentences: [{ id: "sequence3-sentence1", jawi: "\u0627\u062f\u064A\u0642 \u0633\u0648\u06A0\u0627 \u0628\u0648\u0644\u0627.", roman: "Adik suka bola." }, { id: "sequence3-sentence2", jawi: "\u0628\u0648\u0644\u0627 \u0627\u064A\u062A \u0628\u0648\u0644\u062A.", roman: "Bola itu bulat." }, { id: "sequence3-sentence3", jawi: "\u0627\u062f\u064A\u0642 \u0645\u0627\u064A\u0646 \u062f\u064A \u0644\u0627\u0648\u062A.", roman: "Adik main di luar." }] },
    { id: "sequence4", prompt_en: "Lead the cat to the little fish.", prompt_ms: "Bawa kucing kepada ikan kecil.", icon: "\uD83D\uDC31", sentences: [{ id: "sequence4-sentence1", jawi: "\u06A9\u0648\u0686\u064A\u06A0 \u0646\u0645\u06A4\u0642 \u0627\u064A\u06A9\u0646.", roman: "Kucing nampak ikan." }, { id: "sequence4-sentence2", jawi: "\u0627\u064A\u06A9\u0646 \u0627\u064A\u062A \u06A9\u0686\u064A\u0644.", roman: "Ikan itu kecil." }, { id: "sequence4-sentence3", jawi: "\u06A9\u0648\u0686\u064A\u06A0 \u0633\u0648\u06A0\u0627 \u0627\u064A\u06A9\u0646.", roman: "Kucing suka ikan." }] }
  ];
  const wordThemes = {
    family: { id: "family", title_en: "Family", title_ms: "Keluarga", icon: "\uD83D\uDC6A" },
    school: { id: "school", title_en: "School", title_ms: "Sekolah", icon: "\uD83D\uDCDA" },
    play: { id: "play", title_en: "Play", title_ms: "Bermain", icon: "\u26BD" },
    home: { id: "home", title_en: "Home", title_ms: "Rumah", icon: "\uD83C\uDFE0" },
    food: { id: "food", title_en: "Food", title_ms: "Makanan", icon: "\uD83C\uDF5A" },
    animals: { id: "animals", title_en: "Animals", title_ms: "Haiwan", icon: "\uD83D\uDC3E" }
  };

  const wordGroups = {
    family: words.filter((word) => word.theme === "family"),
    school: words.filter((word) => word.theme === "school"),
    play: words.filter((word) => word.theme === "play"),
    home: words.filter((word) => word.theme === "home"),
    food: words.filter((word) => word.theme === "food"),
    animals: words.filter((word) => word.theme === "animals")
  };
  const wordVoicePack = {
    locale: "ms-MY",
    recordedCount: words.filter((word) => Boolean(word.audio)).length,
    totalCount: words.length,
    recordedWordIds: words.filter((word) => Boolean(word.audio)).map((word) => word.id),
    pendingWordIds: words.filter((word) => !word.audio).map((word) => word.id)
  };
  const storyWords = [
    { id: "father", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["ا", "و"], jawi: "\u0627\u0628\u0648", roman: "abu", meaning: "father", meaning_ms: "ayah", audio: voiceFile("abu.mp3") },
    { id: "read", jawi: "\u0628\u0627\u0686\u0627", roman: "baca", meaning: "reads", meaning_ms: "baca", audio: voiceFile("baca.mp3") },
    { id: "book", theme: "school", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["ب", "و", "ک"], jawi: "\u0628\u0648\u06A9\u0648", roman: "buku", meaning: "book", meaning_ms: "buku", audio: voiceFile("buku.mp3") },
    { id: "mother", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["ا", "ي", "و"], jawi: "\u0627\u064A\u0628\u0648", roman: "ibu", meaning: "mother", meaning_ms: "ibu", audio: voiceFile("ibu.mp3") },
    { id: "likes", jawi: "\u0633\u0648\u06A0\u0627", roman: "suka", meaning: "likes it", meaning_ms: "suka", audio: voiceFile("suka.mp3") }
  ];

  const hiddenLetters = [
    { id: "h1", letterIndex: 0, x: 12, y: 18 },
    { id: "h2", letterIndex: 1, x: 68, y: 22 },
    { id: "h3", letterIndex: 2, x: 42, y: 47 },
    { id: "h4", letterIndex: 4, x: 22, y: 70 },
    { id: "h5", letterIndex: 5, x: 78, y: 68 }
  ];

  const stories = [
    {
      id: "story1",
      roman: "Abu baca buku. Ibu suka.",
      jawi: "ابو باچا بوکو. ايبو سوکا.",
      words: [
        { id: "father", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["ا", "و"], jawi: "ابو", roman: "abu", meaning: "father", meaning_ms: "ayah", audio: voiceFile("abu.mp3") },
        { id: "read", jawi: "باچا", roman: "baca", meaning: "reads", meaning_ms: "baca", audio: voiceFile("baca.mp3") },
        { id: "book", theme: "school", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["ب", "و", "ک"], jawi: "بوکو", roman: "buku", meaning: "book", meaning_ms: "buku", audio: voiceFile("buku.mp3") },
        { id: "mother", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["ا", "ي", "و"], jawi: "ايبو", roman: "ibu", meaning: "mother", meaning_ms: "ibu", audio: voiceFile("ibu.mp3") },
        { id: "likes", jawi: "سوکا", roman: "suka", meaning: "likes it", meaning_ms: "suka", audio: voiceFile("suka.mp3") }
      ],
      question: {
        text_en: "Which word means father?",
        text_ms: "Perkataan manakah yang bermaksud ayah?",
        target: "father",
        choices: ["father", "mother", "book", "likes"]
      }
    },
    {
      id: "story2",
      roman: "Ibu beli bola. Abu main bola.",
      jawi: "ايبو بلي بولا. ابو ماين بولا.",
      words: [
        { id: "mother", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["ا", "ي", "و"], jawi: "ايبو", roman: "ibu", meaning: "mother", meaning_ms: "ibu", audio: voiceFile("ibu.mp3") },
        { id: "buy", jawi: "بلي", roman: "beli", meaning: "buys", meaning_ms: "beli" },
        { id: "ball", theme: "play", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["ب", "و", "ل"], jawi: "بولا", roman: "bola", meaning: "ball", meaning_ms: "bola", audio: voiceFile("bola.mp3") },
        { id: "father", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["ا", "و"], jawi: "ابو", roman: "abu", meaning: "father", meaning_ms: "ayah", audio: voiceFile("abu.mp3") },
        { id: "play", jawi: "ماين", roman: "main", meaning: "plays", meaning_ms: "main" },
        { id: "ball", theme: "play", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["ب", "و", "ل"], jawi: "بولا", roman: "bola", meaning: "ball", meaning_ms: "bola", audio: voiceFile("bola.mp3") }
      ],
      question: {
        text_en: "Which word means ball?",
        text_ms: "Perkataan manakah yang bermaksud bola?",
        target: "ball",
        choices: ["ball", "mother", "buy", "play"]
      }
    },
    {
      id: "story3",
      roman: "Ini rumah saya. Rumah saya besar.",
      jawi: "اين رومه ساي. رومه ساي بسر.",
      words: [
        { id: "this", jawi: "اين", roman: "ini", meaning: "this", meaning_ms: "ini" },
        { id: "house", theme: "home", difficulty: 2, recommendedLevel: "level10", confusionLetters: ["ر", "و", "م", "ه"], jawi: "رومه", roman: "rumah", meaning: "house", meaning_ms: "rumah", audio: voiceFile("rumah.mp3") },
        { id: "my", jawi: "ساي", roman: "saya", meaning: "my/me", meaning_ms: "saya" },
        { id: "house", theme: "home", difficulty: 2, recommendedLevel: "level10", confusionLetters: ["ر", "و", "م", "ه"], jawi: "رومه", roman: "rumah", meaning: "house", meaning_ms: "rumah", audio: voiceFile("rumah.mp3") },
        { id: "my", jawi: "ساي", roman: "saya", meaning: "my/me", meaning_ms: "saya" },
        { id: "big", jawi: "بسر", roman: "besar", meaning: "big", meaning_ms: "besar" }
      ],
      question: {
        text_en: "Which word means house?",
        text_ms: "Perkataan manakah yang bermaksud rumah?",
        target: "house",
        choices: ["house", "this", "my", "big"]
      }
    },
    {
      id: "story4",
      roman: "Saya ada kucing. Kucing itu comel.",
      jawi: "ساي اد کوچيڠ. کوچيڠ ايت کوميل.",
      words: [
        { id: "my", jawi: "ساي", roman: "saya", meaning: "my/me", meaning_ms: "saya" },
        { id: "have", jawi: "اد", roman: "ada", meaning: "have", meaning_ms: "ada" },
        { id: "cat", jawi: "کوچيڠ", roman: "kucing", meaning: "cat", meaning_ms: "kucing" },
        { id: "cat", jawi: "کوچيڠ", roman: "kucing", meaning: "cat", meaning_ms: "kucing" },
        { id: "that", jawi: "ايت", roman: "itu", meaning: "that", meaning_ms: "itu" },
        { id: "cute", jawi: "کوميل", roman: "comel", meaning: "cute", meaning_ms: "comel" }
      ],
      question: {
        text_en: "Which word means cat?",
        text_ms: "Perkataan manakah yang bermaksud kucing?",
        target: "cat",
        choices: ["cat", "have", "that", "cute"]
      }
    },
    {
      id: "story5",
      roman: "Abu makan nasi. Nasi itu sedap.",
      jawi: "ابو ماکن ناسي. ناسي ايت سدڤ.",
      words: [
        { id: "father", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["ا", "و"], jawi: "ابو", roman: "abu", meaning: "father", meaning_ms: "ayah", audio: voiceFile("abu.mp3") },
        { id: "eat", jawi: "ماکن", roman: "makan", meaning: "eats", meaning_ms: "makan" },
        { id: "rice", jawi: "ناسي", roman: "nasi", meaning: "rice", meaning_ms: "nasi" },
        { id: "rice", jawi: "ناسي", roman: "nasi", meaning: "rice", meaning_ms: "nasi" },
        { id: "that", jawi: "ايت", roman: "itu", meaning: "that", meaning_ms: "itu" },
        { id: "delicious", jawi: "سدڤ", roman: "sedap", meaning: "delicious", meaning_ms: "sedap" }
      ],
      question: {
        text_en: "Which word means rice?",
        text_ms: "Perkataan manakah yang bermaksud nasi?",
        target: "rice",
        choices: ["rice", "eat", "father", "delicious"]
      }
    },
    {
      id: "story6",
      roman: "Saya suka baca. Baca banyak buku.",
      jawi: "ساي سوکا باچا. باچا باڽق بوکو.",
      words: [
        { id: "my", jawi: "ساي", roman: "saya", meaning: "my/me", meaning_ms: "saya" },
        { id: "likes", jawi: "سوکا", roman: "suka", meaning: "likes", meaning_ms: "suka" },
        { id: "read", jawi: "باچا", roman: "baca", meaning: "reads", meaning_ms: "baca" },
        { id: "read", jawi: "باچا", roman: "baca", meaning: "reads", meaning_ms: "baca" },
        { id: "many", jawi: "باڽق", roman: "banyak", meaning: "many", meaning_ms: "banyak" },
        { id: "book", theme: "school", difficulty: 2, recommendedLevel: "level9", confusionLetters: ["ب", "و", "ک"], jawi: "بوکو", roman: "buku", meaning: "book", meaning_ms: "buku", audio: voiceFile("buku.mp3") }
      ],
      question: {
        text_en: "Which word means many?",
        text_ms: "Perkataan manakah yang bermaksud banyak?",
        target: "many",
        choices: ["many", "read", "likes", "book"]
      }
    },
    {
      id: "story7",
      roman: "Ini baju baru. Baju ini biru.",
      jawi: "اين باجو بارو. باجو اين بيرو.",
      words: [
        { id: "this", jawi: "اين", roman: "ini", meaning: "this", meaning_ms: "ini" },
        { id: "clothes", jawi: "باجو", roman: "baju", meaning: "clothes/shirt", meaning_ms: "baju" },
        { id: "new", jawi: "بارو", roman: "baru", meaning: "new", meaning_ms: "baru" },
        { id: "clothes", jawi: "باجو", roman: "baju", meaning: "clothes/shirt", meaning_ms: "baju" },
        { id: "this", jawi: "اين", roman: "ini", meaning: "this", meaning_ms: "ini" },
        { id: "blue", jawi: "بيرو", roman: "biru", meaning: "blue", meaning_ms: "biru" }
      ],
      question: {
        text_en: "Which word means blue?",
        text_ms: "Perkataan manakah yang bermaksud biru?",
        target: "blue",
        choices: ["blue", "clothes", "new", "this"]
      }
    },
    {
      id: "story8",
      roman: "Kakak minum susu. Susu itu putih.",
      jawi: "کاکق مينوم سوسو. سوسو ايت ڤوتيه.",
      words: [
        { id: "sister", jawi: "کاکق", roman: "kakak", meaning: "sister", meaning_ms: "kakak" },
        { id: "drink", jawi: "مينوم", roman: "minum", meaning: "drinks", meaning_ms: "minum" },
        { id: "milk", jawi: "سوسو", roman: "susu", meaning: "milk", meaning_ms: "susu" },
        { id: "milk", jawi: "سوسو", roman: "susu", meaning: "milk", meaning_ms: "susu" },
        { id: "that", jawi: "ايت", roman: "itu", meaning: "that", meaning_ms: "itu" },
        { id: "white", jawi: "ڤوتيه", roman: "putih", meaning: "white", meaning_ms: "putih" }
      ],
      question: {
        text_en: "Which word means sister?",
        text_ms: "Perkataan manakah yang bermaksud kakak?",
        target: "sister",
        choices: ["sister", "drink", "milk", "white"]
      }
    },
    {
      id: "story9",
      roman: "Adik suka aiskrim. Aiskrim itu manis.",
      jawi: "اديق سوکا ايسکريم. ايسکريم ايت مانيس.",
      words: [
        { id: "sibling", jawi: "اديق", roman: "adik", meaning: "sibling", meaning_ms: "adik" },
        { id: "likes", jawi: "سوکا", roman: "suka", meaning: "likes", meaning_ms: "suka", audio: voiceFile("suka.mp3") },
        { id: "icecream", jawi: "ايسکريم", roman: "aiskrim", meaning: "ice cream", meaning_ms: "aiskrim" },
        { id: "icecream", jawi: "ايسکريم", roman: "aiskrim", meaning: "ice cream", meaning_ms: "aiskrim" },
        { id: "that", jawi: "ايت", roman: "itu", meaning: "that", meaning_ms: "itu" },
        { id: "sweet", jawi: "مانيس", roman: "manis", meaning: "sweet", meaning_ms: "manis" }
      ],
      question: {
        text_en: "Which word means ice cream?",
        text_ms: "Perkataan manakah yang bermaksud aiskrim?",
        target: "icecream",
        choices: ["icecream", "sibling", "likes", "sweet"]
      }
    },
    {
      id: "story10",
      roman: "Saya sayang ibu. Ibu sayang saya.",
      jawi: "ساي سايڠ ايبو. ايبو سايڠ ساي.",
      words: [
        { id: "my", jawi: "ساي", roman: "saya", meaning: "my/me", meaning_ms: "saya" },
        { id: "love", jawi: "سايڠ", roman: "sayang", meaning: "love/affection", meaning_ms: "sayang" },
        { id: "mother", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["ا", "ي", "و"], jawi: "ايبو", roman: "ibu", meaning: "mother", meaning_ms: "ibu", audio: voiceFile("ibu.mp3") },
        { id: "mother", theme: "family", difficulty: 1, recommendedLevel: "level10", confusionLetters: ["ا", "ي", "و"], jawi: "ايبو", roman: "ibu", meaning: "mother", meaning_ms: "ibu", audio: voiceFile("ibu.mp3") },
        { id: "love", jawi: "سايڠ", roman: "sayang", meaning: "love/affection", meaning_ms: "sayang" },
        { id: "my", jawi: "ساي", roman: "saya", meaning: "my/me", meaning_ms: "saya" }
      ],
      question: {
        text_en: "Which word means love?",
        text_ms: "Perkataan manakah yang bermaksud sayang?",
        target: "love",
        choices: ["love", "mother", "my", "father"]
      }
    },
    {
      id: "story11",
      theme: "animals",
      roman: "Kucing nampak ikan. Ikan itu kecil.",
      jawi: "\u06A9\u0648\u0686\u064A\u06A0 \u0646\u0645\u06A4\u0642 \u0627\u064A\u06A9\u0646. \u0627\u064A\u06A9\u0646 \u0627\u064A\u062A \u06A9\u0686\u064A\u0644.",
      words: [
        { id: "cat", theme: "animals", difficulty: 1, recommendedLevel: "level10", jawi: "\u06A9\u0648\u0686\u064A\u06A0", roman: "kucing", meaning: "cat", meaning_ms: "kucing" },
        { id: "see", jawi: "\u0646\u0645\u06A4\u0642", roman: "nampak", meaning: "sees", meaning_ms: "nampak" },
        { id: "fish", theme: "animals", difficulty: 1, recommendedLevel: "level10", jawi: "\u0627\u064A\u06A9\u0646", roman: "ikan", meaning: "fish", meaning_ms: "ikan" },
        { id: "fish", theme: "animals", difficulty: 1, recommendedLevel: "level10", jawi: "\u0627\u064A\u06A9\u0646", roman: "ikan", meaning: "fish", meaning_ms: "ikan" },
        { id: "that", jawi: "\u0627\u064A\u062A", roman: "itu", meaning: "that", meaning_ms: "itu" },
        { id: "small", jawi: "\u06A9\u0686\u064A\u0644", roman: "kecil", meaning: "small", meaning_ms: "kecil" }
      ],
      question: {
        text_en: "Which word means fish?",
        text_ms: "Perkataan manakah yang bermaksud ikan?",
        target: "fish",
        choices: ["fish", "cat", "see", "small"]
      }
    },
    {
      id: "story12",
      theme: "animals",
      mission_en: "Help the rabbit find the rice before the cat arrives.",
      mission_ms: "Bantu arnab mencari nasi sebelum kucing tiba.",
      roman: "Arnab makan nasi. Kucing nampak arnab.",
      jawi: "\u0627\u0631\u0646\u0628 \u0645\u0627\u06A9\u0646 \u0646\u0627\u0633\u064A. \u06A9\u0648\u0686\u064A\u06A0 \u0646\u0645\u06A4\u0642 \u0627\u0631\u0646\u0628.",
      words: [
        { id: "rabbit", theme: "animals", difficulty: 2, recommendedLevel: "level9", jawi: "\u0627\u0631\u0646\u0628", roman: "arnab", meaning: "rabbit", meaning_ms: "arnab" },
        { id: "eat", theme: "food", difficulty: 2, recommendedLevel: "level9", jawi: "\u0645\u0627\u06A9\u0646", roman: "makan", meaning: "eats", meaning_ms: "makan" },
        { id: "rice", theme: "food", difficulty: 1, recommendedLevel: "level10", jawi: "\u0646\u0627\u0633\u064A", roman: "nasi", meaning: "rice", meaning_ms: "nasi" },
        { id: "cat", theme: "animals", difficulty: 1, recommendedLevel: "level10", jawi: "\u06A9\u0648\u0686\u064A\u06A0", roman: "kucing", meaning: "cat", meaning_ms: "kucing" },
        { id: "see", jawi: "\u0646\u0645\u06A4\u0642", roman: "nampak", meaning: "sees", meaning_ms: "nampak" },
        { id: "rabbit", theme: "animals", difficulty: 2, recommendedLevel: "level9", jawi: "\u0627\u0631\u0646\u0628", roman: "arnab", meaning: "rabbit", meaning_ms: "arnab" }
      ],
      question: {
        text_en: "What is the rabbit eating?",
        text_ms: "Apakah yang dimakan oleh arnab?",
        target: "rice",
        choices: ["rice", "rabbit", "eat", "cat"]
      }
    },
    {
      id: "story13",
      theme: "school",
      mission_en: "Open the Story House book and find who is reading.",
      mission_ms: "Buka buku Rumah Cerita dan cari siapa yang membaca.",
      roman: "Adik baca buku. Buku itu di kelas.",
      jawi: "\u0627\u062f\u064A\u0642 \u0628\u0627\u0686\u0627 \u0628\u0648\u06A9\u0648. \u0628\u0648\u06A9\u0648 \u0627\u064A\u062A \u062F\u064A \u06A9\u0644\u0633.",
      words: [
        { id: "sibling", theme: "family", difficulty: 1, recommendedLevel: "level10", jawi: "\u0627\u062f\u064A\u0642", roman: "adik", meaning: "sibling", meaning_ms: "adik" },
        { id: "read", theme: "school", difficulty: 1, recommendedLevel: "level10", jawi: "\u0628\u0627\u0686\u0627", roman: "baca", meaning: "reads", meaning_ms: "baca", audio: voiceFile("baca.mp3") },
        { id: "book", theme: "school", difficulty: 2, recommendedLevel: "level9", jawi: "\u0628\u0648\u06A9\u0648", roman: "buku", meaning: "book", meaning_ms: "buku", audio: voiceFile("buku.mp3") },
        { id: "book", theme: "school", difficulty: 2, recommendedLevel: "level9", jawi: "\u0628\u0648\u06A9\u0648", roman: "buku", meaning: "book", meaning_ms: "buku", audio: voiceFile("buku.mp3") },
        { id: "that", jawi: "\u0627\u064A\u062A", roman: "itu", meaning: "that", meaning_ms: "itu" },
        { id: "class", theme: "school", difficulty: 2, recommendedLevel: "level9", jawi: "\u06A9\u0644\u0633", roman: "kelas", meaning: "class", meaning_ms: "kelas" }
      ],
      question: {
        text_en: "Who is reading the book?",
        text_ms: "Siapakah yang membaca buku?",
        target: "sibling",
        choices: ["sibling", "read", "book", "class"]
      }
    },
    {
      id: "story14",
      theme: "food",
      mission_en: "Prepare the village meal by reading the food clue.",
      mission_ms: "Sediakan hidangan kampung dengan membaca petunjuk makanan.",
      roman: "Ibu makan nasi. Abu suka nasi.",
      jawi: "\u0627\u064A\u0628\u0648 \u0645\u0627\u06A9\u0646 \u0646\u0627\u0633\u064A. \u0627\u0628\u0648 \u0633\u0648\u06A0\u0627 \u0646\u0627\u0633\u064A.",
      words: [
        { id: "mother", theme: "family", difficulty: 1, recommendedLevel: "level10", jawi: "\u0627\u064A\u0628\u0648", roman: "ibu", meaning: "mother", meaning_ms: "ibu", audio: voiceFile("ibu.mp3") },
        { id: "eat", theme: "food", difficulty: 2, recommendedLevel: "level9", jawi: "\u0645\u0627\u06A9\u0646", roman: "makan", meaning: "eats", meaning_ms: "makan" },
        { id: "rice", theme: "food", difficulty: 1, recommendedLevel: "level10", jawi: "\u0646\u0627\u0633\u064A", roman: "nasi", meaning: "rice", meaning_ms: "nasi" },
        { id: "father", theme: "family", difficulty: 1, recommendedLevel: "level10", jawi: "\u0627\u0628\u0648", roman: "abu", meaning: "father", meaning_ms: "ayah", audio: voiceFile("abu.mp3") },
        { id: "likes", jawi: "\u0633\u0648\u06A0\u0627", roman: "suka", meaning: "likes", meaning_ms: "suka", audio: voiceFile("suka.mp3") },
        { id: "rice", theme: "food", difficulty: 1, recommendedLevel: "level10", jawi: "\u0646\u0627\u0633\u064A", roman: "nasi", meaning: "rice", meaning_ms: "nasi" }
      ],
      question: {
        text_en: "Which word means eats?",
        text_ms: "Perkataan manakah yang bermaksud makan?",
        target: "eat",
        choices: ["eat", "rice", "mother", "likes"]
      }
    }
  ];

  // Canonical content layer: stories and sentence missions keep their familiar
  // runtime shape, but every word now resolves to one shared vocabulary record.
  const canonicalVocabulary = new Map();
  const vocabularyByRoman = new Map();
  const normalizeRoman = (value) => String(value || "").trim().toLowerCase();
  // Malaysian-voice clips for story words and sentences that have no audio field
  // in the records above (see voices/voice-pack-ms.json).
  const malayClipFiles = {
    beli: "beli.mp3", ini: "ini.mp3", saya: "saya.mp3", besar: "besar.mp3", ada: "ada.mp3",
    itu: "itu.mp3", comel: "comel.mp3", sedap: "sedap.mp3", banyak: "banyak.mp3", baju: "baju.mp3",
    baru: "baru.mp3", biru: "biru.mp3", kakak: "kakak.mp3", minum: "minum.mp3", susu: "susu.mp3",
    putih: "putih.mp3", aiskrim: "aiskrim.mp3", manis: "manis.mp3", sayang: "sayang.mp3",
    nampak: "nampak.mp3", kecil: "kecil.mp3",
    "abu baca buku.": "sentences/abu-baca-buku.mp3",
    "ibu makan nasi.": "sentences/ibu-makan-nasi.mp3",
    "adik suka bola.": "sentences/adik-suka-bola.mp3",
    "kucing nampak ikan.": "sentences/kucing-nampak-ikan.mp3",
    "arnab makan nasi.": "sentences/arnab-makan-nasi.mp3",
    "buku itu di kelas.": "sentences/buku-itu-di-kelas.mp3",
    "abu suka buku.": "sentences/abu-suka-buku.mp3",
    "nasi itu manis.": "sentences/nasi-itu-manis.mp3",
    "ibu suka nasi.": "sentences/ibu-suka-nasi.mp3",
    "bola itu bulat.": "sentences/bola-itu-bulat.mp3",
    "adik main di luar.": "sentences/adik-main-di-luar.mp3",
    "ikan itu kecil.": "sentences/ikan-itu-kecil.mp3",
    "kucing suka ikan.": "sentences/kucing-suka-ikan.mp3"
  };
  const malayClipFor = (roman) => {
    const file = malayClipFiles[normalizeRoman(roman)];
    return file ? voiceFile(file) : null;
  };
  const addCanonicalVocabulary = (word) => {
    if (!word || !word.id) return null;
    if (!canonicalVocabulary.has(word.id)) canonicalVocabulary.set(word.id, { ...word });
    const canonical = canonicalVocabulary.get(word.id);
    if (!canonical.audio) canonical.audio = malayClipFor(canonical.roman);
    const roman = normalizeRoman(canonical.roman);
    if (roman && !vocabularyByRoman.has(roman)) vocabularyByRoman.set(roman, canonical);
    return canonical;
  };

  words.forEach(addCanonicalVocabulary);
  storyWords.forEach(addCanonicalVocabulary);
  stories.forEach((story) => (story.words || []).forEach(addCanonicalVocabulary));

  const resolveVocabularyWord = (word) => {
    if (!word) return null;
    return canonicalVocabulary.get(word.id)
      || vocabularyByRoman.get(normalizeRoman(word.roman))
      || addCanonicalVocabulary(word);
  };

  const normalizedStories = stories.map((story) => {
    const resolvedWords = (story.words || []).map(resolveVocabularyWord).filter(Boolean);
    return {
      ...story,
      wordIds: resolvedWords.map((word) => word.id),
      words: resolvedWords
    };
  });

  const normalizedSentenceMissions = sentenceMissions.map((mission) => {
    const resolvedWords = (mission.words || []).map(resolveVocabularyWord).filter(Boolean);
    return {
      ...mission,
      audio: mission.audio || malayClipFor(mission.roman),
      wordIds: resolvedWords.map((word) => word.id),
      words: resolvedWords
    };
  });

  const normalizedStorySequences = storySequences.map((sequence) => ({
    ...sequence,
    sentences: (sequence.sentences || []).map((sentence) => ({ ...sentence, audio: sentence.audio || malayClipFor(sentence.roman) }))
  }));

  const vocabulary = [...canonicalVocabulary.values()];
  const storyWordIds = new Set(normalizedStories.flatMap((story) => story.wordIds || []));
  const canonicalStoryWords = vocabulary.filter((word) => storyWordIds.has(word.id));

  window.GameData = {
    levels,
    jawiLetters,
    basicLetters,
    quizLetters: jawiLetters,
    traceLetters: jawiLetters,
    words,
    sentenceMissions: normalizedSentenceMissions,
    storySequences: normalizedStorySequences,
    wordThemes,
    wordGroups,
    wordVoicePack,
    vocabulary,
    storyWords: canonicalStoryWords,
    stories: normalizedStories,
    hiddenLetters,
    worldChapters,
    worldLocations,
    storyText: "\u0627\u0628\u0648 \u0628\u0627\u0686\u0627 \u0628\u0648\u06A9\u0648. \u0627\u064A\u0628\u0648 \u0633\u0648\u06A0\u0627.",
    storyRoman: "Abu baca buku. Ibu suka.",
    quizLength: 5,
    adventureLength: 6
  };
})();
