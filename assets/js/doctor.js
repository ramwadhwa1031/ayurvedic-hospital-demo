/* ==========================================================================
   PrakritiCare AHMS — Doctor Module (Queue, 8-Tab Profile, Consultation, Rx, Lab Orders)
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const Doctor = {
    activeConsultationState: null,

    getCurrentDoctorId() {
      const user = AHMS.Auth.getCurrentUser();
      return user?.doctorId || 'DOC-001';
    },

    renderRoute(route, container) {
      switch (route) {
        case 'doc-dashboard': this.renderDashboard(container); break;
        case 'doc-queue': this.renderQueue(container); break;
        case 'doc-consultations': this.renderConsultationsList(container); break;
        case 'doc-lab-reports': this.renderLabReportsReview(container); break;
        case 'doc-prescriptions': this.renderPrescriptionsList(container); break;
        case 'doc-workspace':
          if (this.activeConsultationState) {
            this.renderConsultationWorkspace(container, this.activeConsultationState);
          } else {
            this.renderQueue(container);
          }
          break;
        default: this.renderDashboard(container);
      }
    },

    /* ======================================================================
       A. DOCTOR DASHBOARD
       ====================================================================== */
    renderDashboard(container) {
      const apts = AHMS.Data.getAppointments();
      const cons = AHMS.Data.getConsultations();
      const labOrders = AHMS.Data.getLabOrders();
      const labReports = AHMS.Data.getLabReports();
      const subs = AHMS.Data.getSubstitutions().filter((s) => s.status === 'Pending Doctor Approval');
      const today = new Date().toISOString().split('T')[0];

      const todayApts = apts.filter((a) => a.date === today && a.status !== 'Cancelled');
      const waiting = apts.filter((a) => a.status === 'Sent to Doctor');
      const inProgress = apts.filter((a) => a.status === 'Consultation in Progress');
      const completed = cons.filter((c) => c.status === 'Completed');
      const urgent = apts.filter((a) => a.priority === 'Urgent' && !['Completed', 'Cancelled'].includes(a.status));
      const pendingLab = labOrders.filter((l) => l.status !== 'Report Ready');
      const followUps = apts.filter((a) => a.date > today && a.status !== 'Cancelled');

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Physician Clinical Dashboard</h1>
            <p class="page-subtitle">Manage waiting patients, Prakriti consultations, Ayurvedic prescriptions & diagnostic reviews</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-sage" id="doc-dash-labs"><i data-lucide="flask-conical"></i> Review Lab Reports (${labReports.length})</button>
            <button class="btn-ahms btn-primary-ahms" id="doc-dash-queue"><i data-lucide="clipboard-list"></i> Open Patient Queue (${waiting.length})</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div><div class="kpi-label">Today's Appointments</div><div class="kpi-value">${todayApts.length}</div><div class="kpi-sub">${followUps.length} upcoming follow-ups</div></div>
            <div class="kpi-icon sage"><i data-lucide="calendar-check"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Waiting Patients</div><div class="kpi-value">${waiting.length}</div><div class="kpi-sub">${inProgress.length} in consultation now</div></div>
            <div class="kpi-icon warning"><i data-lucide="clock"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Urgent Cases</div><div class="kpi-value" style="color:${urgent.length ? 'var(--danger-text)' : 'inherit'};">${urgent.length}</div><div class="kpi-sub">Priority attention needed</div></div>
            <div class="kpi-icon danger"><i data-lucide="alert-circle"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Completed Consults</div><div class="kpi-value">${completed.length}</div><div class="kpi-sub">Saved clinical records</div></div>
            <div class="kpi-icon info"><i data-lucide="check-circle-2"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Pending Lab Tests</div><div class="kpi-value">${pendingLab.length}</div><div class="kpi-sub">${labReports.length} reports ready</div></div>
            <div class="kpi-icon purple"><i data-lucide="flask-conical"></i></div>
          </div>
        </div>

        ${subs.length ? `
          <div class="ahms-card mb-3" style="border-left:4px solid var(--warning-text);">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="alert-triangle"></i> Pharmacy Substitution Requests Pending Approval (${subs.length})</div>
            </div>
            <div class="ahms-card-body">
              ${subs.map((s) => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid var(--border);flex-wrap:wrap;">
                  <div>
                    <strong>${AHMS.UI.esc(s.originalMedicine)} → ${AHMS.UI.esc(s.proposedMedicine)}</strong>
                    <div style="font-size:12.5px;color:var(--text-secondary);">Rx: ${s.prescriptionId} | Reason: ${AHMS.UI.esc(s.reason)}</div>
                  </div>
                  <div style="display:flex;gap:6px;">
                    <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-sub-approve" data-id="${s.id}">Approve</button>
                    <button class="btn-ahms btn-sm-ahms btn-danger-ahms btn-sub-reject" data-id="${s.id}">Reject</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div class="row g-3">
          <div class="col-lg-7">
            <div class="ahms-card">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="users"></i> Waiting Queue (Sent by Reception)</div>
                <button class="btn-ahms btn-sm-ahms btn-sage" id="doc-view-full-q">View All</button>
              </div>
              <div class="ahms-card-body">
                ${waiting.length + inProgress.length === 0 ? `
                  <div class="empty-state">
                    <i data-lucide="check-circle-2"></i>
                    <h5>No patients currently waiting</h5>
                    <p>When Reception clicks "Send to Doctor", patients appear here immediately.</p>
                  </div>
                ` : [...waiting, ...inProgress].map((a) => {
                  const p = AHMS.Data.getPatientById(a.patientId);
                  return `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px;background:var(--surface);border:1px solid var(--border);border-radius:10px;margin-bottom:10px;flex-wrap:wrap;">
                      <div class="patient-chip">
                        <div class="patient-avatar">${AHMS.UI.initials(p?.fullName || 'P')}</div>
                        <div>
                          <strong>${AHMS.UI.esc(p?.fullName || a.patientId)}</strong> ${AHMS.UI.priorityBadge(a.priority)}
                          <div style="font-size:12px;color:var(--text-secondary);">${p?.id} · ${p?.age}y ${p?.gender} · Waiting: ${AHMS.UI.waitingDuration(a.sentToDoctorAt)}</div>
                          <div style="font-size:12px;color:var(--text-muted);">${AHMS.UI.esc(a.reason)}</div>
                        </div>
                      </div>
                      <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-start-con" data-apt="${a.id}" data-pat="${a.patientId}">
                        <i data-lucide="stethoscope"></i> ${a.status === 'Consultation in Progress' ? 'Resume Consultation' : 'Start Consultation'}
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
                <div class="ahms-card-title"><i data-lucide="file-check-2"></i> Latest Published Lab Reports</div>
              </div>
              <div class="ahms-card-body">
                ${labReports.length === 0 ? '<div class="empty-state"><p>No lab reports yet.</p></div>' : labReports.slice(0, 5).map((r) => {
                  const p = AHMS.Data.getPatientById(r.patientId);
                  const abnormal = (r.parameters || []).some((x) => x.flag !== 'Normal');
                  return `
                    <div style="padding:10px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;">
                      <div>
                        <strong style="font-size:13.5px;">${AHMS.UI.esc(r.testName)}</strong> ${abnormal ? '<span class="status-badge badge-danger">Abnormal Flag</span>' : ''}
                        <div style="font-size:12px;color:var(--text-secondary);">${AHMS.UI.esc(p?.fullName || r.patientId)} · ${AHMS.UI.formatDate(r.reportDate)}</div>
                      </div>
                      <button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-doc-open-rep" data-id="${r.id}">Review</button>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      container.querySelector('#doc-dash-queue')?.addEventListener('click', () => AHMS.App.navigate('doc-queue'));
      container.querySelector('#doc-view-full-q')?.addEventListener('click', () => AHMS.App.navigate('doc-queue'));
      container.querySelector('#doc-dash-labs')?.addEventListener('click', () => AHMS.App.navigate('doc-lab-reports'));
      container.querySelectorAll('.btn-start-con').forEach((b) => b.addEventListener('click', () => this.openConsultation(b.dataset.apt, b.dataset.pat)));
      container.querySelectorAll('.btn-doc-open-rep').forEach((b) => b.addEventListener('click', () => this.openReportReviewModal(b.dataset.id, () => this.renderDashboard(container))));
      container.querySelectorAll('.btn-sub-approve').forEach((b) => b.addEventListener('click', () => {
        AHMS.Data.resolveSubstitutionRequest(b.dataset.id, 'Approved');
        AHMS.UI.showToast('Substitution Approved', 'Pharmacist has been notified.', 'success');
        this.renderDashboard(container);
      }));
      container.querySelectorAll('.btn-sub-reject').forEach((b) => b.addEventListener('click', () => {
        AHMS.Data.resolveSubstitutionRequest(b.dataset.id, 'Rejected');
        AHMS.UI.showToast('Substitution Rejected', 'Pharmacist has been notified.', 'warning');
        this.renderDashboard(container);
      }));
      AHMS.UI.refreshIcons();
    },

    /* ======================================================================
       B. PATIENT QUEUE
       ====================================================================== */
    renderQueue(container) {
      const apts = AHMS.Data.getAppointments();
      const cons = AHMS.Data.getConsultations();
      const activeQueue = apts.filter((a) => ['Sent to Doctor', 'Consultation in Progress'].includes(a.status));
      const scheduled = apts.filter((a) => a.status === 'Waiting for Consultation');

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Doctor Patient Queue</h1>
            <p class="page-subtitle">Patients sent by Reception ready for clinical evaluation & Ayurvedic consultation</p>
          </div>
        </div>

        <div class="ahms-card mb-4">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="user-check"></i> Waiting & Active Consultations (${activeQueue.length})</div>
          </div>
          <div class="ahms-card-body">
            ${activeQueue.length === 0 ? `
              <div class="empty-state">
                <i data-lucide="clipboard-list"></i>
                <h5>Queue is Clear</h5>
                <p>Switch to Receptionist to register a patient or click "Send to Doctor" on an appointment.</p>
              </div>
            ` : `
              <div class="queue-grid">
                ${activeQueue.map((a, idx) => {
                  const p = AHMS.Data.getPatientById(a.patientId);
                  const prevVisits = cons.filter((c) => c.patientId === a.patientId).length;
                  return `
                    <div class="queue-card ${a.priority === 'Urgent' ? 'urgent' : ''}" data-tour="${idx === 0 ? 'doctor-queue-card' : ''}">
                      <div class="queue-card-top">
                        <div class="patient-chip">
                          <div class="patient-avatar">${AHMS.UI.initials(p?.fullName || 'P')}</div>
                          <div>
                            <strong style="font-size:15px;">${AHMS.UI.esc(p?.fullName || a.patientId)}</strong>
                            <div style="font-size:12px;color:var(--text-muted);">${p?.id} · ${p?.age} yrs / ${AHMS.UI.esc(p?.gender)}</div>
                          </div>
                        </div>
                        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
                          ${AHMS.UI.priorityBadge(a.priority)}
                          <span class="status-badge ${prevVisits > 0 ? 'badge-sage' : 'badge-beige'}">${prevVisits > 0 ? `Returning (${prevVisits} visits)` : 'First Visit'}</span>
                        </div>
                      </div>

                      <div class="queue-meta-grid">
                        <div class="queue-meta-item"><span>Appointment Time</span><strong>${AHMS.UI.formatDate(a.date)} · ${AHMS.UI.esc(a.time)}</strong></div>
                        <div class="queue-meta-item"><span>Waiting Duration</span><strong>${AHMS.UI.waitingDuration(a.sentToDoctorAt)}</strong></div>
                        <div class="queue-meta-item" style="grid-column:1 / -1;"><span>Reason for Visit</span><strong>${AHMS.UI.esc(a.reason)}</strong></div>
                      </div>

                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        ${AHMS.UI.statusBadge(a.status)}
                        <button class="btn-ahms btn-primary-ahms btn-start-con" data-apt="${a.id}" data-pat="${a.patientId}" data-tour="${idx === 0 ? 'btn-start-consultation' : ''}">
                          <i data-lucide="stethoscope"></i> ${a.status === 'Consultation in Progress' ? 'Resume Consultation' : 'Start Consultation'}
                        </button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>

        ${scheduled.length ? `
          <div class="ahms-card">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="calendar"></i> Upcoming / Scheduled Appointments (${scheduled.length})</div>
            </div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>Patient</th><th>Date & Time</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  ${scheduled.map((a) => {
                    const p = AHMS.Data.getPatientById(a.patientId);
                    return `
                      <tr>
                        <td><strong>${AHMS.UI.esc(p?.fullName || a.patientId)}</strong> (${a.patientId})</td>
                        <td>${AHMS.UI.formatDate(a.date)} ${a.time}</td>
                        <td>${AHMS.UI.esc(a.reason)}</td>
                        <td>${AHMS.UI.statusBadge(a.status)}</td>
                        <td><button class="btn-ahms btn-sm-ahms btn-sage btn-start-con" data-apt="${a.id}" data-pat="${a.patientId}">Open Consultation</button></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}
      `;

      container.querySelectorAll('.btn-start-con').forEach((b) => b.addEventListener('click', () => this.openConsultation(b.dataset.apt, b.dataset.pat)));
      AHMS.UI.refreshIcons();
    },

    openConsultation(appointmentId, patientId) {
      if (appointmentId) {
        AHMS.Data.startConsultation(appointmentId);
      }
      // Check if draft consultation already exists for this appointment
      const existingDraft = AHMS.Data.getConsultations().find(
        (c) => c.appointmentId === appointmentId && c.status === 'Draft'
      );
      this.activeConsultationState = {
        appointmentId,
        patientId,
        consultationId: existingDraft ? existingDraft.id : null,
        draft: existingDraft || null,
        rxItems: [],
        labItems: [],
        activeProfileTab: 'overview'
      };
      AHMS.App.navigate('doc-workspace');
    },

    /* ======================================================================
       C, D, E, F, G. 8-TAB PATIENT PROFILE + AYURVEDIC CONSULTATION WORKSPACE
       ====================================================================== */
    renderConsultationWorkspace(container, state) {
      const prof = AHMS.Data.getPatientFullProfile(state.patientId);
      if (!prof) {
        this.renderQueue(container);
        return;
      }
      const p = prof.patient;
      const d = state.draft || {};
      const vitals = d.vitals || {};
      const meds = AHMS.Data.getMedicinesWithStock();
      const labCatalog = AHMS.Data.getSettings().labTestCatalog || [];
      const depts = AHMS.Data.getSettings().departments || [];

      container.innerHTML = `
        <div class="page-header">
          <div>
            <button class="btn-ahms btn-sm-ahms btn-outline-ahms mb-2" id="ws-back-queue"><i data-lucide="arrow-left"></i> Back to Queue</button>
            <h1 class="page-title">Clinical Consultation — ${AHMS.UI.esc(p.fullName)}</h1>
            <p class="page-subtitle">${p.id} · ${p.age} yrs / ${AHMS.UI.esc(p.gender)} · Blood Group: ${AHMS.UI.esc(p.bloodGroup || 'N/A')} · Allergies: <strong style="color:var(--danger-text);">${AHMS.UI.esc(p.allergies || 'None')}</strong></p>
          </div>
          <div class="page-actions">
            ${AHMS.UI.statusBadge(p.workflowStatus)}
          </div>
        </div>

        <!-- 8-TAB COMPREHENSIVE PATIENT PROFILE -->
        <div class="ahms-card mb-4" data-tour="doc-patient-history">
          <div class="ahms-card-header" style="padding-bottom:0;border-bottom:none;">
            <div class="ahms-card-title"><i data-lucide="folder-heart"></i> Comprehensive Patient Medical Profile</div>
          </div>
          <div style="padding:0 20px;">
            <div class="ahms-tabs" id="doc-profile-tabs" style="margin-bottom:0;">
              <button class="ahms-tab-btn active" data-tab="overview">1. Overview</button>
              <button class="ahms-tab-btn" data-tab="history">2. Medical History</button>
              <button class="ahms-tab-btn" data-tab="consults">3. Previous Consultations (${prof.consultations.length})</button>
              <button class="ahms-tab-btn" data-tab="prescriptions">4. Previous Prescriptions (${prof.prescriptions.length})</button>
              <button class="ahms-tab-btn" data-tab="labs">5. Lab Reports (${prof.labReports.length})</button>
              <button class="ahms-tab-btn" data-tab="allergies">6. Allergies</button>
              <button class="ahms-tab-btn" data-tab="medications">7. Current Medications</button>
              <button class="ahms-tab-btn" data-tab="billing">8. Billing History (${prof.invoices.length})</button>
            </div>
          </div>
          <div class="ahms-card-body" id="doc-profile-tab-content" style="max-height:310px;overflow-y:auto;"></div>
        </div>

        <!-- AYURVEDIC CONSULTATION FORM -->
        <div class="ahms-card mb-4" data-tour="doc-consultation-form">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="stethoscope"></i> Ayurvedic Clinical Evaluation & Consultation Form</div>
            <span class="dosha-chip">Prakriti · Vikriti · Agni · Ama</span>
          </div>
          <div class="ahms-card-body">
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label-ahms">Chief Complaint <span class="req">*</span></label>
                <input type="text" id="cf-complaint" class="form-control-ahms" value="${AHMS.UI.esc(d.chiefComplaint || '')}" placeholder="Primary reason patient presented today..." />
              </div>
              <div class="col-md-3">
                <label class="form-label-ahms">Duration of Symptoms</label>
                <input type="text" id="cf-duration" class="form-control-ahms" value="${AHMS.UI.esc(d.symptomDuration || '')}" placeholder="e.g. 5 days / 2 weeks" />
              </div>
              <div class="col-md-3">
                <label class="form-label-ahms">Diagnosis <span class="req">*</span></label>
                <input type="text" id="cf-diagnosis" class="form-control-ahms" value="${AHMS.UI.esc(d.diagnosis || '')}" placeholder="e.g. Ardhavabhedaka / Amlapitta" />
              </div>

              <div class="col-md-6">
                <label class="form-label-ahms">Detailed Symptoms</label>
                <textarea id="cf-symptoms" class="form-textarea-ahms" placeholder="Associated symptoms, triggers, aggravating factors...">${AHMS.UI.esc(d.symptoms || '')}</textarea>
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Medical Observations (Nadi / Jihwa / Examination)</label>
                <textarea id="cf-observations" class="form-textarea-ahms" placeholder="Pulse examination, tongue coating, clinical findings...">${AHMS.UI.esc(d.observations || '')}</textarea>
              </div>

              <!-- Ayurvedic Assessment Section -->
              <div class="col-12">
                <div style="background:var(--beige-50);border:1px solid var(--beige-200);border-radius:10px;padding:14px;">
                  <div style="font-weight:700;font-size:13px;color:var(--forest-800);margin-bottom:10px;">Ayurvedic Dosha & Physiological Assessment</div>
                  <div class="row g-3">
                    <div class="col-md-3">
                      <label class="form-label-ahms">Prakriti (Constitution)</label>
                      <select id="cf-prakriti" class="form-select-ahms">
                        ${['Vata', 'Pitta', 'Kapha', 'Vata-Pitta', 'Pitta-Kapha', 'Kapha-Vata', 'Tridosha'].map((v) => `<option value="${v}" ${d.prakriti === v ? 'selected' : ''}>${v}</option>`).join('')}
                      </select>
                    </div>
                    <div class="col-md-3">
                      <label class="form-label-ahms">Vikriti (Imbalance)</label>
                      <input type="text" id="cf-vikriti" class="form-control-ahms" value="${AHMS.UI.esc(d.vikriti || '')}" placeholder="e.g. Pitta Vriddhi" />
                    </div>
                    <div class="col-md-3">
                      <label class="form-label-ahms">Agni Assessment</label>
                      <select id="cf-agni" class="form-select-ahms">
                        ${['Samagni (Balanced)', 'Vishamagni (Irregular)', 'Tikshnagni (Sharp)', 'Mandagni (Sluggish)'].map((v) => `<option value="${v}" ${d.agni === v ? 'selected' : ''}>${v}</option>`).join('')}
                      </select>
                    </div>
                    <div class="col-md-3">
                      <label class="form-label-ahms">Ama Assessment</label>
                      <select id="cf-ama" class="form-select-ahms">
                        ${['Nirama (No Ama)', 'Mild Ama (Sama)', 'Moderate Ama', 'Severe Ama'].map((v) => `<option value="${v}" ${d.ama === v ? 'selected' : ''}>${v}</option>`).join('')}
                      </select>
                    </div>
                    <div class="col-md-4">
                      <label class="form-label-ahms">Sleep Pattern</label>
                      <input type="text" id="cf-sleep" class="form-control-ahms" value="${AHMS.UI.esc(d.sleepPattern || '')}" placeholder="e.g. Sound 7 hrs / Disturbed" />
                    </div>
                    <div class="col-md-4">
                      <label class="form-label-ahms">Appetite</label>
                      <input type="text" id="cf-appetite" class="form-control-ahms" value="${AHMS.UI.esc(d.appetite || '')}" placeholder="e.g. Normal / Reduced / Acidic" />
                    </div>
                    <div class="col-md-4">
                      <label class="form-label-ahms">Bowel Habits</label>
                      <input type="text" id="cf-bowel" class="form-control-ahms" value="${AHMS.UI.esc(d.bowelHabits || '')}" placeholder="e.g. Regular / Constipated" />
                    </div>
                  </div>
                </div>
              </div>

              <!-- Optional Vitals with Auto BMI -->
              <div class="col-12">
                <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px;">
                  <div style="font-weight:700;font-size:13px;color:var(--forest-800);margin-bottom:10px;">Vitals (Optional)</div>
                  <div class="row g-2">
                    <div class="col-md-2 col-6"><label class="form-label-ahms">BP (mmHg)</label><input id="vt-bp" class="form-control-ahms" value="${AHMS.UI.esc(vitals.bp || '')}" placeholder="120/80" /></div>
                    <div class="col-md-2 col-6"><label class="form-label-ahms">Pulse (bpm)</label><input id="vt-pulse" class="form-control-ahms" value="${AHMS.UI.esc(vitals.pulse || '')}" placeholder="74" /></div>
                    <div class="col-md-2 col-6"><label class="form-label-ahms">Temp (°F)</label><input id="vt-temp" class="form-control-ahms" value="${AHMS.UI.esc(vitals.temp || '')}" placeholder="98.6" /></div>
                    <div class="col-md-2 col-6"><label class="form-label-ahms">Weight (kg)</label><input type="number" id="vt-weight" class="form-control-ahms" value="${AHMS.UI.esc(vitals.weight || '')}" placeholder="70" /></div>
                    <div class="col-md-2 col-6"><label class="form-label-ahms">Height (cm)</label><input type="number" id="vt-height" class="form-control-ahms" value="${AHMS.UI.esc(vitals.height || '')}" placeholder="170" /></div>
                    <div class="col-md-2 col-6"><label class="form-label-ahms">BMI (Auto)</label><input id="vt-bmi" class="form-control-ahms" value="${AHMS.UI.esc(vitals.bmi || '')}" readonly placeholder="Auto" /></div>
                  </div>
                </div>
              </div>

              <div class="col-md-6">
                <label class="form-label-ahms">Dietary Recommendations (Pathya / Apathya)</label>
                <textarea id="cf-diet" class="form-textarea-ahms" placeholder="Warm cooked food, avoid spicy/fermented items...">${AHMS.UI.esc(d.dietaryRecs || '')}</textarea>
              </div>
              <div class="col-md-6">
                <label class="form-label-ahms">Lifestyle Recommendations (Vihara / Yoga)</label>
                <textarea id="cf-lifestyle" class="form-textarea-ahms" placeholder="Pranayama, sleep hygiene, daily routine...">${AHMS.UI.esc(d.lifestyleRecs || '')}</textarea>
              </div>

              <div class="col-md-6">
                <label class="form-label-ahms">Treatment Plan</label>
                <input type="text" id="cf-plan" class="form-control-ahms" value="${AHMS.UI.esc(d.treatmentPlan || '')}" placeholder="e.g. Oral herbs + Shirodhara 5 sessions" />
              </div>
              <div class="col-md-3">
                <label class="form-label-ahms">Follow-up Date</label>
                <input type="date" id="cf-followup" class="form-control-ahms" value="${AHMS.UI.esc(d.followUpDate || '')}" />
              </div>
              <div class="col-md-3">
                <label class="form-label-ahms">Refer to Department</label>
                <select id="cf-refer" class="form-select-ahms">
                  <option value="">No Referral</option>
                  ${depts.map((dp) => `<option value="${AHMS.UI.esc(dp.name)}" ${d.referredDepartment === dp.name ? 'selected' : ''}>${AHMS.UI.esc(dp.name)}</option>`).join('')}
                </select>
              </div>
              <div class="col-12">
                <label class="form-label-ahms">Doctor Private / Clinical Notes</label>
                <textarea id="cf-notes" class="form-textarea-ahms" placeholder="Additional observations for next visit...">${AHMS.UI.esc(d.notes || '')}</textarea>
              </div>
            </div>
          </div>
        </div>

        <!-- E. MEDICINE PRESCRIPTION BUILDER -->
        <div class="ahms-card mb-4" data-tour="doc-prescription-section">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="pill"></i> Ayurvedic Medicine Prescription (Auto-Sends to Pharmacy)</div>
            <button type="button" class="btn-ahms btn-sm-ahms btn-sage" id="btn-add-rx-row"><i data-lucide="plus"></i> Add Medicine</button>
          </div>
          <div class="ahms-card-body">
            <div class="row g-2 align-items-end mb-3" style="background:var(--surface);padding:12px;border-radius:10px;border:1px solid var(--border);">
              <div class="col-md-3">
                <label class="form-label-ahms">Medicine (Catalogue)</label>
                <select id="rx-med-select" class="form-select-ahms">
                  ${meds.map((m) => `<option value="${m.id}">${AHMS.UI.esc(m.name)} (Stock: ${m.stockQty} · ₹${m.sellingPrice})</option>`).join('')}
                </select>
              </div>
              <div class="col-md-2"><label class="form-label-ahms">Dosage</label><input id="rx-dosage" class="form-control-ahms" value="1 tsp / 1 tab" /></div>
              <div class="col-md-2">
                <label class="form-label-ahms">Frequency</label>
                <select id="rx-freq" class="form-select-ahms">
                  <option>Twice daily (BD)</option>
                  <option>Once daily (OD)</option>
                  <option>Thrice daily (TDS)</option>
                  <option>Once at night (HS)</option>
                  <option>SOS</option>
                </select>
              </div>
              <div class="col-md-2">
                <label class="form-label-ahms">Timing</label>
                <select id="rx-timing" class="form-select-ahms">
                  <option>After Food</option>
                  <option>Before Food</option>
                  <option>Empty Stomach</option>
                  <option>Bedtime</option>
                </select>
              </div>
              <div class="col-md-1"><label class="form-label-ahms">Duration</label><input id="rx-duration" class="form-control-ahms" value="15 days" /></div>
              <div class="col-md-1"><label class="form-label-ahms">Qty</label><input type="number" min="1" id="rx-qty" class="form-control-ahms" value="1" /></div>
              <div class="col-md-1"><button type="button" class="btn-ahms btn-primary-ahms w-100" id="btn-push-rx" title="Add to Prescription">+</button></div>
              <div class="col-12 mt-2"><input id="rx-instr" class="form-control-ahms" placeholder="Instructions (e.g. Take with lukewarm water or honey)" value="With lukewarm water" /></div>
            </div>

            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>Medicine</th><th>Category</th><th>Dosage</th><th>Frequency</th><th>Timing</th><th>Duration</th><th>Qty</th><th>Instructions</th><th></th></tr></thead>
                <tbody id="rx-builder-tbody"></tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- F. LAB TEST RECOMMENDATIONS -->
        <div class="ahms-card mb-4" data-tour="doc-lab-section">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="flask-conical"></i> Recommend Laboratory Tests (Auto-Sends to Lab Queue)</div>
          </div>
          <div class="ahms-card-body">
            <div class="row g-2 align-items-end mb-3" style="background:var(--surface);padding:12px;border-radius:10px;border:1px solid var(--border);">
              <div class="col-md-4">
                <label class="form-label-ahms">Select Laboratory Test</label>
                <select id="lab-test-select" class="form-select-ahms">
                  ${labCatalog.map((t) => `<option value="${t.id}">${AHMS.UI.esc(t.name)} (${t.code} · ₹${t.price})</option>`).join('')}
                </select>
              </div>
              <div class="col-md-3"><label class="form-label-ahms">Clinical Reason</label><input id="lab-reason" class="form-control-ahms" placeholder="e.g. Rule out anemia / liver profile" /></div>
              <div class="col-md-2">
                <label class="form-label-ahms">Priority</label>
                <select id="lab-priority" class="form-select-ahms">
                  <option>Normal</option>
                  <option>High</option>
                  <option>Urgent</option>
                </select>
              </div>
              <div class="col-md-2"><label class="form-label-ahms">Instructions</label><input id="lab-instr" class="form-control-ahms" placeholder="e.g. Fasting 8 hrs" /></div>
              <div class="col-md-1"><button type="button" class="btn-ahms btn-primary-ahms w-100" id="btn-push-lab" title="Add Lab Test">+</button></div>
            </div>

            <div id="lab-builder-list"></div>
          </div>
        </div>

        <!-- G. COMPLETION ACTIONS -->
        <div class="ahms-card" style="position:sticky;bottom:10px;z-index:20;border:2px solid var(--forest-600);" data-tour="doc-complete-bar">
          <div class="ahms-card-body" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
            <div style="font-size:13px;color:var(--text-secondary);">
              <strong style="color:var(--forest-800);">Ready to finalize?</strong>
              Prescriptions auto-sync to Pharmacy & Lab Tests auto-sync to Diagnostics.
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="button" class="btn-ahms btn-outline-ahms" id="btn-save-draft"><i data-lucide="file-edit"></i> Save as Draft</button>
              <button type="button" class="btn-ahms btn-primary-ahms" id="btn-complete-consultation"><i data-lucide="check-circle-2"></i> Complete Consultation & Dispatch Orders</button>
            </div>
          </div>
        </div>
      `;

      // Render 8-Tab Profile Content
      const renderProfileTab = (tabKey) => {
        const box = container.querySelector('#doc-profile-tab-content');
        if (tabKey === 'overview') {
          box.innerHTML = `
            <div class="row g-3" style="font-size:13.5px;">
              <div class="col-md-4"><strong>Full Name:</strong> ${AHMS.UI.esc(p.fullName)}<br/><strong>Patient ID:</strong> ${p.id}</div>
              <div class="col-md-4"><strong>Age / Gender:</strong> ${p.age} yrs / ${AHMS.UI.esc(p.gender)}<br/><strong>Blood Group:</strong> ${AHMS.UI.esc(p.bloodGroup || 'N/A')}</div>
              <div class="col-md-4"><strong>Mobile:</strong> ${AHMS.UI.esc(p.mobile)}<br/><strong>Emergency:</strong> ${AHMS.UI.esc(p.emergencyContact || '—')}</div>
              <div class="col-12"><strong>Workflow Stage:</strong> ${AHMS.UI.renderWorkflowStepper(p.workflowStatus)}</div>
              <div class="col-12">${AHMS.UI.buildPatientTimelineHtml(p.id)}</div>
            </div>
          `;
        } else if (tabKey === 'history') {
          box.innerHTML = `
            <div class="row g-3">
              <div class="col-md-6"><div class="ahms-card"><div class="ahms-card-body"><strong>Existing Medical Conditions</strong><p style="margin:6px 0 0;color:var(--text-secondary);">${AHMS.UI.esc(p.conditions || 'None reported')}</p></div></div></div>
              <div class="col-md-6"><div class="ahms-card"><div class="ahms-card-body"><strong>Previous Medical & Surgical History</strong><p style="margin:6px 0 0;color:var(--text-secondary);">${AHMS.UI.esc(p.medicalHistory || 'None reported')}</p></div></div></div>
            </div>
          `;
        } else if (tabKey === 'consults') {
          box.innerHTML = prof.consultations.length === 0 ? '<p style="color:var(--text-muted);">No previous consultations recorded.</p>' : prof.consultations.map((c) => `
            <div class="timeline-card mb-2">
              <div style="display:flex;justify-content:space-between;"><strong>${AHMS.UI.esc(c.diagnosis || 'Draft')}</strong><small>${AHMS.UI.formatDate(c.date)} · ${AHMS.UI.esc(AHMS.Data.getDoctorById(c.doctorId)?.name || '')}</small></div>
              <div style="font-size:12.5px;color:var(--text-secondary);margin-top:4px;">Complaint: ${AHMS.UI.esc(c.chiefComplaint)} | Prakriti: ${AHMS.UI.esc(c.prakriti)} | Agni: ${AHMS.UI.esc(c.agni)}</div>
              ${c.treatmentPlan ? `<div style="font-size:12.5px;margin-top:3px;"><strong>Plan:</strong> ${AHMS.UI.esc(c.treatmentPlan)}</div>` : ''}
            </div>
          `).join('');
        } else if (tabKey === 'prescriptions') {
          box.innerHTML = prof.prescriptions.length === 0 ? '<p style="color:var(--text-muted);">No previous prescriptions.</p>' : prof.prescriptions.map((r) => `
            <div class="timeline-card mb-2">
              <div style="display:flex;justify-content:space-between;align-items:center;"><strong>${r.id} (${AHMS.UI.formatDate(r.date)})</strong><div>${AHMS.UI.statusBadge(r.status)} <button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printPrescription('${r.id}')">Print</button></div></div>
              <ul style="margin:6px 0 0;padding-left:18px;font-size:12.5px;">
                ${r.items.map((it) => `<li><strong>${AHMS.UI.esc(it.medicineName)}</strong> — ${AHMS.UI.esc(it.dosage)}, ${AHMS.UI.esc(it.frequency)} (${AHMS.UI.esc(it.timing || 'After Food')})</li>`).join('')}
              </ul>
            </div>
          `).join('');
        } else if (tabKey === 'labs') {
          box.innerHTML = prof.labReports.length === 0 && prof.labOrders.length === 0 ? '<p style="color:var(--text-muted);">No lab orders or reports yet.</p>' : `
            ${prof.labReports.map((rep) => `
              <div class="timeline-card mb-2">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong>${AHMS.UI.esc(rep.testName)} (${rep.id})</strong>
                  <div style="display:flex;gap:6px;">
                    <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-ws-review-rep" data-id="${rep.id}">Inspect & Add Note</button>
                    <button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printLabReport('${rep.id}')">Print</button>
                  </div>
                </div>
                <div style="font-size:12.5px;color:var(--text-secondary);margin-top:4px;">${AHMS.UI.esc(rep.observations)}</div>
                ${rep.doctorFollowUpNote ? `<div style="font-size:12px;color:var(--forest-800);margin-top:4px;"><strong>Doctor Review:</strong> ${AHMS.UI.esc(rep.doctorFollowUpNote)}</div>` : ''}
              </div>
            `).join('')}
            ${prof.labOrders.filter((o) => o.status !== 'Report Ready').map((o) => `
              <div class="timeline-card mb-2"><strong>${AHMS.UI.esc(o.testName)}</strong> (${o.id}) — ${AHMS.UI.statusBadge(o.status)}</div>
            `).join('')}
          `;
          box.querySelectorAll('.btn-ws-review-rep').forEach((b) => b.addEventListener('click', () => this.openReportReviewModal(b.dataset.id, () => renderProfileTab('labs'))));
        } else if (tabKey === 'allergies') {
          box.innerHTML = `<div class="form-warning" style="margin:0;background:var(--danger-bg);color:var(--danger-text);border-color:#F5C6C2;"><i data-lucide="alert-triangle"></i> <strong>Known Allergies:</strong> ${AHMS.UI.esc(p.allergies || 'No known allergies recorded.')}</div>`;
        } else if (tabKey === 'medications') {
          box.innerHTML = `<div class="timeline-card"><strong>Current / Active Medications:</strong><p style="margin:6px 0 0;color:var(--text-secondary);">${AHMS.UI.esc(p.currentMedications || 'None reported')}</p></div>`;
        } else {
          box.innerHTML = prof.invoices.length === 0 ? '<p style="color:var(--text-muted);">No billing history yet.</p>' : `
            <table class="ahms-table">
              <thead><tr><th>Invoice</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead>
              <tbody>
                ${prof.invoices.map((i) => `<tr><td><strong>${i.id}</strong></td><td>${AHMS.UI.formatDate(i.date)}</td><td>${AHMS.UI.formatCurrency(i.total)}</td><td>${AHMS.UI.formatCurrency(i.paidAmount)}</td><td>${AHMS.UI.formatCurrency(i.balanceAmount)}</td><td>${AHMS.UI.statusBadge(i.status)}</td></tr>`).join('')}
              </tbody>
            </table>
          `;
        }
        AHMS.UI.refreshIcons();
      };

      renderProfileTab('overview');
      container.querySelectorAll('#doc-profile-tabs .ahms-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          container.querySelectorAll('#doc-profile-tabs .ahms-tab-btn').forEach((x) => x.classList.remove('active'));
          btn.classList.add('active');
          renderProfileTab(btn.dataset.tab);
        });
      });

      // Auto BMI Calculator
      const calcBMI = () => {
        const w = Number(document.getElementById('vt-weight').value);
        const h = Number(document.getElementById('vt-height').value);
        if (w > 0 && h > 0) {
          const hm = h / 100;
          document.getElementById('vt-bmi').value = (w / (hm * hm)).toFixed(1);
        } else {
          document.getElementById('vt-bmi').value = '';
        }
      };
      document.getElementById('vt-weight')?.addEventListener('input', calcBMI);
      document.getElementById('vt-height')?.addEventListener('input', calcBMI);

      // Rx Builder
      const renderRxTable = () => {
        const tbody = container.querySelector('#rx-builder-tbody');
        if (!state.rxItems.length) {
          tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:16px;">No medicines added yet. Select from the Ayurvedic catalogue above and click "+".</td></tr>`;
          return;
        }
        tbody.innerHTML = state.rxItems.map((it, idx) => `
          <tr>
            <td><strong>${AHMS.UI.esc(it.medicineName)}</strong></td>
            <td><small>${AHMS.UI.esc(it.category)}</small></td>
            <td>${AHMS.UI.esc(it.dosage)}</td>
            <td>${AHMS.UI.esc(it.frequency)}</td>
            <td>${AHMS.UI.esc(it.timing)}</td>
            <td>${AHMS.UI.esc(it.duration)}</td>
            <td><strong>${it.quantity}</strong></td>
            <td><small>${AHMS.UI.esc(it.instructions)}</small></td>
            <td><button type="button" class="icon-btn btn-rm-rx" data-idx="${idx}" style="color:var(--danger-text);"><i data-lucide="trash-2"></i></button></td>
          </tr>
        `).join('');
        tbody.querySelectorAll('.btn-rm-rx').forEach((b) => b.addEventListener('click', () => {
          state.rxItems.splice(Number(b.dataset.idx), 1);
          renderRxTable();
        }));
        AHMS.UI.refreshIcons();
      };

      const addRxItem = () => {
        const medId = document.getElementById('rx-med-select').value;
        const med = meds.find((m) => m.id === medId);
        if (!med) return;
        state.rxItems.push({
          medicineId: med.id,
          medicineName: med.name,
          category: med.category,
          dosage: document.getElementById('rx-dosage').value.trim() || '1 dose',
          frequency: document.getElementById('rx-freq').value,
          timing: document.getElementById('rx-timing').value,
          duration: document.getElementById('rx-duration').value.trim() || '14 days',
          quantity: Math.max(1, Number(document.getElementById('rx-qty').value) || 1),
          unitPrice: med.sellingPrice,
          instructions: document.getElementById('rx-instr').value.trim(),
          available: true
        });
        renderRxTable();
        AHMS.UI.showToast('Medicine Added', `${med.name} added to prescription.`, 'info');
      };
      renderRxTable();
      container.querySelector('#btn-push-rx')?.addEventListener('click', addRxItem);
      container.querySelector('#btn-add-rx-row')?.addEventListener('click', addRxItem);

      // Lab Builder
      const renderLabList = () => {
        const box = container.querySelector('#lab-builder-list');
        if (!state.labItems.length) {
          box.innerHTML = `<div style="text-align:center;color:var(--text-muted);font-size:13px;padding:10px;">No lab tests recommended yet. Choose CBC, LFT, etc. above and click "+".</div>`;
          return;
        }
        box.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${state.labItems.map((l, idx) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;background:var(--sage-50);border:1px solid var(--sage-200);border-radius:9px;">
                <div>
                  <strong>${AHMS.UI.esc(l.testName)}</strong> ${AHMS.UI.priorityBadge(l.priority)}
                  <div style="font-size:12px;color:var(--text-secondary);">Reason: ${AHMS.UI.esc(l.clinicalReason || 'Clinical evaluation')} · Instructions: ${AHMS.UI.esc(l.instructions || 'Standard')}</div>
                </div>
                <button type="button" class="icon-btn btn-rm-lab" data-idx="${idx}" style="color:var(--danger-text);"><i data-lucide="trash-2"></i></button>
              </div>
            `).join('')}
          </div>
        `;
        box.querySelectorAll('.btn-rm-lab').forEach((b) => b.addEventListener('click', () => {
          state.labItems.splice(Number(b.dataset.idx), 1);
          renderLabList();
        }));
        AHMS.UI.refreshIcons();
      };
      renderLabList();

      container.querySelector('#btn-push-lab')?.addEventListener('click', () => {
        const testId = document.getElementById('lab-test-select').value;
        const test = labCatalog.find((t) => t.id === testId);
        if (!test) return;
        if (state.labItems.some((x) => x.testId === test.id)) {
          AHMS.UI.showToast('Already Added', `${test.name} is already in the recommended list.`, 'warning');
          return;
        }
        state.labItems.push({
          testId: test.id,
          testCode: test.code,
          testName: test.name,
          price: test.price,
          clinicalReason: document.getElementById('lab-reason').value.trim(),
          priority: document.getElementById('lab-priority').value,
          instructions: document.getElementById('lab-instr').value.trim()
        });
        document.getElementById('lab-reason').value = '';
        document.getElementById('lab-instr').value = '';
        renderLabList();
        AHMS.UI.showToast('Lab Test Added', `${test.name} queued for Laboratory.`, 'info');
      });

      const collectPayload = (status) => ({
        id: state.consultationId,
        patientId: p.id,
        doctorId: this.getCurrentDoctorId(),
        appointmentId: state.appointmentId,
        chiefComplaint: document.getElementById('cf-complaint').value.trim(),
        symptoms: document.getElementById('cf-symptoms').value.trim(),
        symptomDuration: document.getElementById('cf-duration').value.trim(),
        observations: document.getElementById('cf-observations').value.trim(),
        diagnosis: document.getElementById('cf-diagnosis').value.trim(),
        prakriti: document.getElementById('cf-prakriti').value,
        vikriti: document.getElementById('cf-vikriti').value.trim(),
        agni: document.getElementById('cf-agni').value,
        ama: document.getElementById('cf-ama').value,
        sleepPattern: document.getElementById('cf-sleep').value.trim(),
        appetite: document.getElementById('cf-appetite').value.trim(),
        bowelHabits: document.getElementById('cf-bowel').value.trim(),
        vitals: {
          bp: document.getElementById('vt-bp').value.trim(),
          pulse: document.getElementById('vt-pulse').value.trim(),
          temp: document.getElementById('vt-temp').value.trim(),
          weight: document.getElementById('vt-weight').value.trim(),
          height: document.getElementById('vt-height').value.trim(),
          bmi: document.getElementById('vt-bmi').value.trim()
        },
        lifestyleRecs: document.getElementById('cf-lifestyle').value.trim(),
        dietaryRecs: document.getElementById('cf-diet').value.trim(),
        treatmentPlan: document.getElementById('cf-plan').value.trim(),
        followUpDate: document.getElementById('cf-followup').value,
        referredDepartment: document.getElementById('cf-refer').value,
        notes: document.getElementById('cf-notes').value.trim(),
        status
      });

      container.querySelector('#ws-back-queue')?.addEventListener('click', () => AHMS.App.navigate('doc-queue'));

      container.querySelector('#btn-save-draft')?.addEventListener('click', () => {
        const saved = AHMS.Data.saveConsultation(collectPayload('Draft'));
        state.consultationId = saved.id;
        state.draft = saved;
        AHMS.UI.showToast('Draft Saved', `Consultation ${saved.id} saved as draft.`, 'info');
      });

      container.querySelector('#btn-complete-consultation')?.addEventListener('click', () => {
        const payload = collectPayload('Completed');
        if (!payload.chiefComplaint || !payload.diagnosis) {
          AHMS.UI.showToast('Mandatory Fields Missing', 'Chief Complaint and Diagnosis are required before completing consultation.', 'danger');
          return;
        }

        const savedCon = AHMS.Data.saveConsultation(payload, {
          hasLabTests: state.labItems.length > 0,
          hasPrescription: state.rxItems.length > 0
        });

        let savedRx = null;
        if (state.rxItems.length > 0) {
          savedRx = AHMS.Data.savePrescription({
            patientId: p.id,
            doctorId: this.getCurrentDoctorId(),
            consultationId: savedCon.id,
            items: state.rxItems
          });
        }

        if (state.labItems.length > 0) {
          AHMS.Data.createLabOrders(state.labItems.map((l) => ({
            ...l,
            patientId: p.id,
            doctorId: this.getCurrentDoctorId(),
            consultationId: savedCon.id
          })));
        }

        this.activeConsultationState = null;

        // Show completion summary modal with instant Print Prescription option
        AHMS.UI.openModal({
          title: 'Consultation Completed Successfully',
          icon: 'check-circle-2',
          bodyHtml: `
            <p style="margin-top:0;">Clinical record <strong>${savedCon.id}</strong> for <strong>${AHMS.UI.esc(p.fullName)}</strong> has been finalized and synchronized across departments:</p>
            <ul style="font-size:13.5px;color:var(--text-secondary);">
              <li><strong>Diagnosis:</strong> ${AHMS.UI.esc(savedCon.diagnosis)} (${AHMS.UI.esc(savedCon.prakriti)})</li>
              <li><strong>Pharmacy Orders:</strong> ${savedRx ? `${savedRx.id} (${savedRx.items.length} medicines sent to Pharmacy Queue)` : 'None prescribed'}</li>
              <li><strong>Laboratory Orders:</strong> ${state.labItems.length ? `${state.labItems.length} test(s) sent to Lab Queue (${state.labItems.map((x) => x.testCode).join(', ')})` : 'None ordered'}</li>
            </ul>
          `,
          footerHtml: `
            ${savedRx ? `<button class="btn-ahms btn-sage" id="done-print-rx"><i data-lucide="printer"></i> Print Prescription</button>` : ''}
            <button class="btn-ahms btn-primary-ahms" id="done-go-queue">Return to Patient Queue</button>
          `
        });

        document.getElementById('done-print-rx')?.addEventListener('click', () => AHMS.UI.printPrescription(savedRx.id));
        document.getElementById('done-go-queue')?.addEventListener('click', () => {
          AHMS.UI.closeModal();
          AHMS.App.navigate('doc-queue');
        });
      });

      AHMS.UI.refreshIcons();
    },

    /* ======================================================================
       PAST CONSULTATIONS, LAB REPORT REVIEW & PRESCRIPTIONS
       ====================================================================== */
    renderConsultationsList(container) {
      const list = AHMS.Data.getConsultations();
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Consultation Records</h1>
            <p class="page-subtitle">All completed and draft Ayurvedic consultations</p>
          </div>
        </div>
        <div class="ahms-card">
          <div class="table-wrap">
            <table class="ahms-table">
              <thead><tr><th>ID</th><th>Date</th><th>Patient</th><th>Diagnosis</th><th>Prakriti / Agni</th><th>Follow-up</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${list.map((c) => {
                  const p = AHMS.Data.getPatientById(c.patientId);
                  return `
                    <tr>
                      <td><code>${c.id}</code></td>
                      <td>${AHMS.UI.formatDate(c.date)}</td>
                      <td><strong>${AHMS.UI.esc(p?.fullName || c.patientId)}</strong><br/><small style="color:var(--text-muted);">${c.patientId}</small></td>
                      <td><strong>${AHMS.UI.esc(c.diagnosis || 'Draft')}</strong><br/><small style="color:var(--text-muted);">${AHMS.UI.esc(c.chiefComplaint)}</small></td>
                      <td><span class="dosha-chip">${AHMS.UI.esc(c.prakriti || '—')}</span><br/><small>${AHMS.UI.esc(c.agni || '')}</small></td>
                      <td>${c.followUpDate ? AHMS.UI.formatDate(c.followUpDate) : '—'}</td>
                      <td>${AHMS.UI.statusBadge(c.status)}</td>
                      <td><button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-con-pat-hist" data-pat="${c.patientId}">Patient Profile</button></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      container.querySelectorAll('.btn-con-pat-hist').forEach((b) => b.addEventListener('click', () => AHMS.Receptionist.openPatientHistoryModal(b.dataset.pat)));
      AHMS.UI.refreshIcons();
    },

    renderLabReportsReview(container) {
      const orders = AHMS.Data.getLabOrders();
      const reports = AHMS.Data.getLabReports();

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Lab Orders & Diagnostic Reports</h1>
            <p class="page-subtitle">Track recommended lab tests, review published reports, and add follow-up treatment notes</p>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="flask-conical"></i> Recommended Lab Tests & Published Reports (${orders.length})</div>
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead><tr><th>Order ID</th><th>Patient</th><th>Test Name</th><th>Date</th><th>Priority</th><th>Status</th><th>Physician Review</th><th>Actions</th></tr></thead>
              <tbody>
                ${orders.map((o) => {
                  const p = AHMS.Data.getPatientById(o.patientId);
                  const rep = o.reportId ? reports.find((r) => r.id === o.reportId) : null;
                  return `
                    <tr>
                      <td><code>${o.id}</code></td>
                      <td><strong>${AHMS.UI.esc(p?.fullName || o.patientId)}</strong><br/><small style="color:var(--text-muted);">${o.patientId}</small></td>
                      <td><strong>${AHMS.UI.esc(o.testName)}</strong><br/><small style="color:var(--text-muted);">${AHMS.UI.esc(o.clinicalReason || '')}</small></td>
                      <td>${AHMS.UI.formatDate(o.orderDate)}</td>
                      <td>${AHMS.UI.priorityBadge(o.priority)}</td>
                      <td>${AHMS.UI.statusBadge(o.status)}</td>
                      <td><small>${rep?.doctorFollowUpNote ? AHMS.UI.esc(rep.doctorFollowUpNote) : (rep ? '<span style="color:var(--warning-text);">Awaiting doctor review</span>' : '—')}</small></td>
                      <td>
                        ${rep ? `
                          <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-rev-rep" data-id="${rep.id}"><i data-lucide="file-search"></i> Review & Treat</button>
                        ` : `<span style="font-size:12px;color:var(--text-muted);">In Lab</span>`}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelectorAll('.btn-rev-rep').forEach((b) => b.addEventListener('click', () => this.openReportReviewModal(b.dataset.id, () => this.renderLabReportsReview(container))));
      AHMS.UI.refreshIcons();
    },

    async openReportReviewModal(reportId, onSaved = null) {
      const rep = AHMS.Data.getLabReports().find((r) => r.id === reportId);
      if (!rep) return;
      const pat = AHMS.Data.getPatientById(rep.patientId);
      const fileRec = rep.fileId ? await AHMS.Storage.FileStore.getFile(rep.fileId) : null;

      AHMS.UI.openModal({
        title: `Lab Report Clinical Review — ${rep.testName} (${rep.id})`,
        icon: 'flask-conical',
        size: 'modal-lg',
        bodyHtml: `
          <div style="display:flex;justify-content:space-between;background:var(--surface);padding:12px 14px;border-radius:10px;margin-bottom:14px;">
            <div><strong>Patient:</strong> ${AHMS.UI.esc(pat?.fullName || rep.patientId)} (${rep.patientId})</div>
            <div><strong>Report Date:</strong> ${AHMS.UI.formatDate(rep.reportDate)} | <strong>v${rep.version || 1}</strong></div>
          </div>

          ${(rep.parameters && rep.parameters.length) ? `
            <table class="ahms-table mb-3">
              <thead><tr><th>Test Parameter</th><th>Result</th><th>Unit</th><th>Reference Range</th><th>Flag</th></tr></thead>
              <tbody>
                ${rep.parameters.map((pm) => `
                  <tr>
                    <td><strong>${AHMS.UI.esc(pm.name)}</strong></td>
                    <td><strong>${AHMS.UI.esc(pm.result)}</strong></td>
                    <td>${AHMS.UI.esc(pm.unit)}</td>
                    <td>${AHMS.UI.esc(pm.range)}</td>
                    <td>${AHMS.UI.statusBadge(pm.flag)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          ${fileRec ? `
            <div style="margin-bottom:14px;padding:12px;background:var(--sage-50);border:1px solid var(--sage-200);border-radius:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong>Uploaded Report Document: ${AHMS.UI.esc(fileRec.name)}</strong>
                <a href="${fileRec.dataUrl}" download="${AHMS.UI.esc(fileRec.name)}" class="btn-ahms btn-sm-ahms btn-sage">Download File</a>
              </div>
              ${fileRec.type && fileRec.type.startsWith('image/') ? `<img src="${fileRec.dataUrl}" alt="Report" style="max-width:100%;max-height:300px;border-radius:8px;border:1px solid var(--border);" />` : `<embed src="${fileRec.dataUrl}" type="application/pdf" width="100%" height="260px" />`}
            </div>
          ` : ''}

          <div class="mb-3" style="font-size:13px;">
            <div><strong>Lab Observations:</strong> ${AHMS.UI.esc(rep.observations || '—')}</div>
            <div><strong>Technician Notes:</strong> ${AHMS.UI.esc(rep.technicianNotes || '—')}</div>
          </div>

          <div class="mb-2">
            <label class="form-label-ahms">Doctor Clinical Interpretation & Further Treatment Recommendation</label>
            <textarea id="doc-rep-note" class="form-textarea-ahms" placeholder="Enter follow-up guidance, dosage adjustment, or Panchakarma recommendation based on these results...">${AHMS.UI.esc(rep.doctorFollowUpNote || '')}</textarea>
          </div>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Close</button>
          <button class="btn-ahms btn-sage" onclick="AHMS.UI.printLabReport('${rep.id}')"><i data-lucide="printer"></i> Print Report</button>
          <button class="btn-ahms btn-beige" id="btn-rep-new-con"><i data-lucide="pill"></i> Follow-up Rx</button>
          <button class="btn-ahms btn-primary-ahms" id="btn-save-rep-note"><i data-lucide="save"></i> Save Clinical Note</button>
        `
      });

      document.getElementById('btn-save-rep-note')?.addEventListener('click', () => {
        const note = document.getElementById('doc-rep-note').value.trim();
        AHMS.Data.addDoctorReportFollowUp(rep.id, note);
        AHMS.UI.closeModal();
        AHMS.UI.showToast('Clinical Review Saved', 'Follow-up note added and visible to patient.', 'success');
        if (onSaved) onSaved();
      });

      document.getElementById('btn-rep-new-con')?.addEventListener('click', () => {
        AHMS.UI.closeModal();
        this.openConsultation(null, rep.patientId);
      });
    },

    renderPrescriptionsList(container) {
      const rxs = AHMS.Data.getPrescriptions();
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Doctor Prescriptions</h1>
            <p class="page-subtitle">View submitted Ayurvedic prescriptions and live Pharmacy dispensing status</p>
          </div>
        </div>
        <div class="ahms-card">
          <div class="table-wrap">
            <table class="ahms-table">
              <thead><tr><th>Rx ID</th><th>Date</th><th>Patient</th><th>Medicines</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${rxs.map((r) => {
                  const p = AHMS.Data.getPatientById(r.patientId);
                  return `
                    <tr>
                      <td><code>${r.id}</code></td>
                      <td>${AHMS.UI.formatDate(r.date)}</td>
                      <td><strong>${AHMS.UI.esc(p?.fullName || r.patientId)}</strong><br/><small style="color:var(--text-muted);">${r.patientId}</small></td>
                      <td><small>${r.items.map((i) => `${AHMS.UI.esc(i.medicineName)} (${i.quantity})`).join(', ')}</small></td>
                      <td>${AHMS.UI.statusBadge(r.status)}</td>
                      <td><button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printPrescription('${r.id}')"><i data-lucide="printer"></i> Print</button></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      AHMS.UI.refreshIcons();
    }
  };

  AHMS.Doctor = Doctor;
})(window.AHMS);
