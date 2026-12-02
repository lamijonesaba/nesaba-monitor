/* ============================================================
   app.js — sesi, shell, router, login
   ============================================================ */
(function () {
  'use strict';

  const SESSION_KEY = 'nesaba.session';
  const THEME_KEY = 'nesaba.theme';
  const UI = () => window.UI;

  const MENUS = {
    ADMIN: [
      ['dashboard', 'Dashboard', 'dash'], ['users', 'Users', 'users'], ['kelas', 'Kelas', 'classes'],
      ['mapel', 'Mapel', 'book'], ['jadwal', 'Jadwal', 'calendar'], ['laporan', 'Laporan', 'chart'],
      ['jurnal', 'Jurnal', 'journal'], ['pengaturan', 'Setting', 'settings']
    ],
    WAKA: [['dashboard', 'Dashboard', 'dash'], ['laporan', 'Laporan', 'chart'], ['jadwal', 'Jadwal', 'calendar'], ['jurnal', 'Jurnal', 'journal']],
    GURU: [['dashboard', 'Dashboard', 'dash'], ['laporan', 'Laporan', 'chart']],
    SISWA: [['dashboard', 'Dashboard', 'dash'], ['laporan', 'Laporan', 'chart'], ['lapor', 'Lapor', 'plus'], ['profil', 'Profil', 'users']]
  };

  const ROUTES = {
    dashboard: () => window.VIEWS.Dashboard,
    users: () => window.VIEWS.Users,
    kelas: () => window.VIEWS.Classes,
    mapel: () => window.VIEWS.Subjects,
    jadwal: () => window.VIEWS.Schedule,
    laporan: () => window.VIEWS.Reports,
    jurnal: () => window.VIEWS.Jurnal,
    pengaturan: () => window.VIEWS.Settings,
    lapor: () => window.VIEWS.Lapor,
    profil: () => window.VIEWS.Profil
  };

  const APP = {
    user: null,
    boot() {
      /* tema */
      const t = localStorage.getItem(THEME_KEY);
      if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
      }
      DB().load();
      DB().ensureAdmin(); // dataset tanpa ADMIN tidak boleh mengunci aplikasi
      const sid = localStorage.getItem(SESSION_KEY);
      this.user = sid ? DB().user(sid) : null;
      if (this.user && !this.user) this.user = null;
      window.addEventListener('hashchange', () => this.render());
      this.render();
    },
    login(identifier, password) {
      const id = String(identifier || '').trim().toLowerCase();
      const u = DB().data.users.find((x) => x.email.toLowerCase() === id || (x.code || '').toLowerCase() === id || x.name.toLowerCase() === id);
      if (!u) return { ok: false, msg: 'Akun tidak ditemukan. Coba salah satu akun demo di bawah.' };
      const ok = u.role === 'ADMIN' ? (password === '123' || password === 'demo1234') : password === (u.password || 'demo1234');
      if (!ok) return { ok: false, msg: 'Kata sandi salah.' };
      localStorage.setItem(SESSION_KEY, u.id);
      this.user = u;
      clearInterval(APP._clock);
      location.hash = '#/dashboard';
      this.render();
      return { ok: true };
    },
    logout() {
      localStorage.removeItem(SESSION_KEY);
      this.user = null;
      location.hash = '';
      this.render();
    },
    toggleTheme() {
      const dark = document.documentElement.classList.toggle('dark');
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
      this.render();
    },
    route() {
      const raw = (location.hash || '').replace(/^#\/?/, '');
      const [path, query] = raw.split('?');
      const route = path || 'dashboard';
      const params = {};
      (query || '').split('&').filter(Boolean).forEach((kv) => {
        const [k, v] = kv.split('=');
        params[decodeURIComponent(k)] = decodeURIComponent(v || '');
      });
      return { route, params };
    },
    render() {
      UI().destroyCharts();
      if (this.user && !DB().user(this.user.id)) {
        /* akun dihapus / dataset dipulihkan tanpa user ini */
        this.user = null;
        localStorage.removeItem(SESSION_KEY);
      }
      if (!this.user) return this.renderLogin();
      const { route, params } = this.route();
      const menus = MENUS[this.user.role] || MENUS.ADMIN;
      const allowed = menus.map((m) => m[0]);
      let active = route;
      if (!allowed.includes(route)) {
        /* rute tidak dikenal / bukan hak peran ini → rapikan URL ke dashboard */
        active = 'dashboard';
        if (location.hash && location.hash !== '#/dashboard') history.replaceState(null, '', '#/dashboard');
      }
      const view = ROUTES[active] ? ROUTES[active]() : window.VIEWS.Dashboard;
      const html = view.html({ user: this.user, ...params });
      this.renderShell(html, active, menus);
      if (view.mount) view.mount({ user: this.user, ...params });
      if (active === 'users' && params.new) window.VIEWS.Users.form(null);
    },

    renderShell(html, active, menus) {
      const u = this.user;
      const s = DB().data.settings;
      const dark = document.documentElement.classList.contains('dark');
      const navLink = (m) => `<a class="nav-link ${active === m[0] ? 'active' : ''}" href="#/${m[0]}">${UI().icon(m[2])}<span>${m[1]}</span></a>`;
      const bnav = (m) => `<a class="bnav ${active === m[0] ? 'active' : ''}" href="#/${m[0]}">${UI().icon(m[2])}<span>${m[1]}</span></a>`;

      document.getElementById('app').innerHTML = `
      <div class="demo-banner">MODE DEMO — data contoh tersimpan di browser Anda (localStorage).</div>
      <div class="shell">
        <aside class="sidebar">
          <div class="brand">
            <img src="assets/img/logo.svg" alt="Logo ${UI().esc(s.schoolName)}">
            <div><b>${UI().esc(s.schoolName)}</b><small>Pusat Komando</small></div>
          </div>
          <nav class="nav">${menus.map(navLink).join('')}</nav>
          <div class="sidebar-foot">
            <div class="who">${UI().avatar(u.name)}<div style="min-width:0"><b>${UI().esc(u.name)}</b><small>${u.role}</small></div></div>
            <div class="row" style="margin-top:8px;gap:6px">
              <button class="icon-btn" id="theme-side" title="Mode gelap">${UI().icon(dark ? 'sun' : 'moon')}</button>
              <button class="icon-btn danger" id="logout-side" title="Keluar">${UI().icon('logout')}</button>
            </div>
          </div>
        </aside>

        <div style="flex:1;min-width:0;display:flex;flex-direction:column">
          <header class="topbar">
            <div class="left"><img src="assets/img/logo.svg" alt="Logo"><div><b>${UI().esc(s.schoolName)}</b><small>WakaMonitor</small></div></div>
            <div class="right">
              <button class="icon-btn" id="theme-top" title="Mode gelap">${UI().icon(dark ? 'sun' : 'moon')}</button>
              <button class="icon-btn danger" id="logout-top" title="Keluar">${UI().icon('logout')}</button>
              ${UI().avatar(u.name)}
            </div>
          </header>
          <main class="main" id="view">${html}
            <footer class="site-foot">WakaMonitor · ${UI().esc(s.schoolName)} · demo client-side, tanpa server. Data hanya ada di peramban ini.</footer>
          </main>
        </div>
      </div>
      <nav class="bottomnav">${menus.map(bnav).join('')}</nav>`;

      const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
      bind('theme-side', () => APP.toggleTheme());
      bind('theme-top', () => APP.toggleTheme());
      bind('logout-side', () => APP.logout());
      bind('logout-top', () => APP.logout());
    },

    renderLogin() {
      const s = DB().data.settings;
      const chips = [
        ['admin@demo.sch.id', '123', 'Admin', 'Kelola semua'],
        ['waka@demo.sch.id', 'demo1234', 'Waka', 'Pusat komando'],
        ['guru1@demo.sch.id', 'demo1234', 'Guru', 'Rekap mengajar'],
        ['siswa1@demo.sch.id', 'demo1234', 'Siswa', 'Petugas lapor']
      ];
      document.getElementById('app').innerHTML = `
      <div class="login-wrap">
        <div class="demo-banner">MODE DEMO — data contoh tersimpan di browser Anda. Jangan masukkan data asli.</div>
        <div class="login-hero"><div class="in">
          <img class="login-logo" src="assets/img/logo.svg" alt="Logo">
          <div class="login-school">${UI().esc(s.schoolName)}</div>
          <div class="login-tag">Sistem Informasi Monitoring KBM (Intelijen Kelas)</div>
          <div class="login-clock" id="login-clock">--:--:--</div>
          <div class="login-date" id="login-date">&nbsp;</div>
        </div></div>

        <div class="login-body">
          <div class="login-card">
            <h2>Masuk ke Akun</h2>
            <p class="sub">Silakan masuk untuk mengakses pusat komando.</p>
            <form id="login-form" autocomplete="on">
              <div class="field"><label class="label">Username / Email</label>
                <input class="input" id="login-id" name="identifier" placeholder="nama@smknesaba.sch.id" required></div>
              <div class="field"><label class="label">Kata Sandi</label>
                <input class="input" id="login-pass" name="password" type="password" placeholder="••••••••" required></div>
              <button class="btn btn-primary btn-block" type="submit">Masuk</button>
            </form>
            <div class="demo-chips-label">Coba dengan akun demo — klik untuk mengisi</div>
            <div class="chips">
              ${chips.map((c) => `<button class="chip" data-chip="${c[0]}|${c[1]}"><b>${c[2]}</b><span>${c[3]}</span></button>`).join('')}
            </div>
            <p class="login-note">Semua akun demo memakai kata sandi <b>demo1234</b> (admin: <b>123</b>).<br>Data disimpan lokal di localStorage — tidak ada yang dikirim ke server.</p>
          </div>
        </div>
      </div>`;

      const clock = document.getElementById('login-clock');
      const date = document.getElementById('login-date');
      const tick = () => {
        const now = new Date();
        if (clock) clock.textContent = now.toLocaleTimeString('id-ID');
        if (date) date.textContent = now.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      };
      tick();
      clearInterval(APP._clock);
      APP._clock = setInterval(tick, 1000);

      document.getElementById('login-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const res = APP.login(document.getElementById('login-id').value, document.getElementById('login-pass').value);
        if (!res.ok) UI().toast(res.msg);
      });
      document.querySelectorAll('[data-chip]').forEach((b) => b.addEventListener('click', () => {
        const [id, pass] = b.dataset.chip.split('|');
        document.getElementById('login-id').value = id;
        document.getElementById('login-pass').value = pass;
      }));
    }
  };

  window.APP = APP;
  document.addEventListener('DOMContentLoaded', () => APP.boot());
})();
