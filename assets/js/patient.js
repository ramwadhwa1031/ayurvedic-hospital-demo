/* ==========================================================================
   ApexCare HMS — Patient Portal Module (Self-Booking, Records, IPD & Billing)
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const PatientPortal = {
    getLoggedInPatientId() {
      const user = AHMS.Auth.getCurrentUser();
      return user?.activePatientId || user?.patientId || 'PAT-2026-0001';
    },

    renderDemoPatientBar(currentPatId) {
      const allPats = AHMS.Data.getPatients();
      return `
        <div style="background:var(--beige-50);border:1px solid var(--beige-200);border-radius:10px;padding:10px 14px;margin-bottom:18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="font-size:12.5px;color:#0F766E;display:flex;align-items:center;gap:8px;">
            <span class="demo-pill" style="background:var(--forest-800);color:#fff;">DEMO MODE</span>
            <span>Viewing isolated Patient Portal records for <strong>${AHMS.UI.esc(AHMS.Data.getPatientById(currentPatId)?.fullName || currentPatId)}</strong> (${currentPatId})</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <label for="demo-pat-switcher" style="font-size:12px;font-weight:600;color:var(--text-secondary);">Preview Patient:</label>
            <select id="demo-pat-switcher" class="form-select-ahms" style="width:auto;padding:4px 10px;font-size:12.5px;">
              ${allPats.map((p) => `<option value="${p.id}" ${p.id === currentPatId ? 'selected' : ''}>${AHMS.UI.esc(p.fullName)} (${p.id})</option>`).join('')}
            </select>
          </div>
        </div>
      `;
    },

    bindDemoPatientSwitcher(container, route) {
      container.querySelector('#demo-pat-switcher')?.addEventListener('change', (e) => {
        AHMS.Auth.setDemoPatientId(e.target.value);
        const pat = AHMS.Data.getPatientById(e.target.value);
        document.getElementById('topbar-user-name').textContent = pat ? pat.fullName : 'Patient';
        AHMS.UI.showToast('Patient Portal Switched', `Now viewing records exclusively for ${pat?.fullName || e.target.value}.`, 'info');
        this.renderRoute(route, container);
      });
    },

    renderRoute(route, container) {
      const patId = this.getLoggedInPatientId();
      const prof = AHMS.Data.getPatientFullProfile(patId);
      if (!prof) {
        container.innerHTML = `<div class="empty-state"><h5>Patient profile not found</h5></div>`;
        return;
      }

      switch (route) {
        case 'pat-dashboard': this.renderOverview(container, prof); break;
        case 'pat-appointments': this.renderAppointments(container, prof); break;
        case 'pat-consultations': this.renderConsultations(container, prof); break;
        case 'pat-prescriptions': this.renderPrescriptions(container, prof); break;
        case 'pat-lab-reports': this.renderLabReports(container, prof); break;
        case 'pat-ipd': this.renderIPDRecords(container, prof); break;
        case 'pat-billing': this.renderBilling(container, prof); break;
        default: this.renderOverview(container, prof);
      }
      this.bindDemoPatientSwitcher(container, route);
      AHMS.UI.refreshIcons();
    },

    renderOverview(container, prof) {
      const p = prof.patient;
      const today = new Date().toISOString().split('T')[0];
      const upcoming = prof.appointments.filter((a) => a.date >= today && a.status !== 'Cancelled');
      const unpaid = prof.invoices.reduce((s, i) => s + (i.status === 'Refunded' ? 0 : (Number(i.balanceAmount) || 0)), 0);
      const activeAdm = (prof.admissions || []).find((a) => a.status === 'Admitted');

      container.innerHTML = `
        ${this.renderDemoPatientBar(p.id)}
        <div class="page-header">
          <div>
            <h1 class="page-title">Welcome, ${AHMS.UI.esc(p.fullName)}</h1>
            <p class="page-subtitle">Your personal health records, clinical consultations, diagnostic reports, IPD summaries &amp; billing portal</p>
          </div>
          <div class="page-actions">
            ${AHMS.UI.statusBadge(p.workflowStatus)}
            <button class="btn-ahms btn-primary-ahms" id="pat-quick-book"><i data-lucide="calendar-plus"></i> Book Appointment</button>
          </div>
        </div>

        ${activeAdm ? `
          <div class="ahms-card mb-3" style="border-left:4px solid var(--forest-600);background:var(--sage-50);">
            <div class="ahms-card-body" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
              <div>
                <strong style="color:var(--forest-800);">Active In-Patient Admission (${activeAdm.id})</strong>
                <div style="font-size:13px;color:var(--text-secondary);">Ward: <strong>${AHMS.UI.esc(activeAdm.ward)}</strong> · Bed: <strong>${AHMS.UI.esc(activeAdm.bedNumber)}</strong> · Admitted: ${AHMS.UI.formatDate(activeAdm.admittedAt)}</div>
              </div>
              <button class="btn-ahms btn-sm-ahms btn-sage" id="pat-view-ipd-btn">View Ward Details</button>
            </div>
          </div>
        ` : ''}

        <div class="kpi-grid">
          <div class="kpi-card">
            <div><div class="kpi-label">Upcoming Appointments</div><div class="kpi-value">${upcoming.length}</div><div class="kpi-sub">${upcoming[0] ? `Next: ${AHMS.UI.formatDate(upcoming[0].date)}` : 'No upcoming visit'}</div></div>
            <div class="kpi-icon sage"><i data-lucide="calendar"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Consultations</div><div class="kpi-value">${prof.consultations.length}</div><div class="kpi-sub">Clinical &amp; ICD-10 records</div></div>
            <div class="kpi-icon info"><i data-lucide="stethoscope"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Prescriptions</div><div class="kpi-value">${prof.prescriptions.length}</div><div class="kpi-sub">Prescribed medications</div></div>
            <div class="kpi-icon beige"><i data-lucide="pill"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Diagnostic Reports</div><div class="kpi-value">${prof.labReports.length}</div><div class="kpi-sub">${prof.labOrders.length} total studies ordered</div></div>
            <div class="kpi-icon purple"><i data-lucide="flask-conical"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Balance Due</div><div class="kpi-value" style="color:${unpaid > 0 ? 'var(--danger-text)' : 'var(--forest-800)'};">${AHMS.UI.formatCurrency(unpaid)}</div><div class="kpi-sub">${prof.invoices.length} invoice(s)</div></div>
            <div class="kpi-icon warning"><i data-lucide="receipt"></i></div>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-lg-5">
            <div class="ahms-card">
              <div class="ahms-card-header"><div class="ahms-card-title"><i data-lucide="user-round"></i> My Health &amp; Insurance Profile</div></div>
              <div class="ahms-card-body" style="font-size:13.5px;display:flex;flex-direction:column;gap:8px;">
                <div><strong>Patient ID:</strong> <code>${p.id}</code></div>
                <div><strong>Age / Gender:</strong> ${p.age} yrs / ${AHMS.UI.esc(p.gender)}</div>
                <div><strong>Blood Group:</strong> <span class="status-badge badge-beige">${AHMS.UI.esc(p.bloodGroup || 'N/A')}</span></div>
                <div><strong>Insurance / TPA:</strong> ${AHMS.UI.esc(p.insuranceProvider || 'Self-Pay')} ${p.insurancePolicyNo ? `(${AHMS.UI.esc(p.insurancePolicyNo)})` : ''}</div>
                <div><strong>Mobile:</strong> ${AHMS.UI.esc(p.mobile)}</div>
                <div><strong>Address:</strong> ${AHMS.UI.esc(p.address || '—')}</div>
                <div><strong>Allergies:</strong> <span style="color:var(--danger-text);font-weight:600;">${AHMS.UI.esc(p.allergies || 'None known')}</span></div>
                <div><strong>Existing Conditions:</strong> ${AHMS.UI.esc(p.conditions || 'None')}</div>
                <div><strong>Current Medications:</strong> ${AHMS.UI.esc(p.currentMedications || 'None')}</div>
                <div style="padding-top:6px;border-top:1px solid var(--border);"><strong>Latest Recorded Vitals:</strong><div style="margin-top:4px;">${AHMS.UI.renderVitalPills(p.vitalsHistory?.[0])}</div></div>
              </div>
            </div>
          </div>

          <div class="col-lg-7">
            <div class="ahms-card">
              <div class="ahms-card-header"><div class="ahms-card-title"><i data-lucide="activity"></i> My Care Journey &amp; Timeline</div></div>
              <div class="ahms-card-body">
                <div class="mb-3">${AHMS.UI.renderWorkflowStepper(p.workflowStatus)}</div>
                ${AHMS.UI.buildPatientTimelineHtml(p.id)}
              </div>
            </div>
          </div>
        </div>
      `;

      container.querySelector('#pat-quick-book')?.addEventListener('click', () => {
        AHMS.Receptionist.openAppointmentModal(null, p.id, () => this.renderRoute('pat-appointments', container), { lockPatient: true, hideSendToDoctor: true });
      });
      container.querySelector('#pat-view-ipd-btn')?.addEventListener('click', () => AHMS.App.navigate('pat-ipd'));
    },

    renderAppointments(container, prof) {
      container.innerHTML = `
        ${this.renderDemoPatientBar(prof.patient.id)}
        <div class="page-header">
          <div><h1 class="page-title">My Appointments &amp; Follow-ups</h1><p class="page-subtitle">Schedule new consultations with live doctor slots or review upcoming visits</p></div>
          <div class="page-actions">
            <button class="btn-ahms btn-primary-ahms" id="pat-book-apt-btn"><i data-lucide="calendar-plus"></i> Book Appointment</button>
          </div>
        </div>
        <div class="ahms-card">
          <div class="table-wrap">
            <table class="ahms-table">
              <thead><tr><th>Token / ID</th><th>Date &amp; Time</th><th>Consultant</th><th>Department</th><th>Reason</th><th>Status</th></tr></thead>
              <tbody>
                ${prof.appointments.length === 0 ? `<tr><td colspan="6"><div class="empty-state"><p>No appointments found.</p></div></td></tr>` : prof.appointments.map((a) => `
                  <tr>
                    <td><code>${AHMS.UI.esc(a.tokenNumber || a.id)}</code></td>
                    <td><strong>${AHMS.UI.formatDate(a.date)}</strong> · ${AHMS.UI.esc(a.time)}</td>
                    <td>${AHMS.UI.esc(AHMS.Data.getDoctorById(a.doctorId)?.name || a.doctorId)}</td>
                    <td>${AHMS.UI.esc(a.department)}</td>
                    <td>${AHMS.UI.esc(a.reason)}</td>
                    <td>${AHMS.UI.statusBadge(a.status)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelector('#pat-book-apt-btn')?.addEventListener('click', () => {
        AHMS.Receptionist.openAppointmentModal(null, prof.patient.id, () => this.renderRoute('pat-appointments', container), { lockPatient: true, hideSendToDoctor: true });
      });
    },

    renderConsultations(container, prof) {
      container.innerHTML = `
        ${this.renderDemoPatientBar(prof.patient.id)}
        <div class="page-header">
          <div><h1 class="page-title">My Consultation History</h1><p class="page-subtitle">Doctor diagnoses, ICD-10 summary, vitals, dietary &amp; lifestyle recommendations</p></div>
        </div>
        ${prof.consultations.length === 0 ? `<div class="ahms-card"><div class="empty-state"><p>No consultations recorded yet.</p></div></div>` : prof.consultations.map((c) => {
          const doc = AHMS.Data.getDoctorById(c.doctorId);
          return `
            <div class="ahms-card mb-3">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="stethoscope"></i> ${AHMS.UI.esc(c.diagnosis || 'Consultation')} ${c.icdCode ? `<code>${AHMS.UI.esc(c.icdCode)}</code>` : ''}</div>
                <div style="display:flex;gap:8px;align-items:center;">
                  <span class="clinical-chip">${AHMS.UI.esc(c.disposition || 'OPD')}</span>
                  <small style="color:var(--text-muted);">${AHMS.UI.formatDate(c.date)} · ${AHMS.UI.esc(doc?.name || '')}</small>
                </div>
              </div>
              <div class="ahms-card-body">
                <div class="mb-2">${AHMS.UI.renderVitalPills(c.vitals)}</div>
                <div class="row g-3" style="font-size:13.5px;">
                  <div class="col-md-6"><strong>Chief Complaint:</strong><br/>${AHMS.UI.esc(c.chiefComplaint)}</div>
                  <div class="col-md-6"><strong>Treatment Plan:</strong><br/>${AHMS.UI.esc(c.treatmentPlan || '—')}</div>
                  <div class="col-md-6"><strong>Dietary Advice:</strong><br/><span style="color:var(--text-secondary);">${AHMS.UI.esc(c.dietaryRecs || '—')}</span></div>
                  <div class="col-md-6"><strong>Lifestyle &amp; Activity Advice:</strong><br/><span style="color:var(--text-secondary);">${AHMS.UI.esc(c.lifestyleRecs || '—')}</span></div>
                  ${c.followUpDate ? `<div class="col-12"><strong>Next Follow-Up Date:</strong> <span class="status-badge badge-sage">${AHMS.UI.formatDate(c.followUpDate)}</span></div>` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      `;
    },

    renderPrescriptions(container, prof) {
      container.innerHTML = `
        ${this.renderDemoPatientBar(prof.patient.id)}
        <div class="page-header">
          <div><h1 class="page-title">My Prescriptions &amp; Medicines</h1><p class="page-subtitle">Doctor-prescribed medications, dosage instructions &amp; dispensing status</p></div>
        </div>
        ${prof.prescriptions.length === 0 ? `<div class="ahms-card"><div class="empty-state"><p>No prescriptions available yet.</p></div></div>` : prof.prescriptions.map((rx) => {
          const doc = AHMS.Data.getDoctorById(rx.doctorId);
          return `
            <div class="ahms-card mb-3">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="pill"></i> Prescription ${rx.id} — ${AHMS.UI.esc(doc?.name || '')}</div>
                <div style="display:flex;gap:8px;align-items:center;">
                  ${AHMS.UI.statusBadge(rx.status)}
                  <button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printPrescription('${rx.id}')"><i data-lucide="printer"></i> Print Rx</button>
                </div>
              </div>
              <div class="table-wrap">
                <table class="ahms-table">
                  <thead><tr><th>Medicine</th><th>Category</th><th>Dosage</th><th>Frequency</th><th>Timing</th><th>Duration</th><th>Qty</th><th>Instructions</th></tr></thead>
                  <tbody>
                    ${rx.items.map((it) => `
                      <tr>
                        <td><strong>${AHMS.UI.esc(it.medicineName)}</strong></td>
                        <td><small>${AHMS.UI.esc(it.category || '')}</small></td>
                        <td>${AHMS.UI.esc(it.dosage)}</td>
                        <td>${AHMS.UI.esc(it.frequency)}</td>
                        <td><span class="status-badge badge-beige">${AHMS.UI.esc(it.timing || 'After Food')}</span></td>
                        <td>${AHMS.UI.esc(it.duration)}</td>
                        <td>${it.quantity}</td>
                        <td><small>${AHMS.UI.esc(it.instructions || '')}</small></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          `;
        }).join('')}
      `;
    },

    renderLabReports(container, prof) {
      container.innerHTML = `
        ${this.renderDemoPatientBar(prof.patient.id)}
        <div class="page-header">
          <div><h1 class="page-title">My Lab &amp; Radiology Reports</h1><p class="page-subtitle">Track recommended Pathology, Radiology &amp; Cardiology studies, preview results &amp; download reports</p></div>
        </div>

        <div class="ahms-card mb-3">
          <div class="ahms-card-header"><div class="ahms-card-title"><i data-lucide="flask-conical"></i> Ordered Diagnostic Studies (${prof.labOrders.length})</div></div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead><tr><th>Order ID</th><th>Test / Imaging</th><th>Modality</th><th>Date</th><th>Doctor</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${prof.labOrders.length === 0 ? `<tr><td colspan="7"><div class="empty-state"><p>No diagnostic studies recommended.</p></div></td></tr>` : prof.labOrders.map((o) => `
                  <tr>
                    <td><code>${o.id}</code></td>
                    <td><strong>${AHMS.UI.esc(o.testName)}</strong></td>
                    <td>${AHMS.UI.statusBadge(o.modality || 'Pathology')}</td>
                    <td>${AHMS.UI.formatDate(o.orderDate)}</td>
                    <td>${AHMS.UI.esc(AHMS.Data.getDoctorById(o.doctorId)?.name || o.doctorId)}</td>
                    <td>${AHMS.UI.statusBadge(o.status)}</td>
                    <td>
                      ${o.reportId ? `
                        <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-pat-prev-rep" data-id="${o.reportId}"><i data-lucide="eye"></i> View Report</button>
                        <button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printLabReport('${o.reportId}')"><i data-lucide="download"></i> Download / Print</button>
                      ` : '<small style="color:var(--text-muted);">Report pending</small>'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelectorAll('.btn-pat-prev-rep').forEach((b) => b.addEventListener('click', () => AHMS.Laboratory.openReportPreviewModal(b.dataset.id)));
    },

    renderIPDRecords(container, prof) {
      const adms = prof.admissions || [];
      const surgs = prof.surgeries || [];
      container.innerHTML = `
        ${this.renderDemoPatientBar(prof.patient.id)}
        <div class="page-header">
          <div><h1 class="page-title">IPD Admissions &amp; Discharge Summaries</h1><p class="page-subtitle">In-patient ward stays, doctor round updates, surgical procedures &amp; printable discharge summaries</p></div>
        </div>
        ${adms.length === 0 ? `<div class="ahms-card mb-3"><div class="empty-state"><p>No IPD admissions on record.</p></div></div>` : adms.map((a) => `
          <div class="ahms-card mb-3">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="bed-double"></i> Admission ${a.id} — ${AHMS.UI.esc(a.ward)} (${AHMS.UI.esc(a.bedNumber)})</div>
              <div style="display:flex;gap:8px;align-items:center;">
                ${AHMS.UI.statusBadge(a.status)}
                <button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printDischargeSummary('${a.id}')"><i data-lucide="printer"></i> Print Summary</button>
              </div>
            </div>
            <div class="ahms-card-body">
              <div style="font-size:13px;margin-bottom:10px;">
                <strong>Consultant:</strong> ${AHMS.UI.esc(AHMS.Data.getDoctorById(a.doctorId)?.name || a.doctorId)} ·
                <strong>Admitted:</strong> ${AHMS.UI.formatDate(a.admittedAt)} ·
                <strong>Diagnosis:</strong> ${AHMS.UI.esc(a.dischargeSummary?.finalDiagnosis || a.provisionalDiagnosis)}
              </div>
              ${(a.roundNotes || []).length ? `
                <div style="font-weight:700;font-size:12.5px;color:var(--text-muted);margin-bottom:6px;">Clinical Progress Notes</div>
                ${a.roundNotes.slice().reverse().slice(0, 3).map((r) => `
                  <div class="timeline-card mb-2" style="font-size:12.5px;">
                    <strong>${AHMS.UI.esc(r.type)}</strong> (${AHMS.UI.formatDate(r.date)} ${r.time}) — ${AHMS.UI.esc(r.note)}
                  </div>
                `).join('')}
              ` : ''}
            </div>
          </div>
        `).join('')}

        ${surgs.length ? `
          <div class="ahms-card">
            <div class="ahms-card-header"><div class="ahms-card-title"><i data-lucide="heart-handshake"></i> Surgical &amp; Cath Lab Procedures</div></div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>OT ID</th><th>Procedure</th><th>OT Room</th><th>Date &amp; Time</th><th>Status</th></tr></thead>
                <tbody>
                  ${surgs.map((s) => `<tr><td><code>${s.id}</code></td><td><strong>${AHMS.UI.esc(s.procedureName)}</strong></td><td>${AHMS.UI.esc(s.otRoom)}</td><td>${AHMS.UI.formatDate(s.date)} ${s.time}</td><td>${AHMS.UI.statusBadge(s.status)}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}
      `;
    },

    renderBilling(container, prof) {
      container.innerHTML = `
        ${this.renderDemoPatientBar(prof.patient.id)}
        <div class="page-header">
          <div><h1 class="page-title">My Invoices &amp; Payment History</h1><p class="page-subtitle">View itemized bills, TPA coverage, download receipts, and settle pending balances online via UPI</p></div>
        </div>
        <div class="ahms-card">
          <div class="table-wrap">
            <table class="ahms-table">
              <thead><tr><th>Invoice #</th><th>Date</th><th>Payer / TPA</th><th>Total</th><th>Paid / TPA</th><th>Balance</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${prof.invoices.length === 0 ? `<tr><td colspan="8"><div class="empty-state"><p>No invoices generated yet.</p></div></td></tr>` : prof.invoices.map((inv) => `
                  <tr>
                    <td><code>${inv.id}</code></td>
                    <td>${AHMS.UI.formatDate(inv.date)}</td>
                    <td><small>${AHMS.UI.esc(inv.insuranceProvider || 'Self-Pay')}</small></td>
                    <td><strong>${AHMS.UI.formatCurrency(inv.total)}</strong></td>
                    <td style="color:var(--success-text);">${AHMS.UI.formatCurrency(inv.paidAmount)}</td>
                    <td style="color:${inv.balanceAmount > 0 ? 'var(--danger-text)' : 'var(--text-muted)'};">${AHMS.UI.formatCurrency(inv.balanceAmount)}</td>
                    <td>${AHMS.UI.statusBadge(inv.status)}</td>
                    <td>
                      <div style="display:flex;gap:5px;">
                        <button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-pat-view-inv" data-id="${inv.id}">Details</button>
                        <button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printInvoice('${inv.id}')"><i data-lucide="printer"></i> Print / PDF</button>
                        ${inv.balanceAmount > 0 && inv.status !== 'Refunded' ? `<button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-pat-pay-inv" data-id="${inv.id}">Pay Now</button>` : ''}
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelectorAll('.btn-pat-view-inv').forEach((b) => b.addEventListener('click', () => AHMS.Billing.openInvoiceDetailModal(b.dataset.id, () => this.renderRoute('pat-billing', container))));
      container.querySelectorAll('.btn-pat-pay-inv').forEach((b) => b.addEventListener('click', () => AHMS.Billing.openRecordPaymentModal(b.dataset.id, () => this.renderRoute('pat-billing', container))));
    }
  };

  AHMS.PatientPortal = PatientPortal;
})(window.AHMS);
