/* ============================================================
   views.js — semua halaman aplikasi (HTML + wiring)
   ============================================================ */
(function () {
  'use strict';

  const U = () => window.DB_UTIL;
  const DB = () => window.DB;
  const esc = (s) => window.UI.esc(s);
  const icon = (n, c) => window.UI.icon(n, c);

  const kelasName = (id) => { const k = DB().kelas(id); return k ? k.name : '—'; };
  const mapelName = (id) => { const m = DB().subject(id); return m ? m.name : '—'; };
  const guruName = (id) => { const u = DB().user(id); return u ? u.name : '—'; };
  const siswaName = (id) => { const u = DB().user(id); return u ? u.name : '—'; };
  const guruOf = (subjectId) => DB().subject(subjectId);

  function kpi(num, label, extra) {
    return `<div class="kpi"><div class="num">${num}</div><div class="lbl">${esc(label)}</div>${extra ? `<div class="delta">${esc(extra)}</div>` : ''}</div>`;
  }

  function statusBadge(p) {
    const l = window.UI.pctLabel(p);
    return `<span class="badge ${l.cls}">${p}% · ${l.text}</span>`;
  }

  function reportRow(r, role) {
    const cls = DB().kelas(r.classId);
    const siswa = siswaName(r.reporterId);
    return `<tr>
      <td><div class="cell-main">${esc(U().fmtTanggal(r.date))}</div><div class="cell-sub">${esc(cls ? cls.name : '—')} · ${esc(siswa)}</div></td>
      <td><div class="cell-main">${esc(mapelName(r.subjectId))}</div><div class="cell-sub">${esc(guruName(r.teacherId))}</div></td>
      <td>${statusBadge(r.attendance)}<div class="cell-sub mono">${esc(window.UI.jamText(r.period))} · datang ${esc(r.arrival)}</div></td>
      <td style="max-width:280px"><div class="small">${esc(r.agenda)}</div><div class="cell-sub">${esc(r.journal)}</div></td>
      <td><span class="sia"><span class="s">S ${r.s}</span><span class="i">I ${r.i}</span><span class="a">A ${r.a}</span></span></td>
      ${role === 'ADMIN' ? `<td><div class="actions"><button class="icon-btn danger" data-del-report="${r.id}" title="Hapus laporan">${icon('trash')}</button></div></td>` : ''}
    </tr>`;
  }

  /* ============================================================
     DASHBOARD
     ============================================================ */
  const Dashboard = {
    html(state) {
      const u = state.user;
      const d = DB().data;
      const st = DB().stats();
      const hero = {
        ADMIN: ['Selamat datang kembali,', u.name, 'Kelola seluruh data pengguna, kelas, mata pelajaran, dan pantau arus laporan KBM dari satu pusat komando.'],
        WAKA: ['Pusat Komando Intelijen,', u.name, 'Ringkasan real-time seluruh aktivitas monitoring KBM SMK NESABA.'],
        GURU: ['Selamat mengajar,', u.name, 'Berikut ringkasan laporan siswa untuk kelas yang Anda ampu.'],
        SISWA: ['Selamat datang, Agen', u.name.split(' ')[0], 'Siap melapor aktivitas kelas hari ini?']
      }[u.role];

      const aksi = {
        ADMIN: `<a class="btn btn-primary" href="#/users?new=1">${icon('plus')} Tambah Pengguna</a>
                <a class="btn btn-ghost" href="#/laporan">${icon('chart')} Lihat Laporan</a>`,
        WAKA: `<a class="btn btn-primary" href="#/laporan">${icon('chart')} Arsip Laporan</a>
               <a class="btn btn-ghost" href="#/jadwal">${icon('calendar')} Jadwal</a>`,
        GURU: `<a class="btn btn-primary" href="#/laporan">${icon('chart')} Laporan Kelas Saya</a>`,
        SISWA: `<button class="btn btn-primary" data-lapor>${icon('plus')} Lapor Aktivitas</button>
                <a class="btn btn-ghost" href="#/laporan">${icon('file')} Riwayat Saya</a>`
      }[u.role];

      let kpis = '';
      if (u.role === 'ADMIN') {
        kpis = kpi(st.users, 'Total Pengguna') + kpi(st.classes, 'Total Kelas') + kpi(st.subjects, 'Total Mapel') + kpi(st.reports, 'Total Laporan');
      } else if (u.role === 'WAKA') {
        const all = DB().data.reports;
        const penuh = all.filter((r) => r.attendance >= 100).length;
        const kosong = all.filter((r) => r.attendance <= 25).length;
        kpis = kpi(all.length, 'Laporan Masuk') + kpi(Math.round((penuh / Math.max(all.length, 1)) * 100) + '%', 'Skor Disiplin') +
               kpi(kosong, 'Jam Kosong') + kpi(st.classes, 'Target Terpantau');
      } else if (u.role === 'GURU') {
        const mine = DB().reportsForTeacher(u.id);
        const avg = mine.length ? Math.round(mine.reduce((a, r) => a + r.attendance, 0) / mine.length) : 0;
        const kelasDiampu = new Set(mine.map((r) => r.classId)).size;
        kpis = kpi(mine.length, 'Laporan Diterima') + kpi(avg + '%', 'Rata-rata Kehadiran') + kpi(kelasDiampu, 'Kelas Diampu');
      } else {
        const mine = DB().data.reports.filter((r) => r.reporterId === u.id);
        const penuh = mine.filter((r) => r.attendance >= 100).length;
        const kosong = mine.filter((r) => r.attendance <= 25).length;
        kpis = kpi(mine.length, 'Total Laporan Saya') + kpi(penuh, 'Guru Hadir Penuh') + kpi(kosong, 'Jam Kosong');
      }

      const recent = (u.role === 'GURU' ? DB().reportsForTeacher(u.id) : u.role === 'SISWA' ? DB().data.reports.filter((r) => r.reporterId === u.id) : DB().data.reports).slice(0, 6);

      return `
      <div class="stack">
        <div class="hero">
          <div class="eyebrow">${esc(hero[0])}</div>
          <h2>${esc(hero[1])}</h2>
          <p>${esc(hero[2])}</p>
          <div class="actions">${aksi}</div>
        </div>

        <div class="grid grid-${u.role === 'ADMIN' || u.role === 'WAKA' ? 4 : 3}">${kpis}</div>

        <div class="grid grid-2">
          <div class="card">
            <div class="card-head"><h3>${u.role === 'WAKA' ? 'Tren Laporan 14 Hari' : 'Volume Laporan Masuk (Minggu Ini)'}</h3>
              <span class="badge ok">live</span></div>
            <div class="card-body"><div class="chart-box"><canvas id="dashChart"></canvas></div></div>
          </div>
          <div class="card">
            <div class="card-head"><h3>Aktivitas Terbaru</h3><a class="tiny" style="color:var(--p600);font-weight:800" href="#/laporan">Semua →</a></div>
            <div class="card-body"><div class="feed">
              ${recent.map((r) => `
                <div class="feed-item">
                  <div class="top"><span class="title">${esc(mapelName(r.subjectId))} · ${esc(kelasName(r.classId))}</span>${statusBadge(r.attendance)}</div>
                  <div class="meta">${esc(U().fmtTanggal(r.date))} · ${esc(guruName(r.teacherId))} · ${esc(window.UI.jamText(r.period))}</div>
                  <div class="note">${esc(r.agenda)}</div>
                </div>`).join('') || '<div class="empty">Belum ada laporan.</div>'}
            </div></div>
          </div>
        </div>

        ${u.role === 'ADMIN' ? `
        <div class="grid grid-3">
          <a class="card card-pad" href="#/users"><h3 style="font-size:13px;font-weight:900">Kelola Pengguna</h3><p class="small muted" style="margin-top:4px">${st.users} akun · siswa, guru, waka, admin</p></a>
          <a class="card card-pad" href="#/kelas"><h3 style="font-size:13px;font-weight:900">Kelola Kelas</h3><p class="small muted" style="margin-top:4px">${st.classes} rombongan belajar</p></a>
          <a class="card card-pad" href="#/pengaturan"><h3 style="font-size:13px;font-weight:900">Pengaturan Sekolah</h3><p class="small muted" style="margin-top:4px">Profil, KOP surat, backup data</p></a>
        </div>` : ''}
      </div>`;
    },
    mount(state) {
      const u = state.user;
      if (u.role === 'WAKA') {
        const days = 14, labels = [], values = [];
        for (let i = days - 1; i >= 0; i--) {
          const d = new Date(); d.setDate(d.getDate() - i);
          const iso = U().iso(d);
          labels.push(U().fmtTanggalPendek(iso));
          values.push(DB().data.reports.filter((r) => r.date === iso).length);
        }
        window.UI.chart('dashChart', {
          type: 'line',
          data: { labels, datasets: [{ data: values, borderColor: '#8b5cf6', backgroundColor: 'rgba(139,92,246,.14)', fill: true, tension: .35, pointRadius: 2, borderWidth: 2 }] }
        });
      } else {
        const order = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const week = DB().filterReports({ preset: 'minggu' });
        const values = order.map((d) => week.filter((r) => U().HARI[new Date(r.date + 'T00:00:00').getDay()] === d).length);
        window.UI.chart('dashChart', {
          type: 'bar',
          data: {
            labels: order,
            datasets: [{
              label: 'Jumlah laporan',
              data: values, borderRadius: 8, maxBarThickness: 34,
              backgroundColor: 'rgba(124,58,237,.85)',
              hoverBackgroundColor: '#6d28d9'
            }]
          }
        });
      }
    }
  };

  /* ============================================================
     PENGGUNA
     ============================================================ */
  const UserState = { role: 'all', q: '', page: 1, per: 10, sort: 'name', dir: 'asc' };

  const Users = {
    html(state) {
      if (state.user.role !== 'ADMIN') return `<div class="empty">Halaman ini hanya untuk admin.</div>`;
      const all = DB().data.users;
      const q = UserState.q.toLowerCase();
      let list = all.filter((u) => (UserState.role === 'all' || u.role === UserState.role) &&
        (!q || [u.name, u.email, u.code || '', u.nip || ''].join(' ').toLowerCase().includes(q)));
      const nilai = {
        name: (u) => u.name.toLowerCase(),
        role: (u) => u.role,
        kelas: (u) => (u.role === 'SISWA' ? (DB().kelas(u.classId) || {}).name || '' : (u.code || '')).toLowerCase()
      }[UserState.sort];
      const arah = UserState.dir === 'asc' ? 1 : -1;
      list = list.slice().sort((a, b) => String(nilai(a)).localeCompare(String(nilai(b))) * arah);
      const total = list.length;
      const pages = Math.max(1, Math.ceil(total / UserState.per));
      if (UserState.page > pages) UserState.page = pages;
      const slice = list.slice((UserState.page - 1) * UserState.per, UserState.page * UserState.per);

      const rows = slice.map((u) => {
        const badge = { ADMIN: 'badge danger', WAKA: 'badge warn', GURU: 'badge info', SISWA: 'badge' }[u.role];
        return `<tr>
          <td><div class="user-cell">${window.UI.avatar(u.name, 'avatar-sm')}
            <div style="min-width:0"><div class="cell-main" title="${esc(u.name)}">${esc(u.name)}</div><div class="cell-sub" title="${esc(u.email)}">${esc(u.email)}</div></div></div></td>
          <td><span class="${badge}">${u.role}</span></td>
          <td class="muted">${esc(u.role === 'SISWA' ? kelasName(u.classId) : (u.code || '—'))}</td>
          <td><div class="actions">
            <button class="icon-btn" data-edit-user="${u.id}" title="Edit">${icon('edit')}</button>
            <button class="icon-btn danger" data-del-user="${u.id}" title="Hapus">${icon('trash')}</button>
          </div></td>
        </tr>`;
      }).join('');

      return `
      <div class="stack">
        <div class="page-head">
          <div><h1>Manajemen Pengguna</h1><p>Kelola akun siswa, guru, waka, dan admin.</p></div>
          <button class="btn btn-primary" data-new-user>${icon('plus')} Tambah Pengguna</button>
        </div>

        <div class="card card-pad" style="background:linear-gradient(135deg,rgba(124,58,237,.09),rgba(192,38,211,.07))">
          <div class="spread">
            <div><h3 style="font-size:13.5px;font-weight:900">Tambah Banyak Pengguna</h3>
              <p class="small muted" style="margin-top:3px">Di versi demo ini penambahan massal disederhanakan: tambah satu per satu, atau pulihkan data contoh lewat menu Pengaturan.</p></div>
            <a class="btn btn-sm" href="#/pengaturan">${icon('upload')} Pengaturan</a>
          </div>
        </div>

        <div class="card card-pad">
          <div class="spread">
            <div class="pills">
              ${['all', 'SISWA', 'GURU', 'WAKA', 'ADMIN'].map((r) => `<button class="pill ${UserState.role === r ? 'active' : ''}" data-role="${r}">${r === 'all' ? 'Semua' : r[0] + r.slice(1).toLowerCase()}</button>`).join('')}
            </div>
            <div class="row">
              <input class="input" id="q-user" placeholder="Cari nama, email, kode..." value="${esc(UserState.q)}" style="min-width:230px;padding:9px 12px">
              <select class="input" id="per-user" style="width:auto;padding:9px 32px 9px 12px">
                ${[10, 25, 50, 100].map((n) => `<option ${UserState.per === n ? 'selected' : ''} value="${n}">${n}/hal</option>`).join('')}
              </select>
            </div>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead><tr>${Users.th('name', 'Pengguna')}${Users.th('role', 'Role')}${Users.th('kelas', 'Kelas / Kode')}<th style="text-align:right">Aksi</th></tr></thead>
            <tbody>${rows || '<tr><td colspan="4"><div class="empty">Tidak ada pengguna yang cocok.</div></td></tr>'}</tbody>
          </table>
        </div>

        <div class="spread">
          <div class="small muted">Menampilkan ${total ? (UserState.page - 1) * UserState.per + 1 : 0}–${Math.min(UserState.page * UserState.per, total)} dari ${total} data</div>
          <div class="row">
            <button class="btn btn-sm" data-page="prev" ${UserState.page <= 1 ? 'disabled' : ''}>‹</button>
            <span class="small muted mono">${UserState.page} / ${pages}</span>
            <button class="btn btn-sm" data-page="next" ${UserState.page >= pages ? 'disabled' : ''}>›</button>
          </div>
        </div>
      </div>`;
    },
    th(key, label) {
      const aktif = UserState.sort === key;
      const tanda = aktif ? (UserState.dir === 'asc' ? '▲' : '▼') : '↕';
      return `<th><button class="th-sort ${aktif ? 'active' : ''}" data-usort="${key}">${label}<span class="sort-mark">${tanda}</span></button></th>`;
    },
    mount(state) {
      if (state.user.role !== 'ADMIN') return;
      const app = document.getElementById('view');
      app.querySelectorAll('[data-role]').forEach((b) => b.addEventListener('click', () => { UserState.role = b.dataset.role; UserState.page = 1; window.APP.render(); }));
      app.querySelectorAll('[data-usort]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.usort;
        if (UserState.sort === k) UserState.dir = UserState.dir === 'asc' ? 'desc' : 'asc';
        else { UserState.sort = k; UserState.dir = 'asc'; }
        UserState.page = 1; window.APP.render();
      }));
      const q = app.querySelector('#q-user');
      let typing = null;
      q.addEventListener('input', () => {
        UserState.q = q.value;
        UserState.page = 1;
        Users._refocus = true;
        clearTimeout(typing);
        typing = setTimeout(() => window.APP.render(), 180);
      });
      /* kembalikan fokus + caret setelah re-render, supaya mengetik tidak terputus */
      if (Users._refocus) {
        Users._refocus = false;
        q.focus();
        try { q.setSelectionRange(q.value.length, q.value.length); } catch (e) {}
      }
      app.querySelector('#per-user').addEventListener('change', (e) => { UserState.per = +e.target.value; UserState.page = 1; window.APP.render(); });
      app.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => {
        UserState.page += b.dataset.page === 'next' ? 1 : -1; window.APP.render();
      }));
      app.querySelector('[data-new-user]').addEventListener('click', () => Users.form(null));
      app.querySelectorAll('[data-edit-user]').forEach((b) => b.addEventListener('click', () => Users.form(b.dataset.editUser)));
      app.querySelectorAll('[data-del-user]').forEach((b) => b.addEventListener('click', () => {
        const u = DB().user(b.dataset.delUser);
        if (!u) return;
        if (u.id === window.APP.user.id) return window.UI.toast('Tidak bisa menghapus akun yang sedang dipakai');
        if (!window.UI.confirm(`Hapus akun ${u.name}?`)) return;
        /* lepaskan referensi agar laporan tidak menunjuk pengguna yang hilang */
        DB().data.reports.forEach((r) => { if (r.reporterId === u.id) r.reporterId = null; });
        DB().remove('users', u.id); window.UI.toast('Pengguna dihapus'); window.APP.render();
      }));
    },
    form(id) {
      const u = id ? DB().user(id) : null;
      const classes = DB().data.classes;
      const body = `
        <div class="field"><label class="label">Role</label>
          <select class="input" id="f-role">${['SISWA', 'GURU', 'WAKA', 'ADMIN'].map((r) => `<option ${u && u.role === r ? 'selected' : ''} ${!u && r === 'SISWA' ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
        <div class="field"><label class="label">Nama lengkap</label><input class="input" id="f-name" value="${u ? esc(u.name) : ''}" placeholder="Nama lengkap"></div>
        <div class="field"><label class="label">Email / username</label><input class="input" id="f-email" value="${u ? esc(u.email) : ''}" placeholder="nama@smknesaba.sch.id"></div>
        <div class="inline-fields">
          <div class="field"><label class="label">Kata sandi</label><input class="input" id="f-pass" type="password" placeholder="${u ? 'Kosongkan bila tetap' : 'demo1234'}"></div>
          <div class="field"><label class="label">NIP / NISN</label><input class="input" id="f-nip" value="${u ? esc(u.nip) : ''}" placeholder="Nomor induk"></div>
        </div>
        <div class="field" id="f-class-wrap"><label class="label">Kelas (untuk siswa)</label>
          <select class="input" id="f-class"><option value="">—</option>${classes.map((c) => `<option value="${c.id}" ${u && u.classId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
        <div class="field"><label class="label">Kode guru (opsional)</label><input class="input" id="f-code" value="${u ? esc(u.code || '') : ''}" placeholder="mis. BS"></div>`;
      const m = window.UI.modal({
        title: u ? 'Edit Pengguna' : 'Tambah Pengguna',
        body,
        footer: `<button class="btn" data-close>Batal</button><button class="btn btn-primary" id="save-user">Simpan</button>`,
        onOpen(el, close) {
          el.querySelector('#save-user').addEventListener('click', () => {
            const name = el.querySelector('#f-name').value.trim();
            const email = el.querySelector('#f-email').value.trim();
            if (!name || !email) return window.UI.toast('Nama dan email wajib diisi');
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return window.UI.toast('Format email tidak valid');
            const role = el.querySelector('#f-role').value;
            const bentrok = DB().data.users.find((x) => x.email.toLowerCase() === email.toLowerCase() && (!u || x.id !== u.id));
            if (bentrok) return window.UI.toast(`Email sudah dipakai ${bentrok.name}`);
            if (u && u.id === window.APP.user.id && role !== 'ADMIN') return window.UI.toast('Role akun yang sedang dipakai tidak bisa diturunkan');
            const payload = {
              name, email, role,
              password: el.querySelector('#f-pass').value || (u ? u.password : 'demo1234'),
              nip: el.querySelector('#f-nip').value.trim() || '-',
              classId: role === 'SISWA' ? (el.querySelector('#f-class').value || 'c1') : null,
              code: el.querySelector('#f-code').value.trim() || null
            };
            if (u) DB().update('users', u.id, payload); else DB().add('users', payload);
            close(); window.UI.toast(u ? 'Pengguna diperbarui' : 'Pengguna ditambahkan'); window.APP.render();
          });
        }
      });
      return m;
    }
  };

  /* ============================================================
     KELAS
     ============================================================ */
  const Classes = {
    html(state) {
      const list = DB().data.classes;
      const cards = list.map((c) => {
        const jml = DB().data.reports.filter((r) => r.classId === c.id).length;
        return `<div class="card card-pad">
          <div class="spread">
            <span class="badge ${c.level >= 12 ? 'danger' : c.level === 11 ? 'warn' : ''}">SMK</span>
            ${state.user.role === 'ADMIN' ? `<button class="icon-btn" data-edit-class="${c.id}">${icon('edit')}</button>` : ''}
          </div>
          <h3 style="font-size:22px;font-weight:900;margin-top:10px;letter-spacing:-.02em">${esc(c.name)}</h3>
          <p class="small muted">Tingkat ${c.level} · Kapasitas ${c.total} siswa</p>
          <p class="tiny muted" style="margin-top:6px">${jml} laporan tercatat</p>
        </div>`;
      }).join('');

      const jadwal = DB().data.schedule;
      return `
      <div class="stack">
        <div class="page-head">
          <div><h1>Manajemen Kelas</h1><p>Kelola daftar rombongan belajar (rombel).</p></div>
          ${state.user.role === 'ADMIN' ? `<button class="btn btn-primary" data-new-class>${icon('plus')} Tambah Kelas</button>` : ''}
        </div>
        <div class="pills"><button class="pill active">Semua Jenjang</button><button class="pill">Kelas X</button><button class="pill">Kelas XI</button><button class="pill">Kelas XII</button></div>
        <div class="grid grid-3">${cards}</div>
        <div class="card card-pad">
          <div class="spread"><h3 style="font-size:13px;font-weight:900">Statistik ringkas</h3><span class="badge info">${jadwal.length} slot jadwal</span></div>
          <p class="small muted" style="margin-top:6px">Total kapasitas ${list.reduce((a, c) => a + c.total, 0)} siswa di ${list.length} rombel.</p>
        </div>
      </div>`;
    },
    mount(state) {
      if (state.user.role !== 'ADMIN') return;
      const app = document.getElementById('view');
      const newBtn = app.querySelector('[data-new-class]');
      if (newBtn) newBtn.addEventListener('click', () => Classes.form(null));
      app.querySelectorAll('[data-edit-class]').forEach((b) => b.addEventListener('click', () => Classes.form(b.dataset.editClass)));
    },
    form(id) {
      const c = id ? DB().kelas(id) : null;
      window.UI.modal({
        title: c ? 'Edit Kelas' : 'Tambah Kelas',
        body: `<div class="field"><label class="label">Nama kelas</label><input class="input" id="c-name" value="${c ? esc(c.name) : ''}" placeholder="mis. X-3"></div>
               <div class="inline-fields">
                 <div class="field"><label class="label">Tingkat</label><input class="input" id="c-level" type="number" min="1" max="12" value="${c ? c.level : 10}"></div>
                 <div class="field"><label class="label">Kapasitas</label><input class="input" id="c-total" type="number" min="1" max="60" value="${c ? c.total : 36}"></div>
               </div>`,
        footer: `<button class="btn" data-close>Batal</button><button class="btn btn-primary" id="save-class">Simpan</button>`,
        onOpen(el, close) {
          el.querySelector('#save-class').addEventListener('click', () => {
            const name = el.querySelector('#c-name').value.trim();
            if (!name) return window.UI.toast('Nama kelas wajib diisi');
            const payload = { name, level: +el.querySelector('#c-level').value, total: +el.querySelector('#c-total').value };
            if (c) DB().update('classes', c.id, payload); else DB().add('classes', payload);
            close(); window.UI.toast('Kelas disimpan'); window.APP.render();
          });
        }
      });
    }
  };

  /* ============================================================
     MAPEL
     ============================================================ */
  const Subjects = {
    html(state) {
      const list = DB().data.subjects;
      const rows = list.map((m) => {
        const teacher = DB().user(m.teacherId);
        const slots = DB().data.schedule.filter((s) => s.subjectId === m.id).length;
        return `<div class="card card-pad">
          <div class="spread">
            <div><h3 style="font-size:14.5px;font-weight:900">${esc(m.name)}</h3>
              <p class="small muted" style="margin-top:2px">${esc(teacher ? teacher.name : '—')}</p></div>
            <span class="badge ${slots ? 'ok' : 'warn'}">${slots ? 'Sesuai Jadwal' : 'Belum dijadwalkan'}</span>
          </div>
          <div class="spread" style="margin-top:10px">
            <span class="tiny muted">${slots} slot · ${DB().data.reports.filter((r) => r.subjectId === m.id).length} laporan</span>
            ${state.user.role === 'ADMIN' ? `<div class="row" style="gap:6px"><button class="icon-btn" data-edit-sub="${m.id}">${icon('edit')}</button><button class="icon-btn danger" data-del-sub="${m.id}">${icon('trash')}</button></div>` : ''}
          </div>
        </div>`;
      }).join('');
      return `<div class="stack">
        <div class="page-head"><div><h1>Mata Pelajaran</h1><p>Kelola mapel beserta guru pengampunya.</p></div>
          ${state.user.role === 'ADMIN' ? `<button class="btn btn-primary" data-new-sub>${icon('plus')} Tambah Mapel</button>` : ''}</div>
        <div class="grid grid-3">${rows}</div>
      </div>`;
    },
    mount(state) {
      const app = document.getElementById('view');
      const nb = app.querySelector('[data-new-sub]');
      if (nb) nb.addEventListener('click', () => Subjects.form(null));
      app.querySelectorAll('[data-edit-sub]').forEach((b) => b.addEventListener('click', () => Subjects.form(b.dataset.editSub)));
      app.querySelectorAll('[data-del-sub]').forEach((b) => b.addEventListener('click', () => {
        const m = DB().subject(b.dataset.delSub);
        if (!m) return;
        const dipakaiLaporan = DB().data.reports.filter((r) => r.subjectId === m.id).length;
        const dipakaiJadwal = DB().data.schedule.filter((s) => s.subjectId === m.id).length;
        if (dipakaiLaporan || dipakaiJadwal) {
          return window.UI.toast(`Tidak bisa dihapus: dipakai ${dipakaiLaporan} laporan & ${dipakaiJadwal} slot jadwal`);
        }
        if (!window.UI.confirm(`Hapus mapel ${m.name}?`)) return;
        DB().remove('subjects', m.id); window.UI.toast('Mapel dihapus'); window.APP.render();
      }));
    },
    form(id) {
      const m = id ? DB().subject(id) : null;
      const gurus = DB().data.users.filter((u) => u.role === 'GURU' || u.role === 'WAKA');
      window.UI.modal({
        title: m ? 'Edit Mapel' : 'Tambah Mapel',
        body: `<div class="field"><label class="label">Nama mapel</label><input class="input" id="m-name" value="${m ? esc(m.name) : ''}" placeholder="mis. Informatika"></div>
               <div class="field"><label class="label">Guru pengampu</label><select class="input" id="m-teacher">${gurus.map((g) => `<option value="${g.id}" ${m && m.teacherId === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></div>`,
        footer: `<button class="btn" data-close>Batal</button><button class="btn btn-primary" id="save-sub">Simpan</button>`,
        onOpen(el, close) {
          el.querySelector('#save-sub').addEventListener('click', () => {
            const name = el.querySelector('#m-name').value.trim();
            if (!name) return window.UI.toast('Nama mapel wajib diisi');
            const payload = { name, teacherId: el.querySelector('#m-teacher').value };
            if (m) DB().update('subjects', m.id, payload); else DB().add('subjects', payload);
            close(); window.UI.toast('Mapel disimpan'); window.APP.render();
          });
        }
      });
    }
  };

  /* ============================================================
     JADWAL
     ============================================================ */
  const SchedState = { teacherId: null };

  const Schedule = {
    html(state) {
      const gurus = DB().data.users.filter((u) => DB().data.subjects.some((m) => m.teacherId === u.id));
      if (!SchedState.teacherId || !gurus.find((g) => g.id === SchedState.teacherId)) SchedState.teacherId = gurus[0] ? gurus[0].id : null;
      const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const mine = DB().data.schedule.filter((s) => s.teacherId === SchedState.teacherId);
      const matrix = {};
      mine.forEach((s) => { matrix[s.day + '|' + s.period] = s; });

      const body = U().PERIODE.map((p) => `<tr><td class="hour">${p.jam}</td>${days.map((d) => {
        const s = matrix[d + '|' + p.jam];
        if (!s) return `<td><button class="cell-btn" data-cell="${d}|${p.jam}">+</button></td>`;
        return `<td><button class="cell-btn filled" data-cell="${d}|${p.jam}" data-sched="${s.id}">
          <span class="m">${esc(mapelName(s.subjectId))}</span><span class="k">${esc(kelasName(s.classId))}</span></button></td>`;
      }).join('')}</tr>`).join('');

      return `<div class="stack">
        <div class="page-head"><div><h1>Jadwal Mengajar</h1><p>Kelola slot jadwal per guru.</p></div>
          <select class="input" id="sched-teacher" style="width:auto;min-width:240px">
            ${gurus.map((g) => `<option value="${g.id}" ${g.id === SchedState.teacherId ? 'selected' : ''}>${esc(g.name)} (${esc(g.code || '—')})</option>`).join('')}
          </select>
        </div>
        <div class="card card-pad"><div class="spread">
          <div><p class="tiny muted" style="text-transform:uppercase;letter-spacing:.1em;font-weight:800">Total slot terisi</p>
          <p style="font-size:22px;font-weight:900">${mine.length}</p></div>
          <div class="small muted">Klik sel untuk menambah / menghapus slot jadwal.</div>
        </div></div>
        <div class="sched-wrap"><table class="sched">
          <thead><tr><th>Jam</th>${days.map((d) => `<th>${d}</th>`).join('')}</tr></thead>
          <tbody>${body}</tbody>
        </table></div>
      </div>`;
    },
    mount(state) {
      const app = document.getElementById('view');
      app.querySelector('#sched-teacher').addEventListener('change', (e) => { SchedState.teacherId = e.target.value; window.APP.render(); });
      app.querySelectorAll('[data-cell]').forEach((b) => b.addEventListener('click', () => Schedule.cell(b.dataset.cell, b.dataset.sched)));
    },
    cell(cell, schedId) {
      const [day, period] = cell.split('|');
      const existing = schedId ? DB().data.schedule.find((s) => s.id === schedId) : null;
      const classes = DB().data.classes;
      const subjects = DB().data.subjects;
      const teacherId = SchedState.teacherId;
      const body = existing
        ? `<p class="small muted">Slot ${day} jam ke-${period} terisi:</p>
           <div class="feed-item" style="margin:10px 0"><div class="title">${esc(mapelName(existing.subjectId))} · ${esc(kelasName(existing.classId))}</div>
           <div class="meta">Ruang ${esc(existing.room || '—')}</div></div>
           <div class="field"><label class="label">Ganti mapel</label><select class="input" id="s-subject">${subjects.map((m) => `<option value="${m.id}" ${m.id === existing.subjectId ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></div>
           <div class="field"><label class="label">Ganti kelas</label><select class="input" id="s-class">${classes.map((c) => `<option value="${c.id}" ${c.id === existing.classId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
           <div class="field"><label class="label">Ruang</label><input class="input" id="s-room" value="${esc(existing.room || '')}"></div>`
        : `<p class="small muted">Tambah jadwal ${day} jam ke-${period}.</p>
           <div class="field" style="margin-top:12px"><label class="label">Mata pelajaran</label><select class="input" id="s-subject">${subjects.filter((m) => m.teacherId === teacherId).map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('') || subjects.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></div>
           <div class="field"><label class="label">Kelas</label><select class="input" id="s-class">${classes.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
           <div class="field"><label class="label">Ruang</label><input class="input" id="s-room" placeholder="mis. R-1"></div>`;

      window.UI.modal({
        title: `${day} · Jam ke-${period}`,
        body,
        footer: `${existing ? `<button class="btn btn-danger" id="del-sched">${icon('trash')} Hapus slot</button>` : ''}
                 <button class="btn" data-close>Batal</button>
                 <button class="btn btn-primary" id="save-sched">Simpan</button>`,
        onOpen(el, close) {
          const del = el.querySelector('#del-sched');
          if (del) del.addEventListener('click', () => {
            DB().remove('schedule', existing.id); close(); window.UI.toast('Slot dihapus'); window.APP.render();
          });
          el.querySelector('#save-sched').addEventListener('click', () => {
            const payload = {
              teacherId, day, period: +period,
              subjectId: el.querySelector('#s-subject').value,
              classId: el.querySelector('#s-class').value,
              room: el.querySelector('#s-room').value.trim() || 'R-1'
            };
            if (existing) DB().update('schedule', existing.id, payload); else DB().add('schedule', payload);
            close(); window.UI.toast('Jadwal disimpan'); window.APP.render();
          });
        }
      });
    }
  };

  /* ============================================================
     LAPORAN
     ============================================================ */
  const RepState = { preset: 'semua', classId: 'all', teacherId: 'all', start: '', end: '', page: 1, per: 10, q: '', sort: 'date', dir: 'desc' };

  const Reports = {
    reportsFor(state) {
      const { from, to } = DB().periodBounds(RepState.preset, RepState.start, RepState.end);
      const inPeriod = (r) => (!from || r.date >= from) && (!to || r.date <= to);

      if (state.user.role === 'GURU') {
        return DB().reportsForTeacher(state.user.id)
          .filter(inPeriod)
          .filter((r) => RepState.classId === 'all' || r.classId === RepState.classId);
      }
      if (state.user.role === 'SISWA') {
        return DB().data.reports
          .filter((r) => r.reporterId === state.user.id)
          .filter(inPeriod)
          .filter((r) => RepState.classId === 'all' || r.classId === RepState.classId);
      }
      return DB().filterReports(RepState);
    },
    /* cari di kolom teks + urutkan sesuai header yang diklik */
    olah(list) {
      let out = list;
      const q = RepState.q.trim().toLowerCase();
      if (q) {
        out = out.filter((r) => [
          U().fmtTanggal(r.date), kelasName(r.classId), mapelName(r.subjectId),
          guruName(r.teacherId), siswaName(r.reporterId), r.agenda, r.journal,
          String(r.attendance), r.arrival
        ].join(' ').toLowerCase().includes(q));
      }
      const banding = {
        date: (a, b) => a.date.localeCompare(b.date) || a.period - b.period,
        class: (a, b) => kelasName(a.classId).localeCompare(kelasName(b.classId)),
        subject: (a, b) => mapelName(a.subjectId).localeCompare(mapelName(b.subjectId)),
        teacher: (a, b) => guruName(a.teacherId).localeCompare(guruName(b.teacherId)),
        attendance: (a, b) => a.attendance - b.attendance,
        sia: (a, b) => (a.s + a.i + a.a) - (b.s + b.i + b.a)
      }[RepState.sort];
      if (banding) {
        const arah = RepState.dir === 'asc' ? 1 : -1;
        out = out.slice().sort((a, b) => banding(a, b) * arah);
      }
      return out;
    },
    html(state) {
      const list = this.olah(this.reportsFor(state));
      const pages = Math.max(1, Math.ceil(list.length / RepState.per));
      if (RepState.page > pages) RepState.page = pages;
      const slice = list.slice((RepState.page - 1) * RepState.per, RepState.page * RepState.per);

      const guruFilter = state.user.role === 'ADMIN' || state.user.role === 'WAKA';
      const kelasFilter = state.user.role !== 'GURU';

      return `<div class="stack">
        <div class="page-head">
          <div><h1>Konsol Laporan</h1><p>Filter, analisa, dan ekspor seluruh laporan KBM.</p></div>
          <div class="row">
            <button class="btn" id="exp-xlsx">${icon('download')} Excel</button>
            <button class="btn btn-primary" id="exp-pdf">${icon('file')} PDF</button>
          </div>
        </div>

        <div class="card card-pad">
          <div class="pills">
            ${[['semua', 'Semua'], ['hari', 'Hari Ini'], ['minggu', 'Minggu Ini'], ['bulan', 'Bulan Ini'], ['custom', 'Custom']].map(([k, v]) =>
              `<button class="pill ${RepState.preset === k ? 'active' : ''}" data-preset="${k}">${v}</button>`).join('')}
          </div>
          <div class="row" style="margin-top:12px">
            ${kelasFilter ? `<select class="input" id="f-class" style="width:auto"><option value="all">Semua Kelas</option>
              ${DB().data.classes.map((c) => `<option value="${c.id}" ${RepState.classId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : ''}
            ${guruFilter ? `<select class="input" id="f-teacher" style="width:auto"><option value="all">Semua Guru</option>
              ${DB().data.users.filter((u) => u.role === 'GURU').map((g) => `<option value="${g.id}" ${RepState.teacherId === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>` : ''}
            ${RepState.preset === 'custom' ? `<input class="input" type="date" id="f-start" value="${RepState.start}" style="width:auto">
              <span class="small muted">s/d</span><input class="input" type="date" id="f-end" value="${RepState.end}" style="width:auto">` : ''}
            <button class="btn btn-sm" id="apply-filter">Terapkan</button>
            <span class="small muted">${list.length} laporan</span>
          </div>
          <div class="row" style="margin-top:12px">
            <input class="input" id="q-rep" placeholder="Cari materi, guru, kelas, siswa, catatan..." value="${esc(RepState.q)}" style="max-width:420px">
            ${RepState.q ? `<button class="btn btn-sm" id="q-clear">${icon('x')} Bersihkan</button>` : ''}
            <span class="tiny muted">Klik judul kolom untuk mengurutkan.</span>
          </div>
        </div>

        <div class="grid grid-3">
          <div class="card"><div class="card-head"><h3>Distribusi Kehadiran Guru</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-dist"></canvas></div></div></div>
          <div class="card"><div class="card-head"><h3>Total Ketidakhadiran Siswa</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-abs"></canvas></div></div></div>
          <div class="card"><div class="card-head"><h3>Tren Volume Laporan</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-trend"></canvas></div></div></div>
        </div>

        <div class="tiny muted">Keterangan: <b>S</b> = Sakit · <b>I</b> = Izin · <b>A</b> = Alpha</div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr>${this.th('date', 'Waktu & Kelas')}${this.th('subject', 'Mapel & Guru')}${this.th('attendance', 'Status & Jam')}<th>Materi</th>${this.th('sia', 'S/I/A')}${state.user.role === 'ADMIN' ? '<th style="text-align:right">Aksi</th>' : ''}</tr></thead>
            <tbody>${slice.map((r) => reportRow(r, state.user.role)).join('') || '<tr><td colspan="6"><div class="empty">Belum ada laporan pada filter ini.</div></td></tr>'}</tbody>
          </table>
        </div>

        <div class="spread">
          <div class="small muted">Menampilkan ${list.length ? (RepState.page - 1) * RepState.per + 1 : 0}–${Math.min(RepState.page * RepState.per, list.length)} dari ${list.length} data</div>
          <div class="row">
            <button class="btn btn-sm" data-rpage="prev" ${RepState.page <= 1 ? 'disabled' : ''}>‹</button>
            <span class="small muted mono">${RepState.page} / ${pages}</span>
            <button class="btn btn-sm" data-rpage="next" ${RepState.page >= pages ? 'disabled' : ''}>›</button>
            <select class="input" id="f-per" style="width:auto;padding:7px 30px 7px 10px">
              ${[10, 25, 50, 100].map((n) => `<option ${RepState.per === n ? 'selected' : ''} value="${n}">${n}/hal</option>`).join('')}
            </select>
          </div>
        </div>
      </div>`;
    },
    th(key, label) {
      const aktif = RepState.sort === key;
      const tanda = aktif ? (RepState.dir === 'asc' ? '▲' : '▼') : '↕';
      return `<th><button class="th-sort ${aktif ? 'active' : ''}" data-rsort="${key}">${label}<span class="sort-mark">${tanda}</span></button></th>`;
    },
    mount(state) {
      const app = document.getElementById('view');
      const list = this.olah(this.reportsFor(state));

      /* chart 1: distribusi kehadiran */
      const penuh = list.filter((r) => r.attendance >= 100).length;
      const sebagian = list.filter((r) => r.attendance > 0 && r.attendance < 100).length;
      const absen = list.filter((r) => r.attendance <= 0).length;
      window.UI.chart('ch-dist', {
        type: 'doughnut',
        data: {
          labels: ['Hadir Penuh', 'Hadir Sebagian', 'Tidak Hadir'],
          datasets: [{ data: [penuh, sebagian, absen], backgroundColor: ['#10b981', '#f59e0b', '#ef4444'], borderWidth: 0, cutout: '62%' }]
        },
        options: { plugins: { legend: { display: true, position: 'bottom', labels: { color: document.documentElement.classList.contains('dark') ? '#94a3b8' : '#64748b', font: { size: 10 }, boxWidth: 9, boxHeight: 9, usePointStyle: true } } } }
      });

      /* chart 2: S/I/A */
      const tot = list.reduce((a, r) => ({ s: a.s + r.s, i: a.i + r.i, a: a.a + r.a }), { s: 0, i: 0, a: 0 });
      window.UI.chart('ch-abs', {
        type: 'bar',
        data: { labels: ['Sakit', 'Izin', 'Alpha'], datasets: [{ data: [tot.s, tot.i, tot.a], backgroundColor: ['#f59e0b', '#3b82f6', '#ef4444'], borderRadius: 8, maxBarThickness: 40 }] }
      });

      /* chart 3: tren harian */
      const map = new Map();
      list.slice().reverse().forEach((r) => map.set(r.date, (map.get(r.date) || 0) + 1));
      const labels = [...map.keys()].slice(-14);
      window.UI.chart('ch-trend', {
        type: 'line',
        data: {
          labels: labels.map((d) => U().fmtTanggalPendek(d)),
          datasets: [{ data: labels.map((d) => map.get(d)), borderColor: '#7c3aed', backgroundColor: 'rgba(124,58,237,.14)', fill: true, tension: .35, pointRadius: 2, borderWidth: 2 }]
        }
      });

      /* filter */
      app.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
        RepState.preset = b.dataset.preset; RepState.page = 1; window.APP.render();
      }));

      const cari = app.querySelector('#q-rep');
      if (cari) {
        let tmr = null;
        cari.addEventListener('input', () => {
          RepState.q = cari.value; RepState.page = 1; Reports._refocus = true;
          clearTimeout(tmr); tmr = setTimeout(() => window.APP.render(), 180);
        });
        if (Reports._refocus) {
          Reports._refocus = false;
          cari.focus();
          try { cari.setSelectionRange(cari.value.length, cari.value.length); } catch (e) {}
        }
      }
      const bersih = app.querySelector('#q-clear');
      if (bersih) bersih.addEventListener('click', () => { RepState.q = ''; RepState.page = 1; window.APP.render(); });
      app.querySelectorAll('[data-rsort]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.rsort;
        if (RepState.sort === k) RepState.dir = RepState.dir === 'asc' ? 'desc' : 'asc';
        else { RepState.sort = k; RepState.dir = k === 'date' ? 'desc' : 'asc'; }
        RepState.page = 1; window.APP.render();
      }));
      const fc = app.querySelector('#f-class');
      if (fc) fc.addEventListener('change', (e) => { RepState.classId = e.target.value; RepState.page = 1; window.APP.render(); });
      const ft = app.querySelector('#f-teacher');
      if (ft) ft.addEventListener('change', (e) => { RepState.teacherId = e.target.value; RepState.page = 1; window.APP.render(); });
      const apply = app.querySelector('#apply-filter');
      if (apply) apply.addEventListener('click', () => {
        const s = app.querySelector('#f-start'), e = app.querySelector('#f-end');
        if (s) RepState.start = s.value;
        if (e) RepState.end = e.value;
        if (RepState.start && RepState.end && RepState.start > RepState.end) {
          const tmp = RepState.start; RepState.start = RepState.end; RepState.end = tmp;
          window.UI.toast('Rentang tanggal ditukar otomatis');
        }
        RepState.page = 1; window.APP.render();
      });
      app.querySelector('#f-per').addEventListener('change', (e) => { RepState.per = +e.target.value; RepState.page = 1; window.APP.render(); });
      app.querySelectorAll('[data-rpage]').forEach((b) => b.addEventListener('click', () => {
        RepState.page += b.dataset.rpage === 'next' ? 1 : -1; window.APP.render();
      }));

      /* hapus laporan */
      app.querySelectorAll('[data-del-report]').forEach((b) => b.addEventListener('click', () => {
        if (!window.UI.confirm('Hapus laporan ini?')) return;
        DB().remove('reports', b.dataset.delReport); window.UI.toast('Laporan dihapus'); window.APP.render();
      }));

      /* ekspor */
      app.querySelector('#exp-xlsx').addEventListener('click', () => {
        window.EX.excel({ reports: list, meta: { ...RepState, jumlah: list.length } });
        window.UI.toast('File Excel diunduh');
      });
      app.querySelector('#exp-pdf').addEventListener('click', () => {
        window.EX.pdf({ reports: list, meta: { ...RepState, jumlah: list.length } });
        window.UI.toast('File PDF diunduh');
      });
    },
    list(state) { return this.reportsFor(state); }
  };

  /* ============================================================
     JURNAL KELAS
     ============================================================ */
  const JurState = { classId: 'c1', preset: 'semua', page: 1, per: 25 };

  const Jurnal = {
    html(state) {
      const list = DB().data.reports.filter((r) => (JurState.classId === 'all' || r.classId === JurState.classId));
      const tot = list.reduce((a, r) => ({ s: a.s + r.s, i: a.i + r.i, a: a.a + r.a }), { s: 0, i: 0, a: 0 });
      const pages = Math.max(1, Math.ceil(list.length / JurState.per));
      if (JurState.page > pages) JurState.page = pages;
      const mulai = (JurState.page - 1) * JurState.per;
      const rows = list.slice(mulai, mulai + JurState.per).map((r) => `<tr>
        <td><div class="cell-main">${esc(U().fmtTanggal(r.date))}</div><div class="cell-sub">${esc(guruName(r.teacherId))} · ${esc(mapelName(r.subjectId))}</div></td>
        <td class="small">${esc(r.agenda)}</td>
        <td><span class="sia"><span class="s">S ${r.s}</span><span class="i">I ${r.i}</span><span class="a">A ${r.a}</span></span></td>
        <td class="small">${esc(r.journal)}<div class="cell-sub">Pelapor: ${esc(siswaName(r.reporterId))}</div></td>
      </tr>`).join('');

      const opsi = [{ id: 'all', name: 'Semua Kelas' }].concat(DB().data.classes.map((c) => ({ id: c.id, name: c.name })));
      return `<div class="stack">
        <div class="page-head"><div><h1>Jurnal Kelas & Rekapitulasi</h1><p>Pilih kelas untuk melihat rekap kehadiran siswa.</p></div>
          <div class="row"><button class="btn" id="jur-xlsx">${icon('download')} Excel</button>
          <button class="btn btn-primary" id="jur-pdf">${icon('file')} PDF</button></div></div>

        <div class="card card-pad"><div class="row">
          <select class="input" id="jur-class" style="width:auto">
            ${opsi.map((c) => `<option value="${c.id}" ${JurState.classId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
          <span class="badge info">${list.length} laporan</span>
        </div></div>

        <div class="grid grid-3">
          ${kpi(list.length, 'Total Laporan')}
          ${kpi(tot.s, 'Sakit')}
          ${kpi(tot.i, 'Izin')}
        </div>
        <div class="grid grid-3">
          ${kpi(tot.a, 'Alpha')}
          ${kpi(list.length ? Math.round(list.reduce((a, r) => a + r.attendance, 0) / list.length) + '%' : '0%', 'Rata-rata Kehadiran')}
          ${kpi(new Set(list.map((r) => r.reporterId).filter(Boolean)).size, 'Agen Pelapor')}
        </div>

        <div class="table-wrap"><table class="table">
          <thead><tr><th>Waktu & Guru</th><th>Materi</th><th>Statistik</th><th>Jurnal Kelas</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="4"><div class="empty">Belum ada jurnal untuk kelas ini.</div></td></tr>'}</tbody>
        </table></div>
        <div class="spread">
          <div class="small muted">Menampilkan ${list.length ? mulai + 1 : 0}–${Math.min(mulai + JurState.per, list.length)} dari ${list.length} jurnal</div>
          <div class="row">
            <button class="btn btn-sm" data-jpage="prev" ${JurState.page <= 1 ? 'disabled' : ''}>‹</button>
            <span class="small muted mono">${JurState.page} / ${pages}</span>
            <button class="btn btn-sm" data-jpage="next" ${JurState.page >= pages ? 'disabled' : ''}>›</button>
          </div>
        </div>
      </div>`;
    },
    mount(state) {
      const app = document.getElementById('view');
      app.querySelector('#jur-class').addEventListener('change', (e) => { JurState.classId = e.target.value; JurState.page = 1; window.APP.render(); });
      app.querySelectorAll('[data-jpage]').forEach((b) => b.addEventListener('click', () => {
        JurState.page += b.dataset.jpage === 'next' ? 1 : -1; window.APP.render();
      }));
      const list = DB().data.reports.filter((r) => (JurState.classId === 'all' || r.classId === JurState.classId));
      const kelas = JurState.classId === 'all' ? null : DB().kelas(JurState.classId);
      app.querySelector('#jur-xlsx').addEventListener('click', () => { window.EX.jurnalExcel({ kelas, reports: list }); window.UI.toast('Jurnal Excel diunduh'); });
      app.querySelector('#jur-pdf').addEventListener('click', () => { window.EX.jurnalPdf({ kelas, reports: list }); window.UI.toast('Jurnal PDF diunduh'); });
    }
  };

  /* ============================================================
     PENGATURAN
     ============================================================ */
  const Settings = {
    html(state) {
      const s = DB().data.settings;
      return `<div class="stack">
        <div class="page-head"><div><h1>Pengaturan Sekolah</h1><p>Kelola identitas sekolah, dokumen resmi, dan data master.</p></div></div>

        <div class="grid grid-2">
          <div class="card">
            <div class="card-head"><h3>Profil Sekolah</h3></div>
            <div class="card-body">
              <div class="field"><label class="label">Nama sekolah</label><input class="input" id="set-name" value="${esc(s.schoolName)}"></div>
              <div class="field"><label class="label">Alamat</label><textarea class="input" id="set-addr">${esc(s.address)}</textarea></div>
              <div class="inline-fields">
                <div class="field"><label class="label">Website</label><input class="input" id="set-web" value="${esc(s.website)}"></div>
                <div class="field"><label class="label">Email</label><input class="input" id="set-email" value="${esc(s.email)}"></div>
              </div>
              <div class="field"><label class="label">Kota (untuk tanda tangan)</label><input class="input" id="set-city" value="${esc(s.city)}"></div>
              <button class="btn btn-primary btn-block" id="save-profile">${icon('check')} Simpan Perubahan</button>
            </div>
          </div>

          <div class="card">
            <div class="card-head"><h3>KOP & Tanda Tangan</h3></div>
            <div class="card-body">
              <div class="field"><label class="label">KOP baris 1</label><input class="input" id="set-kop1" value="${esc(s.kop1)}"></div>
              <div class="field"><label class="label">KOP baris 2</label><input class="input" id="set-kop2" value="${esc(s.kop2)}"></div>
              <div class="inline-fields">
                <div class="field"><label class="label">Waka Kurikulum</label><input class="input" id="set-waka" value="${esc(s.wakaName)}"></div>
                <div class="field"><label class="label">NIP Waka</label><input class="input" id="set-wakanip" value="${esc(s.wakaNip)}"></div>
              </div>
              <div class="inline-fields">
                <div class="field"><label class="label">Kepala Sekolah</label><input class="input" id="set-head" value="${esc(s.headName)}"></div>
                <div class="field"><label class="label">NIP Kepsek</label><input class="input" id="set-headnip" value="${esc(s.headNip)}"></div>
              </div>
              <button class="btn btn-primary btn-block" id="save-kop">${icon('check')} Simpan Dokumen</button>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Pratinjau KOP Surat (A4)</h3><span class="badge">live</span></div>
          <div class="card-body">
            <div class="kop-preview" id="kop-preview">
              <div class="line">${esc(s.kop1)}</div>
              <div class="line">${esc(s.kop2)}</div>
              <div class="school">${esc(s.schoolName)}</div>
              <div class="addr">${esc(s.address)}</div>
              <div class="addr">${esc(s.website)} · ${esc(s.email)}</div>
              <hr>
              <div style="text-align:center;font-weight:700">LAPORAN KEGIATAN BELAJAR MENGAJAR</div>
              <div class="sign">
                <div><div>Waka Kurikulum</div><div class="space"></div><b>${esc(s.wakaName)}</b><div>NIP. ${esc(s.wakaNip)}</div></div>
                <div><div>${esc(s.city)}, ${esc(U().fmtTanggal(U().iso(new Date())))}</div><div>Kepala Sekolah</div><div class="space"></div><b>${esc(s.headName)}</b><div>NIP. ${esc(s.headNip)}</div></div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Backup & Restore</h3></div>
          <div class="card-body">
            <p class="small muted">Cadangkan seluruh data demo (JSON) atau pulihkan dari cadangan sebelumnya.</p>
            <div class="row" style="margin-top:10px">
              <button class="btn btn-sm" id="backup-json">${icon('download')} Unduh Backup JSON</button>
              <label class="btn btn-sm" style="margin:0">${icon('upload')} Unggah Backup JSON
                <input type="file" id="restore-file" accept="application/json" hidden>
              </label>
            </div>
          </div>
        </div>

        <div class="danger-zone">
          <h4>Zona Berbahaya</h4>
          <p class="small">Tindakan berikut tidak dapat dibatalkan. Data disimpan di browser ini (localStorage).</p>
          <label class="check"><input type="checkbox" id="rst-reports"> Hapus semua Laporan</label>
          <label class="check"><input type="checkbox" id="rst-users"> Hapus semua Pengguna non-Admin</label>
          <label class="check"><input type="checkbox" id="rst-settings"> Reset Pengaturan ke Default</label>
          <button class="btn btn-danger btn-sm" id="reset-data" style="margin-top:8px">${icon('alert')} Reset Data Terpilih</button>
          <button class="btn btn-sm" id="seed-ulang" style="margin-top:8px">${icon('arrow')} Muat Ulang Data Contoh</button>
        </div>
      </div>`;
    },
    mount(state) {
      const app = document.getElementById('view');
      const s = DB().data.settings;

      app.querySelector('#save-profile').addEventListener('click', () => {
        DB().data.settings = Object.assign(s, {
          schoolName: app.querySelector('#set-name').value.trim() || 'SMK NESABA',
          address: app.querySelector('#set-addr').value.trim(),
          website: app.querySelector('#set-web').value.trim(),
          email: app.querySelector('#set-email').value.trim(),
          city: app.querySelector('#set-city').value.trim()
        });
        DB().save(); window.UI.toast('Profil sekolah disimpan'); window.APP.render();
      });

      app.querySelector('#save-kop').addEventListener('click', () => {
        DB().data.settings = Object.assign(s, {
          kop1: app.querySelector('#set-kop1').value.trim(),
          kop2: app.querySelector('#set-kop2').value.trim(),
          wakaName: app.querySelector('#set-waka').value.trim(),
          wakaNip: app.querySelector('#set-wakanip').value.trim(),
          headName: app.querySelector('#set-head').value.trim(),
          headNip: app.querySelector('#set-headnip').value.trim()
        });
        DB().save(); window.UI.toast('Dokumen & KOP disimpan'); window.APP.render();
      });

      app.querySelector('#backup-json').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(DB().data, null, 1)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `backup-nesaba-${U().iso(new Date())}.json`;
        a.click(); URL.revokeObjectURL(a.href);
        window.UI.toast('Backup JSON diunduh');
      });

      app.querySelector('#restore-file').addEventListener('change', (e) => {
        const f = e.target.files[0]; if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            const aktif = window.APP.user;
            const adaAdmin = (parsed.users || []).some((u) => u.role === 'ADMIN');
            DB().replace(parsed, aktif && aktif.role === 'ADMIN' ? aktif : null);
            if (aktif) window.APP.user = DB().user(aktif.id) || window.APP.user;
            window.UI.toast(adaAdmin ? 'Backup dipulihkan' : 'Backup dipulihkan · akun admin dipulihkan otomatis');
            window.APP.render();
          } catch (err) { window.UI.toast('File backup tidak valid'); }
        };
        reader.readAsText(f);
      });

      app.querySelector('#reset-data').addEventListener('click', () => {
        const r = app.querySelector('#rst-reports').checked;
        const u = app.querySelector('#rst-users').checked;
        const st = app.querySelector('#rst-settings').checked;
        if (!r && !u && !st) return window.UI.toast('Pilih data yang ingin direset');
        if (!window.UI.confirm('Reset data terpilih? Tindakan ini tidak dapat dibatalkan.')) return;
        if (r) DB().data.reports = [];
        if (u) DB().data.users = DB().data.users.filter((x) => x.role === 'ADMIN');
        if (st) DB().data.settings = DB().seed().settings;
        DB().save(); window.UI.toast('Data direset'); window.APP.render();
      });

      app.querySelector('#seed-ulang').addEventListener('click', () => {
        if (!window.UI.confirm('Muat ulang seluruh data contoh (data saat ini hilang)?')) return;
        DB().reset(); window.UI.toast('Data contoh dimuat ulang'); window.APP.render();
      });
    }
  };

  /* ============================================================
     LAPOR (khusus siswa)
     ============================================================ */
  const Lapor = {
    html(state) {
      const mine = DB().data.reports.filter((r) => r.reporterId === state.user.id).slice(0, 10);
      const subjects = DB().data.subjects;
      return `<div class="stack">
        <div class="page-head"><div><h1>Lapor Aktivitas Kelas</h1><p>Laporkan KBM yang sedang berlangsung di kelas Anda.</p></div></div>
        <div class="card">
          <div class="card-head"><h3>Formulir Laporan</h3><span class="badge info">${esc(kelasName(state.user.classId))}</span></div>
          <div class="card-body">
            <div class="inline-fields">
              <div class="field"><label class="label">Mata pelajaran</label><select class="input" id="l-subject">${subjects.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></div>
              <div class="field"><label class="label">Jam pelajaran</label><select class="input" id="l-period">${U().PERIODE.map((p) => `<option value="${p.jam}">Jam ke-${p.jam} (${p.mulai}-${p.selesai})</option>`).join('')}</select></div>
            </div>
            <div class="inline-fields">
              <div class="field"><label class="label">Kehadiran guru (%)</label><select class="input" id="l-att"><option value="100">100 — Hadir penuh</option><option value="75">75 — Tercatat</option><option value="50">50 — Hadir sebentar</option><option value="25">25 — Sebentar sekali</option><option value="0">0 — Tidak hadir</option></select></div>
              <div class="field"><label class="label">Jam datang guru</label><input class="input" type="time" id="l-arrival" value="${U().PERIODE[0].mulai}"></div>
            </div>
            <div class="field"><label class="label">Materi / agenda</label><textarea class="input" id="l-agenda" placeholder="Apa yang dibahas di kelas?"></textarea></div>
            <div class="field"><label class="label">Catatan jurnal kelas</label><textarea class="input" id="l-journal" placeholder="Kondisi kelas, kendala, catatan lain"></textarea></div>
            <div class="inline-fields">
              <div class="field"><label class="label">Sakit</label><input class="input" type="number" min="0" value="0" id="l-s"></div>
              <div class="field"><label class="label">Izin</label><input class="input" type="number" min="0" value="0" id="l-i"></div>
            </div>
            <div class="field"><label class="label">Alpha</label><input class="input" type="number" min="0" value="0" id="l-a"></div>
            <button class="btn btn-primary btn-block" id="submit-lapor">${icon('check')} Kirim Laporan</button>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Riwayat Laporan Saya</h3></div>
          <div class="table-wrap"><table class="table">
            <thead><tr><th>Waktu</th><th>Mapel & Guru</th><th>Status</th></tr></thead>
            <tbody>${mine.map((r) => `<tr>
              <td><div class="cell-main">${esc(U().fmtTanggal(r.date))}</div><div class="cell-sub">${esc(window.UI.jamText(r.period))}</div></td>
              <td><div class="cell-main">${esc(mapelName(r.subjectId))}</div><div class="cell-sub">${esc(guruName(r.teacherId))}</div></td>
              <td>${statusBadge(r.attendance)}</td></tr>`).join('') || '<tr><td colspan="3"><div class="empty">Belum ada laporan.</div></td></tr>'}</tbody>
          </table></div>
        </div>
      </div>`;
    },
    mount(state) {
      const app = document.getElementById('view');
      app.querySelector('#submit-lapor').addEventListener('click', () => {
        const subjectId = app.querySelector('#l-subject').value;
        const subject = DB().subject(subjectId);
        const agenda = app.querySelector('#l-agenda').value.trim();
        const journal = app.querySelector('#l-journal').value.trim();
        if (!agenda) return window.UI.toast('Materi/agenda wajib diisi');
        /* S/I/A tidak boleh negatif dan dibatasi angka wajar */
        const hitung = (id) => Math.max(0, Math.min(99, Math.round(Number(app.querySelector(id).value) || 0)));
        DB().add('reports', {
          date: U().iso(new Date()),
          classId: state.user.classId,
          subjectId,
          teacherId: subject ? subject.teacherId : null,
          period: +app.querySelector('#l-period').value,
          attendance: +app.querySelector('#l-att').value,
          arrival: app.querySelector('#l-arrival').value || '07:00',
          agenda, journal: journal || '—',
          s: hitung('#l-s'),
          i: hitung('#l-i'),
          a: hitung('#l-a'),
          reporterId: state.user.id,
          createdAt: Date.now()
        });
        window.UI.toast('Laporan terkirim. Terima kasih!');
        window.APP.render();
      });
    }
  };

  /* ============================================================
     PROFIL (siswa)
     ============================================================ */
  const Profil = {
    html(state) {
      const u = state.user;
      const mine = DB().data.reports.filter((r) => r.reporterId === u.id).length;
      return `<div class="stack">
        <div class="page-head"><div><h1>Profil Saya</h1><p>Data akun demo — tidak disimpan di server.</p></div></div>
        <div class="card card-pad">
          <div class="user-cell">${window.UI.avatar(u.name)}
            <div><div class="cell-main" style="font-size:15px">${esc(u.name)}</div><div class="cell-sub">${esc(u.email)}</div></div>
          </div>
          <div class="grid grid-3" style="margin-top:16px">
            ${kpi(esc(kelasName(u.classId)), 'Kelas')}
            ${kpi(esc(u.nip || '-'), 'NISN')}
            ${kpi(mine, 'Laporan Terkirim')}
          </div>
        </div>
      </div>`;
    },
    mount() {}
  };

  window.VIEWS = { Dashboard, Users, Classes, Subjects, Schedule, Reports, Jurnal, Settings, Lapor, Profil };
})();
