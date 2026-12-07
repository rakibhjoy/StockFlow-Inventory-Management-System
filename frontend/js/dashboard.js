let quickStockType = 'STOCK_IN';
let dashboardProducts = [];

const CATEGORY_GRADIENTS = [
  'linear-gradient(90deg, #34d399, #ffd60a)',
  'linear-gradient(90deg, #38bdf8, #818cf8)',
  'linear-gradient(90deg, #ff3b6b, #ff9966)',
  'linear-gradient(90deg, #a855f7, #38bdf8)',
  'linear-gradient(90deg, #ffb340, #ff5e8a)'
];

document.addEventListener('DOMContentLoaded', () => {
  startLiveClock();
  loadDashboard();

  document.getElementById('quickStockBtn')?.addEventListener('click', () => openQuickStockModal('STOCK_IN'));
  document.getElementById('qsBtnIn')?.addEventListener('click', () => setQuickStockType('STOCK_IN'));
  document.getElementById('qsBtnOut')?.addEventListener('click', () => setQuickStockType('STOCK_OUT'));
  document.getElementById('quickStockForm')?.addEventListener('submit', handleQuickStockSubmit);
});

function startLiveClock() {
  const update = () => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const dateStr = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    const clockEl = document.getElementById('liveClock');
    const dateEl = document.getElementById('liveDate');
    if (clockEl) clockEl.textContent = timeStr;
    if (dateEl) dateEl.textContent = dateStr;
  };
  update();
  setInterval(update, 15000);
}

async function loadDashboard() {
  try {
    const data = await API.getDashboard();

    const totalProducts = data.totalProducts || 0;
    const totalStock = data.totalStockQuantity || 0;
    const totalCategories = data.totalCategories || 0;
    const lowStockCount = data.lowStockCount || 0;
    const costVal = Number(data.totalInventoryValue || 0);
    const retailVal = Number(data.totalRetailValue || 0);
    const profitVal = Math.max(0, retailVal - costVal);

    // Floating Top Status Pills
    document.getElementById('pillProducts').textContent = `${Utils.formatNumber(totalProducts)} SKUs`;
    document.getElementById('pillCategories').textContent = `${Utils.formatNumber(totalCategories)} Groups`;
    document.getElementById('pillLowStock').textContent = `${Utils.formatNumber(lowStockCount)} Alerts`;
    document.getElementById('pillPendingPos').textContent = `${Utils.formatNumber(data.pendingOrdersCount || 0)} Orders`;
    document.getElementById('heroStockChip').textContent = `${Utils.formatNumber(totalStock)} units`;

    // Center 2x2 Glass Tiles
    document.getElementById('statTotalProducts').textContent = Utils.formatNumber(totalProducts);
    document.getElementById('statTotalStock').textContent = Utils.formatNumber(totalStock);
    document.getElementById('statInventoryValue').textContent = Utils.formatCurrency(costVal);
    document.getElementById('statPotentialProfit').textContent = Utils.formatCurrency(profitVal);
    document.getElementById('tileRetailSub').textContent = `Retail: ${Utils.formatCurrency(retailVal)}`;
    document.getElementById('tileStockSub').textContent = `Across ${totalCategories} categories`;

    // Glowing Pill Slider Bars
    const healthyCount = Math.max(0, totalProducts - lowStockCount);
    const healthyPct = totalProducts > 0 ? Math.round((healthyCount / totalProducts) * 100) : 100;
    const marginPct = retailVal > 0 ? Math.round((profitVal / retailVal) * 100) : 0;
    const costPct = retailVal > 0 ? Math.round((costVal / retailVal) * 100) : 0;

    setSlider('sliderProducts', Math.max(22, healthyPct), `${healthyPct}% OK`);
    setSlider('sliderStock', Math.min(100, Math.max(25, Math.round((totalStock / Math.max(totalProducts * 30, 1)) * 100))), `${totalStock}`);
    setSlider('sliderCost', Math.max(24, costPct), `${costPct}%`);
    setSlider('sliderProfit', Math.max(24, marginPct), `${marginPct}%`);

    // Circular Arc Gauges (216 is full 270-degree arc length for r=46)
    setGauge('marginGaugeArc', marginPct);
    document.getElementById('marginGaugeVal').textContent = `${marginPct}%`;
    document.getElementById('marginGaugeSub').textContent = Utils.formatCurrency(profitVal);

    setGauge('healthGaugeArc', healthyPct);
    document.getElementById('healthGaugeVal').textContent = `${healthyPct}%`;
    document.getElementById('healthGaugeSub').textContent = `${lowStockCount} low stock`;

    // Render Category Bars, Stock Flow, Low Stock Alerts & Recent Activities
    renderCategoryOverview(data.categoryOverview || []);
    renderStockFlow(data.recentActivities || []);
    renderLowStockTable(data.lowStockProducts || []);
    renderRecentActivities(data.recentActivities || []);
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to load dashboard');
  }
}

function setSlider(id, pct, label) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.width = `${Math.min(100, Math.max(18, pct))}%`;
  el.textContent = label;
}

function setGauge(arcId, pct) {
  const arc = document.getElementById(arcId);
  if (!arc) return;
  const maxArc = 216;
  const clamped = Math.min(100, Math.max(0, pct));
  const offset = maxArc - (maxArc * clamped) / 100;
  arc.style.strokeDashoffset = offset;
}

function renderCategoryOverview(items) {
  const container = document.getElementById('categoryOverviewContainer');
  if (!items.length) {
    container.innerHTML = '<div class="empty-state" style="padding:18px;">No categories yet.</div>';
    return;
  }

  const maxStock = Math.max(...items.map((i) => i.totalStock), 1);

  container.innerHTML = items
    .map((item, idx) => {
      const pct = Math.max(10, Math.round((item.totalStock / maxStock) * 100));
      const grad = CATEGORY_GRADIENTS[idx % CATEGORY_GRADIENTS.length];
      return `
        <div class="cat-bar-row" title="${Utils.escapeHtml(item.categoryName)}: ${item.productCount} products · ${Utils.formatCurrency(item.inventoryValue)}">
          <span class="cat-bar-name">${Utils.escapeHtml(item.categoryName)}</span>
          <div class="cat-bar-track">
            <div class="cat-bar-fill" style="width:${pct}%; background:${grad};"></div>
          </div>
          <span class="cat-bar-val">${Utils.formatNumber(item.totalStock)} u</span>
        </div>
      `;
    })
    .join('');
}

function renderStockFlow(activities) {
  let inUnits = 0;
  let outUnits = 0;
  activities.forEach((tx) => {
    if (tx.type === 'STOCK_IN') inUnits += tx.quantity;
    else outUnits += tx.quantity;
  });

  const total = inUnits + outUnits;
  const inPct = total > 0 ? Math.round((inUnits / total) * 100) : 50;
  const outPct = total > 0 ? 100 - inPct : 50;

  document.getElementById('flowBarIn').style.width = `${inPct}%`;
  document.getElementById('flowBarOut').style.width = `${outPct}%`;
  document.getElementById('flowInUnits').textContent = Utils.formatNumber(inUnits);
  document.getElementById('flowOutUnits').textContent = Utils.formatNumber(outUnits);
}

function renderLowStockTable(products) {
  const tbody = document.getElementById('lowStockTableBody');
  if (!products.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-state">All products are sufficiently stocked.</td></tr>';
    return;
  }

  tbody.innerHTML = products
    .slice(0, 5)
    .map(
      (p) => `
      <tr>
        <td>
          <div class="font-medium">${Utils.escapeHtml(p.name)}</div>
          <div class="font-mono text-muted">${Utils.escapeHtml(p.sku)}</div>
        </td>
        <td class="text-right">
          <span class="badge ${p.quantity === 0 ? 'badge-danger' : 'badge-warning'}">${p.quantity}</span>
        </td>
        <td class="text-right text-muted">${p.reorderLevel}</td>
        <td class="text-right">
          <button type="button" class="btn btn-outline btn-sm" onclick="openQuickStockModal('STOCK_IN', ${p.id})">Restock</button>
        </td>
      </tr>
    `
    )
    .join('');
}

function renderRecentActivities(activities) {
  const tbody = document.getElementById('recentActivityBody');
  if (!activities.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No stock transactions recorded yet.</td></tr>';
    return;
  }

  tbody.innerHTML = activities
    .map((tx) => {
      const isIn = tx.type === 'STOCK_IN';
      return `
        <tr>
          <td class="text-muted">${Utils.formatDateTime(tx.transactionDate)}</td>
          <td>
            <div class="font-medium">${Utils.escapeHtml(tx.productName)}</div>
            <div class="font-mono text-muted">${Utils.escapeHtml(tx.productSku)}</div>
          </td>
          <td>
            <span class="badge ${isIn ? 'badge-success' : 'badge-danger'}">
              ${isIn ? 'Stock In' : 'Stock Out'}
            </span>
          </td>
          <td class="text-right font-semibold" style="color: ${isIn ? 'var(--apple-green)' : 'var(--apple-red)'}">
            ${isIn ? '+' : '-'}${tx.quantity}
          </td>
          <td class="text-right text-muted">${tx.previousQuantity} &rarr; <strong style="color:var(--text-primary);">${tx.newQuantity}</strong></td>
          <td class="text-right">${tx.unitPrice != null ? Utils.formatCurrency(tx.unitPrice) : '—'}</td>
          <td class="font-mono text-muted">${Utils.escapeHtml(tx.referenceNumber || '—')}</td>
        </tr>
      `;
    })
    .join('');
}

async function openQuickStockModal(type = 'STOCK_IN', productId = '') {
  setQuickStockType(type);
  document.getElementById('quickStockForm').reset();
  document.getElementById('qsQuantity').value = 5;
  Utils.openModal('quickStockModal');

  const qsSelect = document.getElementById('qsProduct');
  if (qsSelect && !dashboardProducts.length) {
    qsSelect.innerHTML = '<option value="">Loading products...</option>';
    try {
      dashboardProducts = (await API.getProducts()) || [];
      qsSelect.innerHTML =
        '<option value="">Select product...</option>' +
        dashboardProducts
          .map((p) => `<option value="${p.id}">${Utils.escapeHtml(p.name)} (${p.quantity} avail.)</option>`)
          .join('');
    } catch (err) {
      Utils.toast(err.message, 'error', 'Failed to load products');
    }
  }
  if (productId && qsSelect) {
    qsSelect.value = String(productId);
  }
}

function setQuickStockType(type) {
  quickStockType = type;
  const btnIn = document.getElementById('qsBtnIn');
  const btnOut = document.getElementById('qsBtnOut');
  const submitBtn = document.getElementById('qsSubmitBtn');
  if (type === 'STOCK_IN') {
    btnIn.className = 'segmented-btn active-in';
    btnOut.className = 'segmented-btn';
    submitBtn.className = 'btn btn-success';
    submitBtn.textContent = 'Confirm Stock In';
  } else {
    btnIn.className = 'segmented-btn';
    btnOut.className = 'segmented-btn active-out';
    submitBtn.className = 'btn btn-danger';
    submitBtn.textContent = 'Confirm Stock Out';
  }
}

async function handleQuickStockSubmit(e) {
  e.preventDefault();
  const productId = Number(document.getElementById('qsProduct').value);
  const quantity = Number(document.getElementById('qsQuantity').value);
  const referenceNumber = document.getElementById('qsRef').value.trim() || null;
  const notes = document.getElementById('qsNotes').value.trim() || null;

  const btn = document.getElementById('qsSubmitBtn');
  btn.disabled = true;

  try {
    const payload = { productId, quantity, unitPrice: null, referenceNumber, notes };
    const res = quickStockType === 'STOCK_IN' ? await API.stockIn(payload) : await API.stockOut(payload);
    Utils.toast(
      `${quickStockType === 'STOCK_IN' ? 'Added +' : 'Removed -'}${res.quantity} units (${res.productName}). New stock: ${res.newQuantity}.`
    );
    Utils.closeModal('quickStockModal');
    dashboardProducts = [];
    await loadDashboard();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Stock update failed');
  } finally {
    btn.disabled = false;
  }
}
