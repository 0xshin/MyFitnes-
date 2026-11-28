// Definisi Program Latihan, Aturan Progresif, dan Panduan Gerakan (Tanpa Alat)

const EXERCISES = {
  squat: {
    id: 'squat',
    name: 'Squat',
    defaultSets: 2,
    defaultTarget: 10,
    increment: 1,
    unit: 'rep',
    unitLabel: 'repetisi',
    note: 'Kaki selebar bahu, punggung tetap netral',
    youtubeId: 'xqvCmoLULNY',
    youtubeUrl: 'https://youtu.be/xqvCmoLULNY',
    steps: [
      'Berdiri tegak dengan kaki dibuka selebar bahu dan ujung kaki sedikit mengarah keluar.',
      'Tarik napas, dorong pinggul ke belakang seolah hendak duduk di kursi.',
      'Turunkan badan hingga paha sejajar lantai (atau semampunya tanpa tumit terangkat).',
      'Dorong tubuh kembali berdiri melalui tumit sambil membuang napas.'
    ],
    tip: 'Pastikan lutut mengarah searah jari kaki dan tidak menekuk ke dalam.'
  },
  pushup: {
    id: 'pushup',
    name: 'Wall / Incline Push-up',
    defaultSets: 2,
    defaultTarget: 8,
    increment: 1,
    unit: 'rep',
    unitLabel: 'repetisi',
    note: 'Gunakan dinding atau tepi meja/kursi kokoh',
    youtubeId: 'EOf3cGIQpA4',
    youtubeUrl: 'https://youtu.be/EOf3cGIQpA4',
    steps: [
      'Letakkan kedua telapak tangan di dinding atau tepi meja/sofa yang kokoh, sedikit lebih lebar dari bahu.',
      'Mundurkan kaki hingga tubuh membentuk garis lurus dari kepala hingga tumit.',
      'Tekuk siku perlahan sekitar 45 derajat untuk menurunkan dada mendekati tumpuan.',
      'Dorong kembali ke posisi awal sambil mengencangkan otot perut dan dada.'
    ],
    tip: 'Jika Wall Push-up sudah terasa terlalu mudah, turunkan sudut tumpuan ke meja atau kursi.'
  },
  glute_bridge: {
    id: 'glute_bridge',
    name: 'Glute Bridge',
    defaultSets: 2,
    defaultTarget: 12,
    increment: 1,
    unit: 'rep',
    unitLabel: 'repetisi',
    note: 'Tahan 1 detik di puncak gerakan',
    youtubeId: 'Xp33YgPZgns',
    youtubeUrl: 'https://youtu.be/Xp33YgPZgns',
    steps: [
      'Berbaring telentang dengan lutut ditekuk dan telapak kaki menapak lantai selebar pinggul.',
      'Letakkan kedua lengan di samping tubuh dengan telapak tangan menghadap bawah.',
      'Dorong pinggul ke atas melalui tumit hingga bahu, pinggul, dan lutut membentuk garis lurus.',
      'Kencangkan otot bokong di puncak selama 1 detik, lalu turunkan perlahan.'
    ],
    tip: 'Hindari melengkungkan punggung bawah secara berlebihan saat mengangkat pinggul.'
  },
  bird_dog: {
    id: 'bird_dog',
    name: 'Bird Dog',
    defaultSets: 2,
    defaultTarget: 6,
    increment: 1,
    unit: 'rep',
    unitLabel: 'rep / sisi',
    note: '6 repetisi per sisi (kiri & kanan bergantian)',
    youtubeId: 'ZdAHe9_HeEw',
    youtubeUrl: 'https://youtu.be/ZdAHe9_HeEw',
    steps: [
      'Mulai dalam posisi merangkak: tangan tepat di bawah bahu, lutut tepat di bawah pinggul.',
      'Kencangkan otot perut agar punggung tetap rata.',
      'Luruskan lengan kanan ke depan dan kaki kiri ke belakang secara bersamaan hingga sejajar tubuh.',
      'Tahan sebentar, kembali ke posisi awal dengan kontrol, lalu ganti sisi sebaliknya.'
    ],
    tip: 'Jaga pinggul tetap sejajar lantai, jangan miring ke salah satu sisi.'
  },
  plank: {
    id: 'plank',
    name: 'Plank',
    defaultSets: 2,
    defaultTarget: 20,
    increment: 2,
    unit: 'sec',
    unitLabel: 'detik',
    note: 'Jaga tubuh lurus dari kepala hingga tumit',
    youtubeId: 'pvIjsG5Svck',
    youtubeUrl: 'https://youtu.be/pvIjsG5Svck',
    steps: [
      'Tumpukan lengan bawah (siku) di lantai tepat di bawah bahu, kaki lurus ke belakang bertumpu pada ujung jari.',
      'Kencangkan otot perut, bokong, dan paha agar pinggul tidak turun atau terlalu naik.',
      'Arahkan pandangan ke lantai di antara kedua tangan agar leher tetap rileks.',
      'Bernapas teratur selama durasi target.'
    ],
    tip: 'Jika terasa berat di punggung bawah, pastikan perut dikencangkan atau mulai dari tumpuan lutut.'
  },
  reverse_lunge: {
    id: 'reverse_lunge',
    name: 'Reverse Lunge',
    defaultSets: 2,
    defaultTarget: 6,
    increment: 1,
    unit: 'rep',
    unitLabel: 'rep / kaki',
    note: 'Melangkah ke belakang secara bergantian',
    youtubeId: 'xrPteyQLGAo',
    youtubeUrl: 'https://youtu.be/xrPteyQLGAo',
    steps: [
      'Berdiri tegak dengan kaki selebar pinggul, tangan di pinggang atau di depan dada.',
      'Langkahkan satu kaki ke belakang dan turunkan pinggul hingga kedua lutut membentuk sudut sekitar 90 derajat.',
      'Pastikan lutut depan sejajar dengan pergelangan kaki dan dada tetap tegak.',
      'Dorong kaki depan untuk kembali berdiri, lalu ulangi dengan kaki satunya.'
    ],
    tip: 'Boleh berpegangan ringan pada dinding atau kursi jika butuh keseimbangan tambahan.'
  },
  dead_bug: {
    id: 'dead_bug',
    name: 'Dead Bug',
    defaultSets: 2,
    defaultTarget: 6,
    increment: 1,
    unit: 'rep',
    unitLabel: 'rep / sisi',
    note: 'Punggung bawah menempel rapat ke lantai',
    youtubeId: 'jbWmbhElf3Q',
    youtubeUrl: 'https://youtu.be/jbWmbhElf3Q',
    steps: [
      'Berbaring telentang, angkat kedua lengan lurus ke atas dan tekuk lutut 90 derajat di udara.',
      'Tekan punggung bawah agar menempel rapat ke lantai sepanjang gerakan.',
      'Turunkan lengan kanan ke belakang kepala sambil meluruskan kaki kiri mendekati lantai.',
      'Kembali ke posisi awal dan ulangi pada sisi berlawanan.'
    ],
    tip: 'Jika punggung bawah mulai terangkat dari lantai, jangan turunkan kaki terlalu rendah.'
  },
  mountain_climber: {
    id: 'mountain_climber',
    name: 'Mountain Climber',
    defaultSets: 2,
    defaultTarget: 15,
    increment: 2,
    unit: 'sec',
    unitLabel: 'detik',
    note: 'Tempo terkontrol, pinggul tetap stabil',
    youtubeId: 'kLh-uczlPLg',
    youtubeUrl: 'https://youtu.be/kLh-uczlPLg',
    steps: [
      'Mulai dari posisi high plank dengan kedua tangan tepat di bawah bahu dan tubuh lurus.',
      'Tarik lutut kanan ke arah dada secara terkontrol sambil menjaga pinggul tetap rendah.',
      'Kembalikan kaki kanan ke belakang dan segera tarik lutut kiri ke arah dada.',
      'Lanjutkan bergantian sesuai ritme yang nyaman hingga durasi selesai.'
    ],
    tip: 'Untuk pemula, lakukan dengan tempo berjalan cepat terlebih dahulu sebelum mempercepat ritme.'
  },
  light_mobility: {
    id: 'light_mobility',
    name: 'Peregangan & Mobilitas Ringan',
    defaultSets: 1,
    defaultTarget: 15,
    increment: 0,
    unit: 'min',
    unitLabel: 'menit',
    note: 'Jalan santai di rumah atau peregangan seluruh tubuh',
    youtubeId: 'g_tea8ZNk5A',
    youtubeUrl: 'https://youtu.be/g_tea8ZNk5A',
    steps: [
      'Lakukan jalan santai di tempat atau sekitar rumah selama 5-10 menit untuk melancarkan aliran darah.',
      'Lanjutkan dengan peregangan leher, bahu, pinggul, dan betis masing-masing 20-30 detik.',
      'Tutup dengan pernapasan dalam yang rileks untuk mempercepat pemulihan otot.'
    ],
    tip: 'Latihan ringan di hari Sabtu membantu membakar kalori tambahan tanpa membebani pemulihan otot.'
  }
};

const WORKOUT_PLANS = {
  A: {
    code: 'A',
    badge: 'Latihan A',
    badgeClass: 'badge-green',
    title: 'Kekuatan Tubuh & Core (A)',
    subtitle: '5 gerakan tanpa alat • Jeda 60 detik antar set',
    exercises: ['squat', 'pushup', 'glute_bridge', 'bird_dog', 'plank']
  },
  B: {
    code: 'B',
    badge: 'Latihan B',
    badgeClass: 'badge-blue',
    title: 'Kaki, Core & Kardio (B)',
    subtitle: '5 gerakan tanpa alat • Jeda 60 detik antar set',
    exercises: ['reverse_lunge', 'pushup', 'glute_bridge', 'dead_bug', 'mountain_climber']
  },
  LIGHT: {
    code: 'LIGHT',
    badge: 'Latihan Ringan',
    badgeClass: 'badge-amber',
    title: 'Pemulihan Aktif Sabtu',
    subtitle: 'Aktivitas ringan untuk menjaga konsistensi & pembakaran lemak',
    exercises: ['light_mobility']
  },
  REST: {
    code: 'REST',
    badge: 'Istirahat',
    badgeClass: 'badge-slate',
    title: 'Hari Istirahat & Pemulihan',
    subtitle: 'Otot tumbuh dan pulih saat istirahat. Cukup minum air & tidur berkualitas.',
    exercises: []
  }
};

// 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
const WEEKLY_SCHEDULE = [
  { dayIndex: 1, dayName: 'Senin', plan: 'A', extra: 'Input Berat Badan' },
  { dayIndex: 2, dayName: 'Selasa', plan: 'B', extra: '' },
  { dayIndex: 3, dayName: 'Rabu', plan: 'REST', extra: 'Pemulihan' },
  { dayIndex: 4, dayName: 'Kamis', plan: 'A', extra: '' },
  { dayIndex: 5, dayName: 'Jumat', plan: 'B', extra: '' },
  { dayIndex: 6, dayName: 'Sabtu', plan: 'LIGHT', extra: 'Aktivitas Ringan' },
  { dayIndex: 0, dayName: 'Minggu', plan: 'REST', extra: 'Pemulihan' }
];
