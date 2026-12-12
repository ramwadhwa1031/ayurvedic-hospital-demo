/* ==========================================================================
   ApexCare HMS — Shared UI Helpers, Modals, Badges, CSV & Print Templates
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCurrency(val) {
    const num = Number(val) || 0;
    return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatDateTime(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function timeAgo(isoStr) {
    if (!isoStr) return '';
    const diffMs = Date.now() - new Date(isoStr).getTime();
    const mins = Math.max(0, Math.floor(diffMs / 60000));
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }

  function waitingDuration(isoStr) {
    if (!isoStr) return 'Just arrived';
    const diffMs = Math.max(0, Date.now() - new Date(isoStr).getTime());
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return '< 1 min';
    if (mins < 60) return `${mins} mins`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return `${hrs}h ${rem}m`;
  }

  function initials(name) {
    const parts = String(name || 'U').trim().split(/\s+/);
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase();
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  /* ------------------------------------------------------------------------
     Status, Priority & Triage Badges
     ------------------------------------------------------------------------ */
  function statusBadge(status) {
    const s = String(status || '');
    const map = {
      'Registered': 'badge-neutral',
      'Triage / Vitals Recorded': 'badge-info',
      'Waiting for Consultation': 'badge-beige',
      'Sent to Doctor': 'badge-warning',
      'Consultation in Progress': 'badge-info',
      'Diagnostics Recommended': 'badge-purple',
      'Waiting for Diagnostics': 'badge-purple',
      'Diagnostic Report Uploaded': 'badge-sage',
      'Waiting for Pharmacy': 'badge-warning',
      'Medicine Dispensed': 'badge-sage',
      'Admitted (IPD)': 'badge-info',
      'Billing Pending': 'badge-warning',
      'Payment Completed': 'badge-success',
      'Visit / Discharge Completed': 'badge-success',

      // Diagnostics statuses
      'Test Requested': 'badge-warning',
      'Sample / Scan Pending': 'badge-beige',
      'Sample Collected / Scan Done': 'badge-info',
      'Processing': 'badge-purple',
      'Report Ready': 'badge-success',

      // Modality & IPD/OT/MAR
      'Pathology': 'badge-purple',
      'Radiology': 'badge-info',
      'Cardiology': 'badge-danger',
      'Admitted': 'badge-info',
      'Discharged': 'badge-success',
      'Available': 'badge-success',
      'Occupied': 'badge-info',
      'Cleaning': 'badge-warning',
      'Maintenance': 'badge-neutral',
      'Scheduled': 'badge-beige',
      'Pre-Op Ready': 'badge-info',
      'In Surgery': 'badge-danger',
      'Recovery / PACU': 'badge-purple',
      'Given': 'badge-success',
      'Held': 'badge-danger',

      // Prescription / Billing / Generic
      'Pending': 'badge-warning',
      'Preparing': 'badge-info',
      'Dispensed': 'badge-success',
      'Paid': 'badge-success',
      'Partial': 'badge-warning',
      'Refunded': 'badge-danger',
      'Completed': 'badge-success',
      'Draft': 'badge-neutral',
      'Cancelled': 'badge-danger',
      'Active': 'badge-success',
      'Inactive': 'badge-danger',
      'On Leave': 'badge-warning',
      'High': 'badge-danger',
      'Low': 'badge-warning',
      'Normal': 'badge-success',
      'Pending Doctor Approval': 'badge-warning',
      'Approved': 'badge-success',
      'Rejected': 'badge-danger'
    };
    const cls = map[s] || 'badge-neutral';
    return `<span class="status-badge ${cls}">${esc(s)}</span>`;
  }

  function priorityBadge(priority) {
    const p = String(priority || 'Normal');
    const cls = p === 'Urgent' ? 'priority-urgent' : p === 'High' ? 'priority-high' : 'priority-normal';
    return `<span class="status-badge ${cls}">${esc(p)}</span>`;
  }

  function triageBadge(level) {
    const l = String(level || 'Green');
    const cls = l === 'Red' ? 'triage-badge-red' : l === 'Yellow' ? 'triage-badge-yellow' : 'triage-badge-green';
    const label = l === 'Red' ? 'ER Red (Immediate)' : l === 'Yellow' ? 'Yellow (Urgent)' : 'Green (Standard)';
    return `<span class="status-badge ${cls}">${esc(label)}</span>`;
  }

  function renderVitalPills(v) {
    if (!v) return '<small style="color:var(--text-muted);">No vitals recorded yet</small>';
    const pills = [];
    if (v.bp) {
      const sys = parseInt(String(v.bp).split('/')[0], 10);
      const ab = !isNaN(sys) && (sys >= 140 || sys < 90);
      pills.push(`<span class="vital-pill ${ab ? 'abnormal' : ''}">BP: ${esc(v.bp)}</span>`);
    }
    if (v.pulse) {
      const p = Number(v.pulse);
      const ab = !isNaN(p) && (p > 100 || p < 55);
      pills.push(`<span class="vital-pill ${ab ? 'abnormal' : ''}">HR: ${esc(v.pulse)} bpm</span>`);
    }
    if (v.spo2) {
      const sp = Number(v.spo2);
      const ab = !isNaN(sp) && sp < 95;
      pills.push(`<span class="vital-pill ${ab ? 'abnormal' : ''}">SpO₂: ${esc(v.spo2)}%</span>`);
    }
    if (v.temp) {
      const t = Number(v.temp);
      const ab = !isNaN(t) && t >= 100.4;
      pills.push(`<span class="vital-pill ${ab ? 'abnormal' : ''}">Temp: ${esc(v.temp)}°F</span>`);
    }
    if (v.rr) {
      pills.push(`<span class="vital-pill">RR: ${esc(v.rr)}/m</span>`);
    }
    if (v.bmi) {
      pills.push(`<span class="vital-pill">BMI: ${esc(v.bmi)}</span>`);
    }
    if (v.glucose) {
      const g = Number(v.glucose);
      const ab = !isNaN(g) && g >= 180;
      pills.push(`<span class="vital-pill ${ab ? 'abnormal' : ''}">GRBS: ${esc(v.glucose)} mg/dL</span>`);
    }
    return pills.length ? `<div style="display:flex;flex-wrap:wrap;gap:5px;">${pills.join('')}</div>` : '<small style="color:var(--text-muted);">No vitals recorded</small>';
  }

  /* ------------------------------------------------------------------------
     Hospital Workflow Stepper
     ------------------------------------------------------------------------ */
  function renderWorkflowStepper(currentStatus) {
    const steps = AHMS.Data.WORKFLOW_STATUSES;
    const idx = steps.indexOf(currentStatus);
    return `
      <div class="workflow-stepper">
        ${steps.map((st, i) => {
          const cls = i < idx ? 'done' : i === idx ? 'current' : '';
          return `<span class="wf-step ${cls}">${i + 1}. ${esc(st)}</span>`;
        }).join('')}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Toast Notifications
     ------------------------------------------------------------------------ */
  function showToast(title, message = '', type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `ahms-toast toast-${type}`;
    const iconName = type === 'danger' ? 'alert-circle' : type === 'warning' ? 'alert-triangle' : type === 'info' ? 'info' : 'check-circle-2';
    el.innerHTML = `
      <i data-lucide="${iconName}" style="width:18px;height:18px;flex-shrink:0;margin-top:1px;"></i>
      <div>
        <div class="ahms-toast-title">${esc(title)}</div>
        ${message ? `<div class="ahms-toast-msg">${esc(message)}</div>` : ''}
      </div>
    `;
    container.appendChild(el);
    refreshIcons();
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3600);
  }

  /* ------------------------------------------------------------------------
     Modal Manager
     ------------------------------------------------------------------------ */
  function openModal({ title, icon = 'file-text', bodyHtml, footerHtml = '', size = '' }) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = `
      <div class="modal-dialog-ahms ${size}" role="document">
        <div class="modal-header-ahms">
          <h3><i data-lucide="${icon}" style="width:18px;height:18px;color:var(--forest-600);"></i> ${esc(title)}</h3>
          <button class="icon-btn" id="modal-close-btn" title="Close">
            <i data-lucide="x"></i>
          </button>
        </div>
        <div class="modal-body-ahms">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer-ahms">${footerHtml}</div>` : ''}
      </div>
    `;
    root.classList.remove('hidden');
    enhanceMobileTables(root);
    refreshIcons();

    const closeBtn = root.querySelector('#modal-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    root.onclick = (e) => {
      if (e.target === root) closeModal();
    };
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.add('hidden');
    root.innerHTML = '';
  }

  function confirmDialog(title, message, onConfirm, confirmLabel = 'Confirm', danger = false) {
    openModal({
      title,
      icon: danger ? 'alert-triangle' : 'help-circle',
      size: 'modal-sm',
      bodyHtml: `<p style="margin:0;color:var(--text-secondary);font-size:14px;">${esc(message)}</p>`,
      footerHtml: `
        <button class="btn-ahms btn-outline-ahms" id="dlg-cancel">Cancel</button>
        <button class="btn-ahms ${danger ? 'btn-danger-ahms' : 'btn-primary-ahms'}" id="dlg-ok">${esc(confirmLabel)}</button>
      `
    });
    document.getElementById('dlg-cancel')?.addEventListener('click', closeModal);
    document.getElementById('dlg-ok')?.addEventListener('click', () => {
      closeModal();
      onConfirm();
    });
  }

  let _enhancingTables = false;

  function enhanceMobileTables(scopeEl = document) {
    if (_enhancingTables || !scopeEl || typeof scopeEl.querySelectorAll !== 'function') return;
    _enhancingTables = true;
    try {
      const SKIP_TBODY_IDS = new Set([
        'inv-items-tbody',
        'lr-params-tbody',
        'disp-items-tbody',
        'rx-builder-tbody',
        'otc-tbody'
      ]);
      scopeEl.querySelectorAll('table.ahms-table').forEach((table) => {
        if (table.classList.contains('keep-table-scroll')) return;
        const tbody = table.querySelector('tbody');
        if (!tbody || (tbody.id && SKIP_TBODY_IDS.has(tbody.id))) return;
        const headers = Array.from(table.querySelectorAll('thead th')).map((th) => (th.textContent || '').trim());
        if (!headers.length) return;
        if (!table.classList.contains('mobile-stack')) {
          table.classList.add('mobile-stack');
        }
        tbody.querySelectorAll('tr').forEach((tr) => {
          const cells = Array.from(tr.children || []);
          if (cells.length === 1 && (cells[0].hasAttribute('colspan') || cells[0].querySelector('.empty-state'))) {
            tr.classList.add('mobile-empty-row');
            return;
          }
          tr.classList.remove('mobile-empty-row');
          cells.forEach((td, i) => {
            const label = headers[i] || '';
            if (label && td.getAttribute('data-label') !== label) {
              td.setAttribute('data-label', label);
            }
          });
        });
      });
    } finally {
      _enhancingTables = false;
    }
  }

  /* ------------------------------------------------------------------------
     CSV Export Helper
     ------------------------------------------------------------------------ */
  function exportCSV(filename, headers, rows) {
    const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [headers.map(csvCell).join(',')];
    rows.forEach((r) => lines.push(r.map(csvCell).join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('CSV Exported', `${filename} downloaded successfully.`, 'success');
  }

  /* ------------------------------------------------------------------------
     Print Engine (Prescription, Diagnostic Report, Receipt, Invoice, Discharge)
     ------------------------------------------------------------------------ */
  function printHTML(html) {
    const sheet = document.getElementById('print-sheet');
    if (!sheet) return;
    sheet.innerHTML = html;
    setTimeout(() => window.print(), 100);
  }

  function hospitalPrintHeader(docTitle, docNumber, dateStr) {
    const s = AHMS.Data.getSettings();
    return `
      <div class="print-header">
        <div>
          <h2 style="margin:0;color:#0B4A6F;font-size:20px;">${esc(s.hospitalName)}</h2>
          <div style="font-size:12px;color:#475569;">${esc(s.tagline || '')}</div>
          <div style="font-size:11.5px;color:#475569;margin-top:4px;">${esc(s.address)}</div>
          <div style="font-size:11.5px;color:#475569;">Ph: ${esc(s.phone)} | Email: ${esc(s.email)} | GSTIN: ${esc(s.gstNumber)}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:16px;font-weight:800;color:#0B4A6F;">${esc(docTitle)}</div>
          <div style="font-size:12px;margin-top:4px;"><strong>Ref #:</strong> ${esc(docNumber)}</div>
          <div style="font-size:12px;"><strong>Date:</strong> ${esc(formatDate(dateStr))}</div>
        </div>
      </div>
    `;
  }

  function printPrescription(rxId) {
    const rx = AHMS.Data.getPrescriptions().find((r) => r.id === rxId);
    if (!rx) return;
    const patient = AHMS.Data.getPatientById(rx.patientId);
    const doctor = AHMS.Data.getDoctorById(rx.doctorId);
    const con = AHMS.Data.getConsultations().find((c) => c.id === rx.consultationId);

    const html = `
      ${hospitalPrintHeader('CLINICAL PRESCRIPTION (Rx)', rx.id, rx.date)}
      <div style="display:flex;justify-content:space-between;background:#F8FAFC;padding:10px 14px;border-radius:8px;margin-bottom:14px;border:1px solid #E2E8F0;">
        <div>
          <strong>Patient:</strong> ${esc(patient?.fullName)} (${esc(rx.patientId)})<br/>
          <strong>Age / Gender:</strong> ${esc(patient?.age)} yrs / ${esc(patient?.gender)} | <strong>Mobile:</strong> ${esc(patient?.mobile)}<br/>
          <strong>Allergies:</strong> ${esc(patient?.allergies || 'None known')}
        </div>
        <div style="text-align:right;">
          <strong>Consultant:</strong> ${esc(doctor?.name)}<br/>
          <strong>Qualification:</strong> ${esc(doctor?.qualification || 'MBBS, MD')}<br/>
          <strong>Department:</strong> ${esc(doctor?.department || '')}
        </div>
      </div>
      ${con ? `<div style="margin-bottom:12px;"><strong>Diagnosis:</strong> ${esc(con.diagnosis)} ${con.icdCode ? `(ICD-10: ${esc(con.icdCode)})` : ''} &nbsp;|&nbsp; <strong>BP / Pulse:</strong> ${esc(con.vitals?.bp || '—')} / ${esc(con.vitals?.pulse || '—')} bpm</div>` : ''}
      <table class="print-table">
        <thead>
          <tr><th>#</th><th>Medicine</th><th>Category</th><th>Dosage</th><th>Frequency</th><th>Timing</th><th>Duration</th><th>Qty</th><th>Instructions</th></tr>
        </thead>
        <tbody>
          ${(rx.items || []).map((it, i) => `
            <tr>
              <td>${i + 1}</td>
              <td><strong>${esc(it.medicineName)}</strong></td>
              <td>${esc(it.category || '')}</td>
              <td>${esc(it.dosage)}</td>
              <td>${esc(it.frequency)}</td>
              <td>${esc(it.timing || 'After Food')}</td>
              <td>${esc(it.duration)}</td>
              <td>${esc(it.quantity)}</td>
              <td>${esc(it.instructions || '')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ${con?.dietaryRecs ? `<div style="margin-top:12px;"><strong>Dietary Advice:</strong> ${esc(con.dietaryRecs)}</div>` : ''}
      ${con?.lifestyleRecs ? `<div style="margin-top:6px;"><strong>Lifestyle &amp; Activity Advice:</strong> ${esc(con.lifestyleRecs)}</div>` : ''}
      ${con?.followUpDate ? `<div style="margin-top:6px;"><strong>Follow-up Date:</strong> ${esc(formatDate(con.followUpDate))}</div>` : ''}
      <div style="margin-top:40px;text-align:right;">
        <div style="display:inline-block;border-top:1px solid #333;padding-top:6px;min-width:200px;text-align:center;">
          <strong>${esc(doctor?.name || 'Authorized Physician')}</strong><br/>Consultant Signature &amp; Reg. No.
        </div>
      </div>
    `;
    printHTML(html);
  }

  function printLabReport(reportId) {
    const rep = AHMS.Data.getLabReports().find((r) => r.id === reportId);
    if (!rep) return;
    const patient = AHMS.Data.getPatientById(rep.patientId);
    const doctor = AHMS.Data.getDoctorById(rep.doctorId);

    const html = `
      ${hospitalPrintHeader(`DIAGNOSTIC REPORT (${(rep.modality || 'PATHOLOGY').toUpperCase()})`, rep.id, rep.reportDate)}
      <div style="display:flex;justify-content:space-between;background:#F8FAFC;padding:10px 14px;border-radius:8px;margin-bottom:14px;border:1px solid #E2E8F0;">
        <div>
          <strong>Patient:</strong> ${esc(patient?.fullName)} (${esc(rep.patientId)})<br/>
          <strong>Age / Gender:</strong> ${esc(patient?.age)} yrs / ${esc(patient?.gender)} | <strong>Blood Group:</strong> ${esc(patient?.bloodGroup || 'N/A')}
        </div>
        <div style="text-align:right;">
          <strong>Referred By:</strong> ${esc(doctor?.name || '—')}<br/>
          <strong>Order ID:</strong> ${esc(rep.labOrderId)} | <strong>Version:</strong> v${rep.version || 1}
        </div>
      </div>
      <h3 style="margin:8px 0;color:#0B4A6F;">${esc(rep.testName)}</h3>
      ${(rep.parameters && rep.parameters.length) ? `
        <table class="print-table">
          <thead><tr><th>Parameter / Study Component</th><th>Finding / Result</th><th>Unit</th><th>Reference Range / Normal</th><th>Flag</th></tr></thead>
          <tbody>
            ${rep.parameters.map((p) => `
              <tr>
                <td><strong>${esc(p.name)}</strong></td>
                <td>${esc(p.result)}</td>
                <td>${esc(p.unit)}</td>
                <td>${esc(p.range)}</td>
                <td><strong>${esc(p.flag)}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p>See attached diagnostic document / scan.</p>'}
      ${rep.observations ? `<div style="margin-top:10px;"><strong>Findings / Impression:</strong> ${esc(rep.observations)}</div>` : ''}
      ${rep.technicianNotes ? `<div style="margin-top:6px;"><strong>Technical Notes:</strong> ${esc(rep.technicianNotes)}</div>` : ''}
      ${rep.doctorFollowUpNote ? `<div style="margin-top:10px;padding:8px;background:#F0F9FF;border:1px solid #BAE6FD;"><strong>Consultant Clinical Correlation:</strong> ${esc(rep.doctorFollowUpNote)}</div>` : ''}
      <div style="margin-top:36px;display:flex;justify-content:space-between;">
        <div>Verified By: <strong>${esc(rep.uploadedBy)}</strong></div>
        <div>Authorized Pathologist / Radiologist</div>
      </div>
    `;
    printHTML(html);
  }

  function printPharmacyReceipt(rxId) {
    const rx = AHMS.Data.getPrescriptions().find((r) => r.id === rxId);
    if (!rx) return;
    const patient = AHMS.Data.getPatientById(rx.patientId);
    const doctor = AHMS.Data.getDoctorById(rx.doctorId);
    const total = (rx.items || []).reduce((s, i) => s + (i.available === false ? 0 : (Number(i.quantity) || 1) * (Number(i.unitPrice) || 0)), 0);

    const html = `
      ${hospitalPrintHeader('PHARMACY DISPENSING RECEIPT', rx.id, rx.dispensedAt || rx.date)}
      <div style="margin-bottom:14px;">
        <strong>Patient:</strong> ${esc(patient?.fullName)} (${esc(rx.patientId)}) &nbsp;|&nbsp;
        <strong>Prescribed By:</strong> ${esc(doctor?.name)} &nbsp;|&nbsp;
        <strong>Dispensed By:</strong> ${esc(rx.dispensedBy || 'Pharmacy Staff')}
      </div>
      <table class="print-table">
        <thead><tr><th>Medicine</th><th>Dosage &amp; Timing</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr></thead>
        <tbody>
          ${(rx.items || []).filter((i) => i.available !== false).map((it) => `
            <tr>
              <td><strong>${esc(it.medicineName)}</strong></td>
              <td>${esc(it.dosage)} (${esc(it.frequency)}, ${esc(it.timing || 'After Food')})</td>
              <td>${esc(it.quantity)}</td>
              <td>${formatCurrency(it.unitPrice)}</td>
              <td>${formatCurrency((Number(it.quantity) || 1) * (Number(it.unitPrice) || 0))}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr><th colspan="4" style="text-align:right;">Total Medicine Value</th><th>${formatCurrency(total)}</th></tr>
        </tfoot>
      </table>
      ${rx.dispensingNotes ? `<div style="margin-top:10px;"><strong>Pharmacist Counseling Notes:</strong> ${esc(rx.dispensingNotes)}</div>` : ''}
    `;
    printHTML(html);
  }

  function printInvoice(invoiceId) {
    const inv = AHMS.Data.getInvoices().find((i) => i.id === invoiceId);
    if (!inv) return;
    const patient = AHMS.Data.getPatientById(inv.patientId);
    const pays = AHMS.Data.getPayments().filter((p) => p.invoiceId === inv.id);
    const s = AHMS.Data.getSettings();

    const html = `
      ${hospitalPrintHeader('TAX INVOICE / BILL OF SUPPLY', inv.id, inv.date)}
      <div style="display:flex;justify-content:space-between;background:#F8FAFC;padding:10px 14px;border-radius:8px;margin-bottom:14px;border:1px solid #E2E8F0;">
        <div>
          <strong>Billed To:</strong> ${esc(patient?.fullName)} (${esc(inv.patientId)})<br/>
          <strong>Mobile:</strong> ${esc(patient?.mobile)} | <strong>Address:</strong> ${esc(patient?.address || '')}<br/>
          <strong>Payer / Insurance:</strong> ${esc(inv.insuranceProvider || inv.payerType || 'Self-Pay')} ${inv.insurancePolicyNo ? `(Policy: ${esc(inv.insurancePolicyNo)})` : ''}
        </div>
        <div style="text-align:right;">
          <strong>Status:</strong> ${esc(inv.status)}<br/>
          <strong>Payment Mode:</strong> ${esc(inv.paymentMethod || '—')}
        </div>
      </div>
      <table class="print-table">
        <thead><tr><th>#</th><th>Department / Category</th><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
        <tbody>
          ${(inv.items || []).map((it, idx) => `
            <tr>
              <td>${idx + 1}</td>
              <td>${esc(it.category)}</td>
              <td>${esc(it.description)}</td>
              <td>${esc(it.qty || 1)}</td>
              <td>${formatCurrency(it.rate)}</td>
              <td>${formatCurrency(it.amount)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div style="margin-left:auto;max-width:340px;margin-top:10px;">
        <table class="print-table">
          <tr><td>Subtotal</td><td style="text-align:right;">${formatCurrency(inv.subtotal)}</td></tr>
          <tr><td>Discount</td><td style="text-align:right;">- ${formatCurrency(inv.discount)}</td></tr>
          <tr><td>GST (${inv.taxRate || 0}%)</td><td style="text-align:right;">${formatCurrency(inv.taxAmount)}</td></tr>
          <tr><th>Grand Total</th><th style="text-align:right;">${formatCurrency(inv.total)}</th></tr>
          ${inv.insuranceCoveredAmount > 0 ? `<tr><td>TPA / Insurance Approved</td><td style="text-align:right;">${formatCurrency(inv.insuranceCoveredAmount)}</td></tr>` : ''}
          <tr><td>Total Paid / Settled</td><td style="text-align:right;">${formatCurrency(inv.paidAmount)}</td></tr>
          <tr><th>Patient Balance Due</th><th style="text-align:right;">${formatCurrency(inv.balanceAmount)}</th></tr>
        </table>
      </div>
      ${pays.length ? `
        <h4 style="margin-top:16px;">Payment &amp; TPA Settlement History</h4>
        <table class="print-table">
          <thead><tr><th>Receipt #</th><th>Date</th><th>Type</th><th>Method</th><th>Ref</th><th>Amount</th></tr></thead>
          <tbody>
            ${pays.map((p) => `<tr><td>${esc(p.id)}</td><td>${formatDate(p.date)}</td><td>${esc(p.type)}</td><td>${esc(p.method)}</td><td>${esc(p.reference)}</td><td>${formatCurrency(p.amount)}</td></tr>`).join('')}
          </tbody>
        </table>
      ` : ''}
      <p style="margin-top:24px;font-size:11px;color:#64748B;text-align:center;">Thank you for choosing ${esc(s.hospitalName || 'our hospital')}. Wishing you a speedy recovery.</p>
    `;
    printHTML(html);
  }

  function printDischargeSummary(admissionId) {
    const adm = AHMS.Data.getAdmissionById(admissionId);
    if (!adm) return;
    const pat = AHMS.Data.getPatientById(adm.patientId);
    const doc = AHMS.Data.getDoctorById(adm.doctorId);
    const ds = adm.dischargeSummary || {};

    const html = `
      ${hospitalPrintHeader('IN-PATIENT DISCHARGE SUMMARY', adm.id, ds.dischargedAt || adm.admittedAt)}
      <div style="display:flex;justify-content:space-between;background:#F8FAFC;padding:10px 14px;border-radius:8px;margin-bottom:14px;border:1px solid #E2E8F0;">
        <div>
          <strong>Patient Name:</strong> ${esc(pat?.fullName)} (${esc(adm.patientId)})<br/>
          <strong>Age / Gender:</strong> ${esc(pat?.age)} yrs / ${esc(pat?.gender)} | <strong>Blood Group:</strong> ${esc(pat?.bloodGroup || 'N/A')}<br/>
          <strong>Ward / Bed:</strong> ${esc(adm.ward)} (${esc(adm.bedNumber)})
        </div>
        <div style="text-align:right;">
          <strong>Attending Consultant:</strong> ${esc(doc?.name || '—')}<br/>
          <strong>Date of Admission:</strong> ${esc(formatDate(adm.admittedAt))}<br/>
          <strong>Date of Discharge:</strong> ${esc(formatDate(ds.dischargedAt || 'Active IPD'))}
        </div>
      </div>
      <div style="margin-bottom:10px;"><strong>Final Diagnosis:</strong> ${esc(ds.finalDiagnosis || adm.provisionalDiagnosis)}</div>
      <div style="margin-bottom:10px;"><strong>Procedures / Surgeries Performed:</strong> ${esc(ds.proceduresPerformed || 'Conservative medical management')}</div>
      <div style="margin-bottom:10px;"><strong>Course in Hospital:</strong><br/>${esc(ds.hospitalCourse || (adm.roundNotes || []).map((r) => `${r.date} (${r.author}): ${r.note}`).join(' | '))}</div>
      <div style="margin-bottom:10px;"><strong>Medications on Discharge:</strong><br/>${esc(ds.dischargeMedications || pat?.currentMedications || 'As per attached prescription')}</div>
      <div style="margin-bottom:10px;"><strong>Follow-Up &amp; Red-Flag Instructions:</strong><br/>${esc(ds.followUpInstructions || 'Follow up in OPD as advised. Report to Emergency immediately for fever, chest pain, or shortness of breath.')}</div>
      ${ds.followUpDate ? `<div style="margin-bottom:16px;"><strong>Scheduled Follow-Up Date:</strong> ${esc(formatDate(ds.followUpDate))}</div>` : ''}
      <div style="margin-top:40px;display:flex;justify-content:space-between;">
        <div>Prepared By: <strong>${esc(ds.dischargedBy || 'Medical Officer')}</strong></div>
        <div style="text-align:center;border-top:1px solid #333;padding-top:6px;min-width:210px;">
          <strong>${esc(doc?.name || 'Attending Consultant')}</strong><br/>Consultant Signature
        </div>
      </div>
    `;
    printHTML(html);
  }

  /* ------------------------------------------------------------------------
     Shared Patient Timeline Builder
     ------------------------------------------------------------------------ */
  function buildPatientTimelineHtml(patientId) {
    const prof = AHMS.Data.getPatientFullProfile(patientId);
    if (!prof) return '';
    const events = [];

    events.push({
      date: prof.patient.created_at || prof.patient.registrationDate,
      title: `Patient Registered (${prof.patient.patientType || 'OPD'})`,
      badge: 'Registered',
      detail: `Registered with ID ${prof.patient.id}. Blood Group: ${prof.patient.bloodGroup || 'N/A'} · Payer: ${prof.patient.insuranceProvider || 'Self-Pay'}.`
    });
    prof.appointments.forEach((a) => {
      const doc = AHMS.Data.getDoctorById(a.doctorId);
      events.push({
        date: a.created_at || a.date,
        title: `${a.visitType || 'OPD'} Appointment (${a.tokenNumber || a.id}) — ${doc ? doc.name : a.doctorId}`,
        badge: a.status,
        detail: `${formatDate(a.date)} at ${a.time} — ${a.reason}`
      });
    });
    prof.consultations.forEach((c) => {
      const doc = AHMS.Data.getDoctorById(c.doctorId);
      events.push({
        date: c.created_at || c.date,
        title: `Consultation (${c.id}) — ${doc ? doc.name : ''}`,
        badge: c.status,
        detail: `Diagnosis: ${c.diagnosis || 'Draft'}${c.icdCode ? ` (${c.icdCode})` : ''} | Disposition: ${c.disposition || 'OPD'}`
      });
    });
    (prof.admissions || []).forEach((adm) => {
      events.push({
        date: adm.created_at || adm.admittedAt,
        title: `IPD Admission (${adm.id}) — ${adm.ward} (${adm.bedNumber})`,
        badge: adm.status,
        detail: `${adm.admissionType}: ${adm.provisionalDiagnosis}`
      });
    });
    (prof.surgeries || []).forEach((s) => {
      events.push({
        date: s.created_at || s.date,
        title: `OT Procedure (${s.id}): ${s.procedureName}`,
        badge: s.status,
        detail: `${s.otRoom} on ${formatDate(s.date)} at ${s.time}`
      });
    });
    prof.labReports.forEach((r) => {
      events.push({
        date: r.created_at || r.reportDate,
        title: `${r.modality || 'Diagnostic'} Report Published: ${r.testName}`,
        badge: 'Report Ready',
        detail: r.observations || 'Report available for review.'
      });
    });
    prof.prescriptions.forEach((rx) => {
      events.push({
        date: rx.created_at || rx.date,
        title: `Prescription ${rx.id} (${rx.items.length} medicines)`,
        badge: rx.status,
        detail: rx.items.map((i) => `${i.medicineName} (${i.dosage})`).join(', ')
      });
    });
    prof.invoices.forEach((inv) => {
      events.push({
        date: inv.created_at || inv.date,
        title: `Invoice ${inv.id} — ${formatCurrency(inv.total)}`,
        badge: inv.status,
        detail: `Paid: ${formatCurrency(inv.paidAmount)} | Balance: ${formatCurrency(inv.balanceAmount)}`
      });
    });

    events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return `
      <div class="timeline">
        ${events.map((ev) => `
          <div class="timeline-item">
            <div class="timeline-dot"></div>
            <div class="timeline-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                <strong style="font-size:13.5px;">${esc(ev.title)}</strong>
                <div style="display:flex;align-items:center;gap:8px;">
                  ${statusBadge(ev.badge)}
                  <small style="color:var(--text-muted);">${esc(formatDateTime(ev.date))}</small>
                </div>
              </div>
              <div style="font-size:12.5px;color:var(--text-secondary);">${esc(ev.detail)}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  AHMS.UI = {
    esc,
    formatCurrency,
    formatDate,
    formatDateTime,
    timeAgo,
    waitingDuration,
    initials,
    refreshIcons,
    enhanceMobileTables,
    statusBadge,
    priorityBadge,
    triageBadge,
    renderVitalPills,
    renderWorkflowStepper,
    showToast,
    openModal,
    closeModal,
    confirmDialog,
    exportCSV,
    printHTML,
    printPrescription,
    printLabReport,
    printPharmacyReceipt,
    printInvoice,
    printDischargeSummary,
    buildPatientTimelineHtml
  };
})(window.AHMS);
