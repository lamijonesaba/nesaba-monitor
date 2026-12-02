/* ============================================================
   store.js — sumber data demo (seed deterministik) + persistensi
   Semua data hidup di browser (localStorage). Tidak ada server.
   ============================================================ */
(function () {
  'use strict';

  const DB_KEY = 'nesaba.db.v1';
  const SCHEMA = 1;

  /* --- PRNG deterministik agar angka demo stabil --- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = mulberry32(20261202);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const int = (min, max) => min + Math.floor(rnd() * (max - min + 1));

  /* --- util tanggal --- */
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  function iso(d) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  function fmtTanggal(isoStr) {
    const [y, m, d] = isoStr.split('-').map(Number);
    return `${d} ${BULAN[m - 1]} ${y}`;
  }
  function fmtTanggalPendek(isoStr) {
    const [y, m, d] = isoStr.split('-').map(Number);
    return `${d} ${BULAN[m - 1].slice(0, 3)}`;
  }

  const PERIODE = [
    { jam: 1, mulai: '07:00', selesai: '07:45' },
    { jam: 2, mulai: '07:45', selesai: '08:30' },
    { jam: 3, mulai: '08:30', selesai: '09:15' },
    { jam: 4, mulai: '09:15', selesai: '10:00' },
    { jam: 5, mulai: '10:00', selesai: '10:45' },
    { jam: 6, mulai: '10:45', selesai: '11:30' },
    { jam: 7, mulai: '11:30', selesai: '12:15' },
    { jam: 8, mulai: '12:15', selesai: '13:00' },
    { jam: 9, mulai: '13:00', selesai: '13:45' },
    { jam: 10, mulai: '13:45', selesai: '14:30' }
  ];

  const AGENDA = [
    'Materi baru: pengantar bab 4 disertai contoh kasus.',
    'Ulangan harian materi sebelumnya.',
    'Praktik di laboratorium, pengamatan langsung.',
    'Pembahasan tugas rumah dan tanya jawab.',
    'Diskusi kelompok dan presentasi hasil kerja.',
    'Latihan soal mandiri dengan pendampingan guru.',
    'Simulasi studi kasus dan refleksi bersama.'
  ];
  const JURNAL = [
    'KBM berjalan tertib, siswa aktif bertanya.',
    'Beberapa siswa belum membawa buku paket.',
    'Guru datang terlambat, materi tetap tersampaikan.',
    'Kelas cukup ramai di awal, dapat dikondisikan kembali.',
    'Guru hadir tepat waktu, materi tersampaikan penuh.',
    'Siswa antusias pada sesi praktik.',
    'Beberapa siswa izin mengikuti lomba sekolah.'
  ];

  /* --- seed --- */
  function seed() {
    const kelasDef = [
      { id: 'c1', name: 'X-1', level: 10, total: 36 },
      { id: 'c2', name: 'X-2', level: 10, total: 35 },
      { id: 'c3', name: 'XI-1', level: 11, total: 34 },
      { id: 'c4', name: 'XI-2', level: 11, total: 36 },
      { id: 'c5', name: 'XII-1', level: 12, total: 33 },
      { id: 'c6', name: 'XII-2', level: 12, total: 32 }
    ];

    const guruDef = [
      ['Siti Aminah, S.Pd.', 'SA'],
      ['Ahmad Fauzi, M.Pd.', 'AF'],
      ['Nur Halimah, S.Pd.', 'NH'],
      ['Rina Marlina, S.Pd.', 'RM'],
      ['Dewi Lestari, S.Si.', 'DL'],
      ['Rudi Hartono, S.Pd.', 'RH'],
      ['Budi Santoso, S.Pd.', 'BS'],
      ['Hendra Gunawan, S.Pd.', 'HG'],
      ['Joko Prasetyo, S.Pd.', 'JP'],
      ['Maya Sari, S.Pd.', 'MS']
    ];

    const users = [];
    // guru
    guruDef.forEach((g, i) => {
      users.push({
        id: 'u' + (10 + i), name: g[0], email: `guru${i + 1}@demo.sch.id`, role: 'GURU',
        code: g[1], password: 'demo1234', classId: null, nip: '19' + (80 + i) + '0101 200501 1 00' + (i + 1)
      });
    });
    // siswa
    const siswaDef = [
      ['Andi Wijaya', 'c1'], ['Bunga Permata', 'c2'], ['Citra Ayu', 'c3'],
      ['Dimas Aditya', 'c4'], ['Eka Putri', 'c5'], ['Fajar Ramadhan', 'c6']
    ];
    siswaDef.forEach((s, i) => {
      users.push({
        id: 'u' + (i + 1), name: s[0], email: `siswa${i + 1}@demo.sch.id`, role: 'SISWA',
        code: null, password: 'demo1234', classId: s[1], nip: '005' + (1234515 + i)
      });
    });
    users.push({
      id: 'u20', name: 'Siti Rahma, S.Pd., M.Pd.', email: 'waka@demo.sch.id', role: 'WAKA',
      code: 'SR', password: 'demo1234', classId: null, nip: '19750505 200001 2 002'
    });
    users.push({
      id: 'u21', name: 'Administrator', email: 'admin@demo.sch.id', role: 'ADMIN',
      code: 'ADM', password: '123', classId: null, nip: '-'
    });

    const subjectDef = [
      ['Bahasa Indonesia', 'u10'], ['Bahasa Inggris', 'u11'], ['Biologi', 'u12'],
      ['Ekonomi', 'u13'], ['Fisika', 'u14'], ['Kimia', 'u15'],
      ['Matematika', 'u16'], ['PJOK', 'u17'], ['Sejarah', 'u18'], ['Seni Budaya', 'u19']
    ];
    const subjects = subjectDef.map((s, i) => ({ id: 'm' + (i + 1), name: s[0], teacherId: s[1] }));

    /* jadwal: isi ±140 slot agar tiap hari punya cukup banyak kelas */
    const schedule = [];
    const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const usedTeacher = new Set();
    const usedClass = new Set();
    let sid = 1;
    let guard = 0;
    while (schedule.length < 140 && guard < 20000) {
      guard++;
      const m = pick(subjects);
      const day = pick(days);
      const period = int(1, 10);
      const cls = pick(kelasDef).id;
      const kt = `${m.teacherId}|${day}|${period}`;
      const kc = `${cls}|${day}|${period}`;
      if (usedTeacher.has(kt) || usedClass.has(kc)) continue;
      usedTeacher.add(kt); usedClass.add(kc);
      schedule.push({
        id: 'sch' + (sid++), teacherId: m.teacherId, subjectId: m.id,
        classId: cls, day, period, room: pick(['R-1', 'R-2', 'R-3', 'Lab IPA', 'Lab Komputer', 'Aula'])
      });
    }

    /* laporan: 3 minggu terakhir, hari Senin–Sabtu */
    const reports = [];
    let rid = 1;
    const today = new Date();
    for (let back = 20; back >= 0; back--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
      if (d.getDay() === 0) continue; // Minggu libur
      const dateIso = iso(d);
      const slots = schedule.filter((s) => s.day === HARI[d.getDay()]);
      const jumlah = Math.min(slots.length, int(16, 24));
      const chosen = slots.slice().sort(() => rnd() - 0.5).slice(0, jumlah);
      chosen.forEach((s) => {
        const p = PERIODE[s.period - 1];
        const subj = subjects.find((m) => m.id === s.subjectId);
        const ket = pick([100, 100, 100, 100, 100, 100, 100, 75, 50, 25, 0]);
        const menit = ket === 100 ? 0 : ket === 75 ? int(3, 7) : ket === 50 ? int(10, 18) : int(20, 30);
        const [hh, mm] = p.mulai.split(':').map(Number);
        const arrival = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm + menit);
        const reporter = users.find((u) => u.classId === s.classId && u.role === 'SISWA');
        reports.push({
          id: 'r' + (rid++),
          date: dateIso,
          scheduleId: s.id,
          classId: s.classId,
          subjectId: s.subjectId,
          teacherId: s.teacherId,
          period: s.period,
          attendance: ket,
          arrival: `${String(arrival.getHours()).padStart(2, '0')}:${String(arrival.getMinutes()).padStart(2, '0')}`,
          agenda: pick(AGENDA),
          journal: ket >= 100
            ? pick(['KBM berjalan tertib, siswa aktif bertanya.', 'Guru hadir tepat waktu, materi tersampaikan penuh.', 'Siswa antusias pada sesi praktik.'])
            : pick(['Guru datang terlambat, materi tetap tersampaikan.', 'Beberapa siswa belum membawa buku paket.', 'Kelas cukup ramai di awal, dapat dikondisikan kembali.', 'Beberapa siswa izin mengikuti lomba sekolah.']),
          s: int(0, 4), i: int(0, 3), a: int(0, 3),
          reporterId: reporter ? reporter.id : null,
          createdAt: d.getTime() + s.period
        });
        void subj; // referensi mapel tersimpan tak diperlukan
      });
    }
    reports.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.period - a.period));

    return {
      schema: SCHEMA,
      settings: {
        schoolName: 'SMK NESABA',
        address: 'Jl. Pendidikan No. 1, Kecamatan Contoh',
        city: 'Kabupaten Contoh',
        email: 'info@smknesaba.sch.id',
        website: 'smknesaba.sch.id',
        kop1: 'PEMERINTAH PROVINSI',
        kop2: 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
        wakaName: 'Siti Rahma, S.Pd., M.Pd.',
        wakaNip: '19750505 200001 2 002',
        headName: 'Drs. Bambang Sutrisno, M.M.',
        headNip: '19680312 199203 1 004'
      },
      users, classes: kelasDef, subjects, schedule, reports
    };
  }

  /* --- penyimpanan --- */
  let data = null;

  function load() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.schema === SCHEMA && Array.isArray(parsed.reports)) {
          data = parsed;
          ensureAdmin();
          return data;
        }
      }
    } catch (e) { /* rusak → seed ulang */ }
    data = seed();
    save();
    return data;
  }

  function save() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(data)); } catch (e) { /* kuota penuh */ }
    return data;
  }

  function reset() {
    localStorage.removeItem(DB_KEY);
    data = seed();
    save();
    return data;
  }

  /* pastikan dataset selalu punya minimal satu ADMIN agar tidak terkunci */
  const ADMIN_DARURAT = {
    id: 'u-admin', name: 'Administrator', email: 'admin@demo.sch.id', role: 'ADMIN',
    code: 'ADM', password: '123', classId: null, nip: '-'
  };
  function ensureAdmin(preferred) {
    if (!data || !Array.isArray(data.users)) return null;
    if (data.users.some((u) => u.role === 'ADMIN')) return null;
    const admin = Object.assign({}, preferred && preferred.role === 'ADMIN' ? preferred : ADMIN_DARURAT);
    if (data.users.some((u) => u.id === admin.id)) admin.id = 'u-admin-' + Date.now().toString(36);
    data.users.unshift(admin);
    save();
    return admin;
  }

  /* ganti seluruh dataset (dipakai restore backup) */
  function replace(next, preferredAdmin) {
    if (!next || !Array.isArray(next.users) || !Array.isArray(next.reports) || !Array.isArray(next.classes)) {
      throw new Error('format backup tidak dikenali');
    }
    data = next;
    data.schema = SCHEMA;
    if (!data.subjects) data.subjects = [];
    if (!data.schedule) data.schedule = [];
    if (!data.settings) data.settings = seed().settings;
    ensureAdmin(preferredAdmin); // pertahankan admin yang sedang dipakai bila backup tidak punya ADMIN
    save();
    return data;
  }

  /* --- helper baca --- */
  const byId = (list, id) => list.find((x) => x.id === id) || null;

  const api = {
    get data() { return data; },
    load, save, reset, seed, replace, ensureAdmin,
    user: (id) => byId(data.users, id),
    kelas: (id) => byId(data.classes, id),
    subject: (id) => byId(data.subjects, id),
    report: (id) => byId(data.reports, id),
    add(collection, obj) {
      obj.id = obj.id || collection.slice(0, 3) + Date.now().toString(36);
      data[collection].unshift(obj);
      save();
      return obj;
    },
    update(collection, id, patch) {
      const item = byId(data[collection], id);
      if (!item) return null;
      Object.assign(item, patch);
      save();
      return item;
    },
    remove(collection, id) {
      data[collection] = data[collection].filter((x) => x.id !== id);
      save();
    },
    /* rentang tanggal untuk preset periode */
    periodBounds(preset = 'semua', start, end) {
      const today = new Date();
      const todayIso = iso(today);
      if (preset === 'hari') return { from: todayIso, to: todayIso };
      if (preset === 'minggu') {
        const dow = today.getDay() === 0 ? 7 : today.getDay();
        const senin = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (dow - 1));
        return { from: iso(senin), to: todayIso };
      }
      if (preset === 'bulan') return { from: iso(new Date(today.getFullYear(), today.getMonth(), 1)), to: todayIso };
      if (preset === 'custom') return { from: start || null, to: end || null };
      return { from: null, to: null };
    },
    /* filter laporan berdasarkan preset + kelas + guru */
    filterReports({ preset = 'semua', start, end, classId = 'all', teacherId = 'all' } = {}) {
      const { from, to } = api.periodBounds(preset, start, end);
      return data.reports.filter((r) => {
        if (from && r.date < from) return false;
        if (to && r.date > to) return false;
        if (classId !== 'all' && r.classId !== classId) return false;
        if (teacherId !== 'all' && r.teacherId !== teacherId) return false;
        return true;
      });
    },
    /* laporan yang hanya milik guru / kelas tertentu */
    reportsForTeacher(teacherId) { return data.reports.filter((r) => r.teacherId === teacherId); },
    reportsForClass(classId) { return data.reports.filter((r) => r.classId === classId); },
    stats() {
      return {
        users: data.users.length,
        classes: data.classes.length,
        subjects: data.subjects.length,
        reports: data.reports.length
      };
    }
  };

  /* DB dipakai dua gaya: DB().data dan DB.data → sediakan keduanya */
  function DB() { return api; }
  Object.keys(api).forEach((k) => {
    if (k === 'data') {
      Object.defineProperty(DB, 'data', { get: () => api.data, configurable: true });
    } else if (typeof api[k] === 'function') {
      DB[k] = api[k];
    } else {
      Object.defineProperty(DB, k, { get: () => api[k], configurable: true });
    }
  });

  window.DB = DB;
  window.DB_UTIL = { HARI, BULAN, PERIODE, iso, fmtTanggal, fmtTanggalPendek };
})();
