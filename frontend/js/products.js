let allCategories = [];
let currentProducts = [];
let searchTimer = null;

document.addEventListener('DOMContentLoaded', async () => {
  await loadCategories();
  await loadProducts();

  document.getElementById('addProductBtn').addEventListener('click', openAddProductModal);
  document.getElementById('productForm').addEventListener('submit', handleProductSubmit);

  document.getElementById('productSearch').addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadProducts, 250);
  });
  document.getElementById('categoryFilter').addEventListener('change', loadProducts);
  document.getElementById('lowStockFilter').addEventListener('change', loadProducts);
});

async function loadCategories() {
  try {
    allCategories = await API.getCategories();
    const filterSelect = document.getElementById('categoryFilter');
    const modalSelect = document.getElementById('productCategory');

    filterSelect.innerHTML =
      '<option value="">All Categories</option>' +
      allCategories.map((c) => `<option value="${c.id}">${Utils.escapeHtml(c.name)}</option>`).join('');

    modalSelect.innerHTML =
      '<option value="">Select a category</option>' +
      allCategories.map((c) => `<option value="${c.id}">${Utils.escapeHtml(c.name)}</option>`).join('');
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to load categories');
  }
}

async function loadProducts() {
  try {
    const keyword = document.getElementById('productSearch').value.trim();
    const categoryId = document.getElementById('categoryFilter').value;
    const lowStock = document.getElementById('lowStockFilter').checked;

    currentProducts = await API.getProducts({ keyword, categoryId, lowStock });
    renderProductsTable(currentProducts);
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to load products');
  }
}

function renderProductsTable(products) {
  const tbody = document.getElementById('productsTableBody');
  document.getElementById('productCountLabel').textContent = `${products.length} product${products.length === 1 ? '' : 's'}`;

  if (!products.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No products match the current filters.</td></tr>';
    return;
  }

  tbody.innerHTML = products
    .map(
      (p) => `
      <tr>
        <td>
          <div class="font-medium">${Utils.escapeHtml(p.name)}</div>
          ${p.description ? `<div class="text-muted" style="font-size:12px;">${Utils.escapeHtml(p.description)}</div>` : ''}
        </td>
        <td class="font-mono">${Utils.escapeHtml(p.sku)}</td>
        <td><span class="badge badge-neutral">${Utils.escapeHtml(p.categoryName)}</span></td>
        <td class="text-right">${Utils.formatCurrency(p.purchasePrice)}</td>
        <td class="text-right font-medium">${Utils.formatCurrency(p.sellingPrice)}</td>
        <td class="text-right font-semibold">${Utils.formatNumber(p.quantity)} <span class="text-muted" style="font-weight:400;font-size:11.5px;">/ min ${p.reorderLevel}</span></td>
        <td>${Utils.stockStatusBadge(p)}</td>
        <td class="text-right font-medium">${Utils.formatCurrency(p.stockValue)}</td>
        <td class="text-right">
          <div class="table-actions">
            <button class="btn btn-outline btn-sm" onclick="openEditProductModal(${p.id})">Edit</button>
            <button class="btn btn-ghost btn-sm" style="color:var(--danger);" onclick="deleteProduct(${p.id}, '${Utils.escapeHtml(p.name)}')">Delete</button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');
}

function openAddProductModal() {
  document.getElementById('productModalTitle').textContent = 'Add New Product';
  document.getElementById('productForm').reset();
  document.getElementById('productId').value = '';
  document.getElementById('productQuantity').value = 0;
  document.getElementById('reorderLevel').value = 10;
  Utils.openModal('productModal');
}

function openEditProductModal(id) {
  const product = currentProducts.find((p) => p.id === id);
  if (!product) return;

  document.getElementById('productModalTitle').textContent = 'Edit Product';
  document.getElementById('productId').value = product.id;
  document.getElementById('productName').value = product.name;
  document.getElementById('productSku').value = product.sku;
  document.getElementById('productCategory').value = product.categoryId;
  document.getElementById('purchasePrice').value = product.purchasePrice;
  document.getElementById('sellingPrice').value = product.sellingPrice;
  document.getElementById('productQuantity').value = product.quantity;
  document.getElementById('reorderLevel').value = product.reorderLevel;
  document.getElementById('productDescription').value = product.description || '';
  Utils.openModal('productModal');
}

async function handleProductSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('productId').value;
  const payload = {
    name: document.getElementById('productName').value.trim(),
    sku: document.getElementById('productSku').value.trim(),
    categoryId: Number(document.getElementById('productCategory').value),
    purchasePrice: Number(document.getElementById('purchasePrice').value),
    sellingPrice: Number(document.getElementById('sellingPrice').value),
    quantity: Number(document.getElementById('productQuantity').value),
    reorderLevel: Number(document.getElementById('reorderLevel').value),
    description: document.getElementById('productDescription').value.trim()
  };

  const btn = document.getElementById('saveProductBtn');
  btn.disabled = true;

  try {
    if (id) {
      await API.updateProduct(id, payload);
      Utils.toast('Product updated successfully.');
    } else {
      await API.createProduct(payload);
      Utils.toast('Product created successfully.');
    }
    Utils.closeModal('productModal');
    await loadProducts();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Save failed');
  } finally {
    btn.disabled = false;
  }
}

async function deleteProduct(id, name) {
  const confirmed = await Utils.confirm({
    title: 'Delete Product',
    message: `Are you sure you want to delete "${name}"? This action cannot be undone.`,
    confirmText: 'Delete',
    danger: true
  });
  if (!confirmed) return;

  try {
    await API.deleteProduct(id);
    Utils.toast(`Product "${name}" deleted.`);
    await loadProducts();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Cannot delete product');
  }
}

