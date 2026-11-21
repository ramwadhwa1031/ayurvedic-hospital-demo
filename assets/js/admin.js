/* ==========================================================================
   PrakritiCare AHMS — Super Admin Module (Dashboard, Doctors, Staff, Master Data, Reports)
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  let activeCharts = [];

  function destroyCharts() {
    activeCharts.forEach((c) => { try { c.destroy(); } catch (e) {} });
    activeCharts = [];
  }

  const Admin = {
    renderRoute(route, container) {
      destroyCharts();
      switch (route) {
        case 'admin-dashboard': this.renderDashboard(container); break;
        case 'admin-doctors': this.renderDoctors(container); break;
        case 'admin-employees': this.renderEmployees(container); break;
        case 'admin-patients': AHMS.Receptionist.renderPatients(container, { readOnlyQuick: false, isAdmin: true }); break;
        case 'admin-billing': AHMS.Billing.render(container, { isAdmin: true }); break;
        case 'admin-master': this.renderMasterData(container); break;
        case 'admin-hospital': this.renderHospitalSettings(container); break;
        case 'admin-reports': this.renderReports(container); break;
        case 'admin-logs': AHMS.Notifications.renderActivityLogsPage(container); break;
        default: this.renderDashboard(container);
      }
    },

    /* ======================================================================
       A. ADMIN DASHBOARD
       ====================================================================== */
    renderDashboard(container) {
      const patients = AHMS.Data.getPatients();
      const doctors = AHMS.Data.getDoctors();
      const appointments = AHMS.Data.getAppointments();
      const invoices = AHMS.Data.getInvoices();
      const labOrders = AHMS.Data.getLabOrders();
      const prescriptions = AHMS.Data.getPrescriptions();
      const today = new Date().toISOString().split('T')[0];

      const todayApts = appointments.filter((a) => a.date === today && a.status !== 'Cancelled');
      const totalRevenue = invoices.filter((i) => i.status !== 'Refunded').reduce((s, i) => s + (Number(i.paidAmount) || 0), 0);
      const pendingBills = invoices.filter((i) => ['Pending', 'Partial'].includes(i.status));
      const pendingLabs = labOrders.filter((l) => l.status !== 'Report Ready');
      const pendingRx = prescriptions.filter((r) => r.status !== 'Dispensed');

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Hospital Executive Dashboard</h1>
            <p class="page-subtitle">Real-time operational overview across reception, consultation, laboratory, pharmacy & finance</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-outline-ahms" id="adm-export-json"><i data-lucide="download"></i> Export JSON</button>
            <button class="btn-ahms btn-primary-ahms" id="adm-goto-reports"><i data-lucide="bar-chart-3"></i> View Reports</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Total Patients</div>
              <div class="kpi-value">${patients.length}</div>
              <div class="kpi-sub">${patients.filter((p) => p.workflowStatus !== 'Visit Completed').length} active in hospital flow</div>
            </div>
            <div class="kpi-icon sage"><i data-lucide="users"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Today's Appointments</div>
              <div class="kpi-value">${todayApts.length}</div>
              <div class="kpi-sub">${appointments.length} total scheduled</div>
            </div>
            <div class="kpi-icon info"><i data-lucide="calendar-check"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Active Doctors</div>
              <div class="kpi-value">${doctors.filter((d) => d.status === 'Active').length}</div>
              <div class="kpi-sub">${doctors.filter((d) => d.availability === 'Available').length} available today</div>
            </div>
            <div class="kpi-icon beige"><i data-lucide="stethoscope"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Collected Revenue</div>
              <div class="kpi-value">${AHMS.UI.formatCurrency(totalRevenue)}</div>
              <div class="kpi-sub">${pendingBills.length} pending bills</div>
            </div>
            <div class="kpi-icon sage"><i data-lucide="indian-rupee"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Pending Lab Tests</div>
              <div class="kpi-value">${pendingLabs.length}</div>
              <div class="kpi-sub">${labOrders.filter((l) => l.status === 'Report Ready').length} reports published</div>
            </div>
            <div class="kpi-icon purple"><i data-lucide="flask-conical"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Pending Medicine Orders</div>
              <div class="kpi-value">${pendingRx.length}</div>
              <div class="kpi-sub">${prescriptions.filter((r) => r.status === 'Dispensed').length} dispensed</div>
            </div>
            <div class="kpi-icon warning"><i data-lucide="pill"></i></div>
          </div>
        </div>

        <div class="row g-3 mb-3">
          <div class="col-lg-7">
            <div class="ahms-card">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="trending-up"></i> Department Activity & Patient Registrations</div>
              </div>
              <div class="ahms-card-body">
                <div class="chart-box"><canvas id="chart-dept-activity"></canvas></div>
              </div>
            </div>
          </div>
          <div class="col-lg-5">
            <div class="ahms-card">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="pie-chart"></i> Revenue Breakdown by Service</div>
              </div>
              <div class="ahms-card-body">
                <div class="chart-box"><canvas id="chart-revenue-mix"></canvas></div>
              </div>
            </div>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-lg-7">
            <div class="ahms-card">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="git-branch"></i> Live Patient Journey Tracker</div>
                <button class="btn-ahms btn-sm-ahms btn-sage" id="adm-view-all-pat">Manage Patients</button>
              </div>
              <div class="table-wrap">
                <table class="ahms-table">
                  <thead><tr><th>Patient</th><th>Mobile</th><th>Current Workflow Stage</th><th>Updated</th></tr></thead>
                  <tbody>
                    ${patients.slice(0, 6).map((p) => `
                      <tr>
                        <td><strong>${AHMS.UI.esc(p.fullName)}</strong><br/><small style="color:var(--text-muted);">${p.id}</small></td>
                        <td>${AHMS.UI.esc(p.mobile)}</td>
                        <td>${AHMS.UI.statusBadge(p.workflowStatus)}</td>
                        <td><small style="color:var(--text-muted);">${AHMS.UI.timeAgo(p.updated_at)}</small></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div class="col-lg-5">
            <div class="ahms-card">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="activity"></i> Recent Department Logs</div>
                <button class="btn-ahms btn-sm-ahms btn-outline-ahms" id="adm-view-all-logs">View All</button>
              </div>
              <div class="ahms-card-body" style="padding:12px 16px;">
                ${AHMS.Data.getActivityLogs().slice(0, 6).map((l) => `
                  <div style="padding:8px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:10px;">
                    <div>
                      <div style="font-size:13px;font-weight:600;">${AHMS.UI.esc(l.action)}</div>
                      <small style="color:var(--text-muted);">${AHMS.UI.esc(l.user)} (${AHMS.UI.esc(l.role)})</small>
                    </div>
                    <small style="color:var(--text-muted);white-space:nowrap;">${AHMS.UI.timeAgo(l.timestamp)}</small>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      // Render Chart.js charts
      if (window.Chart) {
        const revMap = { Registration: 0, Consultation: 0, Laboratory: 0, Medicine: 0, Treatment: 0 };
        invoices.filter((i) => i.status !== 'Refunded').forEach((inv) => {
          (inv.items || []).forEach((it) => {
            const k = revMap[it.category] !== undefined ? it.category : 'Treatment';
            revMap[k] += Number(it.amount) || 0;
          });
        });

        const ctx1 = document.getElementById('chart-dept-activity')?.getContext('2d');
        if (ctx1) {
          activeCharts.push(new Chart(ctx1, {
            type: 'bar',
            data: {
              labels: ['Patients', 'Appointments', 'Consultations', 'Lab Orders', 'Prescriptions', 'Invoices'],
              datasets: [{
                label: 'Active Records',
                data: [
                  patients.length,
                  appointments.length,
                  AHMS.Data.getConsultations().length,
                  labOrders.length,
                  prescriptions.length,
                  invoices.length
                ],
                backgroundColor: ['#1B4332', '#2D6A4F', '#40916C', '#52B788', '#A98754', '#74C69D'],
                borderRadius: 8
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
            }
          }));
        }

        const ctx2 = document.getElementById('chart-revenue-mix')?.getContext('2d');
        if (ctx2) {
          activeCharts.push(new Chart(ctx2, {
            type: 'doughnut',
            data: {
              labels: Object.keys(revMap),
              datasets: [{
                data: Object.values(revMap),
                backgroundColor: ['#D8C8AE', '#1B4332', '#40916C', '#52B788', '#A98754'],
                borderWidth: 2,
                borderColor: '#FFFFFF'
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'bottom' } },
              cutout: '62%'
            }
          }));
        }
      }

      container.querySelector('#adm-goto-reports')?.addEventListener('click', () => AHMS.App.navigate('admin-reports'));
      container.querySelector('#adm-view-all-pat')?.addEventListener('click', () => AHMS.App.navigate('admin-patients'));
      container.querySelector('#adm-view-all-logs')?.addEventListener('click', () => AHMS.App.navigate('admin-logs'));
      container.querySelector('#adm-export-json')?.addEventListener('click', () => this.downloadJsonBackup());
      AHMS.UI.refreshIcons();
    },

    /* ======================================================================
       B. DOCTOR MANAGEMENT
       ====================================================================== */
    renderDoctors(container) {
      const doctors = AHMS.Data.getDoctors();
      const cons = AHMS.Data.getConsultations();

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Doctor Management</h1>
            <p class="page-subtitle">Manage Ayurvedic physicians, specializations, schedules, and consultation fees</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-primary-ahms" id="btn-add-doctor"><i data-lucide="user-plus"></i> Add Doctor</button>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="stethoscope"></i> Registered Physicians (${doctors.length})</div>
            <input type="text" id="doc-search" class="form-control-ahms search-input" placeholder="Search doctor or specialization..." />
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Specialization & Qualification</th>
                  <th>Experience</th>
                  <th>Schedule</th>
                  <th>Fee</th>
                  <th>Availability</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="admin-doctors-tbody"></tbody>
            </table>
          </div>
        </div>
      `;

      const renderRows = () => {
        const q = (container.querySelector('#doc-search')?.value || '').toLowerCase();
        const list = AHMS.Data.getDoctors().filter((d) => `${d.name} ${d.specialization} ${d.qualification}`.toLowerCase().includes(q));
        const tbody = container.querySelector('#admin-doctors-tbody');
        tbody.innerHTML = list.map((d) => {
          const conCount = cons.filter((c) => c.doctorId === d.id).length;
          return `
            <tr>
              <td>
                <div style="font-weight:700;color:var(--forest-800);">${AHMS.UI.esc(d.name)}</div>
                <small style="color:var(--text-muted);">${d.id} | ${AHMS.UI.esc(d.phone)}</small>
              </td>
              <td>
                <div>${AHMS.UI.esc(d.specialization)}</div>
                <small style="color:var(--text-muted);">${AHMS.UI.esc(d.qualification)}</small>
              </td>
              <td>${d.experience} yrs<br/><small style="color:var(--text-muted);">${conCount} consultations</small></td>
              <td>
                <div style="font-size:12.5px;">${AHMS.UI.esc((d.workingDays || []).join(', '))}</div>
                <small style="color:var(--text-muted);">${AHMS.UI.esc(d.workingHours)}</small>
              </td>
              <td><strong>${AHMS.UI.formatCurrency(d.consultationFee)}</strong></td>
              <td>${AHMS.UI.statusBadge(d.availability)}</td>
              <td>${AHMS.UI.statusBadge(d.status)}</td>
              <td>
                <div style="display:flex;gap:5px;">
                  <button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-view-doc" data-id="${d.id}" title="Profile"><i data-lucide="eye"></i></button>
                  <button class="btn-ahms btn-sm-ahms btn-sage btn-edit-doc" data-id="${d.id}" title="Edit"><i data-lucide="pencil"></i></button>
                  <button class="btn-ahms btn-sm-ahms btn-beige btn-toggle-doc" data-id="${d.id}" title="Toggle Active">${d.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                  <button class="btn-ahms btn-sm-ahms btn-danger-ahms btn-del-doc" data-id="${d.id}" title="Delete"><i data-lucide="trash-2"></i></button>
                </div>
              </td>
            </tr>
          `;
        }).join('');

        tbody.querySelectorAll('.btn-view-doc').forEach((b) => b.addEventListener('click', () => this.openDoctorProfile(b.dataset.id)));
        tbody.querySelectorAll('.btn-edit-doc').forEach((b) => b.addEventListener('click', () => this.openDoctorModal(AHMS.Data.getDoctorById(b.dataset.id), () => this.renderDoctors(container))));
        tbody.querySelectorAll('.btn-toggle-doc').forEach((b) => b.addEventListener('click', () => {
          AHMS.Data.toggleDoctorStatus(b.dataset.id);
          AHMS.UI.showToast('Doctor Status Updated', 'Availability status saved.', 'info');
          this.renderDoctors(container);
        }));
        tbody.querySelectorAll('.btn-del-doc').forEach((b) => b.addEventListener('click', () => {
          AHMS.UI.confirmDialog('Delete Doctor', 'Remove this doctor from the directory?', () => {
            AHMS.Data.deleteDoctor(b.dataset.id);
            AHMS.UI.showToast('Doctor Removed', 'Doctor record deleted.', 'warning');
            this.renderDoctors(container);
          }, 'Delete', true);
        }));
        AHMS.UI.refreshIcons();
      };

      renderRows();
      container.querySelector('#doc-search')?.addEventListener('input', renderRows);
      container.querySelector('#btn-add-doctor')?.addEventListener('click', () => this.openDoctorModal(null, () => this.renderDoctors(container)));
    },

    openDoctorProfile(docId) {
      const d = AHMS.Data.getDoctorById(docId);
      if (!d) return;
      const cons = AHMS.Data.getConsultations().filter((c) => c.doctorId === d.id);
      AHMS.UI.openModal({
        title: `Doctor Profile — ${d.name}`,
        icon: 'stethoscope',
        bodyHtml: `
          <div style="display:flex;gap:14px;align-items:center;margin-bottom:16px;padding:14px;background:var(--sage-50);border-radius:12px;">
            <div class="patient-avatar" style="width:54px;height:54px;font-size:18px;">${AHMS.UI.initials(d.name)}</div>
            <div>
              <h4 style="font-size:17px;">${AHMS.UI.esc(d.name)}</h4>
              <div style="color:var(--forest-700);font-weight:600;font-size:13px;">${AHMS.UI.esc(d.specialization)} — ${AHMS.UI.esc(d.qualification)}</div>
              <div style="margin-top:4px;">${AHMS.UI.statusBadge(d.availability)} ${AHMS.UI.statusBadge(d.status)}</div>
            </div>
          </div>
          <div class="row g-3" style="font-size:13.5px;">
            <div class="col-6"><strong>Department:</strong><br/>${AHMS.UI.esc(d.department)}</div>
            <div class="col-6"><strong>Experience:</strong><br/>${d.experience} Years</div>
            <div class="col-6"><strong>Phone:</strong><br/>${AHMS.UI.esc(d.phone)}</div>
            <div class="col-6"><strong>Email:</strong><br/>${AHMS.UI.esc(d.email)}</div>
            <div class="col-6"><strong>Working Days:</strong><br/>${AHMS.UI.esc((d.workingDays || []).join(', '))}</div>
            <div class="col-6"><strong>Working Hours:</strong><br/>${AHMS.UI.esc(d.workingHours)}</div>
            <div class="col-6"><strong>Consultation Fee:</strong><br/>${AHMS.UI.formatCurrency(d.consultationFee)}</div>
            <div class="col-6"><strong>Completed Consultations:</strong><br/>${cons.length}</div>
            <div class="col-12"><strong>Clinical Bio:</strong><br/><span style="color:var(--text-secondary);">${AHMS.UI.esc(d.bio || '—')}</span></div>
          </div>
        `,
        footerHtml: `<button class="btn-ahms btn-primary-ahms" onclick="AHMS.UI.closeModal()">Close</button>`
      });
    },

    openDoctorModal(doc = null, onSaved = null) {
      const depts = AHMS.Data.getSettings().departments || [];
      const allDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const curDays = doc?.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

      AHMS.UI.openModal({
        title: doc ? `Edit Doctor — ${doc.name}` : 'Add New Ayurvedic Doctor',
        icon: 'stethoscope',
        size: 'modal-lg',
        bodyHtml: `
          <form id="doctor-form">
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label-ahms">Doctor Full Name <span class="req">*</span></label>
                <input type="text" id="df-name" class="form-control-ahms" value="${AHMS.UI.esc(doc?.name || '')}" placeholder="Dr. Name" required />
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Department <span class="req">*</span></label>
                <select id="df-dept" class="form-select-ahms">
                  ${depts.map((dp) => `<option value="${AHMS.UI.esc(dp.name)}" ${doc?.department === dp.name ? 'selected' : ''}>${AHMS.UI.esc(dp.name)}</option>`).join('')}
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Specialization <span class="req">*</span></label>
                <input type="text" id="df-spec" class="form-control-ahms" value="${AHMS.UI.esc(doc?.specialization || '')}" placeholder="e.g. Kayachikitsa, Panchakarma" required />
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Qualification <span class="req">*</span></label>
                <input type="text" id="df-qual" class="form-control-ahms" value="${AHMS.UI.esc(doc?.qualification || 'BAMS, MD (Ayurveda)')}" required />
              </div>
              <div class="col-md-4">
                <label class="form-label-ahms">Experience (Years)</label>
                <input type="number" id="df-exp" class="form-control-ahms" min="0" value="${doc?.experience ?? 5}" />
              </div>
              <div class="col-md-4">
                <label class="form-label-ahms">Consultation Fee (₹) <span class="req">*</span></label>
                <input type="number" id="df-fee" class="form-control-ahms" min="0" value="${doc?.consultationFee ?? 500}" required />
              </div>
              <div class="col-md-4">
                <label class="form-label-ahms">Availability</label>
                <select id="df-avail" class="form-select-ahms">
                  <option value="Available" ${doc?.availability === 'Available' ? 'selected' : ''}>Available</option>
                  <option value="On Leave" ${doc?.availability === 'On Leave' ? 'selected' : ''}>On Leave</option>
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Contact Phone</label>
                <input type="text" id="df-phone" class="form-control-ahms" value="${AHMS.UI.esc(doc?.phone || '')}" placeholder="+91 98..." />
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Email Address</label>
                <input type="email" id="df-email" class="form-control-ahms" value="${AHMS.UI.esc(doc?.email || '')}" placeholder="doctor@prakriticare.in" />
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Working Hours</label>
                <input type="text" id="df-hours" class="form-control-ahms" value="${AHMS.UI.esc(doc?.workingHours || '09:00 AM - 05:00 PM')}" />
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Working Days</label>
                <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:4px;">
                  ${allDays.map((day) => `
                    <label style="display:inline-flex;align-items:center;gap:4px;font-size:12.5px;cursor:pointer;">
                      <input type="checkbox" class="df-day" value="${day}" ${curDays.includes(day) ? 'checked' : ''} /> ${day}
                    </label>
                  `).join('')}
                </div>
              </div>
              <div class="col-12">
                <label class="form-label-ahms">Doctor Profile / Bio</label>
                <textarea id="df-bio" class="form-textarea-ahms">${AHMS.UI.esc(doc?.bio || '')}</textarea>
              </div>
            </div>
          </form>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button>
          <button class="btn-ahms btn-primary-ahms" id="df-save-btn"><i data-lucide="save"></i> Save Doctor</button>
        `
      });

      document.getElementById('df-save-btn')?.addEventListener('click', () => {
        const name = document.getElementById('df-name').value.trim();
        const spec = document.getElementById('df-spec').value.trim();
        if (!name || !spec) {
          AHMS.UI.showToast('Missing Fields', 'Doctor name and specialization are required.', 'warning');
          return;
        }
        const days = Array.from(document.querySelectorAll('.df-day:checked')).map((c) => c.value);
        AHMS.Data.saveDoctor({
          id: doc?.id,
          name,
          department: document.getElementById('df-dept').value,
          specialization: spec,
          qualification: document.getElementById('df-qual').value.trim(),
          experience: Number(document.getElementById('df-exp').value) || 0,
          consultationFee: Number(document.getElementById('df-fee').value) || 500,
          availability: document.getElementById('df-avail').value,
          phone: document.getElementById('df-phone').value.trim(),
          email: document.getElementById('df-email').value.trim(),
          workingHours: document.getElementById('df-hours').value.trim(),
          workingDays: days,
          bio: document.getElementById('df-bio').value.trim()
        });
        AHMS.UI.closeModal();
        AHMS.UI.showToast('Doctor Saved', `${name} has been saved.`, 'success');
        if (onSaved) onSaved();
      });
    },

    /* ======================================================================
       C. EMPLOYEE MANAGEMENT
       ====================================================================== */
    renderEmployees(container) {
      const staff = AHMS.Data.getUsers().filter((u) => u.role !== 'patient');
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Employee & Staff Management</h1>
            <p class="page-subtitle">Add receptionists, lab technicians, pharmacists, and manage role-based permissions</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-primary-ahms" id="btn-add-emp"><i data-lucide="user-plus"></i> Add Employee</button>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="users"></i> Hospital Staff Accounts (${staff.length})</div>
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead>
                <tr><th>Name</th><th>Username</th><th>Role</th><th>Department</th><th>Contact</th><th>Permissions</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                ${staff.map((u) => `
                  <tr>
                    <td><strong>${AHMS.UI.esc(u.name)}</strong><br/><small style="color:var(--text-muted);">${u.id}</small></td>
                    <td><code>${AHMS.UI.esc(u.username)}</code></td>
                    <td><span class="status-badge badge-sage">${AHMS.UI.esc(u.roleLabel || u.role)}</span></td>
                    <td>${AHMS.UI.esc(u.department || '—')}</td>
                    <td><small>${AHMS.UI.esc(u.phone || '')}<br/>${AHMS.UI.esc(u.email || '')}</small></td>
                    <td><small style="color:var(--text-secondary);">${AHMS.UI.esc((u.permissions || []).join(', '))}</small></td>
                    <td>${AHMS.UI.statusBadge(u.status)}</td>
                    <td>
                      <div style="display:flex;gap:5px;">
                        <button class="btn-ahms btn-sm-ahms btn-sage btn-edit-emp" data-id="${u.id}"><i data-lucide="pencil"></i></button>
                        <button class="btn-ahms btn-sm-ahms btn-danger-ahms btn-del-emp" data-id="${u.id}" title="Deactivate / Remove"><i data-lucide="user-x"></i></button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelector('#btn-add-emp')?.addEventListener('click', () => this.openEmployeeModal(null, () => this.renderEmployees(container)));
      container.querySelectorAll('.btn-edit-emp').forEach((b) => b.addEventListener('click', () => {
        const emp = AHMS.Data.getUsers().find((u) => u.id === b.dataset.id);
        this.openEmployeeModal(emp, () => this.renderEmployees(container));
      }));
      container.querySelectorAll('.btn-del-emp').forEach((b) => b.addEventListener('click', () => {
        AHMS.Data.deleteUser(b.dataset.id);
        AHMS.UI.showToast('Account Updated', 'Employee account status updated.', 'info');
        this.renderEmployees(container);
      }));
      AHMS.UI.refreshIcons();
    },

    openEmployeeModal(emp = null, onSaved = null) {
      const rolePerms = {
        receptionist: ['patients', 'appointments', 'queue', 'billing'],
        lab: ['lab_queue', 'sample_tracking', 'lab_reports'],
        pharmacy: ['prescriptions', 'dispensing', 'inventory'],
        doctor: ['queue', 'consultation', 'prescriptions', 'lab_requests'],
        admin: ['all']
      };
      const roleLabels = {
        receptionist: 'Receptionist',
        lab: 'Lab Technician',
        pharmacy: 'Pharmacist',
        doctor: 'Doctor',
        admin: 'Super Admin'
      };

      AHMS.UI.openModal({
        title: emp ? `Edit Staff Account — ${emp.name}` : 'Add Hospital Employee',
        icon: 'user-plus',
        bodyHtml: `
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label-ahms">Full Name <span class="req">*</span></label>
              <input type="text" id="ef-name" class="form-control-ahms" value="${AHMS.UI.esc(emp?.name || '')}" required />
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Role <span class="req">*</span></label>
              <select id="ef-role" class="form-select-ahms">
                <option value="receptionist" ${emp?.role === 'receptionist' ? 'selected' : ''}>Receptionist</option>
                <option value="lab" ${emp?.role === 'lab' ? 'selected' : ''}>Lab Technician</option>
                <option value="pharmacy" ${emp?.role === 'pharmacy' ? 'selected' : ''}>Pharmacist</option>
                <option value="doctor" ${emp?.role === 'doctor' ? 'selected' : ''}>Doctor</option>
                <option value="admin" ${emp?.role === 'admin' ? 'selected' : ''}>Super Admin</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Username <span class="req">*</span></label>
              <input type="text" id="ef-user" class="form-control-ahms" value="${AHMS.UI.esc(emp?.username || '')}" required />
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Password <span class="req">*</span></label>
              <input type="text" id="ef-pass" class="form-control-ahms" value="${AHMS.UI.esc(emp?.password || 'staff123')}" required />
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Department</label>
              <input type="text" id="ef-dept" class="form-control-ahms" value="${AHMS.UI.esc(emp?.department || 'Front Desk')}" />
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Phone</label>
              <input type="text" id="ef-phone" class="form-control-ahms" value="${AHMS.UI.esc(emp?.phone || '')}" />
            </div>
            <div class="col-md-12">
              <label class="form-label-ahms">Email</label>
              <input type="email" id="ef-email" class="form-control-ahms" value="${AHMS.UI.esc(emp?.email || '')}" />
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button>
          <button class="btn-ahms btn-primary-ahms" id="ef-save"><i data-lucide="save"></i> Save Account</button>
        `
      });

      document.getElementById('ef-save')?.addEventListener('click', () => {
        const name = document.getElementById('ef-name').value.trim();
        const username = document.getElementById('ef-user').value.trim();
        const password = document.getElementById('ef-pass').value.trim();
        const role = document.getElementById('ef-role').value;
        if (!name || !username || !password) {
          AHMS.UI.showToast('Missing Fields', 'Name, username, and password are required.', 'warning');
          return;
        }
        AHMS.Data.saveUser({
          id: emp?.id,
          name,
          username,
          password,
          role,
          roleLabel: roleLabels[role] || role,
          department: document.getElementById('ef-dept').value.trim(),
          phone: document.getElementById('ef-phone').value.trim(),
          email: document.getElementById('ef-email').value.trim(),
          permissions: rolePerms[role] || []
        });
        AHMS.UI.closeModal();
        AHMS.UI.showToast('Employee Saved', `${name} (${username}) is ready to sign in.`, 'success');
        if (onSaved) onSaved();
      });
    },

    /* ======================================================================
       D. HOSPITAL SETTINGS & DATA BACKUP
       ====================================================================== */
    renderHospitalSettings(container) {
      const s = AHMS.Data.getSettings();
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Hospital Configuration & Data Management</h1>
            <p class="page-subtitle">Update hospital branding, GST details, default fees, and backup/reset demo data</p>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-lg-8">
            <div class="ahms-card">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="building-2"></i> Hospital Profile & Billing Details</div>
              </div>
              <div class="ahms-card-body">
                <form id="hospital-settings-form">
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label class="form-label-ahms">Hospital Name <span class="req">*</span></label>
                      <input type="text" id="hs-name" class="form-control-ahms" value="${AHMS.UI.esc(s.hospitalName)}" required />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label-ahms">Tagline</label>
                      <input type="text" id="hs-tagline" class="form-control-ahms" value="${AHMS.UI.esc(s.tagline || '')}" />
                    </div>
                    <div class="col-12">
                      <label class="form-label-ahms">Address</label>
                      <input type="text" id="hs-address" class="form-control-ahms" value="${AHMS.UI.esc(s.address)}" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label-ahms">Contact Phone</label>
                      <input type="text" id="hs-phone" class="form-control-ahms" value="${AHMS.UI.esc(s.phone)}" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label-ahms">Email</label>
                      <input type="email" id="hs-email" class="form-control-ahms" value="${AHMS.UI.esc(s.email)}" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label-ahms">GST Number (GSTIN)</label>
                      <input type="text" id="hs-gst" class="form-control-ahms" value="${AHMS.UI.esc(s.gstNumber)}" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label-ahms">Working Hours</label>
                      <input type="text" id="hs-hours" class="form-control-ahms" value="${AHMS.UI.esc(s.workingHours)}" />
                    </div>
                    <div class="col-md-4">
                      <label class="form-label-ahms">Registration Fee (₹)</label>
                      <input type="number" id="hs-regfee" class="form-control-ahms" value="${s.registrationFee ?? 200}" />
                    </div>
                    <div class="col-md-4">
                      <label class="form-label-ahms">Default Consultation Fee (₹)</label>
                      <input type="number" id="hs-confee" class="form-control-ahms" value="${s.defaultConsultationFee ?? 500}" />
                    </div>
                    <div class="col-md-4">
                      <label class="form-label-ahms">Default GST Rate (%)</label>
                      <input type="number" id="hs-gstrate" class="form-control-ahms" value="${s.gstRate ?? 5}" />
                    </div>
                    <div class="col-12" style="text-align:right;">
                      <button type="submit" class="btn-ahms btn-primary-ahms"><i data-lucide="save"></i> Save Hospital Settings</button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>

          <div class="col-lg-4">
            <div class="ahms-card">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="database"></i> LocalStorage Backup & Reset</div>
              </div>
              <div class="ahms-card-body" style="display:flex;flex-direction:column;gap:12px;">
                <p style="font-size:13px;color:var(--text-secondary);margin:0;">
                  Export the entire hospital database to JSON, restore from a backup file, or reset to clean factory demo data.
                </p>
                <button class="btn-ahms btn-sage w-100" id="btn-json-export"><i data-lucide="download"></i> Export All Data (JSON)</button>
                <label class="btn-ahms btn-outline-ahms w-100" style="cursor:pointer;margin:0;">
                  <i data-lucide="upload"></i> Import Data from JSON
                  <input type="file" id="inp-json-import" accept=".json" style="display:none;" />
                </label>
                <hr style="margin:4px 0;border-color:var(--border);" />
                <button class="btn-ahms btn-danger-ahms w-100" id="btn-reset-demo-settings"><i data-lucide="rotate-ccw"></i> Reset Demo Data</button>
              </div>
            </div>
          </div>
        </div>
      `;

      container.querySelector('#hospital-settings-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        AHMS.Data.updateSettings({
          hospitalName: document.getElementById('hs-name').value.trim(),
          tagline: document.getElementById('hs-tagline').value.trim(),
          address: document.getElementById('hs-address').value.trim(),
          phone: document.getElementById('hs-phone').value.trim(),
          email: document.getElementById('hs-email').value.trim(),
          gstNumber: document.getElementById('hs-gst').value.trim(),
          workingHours: document.getElementById('hs-hours').value.trim(),
          registrationFee: Number(document.getElementById('hs-regfee').value) || 0,
          defaultConsultationFee: Number(document.getElementById('hs-confee').value) || 0,
          gstRate: Number(document.getElementById('hs-gstrate').value) || 0
        });
        const newHospName = document.getElementById('hs-name').value.trim();
        const sideEl = document.getElementById('sidebar-hospital-name');
        sideEl.textContent = newHospName;
        sideEl.title = newHospName;
        AHMS.UI.showToast('Settings Updated', 'Hospital details saved across all invoices & headers.', 'success');
      });

      container.querySelector('#btn-json-export')?.addEventListener('click', () => this.downloadJsonBackup());
      container.querySelector('#inp-json-import')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const count = AHMS.Storage.importAll(reader.result);
            AHMS.UI.showToast('Data Imported', `Successfully imported ${count} collections.`, 'success');
            this.renderHospitalSettings(container);
          } catch (err) {
            AHMS.UI.showToast('Import Failed', err.message, 'danger');
          }
        };
        reader.readAsText(file);
      });
      container.querySelector('#btn-reset-demo-settings')?.addEventListener('click', () => AHMS.App.confirmResetDemo());
      AHMS.UI.refreshIcons();
    },

    downloadJsonBackup() {
      const json = AHMS.Storage.exportAll();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prakriticare-ahms-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      AHMS.UI.showToast('Backup Exported', 'Complete AHMS JSON backup downloaded.', 'success');
    },

    /* ======================================================================
       F. MASTER DATA (Medicines, Lab Tests, Departments, Treatments, Categories)
       ====================================================================== */
    renderMasterData(container, activeTab = 'labtests') {
      const s = AHMS.Data.getSettings();
      const meds = AHMS.Data.getMedicinesWithStock();
      const tests = s.labTestCatalog || [];
      const depts = s.departments || [];
      const treatments = s.treatmentCategories || [];
      const medCats = s.medicineCategories || [];

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Master Data & Clinical Catalogues</h1>
            <p class="page-subtitle">Configure Ayurvedic medicines, laboratory tests, departments, treatments, and pricing</p>
          </div>
        </div>

        <div class="ahms-tabs" id="master-tabs">
          <button class="ahms-tab-btn ${activeTab === 'labtests' ? 'active' : ''}" data-tab="labtests"><i data-lucide="flask-conical"></i> Lab Tests (${tests.length})</button>
          <button class="ahms-tab-btn ${activeTab === 'medicines' ? 'active' : ''}" data-tab="medicines"><i data-lucide="pill"></i> Ayurvedic Medicines (${meds.length})</button>
          <button class="ahms-tab-btn ${activeTab === 'departments' ? 'active' : ''}" data-tab="departments"><i data-lucide="building"></i> Departments (${depts.length})</button>
          <button class="ahms-tab-btn ${activeTab === 'treatments' ? 'active' : ''}" data-tab="treatments"><i data-lucide="sparkles"></i> Treatments (${treatments.length})</button>
          <button class="ahms-tab-btn ${activeTab === 'categories' ? 'active' : ''}" data-tab="categories"><i data-lucide="tags"></i> Medicine Categories (${medCats.length})</button>
        </div>

        <div id="master-tab-body"></div>
      `;

      const body = container.querySelector('#master-tab-body');

      if (activeTab === 'labtests') {
        body.innerHTML = `
          <div class="ahms-card">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="flask-conical"></i> Laboratory Test Catalogue</div>
              <button class="btn-ahms btn-sm-ahms btn-primary-ahms" id="btn-add-labtest"><i data-lucide="plus"></i> Add Lab Test</button>
            </div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>Code</th><th>Test Name</th><th>Category</th><th>Turnaround</th><th>Parameters</th><th>Price</th><th>Actions</th></tr></thead>
                <tbody>
                  ${tests.map((t) => `
                    <tr>
                      <td><code>${AHMS.UI.esc(t.code)}</code></td>
                      <td><strong>${AHMS.UI.esc(t.name)}</strong></td>
                      <td>${AHMS.UI.esc(t.category)}</td>
                      <td>${AHMS.UI.esc(t.turnaround)}</td>
                      <td><small>${(t.parameters || []).length} parameters</small></td>
                      <td><strong>${AHMS.UI.formatCurrency(t.price)}</strong></td>
                      <td><button class="btn-ahms btn-sm-ahms btn-danger-ahms btn-del-test" data-id="${t.id}"><i data-lucide="trash-2"></i></button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
        body.querySelector('#btn-add-labtest')?.addEventListener('click', () => {
          AHMS.UI.openModal({
            title: 'Add Laboratory Test',
            icon: 'flask-conical',
            bodyHtml: `
              <div class="row g-3">
                <div class="col-md-4"><label class="form-label-ahms">Test Code *</label><input id="lt-code" class="form-control-ahms" placeholder="e.g. VITD" /></div>
                <div class="col-md-8"><label class="form-label-ahms">Test Name *</label><input id="lt-name" class="form-control-ahms" placeholder="e.g. Vitamin D (25-OH)" /></div>
                <div class="col-md-4"><label class="form-label-ahms">Category</label><input id="lt-cat" class="form-control-ahms" value="Biochemistry" /></div>
                <div class="col-md-4"><label class="form-label-ahms">Turnaround Time</label><input id="lt-tat" class="form-control-ahms" value="6 hrs" /></div>
                <div class="col-md-4"><label class="form-label-ahms">Price (₹) *</label><input type="number" id="lt-price" class="form-control-ahms" value="550" /></div>
              </div>
            `,
            footerHtml: `<button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button><button class="btn-ahms btn-primary-ahms" id="lt-save">Save Test</button>`
          });
          document.getElementById('lt-save')?.addEventListener('click', () => {
            const code = document.getElementById('lt-code').value.trim().toUpperCase();
            const name = document.getElementById('lt-name').value.trim();
            if (!code || !name) return;
            const next = [...tests, {
              id: 'TST-' + String(tests.length + 1).padStart(2, '0'),
              code,
              name,
              category: document.getElementById('lt-cat').value.trim(),
              turnaround: document.getElementById('lt-tat').value.trim(),
              price: Number(document.getElementById('lt-price').value) || 400,
              parameters: [{ name: name + ' Value', unit: 'units', range: 'Normal' }]
            }];
            AHMS.Data.updateSettings({ labTestCatalog: next });
            AHMS.UI.closeModal();
            AHMS.UI.showToast('Lab Test Added', `${name} is now available for doctors.`, 'success');
            this.renderMasterData(container, 'labtests');
          });
        });
        body.querySelectorAll('.btn-del-test').forEach((b) => b.addEventListener('click', () => {
          AHMS.Data.updateSettings({ labTestCatalog: tests.filter((t) => t.id !== b.dataset.id) });
          this.renderMasterData(container, 'labtests');
        }));
      } else if (activeTab === 'medicines') {
        body.innerHTML = `
          <div class="ahms-card">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="pill"></i> Ayurvedic Medicine Master Catalogue</div>
              <button class="btn-ahms btn-sm-ahms btn-primary-ahms" id="btn-master-add-med"><i data-lucide="plus"></i> Add Medicine</button>
            </div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>ID</th><th>Medicine</th><th>Brand</th><th>Category</th><th>Purchase</th><th>Selling</th><th>Stock</th><th>Actions</th></tr></thead>
                <tbody>
                  ${meds.map((m) => `
                    <tr>
                      <td><code>${m.id}</code></td>
                      <td><strong>${AHMS.UI.esc(m.name)}</strong><br/><small style="color:var(--text-muted);">${AHMS.UI.esc(m.unit)}</small></td>
                      <td>${AHMS.UI.esc(m.brand)}</td>
                      <td>${AHMS.UI.esc(m.category)}</td>
                      <td>${AHMS.UI.formatCurrency(m.purchasePrice)}</td>
                      <td><strong>${AHMS.UI.formatCurrency(m.sellingPrice)}</strong></td>
                      <td>${m.stockQty}</td>
                      <td>
                        <button class="btn-ahms btn-sm-ahms btn-sage btn-m-edit" data-id="${m.id}"><i data-lucide="pencil"></i></button>
                        <button class="btn-ahms btn-sm-ahms btn-danger-ahms btn-m-del" data-id="${m.id}"><i data-lucide="trash-2"></i></button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
        body.querySelector('#btn-master-add-med')?.addEventListener('click', () => AHMS.Pharmacy.openMedicineModal(null, () => this.renderMasterData(container, 'medicines')));
        body.querySelectorAll('.btn-m-edit').forEach((b) => b.addEventListener('click', () => {
          const item = meds.find((x) => x.id === b.dataset.id);
          AHMS.Pharmacy.openMedicineModal(item, () => this.renderMasterData(container, 'medicines'));
        }));
        body.querySelectorAll('.btn-m-del').forEach((b) => b.addEventListener('click', () => {
          AHMS.Data.deleteMedicine(b.dataset.id);
          this.renderMasterData(container, 'medicines');
        }));
      } else if (activeTab === 'departments') {
        body.innerHTML = `
          <div class="ahms-card">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="building"></i> Clinical Departments</div>
              <button class="btn-ahms btn-sm-ahms btn-primary-ahms" id="btn-add-dept"><i data-lucide="plus"></i> Add Department</button>
            </div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>ID</th><th>Department Name</th><th>Department Head</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  ${depts.map((d) => `
                    <tr>
                      <td><code>${d.id}</code></td>
                      <td><strong>${AHMS.UI.esc(d.name)}</strong></td>
                      <td>${AHMS.UI.esc(d.head || '—')}</td>
                      <td>${AHMS.UI.statusBadge(d.status)}</td>
                      <td><button class="btn-ahms btn-sm-ahms btn-danger-ahms btn-del-dept" data-id="${d.id}"><i data-lucide="trash-2"></i></button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
        body.querySelector('#btn-add-dept')?.addEventListener('click', () => {
          AHMS.UI.openModal({
            title: 'Add Department',
            icon: 'building',
            size: 'modal-sm',
            bodyHtml: `
              <div class="mb-3"><label class="form-label-ahms">Department Name *</label><input id="dp-name" class="form-control-ahms" placeholder="e.g. Kaumarabhritya (Pediatrics)" /></div>
              <div><label class="form-label-ahms">Department Head</label><input id="dp-head" class="form-control-ahms" placeholder="Dr. Name" /></div>
            `,
            footerHtml: `<button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button><button class="btn-ahms btn-primary-ahms" id="dp-save">Save</button>`
          });
          document.getElementById('dp-save')?.addEventListener('click', () => {
            const name = document.getElementById('dp-name').value.trim();
            if (!name) return;
            AHMS.Data.updateSettings({
              departments: [...depts, { id: 'DEPT-' + String(depts.length + 1).padStart(2, '0'), name, head: document.getElementById('dp-head').value.trim(), status: 'Active' }]
            });
            AHMS.UI.closeModal();
            this.renderMasterData(container, 'departments');
          });
        });
        body.querySelectorAll('.btn-del-dept').forEach((b) => b.addEventListener('click', () => {
          AHMS.Data.updateSettings({ departments: depts.filter((d) => d.id !== b.dataset.id) });
          this.renderMasterData(container, 'departments');
        }));
      } else if (activeTab === 'treatments') {
        body.innerHTML = `
          <div class="ahms-card">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="sparkles"></i> Panchakarma & Ayurvedic Treatment Packages</div>
              <button class="btn-ahms btn-sm-ahms btn-primary-ahms" id="btn-add-trt"><i data-lucide="plus"></i> Add Treatment</button>
            </div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>ID</th><th>Treatment Name</th><th>Duration</th><th>Price</th><th>Action</th></tr></thead>
                <tbody>
                  ${treatments.map((t) => `
                    <tr>
                      <td><code>${t.id}</code></td>
                      <td><strong>${AHMS.UI.esc(t.name)}</strong></td>
                      <td>${AHMS.UI.esc(t.duration)}</td>
                      <td><strong>${AHMS.UI.formatCurrency(t.price)}</strong></td>
                      <td><button class="btn-ahms btn-sm-ahms btn-danger-ahms btn-del-trt" data-id="${t.id}"><i data-lucide="trash-2"></i></button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
        body.querySelector('#btn-add-trt')?.addEventListener('click', () => {
          AHMS.UI.openModal({
            title: 'Add Treatment Category',
            icon: 'sparkles',
            size: 'modal-sm',
            bodyHtml: `
              <div class="mb-2"><label class="form-label-ahms">Treatment Name *</label><input id="tr-name" class="form-control-ahms" placeholder="e.g. Janu Basti" /></div>
              <div class="mb-2"><label class="form-label-ahms">Duration</label><input id="tr-dur" class="form-control-ahms" value="45 mins" /></div>
              <div><label class="form-label-ahms">Price (₹) *</label><input type="number" id="tr-price" class="form-control-ahms" value="1400" /></div>
            `,
            footerHtml: `<button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button><button class="btn-ahms btn-primary-ahms" id="tr-save">Save</button>`
          });
          document.getElementById('tr-save')?.addEventListener('click', () => {
            const name = document.getElementById('tr-name').value.trim();
            if (!name) return;
            AHMS.Data.updateSettings({
              treatmentCategories: [...treatments, { id: 'TRT-' + String(treatments.length + 1).padStart(2, '0'), name, duration: document.getElementById('tr-dur').value.trim(), price: Number(document.getElementById('tr-price').value) || 1000 }]
            });
            AHMS.UI.closeModal();
            this.renderMasterData(container, 'treatments');
          });
        });
        body.querySelectorAll('.btn-del-trt').forEach((b) => b.addEventListener('click', () => {
          AHMS.Data.updateSettings({ treatmentCategories: treatments.filter((t) => t.id !== b.dataset.id) });
          this.renderMasterData(container, 'treatments');
        }));
      } else {
        body.innerHTML = `
          <div class="ahms-card">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="tags"></i> Ayurvedic Medicine Categories</div>
              <div style="display:flex;gap:8px;">
                <input type="text" id="new-med-cat" class="form-control-ahms" placeholder="New category name..." style="width:220px;" />
                <button class="btn-ahms btn-sm-ahms btn-primary-ahms" id="btn-add-med-cat"><i data-lucide="plus"></i> Add</button>
              </div>
            </div>
            <div class="ahms-card-body" style="display:flex;gap:8px;flex-wrap:wrap;">
              ${medCats.map((c, idx) => `
                <span class="dosha-chip" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;">
                  ${AHMS.UI.esc(c)}
                  <button class="btn-del-cat" data-idx="${idx}" style="border:none;background:none;cursor:pointer;color:var(--danger-text);font-weight:700;padding:0;">&times;</button>
                </span>
              `).join('')}
            </div>
          </div>
        `;
        body.querySelector('#btn-add-med-cat')?.addEventListener('click', () => {
          const val = document.getElementById('new-med-cat').value.trim();
          if (!val) return;
          AHMS.Data.updateSettings({ medicineCategories: [...medCats, val] });
          this.renderMasterData(container, 'categories');
        });
        body.querySelectorAll('.btn-del-cat').forEach((b) => b.addEventListener('click', () => {
          const next = medCats.filter((_, i) => i !== Number(b.dataset.idx));
          AHMS.Data.updateSettings({ medicineCategories: next });
          this.renderMasterData(container, 'categories');
        }));
      }

      container.querySelectorAll('#master-tabs .ahms-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => this.renderMasterData(container, btn.dataset.tab));
      });
      AHMS.UI.refreshIcons();
    },

    /* ======================================================================
       G. REPORTS & ANALYTICS (CSV Export + Print)
       ====================================================================== */
    renderReports(container, tab = 'revenue') {
      const patients = AHMS.Data.getPatients();
      const doctors = AHMS.Data.getDoctors();
      const consultations = AHMS.Data.getConsultations();
      const invoices = AHMS.Data.getInvoices();
      const labOrders = AHMS.Data.getLabOrders();
      const meds = AHMS.Data.getMedicinesWithStock();

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Hospital Reports & Exports</h1>
            <p class="page-subtitle">Generate department reports with instant CSV download and print-ready layouts</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-outline-ahms" id="rep-print-btn"><i data-lucide="printer"></i> Print Report</button>
            <button class="btn-ahms btn-primary-ahms" id="rep-csv-btn"><i data-lucide="download"></i> Export CSV</button>
          </div>
        </div>

        <div class="ahms-tabs" id="report-tabs">
          <button class="ahms-tab-btn ${tab === 'revenue' ? 'active' : ''}" data-tab="revenue"><i data-lucide="indian-rupee"></i> Revenue Report</button>
          <button class="ahms-tab-btn ${tab === 'patients' ? 'active' : ''}" data-tab="patients"><i data-lucide="users"></i> Patient Report</button>
          <button class="ahms-tab-btn ${tab === 'doctors' ? 'active' : ''}" data-tab="doctors"><i data-lucide="stethoscope"></i> Doctor Performance</button>
          <button class="ahms-tab-btn ${tab === 'lab' ? 'active' : ''}" data-tab="lab"><i data-lucide="flask-conical"></i> Lab Report</button>
          <button class="ahms-tab-btn ${tab === 'pharmacy' ? 'active' : ''}" data-tab="pharmacy"><i data-lucide="pill"></i> Pharmacy Report</button>
        </div>

        <div id="report-content-card" class="ahms-card"></div>
      `;

      let headers = [], rows = [], reportTitle = '';
      if (tab === 'revenue') {
        reportTitle = 'Hospital Revenue Report';
        headers = ['Invoice #', 'Date', 'Patient', 'Subtotal', 'Discount', 'Tax', 'Total', 'Paid', 'Balance', 'Status'];
        rows = invoices.map((i) => {
          const p = AHMS.Data.getPatientById(i.patientId);
          return [i.id, i.date, p?.fullName || i.patientId, i.subtotal, i.discount, i.taxAmount, i.total, i.paidAmount, i.balanceAmount, i.status];
        });
      } else if (tab === 'patients') {
        reportTitle = 'Patient Registration & Status Report';
        headers = ['Patient ID', 'Full Name', 'Age/Gender', 'Mobile', 'Blood Group', 'Registration Date', 'Current Status'];
        rows = patients.map((p) => [p.id, p.fullName, `${p.age} / ${p.gender}`, p.mobile, p.bloodGroup || '—', p.registrationDate, p.workflowStatus]);
      } else if (tab === 'doctors') {
        reportTitle = 'Doctor Performance Report';
        headers = ['Doctor ID', 'Doctor Name', 'Department', 'Fee (₹)', 'Consultations', 'Prescriptions', 'Est. Consultation Rev (₹)'];
        rows = doctors.map((d) => {
          const cCount = consultations.filter((c) => c.doctorId === d.id).length;
          const rxCount = AHMS.Data.getPrescriptions().filter((r) => r.doctorId === d.id).length;
          return [d.id, d.name, d.department, d.consultationFee, cCount, rxCount, cCount * d.consultationFee];
        });
      } else if (tab === 'lab') {
        reportTitle = 'Diagnostic Laboratory Report';
        headers = ['Order ID', 'Date', 'Patient', 'Doctor', 'Test Name', 'Priority', 'Price (₹)', 'Status'];
        rows = labOrders.map((l) => [
          l.id, l.orderDate,
          AHMS.Data.getPatientById(l.patientId)?.fullName || l.patientId,
          AHMS.Data.getDoctorById(l.doctorId)?.name || l.doctorId,
          l.testName, l.priority, l.price, l.status
        ]);
      } else {
        reportTitle = 'Ayurvedic Pharmacy Stock & Valuation Report';
        headers = ['Med ID', 'Medicine Name', 'Category', 'Batch', 'Stock Qty', 'Min Stock', 'Selling Price (₹)', 'Stock Value (₹)', 'Expiry'];
        rows = meds.map((m) => [m.id, m.name, m.category, m.batchNumber, m.stockQty, m.minStock, m.sellingPrice, m.stockQty * m.sellingPrice, m.expiryDate]);
      }

      const card = container.querySelector('#report-content-card');
      card.innerHTML = `
        <div class="ahms-card-header">
          <div class="ahms-card-title"><i data-lucide="file-spreadsheet"></i> ${reportTitle} (${rows.length} rows)</div>
        </div>
        <div class="table-wrap">
          <table class="ahms-table">
            <thead><tr>${headers.map((h) => `<th>${AHMS.UI.esc(h)}</th>`).join('')}</tr></thead>
            <tbody>
              ${rows.length === 0 ? `<tr><td colspan="${headers.length}"><div class="empty-state"><p>No records available.</p></div></td></tr>` : rows.map((r) => `
                <tr>${r.map((cell) => `<td>${AHMS.UI.esc(cell)}</td>`).join('')}</tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;

      container.querySelectorAll('#report-tabs .ahms-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => this.renderReports(container, btn.dataset.tab));
      });
      container.querySelector('#rep-csv-btn')?.addEventListener('click', () => AHMS.UI.exportCSV(`ahms-${tab}-report.csv`, headers, rows));
      container.querySelector('#rep-print-btn')?.addEventListener('click', () => {
        const s = AHMS.Data.getSettings();
        AHMS.UI.printHTML(`
          <div class="print-header">
            <div><h2 style="margin:0;color:#1B4332;">${AHMS.UI.esc(s.hospitalName)}</h2><div>${AHMS.UI.esc(reportTitle)}</div></div>
            <div>Generated: ${new Date().toLocaleDateString('en-IN')}</div>
          </div>
          <table class="print-table">
            <thead><tr>${headers.map((h) => `<th>${AHMS.UI.esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${AHMS.UI.esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        `);
      });

      AHMS.UI.refreshIcons();
    }
  };

  AHMS.Admin = Admin;
})(window.AHMS);
