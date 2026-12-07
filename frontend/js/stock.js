let stockProducts = [];
let movementType = 'STOCK_IN';

document.addEventListener('DOMContentLoaded', async () => {
  await loadProducts();
  applyUrlPrefill();
  await loadTransactions();

  document.getElementById('btnTypeIn').addEventListener('click', () => setMovementType('STOCK_IN'));
  document.getElementById('btnTypeOut').addEventListener('click', () => setMovementType('STOCK_OUT'));
  document.getElementById('stockProduct').addEventListener('change', updateProductPreview);
  document.getElementById('stockForm').addEventListener('submit', handleStockSubmit);
  document.getElementById('filterProduct').addEventListener('change', loadTransactions);
  document.getElementById('filterType').addEventListener('change', loadTransactions);
});

function applyUrlPrefill() {
  const params = new URLSearchParams(window.location.search);
  const type = params.get('type');
  const productId = params.get('productId');
  if (type === 'STOCK_OUT') setMovementType('STOCK_OUT');
  if (productId) {
    document.getElementById('stockProduct').value = productId;
    updateProductPreview();
  }
}

function setMovementType(type) {
  movementType = type;
  const btnIn = document.getElementById('btnTypeIn');
  const btnOut = document.getElementById('btnTypeOut');
  const submitBtn = document.getElementById('submitStockBtn');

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
  updateProductPreview();
}

async function loadProducts() {
  try {
    stockProducts = await API.getProducts();
    const select = document.getElementById('stockProduct');
    const filterSelect = document.getElementById('filterProduct');
    const currentVal = select.value;

    select.innerHTML =
      '<option value="">Choose a product...</option>' +
      stockProducts
        .map(
          (p) =>
            `<option value="${p.id}">${Utils.escapeHtml(p.name)} (${Utils.escapeHtml(p.sku)}) — ${p.quantity} in stock</option>`
        )
        .join('');

    if (currentVal) select.value = currentVal;

    const currentFilter = filterSelect.value;
    filterSelect.innerHTML =
      '<option value="">All Products</option>' +
      stockProducts.map((p) => `<option value="${p.id}">${Utils.escapeHtml(p.name)}</option>`).join('');
    if (currentFilter) filterSelect.value = currentFilter;

    renderAvailabilityTable(stockProducts);
    updateProductPreview();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to load products');
  }
}

function updateProductPreview() {
  const productId = Number(document.getElementById('stockProduct').value);
  const box = document.getElementById('stockPreviewBox');
  const product = stockProducts.find((p) => p.id === productId);

  if (!product) {
    box.style.display = 'none';
    return;
  }

  box.style.display = 'flex';
  document.getElementById('previewCurrentStock').textContent = `${Utils.formatNumber(product.quantity)} units (min ${product.reorderLevel})`;
  document.getElementById('previewStatusBadge').innerHTML = Utils.stockStatusBadge(product);

  const unitPriceInput = document.getElementById('stockUnitPrice');
  unitPriceInput.value = movementType === 'STOCK_IN' ? product.purchasePrice : product.sellingPrice;
}

function renderAvailabilityTable(products) {
  const tbody = document.getElementById('availabilityTableBody');
  if (!products.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No products found.</td></tr>';
    return;
  }

  tbody.innerHTML = products
    .map(
      (p) => `
      <tr>
        <td class="font-medium">${Utils.escapeHtml(p.name)}</td>
        <td class="font-mono text-muted">${Utils.escapeHtml(p.sku)}</td>
        <td><span class="badge badge-neutral">${Utils.escapeHtml(p.categoryName)}</span></td>
        <td class="text-right font-semibold">${Utils.formatNumber(p.quantity)}</td>
        <td>${Utils.stockStatusBadge(p)}</td>
      </tr>
    `
    )
    .join('');
}

async function loadTransactions() {
  try {
    const productId = document.getElementById('filterProduct').value;
    const type = document.getElementById('filterType').value;
    const txs = await API.getStockTransactions({ productId, type });
    renderTransactionsTable(txs);
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to load stock history');
  }
}

function renderTransactionsTable(txs) {
  const tbody = document.getElementById('transactionsTableBody');
  if (!txs.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No stock transactions found.</td></tr>';
    return;
  }

  tbody.innerHTML = txs
    .map((tx) => {
      const isIn = tx.type === 'STOCK_IN';
      return `
        <tr>
          <td class="text-muted">${Utils.formatDateTime(tx.transactionDate)}</td>
          <td>
            <div class="font-medium">${Utils.escapeHtml(tx.productName)}</div>
            <div class="font-mono text-muted">${Utils.escapeHtml(tx.productSku)}</div>
          </td>
          <td><span class="badge ${isIn ? 'badge-success' : 'badge-danger'}">${isIn ? 'Stock In' : 'Stock Out'}</span></td>
          <td class="text-right font-semibold" style="color:${isIn ? 'var(--success)' : 'var(--danger)'}">
            ${isIn ? '+' : '-'}${tx.quantity}
          </td>
          <td class="text-right text-muted">${tx.previousQuantity} &rarr; <strong>${tx.newQuantity}</strong></td>
          <td class="text-right">${tx.unitPrice != null ? Utils.formatCurrency(tx.unitPrice) : '—'}</td>
          <td>
            <div class="font-mono text-muted">${Utils.escapeHtml(tx.referenceNumber || '—')}</div>
            ${tx.notes ? `<div class="text-muted" style="font-size:11.5px;">${Utils.escapeHtml(tx.notes)}</div>` : ''}
          </td>
        </tr>
      `;
    })
    .join('');
}

async function handleStockSubmit(e) {
  e.preventDefault();
  const productId = Number(document.getElementById('stockProduct').value);
  const quantity = Number(document.getElementById('stockQuantity').value);
  const unitPriceRaw = document.getElementById('stockUnitPrice').value;

  const payload = {
    productId,
    quantity,
    unitPrice: unitPriceRaw !== '' ? Number(unitPriceRaw) : null,
    referenceNumber: document.getElementById('stockReference').value.trim() || null,
    notes: document.getElementById('stockNotes').value.trim() || null
  };

  const btn = document.getElementById('submitStockBtn');
  btn.disabled = true;

  try {
    if (movementType === 'STOCK_IN') {
      const res = await API.stockIn(payload);
      Utils.toast(`Added +${res.quantity} units to ${res.productName}. New stock: ${res.newQuantity}.`);
    } else {
      const res = await API.stockOut(payload);
      Utils.toast(`Removed -${res.quantity} units from ${res.productName}. New stock: ${res.newQuantity}.`);
    }

    document.getElementById('stockQuantity').value = '';
    document.getElementById('stockReference').value = '';
    document.getElementById('stockNotes').value = '';

    await Promise.all([loadProducts(), loadTransactions()]);
  } catch (err) {
    Utils.toast(err.message, 'error', 'Stock update failed');
  } finally {
    btn.disabled = false;
  }
}

