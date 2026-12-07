/**
 * Shared Apple Liquid Glass Sidebar, Global Spotlight Search (Ctrl+K), & API Status
 */
(function initLayout() {
  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      href: 'index.html',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>'
    },
    {
      id: 'products',
      label: 'Products',
      href: 'products.html',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>'
    },
    {
      id: 'categories',
      label: 'Categories',
      href: 'categories.html',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>'
    },
    {
      id: 'stock',
      label: 'Stock Movement',
      href: 'stock.html',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>'
    },
    {
      id: 'procurement',
      label: 'Procurement',
      href: 'procurement.html',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>'
    },
    {
      id: 'reports',
      label: 'Reports',
      href: 'reports.html',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>'
    }
  ];

  const activePage = document.body.dataset.page || 'dashboard';
  const sidebarMount = document.getElementById('sidebarMount');
  if (!sidebarMount) return;

  sidebarMount.innerHTML = `
    <div class="sidebar-backdrop" id="sidebarBackdrop"></div>
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-brand">
        <img src="assets/logo.svg" alt="StockFlow Logo">
        <div class="sidebar-brand-text">
          <span class="sidebar-brand-name">StockFlow</span>
          <span class="sidebar-brand-sub">Inventory OS</span>
        </div>
      </div>
      <nav class="sidebar-nav">
        <div class="sidebar-section-label">Workspace</div>
        ${navItems
          .map(
            (item) => `
          <a href="${item.href}" class="nav-item ${item.id === activePage ? 'active' : ''}">
            ${item.icon}
            <span>${item.label}</span>
          </a>`
          )
          .join('')}
      </nav>
      <div class="sidebar-footer">
        <span class="api-status">
          <span class="api-dot" id="apiStatusDot"></span>
          <span id="apiStatusText">Connecting...</span>
        </span>
        <span style="opacity:0.7;">BDT ৳</span>
      </div>
    </aside>
  `;

  // Apply saved theme immediately (dark or light VisionOS glass)
  const savedTheme = localStorage.getItem('stockflow_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);

  const sunIcon =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
  const moonIcon =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  // Inject Theme Toggle + Spotlight Search Button into topbar-actions if present
  const topbarActions = document.querySelector('.topbar-actions');
  if (topbarActions && !document.getElementById('themeToggleBtn')) {
    const themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.id = 'themeToggleBtn';
    themeBtn.className = 'topbar-icon-btn';
    themeBtn.title = savedTheme === 'dark' ? 'Switch to White Glass Mode' : 'Switch to Dark Glass Mode';
    themeBtn.setAttribute('aria-label', 'Toggle Dark / White Mode');
    themeBtn.innerHTML = savedTheme === 'dark' ? sunIcon : moonIcon;
    themeBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('stockflow_theme', next);
      themeBtn.innerHTML = next === 'dark' ? sunIcon : moonIcon;
      themeBtn.title = next === 'dark' ? 'Switch to White Glass Mode' : 'Switch to Dark Glass Mode';
    });
    topbarActions.prepend(themeBtn);
  }

  if (topbarActions && !document.getElementById('spotlightOpenBtn')) {
    const searchBtn = document.createElement('button');
    searchBtn.type = 'button';
    searchBtn.id = 'spotlightOpenBtn';
    searchBtn.className = 'topbar-icon-btn';
    searchBtn.title = 'Quick Search (Ctrl+K)';
    searchBtn.setAttribute('aria-label', 'Quick Search');
    searchBtn.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
    topbarActions.prepend(searchBtn);
  }

  // Inject Global Spotlight Search Modal
  const spotlightHtml = `
    <div class="modal-overlay" id="spotlightModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Quick Inventory Search</h3>
          <button type="button" class="modal-close" data-close-modal="spotlightModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="search-input-wrap" style="margin-bottom:14px;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="spotlightInput" class="form-control" placeholder="Type product name, SKU, or category...">
          </div>
          <div id="spotlightResults" style="max-height:320px; overflow-y:auto;">
            <div class="empty-state" style="padding:24px;">Start typing to search your live MySQL inventory...</div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', spotlightHtml);

  const openSpotlight = () => {
    Utils.openModal('spotlightModal');
    const input = document.getElementById('spotlightInput');
    if (input) {
      input.value = '';
      setTimeout(() => input.focus(), 80);
      runSpotlightSearch('');
    }
  };

  let spotlightTimer = null;
  async function runSpotlightSearch(keyword) {
    const resultsEl = document.getElementById('spotlightResults');
    try {
      const items = await API.getProducts({ keyword });
      if (!items.length) {
        resultsEl.innerHTML = '<div class="empty-state" style="padding:24px;">No matching products found.</div>';
        return;
      }
      resultsEl.innerHTML = items
        .slice(0, 8)
        .map(
          (p) => `
          <a href="stock.html?productId=${p.id}&type=STOCK_IN" class="spotlight-item">
            <div>
              <div class="font-semibold">${Utils.escapeHtml(p.name)}</div>
              <div class="text-muted" style="font-size:12px;">${Utils.escapeHtml(p.sku)} · ${Utils.escapeHtml(p.categoryName)}</div>
            </div>
            <div style="text-align:right;">
              <div class="font-semibold">${Utils.formatCurrency(p.sellingPrice)}</div>
              <div style="margin-top:2px;">${Utils.stockStatusBadge(p)} <span class="text-muted" style="font-size:11.5px;">(${p.quantity})</span></div>
            </div>
          </a>
        `
        )
        .join('');
    } catch (err) {
      resultsEl.innerHTML = `<div class="empty-state" style="padding:20px;">${Utils.escapeHtml(err.message)}</div>`;
    }
  }

  document.getElementById('spotlightOpenBtn')?.addEventListener('click', openSpotlight);
  document.getElementById('spotlightInput')?.addEventListener('input', (e) => {
    clearTimeout(spotlightTimer);
    spotlightTimer = setTimeout(() => runSpotlightSearch(e.target.value.trim()), 200);
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSpotlight();
    } else if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.open').forEach((m) => m.classList.remove('open'));
    }
  });

  // Mobile sidebar toggle
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const menuBtn = document.getElementById('menuToggleBtn');

  const closeSidebar = () => {
    sidebar.classList.remove('open');
    backdrop.classList.remove('open');
  };

  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      backdrop.classList.toggle('open');
    });
  }
  backdrop.addEventListener('click', closeSidebar);

  // Close modals when clicking overlay or [data-close-modal]
  document.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) {
      Utils.closeModal(closeBtn.getAttribute('data-close-modal'));
    } else if (e.target.classList.contains('modal-overlay')) {
      e.target.classList.remove('open');
    }
  });

  // API status indicator updates automatically via api.js on every real request (zero extra ping overhead)
})();
