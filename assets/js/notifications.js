/* ==========================================================================
   ApexCare HMS — Notifications & Activity Log Module
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const Notifications = {
    updateBadge() {
      const user = AHMS.Auth.getCurrentUser();
      if (!user) return;
      const list = AHMS.Data.getNotificationsForRole(user.role);
      const unreadCount = list.filter((n) => !(n.readBy || []).includes(user.role)).length;
      const badge = document.getElementById('notification-badge');
      if (!badge) return;
      if (unreadCount > 0) {
        badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    },

    renderDropdown() {
      const panel = document.getElementById('notification-dropdown');
      const user = AHMS.Auth.getCurrentUser();
      if (!panel || !user) return;

      const list = AHMS.Data.getNotificationsForRole(user.role).slice(0, 25);
      const unreadCount = list.filter((n) => !(n.readBy || []).includes(user.role)).length;

      panel.innerHTML = `
        <div class="notif-panel-header">
          <strong style="font-size:13.5px;">Notifications ${unreadCount ? `(${unreadCount} new)` : ''}</strong>
          ${unreadCount > 0 ? `<button class="btn-ahms btn-sm-ahms btn-sage" id="btn-mark-all-read">Mark all read</button>` : ''}
        </div>
        <div class="notif-list">
          ${list.length === 0 ? `
            <div class="empty-state" style="padding:28px 16px;">
              <i data-lucide="bell-off"></i>
              <p>No notifications yet</p>
            </div>
          ` : list.map((n) => {
            const isUnread = !(n.readBy || []).includes(user.role);
            return `
              <div class="notif-item ${isUnread ? 'unread' : ''}" data-notif-id="${AHMS.UI.esc(n.id)}">
                <div class="notif-dot"></div>
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                    <strong style="font-size:12.5px;color:var(--text-primary);">${AHMS.UI.esc(n.title)}</strong>
                    <small style="color:var(--text-muted);font-size:11px;white-space:nowrap;">${AHMS.UI.timeAgo(n.created_at)}</small>
                  </div>
                  <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">${AHMS.UI.esc(n.message)}</div>
                  ${n.recordId ? `<small style="color:var(--forest-600);font-weight:600;font-size:11px;">Ref: ${AHMS.UI.esc(n.recordId)}</small>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      AHMS.UI.refreshIcons();

      panel.querySelector('#btn-mark-all-read')?.addEventListener('click', (e) => {
        e.stopPropagation();
        AHMS.Data.markNotificationsRead(user.role);
        this.updateBadge();
        this.renderDropdown();
      });
    },

    renderActivityLogsPage(container) {
      const logs = AHMS.Data.getActivityLogs();
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">System Activity & Audit Logs</h1>
            <p class="page-subtitle">Real-time chronological audit trail across all hospital departments</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-outline-ahms" id="btn-export-logs-csv">
              <i data-lucide="download"></i> Export CSV
            </button>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="activity"></i> Audit Trail (${logs.length} events)</div>
            <div style="display:flex;gap:8px;">
              <select id="log-role-filter" class="form-select-ahms" style="width:170px;">
                <option value="">All Roles</option>
                <option value="admin">Admin</option>
                <option value="receptionist">Receptionist</option>
                <option value="nurse">Nurse / IPD</option>
                <option value="doctor">Doctor</option>
                <option value="lab">Diagnostics (Lab/Rad)</option>
                <option value="pharmacy">Pharmacist</option>
                <option value="patient">Patient</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="ahms-table" id="activity-logs-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>User</th>
                  <th>Role</th>
                  <th>Action Performed</th>
                  <th>Record ID</th>
                </tr>
              </thead>
              <tbody id="activity-logs-tbody"></tbody>
            </table>
          </div>
        </div>
      `;

      const renderRows = (roleFilter = '') => {
        const filtered = roleFilter ? logs.filter((l) => l.role === roleFilter) : logs;
        const tbody = container.querySelector('#activity-logs-tbody');
        if (!filtered.length) {
          tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><p>No matching activity logs.</p></div></td></tr>`;
          return;
        }
        tbody.innerHTML = filtered.map((l) => `
          <tr>
            <td style="white-space:nowrap;color:var(--text-secondary);">${AHMS.UI.formatDateTime(l.timestamp)}</td>
            <td><strong>${AHMS.UI.esc(l.user)}</strong></td>
            <td><span class="status-badge badge-sage">${AHMS.UI.esc(l.role)}</span></td>
            <td>${AHMS.UI.esc(l.action)}</td>
            <td><code style="color:var(--forest-700);font-weight:600;">${AHMS.UI.esc(l.recordId || '—')}</code></td>
          </tr>
        `).join('');
      };

      renderRows();
      container.querySelector('#log-role-filter')?.addEventListener('change', (e) => renderRows(e.target.value));
      container.querySelector('#btn-export-logs-csv')?.addEventListener('click', () => {
        AHMS.UI.exportCSV(
          'hms-activity-logs.csv',
          ['Timestamp', 'User', 'Role', 'Action', 'Record ID'],
          logs.map((l) => [l.timestamp, l.user, l.role, l.action, l.recordId])
        );
      });
      AHMS.UI.refreshIcons();
    }
  };

  AHMS.Notifications = Notifications;
})(window.AHMS);
