/* ==========================================================================
   ApexCare HMS — Nursing Station Module (OPD/ER Triage Vitals, IPD MAR & OT Pre-Op)
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const Nurse = {
    renderRoute(route, container) {
      switch (route) {
        case 'nurse-dashboard': this.renderDashboard(container); break;
        case 'nurse-triage': this.renderTriageQueue(container); break;
        case 'nurse-ipd': AHMS.IPD.renderWardAndBedsView(container, { isNurse: true }); break;
        case 'nurse-ot': AHMS.IPD.renderOTSchedule(container, { isNurse: true }); break;
        default: this.renderDashboard(container);
      }
    },

    renderDashboard(container) {
      const apts = AHMS.Data.getAppointments().filter((a) => !['Completed', 'Cancelled'].includes(a.status));
      const adms = AHMS.Data.getAdmissions().filter((a) => a.status === 'Admitted');
      const beds = AHMS.Data.getBeds();
      const cleaningBeds = beds.filter((b) => b.status === 'Cleaning');
      const pendingMAR = adms.flatMap((a) => (a.marTasks || []).filter((t) => t.status === 'Pending').map((t) => ({ ...t, adm: a })));
      const preOpPending = AHMS.Data.getSurgeries().filter((s) => s.status === 'Scheduled');

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Nursing Station &amp; Ward Care</h1>
            <p class="page-subtitle">Record OPD/ER triage vitals, administer IPD MAR medications, manage ward sanitization &amp; OT Pre-Op checklists</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-sage" id="nrs-open-ipd"><i data-lucide="bed-double"></i> Ward &amp; Bed Map</button>
            <button class="btn-ahms btn-primary-ahms" id="nrs-open-triage"><i data-lucide="thermometer"></i> Triage Vitals Queue (${apts.length})</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div><div class="kpi-label">OPD / ER Triage Queue</div><div class="kpi-value">${apts.length}</div><div class="kpi-sub">Active visits needing vitals</div></div>
            <div class="kpi-icon warning"><i data-lucide="thermometer"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Active IPD Patients</div><div class="kpi-value">${adms.length}</div><div class="kpi-sub">Currently under ward care</div></div>
            <div class="kpi-icon info"><i data-lucide="bed-double"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Pending MAR Doses</div><div class="kpi-value">${pendingMAR.length}</div><div class="kpi-sub">Scheduled IPD medications</div></div>
            <div class="kpi-icon purple"><i data-lucide="syringe"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Beds in Cleaning</div><div class="kpi-value">${cleaningBeds.length}</div><div class="kpi-sub">${preOpPending.length} OT Pre-Op pending</div></div>
            <div class="kpi-icon beige"><i data-lucide="sparkles"></i></div>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-lg-7">
            <div class="ahms-card">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="syringe"></i> Due IPD Medication Administration (MAR)</div>
                <button class="btn-ahms btn-sm-ahms btn-sage" id="nrs-goto-wards">All Wards</button>
              </div>
              <div class="ahms-card-body">
                ${pendingMAR.length === 0 ? `<div class="empty-state"><p>All scheduled IPD medication doses administered!</p></div>` : pendingMAR.map((item) => {
                  const pat = AHMS.Data.getPatientById(item.adm.patientId);
                  return `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:var(--surface);border:1px solid var(--border);border-radius:10px;margin-bottom:8px;flex-wrap:wrap;">
                      <div>
                        <strong>${AHMS.UI.esc(item.medicineName)}</strong> · <span class="status-badge badge-info">${AHMS.UI.esc(item.adm.bedNumber)}</span>
                        <div style="font-size:12px;color:var(--text-secondary);">Patient: ${AHMS.UI.esc(pat?.fullName)} · Dose: ${AHMS.UI.esc(item.dose)} · Due: <strong>${AHMS.UI.esc(item.scheduledTime)}</strong></div>
                      </div>
                      <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-nrs-give-mar" data-adm="${item.adm.id}" data-mid="${item.id}">
                        <i data-lucide="check"></i> Administer
                      </button>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="col-lg-5">
            <div class="ahms-card">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="sparkles"></i> Ward Bed Sanitization Queue</div>
              </div>
              <div class="ahms-card-body">
                ${cleaningBeds.length === 0 ? `<div class="empty-state"><p>No beds awaiting housekeeping.</p></div>` : cleaningBeds.map((b) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:var(--warning-bg);border:1px solid #FDE68A;border-radius:10px;margin-bottom:8px;">
                    <div>
                      <strong>${AHMS.UI.esc(b.bedNumber)}</strong>
                      <div style="font-size:12px;color:var(--text-secondary);">${AHMS.UI.esc(b.ward)}</div>
                    </div>
                    <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-nrs-clean-bed" data-bed="${b.id}">Mark Ready</button>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      container.querySelector('#nrs-open-triage')?.addEventListener('click', () => AHMS.App.navigate('nurse-triage'));
      container.querySelector('#nrs-open-ipd')?.addEventListener('click', () => AHMS.App.navigate('nurse-ipd'));
      container.querySelector('#nrs-goto-wards')?.addEventListener('click', () => AHMS.App.navigate('nurse-ipd'));
      container.querySelectorAll('.btn-nrs-give-mar').forEach((b) => b.addEventListener('click', () => {
        AHMS.Data.updateMarTaskStatus(b.dataset.adm, b.dataset.mid, 'Given');
        AHMS.UI.showToast('Medication Administered', 'MAR dose logged as Given.', 'success');
        this.renderDashboard(container);
      }));
      container.querySelectorAll('.btn-nrs-clean-bed').forEach((b) => b.addEventListener('click', () => {
        AHMS.Data.updateBedStatus(b.dataset.bed, 'Available');
        AHMS.UI.showToast('Bed Ready', 'Bed sanitized and marked Available.', 'success');
        this.renderDashboard(container);
      }));
      AHMS.UI.refreshIcons();
    },

    renderTriageQueue(container) {
      const apts = AHMS.Data.getAppointments().filter((a) => !['Completed', 'Cancelled'].includes(a.status));

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">OPD &amp; Emergency Triage Vitals</h1>
            <p class="page-subtitle">Capture vital signs, BMI, blood sugar &amp; triage priority before physician consultation</p>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="thermometer"></i> Active OPD &amp; ER Patients (${apts.length})</div>
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead><tr><th>Token / Apt</th><th>Patient</th><th>Visit Type &amp; Doctor</th><th>Triage</th><th>Latest Vitals</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${apts.length === 0 ? `<tr><td colspan="7"><div class="empty-state"><p>No active patients in triage queue.</p></div></td></tr>` : apts.map((a) => {
                  const pat = AHMS.Data.getPatientById(a.patientId);
                  const doc = AHMS.Data.getDoctorById(a.doctorId);
                  const latestV = pat?.vitalsHistory?.[0];
                  return `
                    <tr>
                      <td><strong>${AHMS.UI.esc(a.tokenNumber || a.id)}</strong><br/><small style="color:var(--text-muted);">${AHMS.UI.formatDate(a.date)} ${a.time}</small></td>
                      <td><strong>${AHMS.UI.esc(pat?.fullName || a.patientId)}</strong><br/><small style="color:var(--text-muted);">${a.patientId} · ${pat?.age}y ${pat?.gender}</small></td>
                      <td><strong>${AHMS.UI.esc(a.visitType || 'OPD')}</strong><br/><small>${AHMS.UI.esc(doc?.name || a.doctorId)}</small></td>
                      <td>${AHMS.UI.triageBadge(a.triageLevel || pat?.triageLevel)}</td>
                      <td>${AHMS.UI.renderVitalPills(latestV)}</td>
                      <td>${AHMS.UI.statusBadge(pat?.workflowStatus || a.status)}</td>
                      <td>
                        <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-rec-vitals" data-pat="${a.patientId}" data-apt="${a.id}" data-tour="btn-record-vitals">
                          <i data-lucide="activity"></i> Record Vitals
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelectorAll('.btn-rec-vitals').forEach((b) => b.addEventListener('click', () => {
        this.openVitalsTriageModal(b.dataset.pat, b.dataset.apt, () => this.renderTriageQueue(container));
      }));
      AHMS.UI.refreshIcons();
    },

    openVitalsTriageModal(patientId, appointmentId = null, onSaved = null) {
      const pat = AHMS.Data.getPatientById(patientId);
      if (!pat) return;
      const last = pat.vitalsHistory?.[0] || {};

      AHMS.UI.openModal({
        title: `Record Vitals & Triage — ${pat.fullName} (${pat.id})`,
        icon: 'thermometer',
        bodyHtml: `
          <div class="row g-3">
            <div class="col-md-12">
              <label class="form-label-ahms">Triage Acuity Level *</label>
              <select id="tv-triage" class="form-select-ahms">
                <option value="Green" ${pat.triageLevel === 'Green' ? 'selected' : ''}>Green — Standard / Non-Urgent</option>
                <option value="Yellow" ${pat.triageLevel === 'Yellow' ? 'selected' : ''}>Yellow — Urgent / Moderate Pain</option>
                <option value="Red" ${pat.triageLevel === 'Red' ? 'selected' : ''}>Red — Emergency / Immediate Care</option>
              </select>
            </div>
            <div class="col-md-4"><label class="form-label-ahms">BP (mmHg)</label><input id="tv-bp" class="form-control-ahms" value="${AHMS.UI.esc(last.bp || '')}" placeholder="120/80" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Pulse / HR (bpm)</label><input id="tv-pulse" class="form-control-ahms" value="${AHMS.UI.esc(last.pulse || '')}" placeholder="78" /></div>
            <div class="col-md-4"><label class="form-label-ahms">SpO₂ (%)</label><input id="tv-spo2" class="form-control-ahms" value="${AHMS.UI.esc(last.spo2 || '98')}" placeholder="98" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Temp (°F)</label><input id="tv-temp" class="form-control-ahms" value="${AHMS.UI.esc(last.temp || '98.6')}" placeholder="98.6" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Resp. Rate (/min)</label><input id="tv-rr" class="form-control-ahms" value="${AHMS.UI.esc(last.rr || '16')}" placeholder="16" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Blood Sugar GRBS (mg/dL)</label><input id="tv-glucose" class="form-control-ahms" value="${AHMS.UI.esc(last.glucose || '')}" placeholder="e.g. 110" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Weight (kg)</label><input type="number" id="tv-weight" class="form-control-ahms" value="${AHMS.UI.esc(last.weight || '')}" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Height (cm)</label><input type="number" id="tv-height" class="form-control-ahms" value="${AHMS.UI.esc(last.height || '')}" /></div>
            <div class="col-md-4"><label class="form-label-ahms">BMI (Auto)</label><input id="tv-bmi" class="form-control-ahms" value="${AHMS.UI.esc(last.bmi || '')}" readonly /></div>
            <div class="col-md-12"><label class="form-label-ahms">Pain Score (0 = None, 10 = Severe)</label><input type="number" min="0" max="10" id="tv-pain" class="form-control-ahms" value="${AHMS.UI.esc(last.painScore || '0')}" /></div>
          </div>
        `,
        footerHtml: `<button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button><button class="btn-ahms btn-primary-ahms" id="tv-save"><i data-lucide="save"></i> Save Triage Vitals</button>`
      });

      const calc = () => {
        const w = Number(document.getElementById('tv-weight').value);
        const h = Number(document.getElementById('tv-height').value);
        document.getElementById('tv-bmi').value = (w > 0 && h > 0) ? (w / ((h / 100) ** 2)).toFixed(1) : '';
      };
      document.getElementById('tv-weight')?.addEventListener('input', calc);
      document.getElementById('tv-height')?.addEventListener('input', calc);

      document.getElementById('tv-save')?.addEventListener('click', () => {
        AHMS.Data.recordPatientVitals(patientId, {
          bp: document.getElementById('tv-bp').value.trim(),
          pulse: document.getElementById('tv-pulse').value.trim(),
          spo2: document.getElementById('tv-spo2').value.trim(),
          temp: document.getElementById('tv-temp').value.trim(),
          rr: document.getElementById('tv-rr').value.trim(),
          glucose: document.getElementById('tv-glucose').value.trim(),
          weight: document.getElementById('tv-weight').value.trim(),
          height: document.getElementById('tv-height').value.trim(),
          bmi: document.getElementById('tv-bmi').value.trim(),
          painScore: document.getElementById('tv-pain').value.trim()
        }, document.getElementById('tv-triage').value, appointmentId);
        AHMS.UI.closeModal();
        AHMS.UI.showToast('Vitals Recorded', `Triage vitals saved for ${pat.fullName} and synced to Doctor.`, 'success');
        if (onSaved) onSaved();
      });
    }
  };

  AHMS.Nurse = Nurse;
})(window.AHMS);
