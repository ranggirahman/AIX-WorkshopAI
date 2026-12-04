(function () {
  const STORAGE_KEY = 'minimarket-rbac-prototype-v2';
  const defaultState = {
    currentUser: null,
    failedAttempts: 0,
    lockUntil: 0,
    omzetToday: 4850000,
    trxToday: 64,
    profitToday: 1120000,
    cart: [],
    discount: 0,
    pendingAction: null,
    products: [
      { code: 'BRG01', name: 'Beras Premium 5kg', hpp: 56000, price: 68000, stock: 18, exp: '2027-06-01' },
      { code: 'BRG02', name: 'Minyak Goreng 2L', hpp: 28500, price: 34000, stock: 6, exp: '2027-02-15' },
      { code: 'BRG03', name: 'Gula Pasir 1kg', hpp: 14000, price: 17500, stock: 25, exp: '2027-08-10' },
      { code: 'BRG04', name: 'Susu UHT Full Cream 1L', hpp: 14200, price: 18000, stock: 4, exp: '2026-12-20' },
      { code: 'BRG05', name: 'Mie Instan Goreng', hpp: 2600, price: 3500, stock: 80, exp: '2027-04-11' }
    ],
    users: [
      { id: 'U1', name: 'Budi Santoso', role: 'kasir', pin: '123456', active: true },
      { id: 'U2', name: 'Siti Aminah', role: 'kasir', pin: '654321', active: true },
      { id: 'U3', name: 'Andi Wijaya (Owner)', role: 'manager', email: 'manager@minimarket.id', pass: 'admin123', authPin: '999999', active: true }
    ],
    approvals: [
      { id: 'APR-01', time: '14:20', type: 'Selisih Stok Opname', actor: 'Budi Santoso', detail: 'BRG04 Susu UHT selisih -1 dus (kemasan penyok)', status: 'pending' }
    ],
    audits: [
      { time: '13:05', actor: 'Andi Wijaya', role: 'Manager/Owner', action: 'Ubah Harga Jual', reason: 'BRG01 Beras 5kg: Rp 66.000 -> Rp 68.000 (penyesuaian supplier)' },
      { time: '11:42', actor: 'Budi Santoso (Otorisasi: Andi Wijaya)', role: 'Kasir', action: 'Hapus Item Keranjang', reason: 'Pelanggan batal membeli Minyak Goreng 2L' }
    ]
  };

  function readState() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return structuredClone(defaultState);
      const parsed = JSON.parse(saved);
      if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.users) ||
          !Array.isArray(parsed.cart) || !Array.isArray(parsed.approvals) || !Array.isArray(parsed.audits)) {
        throw new Error('Struktur data prototipe tidak valid.');
      }
      return { ...structuredClone(defaultState), ...parsed };
    } catch (error) {
      console.error('Gagal memuat data prototipe dari penyimpanan lokal.', error);
      UIComponents.showToast('Data prototipe tidak dapat dibaca. Periksa penyimpanan browser; data demo baru digunakan untuk sesi ini.');
      return structuredClone(defaultState);
    }
  }

  const STATE = readState();
  let editingProductIndex = null;

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE));
    } catch (error) {
      console.error('Gagal menyimpan data prototipe ke penyimpanan lokal.', error);
      UIComponents.showToast('Perubahan tidak dapat disimpan di browser ini.');
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function formatRp(amount) {
    return 'Rp ' + amount.toLocaleString('id-ID');
  }

  function notify(message) {
    UIComponents.showToast(message);
  }

  function loginError(message) {
    const element = document.getElementById('login-error');
    if (element) element.textContent = message;
  }

  function checkLockout() {
    if (Date.now() < STATE.lockUntil) {
      const seconds = Math.ceil((STATE.lockUntil - Date.now()) / 1000);
      loginError(`Terlalu banyak percobaan gagal. Akun terkunci ${seconds} detik.`);
      return true;
    }
    return false;
  }

  function registerFailedAttempt() {
    STATE.failedAttempts += 1;
    if (STATE.failedAttempts >= 5) {
      STATE.lockUntil = Date.now() + 60000;
      STATE.failedAttempts = 0;
      loginError('5 kali gagal login. Tombol Masuk dinonaktifkan selama 60 detik.');
    } else {
      loginError(`Kredensial salah. Sisa percobaan: ${5 - STATE.failedAttempts} kali.`);
    }
    saveState();
  }

  function establishSession(user) {
    STATE.currentUser = { id: user.id, name: user.name, role: user.role };
    STATE.failedAttempts = 0;
    loginError('');
    saveState();
    Navigation.navigate(Navigation.homePage(user.role));
  }

  function handlePinLogin(event) {
    event.preventDefault();
    if (checkLockout()) return;
    const pin = Array.from(document.querySelectorAll('.pin-box')).map((box) => box.value).join('');
    if (!/^\d{6}$/.test(pin)) {
      loginError('PIN harus terdiri dari 6 digit angka.');
      return;
    }
    const user = STATE.users.find((candidate) => candidate.role === 'kasir' && candidate.pin === pin && candidate.active);
    if (!user) return registerFailedAttempt();
    establishSession(user);
  }

  function handleEmailLogin(event) {
    event.preventDefault();
    if (checkLockout()) return;
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const user = STATE.users.find((candidate) => candidate.role === 'manager' &&
      candidate.email === email && candidate.pass === password && candidate.active);
    if (!user) return registerFailedAttempt();
    establishSession(user);
  }

  function togglePassword(event) {
    const input = document.getElementById('login-password');
    const button = event.currentTarget;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    const label = show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi';
    button.setAttribute('aria-label', label);
    button.title = label;
    button.querySelector('use').setAttribute('href', `assets/feather-icons.svg#${show ? 'eye-off' : 'eye'}`);
  }

  function quickSwitch(role) {
    const user = STATE.users.find((candidate) => candidate.role === role && candidate.active);
    if (!user) {
      notify('Akun demo untuk peran tersebut tidak tersedia.');
      return;
    }
    establishSession(user);
    notify(`Quick-Switch Prototipe: Beralih ke peran ${role.toUpperCase()}`);
  }

  function logout() {
    STATE.currentUser = null;
    STATE.pendingAction = null;
    saveState();
    Navigation.navigate('../index.html');
  }

  function attemptUnauthorizedRoute() {
    if (!STATE.currentUser) {
      window.alert('Silakan login sebagai Kasir terlebih dahulu untuk menguji penolakan akses langsung (TC-02).');
      return;
    }
    const roleHome = Navigation.homePage(STATE.currentUser.role);
    if (STATE.currentUser.role !== 'manager') {
      window.alert(`AKSES DITOLAK (RBAC Guard): Peran "${STATE.currentUser.role.toUpperCase()}" tidak memiliki hak membuka halaman Manager. Anda akan dialihkan kembali ke halaman yang sah.`);
    }
    Navigation.navigate(roleHome);
  }

  function renderPage(page) {
    document.addEventListener('click', handleActionClick);
    if (page === 'kasir-pos') {
      renderCart();
      document.getElementById('barcode-input').addEventListener('keydown', handleBarcodeKey);
      document.querySelector('[data-add-product]').addEventListener('click', addProductFromInput);
      document.querySelectorAll('[data-add-code]').forEach((button) => {
        button.addEventListener('click', () => addToCart(button.dataset.addCode));
      });
      document.querySelector('[data-request-discount]').addEventListener('click', requestDiscountAuth);
      document.querySelector('[data-request-void]').addEventListener('click', requestVoidTransaction);
      document.querySelector('[data-complete-transaction]').addEventListener('click', completeTransaction);
      document.querySelector('[data-close-modal]').addEventListener('click', closeAuthModal);
      document.querySelector('[data-submit-auth]').addEventListener('click', submitManagerAuth);
      document.getElementById('pay-method').addEventListener('change', toggleCashCalc);
      document.getElementById('cash-received').addEventListener('input', calculateChange);
      toggleCashCalc();
      window.setTimeout(() => document.getElementById('barcode-input').focus(), 50);
    } else if (page === 'kasir-stok') {
      renderKasirStok();
    } else if (page === 'dashboard') {
      renderManagerDashboard();
      document.getElementById('edit-price-form').addEventListener('submit', submitPriceEdit);
      document.querySelector('[data-close-price-modal]').addEventListener('click', closePriceEditModal);
      document.getElementById('edit-price-value').addEventListener('input', () => {
        document.getElementById('edit-price-error').textContent = '';
        document.getElementById('edit-price-value').removeAttribute('aria-invalid');
      });
    } else if (page === 'audit') {
      renderAudit();
    } else if (page === 'pengguna') {
      renderUsers();
    }
  }

  function handleActionClick(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const index = Number(button.dataset.index);
    if (button.dataset.action === 'remove-item') requestDeleteItem(index);
    if (button.dataset.action === 'approve') decideApproval(index, true);
    if (button.dataset.action === 'reject') decideApproval(index, false);
    if (button.dataset.action === 'change-price') changePrice(index);
    if (button.dataset.action === 'reset-pin') resetKasirPin(index);
    if (button.dataset.action === 'reset-manager-pin') resetManagerPin(index);
  }

  function handleBarcodeKey(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      addProductFromInput();
    }
  }

  function addProductFromInput() {
    const input = document.getElementById('barcode-input');
    const code = input.value.trim().toUpperCase();
    if (!code) return;
    addToCart(code);
    input.value = '';
    input.focus();
  }

  function addToCart(code) {
    const product = STATE.products.find((item) => item.code === code);
    if (!product) {
      notify(`Kode barang "${code}" tidak ditemukan.`);
      return;
    }
    const existing = STATE.cart.find((item) => item.code === code);
    if (existing) existing.qty += 1;
    else STATE.cart.push({ code: product.code, name: product.name, price: product.price, hpp: product.hpp, qty: 1 });
    saveState();
    renderCart();
  }

  function renderCart() {
    const tbody = document.getElementById('cart-tbody');
    if (!tbody) return;
    if (STATE.cart.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6">Keranjang masih kosong.</td></tr>';
    } else {
      tbody.innerHTML = STATE.cart.map((item, index) => `
        <tr>
          <td><strong>${escapeHtml(item.code)}</strong></td>
          <td>${escapeHtml(item.name)}</td>
          <td>${formatRp(item.price)}</td>
          <td>${item.qty}</td>
          <td><strong>${formatRp(item.price * item.qty)}</strong></td>
          <td><button class="btn btn-danger btn-sm" type="button" data-action="remove-item" data-index="${index}">Hapus <svg class="action-icon" aria-hidden="true" focusable="false"><use href="../assets/feather-icons.svg#x"></use></svg></button></td>
        </tr>`).join('');
    }
    const quantity = STATE.cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = STATE.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    document.getElementById('pos-qty').textContent = quantity;
    document.getElementById('pos-subtotal').textContent = formatRp(subtotal);
    document.getElementById('pos-discount').textContent = '- ' + formatRp(STATE.discount);
    document.getElementById('pos-total').textContent = formatRp(Math.max(0, subtotal - STATE.discount));
    calculateChange();
  }

  function toggleCashCalc() {
    const cashBox = document.getElementById('cash-calc-box');
    if (cashBox) cashBox.classList.toggle('hidden', document.getElementById('pay-method').value !== 'tunai');
  }

  function calculateChange() {
    const receivedInput = document.getElementById('cash-received');
    if (!receivedInput) return;
    const subtotal = STATE.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const total = Math.max(0, subtotal - STATE.discount);
    const received = Number.parseInt(receivedInput.value || '0', 10);
    document.getElementById('cash-change').textContent = formatRp(Math.max(0, received - total));
  }

  function completeTransaction() {
    if (STATE.cart.length === 0) {
      notify('Keranjang kosong. Tambahkan barang terlebih dahulu.');
      return;
    }
    const subtotal = STATE.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const total = Math.max(0, subtotal - STATE.discount);
    const method = document.getElementById('pay-method').value;
    if (method === 'tunai') {
      const received = Number.parseInt(document.getElementById('cash-received').value || '0', 10);
      if (received < total) {
        notify('Uang tunai yang diterima kurang dari total bayar.');
        return;
      }
    }
    const totalHpp = STATE.cart.reduce((sum, item) => sum + item.hpp * item.qty, 0);
    STATE.cart.forEach((cartItem) => {
      const product = STATE.products.find((item) => item.code === cartItem.code);
      if (product) product.stock = Math.max(0, product.stock - cartItem.qty);
    });
    STATE.omzetToday += total;
    STATE.trxToday += 1;
    STATE.profitToday += total - totalHpp;
    STATE.cart = [];
    STATE.discount = 0;
    document.getElementById('cash-received').value = '';
    saveState();
    renderCart();
    document.getElementById('barcode-input').focus();
    notify('Transaksi berhasil diselesaikan!');
  }

  function requestDeleteItem(index) {
    const item = STATE.cart[index];
    if (!item) return;
    STATE.pendingAction = { type: 'delete_item', index, itemName: item.name };
    openAuthModal(
      'Otorisasi Hapus Item Keranjang',
      `Kasir meminta penghapusan "${item.name}" dari keranjang. Masukkan PIN Manager untuk menyetujui.`
    );
  }

  function requestDiscountAuth() {
    if (STATE.cart.length === 0) return notify('Keranjang masih kosong.');
    STATE.pendingAction = { type: 'discount' };
    openAuthModal(
      'Otorisasi Diskon Manual',
      'Masukkan nominal diskon (Rp) dan PIN Manager.',
      '<div class="form-group"><label for="modal-discount-val">Nominal Diskon (Rp)</label><input type="number" id="modal-discount-val" class="form-control" value="5000" min="0" step="1" required></div>'
    );
  }

  function requestVoidTransaction() {
    if (STATE.cart.length === 0) return notify('Tidak ada transaksi aktif di keranjang.');
    STATE.pendingAction = { type: 'void_queue' };
    openAuthModal(
      'Ajukan Pembatalan (Void) Transaksi ke Antrean',
      'Pengajuan akan masuk ke Antrean Persetujuan Manager.',
      '<div class="form-group"><label for="modal-void-reason">Alasan Pembatalan</label><input type="text" id="modal-void-reason" class="form-control" placeholder="Contoh: Salah input seluruh pesanan" required></div>'
    );
  }

  function openAuthModal(title, description, extraHtml = '') {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-desc').textContent = description;
    document.getElementById('modal-extra-fields').innerHTML = extraHtml;
    document.getElementById('manager-auth-pin').value = '';
    document.getElementById('modal-error').textContent = '';
    UIComponents.openDialog(document.getElementById('auth-modal'));
    document.querySelectorAll('#modal-extra-fields input').forEach((input) => {
      input.addEventListener('input', () => input.setCustomValidity(''));
    });
  }

  function closeAuthModal() {
    UIComponents.closeDialog(document.getElementById('auth-modal'));
    STATE.pendingAction = null;
  }

  function closeActiveModal() {
    const priceModal = document.getElementById('edit-price-modal');
    if (priceModal && !priceModal.classList.contains('hidden')) {
      closePriceEditModal();
      return;
    }
    closeAuthModal();
  }

  function submitManagerAuth() {
    const pin = document.getElementById('manager-auth-pin').value;
    const manager = STATE.users.find((user) => user.role === 'manager' && user.authPin === pin);
    const action = STATE.pendingAction;
    if (!action) return closeAuthModal();

    if (action.type === 'void_queue') {
      const reasonInput = document.getElementById('modal-void-reason');
      if (!reasonInput.value.trim()) {
        reasonInput.setCustomValidity('Masukkan alasan pembatalan.');
        reasonInput.reportValidity();
        return;
      }
      const reason = reasonInput.value.trim();
      const total = STATE.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
      STATE.approvals.unshift({
        id: 'APR-0' + (STATE.approvals.length + 1),
        time: new Date().toTimeString().slice(0, 5),
        type: 'Void Transaksi POS',
        actor: STATE.currentUser.name,
        detail: `Total ${formatRp(total)} — Alasan: ${reason}`,
        status: 'pending'
      });
      STATE.cart = [];
      STATE.discount = 0;
      saveState();
      renderCart();
      closeAuthModal();
      notify('Pengajuan Void terkirim ke Antrean Persetujuan Manager.');
      return;
    }

    if (!manager) {
      document.getElementById('modal-error').textContent = 'PIN Otorisasi Manager salah! Aksi ditolak.';
      return;
    }
    const now = new Date().toTimeString().slice(0, 5);
    if (action.type === 'delete_item') {
      STATE.cart.splice(action.index, 1);
      STATE.audits.unshift({
        time: now,
        actor: `${STATE.currentUser.name} (Otorisasi: ${manager.name})`,
        role: 'Kasir',
        action: 'Hapus Item Keranjang',
        reason: `Menghapus ${action.itemName} dengan PIN otorisasi langsung`
      });
      renderCart();
      notify(`Item "${action.itemName}" dihapus atas otorisasi ${manager.name}.`);
    } else if (action.type === 'discount') {
      const input = document.getElementById('modal-discount-val');
      const discount = Number.parseInt(input.value, 10);
      if (!Number.isSafeInteger(discount) || discount < 0) {
        input.setCustomValidity('Masukkan diskon berupa angka nol atau lebih.');
        input.reportValidity();
        return;
      }
      STATE.discount = discount;
      STATE.audits.unshift({
        time: now,
        actor: `${STATE.currentUser.name} (Otorisasi: ${manager.name})`,
        role: 'Kasir',
        action: 'Diskon Manual',
        reason: `Memberikan diskon sebesar ${formatRp(discount)}`
      });
      renderCart();
      notify(`Diskon ${formatRp(discount)} diterapkan atas otorisasi ${manager.name}.`);
    }
    saveState();
    closeAuthModal();
  }

  function renderKasirStok() {
    document.getElementById('kasir-stok-tbody').innerHTML = STATE.products.map((product) => `
      <tr>
        <td><strong>${escapeHtml(product.code)}</strong></td><td>${escapeHtml(product.name)}</td>
        <td>${formatRp(product.price)}</td><td>${product.stock} unit</td>
        <td>${product.stock <= 6 ? '<span class="badge badge-warn">Stok Menipis</span>' : '<span class="badge badge-ok">Tersedia</span>'}</td>
      </tr>`).join('');
  }

  function renderManagerDashboard() {
    document.getElementById('kpi-omzet').textContent = formatRp(STATE.omzetToday);
    document.getElementById('kpi-trx').textContent = STATE.trxToday;
    document.getElementById('kpi-avg').textContent = formatRp(Math.round(STATE.omzetToday / STATE.trxToday));
    document.getElementById('kpi-profit').textContent = formatRp(STATE.profitToday);
    const approvals = document.getElementById('approval-tbody');
    approvals.innerHTML = STATE.approvals.length ? STATE.approvals.map((item, index) => `
      <tr>
        <td>${escapeHtml(item.time)}</td><td><strong>${escapeHtml(item.type)}</strong></td>
        <td>${escapeHtml(item.actor)}</td><td>${escapeHtml(item.detail)}</td>
        <td><button class="btn btn-success btn-sm" type="button" data-action="approve" data-index="${index}">Setujui <svg class="action-icon" aria-hidden="true" focusable="false"><use href="../assets/feather-icons.svg#check"></use></svg></button>
        <button class="btn btn-danger btn-sm" type="button" data-action="reject" data-index="${index}">Tolak <svg class="action-icon" aria-hidden="true" focusable="false"><use href="../assets/feather-icons.svg#x"></use></svg></button></td>
      </tr>`).join('') : '<tr><td colspan="5">Tidak ada antrean menunggu persetujuan.</td></tr>';
    document.getElementById('manager-stok-tbody').innerHTML = STATE.products.map((product, index) => {
      const margin = Math.round(((product.price - product.hpp) / product.price) * 100);
      return `<tr>
        <td><strong>${escapeHtml(product.code)}</strong></td><td>${escapeHtml(product.name)}</td>
        <td>${formatRp(product.hpp)}</td><td><strong>${formatRp(product.price)}</strong></td>
        <td><span class="badge badge-ok">${margin}%</span></td>
        <td>${product.stock <= 6 ? `<span class="badge badge-danger">${product.stock} (Menipis)</span>` : product.stock}</td>
        <td>${escapeHtml(product.exp)}</td>
        <td><button class="btn btn-outline btn-sm" type="button" data-action="change-price" data-index="${index}">Ubah Harga <svg class="action-icon" aria-hidden="true" focusable="false"><use href="../assets/feather-icons.svg#edit-2"></use></svg></button></td>
      </tr>`;
    }).join('');
  }

  function decideApproval(index, approved) {
    const item = STATE.approvals[index];
    if (!item) return;
    STATE.approvals.splice(index, 1);
    STATE.audits.unshift({
      time: new Date().toTimeString().slice(0, 5),
      actor: STATE.currentUser.name,
      role: 'Manager/Owner',
      action: approved ? `Menyetujui ${item.type}` : `Menolak ${item.type}`,
      reason: `${item.detail} (Pengaju: ${item.actor})`
    });
    saveState();
    renderManagerDashboard();
    notify(`Pengajuan ${item.type} telah ${approved ? 'disetujui' : 'ditolak'} dan dicatat di audit.`);
  }

  function changePrice(index) {
    const product = STATE.products[index];
    if (!product) return;
    editingProductIndex = index;
    document.getElementById('edit-price-title').textContent = 'Ubah Harga Jual';
    document.getElementById('edit-price-desc').textContent = `${product.name} (${product.code}) — harga saat ini ${formatRp(product.price)}.`;
    document.getElementById('edit-price-value').value = String(product.price);
    document.getElementById('edit-price-error').textContent = '';
    document.getElementById('edit-price-value').removeAttribute('aria-invalid');
    UIComponents.openDialog(document.getElementById('edit-price-modal'));
    document.getElementById('edit-price-value').select();
  }

  function closePriceEditModal() {
    UIComponents.closeDialog(document.getElementById('edit-price-modal'));
    editingProductIndex = null;
  }

  function submitPriceEdit(event) {
    event.preventDefault();
    const value = document.getElementById('edit-price-value').value.trim();
    const newPrice = Number(value);
    const error = document.getElementById('edit-price-error');
    const input = document.getElementById('edit-price-value');
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(newPrice) || newPrice <= 0) {
      error.textContent = 'Harga tidak valid. Masukkan bilangan bulat lebih besar dari nol.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    const product = STATE.products[editingProductIndex];
    if (!product) {
      closePriceEditModal();
      throw new Error('Barang yang akan diubah harganya tidak ditemukan.');
    }
    const index = editingProductIndex;
    const oldPrice = product.price;
    product.price = newPrice;
    STATE.audits.unshift({
      time: new Date().toTimeString().slice(0, 5),
      actor: STATE.currentUser.name,
      role: 'Manager/Owner',
      action: 'Ubah Harga Jual',
      reason: `${product.code} (${product.name}): ${formatRp(oldPrice)} -> ${formatRp(newPrice)}`
    });
    saveState();
    closePriceEditModal();
    renderManagerDashboard();
    document.querySelector(`[data-action="change-price"][data-index="${index}"]`).focus();
    notify(`Harga ${product.name} diperbarui menjadi ${formatRp(newPrice)}.`);
  }

  function renderAudit() {
    document.getElementById('audit-tbody').innerHTML = STATE.audits.map((item) => `
      <tr><td>${escapeHtml(item.time)}</td><td><strong>${escapeHtml(item.actor)}</strong></td>
      <td>${escapeHtml(item.role)}</td><td>${escapeHtml(item.action)}</td><td>${escapeHtml(item.reason)}</td></tr>`).join('');
  }

  function renderUsers() {
    document.getElementById('users-tbody').innerHTML = STATE.users.map((user, index) => `
      <tr>
        <td><strong>${escapeHtml(user.name)}</strong></td>
        <td>${user.role === 'kasir' ? 'Kasir' : 'Manager / Owner Toko'}</td>
        <td>${user.role === 'kasir'
          ? `PIN: ${escapeHtml(user.pin)}`
          : `Email: ${escapeHtml(user.email)}<br>PIN Otorisasi: ${escapeHtml(user.authPin)}`}</td>
        <td><span class="badge badge-ok">${user.active ? 'Aktif' : 'Nonaktif'}</span></td>
        <td>${user.role === 'kasir'
          ? `<button class="btn btn-outline btn-sm" type="button" data-action="reset-pin" data-index="${index}">Reset PIN <svg class="action-icon" aria-hidden="true" focusable="false"><use href="../assets/feather-icons.svg#refresh-cw"></use></svg></button>`
          : `<button class="btn btn-outline btn-sm" type="button" data-action="reset-manager-pin" data-index="${index}">Reset PIN Otorisasi <svg class="action-icon" aria-hidden="true" focusable="false"><use href="../assets/feather-icons.svg#refresh-cw"></use></svg></button>`}</td>
      </tr>`).join('');
  }

  function resetManagerPin(index) {
    const user = STATE.users[index];
    if (!user || user.role !== 'manager') return;
    const newPin = window.prompt(`Masukkan PIN otorisasi 6 digit baru untuk ${user.name}:`, '999999');
    if (newPin === null) return;
    if (!/^\d{6}$/.test(newPin)) {
      window.alert('PIN harus terdiri dari 6 digit angka.');
      return;
    }
    user.authPin = newPin;
    STATE.audits.unshift({
      time: new Date().toTimeString().slice(0, 5),
      actor: STATE.currentUser.name,
      role: 'Manager/Owner',
      action: 'Reset PIN Otorisasi Manager',
      reason: `PIN otorisasi manager ${user.name} diperbarui`
    });
    saveState();
    renderUsers();
    notify(`PIN otorisasi untuk ${user.name} berhasil diperbarui.`);
  }

  function resetKasirPin(index) {
    const user = STATE.users[index];
    if (!user || user.role !== 'kasir') return;
    const newPin = window.prompt(`Masukkan PIN 6 digit baru untuk ${user.name}:`, '112233');
    if (newPin === null) return;
    if (!/^\d{6}$/.test(newPin)) {
      window.alert('PIN harus terdiri dari 6 digit angka.');
      return;
    }
    user.pin = newPin;
    STATE.audits.unshift({
      time: new Date().toTimeString().slice(0, 5),
      actor: STATE.currentUser.name,
      role: 'Manager/Owner',
      action: 'Reset PIN Kasir',
      reason: `Reset PIN untuk akun kasir ${user.name}`
    });
    saveState();
    renderUsers();
    notify(`PIN untuk ${user.name} berhasil diatur ulang.`);
  }

  window.App = {
    state: STATE,
    handlePinLogin,
    handleEmailLogin,
    togglePassword,
    quickSwitch,
    logout,
    attemptUnauthorizedRoute,
    renderPage,
    closeAuthModal,
    closeActiveModal
  };
  Navigation.init();
}());
