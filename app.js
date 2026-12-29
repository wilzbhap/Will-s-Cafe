(() => {
  'use strict';

  const STORAGE_KEY = 'wills_coffee_pos_state_v1';
  const IS_GAS = typeof window.google !== 'undefined' && window.google.script && window.google.script.run;

  const ROLE_PERMISSIONS = {
    Kasir: { void: false, refund: false, margin: false, po: false, menuEdit: false, users: false },
    Supervisor: { void: true, refund: true, margin: false, po: true, menuEdit: true, users: false },
    Owner: { void: true, refund: true, margin: true, po: true, menuEdit: true, users: true }
  };

  function defaultDrinkModifiers() {
    return {
      size: [
        { label: 'Regular', delta: 0 },
        { label: 'Large', delta: 5000 }
      ],
      ice: ['Normal Ice', 'Less Ice', 'No Ice', 'Hot'],
      sugar: ['Normal Sugar', 'Less Sugar', 'Half Sugar', 'No Sugar'],
      addon: [
        { label: 'Extra Shot', delta: 5000 },
        { label: 'Oat Milk', delta: 6000 },
        { label: 'Caramel Drizzle', delta: 3000 }
      ]
    };
  }

  function defaultFoodModifiers() {
    return {
      size: [{ label: 'Single', delta: 0 }],
      ice: ['Hangat', 'Suhu Ruang'],
      sugar: ['Original'],
      addon: [
        { label: 'Butter Slice', delta: 4000 },
        { label: 'Honey Glaze', delta: 3000 }
      ]
    };
  }

  function createSeedState() {
    const now = new Date().toISOString();
    return {
      menu: [
        { id_menu: 'MN-001', sku: 'WC-ARN', nama: 'Aren Latte', kategori: 'Kopi', harga: 22000, hpp: 9500, stok: 48, status: 'Aktif', gambar: 'images/aren-latte.jpg', modifier: defaultDrinkModifiers(), populer: true, barcode: '8990001001' },
        { id_menu: 'MN-002', sku: 'WC-HZN', nama: 'Hazelnut Latte', kategori: 'Kopi', harga: 25000, hpp: 10500, stok: 42, status: 'Aktif', gambar: 'images/hazelnut-latte.jpg', modifier: defaultDrinkModifiers(), populer: true, barcode: '8990001002' },
        { id_menu: 'MN-003', sku: 'WC-BLK', nama: 'Black Americano', kategori: 'Kopi', harga: 18000, hpp: 6200, stok: 60, status: 'Aktif', gambar: 'images/black-coffee.jpg', modifier: defaultDrinkModifiers(), populer: true, barcode: '8990001003' },
        { id_menu: 'MN-004', sku: 'WC-VNL', nama: 'Vanilla Latte', kategori: 'Kopi', harga: 24000, hpp: 10200, stok: 40, status: 'Aktif', gambar: 'images/vanilla-latte.jpg', modifier: defaultDrinkModifiers(), populer: false, barcode: '8990001004' },
        { id_menu: 'MN-005', sku: 'WC-BTS', nama: 'Butterscotch Latte', kategori: 'Kopi', harga: 27000, hpp: 11800, stok: 28, status: 'Aktif', gambar: 'images/butterscotch-latte.jpg', modifier: defaultDrinkModifiers(), populer: true, barcode: '8990001005' },
        { id_menu: 'MN-006', sku: 'WC-THT', nama: 'Thai Tea', kategori: 'Non-Kopi', harga: 20000, hpp: 7800, stok: 44, status: 'Aktif', gambar: 'images/thai-tea.jpg', modifier: defaultDrinkModifiers(), populer: true, barcode: '8990001006' },
        { id_menu: 'MN-007', sku: 'WC-CHC', nama: 'Iced Chocolate', kategori: 'Non-Kopi', harga: 24000, hpp: 9600, stok: 35, status: 'Aktif', gambar: 'images/chocolate-iced.jpg', modifier: defaultDrinkModifiers(), populer: false, barcode: '8990001007' },
        { id_menu: 'MN-008', sku: 'WC-CRS', nama: 'Butter Croissant', kategori: 'Makanan', harga: 22000, hpp: 9000, stok: 18, status: 'Aktif', gambar: 'images/croissant.jpg', modifier: defaultFoodModifiers(), populer: true, barcode: '8990001008' }
      ],
      bahanBaku: [
        { id_bahan: 'BH-001', nama: 'Biji Kopi Arabica House Blend', satuan: 'gram', stok: 2400, stok_min: 600, harga_beli: 220, supplier: 'PT Nusantara Roastery', updated_at: now },
        { id_bahan: 'BH-002', nama: 'Susu Fresh Milk', satuan: 'ml', stok: 6500, stok_min: 2000, harga_beli: 24, supplier: 'CV Dairy Prima', updated_at: now },
        { id_bahan: 'BH-003', nama: 'Gula Aren Cair', satuan: 'ml', stok: 1200, stok_min: 400, harga_beli: 45, supplier: 'Koperasi Aren Lokal', updated_at: now },
        { id_bahan: 'BH-004', nama: 'Sirup Hazelnut', satuan: 'ml', stok: 260, stok_min: 300, harga_beli: 120, supplier: 'PT Flavor Jaya', updated_at: now },
        { id_bahan: 'BH-005', nama: 'Sirup Vanilla', satuan: 'ml', stok: 820, stok_min: 300, harga_beli: 115, supplier: 'PT Flavor Jaya', updated_at: now },
        { id_bahan: 'BH-006', nama: 'Sirup Butterscotch', satuan: 'ml', stok: 240, stok_min: 300, harga_beli: 125, supplier: 'PT Flavor Jaya', updated_at: now },
        { id_bahan: 'BH-007', nama: 'Bubuk Thai Tea & Cokelat', satuan: 'gram', stok: 950, stok_min: 300, harga_beli: 180, supplier: 'PT Teh Rempah', updated_at: now },
        { id_bahan: 'BH-008', nama: 'Cup PET 16oz + Lid', satuan: 'pcs', stok: 140, stok_min: 50, harga_beli: 950, supplier: 'CV Packindo', updated_at: now },
        { id_bahan: 'BH-009', nama: 'Butter Croissant Frozen', satuan: 'pcs', stok: 18, stok_min: 10, harga_beli: 8200, supplier: 'Bakery Sentral', updated_at: now }
      ],
      resepBOM: [
        { id_bom: 'BOM-001', id_menu: 'MN-001', id_bahan: 'BH-001', nama_bahan: 'Biji Kopi Arabica House Blend', qty_pakai: 18, satuan: 'gram' },
        { id_bom: 'BOM-002', id_menu: 'MN-001', id_bahan: 'BH-002', nama_bahan: 'Susu Fresh Milk', qty_pakai: 120, satuan: 'ml' },
        { id_bom: 'BOM-003', id_menu: 'MN-001', id_bahan: 'BH-003', nama_bahan: 'Gula Aren Cair', qty_pakai: 25, satuan: 'ml' },
        { id_bom: 'BOM-004', id_menu: 'MN-001', id_bahan: 'BH-008', nama_bahan: 'Cup PET 16oz + Lid', qty_pakai: 1, satuan: 'pcs' },
        { id_bom: 'BOM-005', id_menu: 'MN-002', id_bahan: 'BH-001', nama_bahan: 'Biji Kopi Arabica House Blend', qty_pakai: 18, satuan: 'gram' },
        { id_bom: 'BOM-006', id_menu: 'MN-002', id_bahan: 'BH-002', nama_bahan: 'Susu Fresh Milk', qty_pakai: 120, satuan: 'ml' },
        { id_bom: 'BOM-007', id_menu: 'MN-002', id_bahan: 'BH-004', nama_bahan: 'Sirup Hazelnut', qty_pakai: 20, satuan: 'ml' },
        { id_bom: 'BOM-008', id_menu: 'MN-002', id_bahan: 'BH-008', nama_bahan: 'Cup PET 16oz + Lid', qty_pakai: 1, satuan: 'pcs' },
        { id_bom: 'BOM-009', id_menu: 'MN-003', id_bahan: 'BH-001', nama_bahan: 'Biji Kopi Arabica House Blend', qty_pakai: 18, satuan: 'gram' },
        { id_bom: 'BOM-010', id_menu: 'MN-003', id_bahan: 'BH-008', nama_bahan: 'Cup PET 16oz + Lid', qty_pakai: 1, satuan: 'pcs' },
        { id_bom: 'BOM-011', id_menu: 'MN-004', id_bahan: 'BH-001', nama_bahan: 'Biji Kopi Arabica House Blend', qty_pakai: 18, satuan: 'gram' },
        { id_bom: 'BOM-012', id_menu: 'MN-004', id_bahan: 'BH-002', nama_bahan: 'Susu Fresh Milk', qty_pakai: 130, satuan: 'ml' },
        { id_bom: 'BOM-013', id_menu: 'MN-004', id_bahan: 'BH-005', nama_bahan: 'Sirup Vanilla', qty_pakai: 20, satuan: 'ml' },
        { id_bom: 'BOM-014', id_menu: 'MN-004', id_bahan: 'BH-008', nama_bahan: 'Cup PET 16oz + Lid', qty_pakai: 1, satuan: 'pcs' },
        { id_bom: 'BOM-015', id_menu: 'MN-005', id_bahan: 'BH-001', nama_bahan: 'Biji Kopi Arabica House Blend', qty_pakai: 18, satuan: 'gram' },
        { id_bom: 'BOM-016', id_menu: 'MN-005', id_bahan: 'BH-002', nama_bahan: 'Susu Fresh Milk', qty_pakai: 120, satuan: 'ml' },
        { id_bom: 'BOM-017', id_menu: 'MN-005', id_bahan: 'BH-006', nama_bahan: 'Sirup Butterscotch', qty_pakai: 20, satuan: 'ml' },
        { id_bom: 'BOM-018', id_menu: 'MN-005', id_bahan: 'BH-008', nama_bahan: 'Cup PET 16oz + Lid', qty_pakai: 1, satuan: 'pcs' },
        { id_bom: 'BOM-019', id_menu: 'MN-006', id_bahan: 'BH-007', nama_bahan: 'Bubuk Thai Tea & Cokelat', qty_pakai: 22, satuan: 'gram' },
        { id_bom: 'BOM-020', id_menu: 'MN-006', id_bahan: 'BH-002', nama_bahan: 'Susu Fresh Milk', qty_pakai: 140, satuan: 'ml' },
        { id_bom: 'BOM-021', id_menu: 'MN-006', id_bahan: 'BH-008', nama_bahan: 'Cup PET 16oz + Lid', qty_pakai: 1, satuan: 'pcs' },
        { id_bom: 'BOM-022', id_menu: 'MN-007', id_bahan: 'BH-007', nama_bahan: 'Bubuk Thai Tea & Cokelat', qty_pakai: 25, satuan: 'gram' },
        { id_bom: 'BOM-023', id_menu: 'MN-007', id_bahan: 'BH-002', nama_bahan: 'Susu Fresh Milk', qty_pakai: 140, satuan: 'ml' },
        { id_bom: 'BOM-024', id_menu: 'MN-007', id_bahan: 'BH-008', nama_bahan: 'Cup PET 16oz + Lid', qty_pakai: 1, satuan: 'pcs' },
        { id_bom: 'BOM-025', id_menu: 'MN-008', id_bahan: 'BH-009', nama_bahan: 'Butter Croissant Frozen', qty_pakai: 1, satuan: 'pcs' }
      ],
      purchaseOrder: [
        { id_po: 'PO-2026-001', tanggal: now, supplier: 'PT Flavor Jaya', id_bahan: 'BH-004', nama_bahan: 'Sirup Hazelnut', qty_order: 1000, satuan: 'ml', harga_satuan: 120, total_biaya: 120000, status: 'DIAJUKAN', dibuat_oleh: 'Supervisor Shift', diterima_pada: '' }
      ],
      pengguna: [
        { id_user: 'USR-001', nama: 'Kasir Utama', pin: '1111', role: 'Kasir', cabang: 'Kemang', aktif: true },
        { id_user: 'USR-002', nama: 'Supervisor Shift', pin: '2222', role: 'Supervisor', cabang: 'Kemang', aktif: true },
        { id_user: 'USR-003', nama: 'Owner Will', pin: '9999', role: 'Owner', cabang: 'Semua Cabang', aktif: true }
      ],
      shifts: [
        { id_shift: 'SHIFT-WC-001', kasir: 'Kasir Utama', role: 'Kasir', waktu_buka: now, waktu_tutup: '', modal_awal: 300000, total_tunai: 0, total_qris: 0, total_ewallet: 0, total_kartu: 0, total_omzet: 0, kas_aktual: 0, selisih: 0, status: 'OPEN', catatan: 'Shift pagi aktif' }
      ],
      transaksi: [],
      heldBills: [],
      currentUser: { id_user: 'USR-001', nama: 'Kasir Utama', role: 'Kasir', cabang: 'Kemang' },
      activeBillName: 'Bill Aktif #1'
    };
  }

  let state = loadState();
  let cart = [];
  let activeCategory = 'Semua';
  let searchQuery = '';
  let activeView = 'kasir';
  let activeReportPeriod = 'harian';
  let selectedPayMethod = 'Tunai';
  let lastReceiptTrx = null;
  let modState = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.menu) && parsed.menu.length) {
          return parsed;
        }
      }
    } catch (_) {}
    return createSeedState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function callBackend(action, payload) {
    if (!IS_GAS) return;
    window.google.script.run
      .withFailureHandler((err) => showToast('Gagal sinkron ke Sheets: ' + err.message))
      .apiCall(action, payload);
  }

  // Formatting helpers
  function fmtRp(n) {
    const val = Math.round(Number(n) || 0);
    return 'Rp ' + val.toLocaleString('id-ID');
  }

  function fmtPlain(n) {
    return (Math.round(Number(n) || 0)).toLocaleString('id-ID');
  }

  function fmtTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    return d.toLocaleString('id-ID', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });
  }

  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getActiveShift() {
    return state.shifts.find((s) => s.status === 'OPEN') || null;
  }

  function can(perm) {
    const p = ROLE_PERMISSIONS[state.currentUser.role] || ROLE_PERMISSIONS.Kasir;
    return Boolean(p[perm]);
  }

  function showToast(msg) {
    const region = document.getElementById('toastRegion');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    region.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  // Modal helpers
  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = false;
    const focusable = el.querySelector('input, button, select, textarea');
    if (focusable) setTimeout(() => focusable.focus(), 30);
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach((m) => { m.hidden = true; });
    closeNavDrawer();
    document.getElementById('cartPanel').classList.remove('open');
  }

  function openNavDrawer() {
    document.getElementById('navDrawer').hidden = false;
    document.getElementById('navDrawerBackdrop').hidden = false;
    document.getElementById('btnNavToggle').setAttribute('aria-expanded', 'true');
  }

  function closeNavDrawer() {
    document.getElementById('navDrawer').hidden = true;
    document.getElementById('navDrawerBackdrop').hidden = true;
    document.getElementById('btnNavToggle').setAttribute('aria-expanded', 'false');
  }

  function switchView(viewName) {
    activeView = viewName;
    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === 'view-' + viewName);
    });
    document.querySelectorAll('.tab-btn, .drawer-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    closeNavDrawer();
    if (viewName === 'riwayat') renderTransactions();
    if (viewName === 'stok') renderStockAll();
    if (viewName === 'laporan') renderReport();
    if (viewName === 'tim') renderTeamAndShift();
  }

  function updateHeader() {
    const user = state.currentUser;
    document.getElementById('activeRoleSub').textContent = `${user.nama} · ${user.cabang}`;
    document.getElementById('drawerUserLabel').textContent = `${user.nama} · Role: ${user.role}`;
    document.getElementById('syncStatusText').textContent = IS_GAS
      ? 'Mode: Terhubung ke Google Sheets'
      : 'Mode: Penyimpanan Lokal (Siap Apps Script)';

    const shift = getActiveShift();
    const pill = document.getElementById('btnShiftQuick');
    if (shift) {
      pill.classList.remove('closed');
      document.getElementById('shiftCodeLabel').textContent = shift.id_shift.replace('SHIFT-', 'SHIFT ');
      document.getElementById('shiftTotalLabel').textContent = fmtRp(shift.total_omzet);
    } else {
      pill.classList.add('closed');
      document.getElementById('shiftCodeLabel').textContent = 'SHIFT TUTUP';
      document.getElementById('shiftTotalLabel').textContent = 'Buka Shift';
    }

    const lowCount = state.bahanBaku.filter((b) => Number(b.stok) <= Number(b.stok_min)).length;
    const badge = document.getElementById('lowStockNavBadge');
    badge.hidden = lowCount === 0;
    badge.textContent = String(lowCount);
  }

  // ============ CATALOG & 3D TILT CARDS ============
  function renderCatalog() {
    const grid = document.getElementById('productGrid');
    const empty = document.getElementById('catalogEmptyState');
    const q = searchQuery.trim().toLowerCase();

    const filtered = state.menu.filter((m) => {
      const catOk =
        activeCategory === 'Semua' ||
        (activeCategory === 'Populer' ? Boolean(m.populer) : m.kategori === activeCategory);
      const qOk =
        !q ||
        m.nama.toLowerCase().includes(q) ||
        (m.sku || '').toLowerCase().includes(q) ||
        (m.barcode || '').toLowerCase().includes(q);
      return catOk && qOk && m.status !== 'Nonaktif';
    });

    if (!filtered.length) {
      grid.innerHTML = '';
      empty.hidden = false;
      return;
    }

    empty.hidden = true;
    grid.innerHTML = filtered.map((m) => {
      const stok = Number(m.stok || 0);
      const stokClass = stok <= 0 ? 'empty' : stok <= 10 ? 'low' : '';
      const stokLabel = stok <= 0 ? 'Habis' : `Stok: ${stok} pcs`;
      return `
        <article class="product-card ${stok <= 0 ? 'out-of-stock' : ''}" data-tilt-card data-id="${escHtml(m.id_menu)}">
          <button type="button" class="product-img-btn" data-quick-add="${escHtml(m.id_menu)}" ${stok <= 0 ? 'disabled' : ''} aria-label="Tambah ${escHtml(m.nama)} ke keranjang">
            <img src="${escHtml(m.gambar)}" alt="${escHtml(m.nama)}" width="300" height="300" loading="eager" />
          </button>
          <div class="product-info">
            <h3 class="product-name">${escHtml(m.nama)}</h3>
            <span class="product-price">${fmtPlain(m.harga)}</span>
          </div>
          <div class="product-footer">
            <span class="stock-pill ${stokClass}">${stokLabel}</span>
            <button type="button" class="add-circle-btn" data-open-mod="${escHtml(m.id_menu)}" ${stok <= 0 ? 'disabled' : ''} aria-label="Atur varian dan tambah ${escHtml(m.nama)}">+</button>
          </div>
        </article>
      `;
    }).join('');

    bindTiltAndImageReactions();
  }

  function bindTiltAndImageReactions() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('[data-tilt-card]').forEach((card) => {
      if (!prefersReduced) {
        card.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch') return;
          const rect = card.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width;
          const py = (e.clientY - rect.top) / rect.height;
          const rotY = (px - 0.5) * 14;
          const rotX = (0.5 - py) * 14;
          card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-3px)`;
          card.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
        });
        card.addEventListener('pointerleave', () => {
          card.style.transform = '';
        });
      }
    });

    document.querySelectorAll('[data-quick-add]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = btn.dataset.quickAdd;
        const menuItem = state.menu.find((m) => m.id_menu === id);
        if (!menuItem) return;

        // Visual ripple + spring bounce reaction on press
        const rect = btn.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.className = 'tap-ripple';
        ripple.style.left = `${(e.clientX ? e.clientX - rect.left : rect.width / 2)}px`;
        ripple.style.top = `${(e.clientY ? e.clientY - rect.top : rect.height / 2)}px`;
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 550);

        const flash = document.createElement('span');
        flash.className = 'added-flash';
        flash.textContent = '+1';
        btn.appendChild(flash);
        setTimeout(() => flash.remove(), 700);

        btn.classList.remove('is-bouncing');
        void btn.offsetWidth;
        btn.classList.add('is-bouncing');

        quickAddToCart(menuItem);
      });
    });

    document.querySelectorAll('[data-open-mod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const menuItem = state.menu.find((m) => m.id_menu === btn.dataset.openMod);
        if (menuItem) openModifierModal(menuItem);
      });
    });
  }

  function quickAddToCart(item) {
    const defaultSize = (item.modifier && item.modifier.size && item.modifier.size[0]) || { label: 'Regular', delta: 0 };
    const defaultIce = (item.modifier && item.modifier.ice && item.modifier.ice[0]) || 'Normal Ice';
    const key = `${item.id_menu}|${defaultSize.label}|${defaultIce}|Normal Sugar||`;
    const existing = cart.find((c) => c.key === key);
    if (existing) {
      if (existing.qty + 1 > item.stok) {
        showToast(`Stok ${item.nama} tersisa ${item.stok}.`);
        return;
      }
      existing.qty += 1;
    } else {
      cart.push({
        key,
        id_menu: item.id_menu,
        nama_menu: item.nama,
        gambar: item.gambar,
        harga_satuan: Number(item.harga),
        hpp: Number(item.hpp || 0),
        modifier_biaya: Number(defaultSize.delta || 0),
        varian: `${defaultSize.label} · ${defaultIce}`,
        catatan: '',
        qty: 1
      });
    }
    renderCart();
  }

  // ============ MODIFIER MODAL ============
  function openModifierModal(item, editIndex = -1) {
    const existing = editIndex >= 0 ? cart[editIndex] : null;
    const mod = item.modifier || defaultDrinkModifiers();
    modState = {
      item,
      editIndex,
      size: (mod.size && mod.size[0]) || { label: 'Regular', delta: 0 },
      ice: (mod.ice && mod.ice[0]) || 'Normal Ice',
      sugar: (mod.sugar && mod.sugar[0]) || 'Normal Sugar',
      addons: [],
      catatan: existing ? existing.catatan : '',
      qty: existing ? existing.qty : 1
    };

    document.getElementById('modImg').src = item.gambar;
    document.getElementById('modImg').alt = item.nama;
    document.getElementById('modifierTitle').textContent = item.nama;
    document.getElementById('modBasePrice').textContent = fmtRp(item.harga);
    renderModifierBody();
    openModal('modifierModal');
  }

  function renderModifierBody() {
    const { item, size, ice, sugar, addons, catatan, qty } = modState;
    const mod = item.modifier || defaultDrinkModifiers();

    const addonChips = (mod.addon || []).map((a) => {
      const active = addons.some((x) => x.label === a.label);
      return `<button type="button" class="mod-chip ${active ? 'active' : ''}" data-mod-addon="${escHtml(a.label)}">${escHtml(a.label)} (+${fmtPlain(a.delta)})</button>`;
    }).join('');

    document.getElementById('modifierBody').innerHTML = `
      <div class="mod-group">
        <h4>Ukuran / Porsi</h4>
        <div class="mod-options">
          ${(mod.size || []).map((s) => `<button type="button" class="mod-chip ${size.label === s.label ? 'active' : ''}" data-mod-size="${escHtml(s.label)}">${escHtml(s.label)} ${s.delta > 0 ? '(+' + fmtPlain(s.delta) + ')' : ''}</button>`).join('')}
        </div>
      </div>
      <div class="mod-group">
        <h4>Suhu / Es</h4>
        <div class="mod-options">
          ${(mod.ice || []).map((i) => `<button type="button" class="mod-chip ${ice === i ? 'active' : ''}" data-mod-ice="${escHtml(i)}">${escHtml(i)}</button>`).join('')}
        </div>
      </div>
      <div class="mod-group">
        <h4>Level Gula</h4>
        <div class="mod-options">
          ${(mod.sugar || []).map((sg) => `<button type="button" class="mod-chip ${sugar === sg ? 'active' : ''}" data-mod-sugar="${escHtml(sg)}">${escHtml(sg)}</button>`).join('')}
        </div>
      </div>
      ${addonChips ? `<div class="mod-group"><h4>Tambahan / Add-on</h4><div class="mod-options">${addonChips}</div></div>` : ''}
      <div class="form-group">
        <label for="modNoteInput">Catatan Barista</label>
        <input type="text" id="modNoteInput" class="input-control" placeholder="Contoh: pisah es, extra panas..." value="${escHtml(catatan)}" />
      </div>
    `;

    const modExtra = Number(size.delta || 0) + addons.reduce((s, a) => s + Number(a.delta || 0), 0);
    const total = (Number(item.harga) + modExtra) * qty;
    document.getElementById('modQtyVal').textContent = String(qty);
    document.getElementById('modTotalPreview').textContent = fmtRp(total);

    document.querySelectorAll('[data-mod-size]').forEach((b) => {
      b.onclick = () => {
        modState.size = mod.size.find((x) => x.label === b.dataset.modSize);
        renderModifierBody();
      };
    });
    document.querySelectorAll('[data-mod-ice]').forEach((b) => {
      b.onclick = () => { modState.ice = b.dataset.modIce; renderModifierBody(); };
    });
    document.querySelectorAll('[data-mod-sugar]').forEach((b) => {
      b.onclick = () => { modState.sugar = b.dataset.modSugar; renderModifierBody(); };
    });
    document.querySelectorAll('[data-mod-addon]').forEach((b) => {
      b.onclick = () => {
        const label = b.dataset.modAddon;
        const found = mod.addon.find((x) => x.label === label);
        const idx = modState.addons.findIndex((x) => x.label === label);
        if (idx >= 0) modState.addons.splice(idx, 1);
        else if (found) modState.addons.push(found);
        renderModifierBody();
      };
    });
    document.getElementById('modNoteInput').oninput = (e) => { modState.catatan = e.target.value; };
  }

  function saveModifierToCart() {
    if (!modState) return;
    const { item, size, ice, sugar, addons, catatan, qty, editIndex } = modState;
    const modExtra = Number(size.delta || 0) + addons.reduce((s, a) => s + Number(a.delta || 0), 0);
    const addonNames = addons.map((a) => a.label).join(', ');
    const varian = [size.label, ice, sugar !== 'Original' ? sugar : '', addonNames].filter(Boolean).join(' · ');
    const key = `${item.id_menu}|${varian}|${catatan}`;

    const entry = {
      key,
      id_menu: item.id_menu,
      nama_menu: item.nama,
      gambar: item.gambar,
      harga_satuan: Number(item.harga),
      hpp: Number(item.hpp || 0),
      modifier_biaya: modExtra,
      varian,
      catatan: catatan.trim(),
      qty
    };

    if (editIndex >= 0) {
      cart[editIndex] = entry;
    } else {
      const existing = cart.find((c) => c.key === key);
      if (existing) existing.qty += qty;
      else cart.push(entry);
    }

    closeModal('modifierModal');
    renderCart();
    showToast(`${item.nama} masuk keranjang.`);
  }

  // ============ CART RENDER & ACTIONS ============
  function getCartSubtotal() {
    return cart.reduce((sum, c) => sum + (c.harga_satuan + c.modifier_biaya) * c.qty, 0);
  }

  function getCartTotalQty() {
    return cart.reduce((sum, c) => sum + c.qty, 0);
  }

  function renderCart() {
    const list = document.getElementById('cartList');
    const empty = document.getElementById('cartEmpty');
    const qtyTotal = getCartTotalQty();
    const subtotal = getCartSubtotal();

    document.getElementById('cartItemCount').textContent = `${qtyTotal} item${qtyTotal === 1 ? '' : 's'}`;
    document.getElementById('cartSubtotal').textContent = fmtRp(subtotal);
    document.getElementById('cartTotal').textContent = fmtRp(subtotal);
    document.getElementById('btnCheckout').disabled = cart.length === 0;
    document.getElementById('fabCount').textContent = String(qtyTotal);
    document.getElementById('fabTotal').textContent = fmtRp(subtotal);
    document.getElementById('activeBillLabel').textContent = state.activeBillName || 'Bill Aktif #1';

    const holdBadge = document.getElementById('holdCountBadge');
    holdBadge.hidden = state.heldBills.length === 0;
    holdBadge.textContent = String(state.heldBills.length);

    if (!cart.length) {
      list.innerHTML = '';
      empty.hidden = false;
      return;
    }

    empty.hidden = true;
    list.innerHTML = cart.map((c, idx) => `
      <div class="cart-item">
        <img class="cart-item-img" src="${escHtml(c.gambar)}" alt="${escHtml(c.nama_menu)}" width="48" height="48" />
        <div class="cart-item-body">
          <div class="cart-item-name">${escHtml(c.nama_menu)}</div>
          <button type="button" class="cart-item-note-btn" data-edit-cart="${idx}">
            ${c.catatan ? escHtml(c.varian + ' · "' + c.catatan + '"') : escHtml(c.varian) + ' · + Catatan'}
          </button>
          <div class="cart-item-bottom">
            <span class="cart-item-price">${fmtPlain((c.harga_satuan + c.modifier_biaya) * c.qty)}</span>
            <div class="qty-stepper">
              <button type="button" data-cart-dec="${idx}" aria-label="Kurangi ${escHtml(c.nama_menu)}">−</button>
              <span>${c.qty}</span>
              <button type="button" data-cart-inc="${idx}" aria-label="Tambah ${escHtml(c.nama_menu)}">+</button>
            </div>
          </div>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('[data-cart-dec]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.cartDec);
        cart[i].qty -= 1;
        if (cart[i].qty <= 0) cart.splice(i, 1);
        renderCart();
      };
    });
    list.querySelectorAll('[data-cart-inc]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.cartInc);
        const menuItem = state.menu.find((m) => m.id_menu === cart[i].id_menu);
        if (menuItem && cart[i].qty + 1 > menuItem.stok) {
          showToast(`Stok ${menuItem.nama} tersisa ${menuItem.stok}.`);
          return;
        }
        cart[i].qty += 1;
        renderCart();
      };
    });
    list.querySelectorAll('[data-edit-cart]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.editCart);
        const menuItem = state.menu.find((m) => m.id_menu === cart[i].id_menu);
        if (menuItem) openModifierModal(menuItem, i);
      };
    });
  }

  // ============ SPLIT / MERGE / HOLD BILL ============
  function holdCurrentBill() {
    if (!cart.length) {
      showToast('Keranjang masih kosong.');
      return;
    }
    const id = 'BILL-' + (state.heldBills.length + 1) + '-' + Date.now().toString().slice(-3);
    state.heldBills.push({
      id,
      name: `Meja / Bill #${state.heldBills.length + 1}`,
      items: JSON.parse(JSON.stringify(cart)),
      savedAt: new Date().toISOString()
    });
    cart = [];
    state.activeBillName = 'Bill Aktif Baru';
    saveState();
    renderCart();
    showToast('Bill berhasil disimpan.');
  }

  function openBillModal(mode) {
    const title = document.getElementById('billModalTitle');
    const body = document.getElementById('billModalBody');

    if (mode === 'split') {
      if (!cart.length) {
        showToast('Tambahkan item dulu untuk Split Bill.');
        return;
      }
      title.textContent = 'Split Bill (Pisah Pesanan)';
      body.innerHTML = `
        <p class="helper-text">Centang item yang ingin dipindahkan ke bill baru tersimpan.</p>
        <div class="quick-roles">
          ${cart.map((c, i) => `
            <label class="checkbox-label">
              <input type="checkbox" class="split-check" value="${i}" />
              <span>${escHtml(c.nama_menu)} (${c.qty}x) · ${fmtRp((c.harga_satuan + c.modifier_biaya) * c.qty)}</span>
            </label>
          `).join('')}
        </div>
        <button type="button" class="btn-checkout" id="btnConfirmSplit">Pisahkan ke Bill Baru</button>
      `;
      document.getElementById('btnConfirmSplit').onclick = () => {
        const indices = Array.from(body.querySelectorAll('.split-check:checked')).map((el) => Number(el.value));
        if (!indices.length || indices.length === cart.length) {
          showToast('Pilih sebagian item untuk dipisah.');
          return;
        }
        const splitItems = [];
        const remainItems = [];
        cart.forEach((item, idx) => {
          if (indices.includes(idx)) splitItems.push(item);
          else remainItems.push(item);
        });
        state.heldBills.push({
          id: 'SPLIT-' + Date.now().toString().slice(-4),
          name: `Split Bill #${state.heldBills.length + 1}`,
          items: splitItems,
          savedAt: new Date().toISOString()
        });
        cart = remainItems;
        saveState();
        renderCart();
        closeModal('billModal');
        showToast('Item berhasil dipisahkan ke Split Bill.');
      };
    } else {
      title.textContent = mode === 'merge' ? 'Merge Bill (Gabung ke Keranjang)' : 'Bill Tersimpan';
      if (!state.heldBills.length) {
        body.innerHTML = '<p class="helper-text">Belum ada bill yang disimpan atau di-split.</p>';
      } else {
        body.innerHTML = state.heldBills.map((b, i) => {
          const sum = b.items.reduce((s, x) => s + (x.harga_satuan + x.modifier_biaya) * x.qty, 0);
          return `
            <div class="cart-item" style="grid-template-columns: 1fr auto;">
              <div>
                <div class="cart-item-name">${escHtml(b.name)}</div>
                <small class="helper-text">${b.items.length} baris · ${fmtRp(sum)}</small>
              </div>
              <div class="action-group">
                <button type="button" class="btn-table primary" data-load-bill="${i}">${mode === 'merge' ? 'Gabung' : 'Buka'}</button>
                <button type="button" class="btn-table danger" data-del-bill="${i}">Hapus</button>
              </div>
            </div>
          `;
        }).join('');

        body.querySelectorAll('[data-load-bill]').forEach((btn) => {
          btn.onclick = () => {
            const idx = Number(btn.dataset.loadBill);
            const bill = state.heldBills[idx];
            if (mode === 'merge') {
              bill.items.forEach((it) => {
                const ex = cart.find((c) => c.key === it.key);
                if (ex) ex.qty += it.qty;
                else cart.push(it);
              });
              showToast(`${bill.name} digabung ke keranjang.`);
            } else {
              cart = bill.items;
              state.activeBillName = bill.name;
              showToast(`${bill.name} dibuka.`);
            }
            state.heldBills.splice(idx, 1);
            saveState();
            renderCart();
            closeModal('billModal');
          };
        });
        body.querySelectorAll('[data-del-bill]').forEach((btn) => {
          btn.onclick = () => {
            state.heldBills.splice(Number(btn.dataset.delBill), 1);
            saveState();
            renderCart();
            openBillModal(mode);
          };
        });
      }
    }

    openModal('billModal');
  }

  // ============ CHECKOUT & QRIS DINAMIS ============
  function computeCheckoutTotals() {
    const subtotal = getCartSubtotal();
    const diskon = Math.min(subtotal, Math.max(0, Number(document.getElementById('discountInput').value || 0)));
    const afterDisc = subtotal - diskon;
    const pajak = document.getElementById('taxToggle').checked ? Math.round(afterDisc * 0.11) : 0;
    const total = afterDisc + pajak;
    return { subtotal, diskon, pajak, total };
  }

  function renderQrSvg(seedText) {
    const size = 21;
    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      hash ^= seedText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const isFinder = (r, c) =>
      (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
    const finderCell = (r, c) => {
      const lr = r < 7 ? r : r - (size - 7);
      const lc = c < 7 ? c : c - (size - 7);
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    };
    let rects = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let on = false;
        if (isFinder(r, c)) {
          on = finderCell(r, c);
        } else {
          hash ^= (r * 31 + c * 17);
          hash = Math.imul(hash, 16777619);
          on = (hash >>> 0) % 2 === 0;
        }
        if (on) rects += `<rect x="${c}" y="${r}" width="1" height="1" fill="#111827"/>`;
      }
    }
    return `<svg viewBox="0 0 ${size} ${size}" width="150" height="150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QRIS Dinamis">${rects}</svg>`;
  }

  function updateCheckoutUI() {
    const { subtotal, diskon, pajak, total } = computeCheckoutTotals();
    document.getElementById('chkSubtotal').textContent = fmtRp(subtotal);
    document.getElementById('chkDiskon').textContent = '-' + fmtRp(diskon);
    document.getElementById('chkPajak').textContent = fmtRp(pajak);
    document.getElementById('chkTotal').textContent = fmtRp(total);
    document.getElementById('qrisAmountLabel').textContent = fmtRp(total);

    document.getElementById('checkoutItemsSummary').innerHTML = cart.map((c) => `
      <div class="chk-line">
        <span>${c.qty}x ${escHtml(c.nama_menu)}</span>
        <strong>${fmtRp((c.harga_satuan + c.modifier_biaya) * c.qty)}</strong>
      </div>
    `).join('');

    const received = Number(document.getElementById('cashReceived').value || 0);
    const change = received - total;
    document.getElementById('cashChange').textContent = change >= 0 ? fmtRp(change) : 'Kurang ' + fmtRp(Math.abs(change));

    if (selectedPayMethod === 'QRIS') {
      document.getElementById('qrisSvgContainer').innerHTML = renderQrSvg(`WILLS-COFFEE|${total}|${cart.length}`);
    }
  }

  function openCheckoutModal() {
    if (!cart.length) return;
    const { total } = computeCheckoutTotals();
    document.getElementById('cashReceived').value = total;
    selectedPayMethod = 'Tunai';
    document.querySelectorAll('.pay-method').forEach((b) => b.classList.toggle('active', b.dataset.method === 'Tunai'));
    document.getElementById('cashSection').hidden = false;
    document.getElementById('qrisSection').hidden = true;
    document.getElementById('nonCashSection').hidden = true;
    updateCheckoutUI();
    openModal('checkoutModal');
  }

  function confirmPayment() {
    if (!cart.length) return;
    const { subtotal, diskon, pajak, total } = computeCheckoutTotals();
    const nominalBayar = selectedPayMethod === 'Tunai'
      ? Number(document.getElementById('cashReceived').value || 0)
      : total;

    if (selectedPayMethod === 'Tunai' && nominalBayar < total) {
      showToast('Nominal tunai kurang dari total tagihan.');
      return;
    }

    const activeShift = getActiveShift();
    const idTrx = 'TRX-' + Date.now();
    const noStruk = 'WC-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + String(state.transaksi.length + 1).padStart(3, '0');
    const trx = {
      id_transaksi: idTrx,
      no_struk: noStruk,
      tanggal: new Date().toISOString(),
      id_shift: activeShift ? activeShift.id_shift : 'NO-SHIFT',
      kasir: state.currentUser.nama,
      cabang: state.currentUser.cabang,
      pelanggan: document.getElementById('custName').value.trim() || 'Walk-in',
      no_wa: document.getElementById('custWa').value.trim(),
      subtotal,
      diskon,
      pajak,
      total,
      metode_bayar: selectedPayMethod,
      nominal_bayar: nominalBayar,
      kembalian: Math.max(0, nominalBayar - total),
      status: 'SELESAI',
      alasan_void: '',
      catatan: document.getElementById('refCodeInput').value.trim(),
      items: JSON.parse(JSON.stringify(cart))
    };

    // Deduct Menu Stock & BOM Bahan Baku
    trx.items.forEach((it) => {
      const m = state.menu.find((x) => x.id_menu === it.id_menu);
      if (m) m.stok = Math.max(0, Number(m.stok) - it.qty);

      state.resepBOM
        .filter((b) => b.id_menu === it.id_menu)
        .forEach((b) => {
          const bh = state.bahanBaku.find((x) => x.id_bahan === b.id_bahan);
          if (bh) {
            bh.stok = Math.max(0, Number(bh.stok) - Number(b.qty_pakai) * it.qty);
            bh.updated_at = trx.tanggal;
          }
        });
    });

    // Update active shift
    if (activeShift) {
      if (selectedPayMethod === 'Tunai') activeShift.total_tunai += total;
      else if (selectedPayMethod === 'QRIS') activeShift.total_qris += total;
      else if (selectedPayMethod === 'E-Wallet') activeShift.total_ewallet += total;
      else activeShift.total_kartu += total;
      activeShift.total_omzet += total;
    }

    state.transaksi.unshift(trx);
    cart = [];
    state.activeBillName = 'Bill Aktif #1';
    document.getElementById('custName').value = '';
    document.getElementById('custWa').value = '';
    document.getElementById('discountInput').value = '0';
    document.getElementById('refCodeInput').value = '';

    saveState();
    callBackend('checkout', trx);

    closeModal('checkoutModal');
    document.getElementById('cartPanel').classList.remove('open');
    renderCatalog();
    renderCart();
    updateHeader();
    showReceiptModal(trx);
    showToast(`Transaksi ${noStruk} berhasil!`);
  }

  // ============ RECEIPT & WHATSAPP ============
  function showReceiptModal(trx) {
    lastReceiptTrx = trx;
    const lines = (trx.items || []).map((it) => `
      <div>${escHtml(it.nama_menu)} (${it.qty}x)</div>
      <div class="receipt-line"><span>  ${escHtml(it.varian)}</span><span>${fmtPlain((it.harga_satuan + it.modifier_biaya) * it.qty)}</span></div>
    `).join('');

    document.getElementById('receiptPaper').innerHTML = `
      <div class="receipt-center">
        <strong>WILL'S COFFEE</strong><br/>
        Cabang ${escHtml(trx.cabang || 'Kemang')}<br/>
        No: ${escHtml(trx.no_struk)}<br/>
        ${fmtTime(trx.tanggal)}
      </div>
      <div class="receipt-hr"></div>
      <div class="receipt-line"><span>Kasir</span><span>${escHtml(trx.kasir)}</span></div>
      <div class="receipt-line"><span>Pelanggan</span><span>${escHtml(trx.pelanggan)}</span></div>
      <div class="receipt-line"><span>Status</span><span>${escHtml(trx.status)}</span></div>
      <div class="receipt-hr"></div>
      ${lines}
      <div class="receipt-hr"></div>
      <div class="receipt-line"><span>Subtotal</span><span>${fmtRp(trx.subtotal)}</span></div>
      <div class="receipt-line"><span>Diskon</span><span>-${fmtRp(trx.diskon)}</span></div>
      <div class="receipt-line"><span>Pajak</span><span>${fmtRp(trx.pajak)}</span></div>
      <div class="receipt-line"><strong>TOTAL</strong><strong>${fmtRp(trx.total)}</strong></div>
      <div class="receipt-line"><span>${escHtml(trx.metode_bayar)}</span><span>${fmtRp(trx.nominal_bayar)}</span></div>
      <div class="receipt-line"><span>Kembalian</span><span>${fmtRp(trx.kembalian)}</span></div>
      <div class="receipt-hr"></div>
      <div class="receipt-center">Terima kasih sudah berkunjung<br/>ke Will's Coffee!</div>
    `;
    openModal('receiptModal');
  }

  function sendInvoiceWhatsApp() {
    if (!lastReceiptTrx) return;
    const t = lastReceiptTrx;
    const phone = (t.no_wa || '').replace(/[^0-9]/g, '');
    const waNum = phone.startsWith('0') ? '62' + phone.slice(1) : phone;
    const itemsText = (t.items || [])
      .map((i) => `- ${i.qty}x ${i.nama_menu}: ${fmtRp((i.harga_satuan + i.modifier_biaya) * i.qty)}`)
      .join('\n');
    const msg = `Halo ${t.pelanggan}, terima kasih telah memesan di *Will's Coffee*!\n\nNo. Struk: ${t.no_struk}\n${itemsText}\n\n*Total: ${fmtRp(t.total)}*\nMetode: ${t.metode_bayar}\nStatus: ${t.status}`;
    const url = waNum
      ? `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // ============ VIEW 2: RIWAYAT TRANSAKSI ============
  function renderTransactions() {
    const tbody = document.getElementById('trxTableBody');
    const empty = document.getElementById('trxEmptyState');
    const filterStatus = document.getElementById('trxStatusFilter').value;
    const q = document.getElementById('trxSearchInput').value.trim().toLowerCase();

    const rows = state.transaksi.filter((t) => {
      const sOk = filterStatus === 'ALL' || t.status === filterStatus;
      const qOk = !q || t.no_struk.toLowerCase().includes(q) || t.pelanggan.toLowerCase().includes(q);
      return sOk && qOk;
    });

    if (!rows.length) {
      tbody.innerHTML = '';
      empty.hidden = false;
      return;
    }

    empty.hidden = true;
    tbody.innerHTML = rows.map((t) => {
      const badge = t.status === 'SELESAI' ? 'ok' : t.status === 'REFUND' ? 'warn' : 'bad';
      const canVoid = t.status === 'SELESAI' && can('void');
      return `
        <tr>
          <td><strong>${escHtml(t.no_struk)}</strong></td>
          <td>${fmtTime(t.tanggal)}</td>
          <td>${escHtml(t.pelanggan)}</td>
          <td>${escHtml(t.metode_bayar)}</td>
          <td class="tabular"><strong>${fmtRp(t.total)}</strong></td>
          <td><span class="status-badge ${badge}">${escHtml(t.status)}</span></td>
          <td>
            <div class="action-group">
              <button type="button" class="btn-table" data-view-trx="${escHtml(t.id_transaksi)}">Struk</button>
              ${canVoid ? `<button type="button" class="btn-table danger" data-void-trx="${escHtml(t.id_transaksi)}">Void</button>` : ''}
              ${canVoid ? `<button type="button" class="btn-table" data-refund-trx="${escHtml(t.id_transaksi)}">Refund</button>` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('[data-view-trx]').forEach((b) => {
      b.onclick = () => {
        const trx = state.transaksi.find((x) => x.id_transaksi === b.dataset.viewTrx);
        if (trx) showReceiptModal(trx);
      };
    });
    tbody.querySelectorAll('[data-void-trx]').forEach((b) => {
      b.onclick = () => promptVoidOrRefund(b.dataset.voidTrx, 'VOID');
    });
    tbody.querySelectorAll('[data-refund-trx]').forEach((b) => {
      b.onclick = () => promptVoidOrRefund(b.dataset.refundTrx, 'REFUND');
    });
  }

  function promptVoidOrRefund(idTrx, statusType) {
    if (!can('void')) {
      showToast('Akses ditolak: hanya Supervisor/Owner.');
      return;
    }
    openFormModal(
      `${statusType} Transaksi`,
      `<div class="form-group">
        <label for="fAlasan">Alasan ${statusType}</label>
        <input id="fAlasan" class="input-control" required placeholder="Contoh: Salah input varian / permintaan pelanggan" />
      </div>`,
      () => {
        const alasan = document.getElementById('fAlasan').value.trim();
        const trx = state.transaksi.find((x) => x.id_transaksi === idTrx);
        if (!trx) return;
        trx.status = statusType;
        trx.alasan_void = alasan;
        // Restore menu stock
        (trx.items || []).forEach((it) => {
          const m = state.menu.find((x) => x.id_menu === it.id_menu);
          if (m) m.stok = Number(m.stok) + it.qty;
        });
        saveState();
        callBackend(statusType === 'VOID' ? 'voidTransaksi' : 'refundTransaksi', {
          id_transaksi: idTrx, alasan, role: state.currentUser.role
        });
        renderTransactions();
        renderCatalog();
        showToast(`Transaksi ${trx.no_struk} ditandai ${statusType}.`);
      }
    );
  }

  // ============ VIEW 3: STOK, BOM, PO & MENU ============
  function renderStockAll() {
    const lowItems = state.bahanBaku.filter((b) => Number(b.stok) <= Number(b.stok_min));
    const banner = document.getElementById('lowStockBanner');
    if (lowItems.length) {
      banner.hidden = false;
      banner.textContent = `Peringatan stok menipis (${lowItems.length} bahan): ${lowItems.map((b) => b.nama).join(', ')}. Segera buat PO ke supplier.`;
    } else {
      banner.hidden = true;
    }

    // Bahan Baku
    document.getElementById('bahanTableBody').innerHTML = state.bahanBaku.map((b) => {
      const low = Number(b.stok) <= Number(b.stok_min);
      return `
        <tr>
          <td><strong>${escHtml(b.nama)}</strong></td>
          <td class="tabular">${fmtPlain(b.stok)} ${escHtml(b.satuan)}</td>
          <td class="tabular">${fmtPlain(b.stok_min)} ${escHtml(b.satuan)}</td>
          <td class="tabular">${fmtRp(b.harga_beli)}/${escHtml(b.satuan)}</td>
          <td>${escHtml(b.supplier)}</td>
          <td><span class="status-badge ${low ? 'warn' : 'ok'}">${low ? 'Menipis' : 'Aman'}</span></td>
          <td><button type="button" class="btn-table primary" data-quick-po="${escHtml(b.id_bahan)}">Buat PO</button></td>
        </tr>
      `;
    }).join('');

    document.querySelectorAll('[data-quick-po]').forEach((btn) => {
      btn.onclick = () => openCreatePOModal(btn.dataset.quickPo);
    });

    // BOM
    document.getElementById('bomTableBody').innerHTML = state.resepBOM.map((r) => {
      const menu = state.menu.find((m) => m.id_menu === r.id_menu);
      return `
        <tr>
          <td><strong>${escHtml(menu ? menu.nama : r.id_menu)}</strong></td>
          <td>${escHtml(r.nama_bahan)}</td>
          <td class="tabular">${fmtPlain(r.qty_pakai)} ${escHtml(r.satuan)}</td>
          <td><button type="button" class="btn-table danger" data-del-bom="${escHtml(r.id_bom)}">Hapus</button></td>
        </tr>
      `;
    }).join('');

    document.querySelectorAll('[data-del-bom]').forEach((btn) => {
      btn.onclick = () => {
        state.resepBOM = state.resepBOM.filter((x) => x.id_bom !== btn.dataset.delBom);
        saveState();
        renderStockAll();
      };
    });

    // PO
    document.getElementById('poTableBody').innerHTML = state.purchaseOrder.map((p) => `
      <tr>
        <td><strong>${escHtml(p.id_po)}</strong></td>
        <td>${escHtml(p.supplier)}</td>
        <td>${escHtml(p.nama_bahan)}</td>
        <td class="tabular">${fmtPlain(p.qty_order)} ${escHtml(p.satuan)}</td>
        <td class="tabular">${fmtRp(p.total_biaya)}</td>
        <td><span class="status-badge ${p.status === 'DITERIMA' ? 'ok' : 'warn'}">${escHtml(p.status)}</span></td>
        <td>
          ${p.status !== 'DITERIMA'
            ? `<button type="button" class="btn-table primary" data-recv-po="${escHtml(p.id_po)}">Terima Barang</button>`
            : '<span>Selesai</span>'}
        </td>
      </tr>
    `).join('');

    document.querySelectorAll('[data-recv-po]').forEach((btn) => {
      btn.onclick = () => {
        const po = state.purchaseOrder.find((x) => x.id_po === btn.dataset.recvPo);
        if (!po) return;
        po.status = 'DITERIMA';
        po.diterima_pada = new Date().toISOString();
        const bh = state.bahanBaku.find((x) => x.id_bahan === po.id_bahan);
        if (bh) bh.stok = Number(bh.stok) + Number(po.qty_order);
        saveState();
        callBackend('receivePO', { id_po: po.id_po });
        renderStockAll();
        updateHeader();
        showToast(`PO ${po.id_po} diterima. Stok ${po.nama_bahan} bertambah.`);
      };
    });

    // Menu manage
    const showMargin = can('margin');
    document.querySelectorAll('.owner-only-col').forEach((el) => { el.hidden = !showMargin; });
    document.getElementById('menuManageTableBody').innerHTML = state.menu.map((m) => {
      const margin = m.harga > 0 ? Math.round(((m.harga - m.hpp) / m.harga) * 100) : 0;
      return `
        <tr>
          <td>${escHtml(m.sku)}</td>
          <td><strong>${escHtml(m.nama)}</strong></td>
          <td>${escHtml(m.kategori)}</td>
          <td class="tabular">${fmtRp(m.harga)}</td>
          ${showMargin ? `<td class="tabular">${fmtRp(m.hpp)} (${margin}%)</td>` : ''}
          <td class="tabular">${m.stok} pcs</td>
          <td><button type="button" class="btn-table" data-restock-menu="${escHtml(m.id_menu)}">+10 Stok</button></td>
        </tr>
      `;
    }).join('');

    document.querySelectorAll('[data-restock-menu]').forEach((btn) => {
      btn.onclick = () => {
        const m = state.menu.find((x) => x.id_menu === btn.dataset.restockMenu);
        if (!m) return;
        m.stok = Number(m.stok) + 10;
        saveState();
        renderStockAll();
        renderCatalog();
        showToast(`Stok ${m.nama} ditambah 10.`);
      };
    });
  }

  function openCreatePOModal(presetIdBahan = '') {
    if (!can('po')) {
      showToast('Hanya Supervisor/Owner yang dapat membuat PO.');
      return;
    }
    const opts = state.bahanBaku.map((b) =>
      `<option value="${escHtml(b.id_bahan)}" ${b.id_bahan === presetIdBahan ? 'selected' : ''}>${escHtml(b.nama)} (stok ${b.stok} ${b.satuan})</option>`
    ).join('');
    openFormModal(
      'Buat Purchase Order (PO)',
      `<div class="form-group">
        <label for="fPoBahan">Pilih Bahan Baku</label>
        <select id="fPoBahan" class="input-control">${opts}</select>
      </div>
      <div class="form-group">
        <label for="fPoQty">Jumlah Order</label>
        <input id="fPoQty" type="number" min="1" value="500" class="input-control" required />
      </div>`,
      () => {
        const idBahan = document.getElementById('fPoBahan').value;
        const qty = Number(document.getElementById('fPoQty').value || 0);
        const bh = state.bahanBaku.find((x) => x.id_bahan === idBahan);
        if (!bh || qty <= 0) return;
        const po = {
          id_po: 'PO-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + String(state.purchaseOrder.length + 1).padStart(2, '0'),
          tanggal: new Date().toISOString(),
          supplier: bh.supplier,
          id_bahan: bh.id_bahan,
          nama_bahan: bh.nama,
          qty_order: qty,
          satuan: bh.satuan,
          harga_satuan: bh.harga_beli,
          total_biaya: qty * bh.harga_beli,
          status: 'DIAJUKAN',
          dibuat_oleh: state.currentUser.nama,
          diterima_pada: ''
        };
        state.purchaseOrder.unshift(po);
        saveState();
        callBackend('createPO', po);
        renderStockAll();
        showToast(`PO ${po.id_po} diajukan ke ${po.supplier}.`);
      }
    );
  }

  // ============ VIEW 4: LAPORAN & ANALITIK ============
  function renderReport() {
    const now = Date.now();
    const limitMs = activeReportPeriod === 'harian'
      ? 24 * 60 * 60 * 1000
      : activeReportPeriod === 'mingguan'
        ? 7 * 24 * 60 * 60 * 1000
        : 30 * 24 * 60 * 60 * 1000;

    const validTrx = state.transaksi.filter((t) => {
      if (t.status !== 'SELESAI') return false;
      return now - new Date(t.tanggal).getTime() <= limitMs;
    });

    const omzet = validTrx.reduce((s, t) => s + Number(t.total || 0), 0);
    const count = validTrx.length;
    const avg = count > 0 ? Math.round(omzet / count) : 0;

    let hppTotal = 0;
    const methodTotals = { Tunai: 0, QRIS: 0, 'E-Wallet': 0, 'Debit/Kredit': 0 };
    const productQty = {};

    validTrx.forEach((t) => {
      methodTotals[t.metode_bayar] = (methodTotals[t.metode_bayar] || 0) + Number(t.total || 0);
      (t.items || []).forEach((it) => {
        hppTotal += Number(it.hpp || 0) * it.qty;
        productQty[it.nama_menu] = (productQty[it.nama_menu] || 0) + it.qty;
      });
    });

    document.getElementById('repOmzet').textContent = fmtRp(omzet);
    document.getElementById('repCount').textContent = String(count);
    document.getElementById('repAvg').textContent = fmtRp(avg);
    document.getElementById('repMargin').textContent = can('margin')
      ? fmtRp(omzet - hppTotal)
      : 'Terkunci (Owner)';

    const maxMethod = Math.max(1, ...Object.values(methodTotals));
    document.getElementById('methodBars').innerHTML = Object.entries(methodTotals).map(([m, val]) => `
      <div class="bar-row">
        <div class="bar-meta"><span>${escHtml(m)}</span><span class="tabular">${fmtRp(val)}</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.round((val / maxMethod) * 100)}%"></div></div>
      </div>
    `).join('');

    const sortedProds = Object.entries(productQty).sort((a, b) => b[1] - a[1]).slice(0, 5);
    document.getElementById('topProductsList').innerHTML = sortedProds.length
      ? sortedProds.map(([name, q]) => `<div class="top-prod-row"><span>${escHtml(name)}</span><strong>${q} cup/pcs</strong></div>`).join('')
      : '<p class="helper-text">Belum ada data penjualan pada periode ini.</p>';

    document.getElementById('branchTableBody').innerHTML = `
      <tr>
        <td><strong>Cabang Kemang</strong></td>
        <td>${getActiveShift() ? escHtml(getActiveShift().id_shift) : 'Tutup'}</td>
        <td class="tabular">${count}</td>
        <td class="tabular"><strong>${fmtRp(omzet)}</strong></td>
      </tr>
    `;
  }

  // ============ VIEW 5: TIM, SHIFT & HAK AKSES ============
  function renderTeamAndShift() {
    const active = getActiveShift();
    const box = document.getElementById('shiftControlBox');

    if (active) {
      const expectedCash = Number(active.modal_awal) + Number(active.total_tunai);
      box.innerHTML = `
        <div class="summary-row"><span>ID Shift Aktif</span><strong>${escHtml(active.id_shift)}</strong></div>
        <div class="summary-row"><span>Kasir</span><strong>${escHtml(active.kasir)}</strong></div>
        <div class="summary-row"><span>Modal Awal</span><strong>${fmtRp(active.modal_awal)}</strong></div>
        <div class="summary-row"><span>Tunai Masuk</span><strong>${fmtRp(active.total_tunai)}</strong></div>
        <div class="summary-row"><span>QRIS / E-Wallet / Kartu</span><strong>${fmtRp(active.total_qris + active.total_ewallet + active.total_kartu)}</strong></div>
        <div class="summary-row total-row"><span>Ekspektasi Kas Laci</span><strong>${fmtRp(expectedCash)}</strong></div>
        <button type="button" class="btn-primary-sm" id="btnCloseShiftAction">Tutup Shift &amp; Rekonsiliasi</button>
      `;
      document.getElementById('btnCloseShiftAction').onclick = () => {
        openFormModal(
          'Tutup Shift & Rekonsiliasi',
          `<p class="helper-text">Ekspektasi kas di laci: <strong>${fmtRp(expectedCash)}</strong></p>
           <div class="form-group">
             <label for="fKasAktual">Uang Tunai Fisik di Laci (Rp)</label>
             <input id="fKasAktual" type="number" class="input-control input-lg" value="${expectedCash}" required />
           </div>`,
          () => {
            const aktual = Number(document.getElementById('fKasAktual').value || 0);
            active.kas_aktual = aktual;
            active.selisih = aktual - expectedCash;
            active.waktu_tutup = new Date().toISOString();
            active.status = 'CLOSED';
            saveState();
            callBackend('closeShift', { id_shift: active.id_shift, kas_aktual: aktual });
            updateHeader();
            renderTeamAndShift();
            showToast(`Shift ditutup. Selisih kas: ${fmtRp(active.selisih)}.`);
          }
        );
      };
    } else {
      box.innerHTML = `
        <p class="helper-text">Tidak ada shift yang sedang terbuka.</p>
        <button type="button" class="btn-primary-sm" id="btnOpenNewShift">Buka Shift Baru</button>
      `;
      document.getElementById('btnOpenNewShift').onclick = () => {
        openFormModal(
          'Buka Shift Baru',
          `<div class="form-group">
            <label for="fModalAwal">Modal Awal Laci (Rp)</label>
            <input id="fModalAwal" type="number" class="input-control input-lg" value="300000" required />
          </div>`,
          () => {
            const modal = Number(document.getElementById('fModalAwal').value || 0);
            const newShift = {
              id_shift: 'SHIFT-WC-' + String(state.shifts.length + 1).padStart(3, '0'),
              kasir: state.currentUser.nama,
              role: state.currentUser.role,
              waktu_buka: new Date().toISOString(),
              waktu_tutup: '',
              modal_awal: modal,
              total_tunai: 0, total_qris: 0, total_ewallet: 0, total_kartu: 0, total_omzet: 0,
              kas_aktual: 0, selisih: 0, status: 'OPEN', catatan: ''
            };
            state.shifts.unshift(newShift);
            saveState();
            callBackend('openShift', newShift);
            updateHeader();
            renderTeamAndShift();
            showToast(`${newShift.id_shift} berhasil dibuka.`);
          }
        );
      };
    }

    document.getElementById('shiftHistoryBody').innerHTML = state.shifts.map((s) => `
      <tr>
        <td><strong>${escHtml(s.id_shift)}</strong></td>
        <td>${escHtml(s.kasir)}</td>
        <td class="tabular">${fmtRp(s.total_omzet)}</td>
        <td class="tabular">${fmtRp(s.selisih)}</td>
        <td><span class="status-badge ${s.status === 'OPEN' ? 'ok' : 'warn'}">${escHtml(s.status)}</span></td>
      </tr>
    `).join('');

    document.getElementById('teamTableBody').innerHTML = state.pengguna.map((u) => {
      const izin = u.role === 'Owner' ? 'Penuh + Margin' : u.role === 'Supervisor' ? 'Void, Refund, PO' : 'Kasir Saja';
      return `
        <tr>
          <td><strong>${escHtml(u.nama)}</strong></td>
          <td><span class="status-badge ok">${escHtml(u.role)}</span></td>
          <td>${escHtml(u.cabang)}</td>
          <td>${izin}</td>
        </tr>
      `;
    }).join('');
  }

  // ============ GENERIC FORM MODAL ============
  let formSubmitHandler = null;
  function openFormModal(title, bodyHtml, onSubmit) {
    document.getElementById('formModalTitle').textContent = title;
    document.getElementById('formModalBody').innerHTML = bodyHtml;
    formSubmitHandler = onSubmit;
    openModal('formModal');
  }

  // ============ PIN MODAL ============
  function openPinModal() {
    document.getElementById('pinInput').value = '';
    document.getElementById('quickRolesContainer').innerHTML = state.pengguna.map((u) => `
      <button type="button" class="btn-outline-pill" data-quick-user="${escHtml(u.id_user)}">
        Masuk sebagai ${escHtml(u.nama)} (${escHtml(u.role)})
      </button>
    `).join('');
    document.querySelectorAll('[data-quick-user]').forEach((b) => {
      b.onclick = () => {
        const u = state.pengguna.find((x) => x.id_user === b.dataset.quickUser);
        if (u) applyUserLogin(u);
      };
    });
    openModal('pinModal');
  }

  function applyUserLogin(user) {
    state.currentUser = {
      id_user: user.id_user,
      nama: user.nama,
      role: user.role,
      cabang: user.cabang
    };
    saveState();
    updateHeader();
    closeModal('pinModal');
    if (activeView === 'riwayat') renderTransactions();
    if (activeView === 'stok') renderStockAll();
    if (activeView === 'laporan') renderReport();
    showToast(`Aktif sebagai ${user.nama} (${user.role}).`);
  }

  // ============ WIRE UP EVENTS ============
  function initEvents() {
    document.getElementById('btnNavToggle').onclick = openNavDrawer;
    document.getElementById('btnCloseNavDrawer').onclick = closeNavDrawer;
    document.getElementById('navDrawerBackdrop').onclick = closeNavDrawer;

    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    document.getElementById('brandHome').onclick = (e) => {
      e.preventDefault();
      switchView('kasir');
    };
    document.getElementById('btnReceiptQuick').onclick = () => switchView('riwayat');
    document.getElementById('btnShiftQuick').onclick = () => switchView('tim');
    document.getElementById('btnSwitchUser').onclick = openPinModal;
    document.getElementById('btnDrawerSwitchRole').onclick = () => {
      closeNavDrawer();
      openPinModal();
    };

    // Search
    const searchInput = document.getElementById('searchInput');
    const clearBtn = document.getElementById('btnClearSearch');
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      clearBtn.hidden = !searchQuery;
      renderCatalog();
    });
    clearBtn.onclick = () => {
      searchInput.value = '';
      searchQuery = '';
      clearBtn.hidden = true;
      renderCatalog();
      searchInput.focus();
    };
    document.getElementById('btnResetFilter').onclick = () => {
      searchInput.value = '';
      searchQuery = '';
      activeCategory = 'Semua';
      clearBtn.hidden = true;
      document.querySelectorAll('.cat-pill').forEach((p) => {
        const isAll = p.dataset.cat === 'Semua';
        p.classList.toggle('active', isAll);
        p.setAttribute('aria-selected', String(isAll));
      });
      renderCatalog();
    };

    // Category tabs
    document.querySelectorAll('.cat-pill').forEach((pill) => {
      pill.onclick = () => {
        activeCategory = pill.dataset.cat;
        document.querySelectorAll('.cat-pill').forEach((p) => {
          const active = p === pill;
          p.classList.toggle('active', active);
          p.setAttribute('aria-selected', String(active));
        });
        renderCatalog();
      };
    });

    // Cart controls
    document.getElementById('btnCheckout').onclick = openCheckoutModal;
    document.getElementById('btnClearCart').onclick = () => {
      cart = [];
      renderCart();
      showToast('Keranjang dikosongkan.');
    };
    document.getElementById('btnHoldBill').onclick = holdCurrentBill;
    document.getElementById('btnSplitBill').onclick = () => openBillModal('split');
    document.getElementById('btnMergeBill').onclick = () => openBillModal('merge');
    document.getElementById('btnHoldList').onclick = () => openBillModal('list');

    // Mobile cart drawer
    document.getElementById('mobileCartFab').onclick = () => {
      document.getElementById('cartPanel').classList.add('open');
    };
    document.getElementById('btnCloseMobileCart').onclick = () => {
      document.getElementById('cartPanel').classList.remove('open');
    };

    // Modifier modal controls
    document.getElementById('modQtyMinus').onclick = () => {
      if (modState && modState.qty > 1) { modState.qty -= 1; renderModifierBody(); }
    };
    document.getElementById('modQtyPlus').onclick = () => {
      if (modState) { modState.qty += 1; renderModifierBody(); }
    };
    document.getElementById('btnSaveModifier').onclick = saveModifierToCart;

    // Checkout controls
    document.getElementById('discountInput').addEventListener('input', updateCheckoutUI);
    document.getElementById('taxToggle').addEventListener('change', updateCheckoutUI);
    document.getElementById('cashReceived').addEventListener('input', updateCheckoutUI);

    document.querySelectorAll('.pay-method').forEach((btn) => {
      btn.onclick = () => {
        selectedPayMethod = btn.dataset.method;
        document.querySelectorAll('.pay-method').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('cashSection').hidden = selectedPayMethod !== 'Tunai';
        document.getElementById('qrisSection').hidden = selectedPayMethod !== 'QRIS';
        document.getElementById('nonCashSection').hidden = !(selectedPayMethod === 'E-Wallet' || selectedPayMethod === 'Debit/Kredit');
        updateCheckoutUI();
      };
    });

    document.querySelectorAll('[data-cash]').forEach((btn) => {
      btn.onclick = () => {
        const val = btn.dataset.cash;
        const { total } = computeCheckoutTotals();
        document.getElementById('cashReceived').value = val === 'exact' ? total : Number(val);
        updateCheckoutUI();
      };
    });

    document.getElementById('btnConfirmPayment').onclick = confirmPayment;
    document.getElementById('btnPrintReceipt').onclick = () => window.print();
    document.getElementById('btnSendWa').onclick = sendInvoiceWhatsApp;

    // Transactions filter
    document.getElementById('trxStatusFilter').addEventListener('change', renderTransactions);
    document.getElementById('trxSearchInput').addEventListener('input', renderTransactions);

    // Stock subtabs
    document.querySelectorAll('.subtab-btn[data-subtab]').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('.subtab-btn[data-subtab]').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.subtab-panel').forEach((p) => p.classList.toggle('active', p.id === 'subtab-' + btn.dataset.subtab));
      };
    });

    // Report period buttons
    document.querySelectorAll('.subtab-btn[data-period]').forEach((btn) => {
      btn.onclick = () => {
        activeReportPeriod = btn.dataset.period;
        document.querySelectorAll('.subtab-btn[data-period]').forEach((b) => b.classList.toggle('active', b === btn));
        renderReport();
      };
    });

    // Add Bahan / BOM / PO / Menu / Team
    document.getElementById('btnAddBahan').onclick = () => {
      openFormModal(
        'Tambah Bahan Baku',
        `<div class="form-group"><label for="fBhNama">Nama Bahan</label><input id="fBhNama" class="input-control" required /></div>
         <div class="form-row-2">
           <div class="form-group"><label for="fBhSatuan">Satuan</label><input id="fBhSatuan" class="input-control" value="gram" required /></div>
           <div class="form-group"><label for="fBhStok">Stok Awal</label><input id="fBhStok" type="number" class="input-control" value="500" required /></div>
         </div>
         <div class="form-row-2">
           <div class="form-group"><label for="fBhMin">Batas Minimum</label><input id="fBhMin" type="number" class="input-control" value="150" required /></div>
           <div class="form-group"><label for="fBhHarga">Harga Beli/Satuan</label><input id="fBhHarga" type="number" class="input-control" value="100" required /></div>
         </div>
         <div class="form-group"><label for="fBhSup">Supplier</label><input id="fBhSup" class="input-control" required /></div>`,
        () => {
          const item = {
            id_bahan: 'BH-' + String(state.bahanBaku.length + 1).padStart(3, '0'),
            nama: document.getElementById('fBhNama').value.trim(),
            satuan: document.getElementById('fBhSatuan').value.trim(),
            stok: Number(document.getElementById('fBhStok').value || 0),
            stok_min: Number(document.getElementById('fBhMin').value || 0),
            harga_beli: Number(document.getElementById('fBhHarga').value || 0),
            supplier: document.getElementById('fBhSup').value.trim(),
            updated_at: new Date().toISOString()
          };
          state.bahanBaku.push(item);
          saveState();
          callBackend('saveBahan', item);
          renderStockAll();
          updateHeader();
          showToast('Bahan baku ditambahkan.');
        }
      );
    };

    document.getElementById('btnAddBOM').onclick = () => {
      const mOpts = state.menu.map((m) => `<option value="${escHtml(m.id_menu)}">${escHtml(m.nama)}</option>`).join('');
      const bOpts = state.bahanBaku.map((b) => `<option value="${escHtml(b.id_bahan)}">${escHtml(b.nama)} (${b.satuan})</option>`).join('');
      openFormModal(
        'Tambah Komposisi BOM',
        `<div class="form-group"><label for="fBomMenu">Menu</label><select id="fBomMenu" class="input-control">${mOpts}</select></div>
         <div class="form-group"><label for="fBomBahan">Bahan Baku</label><select id="fBomBahan" class="input-control">${bOpts}</select></div>
         <div class="form-group"><label for="fBomQty">Takaran per Porsi</label><input id="fBomQty" type="number" class="input-control" value="20" required /></div>`,
        () => {
          const idBahan = document.getElementById('fBomBahan').value;
          const bh = state.bahanBaku.find((x) => x.id_bahan === idBahan);
          const rec = {
            id_bom: 'BOM-' + Date.now().toString().slice(-5),
            id_menu: document.getElementById('fBomMenu').value,
            id_bahan: idBahan,
            nama_bahan: bh ? bh.nama : '',
            qty_pakai: Number(document.getElementById('fBomQty').value || 1),
            satuan: bh ? bh.satuan : 'gram'
          };
          state.resepBOM.push(rec);
          saveState();
          callBackend('saveBOM', rec);
          renderStockAll();
          showToast('Resep BOM disimpan.');
        }
      );
    };

    document.getElementById('btnCreatePO').onclick = () => openCreatePOModal();

    document.getElementById('btnAddMenu').onclick = () => {
      if (!can('menuEdit')) {
        showToast('Hanya Supervisor/Owner yang dapat menambah menu.');
        return;
      }
      openFormModal(
        'Tambah Menu Baru',
        `<div class="form-group"><label for="fMnNama">Nama Menu</label><input id="fMnNama" class="input-control" required /></div>
         <div class="form-row-2">
           <div class="form-group"><label for="fMnKat">Kategori</label>
             <select id="fMnKat" class="input-control"><option>Kopi</option><option>Non-Kopi</option><option>Makanan</option></select>
           </div>
           <div class="form-group"><label for="fMnStok">Stok Awal</label><input id="fMnStok" type="number" class="input-control" value="30" required /></div>
         </div>
         <div class="form-row-2">
           <div class="form-group"><label for="fMnHarga">Harga Jual (Rp)</label><input id="fMnHarga" type="number" class="input-control" value="25000" required /></div>
           <div class="form-group"><label for="fMnHpp">HPP (Rp)</label><input id="fMnHpp" type="number" class="input-control" value="10000" required /></div>
         </div>`,
        () => {
          const id = 'MN-' + String(state.menu.length + 1).padStart(3, '0');
          const m = {
            id_menu: id,
            sku: 'WC-' + Date.now().toString().slice(-3),
            nama: document.getElementById('fMnNama').value.trim(),
            kategori: document.getElementById('fMnKat').value,
            harga: Number(document.getElementById('fMnHarga').value || 0),
            hpp: Number(document.getElementById('fMnHpp').value || 0),
            stok: Number(document.getElementById('fMnStok').value || 0),
            status: 'Aktif',
            gambar: 'images/aren-latte.jpg',
            modifier: defaultDrinkModifiers(),
            populer: false,
            barcode: '899000' + Date.now().toString().slice(-4)
          };
          state.menu.push(m);
          saveState();
          callBackend('saveMenu', { ...m, role: state.currentUser.role });
          renderStockAll();
          renderCatalog();
          showToast(`Menu ${m.nama} ditambahkan.`);
        }
      );
    };

    document.getElementById('btnAddTeamMember').onclick = () => {
      if (!can('users')) {
        showToast('Hanya Owner yang dapat menambah anggota tim.');
        return;
      }
      openFormModal(
        'Tambah Anggota Tim',
        `<div class="form-group"><label for="fUsrNama">Nama</label><input id="fUsrNama" class="input-control" required /></div>
         <div class="form-row-2">
           <div class="form-group"><label for="fUsrRole">Peran</label>
             <select id="fUsrRole" class="input-control"><option>Kasir</option><option>Supervisor</option><option>Owner</option></select>
           </div>
           <div class="form-group"><label for="fUsrPin">PIN (4 digit)</label><input id="fUsrPin" class="input-control" value="1234" required /></div>
         </div>
         <div class="form-group"><label for="fUsrCabang">Cabang</label><input id="fUsrCabang" class="input-control" value="Kemang" required /></div>`,
        () => {
          const u = {
            id_user: 'USR-' + String(state.pengguna.length + 1).padStart(3, '0'),
            nama: document.getElementById('fUsrNama').value.trim(),
            role: document.getElementById('fUsrRole').value,
            pin: document.getElementById('fUsrPin').value.trim(),
            cabang: document.getElementById('fUsrCabang').value.trim(),
            aktif: true
          };
          state.pengguna.push(u);
          saveState();
          callBackend('saveUser', { ...u, actorRole: state.currentUser.role });
          renderTeamAndShift();
          showToast(`Anggota ${u.nama} ditambahkan.`);
        }
      );
    };

    // Generic form submit
    document.getElementById('dynamicForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (formSubmitHandler) formSubmitHandler();
      closeModal('formModal');
    });

    // PIN submit
    document.getElementById('btnSubmitPin').onclick = () => {
      const pin = document.getElementById('pinInput').value.trim();
      const found = state.pengguna.find((u) => String(u.pin) === pin);
      if (!found) {
        showToast('PIN tidak ditemukan. Coba 1111, 2222, atau 9999.');
        return;
      }
      applyUserLogin(found);
    };

    // Close modal buttons & backdrop click
    document.querySelectorAll('[data-close-modal]').forEach((b) => {
      b.onclick = () => closeModal(b.dataset.closeModal);
    });
    document.querySelectorAll('.modal-backdrop').forEach((m) => {
      m.addEventListener('click', (e) => {
        if (e.target === m) m.hidden = true;
      });
    });

    // Keyboard shortcuts (F2 search, F4 checkout, Escape close)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllModals();
      } else if (e.key === 'F2') {
        e.preventDefault();
        switchView('kasir');
        searchInput.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        if (activeView === 'kasir' && cart.length) openCheckoutModal();
      }
    });
  }

  // Boot
  updateHeader();
  renderCatalog();
  renderCart();
  initEvents();
})();
