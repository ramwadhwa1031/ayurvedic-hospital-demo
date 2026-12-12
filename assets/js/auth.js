/* ==========================================================================
   ApexCare HMS — Authentication, Roles, Navigation & Login Screen
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const SESSION_KEY = 'hms_current_session';

  const ROLE_NAV = {
    admin: [
      { section: 'Overview' },
      { id: 'admin-dashboard', label: 'Executive Dashboard', icon: 'layout-dashboard' },
      { section: 'Hospital Operations' },
      { id: 'admin-doctors', label: 'Doctor Management', icon: 'stethoscope' },
      { id: 'admin-employees', label: 'Staff & Nurses', icon: 'users' },
      { id: 'admin-patients', label: 'All Patients', icon: 'user-round' },
      { id: 'admin-ipd', label: 'Wards, Beds & IPD', icon: 'bed-double', badgeKey: 'ipdActive' },
      { id: 'admin-ot', label: 'OT & Surgeries', icon: 'heart-handshake', badgeKey: 'otScheduled' },
      { id: 'admin-billing', label: 'Billing & TPA Finance', icon: 'receipt', badgeKey: 'pendingBills' },
      { section: 'Configuration & Insights' },
      { id: 'admin-master', label: 'Master Catalogues', icon: 'database' },
      { id: 'admin-hospital', label: 'Hospital Settings', icon: 'building-2' },
      { id: 'admin-reports', label: 'Reports & Analytics', icon: 'bar-chart-3' },
      { id: 'admin-logs', label: 'Activity Logs', icon: 'activity' }
    ],
    receptionist: [
      { section: 'Front Desk & ER' },
      { id: 'rec-dashboard', label: 'Front Desk Dashboard', icon: 'layout-dashboard' },
      { id: 'rec-patients', label: 'Patients Directory', icon: 'users' },
      { id: 'rec-emergency', label: 'Emergency / ER Intake', icon: 'siren', badgeKey: 'erActive' },
      { id: 'rec-appointments', label: 'Appointments & Slots', icon: 'calendar-clock' },
      { id: 'rec-queue', label: 'Patient Queue', icon: 'list-ordered', badgeKey: 'recQueue' },
      { section: 'In-Patient & Accounts' },
      { id: 'rec-ipd', label: 'IPD Admissions & Beds', icon: 'bed-double', badgeKey: 'ipdActive' },
      { id: 'rec-billing', label: 'Billing, TPA & Invoices', icon: 'receipt', badgeKey: 'pendingBills' }
    ],
    nurse: [
      { section: 'Nursing Station' },
      { id: 'nurse-dashboard', label: 'Nursing Dashboard', icon: 'layout-dashboard' },
      { id: 'nurse-triage', label: 'OPD & ER Vitals Triage', icon: 'thermometer', badgeKey: 'triageWaiting' },
      { id: 'nurse-ipd', label: 'IPD Wards, Beds & MAR', icon: 'bed-double', badgeKey: 'ipdActive' },
      { id: 'nurse-ot', label: 'OT Pre-Op Checklists', icon: 'clipboard-check', badgeKey: 'otScheduled' }
    ],
    doctor: [
      { section: 'Clinical Care' },
      { id: 'doc-dashboard', label: 'Doctor Dashboard', icon: 'layout-dashboard' },
      { id: 'doc-queue', label: 'OPD / ER Queue', icon: 'clipboard-list', badgeKey: 'docWaiting' },
      { id: 'doc-ipd', label: 'IPD Rounds & Discharge', icon: 'bed-double', badgeKey: 'ipdActive' },
      { id: 'doc-ot', label: 'OT & Surgeries', icon: 'heart-handshake', badgeKey: 'otScheduled' },
      { id: 'doc-consultations', label: 'Consultations', icon: 'stethoscope' },
      { id: 'doc-lab-reports', label: 'Diagnostic Reports', icon: 'flask-conical', badgeKey: 'docLabReady' },
      { id: 'doc-prescriptions', label: 'Prescriptions', icon: 'pill' }
    ],
    lab: [
      { section: 'Diagnostics Center' },
      { id: 'lab-dashboard', label: 'Diagnostics Dashboard', icon: 'layout-dashboard' },
      { id: 'lab-queue', label: 'Lab & Radiology Queue', icon: 'flask-conical', badgeKey: 'labPending' },
      { id: 'lab-reports', label: 'Published Reports', icon: 'file-check-2' }
    ],
    pharmacy: [
      { section: 'Central Pharmacy' },
      { id: 'ph-dashboard', label: 'Pharmacy Dashboard', icon: 'layout-dashboard' },
      { id: 'ph-prescriptions', label: 'Prescription Queue', icon: 'clipboard-check', badgeKey: 'phPending' },
      { id: 'ph-inventory', label: 'Inventory & Batches', icon: 'package', badgeKey: 'phLowStock' },
      { id: 'ph-movements', label: 'Stock Movements', icon: 'arrow-left-right' }
    ],
    patient: [
      { section: 'My Health Portal' },
      { id: 'pat-dashboard', label: 'My Overview', icon: 'heart-pulse' },
      { id: 'pat-appointments', label: 'Appointments & Booking', icon: 'calendar' },
      { id: 'pat-consultations', label: 'Consultations', icon: 'stethoscope' },
      { id: 'pat-prescriptions', label: 'Prescriptions & Meds', icon: 'pill' },
      { id: 'pat-lab-reports', label: 'Lab & Radiology Reports', icon: 'flask-conical' },
      { id: 'pat-ipd', label: 'IPD & Discharge Summaries', icon: 'bed-double' },
      { id: 'pat-billing', label: 'Invoices & Payments', icon: 'receipt' }
    ]
  };

  const DEFAULT_ROUTE = {
    admin: 'admin-dashboard',
    receptionist: 'rec-dashboard',
    nurse: 'nurse-dashboard',
    doctor: 'doc-dashboard',
    lab: 'lab-dashboard',
    pharmacy: 'ph-dashboard',
    patient: 'pat-dashboard'
  };

  const Auth = {
    ROLE_NAV,
    DEFAULT_ROUTE,

    getCurrentUser() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        const session = JSON.parse(raw);
        const user = AHMS.Data.getUsers().find((u) => u.id === session.userId);
        if (!user || user.status === 'Inactive') return null;
        return { ...user, activePatientId: session.activePatientId || user.patientId || null };
      } catch (e) {
        return null;
      }
    },

    login(username, password) {
      const users = AHMS.Data.getUsers();
      const user = users.find(
        (u) => u.username.toLowerCase() === String(username).trim().toLowerCase() && u.password === password
      );
      if (!user) {
        return { ok: false, error: 'Invalid username or password. Use one of the demo accounts below.' };
      }
      if (user.status === 'Inactive') {
        return { ok: false, error: 'This account is currently deactivated. Contact Super Admin.' };
      }
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        userId: user.id,
        role: user.role,
        activePatientId: user.patientId || null,
        loggedInAt: new Date().toISOString()
      }));
      AHMS.Data.logActivity(`Signed in as ${user.roleLabel}`, user.id);
      return { ok: true, user };
    },

    switchRoleDemo(role) {
      const users = AHMS.Data.getUsers();
      const user = users.find((u) => u.role === role && u.status === 'Active');
      if (!user) return false;
      const existing = JSON.parse(localStorage.getItem(SESSION_KEY) || '{}');
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        userId: user.id,
        role: user.role,
        activePatientId: role === 'patient' ? (existing.activePatientId || user.patientId || 'PAT-2026-0001') : null,
        loggedInAt: new Date().toISOString()
      }));
      AHMS.Data.logActivity(`DEMO MODE: Switched role to ${user.roleLabel}`, user.id);
      return user;
    },

    setDemoPatientId(patientId) {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const session = JSON.parse(raw);
      session.activePatientId = patientId;
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    },

    logout() {
      const user = this.getCurrentUser();
      if (user) AHMS.Data.logActivity(`Signed out (${user.roleLabel})`, user.id);
      localStorage.removeItem(SESSION_KEY);
    },

    renderLoginScreen(onSuccess) {
      const settings = AHMS.Data.getSettings();
      const root = document.getElementById('login-view');
      const shell = document.getElementById('app-shell');
      shell.classList.add('hidden');
      root.classList.remove('hidden');

      const demoAccounts = [
        { role: 'Super Admin', user: 'admin', pass: 'admin123' },
        { role: 'Receptionist', user: 'reception', pass: 'reception123' },
        { role: 'Nurse (Triage & IPD)', user: 'nurse', pass: 'nurse123' },
        { role: 'Doctor / Specialist', user: 'doctor', pass: 'doctor123' },
        { role: 'Diagnostics (Lab/Rad)', user: 'lab', pass: 'lab123' },
        { role: 'Pharmacist', user: 'pharmacy', pass: 'pharmacy123' },
        { role: 'Patient Portal', user: 'patient', pass: 'patient123' }
      ];

      root.innerHTML = `
        <div class="login-brand-pane">
          <div class="login-logo-row">
            <img src="assets/images/logo.svg" alt="HMS Logo" />
            <div>
              <div class="login-brand-name">${AHMS.UI.esc(settings.hospitalName || 'ApexCare Multi-Specialty Hospital')}</div>
              <div class="login-brand-tag">${AHMS.UI.esc(settings.tagline || 'Integrated Multi-Specialty Clinical & Hospital Care')}</div>
            </div>
          </div>

          <div class="login-hero">
            <div class="login-hero-badge">
              <i data-lucide="sparkles" style="width:14px;height:14px;"></i>
              Multi-Specialty Hospital Management Prototype
            </div>
            <h1>Connected Care Across Every Hospital Department</h1>
            <p>
              Experience a complete end-to-end hospital workflow — from OPD &amp; Emergency triage, doctor slot scheduling,
              SOAP consultations with ICD-10 diagnosis, IPD wards &amp; bed management, OT surgery scheduling,
              Pathology/Radiology diagnostics, and central pharmacy to TPA/Insurance GST billing.
            </p>
            <div class="login-feature-list">
              <div class="login-feature-item"><i data-lucide="check-circle-2"></i> 7 Role-Based Portals</div>
              <div class="login-feature-item"><i data-lucide="check-circle-2"></i> IPD Wards, ICU &amp; Bed Matrix</div>
              <div class="login-feature-item"><i data-lucide="check-circle-2"></i> Emergency Triage &amp; OT</div>
              <div class="login-feature-item"><i data-lucide="check-circle-2"></i> Lab, Radiology &amp; TPA Billing</div>
            </div>
          </div>

          <div class="login-pane-footer">
            <span><i data-lucide="shield-check" style="width:14px;height:14px;vertical-align:middle;"></i> 100% Client-Side Persistent LocalStorage + IndexedDB</span>
            <span>${AHMS.UI.esc(settings.workingHours || '')}</span>
          </div>
        </div>

        <div class="login-form-pane">
          <div class="login-card">
            <h2>Sign in to Hospital HMS</h2>
            <p class="login-sub">Enter credentials or click any role card below to quick-sign in &amp; explore.</p>

            <form id="ahms-login-form" autocomplete="off">
              <div class="mb-3">
                <label class="form-label-ahms" for="login-username">Username <span class="req">*</span></label>
                <input type="text" id="login-username" class="form-control-ahms" placeholder="e.g. reception, nurse, doctor, admin" value="reception" required />
              </div>
              <div class="mb-3">
                <label class="form-label-ahms" for="login-password">Password <span class="req">*</span></label>
                <input type="password" id="login-password" class="form-control-ahms" placeholder="Enter password" value="reception123" required />
              </div>
              <div id="login-error" class="form-warning hidden" style="background:var(--danger-bg);color:var(--danger-text);border-color:#F5C6C2;margin-bottom:12px;"></div>
              <button type="submit" class="btn-ahms btn-primary-ahms w-100" style="padding:10px 16px;">
                <i data-lucide="log-in"></i> Sign In to Workspace
              </button>
            </form>

            <div class="demo-credentials-box">
              <div class="demo-cred-header">
                <span>Demo Accounts (Click to Quick-Sign In)</span>
              </div>
              <div class="demo-cred-grid">
                ${demoAccounts.map((acc) => `
                  <button type="button" class="demo-account-btn" data-user="${acc.user}" data-pass="${acc.pass}">
                    <strong>${acc.role}</strong>
                    <small>${acc.user} / ${acc.pass}</small>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      AHMS.UI.refreshIcons();

      const form = root.querySelector('#ahms-login-form');
      const errBox = root.querySelector('#login-error');
      const userInp = root.querySelector('#login-username');
      const passInp = root.querySelector('#login-password');

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = Auth.login(userInp.value, passInp.value);
        if (!res.ok) {
          errBox.textContent = res.error;
          errBox.classList.remove('hidden');
          return;
        }
        errBox.classList.add('hidden');
        onSuccess(res.user);
      });

      root.querySelectorAll('.demo-account-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          userInp.value = btn.dataset.user;
          passInp.value = btn.dataset.pass;
          const res = Auth.login(btn.dataset.user, btn.dataset.pass);
          if (res.ok) onSuccess(res.user);
        });
      });
    }
  };

  AHMS.Auth = Auth;
})(window.AHMS);
