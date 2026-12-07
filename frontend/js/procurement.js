let poList = [];
let suppliers = [];
let products = [];
let activeStatus = '';

document.addEventListener('DOMContentLoaded', async () => {
  await Promise.all([loadSuppliers(), loadProducts(), loadPurchaseOrders()]);

  document.getElementById('poStatusTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    document.querySelectorAll('#poStatusTabs .tab-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeStatus = btn.dataset.status || '';
    loadPurchaseOrders();
  });

  document.getElementById('newPoBtn').addEventListener('click', openCreatePoModal);
  document.getElementById('addPoItemRowBtn').addEventListener('click', () => addPoItemRow());
  document.getElementById('poForm').addEventListener('submit', handleCreatePo);

  document.getElementById('manageSuppliersBtn').addEventListener('click', () => {
    Utils.openModal('suppliersModal');
  });
  document.getElementById('supplierForm').addEventListener('submit', handleAddSupplier);
});

async function loadSuppliers() {
  try {
    suppliers = await API.getSuppliers();
    const select = document.getElementById('poSupplier');
    select.innerHTML =
      '<option value="">Select supplier...</option>' +
      suppliers.map((s) => `<option value="${s.id}">${Utils.escapeHtml(s.name)}</option>`).join('');
    renderSuppliersTable();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to load suppliers');
  }
}

async function loadProducts() {
  try {
    products = await API.getProducts();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to load products');
  }
}

async function loadPurchaseOrders() {
  try {
    poList = await API.getProcurements(activeStatus);
    renderPoTable(poList);
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to load purchase orders');
  }
}

function renderPoTable(orders) {
  const tbody = document.getElementById('poTableBody');
  if (!orders.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No purchase orders found.</td></tr>';
    return;
  }

  tbody.innerHTML = orders
    .map((po) => {
      const isPending = po.status === 'PENDING';
      const canDelete = po.status !== 'RECEIVED';
      return `
        <tr>
          <td class="font-mono font-semibold">${Utils.escapeHtml(po.orderNumber)}</td>
          <td>
            <div class="font-medium">${Utils.escapeHtml(po.supplierName)}</div>
            <div class="text-muted" style="font-size:12px;">${Utils.escapeHtml(po.supplierEmail || po.supplierPhone || '')}</div>
          </td>
          <td class="text-muted">
            <div>${Utils.formatDate(po.orderDate)}</div>
            ${po.receivedDate ? `<div style="font-size:11.5px;color:var(--success);">Received ${Utils.formatDate(po.receivedDate)}</div>` : ''}
          </td>
          <td class="text-right">${po.totalItems} item${po.totalItems === 1 ? '' : 's'} · <strong>${Utils.formatNumber(po.totalUnits)}</strong> units</td>
          <td class="text-right font-semibold">${Utils.formatCurrency(po.totalAmount)}</td>
          <td>${Utils.procurementStatusBadge(po.status)}</td>
          <td class="text-right">
            <div class="table-actions">
              <button class="btn btn-outline btn-sm" onclick="viewPoDetails(${po.id})">View</button>
              ${
                isPending
                  ? `<button class="btn btn-success btn-sm" onclick="changePoStatus(${po.id}, 'RECEIVED', '${Utils.escapeHtml(po.orderNumber)}')">Receive</button>
                     <button class="btn btn-ghost btn-sm" style="color:var(--warning);" onclick="changePoStatus(${po.id}, 'CANCELLED', '${Utils.escapeHtml(po.orderNumber)}')">Cancel</button>`
                  : ''
              }
              ${
                canDelete
                  ? `<button class="btn btn-ghost btn-sm" style="color:var(--danger);" onclick="deletePo(${po.id}, '${Utils.escapeHtml(po.orderNumber)}')">Delete</button>`
                  : ''
              }
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function openCreatePoModal() {
  document.getElementById('poForm').reset();
  document.getElementById('poItemsContainer').innerHTML = '';
  addPoItemRow();
  recalculatePoTotal();
  Utils.openModal('createPoModal');
}

function addPoItemRow() {
  const container = document.getElementById('poItemsContainer');
  const row = document.createElement('div');
  row.className = 'po-item-row';

  const productOptions =
    '<option value="">Select product...</option>' +
    products
      .map(
        (p) =>
          `<option value="${p.id}" data-price="${p.purchasePrice}">${Utils.escapeHtml(p.name)} (${Utils.escapeHtml(p.sku)})</option>`
      )
      .join('');

  row.innerHTML = `
    <select class="form-select po-item-product" required>${productOptions}</select>
    <input type="number" class="form-control po-item-qty" min="1" step="1" value="1" required>
    <input type="number" class="form-control po-item-price" min="0" step="0.01" value="0.00" required>
    <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger);" title="Remove">&times;</button>
  `;

  const prodSelect = row.querySelector('.po-item-product');
  const qtyInput = row.querySelector('.po-item-qty');
  const priceInput = row.querySelector('.po-item-price');
  const removeBtn = row.querySelector('button');

  prodSelect.addEventListener('change', () => {
    const selected = prodSelect.options[prodSelect.selectedIndex];
    if (selected && selected.dataset.price) {
      priceInput.value = Number(selected.dataset.price).toFixed(2);
    }
    recalculatePoTotal();
  });
  qtyInput.addEventListener('input', recalculatePoTotal);
  priceInput.addEventListener('input', recalculatePoTotal);
  removeBtn.addEventListener('click', () => {
    if (container.children.length > 1) {
      row.remove();
      recalculatePoTotal();
    }
  });

  container.appendChild(row);
}

function recalculatePoTotal() {
  let total = 0;
  document.querySelectorAll('#poItemsContainer .po-item-row').forEach((row) => {
    const qty = Number(row.querySelector('.po-item-qty').value || 0);
    const price = Number(row.querySelector('.po-item-price').value || 0);
    total += qty * price;
  });
  document.getElementById('poTotalPreview').textContent = Utils.formatCurrency(total);
}

async function handleCreatePo(e) {
  e.preventDefault();
  const supplierId = Number(document.getElementById('poSupplier').value);
  const orderNumber = document.getElementById('poNumber').value.trim() || null;
  const notes = document.getElementById('poNotes').value.trim() || null;

  const items = [];
  document.querySelectorAll('#poItemsContainer .po-item-row').forEach((row) => {
    const productId = Number(row.querySelector('.po-item-product').value);
    const quantity = Number(row.querySelector('.po-item-qty').value);
    const unitPrice = Number(row.querySelector('.po-item-price').value);
    if (productId && quantity > 0) {
      items.push({ productId, quantity, unitPrice });
    }
  });

  if (!items.length) {
    Utils.toast('Please add at least one valid product item.', 'warning');
    return;
  }

  const btn = document.getElementById('savePoBtn');
  btn.disabled = true;

  try {
    const created = await API.createProcurement({ supplierId, orderNumber, notes, items });
    Utils.toast(`Purchase Order ${created.orderNumber} created (Pending).`);
    Utils.closeModal('createPoModal');
    await loadPurchaseOrders();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to create PO');
  } finally {
    btn.disabled = false;
  }
}

async function changePoStatus(id, newStatus, orderNumber) {
  const isReceive = newStatus === 'RECEIVED';
  const confirmed = await Utils.confirm({
    title: isReceive ? 'Mark Order as Received' : 'Cancel Purchase Order',
    message: isReceive
      ? `Marking "${orderNumber}" as RECEIVED will automatically add all ordered quantities to product inventory. Proceed?`
      : `Are you sure you want to cancel purchase order "${orderNumber}"?`,
    confirmText: isReceive ? 'Receive & Update Stock' : 'Cancel Order',
    danger: !isReceive
  });
  if (!confirmed) return;

  try {
    await API.updateProcurementStatus(id, newStatus);
    Utils.toast(
      isReceive
        ? `Order ${orderNumber} received! Product inventory has been updated.`
        : `Order ${orderNumber} has been cancelled.`
    );
    await loadPurchaseOrders();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Status update failed');
  }
}

async function deletePo(id, orderNumber) {
  const confirmed = await Utils.confirm({
    title: 'Delete Purchase Order',
    message: `Delete purchase order "${orderNumber}" permanently?`,
    confirmText: 'Delete',
    danger: true
  });
  if (!confirmed) return;

  try {
    await API.deleteProcurement(id);
    Utils.toast(`Purchase Order ${orderNumber} deleted.`);
    await loadPurchaseOrders();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Delete failed');
  }
}

function viewPoDetails(id) {
  const po = poList.find((o) => o.id === id);
  if (!po) return;

  document.getElementById('poDetailTitle').textContent = `Purchase Order ${po.orderNumber}`;
  document.getElementById('poDetailBody').innerHTML = `
    <div class="form-row" style="margin-bottom:16px;">
      <div>
        <div class="text-muted" style="font-size:12px;">Supplier</div>
        <div class="font-semibold">${Utils.escapeHtml(po.supplierName)}</div>
        <div class="text-muted" style="font-size:12.5px;">${Utils.escapeHtml(po.supplierEmail || '—')} · ${Utils.escapeHtml(po.supplierPhone || '—')}</div>
      </div>
      <div style="text-align:right;">
        <div>${Utils.procurementStatusBadge(po.status)}</div>
        <div class="text-muted" style="font-size:12px; margin-top:6px;">Ordered: ${Utils.formatDateTime(po.orderDate)}</div>
        ${po.receivedDate ? `<div style="font-size:12px; color:var(--success);">Received: ${Utils.formatDateTime(po.receivedDate)}</div>` : ''}
      </div>
    </div>

    ${po.notes ? `<p class="text-muted" style="margin-bottom:14px;"><strong>Notes:</strong> ${Utils.escapeHtml(po.notes)}</p>` : ''}

    <div class="table-responsive" style="border:1px solid var(--border-color); border-radius:var(--radius-md);">
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>SKU</th>
            <th class="text-right">Qty</th>
            <th class="text-right">Unit Cost</th>
            <th class="text-right">Line Total</th>
          </tr>
        </thead>
        <tbody>
          ${po.items
            .map(
              (item) => `
            <tr>
              <td class="font-medium">${Utils.escapeHtml(item.productName)}</td>
              <td class="font-mono text-muted">${Utils.escapeHtml(item.productSku)}</td>
              <td class="text-right">${Utils.formatNumber(item.quantity)}</td>
              <td class="text-right">${Utils.formatCurrency(item.unitPrice)}</td>
              <td class="text-right font-semibold">${Utils.formatCurrency(item.lineTotal)}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </div>
    <div style="text-align:right; margin-top:14px; font-size:16px; font-weight:700;">
      Total Amount: ${Utils.formatCurrency(po.totalAmount)}
    </div>
  `;
  Utils.openModal('poDetailModal');
}

function renderSuppliersTable() {
  const tbody = document.getElementById('suppliersTableBody');
  if (!suppliers.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-state">No suppliers added yet.</td></tr>';
    return;
  }

  tbody.innerHTML = suppliers
    .map(
      (s) => `
      <tr>
        <td>
          <div class="font-medium">${Utils.escapeHtml(s.name)}</div>
          <div class="text-muted" style="font-size:12px;">${Utils.escapeHtml(s.address || '')}</div>
        </td>
        <td>${Utils.escapeHtml(s.contactPerson || '—')}</td>
        <td class="text-muted">
          <div>${Utils.escapeHtml(s.email || '—')}</div>
          <div style="font-size:12px;">${Utils.escapeHtml(s.phone || '')}</div>
        </td>
        <td class="text-right">
          <button class="btn btn-ghost btn-sm" style="color:var(--danger);" onclick="deleteSupplier(${s.id}, '${Utils.escapeHtml(s.name)}')">Delete</button>
        </td>
      </tr>
    `
    )
    .join('');
}

async function handleAddSupplier(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('supName').value.trim(),
    contactPerson: document.getElementById('supContact').value.trim() || null,
    email: document.getElementById('supEmail').value.trim() || null,
    phone: document.getElementById('supPhone').value.trim() || null,
    address: document.getElementById('supAddress').value.trim() || null
  };

  const btn = document.getElementById('saveSupplierBtn');
  btn.disabled = true;

  try {
    await API.createSupplier(payload);
    Utils.toast(`Supplier "${payload.name}" added.`);
    document.getElementById('supplierForm').reset();
    await loadSuppliers();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to add supplier');
  } finally {
    btn.disabled = false;
  }
}

async function deleteSupplier(id, name) {
  const confirmed = await Utils.confirm({
    title: 'Delete Supplier',
    message: `Remove supplier "${name}"? Suppliers linked to purchase orders cannot be deleted.`,
    confirmText: 'Delete',
    danger: true
  });
  if (!confirmed) return;

  try {
    await API.deleteSupplier(id);
    Utils.toast(`Supplier "${name}" removed.`);
    await loadSuppliers();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Cannot delete supplier');
  }
}

