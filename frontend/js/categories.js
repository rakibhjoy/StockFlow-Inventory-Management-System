let categoriesList = [];

document.addEventListener('DOMContentLoaded', () => {
  loadCategories();
  document.getElementById('addCategoryBtn').addEventListener('click', openAddCategoryModal);
  document.getElementById('categoryForm').addEventListener('submit', handleCategorySubmit);
});

async function loadCategories() {
  try {
    categoriesList = await API.getCategories();
    renderCategories(categoriesList);
  } catch (err) {
    Utils.toast(err.message, 'error', 'Failed to load categories');
  }
}

function renderCategories(categories) {
  const grid = document.getElementById('categoriesGrid');
  if (!categories.length) {
    grid.innerHTML = '<div class="empty-state">No categories found. Click "+ Add Category" to create one.</div>';
    return;
  }

  grid.innerHTML = categories
    .map(
      (cat) => `
      <div class="category-card">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
            <h3 style="font-size:16px; font-weight:700;">${Utils.escapeHtml(cat.name)}</h3>
            <span class="badge badge-primary">${cat.productCount} product${cat.productCount === 1 ? '' : 's'}</span>
          </div>
          <p class="text-muted" style="margin-top:6px; font-size:13px;">
            ${Utils.escapeHtml(cat.description || 'No description provided.')}
          </p>
        </div>

        <div class="category-card-stats">
          <div>
            <div class="text-muted" style="font-size:12px;">Total Products</div>
            <div class="category-stat-num">${Utils.formatNumber(cat.productCount)}</div>
          </div>
          <div>
            <div class="text-muted" style="font-size:12px;">Total Stock Units</div>
            <div class="category-stat-num">${Utils.formatNumber(cat.totalStock)}</div>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <button class="btn btn-outline btn-sm" onclick="viewCategoryProducts(${cat.id}, '${Utils.escapeHtml(cat.name)}')">
            View Products
          </button>
          <div class="table-actions">
            <button class="btn btn-ghost btn-sm" onclick="openEditCategoryModal(${cat.id})">Edit</button>
            <button class="btn btn-ghost btn-sm" style="color:var(--danger);" onclick="deleteCategory(${cat.id}, '${Utils.escapeHtml(cat.name)}')">Delete</button>
          </div>
        </div>
      </div>
    `
    )
    .join('');
}

function openAddCategoryModal() {
  document.getElementById('categoryModalTitle').textContent = 'Add Category';
  document.getElementById('categoryForm').reset();
  document.getElementById('categoryId').value = '';
  Utils.openModal('categoryModal');
}

function openEditCategoryModal(id) {
  const cat = categoriesList.find((c) => c.id === id);
  if (!cat) return;

  document.getElementById('categoryModalTitle').textContent = 'Edit Category';
  document.getElementById('categoryId').value = cat.id;
  document.getElementById('categoryName').value = cat.name;
  document.getElementById('categoryDescription').value = cat.description || '';
  Utils.openModal('categoryModal');
}

async function handleCategorySubmit(e) {
  e.preventDefault();
  const id = document.getElementById('categoryId').value;
  const payload = {
    name: document.getElementById('categoryName').value.trim(),
    description: document.getElementById('categoryDescription').value.trim()
  };

  const btn = document.getElementById('saveCategoryBtn');
  btn.disabled = true;

  try {
    if (id) {
      await API.updateCategory(id, payload);
      Utils.toast('Category updated successfully.');
    } else {
      await API.createCategory(payload);
      Utils.toast('Category created successfully.');
    }
    Utils.closeModal('categoryModal');
    await loadCategories();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Save failed');
  } finally {
    btn.disabled = false;
  }
}

async function deleteCategory(id, name) {
  const confirmed = await Utils.confirm({
    title: 'Delete Category',
    message: `Are you sure you want to delete "${name}"? Categories with assigned products cannot be deleted.`,
    confirmText: 'Delete',
    danger: true
  });
  if (!confirmed) return;

  try {
    await API.deleteCategory(id);
    Utils.toast(`Category "${name}" deleted.`);
    await loadCategories();
  } catch (err) {
    Utils.toast(err.message, 'error', 'Cannot delete category');
  }
}

async function viewCategoryProducts(categoryId, categoryName) {
  document.getElementById('categoryProductsTitle').textContent = `Products in "${categoryName}"`;
  const tbody = document.getElementById('categoryProductsBody');
  tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Loading products...</td></tr>';
  Utils.openModal('categoryProductsModal');

  try {
    const products = await API.getCategoryProducts(categoryId);
    if (!products.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No products assigned to this category yet.</td></tr>';
      return;
    }

    tbody.innerHTML = products
      .map(
        (p) => `
        <tr>
          <td class="font-medium">${Utils.escapeHtml(p.name)}</td>
          <td class="font-mono text-muted">${Utils.escapeHtml(p.sku)}</td>
          <td class="text-right">${Utils.formatCurrency(p.purchasePrice)}</td>
          <td class="text-right">${Utils.formatCurrency(p.sellingPrice)}</td>
          <td class="text-right font-semibold">${Utils.formatNumber(p.quantity)}</td>
          <td>${Utils.stockStatusBadge(p)}</td>
        </tr>
      `
      )
      .join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">${Utils.escapeHtml(err.message)}</td></tr>`;
  }
}

