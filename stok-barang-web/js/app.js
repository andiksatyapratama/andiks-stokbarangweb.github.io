(() => {
  'use strict';

  const STORAGE_KEYS = {
    products: 'stok_barang_web_products_v1',
    logs: 'stok_barang_web_logs_v1',
    seeded: 'stok_barang_web_seeded_v1',
  };

  const DEFAULT_CATEGORIES = [
    'Makanan & Minuman',
    'Elektronik',
    'ATK & Kantor',
    'Kebutuhan Rumah',
    'Pakaian',
    'Lainnya',
  ];

  const MONTHS_ID = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];

  // Application State (In-Memory + LocalStorage, tanpa database server)
  const state = {
    products: [],
    logs: [],
    activeTab: 'inventory',
    search: '',
    category: 'Semua',
    lowStockOnly: false,
    sortBy: 'priority',
    logFilter: 'ALL',
    stockModalMode: 'IN',
    confirmCallback: null,
  };

  // DOM References
  const el = {
    tabBtns: document.querySelectorAll('.tab-btn'),
    tabInventory: document.getElementById('tab-inventory'),
    tabHistory: document.getElementById('tab-history'),
    navLowStockBadge: document.getElementById('navLowStockBadge'),
    navLogCountBadge: document.getElementById('navLogCountBadge'),

    statTotalProducts: document.getElementById('statTotalProducts'),
    statTotalUnits: document.getElementById('statTotalUnits'),
    statLowStock: document.getElementById('statLowStock'),
    statOutOfStock: document.getElementById('statOutOfStock'),
    statTotalValue: document.getElementById('statTotalValue'),
    statLowIcon: document.getElementById('statLowIcon'),
    cardLowStockToggle: document.getElementById('cardLowStockToggle'),
    lowStockActivePill: document.getElementById('lowStockActivePill'),

    searchInput: document.getElementById('searchInput'),
    btnClearSearch: document.getElementById('btnClearSearch'),
    sortSelect: document.getElementById('sortSelect'),
    categoryFilterBar: document.getElementById('categoryFilterBar'),
    productGrid: document.getElementById('productGrid'),
    inventoryEmpty: document.getElementById('inventoryEmpty'),
    emptyTitle: document.getElementById('emptyTitle'),
    emptyDesc: document.getElementById('emptyDesc'),
    btnResetFilters: document.getElementById('btnResetFilters'),

    logFilterBar: document.getElementById('logFilterBar'),
    logList: document.getElementById('logList'),
    historyEmpty: document.getElementById('historyEmpty'),
    btnClearLogs: document.getElementById('btnClearLogs'),

    btnAddProduct: document.getElementById('btnAddProduct'),
    btnExportCsv: document.getElementById('btnExportCsv'),
    btnResetDemo: document.getElementById('btnResetDemo'),

    productModal: document.getElementById('productModal'),
    productModalTitle: document.getElementById('productModalTitle'),
    productForm: document.getElementById('productForm'),
    productFormError: document.getElementById('productFormError'),
    fieldProductId: document.getElementById('fieldProductId'),
    fieldName: document.getElementById('fieldName'),
    fieldSku: document.getElementById('fieldSku'),
    fieldCategory: document.getElementById('fieldCategory'),
    categoryDatalist: document.getElementById('categoryDatalist'),
    fieldQuantity: document.getElementById('fieldQuantity'),
    fieldMinStock: document.getElementById('fieldMinStock'),
    fieldUnit: document.getElementById('fieldUnit'),
    fieldPrice: document.getElementById('fieldPrice'),
    fieldNotes: document.getElementById('fieldNotes'),
    btnSaveProduct: document.getElementById('btnSaveProduct'),

    stockModal: document.getElementById('stockModal'),
    stockModalSubtitle: document.getElementById('stockModalSubtitle'),
    stockForm: document.getElementById('stockForm'),
    stockProductId: document.getElementById('stockProductId'),
    stockFormError: document.getElementById('stockFormError'),
    btnModeIn: document.getElementById('btnModeIn'),
    btnModeOut: document.getElementById('btnModeOut'),
    stockUnitLabel: document.getElementById('stockUnitLabel'),
    stockAmount: document.getElementById('stockAmount'),
    stockNote: document.getElementById('stockNote'),
    stockPreviewText: document.getElementById('stockPreviewText'),
    btnConfirmStock: document.getElementById('btnConfirmStock'),
    presetBtns: document.querySelectorAll('.preset-btn'),

    confirmModal: document.getElementById('confirmModal'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmMessage: document.getElementById('confirmMessage'),
    btnConfirmAction: document.getElementById('btnConfirmAction'),

    toastContainer: document.getElementById('toastContainer'),
  };

  // Formatting Helpers
  function formatNumber(val) {
    const safe = Number.isFinite(Number(val)) ? Math.round(Number(val)) : 0;
    return safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatRupiah(val) {
    const safe = Number.isFinite(Number(val)) ? Math.round(Number(val)) : 0;
    const sign = safe < 0 ? '-' : '';
    return `${sign}Rp ${formatNumber(Math.abs(safe))}`;
  }

  function formatDateTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const day = d.getDate();
    const mon = MONTHS_ID[d.getMonth()];
    const year = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${day} ${mon} ${year}, ${hh}:${mm}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function generateId() {
    return Date.now() + Math.floor(Math.random() * 10000);
  }

  // Toast Feedback
  function showToast(message, type = 'default') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s';
      setTimeout(() => toast.remove(), 260);
    }, 2600);
  }

  // Persistence (LocalStorage)
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(state.products));
      localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(state.logs));
    } catch (err) {
      console.warn('LocalStorage tidak tersedia:', err);
    }
  }

  function createSampleData() {
    const now = new Date().toISOString();
    const samples = [
      {
        id: 1001,
        name: 'Kopi Arabika 250g',
        sku: 'MNM-001',
        category: 'Makanan & Minuman',
        quantity: 24,
        minStock: 10,
        unit: 'pack',
        price: 45000,
        notes: 'Simpan di rak kering',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 1002,
        name: 'Kertas A4 80gsm',
        sku: 'ATK-014',
        category: 'ATK & Kantor',
        quantity: 4,
        minStock: 8,
        unit: 'box',
        price: 52000,
        notes: 'Perlu restok minggu ini',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 1003,
        name: 'Kabel USB-C Fast Charging',
        sku: 'ELK-009',
        category: 'Elektronik',
        quantity: 0,
        minStock: 5,
        unit: 'pcs',
        price: 35000,
        notes: 'Panjang 1 meter',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 1004,
        name: 'Sabun Cuci Piring 750ml',
        sku: 'RMH-003',
        category: 'Kebutuhan Rumah',
        quantity: 15,
        minStock: 6,
        unit: 'pcs',
        price: 18500,
        notes: 'Aroma jeruk nipis',
        createdAt: now,
        updatedAt: now,
      },
    ];

    const logs = samples
      .filter((item) => item.quantity > 0)
      .map((item, idx) => ({
        id: 2001 + idx,
        productId: item.id,
        productName: item.name,
        type: 'IN',
        delta: item.quantity,
        previousQty: 0,
        newQty: item.quantity,
        note: 'Stok awal (data contoh)',
        createdAt: now,
      }));

    return { samples, logs };
  }

  function loadState() {
    try {
      const seeded = localStorage.getItem(STORAGE_KEYS.seeded);
      const rawProducts = localStorage.getItem(STORAGE_KEYS.products);
      const rawLogs = localStorage.getItem(STORAGE_KEYS.logs);

      if (!seeded) {
        const { samples, logs } = createSampleData();
        state.products = samples;
        state.logs = logs;
        localStorage.setItem(STORAGE_KEYS.seeded, '1');
        saveState();
        return;
      }

      state.products = rawProducts ? JSON.parse(rawProducts) : [];
      state.logs = rawLogs ? JSON.parse(rawLogs) : [];
    } catch (err) {
      const { samples, logs } = createSampleData();
      state.products = samples;
      state.logs = logs;
    }
  }

  // CRUD Operations (Pure JavaScript)
  function addLog({ productId, productName, type, delta, previousQty, newQty, note }) {
    state.logs.unshift({
      id: generateId(),
      productId,
      productName,
      type,
      delta,
      previousQty,
      newQty,
      note: note || '',
      createdAt: new Date().toISOString(),
    });
    if (state.logs.length > 300) {
      state.logs = state.logs.slice(0, 300);
    }
  }

  function createProduct(data) {
    const now = new Date().toISOString();
    const product = {
      id: generateId(),
      name: data.name.trim(),
      sku: data.sku.trim(),
      category: data.category.trim() || 'Lainnya',
      quantity: Math.max(0, Math.floor(data.quantity)),
      minStock: Math.max(0, Math.floor(data.minStock)),
      unit: data.unit.trim() || 'pcs',
      price: Math.max(0, Number(data.price) || 0),
      notes: data.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };

    state.products.unshift(product);

    if (product.quantity > 0) {
      addLog({
        productId: product.id,
        productName: product.name,
        type: 'IN',
        delta: product.quantity,
        previousQty: 0,
        newQty: product.quantity,
        note: 'Stok awal barang baru',
      });
    }

    saveState();
    renderAll();
    showToast(`"${product.name}" berhasil ditambahkan.`, 'success');
  }

  function updateProduct(id, data) {
    const idx = state.products.findIndex((p) => p.id === id);
    if (idx === -1) return;

    const existing = state.products[idx];
    const nextQty = Math.max(0, Math.floor(data.quantity));
    const delta = nextQty - existing.quantity;

    const updated = {
      ...existing,
      name: data.name.trim(),
      sku: data.sku.trim(),
      category: data.category.trim() || 'Lainnya',
      quantity: nextQty,
      minStock: Math.max(0, Math.floor(data.minStock)),
      unit: data.unit.trim() || 'pcs',
      price: Math.max(0, Number(data.price) || 0),
      notes: data.notes.trim(),
      updatedAt: new Date().toISOString(),
    };

    state.products[idx] = updated;

    if (delta !== 0) {
      addLog({
        productId: updated.id,
        productName: updated.name,
        type: 'ADJUST',
        delta,
        previousQty: existing.quantity,
        newQty: nextQty,
        note: 'Penyesuaian stok melalui edit barang',
      });
    }

    saveState();
    renderAll();
    showToast(`Perubahan "${updated.name}" disimpan.`, 'success');
  }

  function deleteProduct(id) {
    const existing = state.products.find((p) => p.id === id);
    if (!existing) return;

    addLog({
      productId: null,
      productName: existing.name,
      type: 'ADJUST',
      delta: -existing.quantity,
      previousQty: existing.quantity,
      newQty: 0,
      note: 'Barang dihapus dari daftar stok',
    });

    state.products = state.products.filter((p) => p.id !== id);
    saveState();
    renderAll();
    showToast(`"${existing.name}" telah dihapus.`, 'warning');
  }

  function adjustStock(id, delta, note) {
    const product = state.products.find((p) => p.id === id);
    if (!product) return;

    const intDelta = Math.trunc(delta);
    if (intDelta === 0) return;

    const prevQty = product.quantity;
    const nextQty = Math.max(0, prevQty + intDelta);
    const actualDelta = nextQty - prevQty;
    if (actualDelta === 0) return;

    product.quantity = nextQty;
    product.updatedAt = new Date().toISOString();

    const type = actualDelta > 0 ? 'IN' : 'OUT';
    const defaultNote =
      actualDelta > 0 ? 'Penambahan stok cepat' : 'Pengurangan stok cepat';

    addLog({
      productId: product.id,
      productName: product.name,
      type,
      delta: actualDelta,
      previousQty: prevQty,
      newQty: nextQty,
      note: (note || '').trim() || defaultNote,
    });

    saveState();
    renderAll();
  }

  // Computed Data
  function getAllCategories() {
    const set = new Set(DEFAULT_CATEGORIES);
    state.products.forEach((p) => {
      if (p.category && p.category.trim()) {
        set.add(p.category.trim());
      }
    });
    return Array.from(set);
  }

  function getFilteredProducts() {
    const keyword = state.search.trim().toLowerCase();

    const filtered = state.products.filter((p) => {
      if (state.category !== 'Semua' && p.category !== state.category) {
        return false;
      }
      if (state.lowStockOnly && p.quantity > p.minStock) {
        return false;
      }
      if (keyword) {
        const hay = `${p.name} ${p.sku} ${p.category} ${p.notes}`.toLowerCase();
        if (!hay.includes(keyword)) return false;
      }
      return true;
    });

    const priorityRank = (p) => {
      if (p.quantity === 0) return 0;
      if (p.quantity <= p.minStock) return 1;
      return 2;
    };

    filtered.sort((a, b) => {
      switch (state.sortBy) {
        case 'name_asc':
          return a.name.localeCompare(b.name, 'id');
        case 'qty_asc':
          return a.quantity - b.quantity;
        case 'qty_desc':
          return b.quantity - a.quantity;
        case 'updated':
          return new Date(b.updatedAt) - new Date(a.updatedAt);
        case 'priority':
        default: {
          const rankDiff = priorityRank(a) - priorityRank(b);
          if (rankDiff !== 0) return rankDiff;
          return new Date(b.updatedAt) - new Date(a.updatedAt);
        }
      }
    });

    return filtered;
  }

  // Rendering
  function renderStats() {
    const totalProducts = state.products.length;
    let totalUnits = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalValue = 0;

    state.products.forEach((p) => {
      totalUnits += p.quantity;
      totalValue += p.quantity * p.price;
      if (p.quantity <= p.minStock) lowStockCount += 1;
      if (p.quantity === 0) outOfStockCount += 1;
    });

    el.statTotalProducts.textContent = formatNumber(totalProducts);
    el.statTotalUnits.textContent = `${formatNumber(totalUnits)} total unit`;
    el.statLowStock.textContent = formatNumber(lowStockCount);
    el.statTotalValue.textContent = formatRupiah(totalValue);

    if (outOfStockCount > 0) {
      el.statOutOfStock.textContent = `${outOfStockCount} habis • klik untuk filter`;
    } else if (lowStockCount > 0) {
      el.statOutOfStock.textContent = 'Klik untuk tampilkan stok menipis';
    } else {
      el.statOutOfStock.textContent = 'Semua stok aman';
    }

    el.cardLowStockToggle.classList.toggle('is-active', state.lowStockOnly);
    el.lowStockActivePill.classList.toggle('hidden', !state.lowStockOnly);

    el.navLowStockBadge.textContent = lowStockCount > 99 ? '99+' : String(lowStockCount);
    el.navLowStockBadge.classList.toggle('hidden', lowStockCount === 0);
    el.navLogCountBadge.textContent = String(state.logs.length);
  }

  function renderCategories() {
    const categories = getAllCategories();
    const filterItems = ['Semua', ...categories];

    if (!filterItems.includes(state.category)) {
      state.category = 'Semua';
    }

    el.categoryFilterBar.innerHTML = filterItems
      .map((cat) => {
        const active = state.category === cat ? 'active' : '';
        return `<button class="chip ${active}" data-category="${escapeHtml(cat)}" type="button">${escapeHtml(cat)}</button>`;
      })
      .join('');

    el.categoryDatalist.innerHTML = categories
      .map((cat) => `<option value="${escapeHtml(cat)}"></option>`)
      .join('');
  }

  function renderProducts() {
    const items = getFilteredProducts();
    const hasFilter =
      state.search.trim().length > 0 ||
      state.category !== 'Semua' ||
      state.lowStockOnly;

    if (items.length === 0) {
      el.productGrid.innerHTML = '';
      el.inventoryEmpty.classList.remove('hidden');
      if (hasFilter) {
        el.emptyTitle.textContent = 'Barang Tidak Ditemukan';
        el.emptyDesc.textContent = 'Coba ubah kata kunci pencarian atau reset filter yang sedang aktif.';
        el.btnResetFilters.classList.remove('hidden');
      } else {
        el.emptyTitle.textContent = 'Daftar Stok Masih Kosong';
        el.emptyDesc.innerHTML = 'Klik tombol <strong>Tambah Barang</strong> di atas untuk memasukkan barang pertama Anda.';
        el.btnResetFilters.classList.add('hidden');
      }
      return;
    }

    el.inventoryEmpty.classList.add('hidden');

    el.productGrid.innerHTML = items
      .map((p) => {
        const isOut = p.quantity === 0;
        const isLow = !isOut && p.quantity <= p.minStock;
        const cardClass = isOut ? 'status-out' : isLow ? 'status-low' : '';
        const statusClass = isOut ? 'out' : isLow ? 'low' : 'ok';
        const statusText = isOut ? 'Stok Habis' : isLow ? 'Stok Menipis' : 'Aman';
        const priceText =
          p.price > 0
            ? `${formatRupiah(p.price)} / ${escapeHtml(p.unit)}`
            : 'Harga belum diisi';

        return `
          <article class="product-card ${cardClass}" data-id="${p.id}">
            <div class="product-head">
              <div>
                <h3 class="product-name">${escapeHtml(p.name)}</h3>
                <div class="product-meta">
                  <span class="category-tag">${escapeHtml(p.category)}</span>
                  ${p.sku ? `<span class="sku-tag">SKU: ${escapeHtml(p.sku)}</span>` : ''}
                </div>
              </div>
              <span class="status-pill ${statusClass}">${statusText}</span>
            </div>

            <div class="product-details">
              <span class="product-price">${priceText}</span>
              <span class="product-min">Min. stok: ${formatNumber(p.minStock)} ${escapeHtml(p.unit)}</span>
            </div>

            ${p.notes ? `<p class="product-notes">${escapeHtml(p.notes)}</p>` : ''}

            <div class="product-divider"></div>

            <div class="product-footer">
              <div class="stepper">
                <button
                  class="step-btn minus"
                  data-action="dec"
                  data-id="${p.id}"
                  type="button"
                  ${isOut ? 'disabled' : ''}
                  title="Kurangi 1"
                >&minus;</button>

                <div class="qty-display">
                  <span class="qty-num ${statusClass}">${formatNumber(p.quantity)}</span>
                  <span class="qty-unit">${escapeHtml(p.unit)}</span>
                </div>

                <button
                  class="step-btn plus"
                  data-action="inc"
                  data-id="${p.id}"
                  type="button"
                  title="Tambah 1"
                >+</button>
              </div>

              <div class="card-actions">
                <button class="btn-catat" data-action="stock" data-id="${p.id}" type="button">
                  &updownarrow; Catat
                </button>
                <button class="icon-btn" data-action="edit" data-id="${p.id}" type="button" title="Edit barang" aria-label="Edit barang">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="icon-btn danger" data-action="delete" data-id="${p.id}" type="button" title="Hapus barang" aria-label="Hapus barang">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderLogs() {
    const filtered =
      state.logFilter === 'ALL'
        ? state.logs
        : state.logs.filter((l) => l.type === state.logFilter);

    el.btnClearLogs.classList.toggle('hidden', state.logs.length === 0);

    if (filtered.length === 0) {
      el.logList.innerHTML = '';
      el.historyEmpty.classList.remove('hidden');
      return;
    }

    el.historyEmpty.classList.add('hidden');

    el.logList.innerHTML = filtered
      .map((log) => {
        const iconChar = log.type === 'IN' ? '&darr;' : log.type === 'OUT' ? '&uarr;' : '&rlarr;';
        const typeLabel =
          log.type === 'IN'
            ? 'Masuk'
            : log.type === 'OUT'
              ? 'Keluar'
              : 'Penyesuaian';
        const sign = log.delta > 0 ? '+' : '';

        return `
          <div class="log-card">
            <div class="log-icon ${log.type}">${iconChar}</div>
            <div class="log-body">
              <div class="log-top">
                <span class="log-product">${escapeHtml(log.productName)}</span>
                <span class="log-delta ${log.type}">${sign}${formatNumber(log.delta)}</span>
              </div>
              <div class="log-transition">
                ${typeLabel} &bull; Stok: ${formatNumber(log.previousQty)} &rarr; ${formatNumber(log.newQty)}
              </div>
              ${log.note ? `<div class="log-note">${escapeHtml(log.note)}</div>` : ''}
              <div class="log-time">${formatDateTime(log.createdAt)}</div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderAll() {
    renderStats();
    renderCategories();
    renderProducts();
    renderLogs();
  }

  // Modal Controls
  function openModal(modalEl) {
    modalEl.classList.remove('hidden');
  }

  function closeModal(modalEl) {
    modalEl.classList.add('hidden');
  }

  function openProductModal(product = null) {
    el.productFormError.classList.add('hidden');
    if (product) {
      el.productModalTitle.textContent = 'Edit Barang';
      el.btnSaveProduct.textContent = 'Simpan Perubahan';
      el.fieldProductId.value = String(product.id);
      el.fieldName.value = product.name;
      el.fieldSku.value = product.sku;
      el.fieldCategory.value = product.category;
      el.fieldQuantity.value = String(product.quantity);
      el.fieldMinStock.value = String(product.minStock);
      el.fieldUnit.value = product.unit;
      el.fieldPrice.value = String(product.price);
      el.fieldNotes.value = product.notes;
    } else {
      el.productModalTitle.textContent = 'Tambah Barang Baru';
      el.btnSaveProduct.textContent = 'Simpan Barang';
      el.fieldProductId.value = '';
      el.fieldName.value = '';
      el.fieldSku.value = '';
      el.fieldCategory.value = 'Makanan & Minuman';
      el.fieldQuantity.value = '0';
      el.fieldMinStock.value = '5';
      el.fieldUnit.value = 'pcs';
      el.fieldPrice.value = '0';
      el.fieldNotes.value = '';
    }
    openModal(el.productModal);
    setTimeout(() => el.fieldName.focus(), 60);
  }

  function updateStockModalUI() {
    const id = Number(el.stockProductId.value);
    const product = state.products.find((p) => p.id === id);
    if (!product) return;

    const isIn = state.stockModalMode === 'IN';
    const amount = Math.max(0, parseInt(el.stockAmount.value || '0', 10) || 0);
    const delta = isIn ? amount : -amount;
    const nextQty = Math.max(0, product.quantity + delta);

    el.btnModeIn.className = `mode-btn ${isIn ? 'active-in' : ''}`;
    el.btnModeOut.className = `mode-btn ${!isIn ? 'active-out' : ''}`;

    el.btnConfirmStock.className = `btn ${isIn ? 'btn-success' : 'btn-danger'}`;
    el.btnConfirmStock.textContent = isIn ? 'Tambah Stok' : 'Kurangi Stok';
    el.stockNote.placeholder = isIn
      ? 'Contoh: Restok dari supplier'
      : 'Contoh: Penjualan / dipakai produksi';

    el.presetBtns.forEach((btn) => {
      const val = btn.dataset.preset;
      btn.textContent = isIn ? `+${val}` : `-${val}`;
    });

    el.stockPreviewText.textContent = `${formatNumber(product.quantity)} → ${formatNumber(nextQty)} ${product.unit}`;
  }

  function openStockModal(product) {
    state.stockModalMode = 'IN';
    el.stockProductId.value = String(product.id);
    el.stockModalSubtitle.textContent = `${product.name} • Saat ini: ${formatNumber(product.quantity)} ${product.unit}`;
    el.stockUnitLabel.textContent = `(${product.unit})`;
    el.stockAmount.value = '1';
    el.stockNote.value = '';
    el.stockFormError.classList.add('hidden');
    updateStockModalUI();
    openModal(el.stockModal);
    setTimeout(() => el.stockAmount.focus(), 60);
  }

  function openConfirm(title, message, onConfirm) {
    el.confirmTitle.textContent = title;
    el.confirmMessage.textContent = message;
    state.confirmCallback = onConfirm;
    openModal(el.confirmModal);
  }

  // Export CSV (Pure JS Blob)
  function exportCsv() {
    if (state.products.length === 0) {
      showToast('Tidak ada data stok untuk diekspor.', 'warning');
      return;
    }

    const headers = ['Nama Barang', 'SKU', 'Kategori', 'Stok', 'Min Stok', 'Satuan', 'Harga Satuan', 'Total Nilai', 'Catatan'];
    const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    const rows = state.products.map((p) => [
      p.name,
      p.sku,
      p.category,
      p.quantity,
      p.minStock,
      p.unit,
      p.price,
      p.quantity * p.price,
      p.notes,
    ].map(csvEscape).join(','));

    const csvContent = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `stok-barang-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('File CSV berhasil diunduh.', 'success');
  }

  // Event Listeners
  function bindEvents() {
    // Tabs
    el.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        state.activeTab = target;
        el.tabBtns.forEach((b) => b.classList.toggle('active', b === btn));
        el.tabInventory.classList.toggle('active', target === 'inventory');
        el.tabHistory.classList.toggle('active', target === 'history');
      });
    });

    // Top Actions
    el.btnAddProduct.addEventListener('click', () => openProductModal(null));
    el.btnExportCsv.addEventListener('click', exportCsv);
    el.btnResetDemo.addEventListener('click', () => {
      openConfirm(
        'Reset ke Data Contoh?',
        'Semua data stok dan riwayat saat ini akan diganti dengan 4 data contoh bawaan.',
        () => {
          const { samples, logs } = createSampleData();
          state.products = samples;
          state.logs = logs;
          state.search = '';
          state.category = 'Semua';
          state.lowStockOnly = false;
          el.searchInput.value = '';
          el.btnClearSearch.classList.add('hidden');
          saveState();
          renderAll();
          showToast('Data contoh berhasil dimuat ulang.', 'success');
        }
      );
    });

    // Low stock summary card filter toggle
    el.cardLowStockToggle.addEventListener('click', () => {
      state.lowStockOnly = !state.lowStockOnly;
      renderStats();
      renderProducts();
    });

    // Search & Sort
    el.searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      el.btnClearSearch.classList.toggle('hidden', state.search.length === 0);
      renderProducts();
    });

    el.btnClearSearch.addEventListener('click', () => {
      state.search = '';
      el.searchInput.value = '';
      el.btnClearSearch.classList.add('hidden');
      renderProducts();
      el.searchInput.focus();
    });

    el.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderProducts();
    });

    el.btnResetFilters.addEventListener('click', () => {
      state.search = '';
      state.category = 'Semua';
      state.lowStockOnly = false;
      el.searchInput.value = '';
      el.btnClearSearch.classList.add('hidden');
      renderAll();
    });

    // Category filter delegation
    el.categoryFilterBar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (!btn) return;
      state.category = btn.dataset.category;
      renderCategories();
      renderProducts();
    });

    // Product card actions delegation
    el.productGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const id = Number(btn.dataset.id);
      const product = state.products.find((p) => p.id === id);
      if (!product) return;

      if (action === 'inc') {
        adjustStock(id, 1);
      } else if (action === 'dec') {
        adjustStock(id, -1);
      } else if (action === 'stock') {
        openStockModal(product);
      } else if (action === 'edit') {
        openProductModal(product);
      } else if (action === 'delete') {
        openConfirm(
          'Hapus Barang?',
          `Yakin ingin menghapus "${product.name}" dari daftar stok?`,
          () => deleteProduct(id)
        );
      }
    });

    // History filters & clear
    el.logFilterBar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-log-type]');
      if (!btn) return;
      state.logFilter = btn.dataset.logType;
      el.logFilterBar.querySelectorAll('.chip').forEach((c) => {
        c.classList.toggle('active', c === btn);
      });
      renderLogs();
    });

    el.btnClearLogs.addEventListener('click', () => {
      openConfirm(
        'Hapus Semua Riwayat?',
        'Semua catatan keluar-masuk barang akan dihapus. Data daftar stok barang tetap aman.',
        () => {
          state.logs = [];
          saveState();
          renderAll();
          showToast('Riwayat stok dibersihkan.', 'warning');
        }
      );
    });

    // Product Form Submit
    el.productForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = el.fieldName.value.trim();
      const qty = parseInt(el.fieldQuantity.value || '0', 10);
      const minStock = parseInt(el.fieldMinStock.value || '0', 10);
      const price = parseFloat(el.fieldPrice.value || '0');

      if (!name) {
        el.productFormError.textContent = 'Nama barang wajib diisi.';
        el.productFormError.classList.remove('hidden');
        return;
      }
      if (Number.isNaN(qty) || qty < 0) {
        el.productFormError.textContent = 'Jumlah stok harus berupa angka 0 atau lebih.';
        el.productFormError.classList.remove('hidden');
        return;
      }
      if (Number.isNaN(minStock) || minStock < 0) {
        el.productFormError.textContent = 'Batas minimum stok harus 0 atau lebih.';
        el.productFormError.classList.remove('hidden');
        return;
      }
      if (Number.isNaN(price) || price < 0) {
        el.productFormError.textContent = 'Harga satuan tidak valid.';
        el.productFormError.classList.remove('hidden');
        return;
      }

      const payload = {
        name,
        sku: el.fieldSku.value,
        category: el.fieldCategory.value,
        quantity: qty,
        minStock,
        unit: el.fieldUnit.value,
        price,
        notes: el.fieldNotes.value,
      };

      const editId = el.fieldProductId.value ? Number(el.fieldProductId.value) : null;
      if (editId) {
        updateProduct(editId, payload);
      } else {
        createProduct(payload);
      }
      closeModal(el.productModal);
    });

    // Quick Stock Modal Controls
    el.btnModeIn.addEventListener('click', () => {
      state.stockModalMode = 'IN';
      el.stockFormError.classList.add('hidden');
      updateStockModalUI();
    });

    el.btnModeOut.addEventListener('click', () => {
      state.stockModalMode = 'OUT';
      el.stockFormError.classList.add('hidden');
      updateStockModalUI();
    });

    el.stockAmount.addEventListener('input', () => {
      el.stockFormError.classList.add('hidden');
      updateStockModalUI();
    });

    el.presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        el.stockAmount.value = btn.dataset.preset;
        el.stockFormError.classList.add('hidden');
        updateStockModalUI();
      });
    });

    el.stockForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = Number(el.stockProductId.value);
      const product = state.products.find((p) => p.id === id);
      if (!product) return;

      const amount = parseInt(el.stockAmount.value || '0', 10);
      if (Number.isNaN(amount) || amount <= 0) {
        el.stockFormError.textContent = 'Jumlah harus lebih dari 0.';
        el.stockFormError.classList.remove('hidden');
        return;
      }

      const isIn = state.stockModalMode === 'IN';
      if (!isIn && amount > product.quantity) {
        el.stockFormError.textContent = `Jumlah keluar melebihi stok tersedia (${product.quantity} ${product.unit}).`;
        el.stockFormError.classList.remove('hidden');
        return;
      }

      const delta = isIn ? amount : -amount;
      const note = el.stockNote.value.trim() || (isIn ? 'Barang masuk' : 'Barang keluar');
      adjustStock(id, delta, note);
      closeModal(el.stockModal);
      showToast(
        isIn
          ? `Stok "${product.name}" ditambah ${amount} ${product.unit}.`
          : `Stok "${product.name}" dikurangi ${amount} ${product.unit}.`,
        isIn ? 'success' : 'warning'
      );
    });

    // Confirm Modal Action
    el.btnConfirmAction.addEventListener('click', () => {
      const cb = state.confirmCallback;
      state.confirmCallback = null;
      closeModal(el.confirmModal);
      if (typeof cb === 'function') cb();
    });

    // Close modals via buttons, backdrop click, or Escape key
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = document.getElementById(btn.dataset.closeModal);
        if (modal) closeModal(modal);
      });
    });

    [el.productModal, el.stockModal, el.confirmModal].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal(el.productModal);
        closeModal(el.stockModal);
        closeModal(el.confirmModal);
      }
    });
  }

  // Initialize
  loadState();
  bindEvents();
  renderAll();
})();
