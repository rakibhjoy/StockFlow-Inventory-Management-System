let activeTab = 'product-stock';
let reportCache = {
  'product-stock': [],
  'low-stock': [],
  'purchase-history': [],
  'stock-movement': []
};

document.addEventListener('DOMContentLoaded', async () => {
  await loadInventoryValuation();
  await loadTabReport('product-stock');

  document.getElementById('reportTabs').addEventListener('click', async (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    document.querySelectorAll('#reportTabs .tab-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeTab = btn.dataset.tab;
    await loadTabReport(activeTab);
  });

  document.getElementById('exportCsvBtn').addEventListener('click', exportActiveReportCsv);
});

async function loadInventoryValuation() {
  try {
    const val = await API.getInventoryValueReport();
    document.getElementById('repCostValue').textContent = Utils.formatCurrency(val.totalPurchaseValue);
    document.getElementById('repRetailValue').textContent = Utils.formatCurrency(val.totalSellingValue);
    document.getElementById('repProfitValue').textContent = Utils.formatCurrency(val.potentialProfit);
    document.getElementById('repTotalUnits').textContent = Utils.formatNumber(val.totalUnits);
    document.getElementById('repTotalProductsMeta').textContent = `Across ${Utils.formatNumber(val.totalProducts)} products`;
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to load valuation report');
  }
}

async function loadTabReport(tab) {
  const thead = document.getElementById('reportTableHead');
  const tbody = document.getElementById('reportTableBody');
  const titleEl = document.getElementById('reportTableTitle');
  const subEl = document.getElementById('reportTableSubtitle');

  tbody.innerHTML = '<tr><td colspan="8" class="empty-state">Loading report...</td></tr>';

  try {
    if (tab === 'product-stock') {
      titleEl.textContent = 'Product Stock Report';
      subEl.textContent = 'Current stock levels, unit pricing, and total inventory value by product';
      const data = await API.getProductStockReport();
      reportCache[tab] = data;

      thead.innerHTML = `
        <tr>
          <th>Product</th><th>SKU</th><th>Category</th>
          <th class="text-right">Qty</th><th class="text-right">Cost</th>
          <th class="text-right">Selling</th><th class="text-right">Cost Value</th><th class="text-right">Retail Value</th>
        </tr>`;
      tbody.innerHTML = data.length
        ? data
            .map(
              (p) => `
          <tr>
            <td class="font-medium">${Utils.escapeHtml(p.name)}</td>
            <td class="font-mono text-muted">${Utils.escapeHtml(p.sku)}</td>
            <td>${Utils.escapeHtml(p.categoryName)}</td>
            <td class="text-right font-semibold">${Utils.formatNumber(p.quantity)}</td>
            <td class="text-right">${Utils.formatCurrency(p.purchasePrice)}</td>
            <td class="text-right">${Utils.formatCurrency(p.sellingPrice)}</td>
            <td class="text-right font-medium">${Utils.formatCurrency(p.stockValue)}</td>
            <td class="text-right font-medium">${Utils.formatCurrency(p.retailValue)}</td>
          </tr>`
            )
            .join('')
        : '<tr><td colspan="8" class="empty-state">No products available.</td></tr>';
    } else if (tab === 'low-stock') {
      titleEl.textContent = 'Low-Stock Report';
      subEl.textContent = 'Products at or below their configured reorder threshold';
      const data = await API.getLowStockReport();
      reportCache[tab] = data;

      thead.innerHTML = `
        <tr>
          <th>Product</th><th>SKU</th><th>Category</th>
          <th class="text-right">Current Qty</th><th class="text-right">Reorder Level</th>
          <th class="text-right">Shortage</th><th>Status</th>
        </tr>`;
      tbody.innerHTML = data.length
        ? data
            .map(
              (p) => `
          <tr>
            <td class="font-medium">${Utils.escapeHtml(p.name)}</td>
            <td class="font-mono text-muted">${Utils.escapeHtml(p.sku)}</td>
            <td>${Utils.escapeHtml(p.categoryName)}</td>
            <td class="text-right font-semibold">${p.quantity}</td>
            <td class="text-right text-muted">${p.reorderLevel}</td>
            <td class="text-right font-semibold" style="color:var(--danger);">${Math.max(0, p.reorderLevel - p.quantity)}</td>
            <td>${Utils.stockStatusBadge(p)}</td>
          </tr>`
            )
            .join('')
        : '<tr><td colspan="7" class="empty-state">Great news! No products are currently low in stock.</td></tr>';
    } else if (tab === 'purchase-history') {
      titleEl.textContent = 'Purchase History Report';
      subEl.textContent = 'All procurement purchase orders and fulfillment statuses';
      const data = await API.getPurchaseHistoryReport();
      reportCache[tab] = data;

      thead.innerHTML = `
        <tr>
          <th>Order #</th><th>Supplier</th><th>Order Date</th><th>Received Date</th>
          <th class="text-right">Items</th><th class="text-right">Units</th>
          <th class="text-right">Total Amount</th><th>Status</th>
        </tr>`;
      tbody.innerHTML = data.length
        ? data
            .map(
              (po) => `
          <tr>
            <td class="font-mono font-semibold">${Utils.escapeHtml(po.orderNumber)}</td>
            <td class="font-medium">${Utils.escapeHtml(po.supplierName)}</td>
            <td class="text-muted">${Utils.formatDate(po.orderDate)}</td>
            <td class="text-muted">${po.receivedDate ? Utils.formatDate(po.receivedDate) : '—'}</td>
            <td class="text-right">${po.totalItems}</td>
            <td class="text-right">${Utils.formatNumber(po.totalUnits)}</td>
            <td class="text-right font-semibold">${Utils.formatCurrency(po.totalAmount)}</td>
            <td>${Utils.procurementStatusBadge(po.status)}</td>
          </tr>`
            )
            .join('')
        : '<tr><td colspan="8" class="empty-state">No purchase orders recorded yet.</td></tr>';
    } else if (tab === 'stock-movement') {
      titleEl.textContent = 'Stock Movement History';
      subEl.textContent = 'Complete audit log of all stock-in and stock-out transactions';
      const data = await API.getStockMovementReport();
      reportCache[tab] = data;

      thead.innerHTML = `
        <tr>
          <th>Date</th><th>Product</th><th>SKU</th><th>Type</th>
          <th class="text-right">Qty</th><th class="text-right">Before &rarr; After</th>
          <th>Reference</th><th>Notes</th>
        </tr>`;
      tbody.innerHTML = data.length
        ? data
            .map((tx) => {
              const isIn = tx.type === 'STOCK_IN';
              return `
          <tr>
            <td class="text-muted">${Utils.formatDateTime(tx.transactionDate)}</td>
            <td class="font-medium">${Utils.escapeHtml(tx.productName)}</td>
            <td class="font-mono text-muted">${Utils.escapeHtml(tx.productSku)}</td>
            <td><span class="badge ${isIn ? 'badge-success' : 'badge-danger'}">${isIn ? 'Stock In' : 'Stock Out'}</span></td>
            <td class="text-right font-semibold" style="color:${isIn ? 'var(--success)' : 'var(--danger)'}">${isIn ? '+' : '-'}${tx.quantity}</td>
            <td class="text-right text-muted">${tx.previousQuantity} &rarr; <strong>${tx.newQuantity}</strong></td>
            <td class="font-mono text-muted">${Utils.escapeHtml(tx.referenceNumber || '—')}</td>
            <td class="text-muted">${Utils.escapeHtml(tx.notes || '—')}</td>
          </tr>`;
            })
            .join('')
        : '<tr><td colspan="8" class="empty-state">No stock movements recorded yet.</td></tr>';
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-state">${Utils.escapeHtml(err.message)}</td></tr>`;
    Utils.toast(err.message, 'error', 'Failed to load report');
  }
}

function exportActiveReportCsv() {
  const data = reportCache[activeTab] || [];
  if (!data.length) {
    Utils.toast('No data to export for the current report.', 'warning');
    return;
  }

  if (activeTab === 'product-stock') {
    Utils.exportCsv(
      'product-stock-report.csv',
      ['Product', 'SKU', 'Category', 'Quantity', 'Purchase Price', 'Selling Price', 'Cost Value', 'Retail Value'],
      data.map((p) => [p.name, p.sku, p.categoryName, p.quantity, p.purchasePrice, p.sellingPrice, p.stockValue, p.retailValue])
    );
  } else if (activeTab === 'low-stock') {
    Utils.exportCsv(
      'low-stock-report.csv',
      ['Product', 'SKU', 'Category', 'Current Qty', 'Reorder Level'],
      data.map((p) => [p.name, p.sku, p.categoryName, p.quantity, p.reorderLevel])
    );
  } else if (activeTab === 'purchase-history') {
    Utils.exportCsv(
      'purchase-history-report.csv',
      ['Order Number', 'Supplier', 'Order Date', 'Received Date', 'Total Items', 'Total Units', 'Total Amount', 'Status'],
      data.map((po) => [po.orderNumber, po.supplierName, po.orderDate, po.receivedDate || '', po.totalItems, po.totalUnits, po.totalAmount, po.status])
    );
  } else if (activeTab === 'stock-movement') {
    Utils.exportCsv(
      'stock-movement-report.csv',
      ['Date', 'Product', 'SKU', 'Type', 'Quantity', 'Previous Qty', 'New Qty', 'Unit Price', 'Reference', 'Notes'],
      data.map((tx) => [tx.transactionDate, tx.productName, tx.productSku, tx.type, tx.quantity, tx.previousQuantity, tx.newQuantity, tx.unitPrice || '', tx.referenceNumber || '', tx.notes || ''])
    );
  }
  Utils.toast('CSV report downloaded.');
}

