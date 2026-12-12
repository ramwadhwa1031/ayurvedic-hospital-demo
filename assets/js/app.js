/* ==========================================================================
   ApexCare HMS — Application Shell, Router, Global Search & Initialization
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const ROUTE_TITLES = {
    'admin-dashboard': ['Super Admin', 'Executive Dashboard'],
    'admin-doctors': ['Super Admin', 'Doctor Management'],
    'admin-employees': ['Super Admin', 'Staff & Nurses'],
    'admin-patients': ['Super Admin', 'All Patients'],
    'admin-ipd': ['Super Admin', 'Wards, Beds & IPD'],
    'admin-ot': ['Super Admin', 'OT & Surgeries'],
    'admin-billing': ['Super Admin', 'Billing & TPA Finance'],
    'admin-master': ['Super Admin', 'Master Catalogues'],
    'admin-hospital': ['Super Admin', 'Hospital Settings'],
    'admin-reports': ['Super Admin', 'Reports & Analytics'],
    'admin-logs': ['Super Admin', 'Activity Logs'],

    'rec-dashboard': ['Receptionist', 'Front Desk Dashboard'],
    'rec-patients': ['Receptionist', 'Patients Directory'],
    'rec-emergency': ['Receptionist', 'Emergency / ER Intake'],
    'rec-appointments': ['Receptionist', 'Appointments & Slots'],
    'rec-queue': ['Receptionist', 'Patient Queue'],
    'rec-ipd': ['Receptionist', 'IPD Admissions & Beds'],
    'rec-billing': ['Receptionist', 'Billing, TPA & Invoices'],

    'nurse-dashboard': ['Nursing Station', 'Dashboard'],
    'nurse-triage': ['Nursing Station', 'OPD & ER Vitals Triage'],
    'nurse-ipd': ['Nursing Station', 'IPD Wards, Beds & MAR'],
    'nurse-ot': ['Nursing Station', 'OT Pre-Op Checklists'],

    'doc-dashboard': ['Doctor', 'Dashboard'],
    'doc-queue': ['Doctor', 'OPD / ER Queue'],
    'doc-workspace': ['Doctor', 'Clinical Consultation'],
    'doc-ipd': ['Doctor', 'IPD Rounds & Discharge'],
    'doc-ot': ['Doctor', 'OT & Surgeries'],
    'doc-consultations': ['Doctor', 'Consultations'],
    'doc-lab-reports': ['Doctor', 'Diagnostic Reports'],
    'doc-prescriptions': ['Doctor', 'Prescriptions'],

    'lab-dashboard': ['Diagnostics', 'Diagnostics Dashboard'],
    'lab-queue': ['Diagnostics', 'Lab & Radiology Queue'],
    'lab-reports': ['Diagnostics', 'Published Reports'],

    'ph-dashboard': ['Pharmacy', 'Pharmacy Dashboard'],
    'ph-prescriptions': ['Pharmacy', 'Prescription Queue'],
    'ph-inventory': ['Pharmacy', 'Inventory & Batches'],
    'ph-movements': ['Pharmacy', 'Stock Movements'],

    'pat-dashboard': ['Patient Portal', 'My Overview'],
    'pat-appointments': ['Patient Portal', 'Appointments & Booking'],
    'pat-consultations': ['Patient Portal', 'Consultations'],
    'pat-prescriptions': ['Patient Portal', 'Prescriptions & Meds'],
    'pat-lab-reports': ['Patient Portal', 'Lab & Radiology Reports'],
    'pat-ipd': ['Patient Portal', 'IPD & Discharge Summaries'],
    'pat-billing': ['Patient Portal', 'Invoices & Payments']
  };

  const MOBILE_TABS = {
    admin: [
      { id: 'admin-dashboard', label: 'Home', icon: 'layout-dashboard' },
      { id: 'admin-patients', label: 'Patients', icon: 'users' },
      { id: 'admin-ipd', label: 'IPD Beds', icon: 'bed-double', badgeKey: 'ipdActive' },
      { id: 'admin-billing', label: 'Billing', icon: 'receipt', badgeKey: 'pendingBills' }
    ],
    receptionist: [
      { id: 'rec-dashboard', label: 'Home', icon: 'layout-dashboard' },
      { id: 'rec-patients', label: 'Patients', icon: 'users' },
      { id: 'rec-emergency', label: 'ER Intake', icon: 'siren', badgeKey: 'erActive' },
      { id: 'rec-appointments', label: 'Slots', icon: 'calendar-clock' }
    ],
    nurse: [
      { id: 'nurse-dashboard', label: 'Home', icon: 'layout-dashboard' },
      { id: 'nurse-triage', label: 'Triage', icon: 'thermometer', badgeKey: 'triageWaiting' },
      { id: 'nurse-ipd', label: 'Wards/MAR', icon: 'bed-double', badgeKey: 'ipdActive' },
      { id: 'nurse-ot', label: 'OT Pre-Op', icon: 'clipboard-check', badgeKey: 'otScheduled' }
    ],
    doctor: [
      { id: 'doc-dashboard', label: 'Home', icon: 'layout-dashboard' },
      { id: 'doc-queue', label: 'Queue', icon: 'clipboard-list', badgeKey: 'docWaiting' },
      { id: 'doc-ipd', label: 'IPD', icon: 'bed-double', badgeKey: 'ipdActive' },
      { id: 'doc-lab-reports', label: 'Reports', icon: 'flask-conical', badgeKey: 'docLabReady' }
    ],
    lab: [
      { id: 'lab-dashboard', label: 'Home', icon: 'layout-dashboard' },
      { id: 'lab-queue', label: 'Queue', icon: 'flask-conical', badgeKey: 'labPending' },
      { id: 'lab-reports', label: 'Reports', icon: 'file-check-2' }
    ],
    pharmacy: [
      { id: 'ph-dashboard', label: 'Home', icon: 'layout-dashboard' },
      { id: 'ph-prescriptions', label: 'Rx Queue', icon: 'clipboard-check', badgeKey: 'phPending' },
      { id: 'ph-inventory', label: 'Stock', icon: 'package', badgeKey: 'phLowStock' },
      { id: 'ph-movements', label: 'Ledger', icon: 'arrow-left-right' }
    ],
    patient: [
      { id: 'pat-dashboard', label: 'Home', icon: 'heart-pulse' },
      { id: 'pat-appointments', label: 'Book', icon: 'calendar' },
      { id: 'pat-lab-reports', label: 'Reports', icon: 'flask-conical' },
      { id: 'pat-billing', label: 'Bills', icon: 'receipt' }
    ]
  };

  const App = {
    currentRoute: '',
    shellBound: false,

    init() {
      AHMS.Storage.init(false);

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
      const fullHospName = settings.hospitalName || 'ApexCare HMS';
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

      const searchBox = document.getElementById('global-search-container');
      if (searchBox) searchBox.classList.toggle('hidden', user.role === 'patient');
      const mobSearchBtn = document.getElementById('btn-mobile-search');
      if (mobSearchBtn) mobSearchBtn.classList.toggle('hidden', user.role === 'patient');
      const mobSearchBar = document.getElementById('mobile-search-bar');
      if (mobSearchBar) mobSearchBar.classList.add('hidden');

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
      const patients = AHMS.Data.getPatients();
      const invoices = AHMS.Data.getInvoices();
      const labOrders = AHMS.Data.getLabOrders();
      const rxs = AHMS.Data.getPrescriptions();
      const meds = AHMS.Data.getMedicinesWithStock();
      const admissions = AHMS.Data.getAdmissions();
      const surgeries = AHMS.Data.getSurgeries();

      return {
        recQueue: apts.filter((a) => ['Waiting for Consultation', 'Registered', 'Triage / Vitals Recorded', 'Sent to Doctor'].includes(a.status)).length,
        erActive: patients.filter((p) => p.patientType === 'Emergency' && p.workflowStatus !== 'Visit / Discharge Completed').length,
        triageWaiting: apts.filter((a) => !['Completed', 'Cancelled'].includes(a.status)).length,
        ipdActive: admissions.filter((a) => a.status === 'Admitted').length,
        otScheduled: surgeries.filter((s) => !['Completed', 'Cancelled'].includes(s.status)).length,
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
        const isAlert = ['phLowStock', 'pendingBills', 'docWaiting', 'erActive'].includes(it.badgeKey);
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

      this.renderMobileBottomNav(user, counts);
      AHMS.UI.refreshIcons();
    },

    renderMobileBottomNav(user, counts) {
      const bar = document.getElementById('mobile-bottom-nav');
      if (!bar || !user) return;
      const tabs = MOBILE_TABS[user.role] || [];
      const inPrimary = tabs.some((t) => t.id === this.currentRoute);

      bar.innerHTML = tabs.map((t) => {
        const badgeVal = t.badgeKey ? counts[t.badgeKey] : 0;
        const active = this.currentRoute === t.id ? 'active' : '';
        return `
          <button type="button" class="mobile-nav-btn ${active}" data-route="${t.id}">
            <i data-lucide="${t.icon}"></i>
            <span>${AHMS.UI.esc(t.label)}</span>
            ${badgeVal > 0 ? `<span class="mobile-nav-badge">${badgeVal > 99 ? '99+' : badgeVal}</span>` : ''}
          </button>
        `;
      }).join('') + `
        <button type="button" class="mobile-nav-btn ${!inPrimary ? 'active' : ''}" id="mobile-nav-more-btn">
          <i data-lucide="menu"></i>
          <span>Menu</span>
        </button>
      `;

      bar.querySelectorAll('.mobile-nav-btn[data-route]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.navigate(btn.dataset.route);
          this.closeMobileSidebar();
        });
      });
      bar.querySelector('#mobile-nav-more-btn')?.addEventListener('click', () => {
        const sb = document.getElementById('sidebar');
        const bd = document.getElementById('sidebar-backdrop');
        const isOpen = sb?.classList.contains('mobile-open');
        if (isOpen) {
          this.closeMobileSidebar();
        } else {
          sb?.classList.add('mobile-open');
          bd?.classList.add('active');
        }
      });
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

      document.querySelectorAll('#sidebar-nav .sidebar-nav-item').forEach((el) => {
        el.classList.toggle('active', el.dataset.route === route);
      });
      document.querySelectorAll('#mobile-bottom-nav .mobile-nav-btn[data-route]').forEach((el) => {
        el.classList.toggle('active', el.dataset.route === route);
      });

      const crumbs = ROUTE_TITLES[route] || [user.roleLabel, 'Workspace'];
      const bc = document.getElementById('breadcrumb-nav');
      if (bc) {
        bc.innerHTML = `<span>${AHMS.UI.esc(crumbs[0])}</span> <span>/</span> <span class="crumb-current">${AHMS.UI.esc(crumbs[1])}</span>`;
      }

      if (route.startsWith('admin-')) AHMS.Admin.renderRoute(route, container);
      else if (route.startsWith('rec-')) AHMS.Receptionist.renderRoute(route, container);
      else if (route.startsWith('nurse-')) AHMS.Nurse.renderRoute(route, container);
      else if (route.startsWith('doc-')) AHMS.Doctor.renderRoute(route, container);
      else if (route.startsWith('lab-')) AHMS.Laboratory.renderRoute(route, container);
      else if (route.startsWith('ph-')) AHMS.Pharmacy.renderRoute(route, container);
      else if (route.startsWith('pat-')) AHMS.PatientPortal.renderRoute(route, container);

      AHMS.UI.enhanceMobileTables(container);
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
        'Restore all patients, IPD beds, OT schedules, diagnostics, pharmacy stock, and invoices to clean factory demo data?',
        () => {
          AHMS.Storage.resetDemoData();
          AHMS.Doctor.activeConsultationState = null;
          AHMS.UI.showToast('Demo Data Reset', 'Fresh sample multi-specialty hospital data has been restored.', 'success');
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
      document.getElementById('demo-role-switcher')?.addEventListener('change', (e) => {
        AHMS.GuidedTour.stop();
        const user = AHMS.Auth.switchRoleDemo(e.target.value);
        if (user) {
          AHMS.UI.showToast('DEMO MODE Role Switch', `Signed in as ${user.roleLabel} (${user.name}).`, 'info');
          this.launchWorkspace(user, true);
        }
      });

      ['btn-start-tour-banner', 'btn-restart-tour', 'btn-sidebar-tour'].forEach((id) => {
        document.getElementById(id)?.addEventListener('click', () => {
          AHMS.GuidedTour.start(AHMS.Auth.getCurrentUser()?.role);
        });
      });

      document.getElementById('btn-reset-demo-banner')?.addEventListener('click', () => this.confirmResetDemo());

      document.getElementById('btn-sidebar-logout')?.addEventListener('click', () => {
        AHMS.Auth.logout();
        this.showLogin();
      });

      document.getElementById('btn-collapse-sidebar')?.addEventListener('click', () => {
        document.getElementById('sidebar')?.classList.toggle('collapsed');
      });

      document.getElementById('btn-mobile-menu')?.addEventListener('click', () => {
        document.getElementById('sidebar')?.classList.add('mobile-open');
        document.getElementById('sidebar-backdrop')?.classList.add('active');
      });
      document.getElementById('sidebar-backdrop')?.addEventListener('click', () => this.closeMobileSidebar());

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
        if (!e.target.closest('#mobile-search-container')) document.getElementById('mobile-search-results')?.classList.add('hidden');
      });

      // Mobile Search Toggle
      const mobSearchBar = document.getElementById('mobile-search-bar');
      const mobSearchInp = document.getElementById('mobile-search-input');
      document.getElementById('btn-mobile-search')?.addEventListener('click', () => {
        if (!mobSearchBar) return;
        const opening = mobSearchBar.classList.contains('hidden');
        mobSearchBar.classList.toggle('hidden');
        if (opening) setTimeout(() => mobSearchInp?.focus(), 60);
      });
      document.getElementById('btn-close-mobile-search')?.addEventListener('click', () => {
        mobSearchBar?.classList.add('hidden');
        if (mobSearchInp) mobSearchInp.value = '';
        document.getElementById('mobile-search-results')?.classList.add('hidden');
      });

      // Keep dynamically filtered tables mobile-friendly
      const mainEl = document.getElementById('main-content');
      if (mainEl && typeof MutationObserver !== 'undefined') {
        let rafScheduled = false;
        const observer = new MutationObserver(() => {
          if (rafScheduled) return;
          rafScheduled = true;
          const schedule = window.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
          schedule(() => {
            rafScheduled = false;
            AHMS.UI.enhanceMobileTables(mainEl);
          });
        });
        observer.observe(mainEl, { childList: true, subtree: true });
      }

      const bindGlobalSearch = (searchInp, searchDrop, onSelected = null) => {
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
          AHMS.Data.getBeds().forEach((b) => {
            if (`${b.bedNumber} ${b.ward}`.toLowerCase().includes(q)) {
              results.push({
                type: 'Bed',
                title: `${b.bedNumber} (${b.ward})`,
                sub: `₹${b.dailyRate}/day`,
                badge: b.status,
                action: () => b.currentAdmissionId ? AHMS.IPD.openAdmissionChartModal(b.currentAdmissionId) : AHMS.IPD.openAdmitModal(null, b.id)
              });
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
            searchDrop.innerHTML = results.slice(0, 9).map((r, idx) => `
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
                if (onSelected) onSelected();
                results[Number(el.dataset.idx)].action();
              });
            });
          }
          searchDrop.classList.remove('hidden');
        });
      };

      bindGlobalSearch(document.getElementById('global-search-input'), document.getElementById('global-search-results'));
      bindGlobalSearch(mobSearchInp, document.getElementById('mobile-search-results'), () => mobSearchBar?.classList.add('hidden'));
    }
  };

  AHMS.App = App;

  document.addEventListener('DOMContentLoaded', () => {
    App.init();
  });
})(window.AHMS);
