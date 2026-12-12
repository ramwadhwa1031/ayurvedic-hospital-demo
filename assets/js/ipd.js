/* ==========================================================================
   ApexCare HMS — IPD Admissions, Wards, Bed Matrix & OT Surgery Module
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const IPD = {
    /* ======================================================================
       WARDS, BEDS & IPD ADMISSIONS VIEW
       ====================================================================== */
    renderWardAndBedsView(container, options = {}) {
      const beds = AHMS.Data.getBeds();
      const admissions = AHMS.Data.getAdmissions();
      const activeAdms = admissions.filter((a) => a.status === 'Admitted');
      const pastAdms = admissions.filter((a) => a.status === 'Discharged');
      const availCount = beds.filter((b) => b.status === 'Available').length;
      const occCount = beds.filter((b) => b.status === 'Occupied').length;
      const cleanCount = beds.filter((b) => b.status === 'Cleaning').length;
      const occRate = beds.length ? Math.round((occCount / beds.length) * 100) : 0;
      const wardList = [...new Set(beds.map((b) => b.ward))];

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">IPD Admissions, Wards &amp; Bed Management</h1>
            <p class="page-subtitle">Real-time bed occupancy across ICU, Private, Semi-Private, General &amp; ER bays, round notes, MAR &amp; discharges</p>
          </div>
          <div class="page-actions">
            ${options.isAdmin ? `<button class="btn-ahms btn-outline-ahms" id="btn-add-bed"><i data-lucide="plus"></i> Add Bed</button>` : ''}
            <button class="btn-ahms btn-primary-ahms" id="btn-admit-patient"><i data-lucide="bed-double"></i> Admit Patient (IPD)</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div><div class="kpi-label">Total Hospital Beds</div><div class="kpi-value">${beds.length}</div><div class="kpi-sub">${occRate}% occupancy rate</div></div>
            <div class="kpi-icon info"><i data-lucide="bed-double"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Occupied (Active IPD)</div><div class="kpi-value">${occCount}</div><div class="kpi-sub">${activeAdms.length} admitted patient(s)</div></div>
            <div class="kpi-icon warning"><i data-lucide="user-check"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Available Beds</div><div class="kpi-value" style="color:var(--success-text);">${availCount}</div><div class="kpi-sub">Ready for admission</div></div>
            <div class="kpi-icon sage"><i data-lucide="check-circle-2"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Housekeeping / Maintenance</div><div class="kpi-value">${beds.length - availCount - occCount}</div><div class="kpi-sub">${cleanCount} awaiting sanitization</div></div>
            <div class="kpi-icon beige"><i data-lucide="sparkles"></i></div>
          </div>
        </div>

        <div class="ahms-tabs" id="ipd-tabs">
          <button class="ahms-tab-btn active" data-tab="matrix"><i data-lucide="grid-2x2"></i> Live Ward &amp; Bed Map (${beds.length})</button>
          <button class="ahms-tab-btn" data-tab="active"><i data-lucide="bed-double"></i> Active IPD Patients (${activeAdms.length})</button>
          <button class="ahms-tab-btn" data-tab="discharged"><i data-lucide="file-check-2"></i> Discharged &amp; Summaries (${pastAdms.length})</button>
        </div>

        <div id="ipd-tab-matrix">
          <div class="filter-bar">
            <select id="bed-ward-filter" class="form-select-ahms" style="width:240px;">
              <option value="">All Wards / Units</option>
              ${wardList.map((w) => `<option value="${AHMS.UI.esc(w)}">${AHMS.UI.esc(w)}</option>`).join('')}
            </select>
            <select id="bed-status-filter" class="form-select-ahms" style="width:180px;">
              <option value="">All Bed Statuses</option>
              <option value="Available">Available</option>
              <option value="Occupied">Occupied</option>
              <option value="Cleaning">Cleaning</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
          <div class="ward-grid" id="ward-bed-grid"></div>
        </div>

        <div id="ipd-tab-active" class="hidden">
          <div class="ahms-card">
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>Admission #</th><th>Patient</th><th>Ward &amp; Bed</th><th>Attending Doctor</th><th>Admitted</th><th>Days / Accrued</th><th>Triage</th><th>Actions</th></tr></thead>
                <tbody>
                  ${activeAdms.length === 0 ? `<tr><td colspan="8"><div class="empty-state"><p>No active IPD admissions.</p></div></td></tr>` : activeAdms.map((a) => {
                    const pat = AHMS.Data.getPatientById(a.patientId);
                    const doc = AHMS.Data.getDoctorById(a.doctorId);
                    const days = AHMS.Data.getAdmissionStayDays(a);
                    return `
                      <tr>
                        <td><code>${a.id}</code></td>
                        <td><strong>${AHMS.UI.esc(pat?.fullName || a.patientId)}</strong><br/><small style="color:var(--text-muted);">${a.patientId} · ${AHMS.UI.esc(a.provisionalDiagnosis)}</small></td>
                        <td><strong>${AHMS.UI.esc(a.bedNumber)}</strong><br/><small style="color:var(--text-muted);">${AHMS.UI.esc(a.ward)}</small></td>
                        <td>${AHMS.UI.esc(doc?.name || a.doctorId)}</td>
                        <td>${AHMS.UI.formatDate(a.admittedAt)}</td>
                        <td><strong>${days} day(s)</strong><br/><small>${AHMS.UI.formatCurrency(days * a.dailyRate)}</small></td>
                        <td>${AHMS.UI.triageBadge(a.triageLevel)}</td>
                        <td>
                          <div style="display:flex;gap:5px;flex-wrap:wrap;">
                            <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-open-adm" data-id="${a.id}"><i data-lucide="clipboard-list"></i> IPD Chart</button>
                            <button class="btn-ahms btn-sm-ahms btn-sage btn-transfer-adm" data-id="${a.id}" title="Transfer Bed"><i data-lucide="arrow-left-right"></i></button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div id="ipd-tab-discharged" class="hidden">
          <div class="ahms-card">
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>Admission #</th><th>Patient</th><th>Ward &amp; Bed</th><th>Stay Dates</th><th>Final Diagnosis</th><th>Actions</th></tr></thead>
                <tbody>
                  ${pastAdms.length === 0 ? `<tr><td colspan="6"><div class="empty-state"><p>No discharged records yet.</p></div></td></tr>` : pastAdms.map((a) => {
                    const pat = AHMS.Data.getPatientById(a.patientId);
                    return `
                      <tr>
                        <td><code>${a.id}</code></td>
                        <td><strong>${AHMS.UI.esc(pat?.fullName || a.patientId)}</strong><br/><small>${a.patientId}</small></td>
                        <td>${AHMS.UI.esc(a.bedNumber)} (${AHMS.UI.esc(a.ward)})</td>
                        <td>${AHMS.UI.formatDate(a.admittedAt)} → ${AHMS.UI.formatDate(a.dischargeSummary?.dischargedAt)}</td>
                        <td>${AHMS.UI.esc(a.dischargeSummary?.finalDiagnosis || a.provisionalDiagnosis)}</td>
                        <td>
                          <div style="display:flex;gap:5px;">
                            <button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printDischargeSummary('${a.id}')"><i data-lucide="printer"></i> Discharge Summary</button>
                            <button class="btn-ahms btn-sm-ahms btn-beige btn-bill-discharged" data-pat="${a.patientId}"><i data-lucide="receipt"></i> Bill</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;

      const renderBeds = () => {
        const wf = container.querySelector('#bed-ward-filter')?.value || '';
        const sf = container.querySelector('#bed-status-filter')?.value || '';
        const filtered = AHMS.Data.getBeds().filter((b) => {
          if (wf && b.ward !== wf) return false;
          if (sf && b.status !== sf) return false;
          return true;
        });
        const grid = container.querySelector('#ward-bed-grid');
        grid.innerHTML = filtered.map((b) => {
          const cls = b.status === 'Occupied' ? 'bed-occupied' : b.status === 'Cleaning' ? 'bed-cleaning' : b.status === 'Maintenance' ? 'bed-maintenance' : 'bed-available';
          const pat = b.currentPatientId ? AHMS.Data.getPatientById(b.currentPatientId) : null;
          const adm = b.currentAdmissionId ? AHMS.Data.getAdmissionById(b.currentAdmissionId) : null;
          return `
            <div class="bed-card ${cls}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:15px;color:var(--forest-900);">${AHMS.UI.esc(b.bedNumber)}</strong>
                ${AHMS.UI.statusBadge(b.status)}
              </div>
              <div style="font-size:12px;color:var(--text-secondary);">
                ${AHMS.UI.esc(b.ward)} · <strong>${AHMS.UI.formatCurrency(b.dailyRate)}/day</strong>
              </div>
              ${pat ? `
                <div style="background:var(--white);padding:8px 10px;border-radius:8px;border:1px solid var(--border);font-size:12px;">
                  <div style="font-weight:700;color:var(--forest-800);">${AHMS.UI.esc(pat.fullName)}</div>
                  <div style="color:var(--text-muted);">${pat.id} · ${adm ? adm.id : ''}</div>
                  ${adm ? `<div style="margin-top:3px;">${AHMS.UI.triageBadge(adm.triageLevel)}</div>` : ''}
                </div>
                <button class="btn-ahms btn-sm-ahms btn-primary-ahms w-100 btn-bed-chart" data-adm="${b.currentAdmissionId}">
                  <i data-lucide="clipboard-list"></i> Open IPD Chart
                </button>
              ` : b.status === 'Available' ? `
                <div style="margin-top:auto;display:flex;gap:6px;">
                  <button class="btn-ahms btn-sm-ahms btn-primary-ahms flex-fill btn-bed-admit" data-bed="${b.id}">Admit Here</button>
                  <button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-bed-maint" data-bed="${b.id}" data-status="Maintenance" title="Mark Maintenance"><i data-lucide="wrench"></i></button>
                </div>
              ` : b.status === 'Cleaning' ? `
                <button class="btn-ahms btn-sm-ahms btn-sage w-100 btn-bed-ready" data-bed="${b.id}" style="margin-top:auto;">
                  <i data-lucide="check"></i> Mark Sanitized &amp; Ready
                </button>
              ` : `
                <button class="btn-ahms btn-sm-ahms btn-outline-ahms w-100 btn-bed-ready" data-bed="${b.id}" style="margin-top:auto;">
                  Mark Available
                </button>
              `}
            </div>
          `;
        }).join('');

        grid.querySelectorAll('.btn-bed-chart').forEach((btn) => btn.addEventListener('click', () => this.openAdmissionChartModal(btn.dataset.adm, () => this.renderWardAndBedsView(container, options))));
        grid.querySelectorAll('.btn-bed-admit').forEach((btn) => btn.addEventListener('click', () => this.openAdmitModal(null, btn.dataset.bed, () => this.renderWardAndBedsView(container, options))));
        grid.querySelectorAll('.btn-bed-ready').forEach((btn) => btn.addEventListener('click', () => {
          AHMS.Data.updateBedStatus(btn.dataset.bed, 'Available');
          AHMS.UI.showToast('Bed Ready', 'Bed marked Available for new admissions.', 'success');
          this.renderWardAndBedsView(container, options);
        }));
        grid.querySelectorAll('.btn-bed-maint').forEach((btn) => btn.addEventListener('click', () => {
          AHMS.Data.updateBedStatus(btn.dataset.bed, 'Maintenance');
          AHMS.UI.showToast('Bed Updated', 'Bed placed in Maintenance.', 'info');
          this.renderWardAndBedsView(container, options);
        }));
        AHMS.UI.refreshIcons();
      };

      renderBeds();
      container.querySelector('#bed-ward-filter')?.addEventListener('change', renderBeds);
      container.querySelector('#bed-status-filter')?.addEventListener('change', renderBeds);
      container.querySelector('#btn-admit-patient')?.addEventListener('click', () => this.openAdmitModal(null, null, () => this.renderWardAndBedsView(container, options)));
      container.querySelector('#btn-add-bed')?.addEventListener('click', () => this.openAddBedModal(() => this.renderWardAndBedsView(container, options)));

      container.querySelectorAll('.btn-open-adm').forEach((b) => b.addEventListener('click', () => this.openAdmissionChartModal(b.dataset.id, () => this.renderWardAndBedsView(container, options))));
      container.querySelectorAll('.btn-transfer-adm').forEach((b) => b.addEventListener('click', () => this.openTransferBedModal(b.dataset.id, () => this.renderWardAndBedsView(container, options))));
      container.querySelectorAll('.btn-bill-discharged').forEach((b) => b.addEventListener('click', () => AHMS.Billing.openCreateInvoiceModal(b.dataset.pat, () => this.renderWardAndBedsView(container, options))));

      container.querySelectorAll('#ipd-tabs .ahms-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          container.querySelectorAll('#ipd-tabs .ahms-tab-btn').forEach((x) => x.classList.remove('active'));
          btn.classList.add('active');
          const tab = btn.dataset.tab;
          container.querySelector('#ipd-tab-matrix').classList.toggle('hidden', tab !== 'matrix');
          container.querySelector('#ipd-tab-active').classList.toggle('hidden', tab !== 'active');
          container.querySelector('#ipd-tab-discharged').classList.toggle('hidden', tab !== 'discharged');
        });
      });

      AHMS.UI.refreshIcons();
    },

    openAddBedModal(onSaved = null) {
      AHMS.UI.openModal({
        title: 'Add New Ward Bed',
        icon: 'bed-double',
        size: 'modal-sm',
        bodyHtml: `
          <div class="mb-2"><label class="form-label-ahms">Bed Number *</label><input id="nb-num" class="form-control-ahms" placeholder="e.g. PVT-304" /></div>
          <div class="mb-2">
            <label class="form-label-ahms">Ward Name *</label>
            <select id="nb-ward" class="form-select-ahms">
              <option value="Intensive Care Unit (ICU)">Intensive Care Unit (ICU)</option>
              <option value="Private Deluxe Wing">Private Deluxe Wing</option>
              <option value="Semi-Private Ward">Semi-Private Ward</option>
              <option value="General Medical Ward">General Medical Ward</option>
              <option value="Emergency & Trauma Bay">Emergency & Trauma Bay</option>
              <option value="Maternity & Pediatric Ward">Maternity & Pediatric Ward</option>
            </select>
          </div>
          <div><label class="form-label-ahms">Daily Bed Charge (₹) *</label><input type="number" id="nb-rate" class="form-control-ahms" value="2500" /></div>
        `,
        footerHtml: `<button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button><button class="btn-ahms btn-primary-ahms" id="nb-save">Save Bed</button>`
      });
      document.getElementById('nb-save')?.addEventListener('click', () => {
        const bedNumber = document.getElementById('nb-num').value.trim();
        if (!bedNumber) return;
        const ward = document.getElementById('nb-ward').value;
        AHMS.Data.saveBed({
          bedNumber,
          ward,
          wardType: ward.includes('ICU') ? 'ICU' : ward.includes('Private Deluxe') ? 'Private Room' : ward.includes('Semi') ? 'Semi-Private' : 'General Ward',
          dailyRate: Number(document.getElementById('nb-rate').value) || 1500
        });
        AHMS.UI.closeModal();
        AHMS.UI.showToast('Bed Added', `${bedNumber} added to ${ward}.`, 'success');
        if (onSaved) onSaved();
      });
    },

    openAdmitModal(preselectPatientId = null, preselectBedId = null, onDone = null) {
      const patients = AHMS.Data.getPatients();
      const doctors = AHMS.Data.getDoctors().filter((d) => d.status === 'Active');
      const availBeds = AHMS.Data.getBeds().filter((b) => b.status === 'Available');

      if (!availBeds.length) {
        AHMS.UI.showToast('No Available Beds', 'All beds are currently occupied or cleaning. Release/clean a bed first.', 'warning');
        return;
      }

      AHMS.UI.openModal({
        title: 'Admit Patient to IPD Ward / ICU',
        icon: 'bed-double',
        bodyHtml: `
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label-ahms">Select Patient <span class="req">*</span></label>
              <select id="adm-pat" class="form-select-ahms">
                ${patients.map((p) => `<option value="${p.id}" ${p.id === preselectPatientId ? 'selected' : ''}>${AHMS.UI.esc(p.fullName)} (${p.id})</option>`).join('')}
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Attending Consultant <span class="req">*</span></label>
              <select id="adm-doc" class="form-select-ahms">
                ${doctors.map((d) => `<option value="${d.id}">${AHMS.UI.esc(d.name)} (${AHMS.UI.esc(d.specialization)})</option>`).join('')}
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Assign Available Bed <span class="req">*</span></label>
              <select id="adm-bed" class="form-select-ahms">
                ${availBeds.map((b) => `<option value="${b.id}" ${b.id === preselectBedId ? 'selected' : ''}>${AHMS.UI.esc(b.bedNumber)} — ${AHMS.UI.esc(b.ward)} (₹${b.dailyRate}/day)</option>`).join('')}
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label-ahms">Admission Type</label>
              <select id="adm-type" class="form-select-ahms">
                <option>Planned IPD</option>
                <option>Emergency Admission</option>
                <option>Post-OP Care</option>
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label-ahms">Triage Acuity</label>
              <select id="adm-triage" class="form-select-ahms">
                <option value="Green">Green (Stable)</option>
                <option value="Yellow">Yellow (Urgent)</option>
                <option value="Red">Red (Critical / ICU)</option>
              </select>
            </div>
            <div class="col-12">
              <label class="form-label-ahms">Provisional Diagnosis / Reason for Admission <span class="req">*</span></label>
              <input id="adm-diag" class="form-control-ahms" placeholder="e.g. Acute Coronary Syndrome / Post-Op Monitoring" />
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button>
          <button class="btn-ahms btn-primary-ahms" id="adm-save-btn"><i data-lucide="check"></i> Confirm IPD Admission</button>
        `
      });

      document.getElementById('adm-save-btn')?.addEventListener('click', () => {
        try {
          const adm = AHMS.Data.admitPatient({
            patientId: document.getElementById('adm-pat').value,
            doctorId: document.getElementById('adm-doc').value,
            bedId: document.getElementById('adm-bed').value,
            admissionType: document.getElementById('adm-type').value,
            triageLevel: document.getElementById('adm-triage').value,
            provisionalDiagnosis: document.getElementById('adm-diag').value.trim() || 'In-Patient Observation'
          });
          AHMS.UI.closeModal();
          AHMS.UI.showToast('Patient Admitted', `Admission ${adm.id} confirmed in ${adm.bedNumber}.`, 'success');
          if (onDone) onDone(adm);
        } catch (err) {
          AHMS.UI.showToast('Admission Error', err.message, 'danger');
        }
      });
    },

    openTransferBedModal(admissionId, onDone = null) {
      const adm = AHMS.Data.getAdmissionById(admissionId);
      if (!adm) return;
      const availBeds = AHMS.Data.getBeds().filter((b) => b.status === 'Available');
      if (!availBeds.length) {
        AHMS.UI.showToast('No Beds Available', 'No free beds available for transfer.', 'warning');
        return;
      }
      AHMS.UI.openModal({
        title: `Transfer Bed — ${adm.id}`,
        icon: 'arrow-left-right',
        size: 'modal-sm',
        bodyHtml: `
          <div class="mb-3" style="font-size:13px;">Current Bed: <strong>${AHMS.UI.esc(adm.bedNumber)} (${AHMS.UI.esc(adm.ward)})</strong></div>
          <div>
            <label class="form-label-ahms">Select Destination Bed</label>
            <select id="tr-new-bed" class="form-select-ahms">
              ${availBeds.map((b) => `<option value="${b.id}">${AHMS.UI.esc(b.bedNumber)} — ${AHMS.UI.esc(b.ward)} (₹${b.dailyRate}/day)</option>`).join('')}
            </select>
          </div>
        `,
        footerHtml: `<button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button><button class="btn-ahms btn-primary-ahms" id="tr-confirm">Transfer Patient</button>`
      });
      document.getElementById('tr-confirm')?.addEventListener('click', () => {
        try {
          const updated = AHMS.Data.transferBed(admissionId, document.getElementById('tr-new-bed').value);
          AHMS.UI.closeModal();
          AHMS.UI.showToast('Bed Transferred', `Patient moved to ${updated.bedNumber}.`, 'success');
          if (onDone) onDone(updated);
        } catch (err) {
          AHMS.UI.showToast('Transfer Error', err.message, 'danger');
        }
      });
    },

    openAdmissionChartModal(admissionId, onUpdated = null) {
      const adm = AHMS.Data.getAdmissionById(admissionId);
      if (!adm) return;
      const pat = AHMS.Data.getPatientById(adm.patientId);
      const doc = AHMS.Data.getDoctorById(adm.doctorId);
      const days = AHMS.Data.getAdmissionStayDays(adm);

      AHMS.UI.openModal({
        title: `IPD Patient Chart — ${pat?.fullName || adm.patientId} (${adm.bedNumber})`,
        icon: 'bed-double',
        size: 'modal-xl',
        bodyHtml: `
          <div style="background:var(--sage-50);border:1px solid var(--sage-200);border-radius:12px;padding:12px 16px;margin-bottom:14px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <div>
              <strong style="font-size:15px;">${AHMS.UI.esc(pat?.fullName)}</strong> (${adm.patientId}) · ${AHMS.UI.triageBadge(adm.triageLevel)}
              <div style="font-size:12.5px;color:var(--text-secondary);margin-top:3px;">
                <strong>Bed:</strong> ${AHMS.UI.esc(adm.bedNumber)} (${AHMS.UI.esc(adm.ward)}) · <strong>Consultant:</strong> ${AHMS.UI.esc(doc?.name)} · <strong>Dx:</strong> ${AHMS.UI.esc(adm.provisionalDiagnosis)}
              </div>
            </div>
            <div style="text-align:right;font-size:12.5px;">
              <div><strong>Admitted:</strong> ${AHMS.UI.formatDate(adm.admittedAt)} (${days} day${days > 1 ? 's' : ''})</div>
              <div><strong>Accrued Bed Charge:</strong> ${AHMS.UI.formatCurrency(days * adm.dailyRate)}</div>
            </div>
          </div>

          <div class="ahms-tabs" id="adm-chart-tabs">
            <button class="ahms-tab-btn active" data-t="rounds">Rounds &amp; Vitals (${(adm.roundNotes || []).length})</button>
            <button class="ahms-tab-btn" data-t="mar">MAR / Medications (${(adm.marTasks || []).length})</button>
            <button class="ahms-tab-btn" data-t="discharge">Transfer / Discharge Summary</button>
          </div>
          <div id="adm-chart-body"></div>
        `,
        footerHtml: `<button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Close</button>`
      });

      const body = document.getElementById('adm-chart-body');
      const renderTab = (t) => {
        const fresh = AHMS.Data.getAdmissionById(admissionId);
        if (t === 'rounds') {
          body.innerHTML = `
            <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:14px;">
              <div style="font-weight:700;font-size:13px;margin-bottom:8px;">Add Doctor Round / Nursing Chart Note</div>
              <div class="row g-2">
                <div class="col-md-3">
                  <select id="rnd-type" class="form-select-ahms">
                    <option>Doctor Round</option>
                    <option>Nursing Vitals & Round</option>
                    <option>ICU Progress Note</option>
                  </select>
                </div>
                <div class="col-md-2"><input id="rnd-bp" class="form-control-ahms" placeholder="BP 120/80" /></div>
                <div class="col-md-2"><input id="rnd-hr" class="form-control-ahms" placeholder="Pulse bpm" /></div>
                <div class="col-md-2"><input id="rnd-spo2" class="form-control-ahms" placeholder="SpO2 %" /></div>
                <div class="col-md-3"><input id="rnd-temp" class="form-control-ahms" placeholder="Temp °F" /></div>
                <div class="col-md-10"><input id="rnd-note" class="form-control-ahms" placeholder="Enter clinical observations, fluid intake/output, or round orders..." /></div>
                <div class="col-md-2"><button type="button" class="btn-ahms btn-primary-ahms w-100" id="btn-add-round">Add Note</button></div>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;max-height:280px;overflow-y:auto;">
              ${(fresh.roundNotes || []).slice().reverse().map((r) => `
                <div class="timeline-card">
                  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;">
                    <strong>${AHMS.UI.esc(r.type)} — ${AHMS.UI.esc(r.author)}</strong>
                    <small style="color:var(--text-muted);">${AHMS.UI.formatDate(r.date)} · ${AHMS.UI.esc(r.time)}</small>
                  </div>
                  <div style="font-size:13px;color:var(--text-secondary);">${AHMS.UI.esc(r.note)}</div>
                  ${r.vitals ? `<div style="margin-top:6px;">${AHMS.UI.renderVitalPills(r.vitals)}</div>` : ''}
                </div>
              `).join('')}
            </div>
          `;
          body.querySelector('#btn-add-round')?.addEventListener('click', () => {
            const note = document.getElementById('rnd-note').value.trim();
            if (!note) return;
            const bp = document.getElementById('rnd-bp').value.trim();
            const pulse = document.getElementById('rnd-hr').value.trim();
            const spo2 = document.getElementById('rnd-spo2').value.trim();
            const temp = document.getElementById('rnd-temp').value.trim();
            AHMS.Data.addAdmissionRoundNote(admissionId, {
              type: document.getElementById('rnd-type').value,
              note,
              vitals: (bp || pulse || spo2 || temp) ? { bp, pulse, spo2, temp } : null
            });
            AHMS.UI.showToast('Round Note Saved', 'Chart updated with new clinical note.', 'success');
            renderTab('rounds');
            if (onUpdated) onUpdated();
          });
        } else if (t === 'mar') {
          const meds = AHMS.Data.getMedicines();
          body.innerHTML = `
            <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:14px;">
              <div style="font-weight:700;font-size:13px;margin-bottom:8px;">Schedule IPD Medication Dose (MAR)</div>
              <div class="row g-2">
                <div class="col-md-5">
                  <select id="mar-med" class="form-select-ahms">
                    ${meds.map((m) => `<option value="${AHMS.UI.esc(m.name)} (${AHMS.UI.esc(m.genericName || m.category)})">${AHMS.UI.esc(m.name)} — ${AHMS.UI.esc(m.genericName || m.category)}</option>`).join('')}
                  </select>
                </div>
                <div class="col-md-3"><input id="mar-dose" class="form-control-ahms" placeholder="e.g. 1g IV / 1 Tab Oral" value="1 Dose" /></div>
                <div class="col-md-2"><input id="mar-time" class="form-control-ahms" placeholder="08:00 PM" value="08:00 PM" /></div>
                <div class="col-md-2"><button type="button" class="btn-ahms btn-primary-ahms w-100" id="btn-add-mar">Schedule</button></div>
              </div>
            </div>
            <table class="ahms-table">
              <thead><tr><th>Medication</th><th>Dose / Route</th><th>Scheduled Time</th><th>Status</th><th>Administered By</th><th>Action</th></tr></thead>
              <tbody>
                ${(fresh.marTasks || []).length === 0 ? `<tr><td colspan="6"><div class="empty-state"><p>No scheduled MAR doses yet.</p></div></td></tr>` : fresh.marTasks.map((m) => `
                  <tr>
                    <td><strong>${AHMS.UI.esc(m.medicineName)}</strong></td>
                    <td>${AHMS.UI.esc(m.dose)}</td>
                    <td>${AHMS.UI.esc(m.scheduledTime)}</td>
                    <td>${AHMS.UI.statusBadge(m.status)}</td>
                    <td><small>${m.givenBy ? `${AHMS.UI.esc(m.givenBy)} (${AHMS.UI.timeAgo(m.givenAt)})` : '—'}</small></td>
                    <td>
                      ${m.status === 'Pending' ? `
                        <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-mar-give" data-mid="${m.id}">Mark Given</button>
                        <button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-mar-hold" data-mid="${m.id}">Hold</button>
                      ` : '<small style="color:var(--text-muted);">Logged</small>'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;
          body.querySelector('#btn-add-mar')?.addEventListener('click', () => {
            AHMS.Data.addMarTask(admissionId, {
              medicineName: document.getElementById('mar-med').value,
              dose: document.getElementById('mar-dose').value.trim() || '1 Dose',
              scheduledTime: document.getElementById('mar-time').value.trim() || '08:00 PM'
            });
            AHMS.UI.showToast('MAR Scheduled', 'Medication dose added to nursing schedule.', 'success');
            renderTab('mar');
          });
          body.querySelectorAll('.btn-mar-give').forEach((b) => b.addEventListener('click', () => {
            AHMS.Data.updateMarTaskStatus(admissionId, b.dataset.mid, 'Given');
            AHMS.UI.showToast('Dose Administered', 'Marked as Given in MAR.', 'success');
            renderTab('mar');
            if (onUpdated) onUpdated();
          }));
          body.querySelectorAll('.btn-mar-hold').forEach((b) => b.addEventListener('click', () => {
            AHMS.Data.updateMarTaskStatus(admissionId, b.dataset.mid, 'Held');
            AHMS.UI.showToast('Dose Held', 'Marked as Held in MAR.', 'warning');
            renderTab('mar');
          }));
        } else {
          body.innerHTML = `
            <div class="row g-3">
              <div class="col-12" style="display:flex;justify-content:space-between;align-items:center;background:var(--surface);padding:12px;border-radius:10px;border:1px solid var(--border);">
                <div><strong>Need to move patient to ICU / Private / General Ward?</strong><div style="font-size:12px;color:var(--text-muted);">Transfers automatically mark old bed for Cleaning.</div></div>
                <button class="btn-ahms btn-sage" id="btn-chart-transfer"><i data-lucide="arrow-left-right"></i> Transfer Bed</button>
              </div>
              <div class="col-md-8"><label class="form-label-ahms">Final Diagnosis *</label><input id="ds-diag" class="form-control-ahms" value="${AHMS.UI.esc(fresh.provisionalDiagnosis)}" /></div>
              <div class="col-md-4"><label class="form-label-ahms">Discharge Date</label><input type="date" id="ds-date" class="form-control-ahms" value="${new Date().toISOString().split('T')[0]}" /></div>
              <div class="col-md-6"><label class="form-label-ahms">Hospital Course Summary</label><textarea id="ds-course" class="form-textarea-ahms" placeholder="Summary of clinical progress, stabilization & response..."></textarea></div>
              <div class="col-md-6"><label class="form-label-ahms">Procedures Performed</label><textarea id="ds-procs" class="form-textarea-ahms" placeholder="e.g. Diagnostic Coronary Angiography / Conservative IV therapy"></textarea></div>
              <div class="col-md-6"><label class="form-label-ahms">Discharge Medications</label><textarea id="ds-meds" class="form-textarea-ahms" placeholder="Medications to continue at home...">${AHMS.UI.esc(pat?.currentMedications || '')}</textarea></div>
              <div class="col-md-6"><label class="form-label-ahms">Follow-Up Instructions</label><textarea id="ds-instr" class="form-textarea-ahms" placeholder="OPD review in 7 days; report immediately if fever or pain recurs."></textarea></div>
              <div class="col-12" style="text-align:right;">
                <button class="btn-ahms btn-primary-ahms" id="btn-confirm-discharge"><i data-lucide="log-out"></i> Finalize Discharge &amp; Release Bed</button>
              </div>
            </div>
          `;
          body.querySelector('#btn-chart-transfer')?.addEventListener('click', () => {
            AHMS.UI.closeModal();
            this.openTransferBedModal(admissionId, onUpdated);
          });
          body.querySelector('#btn-confirm-discharge')?.addEventListener('click', () => {
            try {
              const discharged = AHMS.Data.dischargePatient(admissionId, {
                dischargedAt: document.getElementById('ds-date').value,
                finalDiagnosis: document.getElementById('ds-diag').value.trim(),
                hospitalCourse: document.getElementById('ds-course').value.trim(),
                proceduresPerformed: document.getElementById('ds-procs').value.trim(),
                dischargeMedications: document.getElementById('ds-meds').value.trim(),
                followUpInstructions: document.getElementById('ds-instr').value.trim()
              });
              AHMS.UI.closeModal();
              AHMS.UI.showToast('Patient Discharged', `${pat?.fullName} discharged. Bed set to Cleaning & ready for final Billing.`, 'success');
              AHMS.UI.printDischargeSummary(discharged.id);
              if (onUpdated) onUpdated();
            } catch (err) {
              AHMS.UI.showToast('Discharge Error', err.message, 'danger');
            }
          });
        }
        AHMS.UI.refreshIcons();
      };

      renderTab('rounds');
      document.querySelectorAll('#adm-chart-tabs .ahms-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#adm-chart-tabs .ahms-tab-btn').forEach((x) => x.classList.remove('active'));
          btn.classList.add('active');
          renderTab(btn.dataset.t);
        });
      });
    },

    /* ======================================================================
       OPERATION THEATRE (OT) & SURGICAL SCHEDULE VIEW
       ====================================================================== */
    renderOTSchedule(container, options = {}) {
      const surgeries = AHMS.Data.getSurgeries();
      const today = new Date().toISOString().split('T')[0];
      const scheduled = surgeries.filter((s) => ['Scheduled', 'Pre-Op Ready'].includes(s.status));
      const inProgress = surgeries.filter((s) => ['In Surgery', 'Recovery / PACU'].includes(s.status));
      const completed = surgeries.filter((s) => s.status === 'Completed');

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Operation Theatre (OT) &amp; Procedures Schedule</h1>
            <p class="page-subtitle">Manage surgical procedures, Cath Lab slots, Pre-Op safety checklists &amp; post-op recovery status</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-primary-ahms" id="btn-schedule-ot"><i data-lucide="plus"></i> Schedule Surgery / Procedure</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div><div class="kpi-label">Today's OT Cases</div><div class="kpi-value">${surgeries.filter((s) => s.date === today && s.status !== 'Cancelled').length}</div><div class="kpi-sub">${surgeries.length} total logged</div></div>
            <div class="kpi-icon info"><i data-lucide="calendar"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Scheduled / Pre-Op Ready</div><div class="kpi-value">${scheduled.length}</div><div class="kpi-sub">Awaiting OT entry</div></div>
            <div class="kpi-icon warning"><i data-lucide="clipboard-check"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">In Surgery / PACU</div><div class="kpi-value">${inProgress.length}</div><div class="kpi-sub">Active theater occupancy</div></div>
            <div class="kpi-icon danger"><i data-lucide="heart-pulse"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Completed Surgeries</div><div class="kpi-value">${completed.length}</div><div class="kpi-sub">Auto-synced to Billing</div></div>
            <div class="kpi-icon sage"><i data-lucide="check-circle-2"></i></div>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="heart-handshake"></i> Surgical &amp; Cath Lab Roster</div>
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead><tr><th>OT ID</th><th>Patient</th><th>Procedure &amp; OT Room</th><th>Surgeon &amp; Anesthesia</th><th>Date &amp; Time</th><th>Pre-Op Checklist</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${surgeries.map((s) => {
                  const pat = AHMS.Data.getPatientById(s.patientId);
                  const doc = AHMS.Data.getDoctorById(s.surgeonId);
                  const cl = s.preOpChecklist || {};
                  const doneCount = Object.values(cl).filter(Boolean).length;
                  return `
                    <tr>
                      <td><code>${s.id}</code></td>
                      <td><strong>${AHMS.UI.esc(pat?.fullName || s.patientId)}</strong><br/><small style="color:var(--text-muted);">${s.patientId}</small></td>
                      <td><strong>${AHMS.UI.esc(s.procedureName)}</strong><br/><small style="color:var(--forest-700);font-weight:600;">${AHMS.UI.esc(s.otRoom)} · ${AHMS.UI.formatCurrency(s.procedurePrice)}</small></td>
                      <td>${AHMS.UI.esc(doc?.name || s.surgeonId)}<br/><small style="color:var(--text-muted);">${AHMS.UI.esc(s.anesthetist || '')} (${AHMS.UI.esc(s.anesthesiaType)})</small></td>
                      <td><strong>${AHMS.UI.formatDate(s.date)}</strong><br/><small>${AHMS.UI.esc(s.time)} (${AHMS.UI.esc(s.duration)})</small></td>
                      <td>
                        <button class="btn-ahms btn-sm-ahms ${doneCount === 5 ? 'btn-sage' : 'btn-beige'} btn-ot-checklist" data-id="${s.id}">
                          ${doneCount}/5 Verified
                        </button>
                      </td>
                      <td>
                        <select class="form-select-ahms ot-status-sel" data-id="${s.id}" style="padding:4px 8px;font-size:12px;min-width:145px;">
                          ${AHMS.Data.OT_STATUSES.map((st) => `<option value="${st}" ${s.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                        </select>
                      </td>
                      <td>
                        <button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-ot-notes" data-id="${s.id}" title="View Notes"><i data-lucide="file-text"></i></button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelector('#btn-schedule-ot')?.addEventListener('click', () => this.openScheduleOTModal(() => this.renderOTSchedule(container, options)));
      container.querySelectorAll('.ot-status-sel').forEach((sel) => sel.addEventListener('change', (e) => {
        AHMS.Data.updateSurgeryStatus(e.target.dataset.id, e.target.value);
        AHMS.UI.showToast('OT Status Updated', `${e.target.dataset.id} → ${e.target.value}`, 'info');
        this.renderOTSchedule(container, options);
      }));
      container.querySelectorAll('.btn-ot-checklist').forEach((b) => b.addEventListener('click', () => this.openChecklistModal(b.dataset.id, () => this.renderOTSchedule(container, options))));
      container.querySelectorAll('.btn-ot-notes').forEach((b) => b.addEventListener('click', () => {
        const s = AHMS.Data.getSurgeries().find((x) => x.id === b.dataset.id);
        if (!s) return;
        AHMS.UI.openModal({
          title: `OT Procedure Notes — ${s.id}`,
          icon: 'file-text',
          size: 'modal-sm',
          bodyHtml: `<p style="margin:0;font-size:13.5px;"><strong>${AHMS.UI.esc(s.procedureName)}</strong></p><p style="margin-top:8px;color:var(--text-secondary);font-size:13px;">${AHMS.UI.esc(s.notes || 'No surgical notes recorded.')}</p>`,
          footerHtml: `<button class="btn-ahms btn-primary-ahms" onclick="AHMS.UI.closeModal()">Close</button>`
        });
      }));
      AHMS.UI.refreshIcons();
    },

    openChecklistModal(surgeryId, onDone = null) {
      const s = AHMS.Data.getSurgeries().find((x) => x.id === surgeryId);
      if (!s) return;
      const cl = s.preOpChecklist || {};
      const items = [
        { key: 'consentSigned', label: 'Informed Surgical & Anesthesia Consent Signed' },
        { key: 'npoConfirmed', label: 'NPO (Nil Per Oral / Fasting) Status Verified' },
        { key: 'vitalsChecked', label: 'Pre-Operative Vitals Stable & Recorded' },
        { key: 'labsCleared', label: 'Pre-Op Labs, ECG & Blood Grouping Cleared' },
        { key: 'allergiesVerified', label: 'Patient Identity, Site & Allergies Verified' }
      ];

      AHMS.UI.openModal({
        title: `WHO Surgical Safety Pre-Op Checklist — ${s.id}`,
        icon: 'clipboard-check',
        size: 'modal-sm',
        bodyHtml: `
          <div style="font-size:13px;margin-bottom:12px;"><strong>Procedure:</strong> ${AHMS.UI.esc(s.procedureName)}</div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${items.map((it) => `
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;background:var(--surface);padding:8px 10px;border-radius:8px;border:1px solid var(--border);">
                <input type="checkbox" class="ot-cl-cb" data-key="${it.key}" ${cl[it.key] ? 'checked' : ''} />
                <span>${AHMS.UI.esc(it.label)}</span>
              </label>
            `).join('')}
          </div>
        `,
        footerHtml: `<button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button><button class="btn-ahms btn-primary-ahms" id="ot-cl-save">Save Checklist</button>`
      });

      document.getElementById('ot-cl-save')?.addEventListener('click', () => {
        const patch = {};
        document.querySelectorAll('.ot-cl-cb').forEach((cb) => { patch[cb.dataset.key] = cb.checked; });
        AHMS.Data.updateSurgeryChecklist(surgeryId, patch);
        AHMS.UI.closeModal();
        AHMS.UI.showToast('Checklist Updated', 'Pre-Op safety checklist saved.', 'success');
        if (onDone) onDone();
      });
    },

    openScheduleOTModal(onDone = null, preselectPatientId = null) {
      const patients = AHMS.Data.getPatients();
      const doctors = AHMS.Data.getDoctors().filter((d) => d.status === 'Active');
      const procs = AHMS.Data.getSettings().treatmentCategories || [];
      const today = new Date().toISOString().split('T')[0];

      AHMS.UI.openModal({
        title: 'Schedule Surgery / OT Procedure',
        icon: 'heart-handshake',
        size: 'modal-lg',
        bodyHtml: `
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label-ahms">Patient *</label>
              <select id="ot-pat" class="form-select-ahms">
                ${patients.map((p) => `<option value="${p.id}" ${p.id === preselectPatientId ? 'selected' : ''}>${AHMS.UI.esc(p.fullName)} (${p.id})</option>`).join('')}
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Lead Surgeon / Specialist *</label>
              <select id="ot-doc" class="form-select-ahms">
                ${doctors.map((d) => `<option value="${d.id}">${AHMS.UI.esc(d.name)} (${AHMS.UI.esc(d.specialization)})</option>`).join('')}
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Procedure / Surgery Name *</label>
              <input id="ot-proc" class="form-control-ahms" list="ot-proc-list" placeholder="e.g. Laparoscopic Cholecystectomy" />
              <datalist id="ot-proc-list">
                ${procs.map((pr) => `<option value="${AHMS.UI.esc(pr.name)}"></option>`).join('')}
              </datalist>
            </div>
            <div class="col-md-3">
              <label class="form-label-ahms">OT Room</label>
              <select id="ot-room" class="form-select-ahms">
                <option>OT-1 (General Surgery)</option>
                <option>OT-2 (Orthopedics)</option>
                <option>Cath Lab (OT-3)</option>
                <option>Minor OT / Day Care</option>
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label-ahms">Procedure Fee (₹)</label>
              <input type="number" id="ot-price" class="form-control-ahms" value="25000" />
            </div>
            <div class="col-md-3"><label class="form-label-ahms">Date *</label><input type="date" id="ot-date" class="form-control-ahms" value="${today}" /></div>
            <div class="col-md-3"><label class="form-label-ahms">Time *</label><input type="time" id="ot-time" class="form-control-ahms" value="10:00" /></div>
            <div class="col-md-3"><label class="form-label-ahms">Duration</label><input id="ot-dur" class="form-control-ahms" value="90 mins" /></div>
            <div class="col-md-3">
              <label class="form-label-ahms">Anesthesia</label>
              <select id="ot-anes" class="form-select-ahms">
                <option>General Anesthesia</option>
                <option>Spinal / Epidural</option>
                <option>Local + Sedation</option>
                <option>Local Anesthesia</option>
              </select>
            </div>
            <div class="col-md-6"><label class="form-label-ahms">Anesthetist</label><input id="ot-anesdoc" class="form-control-ahms" value="Dr. Sunita Verma" /></div>
            <div class="col-md-6"><label class="form-label-ahms">Pre-Op / Surgical Notes</label><input id="ot-notes" class="form-control-ahms" placeholder="Special equipment, implants, ICU reservation..." /></div>
          </div>
        `,
        footerHtml: `<button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button><button class="btn-ahms btn-primary-ahms" id="ot-save-btn">Confirm OT Schedule</button>`
      });

      document.getElementById('ot-save-btn')?.addEventListener('click', () => {
        const procedureName = document.getElementById('ot-proc').value.trim();
        if (!procedureName) {
          AHMS.UI.showToast('Procedure Required', 'Enter procedure or surgery name.', 'warning');
          return;
        }
        const saved = AHMS.Data.saveSurgery({
          patientId: document.getElementById('ot-pat').value,
          surgeonId: document.getElementById('ot-doc').value,
          procedureName,
          otRoom: document.getElementById('ot-room').value,
          procedurePrice: Number(document.getElementById('ot-price').value) || 5000,
          date: document.getElementById('ot-date').value,
          time: document.getElementById('ot-time').value,
          duration: document.getElementById('ot-dur').value.trim(),
          anesthesiaType: document.getElementById('ot-anes').value,
          anesthetist: document.getElementById('ot-anesdoc').value.trim(),
          notes: document.getElementById('ot-notes').value.trim()
        });
        AHMS.UI.closeModal();
        AHMS.UI.showToast('OT Scheduled', `${saved.id}: ${saved.procedureName} booked.`, 'success');
        if (onDone) onDone(saved);
      });
    }
  };

  AHMS.IPD = IPD;
})(window.AHMS);
