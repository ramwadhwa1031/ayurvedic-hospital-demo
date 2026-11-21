/* ==========================================================================
   PrakritiCare AHMS — Receptionist Module (Patients, Appointments, Queue, Billing)
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const Receptionist = {
    renderRoute(route, container) {
      switch (route) {
        case 'rec-dashboard': this.renderDashboard(container); break;
        case 'rec-patients': this.renderPatients(container); break;
        case 'rec-appointments': this.renderAppointments(container); break;
        case 'rec-queue': this.renderQueue(container); break;
        case 'rec-billing': AHMS.Billing.render(container, { isAdmin: false }); break;
        default: this.renderDashboard(container);
      }
    },

    /* ======================================================================
       RECEPTIONIST DASHBOARD
       ====================================================================== */
    renderDashboard(container) {
      const patients = AHMS.Data.getPatients();
      const apts = AHMS.Data.getAppointments();
      const invoices = AHMS.Data.getInvoices();
      const today = new Date().toISOString().split('T')[0];
      const todayApts = apts.filter((a) => a.date === today && a.status !== 'Cancelled');
      const waitingForDoc = apts.filter((a) => ['Waiting for Consultation', 'Sent to Doctor'].includes(a.status));
      const billingPending = patients.filter((p) => p.workflowStatus === 'Billing Pending').length + invoices.filter((i) => ['Pending', 'Partial'].includes(i.status)).length;

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Receptionist Front Desk</h1>
            <p class="page-subtitle">Manage patient registrations, appointments, live hospital queue & billing</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-sage" id="rec-dash-book"><i data-lucide="calendar-plus"></i> Book Appointment</button>
            <button class="btn-ahms btn-primary-ahms" id="rec-dash-reg" data-tour="btn-register-patient"><i data-lucide="user-plus"></i> Register New Patient</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Registered Patients</div>
              <div class="kpi-value">${patients.length}</div>
              <div class="kpi-sub">Total hospital directory</div>
            </div>
            <div class="kpi-icon sage"><i data-lucide="users"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Today's Appointments</div>
              <div class="kpi-value">${todayApts.length}</div>
              <div class="kpi-sub">${apts.filter((a) => a.status === 'Sent to Doctor').length} currently sent to doctor</div>
            </div>
            <div class="kpi-icon info"><i data-lucide="calendar-clock"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Active Queue</div>
              <div class="kpi-value">${waitingForDoc.length}</div>
              <div class="kpi-sub">Awaiting / sent to consultation</div>
            </div>
            <div class="kpi-icon warning"><i data-lucide="list-ordered"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Billing Pending</div>
              <div class="kpi-value">${billingPending}</div>
              <div class="kpi-sub">Invoices or visits ready to bill</div>
            </div>
            <div class="kpi-icon beige"><i data-lucide="receipt"></i></div>
          </div>
        </div>

        <div class="ahms-card mb-3">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="calendar-check"></i> Today's Appointments & Quick Send to Doctor</div>
            <button class="btn-ahms btn-sm-ahms btn-outline-ahms" id="rec-dash-all-apts">All Appointments</button>
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead>
                <tr><th>Time</th><th>Patient</th><th>Doctor & Dept</th><th>Reason</th><th>Priority</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                ${todayApts.length === 0 ? `<tr><td colspan="7"><div class="empty-state"><p>No appointments scheduled for today yet.</p></div></td></tr>` : todayApts.map((a) => {
                  const pat = AHMS.Data.getPatientById(a.patientId);
                  const doc = AHMS.Data.getDoctorById(a.doctorId);
                  return `
                    <tr>
                      <td><strong>${AHMS.UI.esc(a.time)}</strong></td>
                      <td><strong>${AHMS.UI.esc(pat?.fullName || a.patientId)}</strong><br/><small style="color:var(--text-muted);">${a.patientId}</small></td>
                      <td>${AHMS.UI.esc(doc?.name || a.doctorId)}<br/><small style="color:var(--text-muted);">${AHMS.UI.esc(a.department)}</small></td>
                      <td><small>${AHMS.UI.esc(a.reason)}</small></td>
                      <td>${AHMS.UI.priorityBadge(a.priority)}</td>
                      <td>${AHMS.UI.statusBadge(pat?.workflowStatus || a.status)}</td>
                      <td>
                        ${a.status === 'Waiting for Consultation' ? `
                          <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-quick-send" data-id="${a.id}" data-tour="btn-send-to-doctor">
                            <i data-lucide="send"></i> Send to Doctor
                          </button>
                        ` : pat?.workflowStatus === 'Billing Pending' ? `
                          <button class="btn-ahms btn-sm-ahms btn-beige btn-quick-bill" data-pat="${a.patientId}">
                            <i data-lucide="receipt"></i> Generate Bill
                          </button>
                        ` : `<button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-quick-pat" data-pat="${a.patientId}">View Record</button>`}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelector('#rec-dash-reg')?.addEventListener('click', () => this.openPatientFormModal(null, () => this.renderDashboard(container)));
      container.querySelector('#rec-dash-book')?.addEventListener('click', () => this.openAppointmentModal(null, null, () => this.renderDashboard(container)));
      container.querySelector('#rec-dash-all-apts')?.addEventListener('click', () => AHMS.App.navigate('rec-appointments'));
      container.querySelectorAll('.btn-quick-send').forEach((b) => b.addEventListener('click', () => {
        AHMS.Data.sendPatientToDoctor(b.dataset.id);
        AHMS.UI.showToast('Sent to Doctor', 'Patient is now visible in the Doctor’s waiting queue.', 'success');
        this.renderDashboard(container);
      }));
      container.querySelectorAll('.btn-quick-bill').forEach((b) => b.addEventListener('click', () => {
        AHMS.Billing.openCreateInvoiceModal(b.dataset.pat, () => this.renderDashboard(container));
      }));
      container.querySelectorAll('.btn-quick-pat').forEach((b) => b.addEventListener('click', () => this.openPatientHistoryModal(b.dataset.pat)));
      AHMS.UI.refreshIcons();
    },

    /* ======================================================================
       A & B. PATIENT REGISTRATION & MANAGEMENT
       ====================================================================== */
    renderPatients(container, options = {}) {
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">${options.isAdmin ? 'Hospital Patient Directory' : 'Patient Registration & Records'}</h1>
            <p class="page-subtitle">Register new patients, prevent duplicate mobiles, update details, and inspect complete medical histories</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-primary-ahms" id="btn-register-patient" data-tour="btn-register-patient">
              <i data-lucide="user-plus"></i> Register New Patient
            </button>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="users"></i> All Registered Patients</div>
            <div class="filter-bar" style="margin:0;">
              <input type="text" id="pat-search" class="form-control-ahms search-input" placeholder="Search name, ID, mobile..." />
              <select id="pat-status-filter" class="form-select-ahms" style="width:190px;">
                <option value="">All Workflow Statuses</option>
                ${AHMS.Data.WORKFLOW_STATUSES.map((s) => `<option value="${s}">${s}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Patient Name</th>
                  <th>Age / Gender</th>
                  <th>Mobile</th>
                  <th>Blood Group</th>
                  <th>Workflow Status</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="patients-tbody"></tbody>
            </table>
          </div>
        </div>
      `;

      const renderRows = () => {
        const q = (container.querySelector('#pat-search')?.value || '').toLowerCase();
        const st = container.querySelector('#pat-status-filter')?.value || '';
        const list = AHMS.Data.getPatients().filter((p) => {
          const hay = `${p.id} ${p.fullName} ${p.mobile} ${p.email || ''}`.toLowerCase();
          if (q && !hay.includes(q)) return false;
          if (st && p.workflowStatus !== st) return false;
          return true;
        });

        const tbody = container.querySelector('#patients-tbody');
        if (!list.length) {
          tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><i data-lucide="users"></i><h5>No patients found</h5><p>Click "Register New Patient" to add a patient record.</p></div></td></tr>`;
          AHMS.UI.refreshIcons();
          return;
        }

        tbody.innerHTML = list.map((p) => `
          <tr>
            <td><code style="color:var(--forest-800);font-weight:700;">${AHMS.UI.esc(p.id)}</code></td>
            <td>
              <div style="font-weight:700;">${AHMS.UI.esc(p.fullName)}</div>
              <small style="color:var(--text-muted);">${AHMS.UI.esc(p.conditions || 'No chronic conditions')}</small>
            </td>
            <td>${p.age} yrs / ${AHMS.UI.esc(p.gender)}</td>
            <td>${AHMS.UI.esc(p.mobile)}</td>
            <td><span class="status-badge badge-beige">${AHMS.UI.esc(p.bloodGroup || 'N/A')}</span></td>
            <td>${AHMS.UI.statusBadge(p.workflowStatus)}</td>
            <td>${AHMS.UI.formatDate(p.registrationDate)}</td>
            <td>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-pat-history" data-id="${p.id}" title="View Complete History"><i data-lucide="history"></i> History</button>
                <button class="btn-ahms btn-sm-ahms btn-sage btn-pat-edit" data-id="${p.id}" title="Edit Patient"><i data-lucide="pencil"></i></button>
                <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-pat-apt" data-id="${p.id}" title="Book Appointment"><i data-lucide="calendar-plus"></i> Book</button>
                <button class="btn-ahms btn-sm-ahms btn-beige btn-pat-bill" data-id="${p.id}" title="Generate Invoice"><i data-lucide="receipt"></i></button>
              </div>
            </td>
          </tr>
        `).join('');

        tbody.querySelectorAll('.btn-pat-history').forEach((b) => b.addEventListener('click', () => this.openPatientHistoryModal(b.dataset.id)));
        tbody.querySelectorAll('.btn-pat-edit').forEach((b) => b.addEventListener('click', () => this.openPatientFormModal(AHMS.Data.getPatientById(b.dataset.id), renderRows)));
        tbody.querySelectorAll('.btn-pat-apt').forEach((b) => b.addEventListener('click', () => this.openAppointmentModal(null, b.dataset.id, renderRows)));
        tbody.querySelectorAll('.btn-pat-bill').forEach((b) => b.addEventListener('click', () => AHMS.Billing.openCreateInvoiceModal(b.dataset.id, renderRows)));
        AHMS.UI.refreshIcons();
      };

      renderRows();
      container.querySelector('#pat-search')?.addEventListener('input', renderRows);
      container.querySelector('#pat-status-filter')?.addEventListener('change', renderRows);
      container.querySelector('#btn-register-patient')?.addEventListener('click', () => this.openPatientFormModal(null, renderRows));
      AHMS.UI.refreshIcons();
    },

    openPatientFormModal(patient = null, onSaved = null) {
      const autoId = patient ? patient.id : AHMS.Data.generateNextPatientId();
      const today = new Date().toISOString().split('T')[0];

      AHMS.UI.openModal({
        title: patient ? `Edit Patient — ${patient.fullName} (${patient.id})` : 'Register New Patient',
        icon: 'user-plus',
        size: 'modal-lg',
        bodyHtml: `
          <form id="patient-reg-form">
            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label-ahms">Patient ID (Auto-Generated)</label>
                <input type="text" id="pf-id" class="form-control-ahms" value="${AHMS.UI.esc(autoId)}" readonly />
              </div>
              <div class="col-md-5">
                <label class="form-label-ahms">Full Name <span class="req">*</span></label>
                <input type="text" id="pf-name" class="form-control-ahms" value="${AHMS.UI.esc(patient?.fullName || '')}" placeholder="e.g. Vikramaditya Rao" required />
              </div>
              <div class="col-md-3">
                <label class="form-label-ahms">Registration Date</label>
                <input type="date" id="pf-regdate" class="form-control-ahms" value="${AHMS.UI.esc(patient?.registrationDate || today)}" />
              </div>

              <div class="col-md-4">
                <label class="form-label-ahms">Gender <span class="req">*</span></label>
                <select id="pf-gender" class="form-select-ahms">
                  <option value="Male" ${patient?.gender === 'Male' ? 'selected' : ''}>Male</option>
                  <option value="Female" ${patient?.gender === 'Female' ? 'selected' : ''}>Female</option>
                  <option value="Other" ${patient?.gender === 'Other' ? 'selected' : ''}>Other</option>
                </select>
              </div>
              <div class="col-md-4">
                <label class="form-label-ahms">Date of Birth <span class="req">*</span></label>
                <input type="date" id="pf-dob" class="form-control-ahms" value="${AHMS.UI.esc(patient?.dob || '')}" required />
              </div>
              <div class="col-md-4">
                <label class="form-label-ahms">Age (Auto-Calculated)</label>
                <input type="number" id="pf-age" class="form-control-ahms" value="${AHMS.UI.esc(patient?.age ?? '')}" readonly placeholder="Calculated from DOB" />
              </div>

              <div class="col-md-4">
                <label class="form-label-ahms">Mobile Number <span class="req">*</span></label>
                <input type="tel" id="pf-mobile" class="form-control-ahms" value="${AHMS.UI.esc(patient?.mobile || '')}" placeholder="10-digit mobile" required />
                <div id="pf-dup-warning" class="form-warning hidden"></div>
              </div>
              <div class="col-md-4">
                <label class="form-label-ahms">Email Address</label>
                <input type="email" id="pf-email" class="form-control-ahms" value="${AHMS.UI.esc(patient?.email || '')}" placeholder="patient@example.com" />
              </div>
              <div class="col-md-4">
                <label class="form-label-ahms">Blood Group</label>
                <select id="pf-blood" class="form-select-ahms">
                  ${['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => `<option value="${bg}" ${patient?.bloodGroup === bg ? 'selected' : ''}>${bg || 'Select...'}</option>`).join('')}
                </select>
              </div>

              <div class="col-md-6">
                <label class="form-label-ahms">Address</label>
                <input type="text" id="pf-address" class="form-control-ahms" value="${AHMS.UI.esc(patient?.address || '')}" placeholder="Street, City, Pincode" />
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Emergency Contact</label>
                <input type="text" id="pf-emergency" class="form-control-ahms" value="${AHMS.UI.esc(patient?.emergencyContact || '')}" placeholder="Contact Name & Phone" />
              </div>

              <div class="col-md-6">
                <label class="form-label-ahms">Known Allergies</label>
                <input type="text" id="pf-allergies" class="form-control-ahms" value="${AHMS.UI.esc(patient?.allergies || '')}" placeholder="e.g. Penicillin, Dust, Peanuts or None" />
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Existing Medical Conditions</label>
                <input type="text" id="pf-conditions" class="form-control-ahms" value="${AHMS.UI.esc(patient?.conditions || '')}" placeholder="e.g. Diabetes, Hypertension, Acidity" />
              </div>

              <div class="col-md-6">
                <label class="form-label-ahms">Previous Medical History</label>
                <textarea id="pf-history" class="form-textarea-ahms" placeholder="Past surgeries, illnesses, hospitalizations...">${AHMS.UI.esc(patient?.medicalHistory || '')}</textarea>
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Current Medications</label>
                <textarea id="pf-meds" class="form-textarea-ahms" placeholder="Ongoing Ayurvedic or Allopathic medicines...">${AHMS.UI.esc(patient?.currentMedications || '')}</textarea>
              </div>
            </div>
          </form>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button>
          <button class="btn-ahms btn-sage" id="pf-save-and-book"><i data-lucide="calendar-plus"></i> Save & Book Appointment</button>
          <button class="btn-ahms btn-primary-ahms" id="pf-save-btn"><i data-lucide="save"></i> Save Patient</button>
        `
      });

      const dobInp = document.getElementById('pf-dob');
      const ageInp = document.getElementById('pf-age');
      const mobInp = document.getElementById('pf-mobile');
      const dupBox = document.getElementById('pf-dup-warning');

      dobInp?.addEventListener('change', () => {
        ageInp.value = AHMS.Data.calculateAge(dobInp.value);
      });

      mobInp?.addEventListener('input', () => {
        const dup = AHMS.Data.findPatientByMobile(mobInp.value, patient?.id || null);
        if (dup) {
          dupBox.innerHTML = `<i data-lucide="alert-triangle" style="width:14px;height:14px;"></i> Warning: Mobile already registered to <strong>${AHMS.UI.esc(dup.fullName)} (${dup.id})</strong>.`;
          dupBox.classList.remove('hidden');
          AHMS.UI.refreshIcons();
        } else {
          dupBox.classList.add('hidden');
        }
      });

      const doSave = (thenBook = false) => {
        const fullName = document.getElementById('pf-name').value.trim();
        const dob = dobInp.value;
        const mobile = mobInp.value.trim();
        if (!fullName || !mobile) {
          AHMS.UI.showToast('Missing Mandatory Fields', 'Full name and mobile number are required.', 'warning');
          return;
        }
        const saved = AHMS.Data.savePatient({
          id: patient?.id || autoId,
          fullName,
          gender: document.getElementById('pf-gender').value,
          dob,
          age: dob ? AHMS.Data.calculateAge(dob) : (Number(ageInp.value) || 30),
          mobile,
          email: document.getElementById('pf-email').value.trim(),
          address: document.getElementById('pf-address').value.trim(),
          emergencyContact: document.getElementById('pf-emergency').value.trim(),
          bloodGroup: document.getElementById('pf-blood').value,
          allergies: document.getElementById('pf-allergies').value.trim() || 'None known',
          conditions: document.getElementById('pf-conditions').value.trim(),
          medicalHistory: document.getElementById('pf-history').value.trim(),
          currentMedications: document.getElementById('pf-meds').value.trim(),
          registrationDate: document.getElementById('pf-regdate').value || today
        });
        AHMS.UI.closeModal();
        AHMS.UI.showToast(patient ? 'Patient Updated' : 'Patient Registered', `${saved.fullName} (${saved.id}) saved successfully.`, 'success');
        if (thenBook) {
          this.openAppointmentModal(null, saved.id, onSaved);
        } else if (onSaved) {
          onSaved(saved);
        }
      };

      document.getElementById('pf-save-btn')?.addEventListener('click', () => doSave(false));
      document.getElementById('pf-save-and-book')?.addEventListener('click', () => doSave(true));
    },

    openPatientHistoryModal(patientId) {
      const prof = AHMS.Data.getPatientFullProfile(patientId);
      if (!prof) return;
      const p = prof.patient;

      AHMS.UI.openModal({
        title: `Patient Complete Record — ${p.fullName} (${p.id})`,
        icon: 'folder-heart',
        size: 'modal-xl',
        bodyHtml: `
          <div style="background:var(--sage-50);border:1px solid var(--sage-200);border-radius:12px;padding:14px 16px;margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;align-items:center;">
              <div>
                <h4 style="font-size:17px;color:var(--forest-800);">${AHMS.UI.esc(p.fullName)}</h4>
                <div style="font-size:13px;color:var(--text-secondary);">
                  ${p.id} | ${p.age} yrs, ${AHMS.UI.esc(p.gender)} | Blood: <strong>${AHMS.UI.esc(p.bloodGroup || 'N/A')}</strong> | Ph: ${AHMS.UI.esc(p.mobile)}
                </div>
              </div>
              <div>${AHMS.UI.statusBadge(p.workflowStatus)}</div>
            </div>
            <div style="margin-top:10px;">${AHMS.UI.renderWorkflowStepper(p.workflowStatus)}</div>
          </div>

          <div class="ahms-tabs" id="pat-hist-tabs">
            <button class="ahms-tab-btn active" data-t="timeline">Timeline</button>
            <button class="ahms-tab-btn" data-t="consults">Consultations (${prof.consultations.length})</button>
            <button class="ahms-tab-btn" data-t="rxs">Prescriptions (${prof.prescriptions.length})</button>
            <button class="ahms-tab-btn" data-t="labs">Lab Reports (${prof.labReports.length})</button>
            <button class="ahms-tab-btn" data-t="bills">Billing (${prof.invoices.length})</button>
          </div>
          <div id="pat-hist-body"></div>
        `,
        footerHtml: `<button class="btn-ahms btn-primary-ahms" onclick="AHMS.UI.closeModal()">Close</button>`
      });

      const body = document.getElementById('pat-hist-body');
      const showTab = (t) => {
        if (t === 'timeline') {
          body.innerHTML = AHMS.UI.buildPatientTimelineHtml(patientId);
        } else if (t === 'consults') {
          body.innerHTML = prof.consultations.length === 0 ? '<div class="empty-state"><p>No consultations yet.</p></div>' : prof.consultations.map((c) => `
            <div class="ahms-card mb-2"><div class="ahms-card-body">
              <div style="display:flex;justify-content:space-between;"><strong>${AHMS.UI.esc(c.diagnosis || 'Draft')}</strong><small>${AHMS.UI.formatDate(c.date)} — ${AHMS.UI.esc(AHMS.Data.getDoctorById(c.doctorId)?.name || '')}</small></div>
              <div style="font-size:13px;color:var(--text-secondary);margin-top:4px;">Chief Complaint: ${AHMS.UI.esc(c.chiefComplaint)} | Prakriti: ${AHMS.UI.esc(c.prakriti || '—')}</div>
            </div></div>
          `).join('');
        } else if (t === 'rxs') {
          body.innerHTML = prof.prescriptions.length === 0 ? '<div class="empty-state"><p>No prescriptions yet.</p></div>' : prof.prescriptions.map((r) => `
            <div class="ahms-card mb-2"><div class="ahms-card-body">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${r.id} (${AHMS.UI.formatDate(r.date)})</strong>
                <div style="display:flex;gap:8px;align-items:center;">${AHMS.UI.statusBadge(r.status)} <button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printPrescription('${r.id}')">Print</button></div>
              </div>
              <ul style="margin:8px 0 0;padding-left:18px;font-size:13px;">
                ${r.items.map((it) => `<li><strong>${AHMS.UI.esc(it.medicineName)}</strong> — ${AHMS.UI.esc(it.dosage)}, ${AHMS.UI.esc(it.frequency)} (${AHMS.UI.esc(it.timing || 'After Food')}) x ${it.quantity}</li>`).join('')}
              </ul>
            </div></div>
          `).join('');
        } else if (t === 'labs') {
          body.innerHTML = prof.labReports.length === 0 ? '<div class="empty-state"><p>No lab reports uploaded yet.</p></div>' : prof.labReports.map((rep) => `
            <div class="ahms-card mb-2"><div class="ahms-card-body">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${AHMS.UI.esc(rep.testName)} (${rep.id})</strong>
                <button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printLabReport('${rep.id}')">Print Report</button>
              </div>
              <div style="font-size:12.5px;color:var(--text-secondary);margin-top:4px;">${AHMS.UI.esc(rep.observations)}</div>
            </div></div>
          `).join('');
        } else {
          body.innerHTML = prof.invoices.length === 0 ? '<div class="empty-state"><p>No invoices yet.</p></div>' : `
            <table class="ahms-table">
              <thead><tr><th>Invoice</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th><th></th></tr></thead>
              <tbody>
                ${prof.invoices.map((i) => `<tr><td><strong>${i.id}</strong></td><td>${AHMS.UI.formatDate(i.date)}</td><td>${AHMS.UI.formatCurrency(i.total)}</td><td>${AHMS.UI.formatCurrency(i.paidAmount)}</td><td>${AHMS.UI.formatCurrency(i.balanceAmount)}</td><td>${AHMS.UI.statusBadge(i.status)}</td><td><button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printInvoice('${i.id}')">Print</button></td></tr>`).join('')}
              </tbody>
            </table>
          `;
        }
      };

      showTab('timeline');
      document.querySelectorAll('#pat-hist-tabs .ahms-tab-btn').forEach((b) => {
        b.addEventListener('click', () => {
          document.querySelectorAll('#pat-hist-tabs .ahms-tab-btn').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
          showTab(b.dataset.t);
        });
      });
    },

    /* ======================================================================
       C. APPOINTMENT MANAGEMENT
       ====================================================================== */
    renderAppointments(container) {
      const today = new Date().toISOString().split('T')[0];

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Appointment Management</h1>
            <p class="page-subtitle">Schedule, reschedule, cancel appointments, and send waiting patients directly to doctors</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-primary-ahms" id="btn-book-apt" data-tour="btn-book-apt"><i data-lucide="calendar-plus"></i> Book Appointment</button>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="calendar-clock"></i> Appointment Schedule</div>
            <div class="filter-bar" style="margin:0;">
              <input type="date" id="apt-date-filter" class="form-control-ahms" style="width:165px;" value="" title="Filter by Date (leave blank for all)" />
              <select id="apt-doc-filter" class="form-select-ahms" style="width:200px;">
                <option value="">All Doctors</option>
                ${AHMS.Data.getDoctors().map((d) => `<option value="${d.id}">${AHMS.UI.esc(d.name)}</option>`).join('')}
              </select>
              <button class="btn-ahms btn-sm-ahms btn-sage" id="apt-today-btn">Today Only</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead>
                <tr><th>Apt ID</th><th>Date & Time</th><th>Patient</th><th>Doctor & Department</th><th>Priority</th><th>Reason</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody id="appointments-tbody"></tbody>
            </table>
          </div>
        </div>
      `;

      const renderRows = () => {
        const dFilter = container.querySelector('#apt-date-filter')?.value || '';
        const docFilter = container.querySelector('#apt-doc-filter')?.value || '';
        const list = AHMS.Data.getAppointments().filter((a) => {
          if (dFilter && a.date !== dFilter) return false;
          if (docFilter && a.doctorId !== docFilter) return false;
          return true;
        });

        const tbody = container.querySelector('#appointments-tbody');
        if (!list.length) {
          tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><i data-lucide="calendar"></i><h5>No appointments found</h5><p>Click "Book Appointment" to schedule one.</p></div></td></tr>`;
          AHMS.UI.refreshIcons();
          return;
        }

        tbody.innerHTML = list.map((a, idx) => {
          const pat = AHMS.Data.getPatientById(a.patientId);
          const doc = AHMS.Data.getDoctorById(a.doctorId);
          const canSend = ['Waiting for Consultation', 'Registered'].includes(a.status);
          return `
            <tr>
              <td><code>${a.id}</code></td>
              <td><strong>${AHMS.UI.formatDate(a.date)}</strong><br/><small style="color:var(--text-muted);">${AHMS.UI.esc(a.time)}</small></td>
              <td><strong>${AHMS.UI.esc(pat?.fullName || a.patientId)}</strong><br/><small style="color:var(--text-muted);">${a.patientId}</small></td>
              <td>${AHMS.UI.esc(doc?.name || a.doctorId)}<br/><small style="color:var(--text-muted);">${AHMS.UI.esc(a.department)}</small></td>
              <td>${AHMS.UI.priorityBadge(a.priority)}</td>
              <td style="max-width:210px;"><small>${AHMS.UI.esc(a.reason)}</small></td>
              <td>${AHMS.UI.statusBadge(a.status)}</td>
              <td>
                <div style="display:flex;gap:5px;flex-wrap:wrap;">
                  ${canSend ? `
                    <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-send-doc" data-id="${a.id}" ${idx === 0 || canSend ? 'data-tour="btn-send-to-doctor"' : ''}>
                      <i data-lucide="send"></i> Send to Doctor
                    </button>
                  ` : ''}
                  ${!['Completed', 'Cancelled'].includes(a.status) ? `
                    <button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-resched" data-id="${a.id}" title="Reschedule"><i data-lucide="calendar-sync"></i></button>
                    <button class="btn-ahms btn-sm-ahms btn-danger-ahms btn-cancel-apt" data-id="${a.id}" title="Cancel"><i data-lucide="x"></i></button>
                  ` : ''}
                </div>
              </td>
            </tr>
          `;
        }).join('');

        tbody.querySelectorAll('.btn-send-doc').forEach((b) => b.addEventListener('click', () => {
          AHMS.Data.sendPatientToDoctor(b.dataset.id);
          AHMS.UI.showToast('Patient Sent to Doctor', 'Status changed to Sent to Doctor. Appears live in Doctor Queue.', 'success');
          renderRows();
        }));
        tbody.querySelectorAll('.btn-resched').forEach((b) => b.addEventListener('click', () => {
          const apt = AHMS.Data.getAppointments().find((x) => x.id === b.dataset.id);
          this.openAppointmentModal(apt, null, renderRows);
        }));
        tbody.querySelectorAll('.btn-cancel-apt').forEach((b) => b.addEventListener('click', () => {
          AHMS.UI.confirmDialog('Cancel Appointment', `Cancel appointment ${b.dataset.id}?`, () => {
            AHMS.Data.cancelAppointment(b.dataset.id);
            AHMS.UI.showToast('Appointment Cancelled', `${b.dataset.id} cancelled.`, 'warning');
            renderRows();
          }, 'Cancel Appointment', true);
        }));
        AHMS.UI.refreshIcons();
      };

      renderRows();
      container.querySelector('#apt-date-filter')?.addEventListener('change', renderRows);
      container.querySelector('#apt-doc-filter')?.addEventListener('change', renderRows);
      container.querySelector('#apt-today-btn')?.addEventListener('click', () => {
        const inp = container.querySelector('#apt-date-filter');
        inp.value = inp.value === today ? '' : today;
        renderRows();
      });
      container.querySelector('#btn-book-apt')?.addEventListener('click', () => this.openAppointmentModal(null, null, renderRows));
    },

    openAppointmentModal(apt = null, preselectPatientId = null, onSaved = null) {
      const patients = AHMS.Data.getPatients();
      const doctors = AHMS.Data.getDoctors().filter((d) => d.status === 'Active');
      const depts = AHMS.Data.getSettings().departments || [];
      const today = new Date().toISOString().split('T')[0];

      AHMS.UI.openModal({
        title: apt ? `Reschedule Appointment — ${apt.id}` : 'Book New Appointment',
        icon: 'calendar-plus',
        bodyHtml: `
          <div class="row g-3">
            <div class="col-12">
              <label class="form-label-ahms">Select Patient <span class="req">*</span></label>
              <select id="af-patient" class="form-select-ahms" ${apt ? 'disabled' : ''}>
                ${patients.map((p) => `<option value="${p.id}" ${(apt?.patientId || preselectPatientId) === p.id ? 'selected' : ''}>${AHMS.UI.esc(p.fullName)} (${p.id}) — ${AHMS.UI.esc(p.mobile)}</option>`).join('')}
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Department <span class="req">*</span></label>
              <select id="af-dept" class="form-select-ahms">
                ${depts.map((d) => `<option value="${AHMS.UI.esc(d.name)}" ${apt?.department === d.name ? 'selected' : ''}>${AHMS.UI.esc(d.name)}</option>`).join('')}
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Select Doctor <span class="req">*</span></label>
              <select id="af-doctor" class="form-select-ahms">
                ${doctors.map((d) => `<option value="${d.id}" ${apt?.doctorId === d.id ? 'selected' : ''}>${AHMS.UI.esc(d.name)} (${AHMS.UI.esc(d.specialization)}) — ₹${d.consultationFee}</option>`).join('')}
              </select>
            </div>
            <div class="col-md-4">
              <label class="form-label-ahms">Date <span class="req">*</span></label>
              <input type="date" id="af-date" class="form-control-ahms" value="${AHMS.UI.esc(apt?.date || today)}" required />
            </div>
            <div class="col-md-4">
              <label class="form-label-ahms">Time <span class="req">*</span></label>
              <input type="time" id="af-time" class="form-control-ahms" value="${AHMS.UI.esc(apt?.time || '10:30')}" required />
            </div>
            <div class="col-md-4">
              <label class="form-label-ahms">Priority</label>
              <select id="af-priority" class="form-select-ahms">
                <option value="Normal" ${apt?.priority === 'Normal' ? 'selected' : ''}>Normal</option>
                <option value="High" ${apt?.priority === 'High' ? 'selected' : ''}>High</option>
                <option value="Urgent" ${apt?.priority === 'Urgent' ? 'selected' : ''}>Urgent</option>
              </select>
            </div>
            <div class="col-12">
              <label class="form-label-ahms">Reason for Visit <span class="req">*</span></label>
              <textarea id="af-reason" class="form-textarea-ahms" placeholder="Chief symptoms or consultation purpose...">${AHMS.UI.esc(apt?.reason || '')}</textarea>
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button>
          ${!apt ? `<button class="btn-ahms btn-sage" id="af-save-send"><i data-lucide="send"></i> Book & Send to Doctor</button>` : ''}
          <button class="btn-ahms btn-primary-ahms" id="af-save"><i data-lucide="check"></i> Save Appointment</button>
        `
      });

      const docSel = document.getElementById('af-doctor');
      const deptSel = document.getElementById('af-dept');
      docSel?.addEventListener('change', () => {
        const d = AHMS.Data.getDoctorById(docSel.value);
        if (d && deptSel) deptSel.value = d.department;
      });

      const commit = (autoSend = false) => {
        const reason = document.getElementById('af-reason').value.trim();
        if (!reason) {
          AHMS.UI.showToast('Reason Required', 'Please enter a reason for the visit.', 'warning');
          return;
        }
        const saved = AHMS.Data.saveAppointment({
          id: apt?.id,
          patientId: apt ? apt.patientId : document.getElementById('af-patient').value,
          doctorId: docSel.value,
          department: deptSel.value,
          date: document.getElementById('af-date').value,
          time: document.getElementById('af-time').value,
          priority: document.getElementById('af-priority').value,
          reason
        });
        if (autoSend) {
          AHMS.Data.sendPatientToDoctor(saved.id);
        }
        AHMS.UI.closeModal();
        AHMS.UI.showToast(
          autoSend ? 'Booked & Sent to Doctor' : 'Appointment Saved',
          `${saved.id} scheduled${autoSend ? ' and pushed to Doctor Queue' : ''}.`,
          'success'
        );
        if (onSaved) onSaved(saved);
      };

      document.getElementById('af-save')?.addEventListener('click', () => commit(false));
      document.getElementById('af-save-send')?.addEventListener('click', () => commit(true));
    },

    /* ======================================================================
       D. PATIENT QUEUE MANAGEMENT (ALL 12 WORKFLOW STAGES)
       ====================================================================== */
    renderQueue(container) {
      const patients = AHMS.Data.getPatients();
      const apts = AHMS.Data.getAppointments();

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Live Patient Queue & 12-Stage Workflow</h1>
            <p class="page-subtitle">Track every patient from Registration through Consultation, Lab, Pharmacy & Payment Completion</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-primary-ahms" id="q-book-btn"><i data-lucide="calendar-plus"></i> New Appointment</button>
          </div>
        </div>

        <div class="ahms-card mb-3">
          <div class="ahms-card-body" style="padding:12px 16px;">
            <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:6px;text-transform:uppercase;">Hospital 12-Step Patient Journey Legend</div>
            ${AHMS.UI.renderWorkflowStepper('Sent to Doctor')}
          </div>
        </div>

        <div class="queue-grid">
          ${patients.map((p) => {
            const latestApt = apts.find((a) => a.patientId === p.id && a.status !== 'Cancelled');
            const doc = latestApt ? AHMS.Data.getDoctorById(latestApt.doctorId) : null;
            const canSend = latestApt && ['Waiting for Consultation', 'Registered'].includes(latestApt.status);
            return `
              <div class="queue-card ${latestApt?.priority === 'Urgent' ? 'urgent' : ''}">
                <div class="queue-card-top">
                  <div class="patient-chip">
                    <div class="patient-avatar">${AHMS.UI.initials(p.fullName)}</div>
                    <div>
                      <strong style="font-size:14.5px;">${AHMS.UI.esc(p.fullName)}</strong>
                      <div style="font-size:12px;color:var(--text-muted);">${p.id} · ${p.age}y ${AHMS.UI.esc(p.gender)}</div>
                    </div>
                  </div>
                  ${AHMS.UI.statusBadge(p.workflowStatus)}
                </div>

                <div class="queue-meta-grid">
                  <div class="queue-meta-item">
                    <span>Assigned Physician</span>
                    <strong>${AHMS.UI.esc(doc ? doc.name : 'Not Assigned')}</strong>
                  </div>
                  <div class="queue-meta-item">
                    <span>Appointment</span>
                    <strong>${latestApt ? `${AHMS.UI.formatDate(latestApt.date)} ${latestApt.time}` : 'Walk-in'}</strong>
                  </div>
                </div>

                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
                  <select class="form-select-ahms q-status-select" data-pat="${p.id}" style="width:auto;flex:1;padding:5px 8px;font-size:12px;" title="Manual status override">
                    ${AHMS.Data.WORKFLOW_STATUSES.map((st) => `<option value="${st}" ${p.workflowStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
                  </select>
                  ${canSend ? `
                    <button class="btn-ahms btn-sm-ahms btn-primary-ahms q-send-doc" data-apt="${latestApt.id}" data-tour="btn-send-to-doctor">
                      <i data-lucide="send"></i> Send to Doctor
                    </button>
                  ` : p.workflowStatus === 'Billing Pending' || p.workflowStatus === 'Medicine Dispensed' ? `
                    <button class="btn-ahms btn-sm-ahms btn-beige q-gen-bill" data-pat="${p.id}">
                      <i data-lucide="receipt"></i> Generate Invoice
                    </button>
                  ` : !latestApt ? `
                    <button class="btn-ahms btn-sm-ahms btn-sage q-book-pat" data-pat="${p.id}">
                      <i data-lucide="calendar-plus"></i> Book Apt
                    </button>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      container.querySelector('#q-book-btn')?.addEventListener('click', () => this.openAppointmentModal(null, null, () => this.renderQueue(container)));
      container.querySelectorAll('.q-send-doc').forEach((b) => b.addEventListener('click', () => {
        AHMS.Data.sendPatientToDoctor(b.dataset.apt);
        AHMS.UI.showToast('Sent to Doctor', 'Patient status updated to Sent to Doctor and pushed to Doctor Queue.', 'success');
        this.renderQueue(container);
      }));
      container.querySelectorAll('.q-gen-bill').forEach((b) => b.addEventListener('click', () => {
        AHMS.Billing.openCreateInvoiceModal(b.dataset.pat, () => this.renderQueue(container));
      }));
      container.querySelectorAll('.q-book-pat').forEach((b) => b.addEventListener('click', () => {
        this.openAppointmentModal(null, b.dataset.pat, () => this.renderQueue(container));
      }));
      container.querySelectorAll('.q-status-select').forEach((sel) => sel.addEventListener('change', (e) => {
        AHMS.Data.updatePatientWorkflowStatus(e.target.dataset.pat, e.target.value);
        AHMS.UI.showToast('Workflow Updated', `Patient moved to "${e.target.value}".`, 'info');
        this.renderQueue(container);
      }));
      AHMS.UI.refreshIcons();
    }
  };

  AHMS.Receptionist = Receptionist;
})(window.AHMS);
