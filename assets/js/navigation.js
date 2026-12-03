(function () {
  const pages = {
    kasir: [
      { id: 'kasir-pos', label: 'Layar Transaksi (POS)', file: 'kasir-pos.html' },
      { id: 'kasir-stok', label: 'Cek Stok (Lihat Saja)', file: 'kasir-stok.html' }
    ],
    manager: [
      { id: 'dashboard', label: 'Operational Center & Persetujuan', file: 'dashboard.html' },
      { id: 'audit', label: 'Jejak Audit Aktivitas', file: 'audit.html' },
      { id: 'pengguna', label: 'Manajemen Pengguna & PIN', file: 'pengguna.html' }
    ]
  };

  function homePage(role) {
    const list = pages[role];
    if (!list || !list.length) return document.body.dataset.page === 'login' ? 'index.html' : '../index.html';
    return pageLink(list[0].file);
  }

  function pageLink(file) {
    return document.body.dataset.page === 'login' ? `pages/${file}` : file;
  }

  function navigate(file) {
    window.location.assign(file);
  }

  function renderNavigation(role, currentPage) {
    const nav = document.getElementById('rbac-nav');
    if (!nav) return;
    nav.innerHTML = pages[role].map((page) => {
      const active = page.id === currentPage;
      return `<a class="nav-btn" href="${pageLink(page.file)}"${active ? ' aria-current="page"' : ''}>${page.label}</a>`;
    }).join('');
  }

  function setLoginMode(mode) {
    const pinMode = mode === 'pin';
    const pinTab = document.getElementById('tab-pin');
    const emailTab = document.getElementById('tab-email');
    const pinForm = document.getElementById('form-pin');
    const emailForm = document.getElementById('form-email');
    if (!pinTab || !emailTab || !pinForm || !emailForm) return;
    document.getElementById('login-error').textContent = '';
    pinTab.classList.toggle('active', pinMode);
    emailTab.classList.toggle('active', !pinMode);
    pinTab.setAttribute('aria-selected', String(pinMode));
    emailTab.setAttribute('aria-selected', String(!pinMode));
    pinTab.tabIndex = pinMode ? 0 : -1;
    emailTab.tabIndex = pinMode ? -1 : 0;
    pinForm.classList.toggle('hidden', !pinMode);
    emailForm.classList.toggle('hidden', pinMode);
    pinForm.setAttribute('aria-hidden', String(!pinMode));
    emailForm.setAttribute('aria-hidden', String(pinMode));
    (pinMode ? document.getElementById('pin-1') : document.getElementById('login-email')).focus();
  }

  function init() {
    const currentPage = document.body.dataset.page;
    const app = window.App;
    if (!app) throw new Error('Modul aplikasi belum dimuat sebelum navigasi.');

    if (currentPage === 'login') {
      if (app.state.currentUser) {
        navigate(homePage(app.state.currentUser.role));
        return;
      }
      document.querySelectorAll('[data-login-mode]').forEach((tab) => {
        tab.addEventListener('click', () => setLoginMode(tab.dataset.loginMode));
        tab.addEventListener('keydown', (event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const nextMode = event.key === 'Home' || event.key === 'ArrowLeft'
            ? (tab.dataset.loginMode === 'email' || event.key === 'Home' ? 'pin' : 'email')
            : (tab.dataset.loginMode === 'pin' || event.key === 'End' ? 'email' : 'pin');
          setLoginMode(nextMode);
          document.querySelector(`[data-login-mode="${nextMode}"]`).focus();
        });
      });
      document.querySelectorAll('[data-quick-switch]').forEach((button) => {
        button.addEventListener('click', () => app.quickSwitch(button.dataset.quickSwitch));
      });
      document.querySelector('[data-unauthorized-test]').addEventListener('click', () => app.attemptUnauthorizedRoute());
      document.getElementById('form-pin').addEventListener('submit', app.handlePinLogin);
      document.getElementById('form-email').addEventListener('submit', app.handleEmailLogin);
      document.querySelector('[data-toggle-password]').addEventListener('click', app.togglePassword);
      document.querySelectorAll('.pin-box').forEach((box, index, inputs) => {
        box.addEventListener('input', () => {
          box.value = box.value.replace(/\D/g, '').slice(-1);
          if (box.value && index < inputs.length - 1) inputs[index + 1].focus();
        });
        box.addEventListener('keydown', (event) => {
          if (event.key === 'Backspace' && !box.value && index > 0) inputs[index - 1].focus();
        });
      });
      return;
    }

    const user = app.state.currentUser;
    const requiredRole = document.body.dataset.requiredRole;
    if (!user) {
      navigate('../index.html');
      return;
    }
    if (user.role !== requiredRole || !pages[user.role]) {
      window.alert(`AKSES DITOLAK (RBAC Guard): Peran "${user.role.toUpperCase()}" tidak memiliki hak membuka halaman ini.`);
      navigate(homePage(user.role));
      return;
    }

    const badge = document.getElementById('header-role-badge');
    badge.textContent = user.role === 'kasir' ? 'PERAN: KASIR' : 'PERAN: MANAGER / OWNER TOKO';
    badge.classList.add(user.role === 'kasir' ? 'role-kasir' : 'role-manager');
    document.getElementById('header-user-name').textContent = `(${user.name})`;
    renderNavigation(user.role, currentPage);
    document.querySelector('[data-logout]').addEventListener('click', app.logout);
    app.renderPage(currentPage);
  }

  window.Navigation = { init, navigate, homePage, renderNavigation };
}());
