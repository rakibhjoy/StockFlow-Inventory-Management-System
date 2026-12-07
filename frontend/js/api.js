/**
 * Centralized REST API client using Fetch API.
 * Separated frontend communicates with Spring Boot backend on port 8080.
 */
const API_BASE_URL = window.INVENTORY_API_URL || 'http://localhost:8080/api';

function setApiStatusIndicator(isOnline) {
  const dot = document.getElementById('apiStatusDot');
  const text = document.getElementById('apiStatusText');
  if (dot) {
    dot.classList.toggle('online', isOnline);
    dot.classList.toggle('offline', !isOnline);
  }
  if (text) {
    text.textContent = isOnline ? 'API Connected' : 'API Offline';
  }
}

async function apiRequest(endpoint, options = {}) {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    setApiStatusIndicator(true);
  } catch (networkErr) {
    setApiStatusIndicator(false);
    throw new Error('Cannot connect to the backend server at ' + API_BASE_URL + '. Make sure Spring Boot is running.');
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    let message = 'Request failed with status ' + response.status;
    if (data && typeof data === 'object') {
      if (data.validationErrors) {
        message = Object.values(data.validationErrors).join(' ');
      } else if (data.message) {
        message = data.message;
      }
    }
    throw new Error(message);
  }

  return data;
}

const API = {
  // Dashboard
  getDashboard: () => apiRequest('/dashboard'),

  // Categories
  getCategories: () => apiRequest('/categories'),
  getCategoryProducts: (id) => apiRequest(`/categories/${id}/products`),
  createCategory: (payload) => apiRequest('/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateCategory: (id, payload) => apiRequest(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCategory: (id) => apiRequest(`/categories/${id}`, { method: 'DELETE' }),

  // Products
  getProducts: (params = {}) => {
    const query = new URLSearchParams();
    if (params.keyword) query.set('keyword', params.keyword);
    if (params.categoryId) query.set('categoryId', params.categoryId);
    if (params.lowStock) query.set('lowStock', 'true');
    const qs = query.toString();
    return apiRequest(`/products${qs ? '?' + qs : ''}`);
  },
  getProductById: (id) => apiRequest(`/products/${id}`),
  getLowStockProducts: () => apiRequest('/products/low-stock'),
  createProduct: (payload) => apiRequest('/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) => apiRequest(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProduct: (id) => apiRequest(`/products/${id}`, { method: 'DELETE' }),

  // Stock Management
  stockIn: (payload) => apiRequest('/stock/in', { method: 'POST', body: JSON.stringify(payload) }),
  stockOut: (payload) => apiRequest('/stock/out', { method: 'POST', body: JSON.stringify(payload) }),
  getStockTransactions: (params = {}) => {
    const query = new URLSearchParams();
    if (params.productId) query.set('productId', params.productId);
    if (params.type) query.set('type', params.type);
    const qs = query.toString();
    return apiRequest(`/stock/transactions${qs ? '?' + qs : ''}`);
  },

  // Suppliers
  getSuppliers: () => apiRequest('/suppliers'),
  createSupplier: (payload) => apiRequest('/suppliers', { method: 'POST', body: JSON.stringify(payload) }),
  updateSupplier: (id, payload) => apiRequest(`/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteSupplier: (id) => apiRequest(`/suppliers/${id}`, { method: 'DELETE' }),

  // Procurement
  getProcurements: (status = '') => apiRequest(`/procurements${status ? '?status=' + encodeURIComponent(status) : ''}`),
  getProcurementById: (id) => apiRequest(`/procurements/${id}`),
  createProcurement: (payload) => apiRequest('/procurements', { method: 'POST', body: JSON.stringify(payload) }),
  updateProcurementStatus: (id, status) =>
    apiRequest(`/procurements/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteProcurement: (id) => apiRequest(`/procurements/${id}`, { method: 'DELETE' }),

  // Reports
  getInventoryValueReport: () => apiRequest('/reports/inventory-value'),
  getProductStockReport: () => apiRequest('/reports/product-stock'),
  getLowStockReport: () => apiRequest('/reports/low-stock'),
  getPurchaseHistoryReport: () => apiRequest('/reports/purchase-history'),
  getStockMovementReport: () => apiRequest('/reports/stock-movement')
};

