/* ==========================================================================
   PrakritiCare AHMS — Shared UI Helpers, Modals, Badges, CSV & Print Views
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
     Status Badges
     ------------------------------------------------------------------------ */
  function statusBadge(status) {
    const s = String(status || '');
    const map = {
      'Registered': 'badge-neutral',
      'Waiting for Consultation': 'badge-beige',
      'Sent to Doctor': 'badge-warning',
      'Consultation in Progress': 'badge-info',
      'Lab Test Recommended': 'badge-purple',
      'Waiting for Lab': 'badge-purple',
      'Lab Report Uploaded': 'badge-sage',
      'Waiting for Pharmacy': 'badge-warning',
      'Medicine Dispensed': 'badge-sage',
      'Billing Pending': 'badge-warning',
      'Payment Completed': 'badge-success',
      'Visit Completed': 'badge-success',

      // Lab statuses
      'Test Requested': 'badge-warning',
      'Sample Collection Pending': 'badge-beige',
      'Sample Collected': 'badge-info',
      'Processing': 'badge-purple',
      'Report Ready': 'badge-success',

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
      'Available': 'badge-success',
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

  /* ------------------------------------------------------------------------
     12-Step Workflow Stepper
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
     Print Engine (Prescription, Lab Report, Receipt, Invoice, Reports)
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
          <h2 style="margin:0;color:#1B4332;font-size:20px;">${esc(s.hospitalName)}</h2>
          <div style="font-size:12px;color:#4D5E56;">${esc(s.tagline || '')}</div>
          <div style="font-size:11.5px;color:#4D5E56;margin-top:4px;">${esc(s.address)}</div>
          <div style="font-size:11.5px;color:#4D5E56;">Ph: ${esc(s.phone)} | Email: ${esc(s.email)} | GSTIN: ${esc(s.gstNumber)}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:16px;font-weight:800;color:#1B4332;">${esc(docTitle)}</div>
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
      ${hospitalPrintHeader('AYURVEDIC PRESCRIPTION', rx.id, rx.date)}
      <div style="display:flex;justify-content:space-between;background:#F6F8F7;padding:10px 14px;border-radius:8px;margin-bottom:14px;">
        <div>
          <strong>Patient:</strong> ${esc(patient?.fullName)} (${esc(rx.patientId)})<br/>
          <strong>Age / Gender:</strong> ${esc(patient?.age)} yrs / ${esc(patient?.gender)} | <strong>Mobile:</strong> ${esc(patient?.mobile)}
        </div>
        <div style="text-align:right;">
          <strong>Physician:</strong> ${esc(doctor?.name)}<br/>
          <strong>Qualification:</strong> ${esc(doctor?.qualification || 'BAMS, MD')}
        </div>
      </div>
      ${con ? `<div style="margin-bottom:12px;"><strong>Diagnosis:</strong> ${esc(con.diagnosis)} &nbsp;|&nbsp; <strong>Prakriti:</strong> ${esc(con.prakriti)}</div>` : ''}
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
      ${con?.dietaryRecs ? `<div style="margin-top:12px;"><strong>Pathya (Dietary Advice):</strong> ${esc(con.dietaryRecs)}</div>` : ''}
      ${con?.lifestyleRecs ? `<div style="margin-top:6px;"><strong>Vihara (Lifestyle Advice):</strong> ${esc(con.lifestyleRecs)}</div>` : ''}
      ${con?.followUpDate ? `<div style="margin-top:6px;"><strong>Follow-up Date:</strong> ${esc(formatDate(con.followUpDate))}</div>` : ''}
      <div style="margin-top:40px;text-align:right;">
        <div style="display:inline-block;border-top:1px solid #333;padding-top:6px;min-width:200px;text-align:center;">
          <strong>${esc(doctor?.name || 'Authorized Physician')}</strong><br/>Signature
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
      ${hospitalPrintHeader('DIAGNOSTIC LABORATORY REPORT', rep.id, rep.reportDate)}
      <div style="display:flex;justify-content:space-between;background:#F6F8F7;padding:10px 14px;border-radius:8px;margin-bottom:14px;">
        <div>
          <strong>Patient:</strong> ${esc(patient?.fullName)} (${esc(rep.patientId)})<br/>
          <strong>Age / Gender:</strong> ${esc(patient?.age)} yrs / ${esc(patient?.gender)}
        </div>
        <div style="text-align:right;">
          <strong>Referred By:</strong> ${esc(doctor?.name || '—')}<br/>
          <strong>Lab Order ID:</strong> ${esc(rep.labOrderId)} | <strong>Version:</strong> v${rep.version || 1}
        </div>
      </div>
      <h3 style="margin:8px 0;color:#1B4332;">${esc(rep.testName)}</h3>
      ${(rep.parameters && rep.parameters.length) ? `
        <table class="print-table">
          <thead><tr><th>Test Parameter</th><th>Result</th><th>Unit</th><th>Reference Range</th><th>Flag</th></tr></thead>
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
      ` : '<p>See attached laboratory document.</p>'}
      ${rep.observations ? `<div style="margin-top:10px;"><strong>Clinical Observations:</strong> ${esc(rep.observations)}</div>` : ''}
      ${rep.technicianNotes ? `<div style="margin-top:6px;"><strong>Technician Notes:</strong> ${esc(rep.technicianNotes)}</div>` : ''}
      ${rep.doctorFollowUpNote ? `<div style="margin-top:10px;padding:8px;background:#F3F9F5;border:1px solid #B7E4C7;"><strong>Physician Review Note:</strong> ${esc(rep.doctorFollowUpNote)}</div>` : ''}
      <div style="margin-top:36px;display:flex;justify-content:space-between;">
        <div>Verified By: <strong>${esc(rep.uploadedBy)}</strong></div>
        <div>Authorized Pathologist / Lab In-Charge</div>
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
        <thead><tr><th>Medicine</th><th>Dosage & Timing</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr></thead>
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
      ${rx.dispensingNotes ? `<div style="margin-top:10px;"><strong>Pharmacist Notes:</strong> ${esc(rx.dispensingNotes)}</div>` : ''}
    `;
    printHTML(html);
  }

  function printInvoice(invoiceId) {
    const inv = AHMS.Data.getInvoices().find((i) => i.id === invoiceId);
    if (!inv) return;
    const patient = AHMS.Data.getPatientById(inv.patientId);
    const pays = AHMS.Data.getPayments().filter((p) => p.invoiceId === inv.id);

    const html = `
      ${hospitalPrintHeader('TAX INVOICE / BILL OF SUPPLY', inv.id, inv.date)}
      <div style="display:flex;justify-content:space-between;background:#F6F8F7;padding:10px 14px;border-radius:8px;margin-bottom:14px;">
        <div>
          <strong>Billed To:</strong> ${esc(patient?.fullName)} (${esc(inv.patientId)})<br/>
          <strong>Mobile:</strong> ${esc(patient?.mobile)} | <strong>Address:</strong> ${esc(patient?.address || '')}
        </div>
        <div style="text-align:right;">
          <strong>Status:</strong> ${esc(inv.status)}<br/>
          <strong>Payment Mode:</strong> ${esc(inv.paymentMethod || '—')}
        </div>
      </div>
      <table class="print-table">
        <thead><tr><th>#</th><th>Category</th><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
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
      <div style="margin-left:auto;max-width:320px;margin-top:10px;">
        <table class="print-table">
          <tr><td>Subtotal</td><td style="text-align:right;">${formatCurrency(inv.subtotal)}</td></tr>
          <tr><td>Discount</td><td style="text-align:right;">- ${formatCurrency(inv.discount)}</td></tr>
          <tr><td>GST (${inv.taxRate || 0}%)</td><td style="text-align:right;">${formatCurrency(inv.taxAmount)}</td></tr>
          <tr><th>Grand Total</th><th style="text-align:right;">${formatCurrency(inv.total)}</th></tr>
          <tr><td>Amount Paid</td><td style="text-align:right;">${formatCurrency(inv.paidAmount)}</td></tr>
          <tr><th>Balance Due</th><th style="text-align:right;">${formatCurrency(inv.balanceAmount)}</th></tr>
        </table>
      </div>
      ${pays.length ? `
        <h4 style="margin-top:16px;">Payment History</h4>
        <table class="print-table">
          <thead><tr><th>Receipt #</th><th>Date</th><th>Type</th><th>Method</th><th>Ref</th><th>Amount</th></tr></thead>
          <tbody>
            ${pays.map((p) => `<tr><td>${esc(p.id)}</td><td>${formatDate(p.date)}</td><td>${esc(p.type)}</td><td>${esc(p.method)}</td><td>${esc(p.reference)}</td><td>${formatCurrency(p.amount)}</td></tr>`).join('')}
          </tbody>
        </table>
      ` : ''}
      <p style="margin-top:24px;font-size:11px;color:#666;text-align:center;">Thank you for choosing PrakritiCare Ayurvedic Hospital. Wishing you holistic health & balance.</p>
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
      title: 'Patient Registered',
      badge: 'Registered',
      detail: `Registered with ID ${prof.patient.id}. Blood Group: ${prof.patient.bloodGroup || 'N/A'}.`
    });
    prof.appointments.forEach((a) => {
      const doc = AHMS.Data.getDoctorById(a.doctorId);
      events.push({
        date: a.created_at || a.date,
        title: `Appointment with ${doc ? doc.name : a.doctorId}`,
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
        detail: `Diagnosis: ${c.diagnosis || 'Draft'} | Prakriti: ${c.prakriti || '—'}`
      });
    });
    prof.labReports.forEach((r) => {
      events.push({
        date: r.created_at || r.reportDate,
        title: `Lab Report Published: ${r.testName}`,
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
    statusBadge,
    priorityBadge,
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
    buildPatientTimelineHtml
  };
})(window.AHMS);
