/**
 * UI & Formatting Utilities: currency, dates, escaping, toasts, confirm dialogs, CSV export.
 */
const Utils = {
  formatCurrency(value) {
    const num = Number(value || 0);
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Math.abs(num));
    return `${num < 0 ? '-' : ''}৳${formatted}`;
  },

  formatNumber(value) {
    return new Intl.NumberFormat('en-US').format(Number(value || 0));
  },

  formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  },

  formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit'
    });
  },

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  toast(message, type = 'success', title = '') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const defaultTitles = {
      success: 'Success',
      error: 'Error',
      warning: 'Warning',
      info: 'Info'
    };

    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `
      <div>
        <div class="toast-title">${this.escapeHtml(title || defaultTitles[type] || 'Notice')}</div>
        <div class="toast-msg">${this.escapeHtml(message)}</div>
      </div>
    `;
    container.appendChild(el);

    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3800);
  },

  confirm({ title = 'Confirm Action', message = 'Are you sure?', confirmText = 'Confirm', danger = false }) {
    return new Promise((resolve) => {
      let overlay = document.getElementById('globalConfirmModal');
      if (overlay) overlay.remove();

      overlay = document.createElement('div');
      overlay.id = 'globalConfirmModal';
      overlay.className = 'modal-overlay open';
      overlay.innerHTML = `
        <div class="modal modal-sm" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3 class="modal-title">${this.escapeHtml(title)}</h3>
            <button type="button" class="modal-close" data-action="cancel">&times;</button>
          </div>
          <div class="modal-body">
            <p style="color: var(--text-secondary);">${this.escapeHtml(message)}</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" data-action="cancel">Cancel</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm">
              ${this.escapeHtml(confirmText)}
            </button>
          </div>
        </div>
      `;

      const cleanup = (result) => {
        overlay.classList.remove('open');
        setTimeout(() => overlay.remove(), 160);
        resolve(result);
      };

      overlay.addEventListener('click', (e) => {
        if (e.target === overlay || e.target.closest('[data-action="cancel"]')) {
          cleanup(false);
        } else if (e.target.closest('[data-action="confirm"]')) {
          cleanup(true);
        }
      });

      document.body.appendChild(overlay);
    });
  },

  openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add('open');
  },

  closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('open');
  },

  exportCsv(filename, headers, rows) {
    const escapeCell = (val) => {
      const s = val === null || val === undefined ? '' : String(val);
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csvContent = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(','))
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  stockStatusBadge(product) {
    if (product.quantity === 0) {
      return '<span class="badge badge-danger">Out of Stock</span>';
    }
    if (product.lowStock) {
      return '<span class="badge badge-warning">Low Stock</span>';
    }
    return '<span class="badge badge-success">In Stock</span>';
  },

  procurementStatusBadge(status) {
    switch (status) {
      case 'RECEIVED':
        return '<span class="badge badge-success">Received</span>';
      case 'CANCELLED':
        return '<span class="badge badge-danger">Cancelled</span>';
      default:
        return '<span class="badge badge-warning">Pending</span>';
    }
  }
};

