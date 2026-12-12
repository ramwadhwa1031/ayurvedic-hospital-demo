/* ==========================================================================
   ApexCare HMS — Super Admin Module (Dashboard, Doctors, Staff, Master Data, Reports)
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
        case 'admin-ipd': AHMS.IPD.renderWardAndBedsView(container, { isAdmin: true }); break;
        case 'admin-ot': AHMS.IPD.renderOTSchedule(container, { isAdmin: true }); break;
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
      const beds = AHMS.Data.getBeds();
      const admissions = AHMS.Data.getAdmissions();
      const surgeries = AHMS.Data.getSurgeries();
      const today = new Date().toISOString().split('T')[0];

      const todayApts = appointments.filter((a) => a.date === today && a.status !== 'Cancelled');
      const totalRevenue = invoices.filter((i) => i.status !== 'Refunded').reduce((s, i) => s + (Number(i.paidAmount) || 0), 0);
      const pendingBills = invoices.filter((i) => ['Pending', 'Partial'].includes(i.status));
      const pendingLabs = labOrders.filter((l) => l.status !== 'Report Ready');
      const pendingRx = prescriptions.filter((r) => r.status !== 'Dispensed');
      const occBeds = beds.filter((b) => b.status === 'Occupied').length;
      const occPct = beds.length ? Math.round((occBeds / beds.length) * 100) : 0;

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Hospital Executive Dashboard</h1>
            <p class="page-subtitle">Real-time operational metrics across OPD, ER, IPD Wards, OT, Diagnostics, Pharmacy &amp; TPA Billing</p>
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
              <div class="kpi-sub">${patients.filter((p) => p.workflowStatus !== 'Visit / Discharge Completed').length} active in care flow</div>
            </div>
            <div class="kpi-icon sage"><i data-lucide="users"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Bed Occupancy (IPD)</div>
              <div class="kpi-value">${occBeds} / ${beds.length}</div>
              <div class="kpi-sub">${occPct}% occupied · ${admissions.filter((a) => a.status === 'Admitted').length} active IPD</div>
            </div>
            <div class="kpi-icon info"><i data-lucide="bed-double"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Today's OPD &amp; OT</div>
              <div class="kpi-value">${todayApts.length} / ${surgeries.filter((s) => s.status !== 'Cancelled').length}</div>
              <div class="kpi-sub">${doctors.filter((d) => d.availability === 'Available').length} doctors on duty today</div>
            </div>
            <div class="kpi-icon beige"><i data-lucide="stethoscope"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Collected / TPA Revenue</div>
              <div class="kpi-value">${AHMS.UI.formatCurrency(totalRevenue)}</div>
              <div class="kpi-sub">${pendingBills.length} pending / partial bills</div>
            </div>
            <div class="kpi-icon sage"><i data-lucide="indian-rupee"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Pending Diagnostics</div>
              <div class="kpi-value">${pendingLabs.length}</div>
              <div class="kpi-sub">${labOrders.filter((l) => l.status === 'Report Ready').length} reports published</div>
            </div>
            <div class="kpi-icon purple"><i data-lucide="flask-conical"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Pending Pharmacy Rx</div>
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
                <div class="ahms-card-title"><i data-lucide="trending-up"></i> Hospital Clinical &amp; Operational Volume</div>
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
                  <thead><tr><th>Patient</th><th>Care Type</th><th>Current Workflow Stage</th><th>Updated</th></tr></thead>
                  <tbody>
                    ${patients.slice(0, 6).map((p) => `
                      <tr>
                        <td><strong>${AHMS.UI.esc(p.fullName)}</strong><br/><small style="color:var(--text-muted);">${p.id} · ${AHMS.UI.esc(p.mobile)}</small></td>
                        <td><span class="status-badge badge-neutral">${AHMS.UI.esc(p.patientType || 'OPD')}</span></td>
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
                <div class="ahms-card-title"><i data-lucide="activity"></i> Recent Department Audit Logs</div>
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

      if (window.Chart) {
        const revMap = { Registration: 0, Consultation: 0, Diagnostics: 0, 'IPD & OT': 0, Medicine: 0 };
        invoices.filter((i) => i.status !== 'Refunded').forEach((inv) => {
          (inv.items || []).forEach((it) => {
            const amt = Number(it.amount) || 0;
            if (it.category === 'Registration') revMap.Registration += amt;
            else if (it.category === 'Consultation') revMap.Consultation += amt;
            else if (['Laboratory', 'Radiology', 'Cardiology'].includes(it.category)) revMap.Diagnostics += amt;
            else if (['IPD Room & Bed', 'Surgery / OT', 'Treatment'].includes(it.category)) revMap['IPD & OT'] += amt;
            else if (it.category === 'Medicine') revMap.Medicine += amt;
          });
        });

        const ctx1 = document.getElementById('chart-dept-activity')?.getContext('2d');
        if (ctx1) {
          activeCharts.push(new Chart(ctx1, {
            type: 'bar',
            data: {
              labels: ['Patients', 'Appointments', 'Consults', 'IPD Adms', 'OT Cases', 'Diagnostics', 'Invoices'],
              datasets: [{
                label: 'Active Records',
                data: [
                  patients.length,
                  appointments.length,
                  AHMS.Data.getConsultations().length,
                  admissions.length,
                  surgeries.length,
                  labOrders.length,
                  invoices.length
                ],
                backgroundColor: ['#082F49', '#0B4A6F', '#0E7490', '#0891B2', '#0F766E', '#06B6D4', '#38BDF8'],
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
                backgroundColor: ['#94A3B8', '#0B4A6F', '#0891B2', '#0F766E', '#38BDF8'],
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
            <h1 class="page-title">Doctor &amp; Specialist Management</h1>
            <p class="page-subtitle">Manage multi-specialty consultants, qualifications, OPD schedules &amp; consultation fees</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-primary-ahms" id="btn-add-doctor"><i data-lucide="user-plus"></i> Add Doctor</button>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="stethoscope"></i> Registered Consultants (${doctors.length})</div>
            <input type="text" id="doc-search" class="form-control-ahms search-input" placeholder="Search doctor, specialty, qualification..." />
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Specialization &amp; Qualification</th>
                  <th>Experience</th>
                  <th>OPD Schedule</th>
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
        const list = AHMS.Data.getDoctors().filter((d) => `${d.name} ${d.specialization} ${d.qualification} ${d.department}`.toLowerCase().includes(q));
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
        title: `Consultant Profile — ${d.name}`,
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
        title: doc ? `Edit Consultant — ${doc.name}` : 'Add New Specialist / Doctor',
        icon: 'stethoscope',
        size: 'modal-lg',
        bodyHtml: `
          <form id="doctor-form">
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label-ahms">Doctor Full Name <span class="req">*</span></label>
                <input type="text" id="df-name" class="form-control-ahms" value="${AHMS.UI.esc(doc?.name || '')}" placeholder="Dr. Full Name" required />
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Department <span class="req">*</span></label>
                <select id="df-dept" class="form-select-ahms">
                  ${depts.map((dp) => `<option value="${AHMS.UI.esc(dp.name)}" ${doc?.department === dp.name ? 'selected' : ''}>${AHMS.UI.esc(dp.name)}</option>`).join('')}
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Specialization <span class="req">*</span></label>
                <input type="text" id="df-spec" class="form-control-ahms" value="${AHMS.UI.esc(doc?.specialization || '')}" placeholder="e.g. Cardiology, Orthopedics, Internal Medicine" required />
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Qualification <span class="req">*</span></label>
                <input type="text" id="df-qual" class="form-control-ahms" value="${AHMS.UI.esc(doc?.qualification || 'MBBS, MD')}" required />
              </div>
              <div class="col-md-4">
                <label class="form-label-ahms">Experience (Years)</label>
                <input type="number" id="df-exp" class="form-control-ahms" min="0" value="${doc?.experience ?? 5}" />
              </div>
              <div class="col-md-4">
                <label class="form-label-ahms">Consultation Fee (₹) <span class="req">*</span></label>
                <input type="number" id="df-fee" class="form-control-ahms" min="0" value="${doc?.consultationFee ?? 600}" required />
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
                <input type="email" id="df-email" class="form-control-ahms" value="${AHMS.UI.esc(doc?.email || '')}" placeholder="doctor@apexcarehms.in" />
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
          consultationFee: Number(document.getElementById('df-fee').value) || 600,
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
       C. EMPLOYEE & NURSE MANAGEMENT
       ====================================================================== */
    renderEmployees(container) {
      const staff = AHMS.Data.getUsers().filter((u) => u.role !== 'patient');
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Hospital Staff, Nurses &amp; Access Control</h1>
            <p class="page-subtitle">Add nurses, receptionists, lab/radiology technicians, pharmacists &amp; manage role-based permissions</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-primary-ahms" id="btn-add-emp"><i data-lucide="user-plus"></i> Add Staff Account</button>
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
        AHMS.UI.showToast('Account Updated', 'Staff account status updated.', 'info');
        this.renderEmployees(container);
      }));
      AHMS.UI.refreshIcons();
    },

    openEmployeeModal(emp = null, onSaved = null) {
      const rolePerms = {
        receptionist: ['patients', 'emergency', 'appointments', 'queue', 'ipd_admissions', 'billing'],
        nurse: ['triage_vitals', 'ward_beds', 'ipd_mar', 'ot_preop'],
        lab: ['diagnostic_queue', 'sample_tracking', 'reports'],
        pharmacy: ['prescriptions', 'dispensing', 'inventory'],
        doctor: ['queue', 'consultation', 'prescriptions', 'diagnostics', 'ipd_rounds', 'ot_schedule'],
        admin: ['all']
      };
      const roleLabels = {
        receptionist: 'Receptionist / Front Desk',
        nurse: 'Nurse (Triage & IPD)',
        lab: 'Diagnostics Technician',
        pharmacy: 'Pharmacist',
        doctor: 'Consultant Doctor',
        admin: 'Super Admin'
      };

      AHMS.UI.openModal({
        title: emp ? `Edit Staff Account — ${emp.name}` : 'Add Hospital Staff Member',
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
                <option value="receptionist" ${emp?.role === 'receptionist' ? 'selected' : ''}>Receptionist / Front Desk</option>
                <option value="nurse" ${emp?.role === 'nurse' ? 'selected' : ''}>Nurse (Triage &amp; IPD)</option>
                <option value="lab" ${emp?.role === 'lab' ? 'selected' : ''}>Diagnostics (Lab &amp; Radiology)</option>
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
              <input type="text" id="ef-dept" class="form-control-ahms" value="${AHMS.UI.esc(emp?.department || 'Nursing & Ward Care')}" />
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
            <h1 class="page-title">Hospital Configuration &amp; Data Management</h1>
            <p class="page-subtitle">Update hospital branding, GST details, default fees, and backup/reset demo data</p>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-lg-8">
            <div class="ahms-card">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="building-2"></i> Hospital Profile &amp; Billing Details</div>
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
                      <input type="number" id="hs-regfee" class="form-control-ahms" value="${s.registrationFee ?? 250}" />
                    </div>
                    <div class="col-md-4">
                      <label class="form-label-ahms">Default Consultation Fee (₹)</label>
                      <input type="number" id="hs-confee" class="form-control-ahms" value="${s.defaultConsultationFee ?? 600}" />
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
                <div class="ahms-card-title"><i data-lucide="database"></i> LocalStorage Backup &amp; Reset</div>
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
      a.download = `apexcare-hms-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      AHMS.UI.showToast('Backup Exported', 'Complete HMS JSON backup downloaded.', 'success');
    },

    /* ======================================================================
       F. MASTER DATA (Diagnostics, Formulary, Departments, Procedures, Beds)
       ====================================================================== */
    renderMasterData(container, activeTab = 'labtests') {
      const s = AHMS.Data.getSettings();
      const meds = AHMS.Data.getMedicinesWithStock();
      const tests = s.labTestCatalog || [];
      const depts = s.departments || [];
      const treatments = s.treatmentCategories || [];
      const medCats = s.medicineCategories || [];
      const beds = AHMS.Data.getBeds();

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Master Data &amp; Clinical Catalogues</h1>
            <p class="page-subtitle">Configure diagnostic tests, imaging, hospital formulary, departments, OT/procedure rates &amp; ward beds</p>
          </div>
        </div>

        <div class="ahms-tabs" id="master-tabs">
          <button class="ahms-tab-btn ${activeTab === 'labtests' ? 'active' : ''}" data-tab="labtests"><i data-lucide="flask-conical"></i> Diagnostics (${tests.length})</button>
          <button class="ahms-tab-btn ${activeTab === 'medicines' ? 'active' : ''}" data-tab="medicines"><i data-lucide="pill"></i> Formulary (${meds.length})</button>
          <button class="ahms-tab-btn ${activeTab === 'departments' ? 'active' : ''}" data-tab="departments"><i data-lucide="building"></i> Departments (${depts.length})</button>
          <button class="ahms-tab-btn ${activeTab === 'treatments' ? 'active' : ''}" data-tab="treatments"><i data-lucide="heart-handshake"></i> Procedures &amp; OT (${treatments.length})</button>
          <button class="ahms-tab-btn ${activeTab === 'beds' ? 'active' : ''}" data-tab="beds"><i data-lucide="bed-double"></i> Wards &amp; Beds (${beds.length})</button>
          <button class="ahms-tab-btn ${activeTab === 'categories' ? 'active' : ''}" data-tab="categories"><i data-lucide="tags"></i> Med Categories (${medCats.length})</button>
        </div>

        <div id="master-tab-body"></div>
      `;

      const body = container.querySelector('#master-tab-body');

      if (activeTab === 'labtests') {
        body.innerHTML = `
          <div class="ahms-card">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="flask-conical"></i> Pathology, Radiology &amp; Cardiology Catalogue</div>
              <button class="btn-ahms btn-sm-ahms btn-primary-ahms" id="btn-add-labtest"><i data-lucide="plus"></i> Add Diagnostic Study</button>
            </div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>Code</th><th>Study Name</th><th>Modality</th><th>Category</th><th>Turnaround</th><th>Price</th><th>Actions</th></tr></thead>
                <tbody>
                  ${tests.map((t) => `
                    <tr>
                      <td><code>${AHMS.UI.esc(t.code)}</code></td>
                      <td><strong>${AHMS.UI.esc(t.name)}</strong><br/><small>${(t.parameters || []).length} parameters</small></td>
                      <td>${AHMS.UI.statusBadge(t.modality || 'Pathology')}</td>
                      <td>${AHMS.UI.esc(t.category)}</td>
                      <td>${AHMS.UI.esc(t.turnaround)}</td>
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
            title: 'Add Diagnostic Test / Imaging Study',
            icon: 'flask-conical',
            bodyHtml: `
              <div class="row g-3">
                <div class="col-md-4"><label class="form-label-ahms">Test Code *</label><input id="lt-code" class="form-control-ahms" placeholder="e.g. MRI-SPINE" /></div>
                <div class="col-md-8"><label class="form-label-ahms">Study Name *</label><input id="lt-name" class="form-control-ahms" placeholder="e.g. MRI Cervical Spine" /></div>
                <div class="col-md-4">
                  <label class="form-label-ahms">Modality</label>
                  <select id="lt-mod" class="form-select-ahms">
                    <option value="Pathology">Pathology</option>
                    <option value="Radiology">Radiology</option>
                    <option value="Cardiology">Cardiology</option>
                  </select>
                </div>
                <div class="col-md-4"><label class="form-label-ahms">Category</label><input id="lt-cat" class="form-control-ahms" value="Biochemistry" /></div>
                <div class="col-md-4"><label class="form-label-ahms">Turnaround Time</label><input id="lt-tat" class="form-control-ahms" value="4 hrs" /></div>
                <div class="col-md-4"><label class="form-label-ahms">Price (₹) *</label><input type="number" id="lt-price" class="form-control-ahms" value="550" /></div>
              </div>
            `,
            footerHtml: `<button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button><button class="btn-ahms btn-primary-ahms" id="lt-save">Save Study</button>`
          });
          document.getElementById('lt-save')?.addEventListener('click', () => {
            const code = document.getElementById('lt-code').value.trim().toUpperCase();
            const name = document.getElementById('lt-name').value.trim();
            if (!code || !name) return;
            const next = [...tests, {
              id: 'TST-' + String(tests.length + 1).padStart(2, '0'),
              code,
              name,
              modality: document.getElementById('lt-mod').value,
              category: document.getElementById('lt-cat').value.trim(),
              turnaround: document.getElementById('lt-tat').value.trim(),
              price: Number(document.getElementById('lt-price').value) || 450,
              parameters: [{ name: name + ' Finding', unit: 'units', range: 'Normal' }]
            }];
            AHMS.Data.updateSettings({ labTestCatalog: next });
            AHMS.UI.closeModal();
            AHMS.UI.showToast('Diagnostic Study Added', `${name} is now available for doctors.`, 'success');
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
              <div class="ahms-card-title"><i data-lucide="pill"></i> Central Hospital Medicine Formulary</div>
              <button class="btn-ahms btn-sm-ahms btn-primary-ahms" id="btn-master-add-med"><i data-lucide="plus"></i> Add Medicine</button>
            </div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>ID</th><th>Medicine &amp; Generic Salt</th><th>Brand</th><th>Category</th><th>Purchase</th><th>Selling</th><th>Stock</th><th>Actions</th></tr></thead>
                <tbody>
                  ${meds.map((m) => `
                    <tr>
                      <td><code>${m.id}</code></td>
                      <td><strong>${AHMS.UI.esc(m.name)}</strong><br/><small style="color:var(--text-muted);">${AHMS.UI.esc(m.genericName || m.unit)}</small></td>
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
              <div class="ahms-card-title"><i data-lucide="building"></i> Multi-Specialty Clinical Departments</div>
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
            title: 'Add Specialty Department',
            icon: 'building',
            size: 'modal-sm',
            bodyHtml: `
              <div class="mb-3"><label class="form-label-ahms">Department Name *</label><input id="dp-name" class="form-control-ahms" placeholder="e.g. Nephrology & Dialysis" /></div>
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
              <div class="ahms-card-title"><i data-lucide="heart-handshake"></i> Clinical Procedures &amp; OT Surgery Packages</div>
              <button class="btn-ahms btn-sm-ahms btn-primary-ahms" id="btn-add-trt"><i data-lucide="plus"></i> Add Procedure</button>
            </div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>ID</th><th>Procedure / Package Name</th><th>Duration</th><th>Price</th><th>Action</th></tr></thead>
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
            title: 'Add Procedure / Package',
            icon: 'heart-handshake',
            size: 'modal-sm',
            bodyHtml: `
              <div class="mb-2"><label class="form-label-ahms">Procedure Name *</label><input id="tr-name" class="form-control-ahms" placeholder="e.g. Appendectomy (Lap)" /></div>
              <div class="mb-2"><label class="form-label-ahms">Duration</label><input id="tr-dur" class="form-control-ahms" value="60 mins" /></div>
              <div><label class="form-label-ahms">Price (₹) *</label><input type="number" id="tr-price" class="form-control-ahms" value="18000" /></div>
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
      } else if (activeTab === 'beds') {
        body.innerHTML = `
          <div class="ahms-card">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="bed-double"></i> Wards &amp; Bed Tariff Configuration</div>
              <button class="btn-ahms btn-sm-ahms btn-primary-ahms" id="btn-m-add-bed"><i data-lucide="plus"></i> Add Bed</button>
            </div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>Bed #</th><th>Ward</th><th>Category</th><th>Daily Rate</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  ${beds.map((b) => `
                    <tr>
                      <td><code>${AHMS.UI.esc(b.bedNumber)}</code></td>
                      <td><strong>${AHMS.UI.esc(b.ward)}</strong></td>
                      <td>${AHMS.UI.esc(b.wardType)}</td>
                      <td><strong>${AHMS.UI.formatCurrency(b.dailyRate)}</strong></td>
                      <td>${AHMS.UI.statusBadge(b.status)}</td>
                      <td><button class="btn-ahms btn-sm-ahms btn-danger-ahms btn-m-del-bed" data-id="${b.id}" ${b.status === 'Occupied' ? 'disabled' : ''}><i data-lucide="trash-2"></i></button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
        body.querySelector('#btn-m-add-bed')?.addEventListener('click', () => AHMS.IPD.openAddBedModal(() => this.renderMasterData(container, 'beds')));
        body.querySelectorAll('.btn-m-del-bed').forEach((b) => b.addEventListener('click', () => {
          try {
            AHMS.Data.deleteBed(b.dataset.id);
            this.renderMasterData(container, 'beds');
          } catch (err) {
            AHMS.UI.showToast('Error', err.message, 'danger');
          }
        }));
      } else {
        body.innerHTML = `
          <div class="ahms-card">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="tags"></i> Pharmacy Medicine Categories</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;width:100%;max-width:340px;">
                <input type="text" id="new-med-cat" class="form-control-ahms" placeholder="New category name..." style="flex:1;min-width:150px;" />
                <button class="btn-ahms btn-sm-ahms btn-primary-ahms" id="btn-add-med-cat"><i data-lucide="plus"></i> Add</button>
              </div>
            </div>
            <div class="ahms-card-body" style="display:flex;gap:8px;flex-wrap:wrap;">
              ${medCats.map((c, idx) => `
                <span class="clinical-chip" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;">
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
      const admissions = AHMS.Data.getAdmissions();
      const meds = AHMS.Data.getMedicinesWithStock();

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Hospital Reports &amp; Exports</h1>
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
          <button class="ahms-tab-btn ${tab === 'ipd' ? 'active' : ''}" data-tab="ipd"><i data-lucide="bed-double"></i> IPD Admissions</button>
          <button class="ahms-tab-btn ${tab === 'lab' ? 'active' : ''}" data-tab="lab"><i data-lucide="flask-conical"></i> Diagnostics Report</button>
          <button class="ahms-tab-btn ${tab === 'pharmacy' ? 'active' : ''}" data-tab="pharmacy"><i data-lucide="pill"></i> Pharmacy Report</button>
        </div>

        <div id="report-content-card" class="ahms-card"></div>
      `;

      let headers = [], rows = [], reportTitle = '';
      if (tab === 'revenue') {
        reportTitle = 'Hospital Revenue & TPA Settlement Report';
        headers = ['Invoice #', 'Date', 'Patient', 'Payer / TPA', 'Subtotal', 'Discount', 'Tax', 'Total', 'Paid', 'Balance', 'Status'];
        rows = invoices.map((i) => {
          const p = AHMS.Data.getPatientById(i.patientId);
          return [i.id, i.date, p?.fullName || i.patientId, i.insuranceProvider || 'Self-Pay', i.subtotal, i.discount, i.taxAmount, i.total, i.paidAmount, i.balanceAmount, i.status];
        });
      } else if (tab === 'patients') {
        reportTitle = 'Patient Registration & Care Status Report';
        headers = ['Patient ID', 'Full Name', 'Care Type', 'Age/Gender', 'Mobile', 'Blood Group', 'Insurance', 'Current Status'];
        rows = patients.map((p) => [p.id, p.fullName, p.patientType || 'OPD', `${p.age} / ${p.gender}`, p.mobile, p.bloodGroup || '—', p.insuranceProvider || 'Self-Pay', p.workflowStatus]);
      } else if (tab === 'doctors') {
        reportTitle = 'Consultant Performance Report';
        headers = ['Doctor ID', 'Doctor Name', 'Department', 'Fee (₹)', 'Consultations', 'Prescriptions', 'Est. OPD Rev (₹)'];
        rows = doctors.map((d) => {
          const cCount = consultations.filter((c) => c.doctorId === d.id).length;
          const rxCount = AHMS.Data.getPrescriptions().filter((r) => r.doctorId === d.id).length;
          return [d.id, d.name, d.department, d.consultationFee, cCount, rxCount, cCount * d.consultationFee];
        });
      } else if (tab === 'ipd') {
        reportTitle = 'IPD Admissions & Ward Utilization Report';
        headers = ['Admission #', 'Patient', 'Ward & Bed', 'Attending Doctor', 'Admitted Date', 'Stay Days', 'Accrued Bed Charge (₹)', 'Status'];
        rows = admissions.map((a) => {
          const days = AHMS.Data.getAdmissionStayDays(a);
          return [
            a.id,
            AHMS.Data.getPatientById(a.patientId)?.fullName || a.patientId,
            `${a.ward} (${a.bedNumber})`,
            AHMS.Data.getDoctorById(a.doctorId)?.name || a.doctorId,
            a.admittedAt,
            days,
            days * a.dailyRate,
            a.status
          ];
        });
      } else if (tab === 'lab') {
        reportTitle = 'Pathology & Radiology Diagnostics Report';
        headers = ['Order ID', 'Date', 'Patient', 'Doctor', 'Modality', 'Test / Study', 'Priority', 'Price (₹)', 'Status'];
        rows = labOrders.map((l) => [
          l.id, l.orderDate,
          AHMS.Data.getPatientById(l.patientId)?.fullName || l.patientId,
          AHMS.Data.getDoctorById(l.doctorId)?.name || l.doctorId,
          l.modality || 'Pathology',
          l.testName, l.priority, l.price, l.status
        ]);
      } else {
        reportTitle = 'Central Pharmacy Stock & Valuation Report';
        headers = ['Med ID', 'Medicine Name', 'Generic Salt', 'Category', 'Batch', 'Stock Qty', 'Min Stock', 'Selling Price (₹)', 'Stock Value (₹)', 'Expiry'];
        rows = meds.map((m) => [m.id, m.name, m.genericName || '', m.category, m.batchNumber, m.stockQty, m.minStock, m.sellingPrice, m.stockQty * m.sellingPrice, m.expiryDate]);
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
      container.querySelector('#rep-csv-btn')?.addEventListener('click', () => AHMS.UI.exportCSV(`hms-${tab}-report.csv`, headers, rows));
      container.querySelector('#rep-print-btn')?.addEventListener('click', () => {
        const s = AHMS.Data.getSettings();
        AHMS.UI.printHTML(`
          <div class="print-header">
            <div><h2 style="margin:0;color:#0B4A6F;">${AHMS.UI.esc(s.hospitalName)}</h2><div>${AHMS.UI.esc(reportTitle)}</div></div>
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
