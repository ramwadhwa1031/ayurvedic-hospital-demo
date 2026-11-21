/* ==========================================================================
   PrakritiCare AHMS — Application Shell, Router, Search & Initialization
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const ROUTE_TITLES = {
    'admin-dashboard': ['Super Admin', 'Dashboard'],
    'admin-doctors': ['Super Admin', 'Doctor Management'],
    'admin-employees': ['Super Admin', 'Employee Management'],
    'admin-patients': ['Super Admin', 'All Patients'],
    'admin-billing': ['Super Admin', 'Billing & Finance'],
    'admin-master': ['Super Admin', 'Master Data'],
    'admin-hospital': ['Super Admin', 'Hospital Settings'],
    'admin-reports': ['Super Admin', 'Reports & Analytics'],
    'admin-logs': ['Super Admin', 'Activity Logs'],

    'rec-dashboard': ['Receptionist', 'Dashboard'],
    'rec-patients': ['Receptionist', 'Patients'],
    'rec-appointments': ['Receptionist', 'Appointments'],
    'rec-queue': ['Receptionist', 'Patient Queue'],
    'rec-billing': ['Receptionist', 'Billing & Invoices'],

    'doc-dashboard': ['Doctor', 'Dashboard'],
    'doc-queue': ['Doctor', 'Patient Queue'],
    'doc-workspace': ['Doctor', 'Clinical Consultation'],
    'doc-consultations': ['Doctor', 'Consultations'],
    'doc-lab-reports': ['Doctor', 'Lab Reports'],
    'doc-prescriptions': ['Doctor', 'Prescriptions'],

    'lab-dashboard': ['Laboratory', 'Lab Dashboard'],
    'lab-queue': ['Laboratory', 'Test Requests Queue'],
    'lab-reports': ['Laboratory', 'Published Reports'],

    'ph-dashboard': ['Pharmacy', 'Pharmacy Dashboard'],
    'ph-prescriptions': ['Pharmacy', 'Prescription Queue'],
    'ph-inventory': ['Pharmacy', 'Inventory Management'],
    'ph-movements': ['Pharmacy', 'Stock Movements'],

    'pat-dashboard': ['Patient Portal', 'My Overview'],
    'pat-appointments': ['Patient Portal', 'Appointments'],
    'pat-consultations': ['Patient Portal', 'Consultations'],
    'pat-prescriptions': ['Patient Portal', 'Prescriptions & Meds'],
    'pat-lab-reports': ['Patient Portal', 'Lab Tests & Reports'],
    'pat-billing': ['Patient Portal', 'Invoices & Payments']
  };

  const App = {
    currentRoute: '',
    shellBound: false,

    init() {
      AHMS.Storage.init(false);

      // Subscribe to live data changes to keep badges fresh
      AHMS.Data.subscribe(() => {
        if (AHMS.Auth.getCurrentUser()) {
          this.renderSidebar();
          AHMS.Notifications.updateBadge();
        }
      });

      const user = AHMS.Auth.getCurrentUser();
      if (user) {
        this.launchWorkspace(user, false);
      } else {
        this.showLogin();
      }
    },

    showLogin() {
      AHMS.GuidedTour.stop();
      AHMS.Auth.renderLoginScreen((user) => {
        this.launchWorkspace(user, true);
      });
    },

    launchWorkspace(user, isFreshLogin = true) {
      document.getElementById('login-view').classList.add('hidden');
      document.getElementById('app-shell').classList.remove('hidden');

      if (!this.shellBound) {
        this.bindShellEvents();
        this.shellBound = true;
      }

      const settings = AHMS.Data.getSettings();
      const sideNameEl = document.getElementById('sidebar-hospital-name');
      const fullHospName = settings.hospitalName || 'PrakritiCare';
      sideNameEl.textContent = fullHospName;
      sideNameEl.title = fullHospName;

      const displayName = user.role === 'patient'
        ? (AHMS.Data.getPatientById(user.activePatientId || user.patientId)?.fullName || user.name)
        : user.name;

      document.getElementById('topbar-user-name').textContent = displayName;
      document.getElementById('topbar-user-role').textContent = user.roleLabel || user.role;
      document.getElementById('topbar-user-avatar').textContent = AHMS.UI.initials(displayName);

      const switcher = document.getElementById('demo-role-switcher');
      if (switcher) switcher.value = user.role;

      // Global search hidden for Patient Portal (strict isolation)
      const searchBox = document.getElementById('global-search-container');
      if (searchBox) searchBox.classList.toggle('hidden', user.role === 'patient');

      this.renderSidebar();
      this.renderProfileDropdown(user);
      AHMS.Notifications.updateBadge();

      const defaultRoute = AHMS.Auth.DEFAULT_ROUTE[user.role] || 'admin-dashboard';
      this.navigate(defaultRoute);

      if (isFreshLogin) {
        setTimeout(() => AHMS.GuidedTour.checkFirstTimeWelcome(user.role), 300);
      }
    },

    computeBadgeCounts() {
      const apts = AHMS.Data.getAppointments();
      const invoices = AHMS.Data.getInvoices();
      const labOrders = AHMS.Data.getLabOrders();
      const rxs = AHMS.Data.getPrescriptions();
      const meds = AHMS.Data.getMedicinesWithStock();

      return {
        recQueue: apts.filter((a) => ['Waiting for Consultation', 'Sent to Doctor'].includes(a.status)).length,
        pendingBills: invoices.filter((i) => ['Pending', 'Partial'].includes(i.status)).length,
        docWaiting: apts.filter((a) => ['Sent to Doctor', 'Consultation in Progress'].includes(a.status)).length,
        docLabReady: AHMS.Data.getLabReports().filter((r) => !r.doctorFollowUpNote).length,
        labPending: labOrders.filter((l) => l.status !== 'Report Ready').length,
        phPending: rxs.filter((r) => r.status !== 'Dispensed').length,
        phLowStock: meds.filter((m) => m.stockQty <= m.minStock).length
      };
    },

    renderSidebar() {
      const user = AHMS.Auth.getCurrentUser();
      if (!user) return;

      const roleBadge = document.getElementById('sidebar-role-badge');
      if (roleBadge) {
        roleBadge.innerHTML = `
          <div class="role-label">Active Department</div>
          <div class="role-name">${AHMS.UI.esc(user.roleLabel || user.role)}</div>
        `;
      }

      const items = AHMS.Auth.ROLE_NAV[user.role] || [];
      const counts = this.computeBadgeCounts();
      const nav = document.getElementById('sidebar-nav');
      if (!nav) return;

      nav.innerHTML = items.map((it) => {
        if (it.section) {
          return `<div class="nav-section-title">${AHMS.UI.esc(it.section)}</div>`;
        }
        const badgeVal = it.badgeKey ? counts[it.badgeKey] : 0;
        const isAlert = ['phLowStock', 'pendingBills', 'docWaiting'].includes(it.badgeKey);
        const active = this.currentRoute === it.id ? 'active' : '';
        return `
          <button class="sidebar-nav-item ${active}" data-route="${it.id}">
            <i data-lucide="${it.icon}"></i>
            <span class="nav-label">${AHMS.UI.esc(it.label)}</span>
            ${badgeVal > 0 ? `<span class="nav-badge ${isAlert ? 'badge-alert' : ''}">${badgeVal}</span>` : ''}
          </button>
        `;
      }).join('');

      nav.querySelectorAll('.sidebar-nav-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.navigate(btn.dataset.route);
          this.closeMobileSidebar();
        });
      });

      AHMS.UI.refreshIcons();
    },

    navigate(route) {
      const user = AHMS.Auth.getCurrentUser();
      if (!user) {
        this.showLogin();
        return;
      }

      this.currentRoute = route;
      const container = document.getElementById('main-content');
      if (!container) return;

      // Update active nav highlight
      document.querySelectorAll('#sidebar-nav .sidebar-nav-item').forEach((el) => {
        el.classList.toggle('active', el.dataset.route === route);
      });

      // Update Breadcrumbs
      const crumbs = ROUTE_TITLES[route] || [user.roleLabel, 'Workspace'];
      const bc = document.getElementById('breadcrumb-nav');
      if (bc) {
        bc.innerHTML = `<span>${AHMS.UI.esc(crumbs[0])}</span> <span>/</span> <span class="crumb-current">${AHMS.UI.esc(crumbs[1])}</span>`;
      }

      // Dispatch to Department Module
      if (route.startsWith('admin-')) AHMS.Admin.renderRoute(route, container);
      else if (route.startsWith('rec-')) AHMS.Receptionist.renderRoute(route, container);
      else if (route.startsWith('doc-')) AHMS.Doctor.renderRoute(route, container);
      else if (route.startsWith('lab-')) AHMS.Laboratory.renderRoute(route, container);
      else if (route.startsWith('ph-')) AHMS.Pharmacy.renderRoute(route, container);
      else if (route.startsWith('pat-')) AHMS.PatientPortal.renderRoute(route, container);

      window.scrollTo({ top: 0, behavior: 'instant' });
      AHMS.UI.refreshIcons();
    },

    renderProfileDropdown(user) {
      const panel = document.getElementById('profile-dropdown');
      if (!panel) return;
      panel.innerHTML = `
        <div style="padding:8px 10px;border-bottom:1px solid var(--border);margin-bottom:6px;">
          <div style="font-weight:700;font-size:13px;">${AHMS.UI.esc(user.name)}</div>
          <small style="color:var(--text-muted);">${AHMS.UI.esc(user.email || user.username)}</small>
        </div>
        <button class="profile-menu-item" id="pm-tour"><i data-lucide="compass"></i> Restart Guided Tour</button>
        <button class="profile-menu-item" id="pm-export"><i data-lucide="download"></i> Export Backup JSON</button>
        <button class="profile-menu-item" id="pm-reset"><i data-lucide="rotate-ccw"></i> Reset Demo Data</button>
        <hr style="margin:6px 0;border-color:var(--border);" />
        <button class="profile-menu-item text-danger-soft" id="pm-logout"><i data-lucide="log-out"></i> Sign Out</button>
      `;
      AHMS.UI.refreshIcons();

      panel.querySelector('#pm-tour')?.addEventListener('click', () => {
        panel.classList.add('hidden');
        AHMS.GuidedTour.start(AHMS.Auth.getCurrentUser()?.role);
      });
      panel.querySelector('#pm-export')?.addEventListener('click', () => {
        panel.classList.add('hidden');
        AHMS.Admin.downloadJsonBackup();
      });
      panel.querySelector('#pm-reset')?.addEventListener('click', () => {
        panel.classList.add('hidden');
        this.confirmResetDemo();
      });
      panel.querySelector('#pm-logout')?.addEventListener('click', () => {
        panel.classList.add('hidden');
        AHMS.Auth.logout();
        this.showLogin();
      });
    },

    confirmResetDemo() {
      AHMS.UI.confirmDialog(
        'Reset Demo Data',
        'Restore all patients, appointments, lab reports, pharmacy stock, and invoices to clean factory demo data?',
        () => {
          AHMS.Storage.resetDemoData();
          AHMS.Doctor.activeConsultationState = null;
          AHMS.UI.showToast('Demo Data Reset', 'Fresh sample hospital data has been restored.', 'success');
          const user = AHMS.Auth.getCurrentUser();
          if (user) {
            this.launchWorkspace(user, false);
          } else {
            this.showLogin();
          }
        },
        'Reset Demo Data',
        true
      );
    },

    closeMobileSidebar() {
      document.getElementById('sidebar')?.classList.remove('mobile-open');
      document.getElementById('sidebar-backdrop')?.classList.remove('active');
    },

    bindShellEvents() {
      // Demo Role Switcher
      document.getElementById('demo-role-switcher')?.addEventListener('change', (e) => {
        AHMS.GuidedTour.stop();
        const user = AHMS.Auth.switchRoleDemo(e.target.value);
        if (user) {
          AHMS.UI.showToast('DEMO MODE Role Switch', `Signed in as ${user.roleLabel} (${user.name}).`, 'info');
          this.launchWorkspace(user, true);
        }
      });

      // Tour triggers
      ['btn-start-tour-banner', 'btn-restart-tour', 'btn-sidebar-tour'].forEach((id) => {
        document.getElementById(id)?.addEventListener('click', () => {
          AHMS.GuidedTour.start(AHMS.Auth.getCurrentUser()?.role);
        });
      });

      // Demo Reset button
      document.getElementById('btn-reset-demo-banner')?.addEventListener('click', () => this.confirmResetDemo());

      // Sidebar logout
      document.getElementById('btn-sidebar-logout')?.addEventListener('click', () => {
        AHMS.Auth.logout();
        this.showLogin();
      });

      // Desktop sidebar collapse
      document.getElementById('btn-collapse-sidebar')?.addEventListener('click', () => {
        document.getElementById('sidebar')?.classList.toggle('collapsed');
      });

      // Mobile sidebar drawer
      document.getElementById('btn-mobile-menu')?.addEventListener('click', () => {
        document.getElementById('sidebar')?.classList.add('mobile-open');
        document.getElementById('sidebar-backdrop')?.classList.add('active');
      });
      document.getElementById('sidebar-backdrop')?.addEventListener('click', () => this.closeMobileSidebar());

      // Notifications popover
      const notifBtn = document.getElementById('btn-notifications');
      const notifPanel = document.getElementById('notification-dropdown');
      const profBtn = document.getElementById('btn-user-profile');
      const profPanel = document.getElementById('profile-dropdown');

      notifBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        profPanel?.classList.add('hidden');
        const opening = notifPanel.classList.contains('hidden');
        if (opening) AHMS.Notifications.renderDropdown();
        notifPanel.classList.toggle('hidden');
      });

      profBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        notifPanel?.classList.add('hidden');
        profPanel.classList.toggle('hidden');
      });

      document.addEventListener('click', (e) => {
        if (!e.target.closest('#notification-anchor')) notifPanel?.classList.add('hidden');
        if (!e.target.closest('#profile-anchor')) profPanel?.classList.add('hidden');
        if (!e.target.closest('#global-search-container')) document.getElementById('global-search-results')?.classList.add('hidden');
      });

      // Global Search
      const searchInp = document.getElementById('global-search-input');
      const searchDrop = document.getElementById('global-search-results');
      searchInp?.addEventListener('input', () => {
        const q = searchInp.value.trim().toLowerCase();
        if (q.length < 2) {
          searchDrop.classList.add('hidden');
          return;
        }
        const results = [];
        AHMS.Data.getPatients().forEach((p) => {
          if (`${p.id} ${p.fullName} ${p.mobile}`.toLowerCase().includes(q)) {
            results.push({ type: 'Patient', title: p.fullName, sub: `${p.id} · ${p.mobile}`, badge: p.workflowStatus, action: () => AHMS.Receptionist.openPatientHistoryModal(p.id) });
          }
        });
        AHMS.Data.getDoctors().forEach((d) => {
          if (`${d.id} ${d.name} ${d.specialization}`.toLowerCase().includes(q)) {
            results.push({ type: 'Doctor', title: d.name, sub: d.specialization, badge: d.availability, action: () => AHMS.Admin.openDoctorProfile(d.id) });
          }
        });
        AHMS.Data.getInvoices().forEach((inv) => {
          if (`${inv.id} ${inv.patientId}`.toLowerCase().includes(q)) {
            results.push({ type: 'Invoice', title: inv.id, sub: `Patient: ${inv.patientId} · ${AHMS.UI.formatCurrency(inv.total)}`, badge: inv.status, action: () => AHMS.Billing.openInvoiceDetailModal(inv.id) });
          }
        });

        if (!results.length) {
          searchDrop.innerHTML = `<div style="padding:14px;text-align:center;color:var(--text-muted);font-size:12.5px;">No matching records found.</div>`;
        } else {
          searchDrop.innerHTML = results.slice(0, 8).map((r, idx) => `
            <div class="search-result-item" data-idx="${idx}">
              <div>
                <div style="font-weight:600;font-size:13px;">${AHMS.UI.esc(r.title)} <small style="color:var(--forest-600);">[${r.type}]</small></div>
                <small style="color:var(--text-muted);">${AHMS.UI.esc(r.sub)}</small>
              </div>
              ${AHMS.UI.statusBadge(r.badge)}
            </div>
          `).join('');
          searchDrop.querySelectorAll('.search-result-item').forEach((el) => {
            el.addEventListener('click', () => {
              searchDrop.classList.add('hidden');
              searchInp.value = '';
              results[Number(el.dataset.idx)].action();
            });
          });
        }
        searchDrop.classList.remove('hidden');
      });
    }
  };

  AHMS.App = App;

  document.addEventListener('DOMContentLoaded', () => {
    App.init();
  });
})(window.AHMS);
