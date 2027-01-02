(() => {
  'use strict';

  const TAX_RATE = 0.05;

  const state = {
    activeTab: 'table', // 'table' | 'drinks' | 'invoice'
    tables: [],
    drinks: [],
    selectedTable: null,
    activeCategory: 'All',
    searchQuery: '',
    cart: new Map(), // drinkId -> quantity
    savedOrder: null,
    isSubmitting: false
  };

  // DOM Elements
  const els = {
    dbStatusBadge: document.getElementById('dbStatusBadge'),
    dbStatusText: document.getElementById('dbStatusText'),
    alertBanner: document.getElementById('alertBanner'),
    alertMessage: document.getElementById('alertMessage'),
    alertCloseBtn: document.getElementById('alertCloseBtn'),

    tabBtns: {
      table: document.getElementById('tabBtnTable'),
      drinks: document.getElementById('tabBtnDrinks'),
      invoice: document.getElementById('tabBtnInvoice')
    },
    tabMetas: {
      table: document.getElementById('tabTableMeta'),
      drinks: document.getElementById('tabDrinksMeta'),
      invoice: document.getElementById('tabInvoiceMeta')
    },
    panels: {
      table: document.getElementById('panelTable'),
      drinks: document.getElementById('panelDrinks'),
      invoice: document.getElementById('panelInvoice')
    },

    tablesGrid: document.getElementById('tablesGrid'),
    selectedTablePill: document.getElementById('selectedTablePill'),
    selectedTablePillNum: document.getElementById('selectedTablePillNum'),
    nextToDrinksBtn: document.getElementById('nextToDrinksBtn'),

    drinksTableLabel: document.getElementById('drinksTableLabel'),
    backToTableBtn: document.getElementById('backToTableBtn'),
    categoryFilters: document.getElementById('categoryFilters'),
    drinkSearchInput: document.getElementById('drinkSearchInput'),
    drinksGrid: document.getElementById('drinksGrid'),

    stickyCartBar: document.getElementById('stickyCartBar'),
    stickyItemCount: document.getElementById('stickyItemCount'),
    stickySubtotal: document.getElementById('stickySubtotal'),
    goToInvoiceBtn: document.getElementById('goToInvoiceBtn'),

    backToDrinksBtn: document.getElementById('backToDrinksBtn'),
    invoiceStatusTag: document.getElementById('invoiceStatusTag'),
    invNumber: document.getElementById('invNumber'),
    invTable: document.getElementById('invTable'),
    invDate: document.getElementById('invDate'),
    invoiceItemsBody: document.getElementById('invoiceItemsBody'),
    invSubtotal: document.getElementById('invSubtotal'),
    invTax: document.getElementById('invTax'),
    invTotal: document.getElementById('invTotal'),
    confirmOrderBtn: document.getElementById('confirmOrderBtn'),
    printInvoiceBtn: document.getElementById('printInvoiceBtn'),
    newOrderBtn: document.getElementById('newOrderBtn'),

    openHistoryBtn: document.getElementById('openHistoryBtn'),
    closeHistoryBtn: document.getElementById('closeHistoryBtn'),
    historyDrawer: document.getElementById('historyDrawer'),
    historyDrawerBackdrop: document.getElementById('historyDrawerBackdrop'),
    historyList: document.getElementById('historyList')
  };

  // Helpers
  function formatMoney(amount) {
    return `$${Number(amount || 0).toFixed(2)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showAlert(message, type = 'error') {
    els.alertMessage.textContent = message;
    els.alertBanner.className = `alert-banner ${type} no-print`;
  }

  function hideAlert() {
    els.alertBanner.classList.add('hidden');
  }

  function getCartSummary() {
    const items = [];
    let totalQty = 0;
    let subtotal = 0;

    for (const [drinkId, qty] of state.cart.entries()) {
      if (qty <= 0) continue;
      const drink = state.drinks.find((d) => d.DrinkId === drinkId);
      if (!drink) continue;
      const lineTotal = Math.round((drink.Price * qty + Number.EPSILON) * 100) / 100;
      totalQty += qty;
      subtotal = Math.round((subtotal + lineTotal + Number.EPSILON) * 100) / 100;
      items.push({
        DrinkId: drink.DrinkId,
        DrinkName: drink.Name,
        UnitPrice: drink.Price,
        Quantity: qty,
        LineTotal: lineTotal
      });
    }

    const tax = Math.round((subtotal * TAX_RATE + Number.EPSILON) * 100) / 100;
    const total = Math.round((subtotal + tax + Number.EPSILON) * 100) / 100;

    return { items, totalQty, subtotal, tax, total };
  }

  // Tab Navigation
  function switchTab(tabName) {
    if (tabName === 'drinks' && !state.selectedTable) {
      showAlert('Please choose a table number first.');
      return;
    }
    if (tabName === 'invoice' && getCartSummary().totalQty === 0 && !state.savedOrder) {
      showAlert('Please choose at least one drink to view the invoice.');
      return;
    }

    hideAlert();
    state.activeTab = tabName;

    for (const key of ['table', 'drinks', 'invoice']) {
      const isActive = key === tabName;
      els.tabBtns[key].classList.toggle('active', isActive);
      els.tabBtns[key].setAttribute('aria-selected', String(isActive));
      els.panels[key].classList.toggle('active', isActive);
      els.panels[key].hidden = !isActive;
    }

    updateTabsState();
    updateStickyBar();

    if (tabName === 'invoice') {
      renderInvoice();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateTabsState() {
    const summary = getCartSummary();
    const hasTable = Boolean(state.selectedTable);
    const hasDrinks = summary.totalQty > 0 || Boolean(state.savedOrder);

    els.tabBtns.drinks.disabled = !hasTable;
    els.tabBtns.invoice.disabled = !(hasTable && hasDrinks);

    els.tabBtns.table.classList.toggle('completed', hasTable && state.activeTab !== 'table');
    els.tabBtns.drinks.classList.toggle('completed', hasDrinks && state.activeTab === 'invoice');

    els.tabMetas.table.textContent = hasTable ? `Table ${state.selectedTable}` : 'Select';
    els.tabMetas.drinks.textContent = `${summary.totalQty} ${summary.totalQty === 1 ? 'item' : 'items'}`;
    els.tabMetas.invoice.textContent = formatMoney(state.savedOrder ? state.savedOrder.TotalAmount : summary.total);
  }

  function updateStickyBar() {
    const summary = getCartSummary();
    const shouldShow = state.activeTab === 'drinks' && summary.totalQty > 0;
    els.stickyCartBar.classList.toggle('hidden', !shouldShow);
    if (shouldShow) {
      els.stickyItemCount.textContent = `Table ${state.selectedTable} • ${summary.totalQty} ${summary.totalQty === 1 ? 'drink' : 'drinks'}`;
      els.stickySubtotal.textContent = formatMoney(summary.subtotal);
    }
  }

  // Render Tab 1: Tables
  function renderTables() {
    if (!state.tables.length) {
      els.tablesGrid.innerHTML = '<p class="empty-note">No dining tables available.</p>';
      return;
    }

    els.tablesGrid.innerHTML = state.tables
      .map((t) => {
        const isSelected = state.selectedTable === t.TableNumber;
        return `
          <button
            type="button"
            class="table-card ${isSelected ? 'selected' : ''}"
            data-table-number="${t.TableNumber}"
            aria-pressed="${isSelected}"
          >
            <span class="table-check" aria-hidden="true">✓</span>
            <span class="table-number">Table ${t.TableNumber}</span>
            <div class="table-meta">
              <span>${escapeHtml(t.Zone)}</span>
              <span>${t.Seats} seats</span>
            </div>
          </button>
        `;
      })
      .join('');

    if (state.selectedTable) {
      els.selectedTablePill.classList.remove('hidden');
      els.selectedTablePillNum.textContent = state.selectedTable;
      els.drinksTableLabel.textContent = `Table ${state.selectedTable}`;
      els.nextToDrinksBtn.disabled = false;
    } else {
      els.selectedTablePill.classList.add('hidden');
      els.nextToDrinksBtn.disabled = true;
    }
  }

  // Render Tab 2: Categories & Drinks
  function renderCategories() {
    const categories = ['All', ...new Set(state.drinks.map((d) => d.Category))];
    els.categoryFilters.innerHTML = categories
      .map(
        (cat) => `
        <button
          type="button"
          class="cat-pill ${state.activeCategory === cat ? 'active' : ''}"
          data-category="${escapeHtml(cat)}"
        >
          ${escapeHtml(cat)}
        </button>
      `
      )
      .join('');
  }

  function renderDrinks() {
    const query = state.searchQuery.trim().toLowerCase();
    const filtered = state.drinks.filter((d) => {
      const matchesCat = state.activeCategory === 'All' || d.Category === state.activeCategory;
      const matchesQuery =
        !query ||
        d.Name.toLowerCase().includes(query) ||
        (d.Description && d.Description.toLowerCase().includes(query));
      return matchesCat && matchesQuery;
    });

    if (!filtered.length) {
      els.drinksGrid.innerHTML = '<p class="empty-note">No drinks match your filter.</p>';
      return;
    }

    els.drinksGrid.innerHTML = filtered
      .map((drink) => {
        const qty = state.cart.get(drink.DrinkId) || 0;
        const lineTotal = drink.Price * qty;

        return `
          <article class="drink-card ${qty > 0 ? 'in-cart' : ''}" data-drink-id="${drink.DrinkId}">
            <div>
              <div class="drink-top">
                <div>
                  <span class="drink-category">${escapeHtml(drink.Category)}</span>
                  <h3 class="drink-name">${escapeHtml(drink.Name)}</h3>
                </div>
                <span class="drink-price">${formatMoney(drink.Price)}</span>
              </div>
              <p class="drink-desc">${escapeHtml(drink.Description || '')}</p>
            </div>

            <div class="drink-bottom">
              <div class="line-subtotal">
                ${qty > 0 ? `Subtotal: <strong>${formatMoney(lineTotal)}</strong>` : 'Unit price shown above'}
              </div>
              <div class="qty-stepper">
                <button
                  type="button"
                  class="qty-btn dec-btn"
                  data-action="dec"
                  data-drink-id="${drink.DrinkId}"
                  aria-label="Remove one ${escapeHtml(drink.Name)}"
                  ${qty === 0 ? 'disabled' : ''}
                >&minus;</button>
                <span class="qty-value">${qty}</span>
                <button
                  type="button"
                  class="qty-btn add-btn"
                  data-action="inc"
                  data-drink-id="${drink.DrinkId}"
                  aria-label="Add one ${escapeHtml(drink.Name)}"
                >+</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function adjustDrinkQty(drinkId, delta) {
    // If modifying after a saved order, return to draft state
    if (state.savedOrder) {
      state.savedOrder = null;
    }
    const current = state.cart.get(drinkId) || 0;
    const next = Math.max(0, Math.min(99, current + delta));
    if (next === 0) {
      state.cart.delete(drinkId);
    } else {
      state.cart.set(drinkId, next);
    }
    renderDrinks();
    updateTabsState();
    updateStickyBar();
  }

  // Render Tab 3: Invoice
  function renderInvoice() {
    const isSaved = Boolean(state.savedOrder);
    const data = isSaved
      ? {
          invoiceNumber: state.savedOrder.InvoiceNumber,
          tableNumber: state.savedOrder.TableNumber,
          date: new Date(state.savedOrder.CreatedAt).toLocaleString(),
          items: state.savedOrder.Items,
          subtotal: state.savedOrder.Subtotal,
          tax: state.savedOrder.TaxAmount,
          total: state.savedOrder.TotalAmount
        }
      : (() => {
          const s = getCartSummary();
          return {
            invoiceNumber: 'DRAFT',
            tableNumber: state.selectedTable,
            date: new Date().toLocaleString(),
            items: s.items,
            subtotal: s.subtotal,
            tax: s.tax,
            total: s.total
          };
        })();

    els.invNumber.textContent = data.invoiceNumber;
    els.invTable.textContent = `Table ${data.tableNumber}`;
    els.invDate.textContent = data.date;

    els.invoiceItemsBody.innerHTML = data.items
      .map(
        (item) => `
        <tr>
          <td>${escapeHtml(item.DrinkName)}</td>
          <td class="num">${formatMoney(item.UnitPrice)}</td>
          <td class="num">${item.Quantity}</td>
          <td class="num">${formatMoney(item.LineTotal)}</td>
        </tr>
      `
      )
      .join('');

    els.invSubtotal.textContent = formatMoney(data.subtotal);
    els.invTax.textContent = formatMoney(data.tax);
    els.invTotal.textContent = formatMoney(data.total);

    if (isSaved) {
      els.invoiceStatusTag.textContent =
        state.savedOrder.source === 'mssql' ? 'Saved to SQL Server' : 'Confirmed (Demo Mode)';
      els.invoiceStatusTag.className = 'invoice-status-tag saved';
      els.confirmOrderBtn.classList.add('hidden');
      els.newOrderBtn.classList.remove('hidden');
      els.backToDrinksBtn.classList.add('hidden');
    } else {
      els.invoiceStatusTag.textContent = 'Draft Preview';
      els.invoiceStatusTag.className = 'invoice-status-tag draft';
      els.confirmOrderBtn.classList.remove('hidden');
      els.confirmOrderBtn.disabled = state.isSubmitting || data.items.length === 0;
      els.newOrderBtn.classList.add('hidden');
      els.backToDrinksBtn.classList.remove('hidden');
    }
  }

  // Submit Order to Backend (MSSQL)
  async function confirmOrder() {
    const summary = getCartSummary();
    if (!state.selectedTable || summary.items.length === 0 || state.isSubmitting) return;

    state.isSubmitting = true;
    els.confirmOrderBtn.disabled = true;
    els.confirmOrderBtn.textContent = 'Saving Order…';
    hideAlert();

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: state.selectedTable,
          items: summary.items.map((i) => ({
            drinkId: i.DrinkId,
            quantity: i.Quantity
          }))
        })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Could not save order.');
      }

      state.savedOrder = payload;
      renderInvoice();
      updateTabsState();
      showAlert(
        `Order ${payload.InvoiceNumber} confirmed for Table ${payload.TableNumber}!`,
        'success'
      );
    } catch (err) {
      showAlert(err.message || 'Network error while saving order.');
    } finally {
      state.isSubmitting = false;
      els.confirmOrderBtn.textContent = 'Confirm & Save Order';
      els.confirmOrderBtn.disabled = false;
    }
  }

  function resetOrder() {
    state.selectedTable = null;
    state.cart.clear();
    state.savedOrder = null;
    state.activeCategory = 'All';
    state.searchQuery = '';
    els.drinkSearchInput.value = '';
    renderTables();
    renderCategories();
    renderDrinks();
    switchTab('table');
  }

  // Recent Orders Drawer
  async function openHistoryDrawer() {
    els.historyDrawerBackdrop.classList.remove('hidden');
    els.historyDrawer.classList.remove('hidden');
    els.historyList.innerHTML = '<p class="empty-note">Loading recent orders…</p>';

    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load orders.');

      if (!data.orders || data.orders.length === 0) {
        els.historyList.innerHTML = '<p class="empty-note">No orders placed yet.</p>';
        return;
      }

      els.historyList.innerHTML = data.orders
        .map((order) => {
          const lines = (order.Items || [])
            .map((i) => `${i.Quantity}× ${escapeHtml(i.DrinkName)} (${formatMoney(i.UnitPrice)})`)
            .join(', ');
          return `
            <div class="history-item">
              <div class="history-item-top">
                <strong class="mono">${escapeHtml(order.InvoiceNumber)}</strong>
                <span class="mono"><strong>${formatMoney(order.TotalAmount)}</strong></span>
              </div>
              <div class="history-item-lines">${lines}</div>
              <div class="history-item-foot">
                <span>Table ${order.TableNumber}</span>
                <span>${new Date(order.CreatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>
          `;
        })
        .join('');
    } catch (err) {
      els.historyList.innerHTML = `<p class="empty-note">${escapeHtml(err.message)}</p>`;
    }
  }

  function closeHistoryDrawer() {
    els.historyDrawerBackdrop.classList.add('hidden');
    els.historyDrawer.classList.add('hidden');
  }

  // Initial Data Load
  async function loadInitialData() {
    els.tablesGrid.innerHTML = '<div class="skeleton"></div>'.repeat(6);
    els.drinksGrid.innerHTML = '<div class="skeleton"></div>'.repeat(4);

    try {
      const [healthRes, tablesRes, drinksRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/tables'),
        fetch('/api/drinks')
      ]);

      const health = await healthRes.json();
      const tablesData = await tablesRes.json();
      const drinksData = await drinksRes.json();

      if (health?.db?.connected) {
        els.dbStatusBadge.classList.add('connected');
        els.dbStatusText.textContent = 'SQL Server';
      } else {
        els.dbStatusBadge.classList.add('demo');
        els.dbStatusText.textContent = 'Demo Mode';
      }

      state.tables = tablesData.tables || [];
      state.drinks = drinksData.drinks || [];

      renderTables();
      renderCategories();
      renderDrinks();
      updateTabsState();
    } catch (err) {
      showAlert('Failed to connect to the server. Make sure the ASP.NET Core server is running.');
      els.tablesGrid.innerHTML = '<p class="empty-note">Could not load tables.</p>';
    }
  }

  // Event Listeners
  function bindEvents() {
    els.alertCloseBtn.addEventListener('click', hideAlert);

    Object.entries(els.tabBtns).forEach(([tabName, btn]) => {
      btn.addEventListener('click', () => switchTab(tabName));
    });

    els.tablesGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.table-card');
      if (!card) return;
      const num = Number.parseInt(card.dataset.tableNumber, 10);
      if (state.savedOrder) {
        state.savedOrder = null;
      }
      state.selectedTable = num;
      renderTables();
      updateTabsState();
    });

    els.nextToDrinksBtn.addEventListener('click', () => switchTab('drinks'));
    els.backToTableBtn.addEventListener('click', () => switchTab('table'));
    els.goToInvoiceBtn.addEventListener('click', () => switchTab('invoice'));
    els.backToDrinksBtn.addEventListener('click', () => switchTab('drinks'));

    els.categoryFilters.addEventListener('click', (e) => {
      const pill = e.target.closest('.cat-pill');
      if (!pill) return;
      state.activeCategory = pill.dataset.category;
      renderCategories();
      renderDrinks();
    });

    els.drinkSearchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderDrinks();
    });

    els.drinksGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const drinkId = Number.parseInt(btn.dataset.drinkId, 10);
      const delta = btn.dataset.action === 'inc' ? 1 : -1;
      adjustDrinkQty(drinkId, delta);
    });

    els.confirmOrderBtn.addEventListener('click', confirmOrder);
    els.printInvoiceBtn.addEventListener('click', () => window.print());
    els.newOrderBtn.addEventListener('click', resetOrder);

    els.openHistoryBtn.addEventListener('click', openHistoryDrawer);
    els.closeHistoryBtn.addEventListener('click', closeHistoryDrawer);
    els.historyDrawerBackdrop.addEventListener('click', closeHistoryDrawer);
  }

  bindEvents();
  loadInitialData();
})();
