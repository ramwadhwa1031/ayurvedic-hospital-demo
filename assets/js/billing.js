/* ==========================================================================
   ApexCare HMS — Centralized Billing, Insurance/TPA & Accounts Module
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const Billing = {
    render(container, options = {}) {
      const invoices = AHMS.Data.getInvoices();
      const payments = AHMS.Data.getPayments();
      const patients = AHMS.Data.getPatients();
      const isAdmin = options.isAdmin || AHMS.Auth.getCurrentUser()?.role === 'admin';

      let consultRev = 0, diagRev = 0, ipdOtRev = 0, medRev = 0, totalPaid = 0, totalPending = 0, totalRefunded = 0;
      invoices.forEach((inv) => {
        if (inv.status === 'Refunded') {
          totalRefunded += Number(inv.paidAmount) || 0;
          return;
        }
        totalPaid += Number(inv.paidAmount) || 0;
        totalPending += Number(inv.balanceAmount) || 0;
        (inv.items || []).forEach((it) => {
          const amt = Number(it.amount) || 0;
          if (it.category === 'Consultation') consultRev += amt;
          else if (['Laboratory', 'Radiology', 'Cardiology'].includes(it.category)) diagRev += amt;
          else if (['IPD Room & Bed', 'Surgery / OT'].includes(it.category)) ipdOtRev += amt;
          else if (it.category === 'Medicine') medRev += amt;
        });
      });

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">${isAdmin ? 'Billing, TPA & Financial Management' : 'Billing, Insurance & Invoices'}</h1>
            <p class="page-subtitle">Auto-sync OPD, IPD Bed days, OT Surgeries, Lab/Radiology &amp; Pharmacy into GST invoices with Insurance/TPA &amp; UPI/Cash payments</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-outline-ahms" id="btn-export-billing-csv">
              <i data-lucide="download"></i> Export CSV
            </button>
            <button class="btn-ahms btn-primary-ahms" id="btn-new-invoice">
              <i data-lucide="plus"></i> Generate Invoice
            </button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Collected / TPA Settled</div>
              <div class="kpi-value">${AHMS.UI.formatCurrency(totalPaid)}</div>
              <div class="kpi-sub">${invoices.filter((i) => i.status === 'Paid').length} fully settled invoices</div>
            </div>
            <div class="kpi-icon sage"><i data-lucide="indian-rupee"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Pending Balance</div>
              <div class="kpi-value">${AHMS.UI.formatCurrency(totalPending)}</div>
              <div class="kpi-sub">${invoices.filter((i) => ['Pending', 'Partial'].includes(i.status)).length} unpaid / partial</div>
            </div>
            <div class="kpi-icon warning"><i data-lucide="clock"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">IPD / OT &amp; Diagnostics</div>
              <div class="kpi-value" style="font-size:18px;">${AHMS.UI.formatCurrency(ipdOtRev)}</div>
              <div class="kpi-sub">Diag: ${AHMS.UI.formatCurrency(diagRev)} | OPD: ${AHMS.UI.formatCurrency(consultRev)} | Rx: ${AHMS.UI.formatCurrency(medRev)}</div>
            </div>
            <div class="kpi-icon beige"><i data-lucide="pie-chart"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Refunds Processed</div>
              <div class="kpi-value">${AHMS.UI.formatCurrency(totalRefunded)}</div>
              <div class="kpi-sub">${payments.length} ledger transactions</div>
            </div>
            <div class="kpi-icon info"><i data-lucide="rotate-ccw"></i></div>
          </div>
        </div>

        <div class="ahms-tabs" id="billing-tabs">
          <button class="ahms-tab-btn active" data-tab="invoices"><i data-lucide="file-text"></i> Invoices (${invoices.length})</button>
          <button class="ahms-tab-btn" data-tab="payments"><i data-lucide="credit-card"></i> Payment &amp; TPA Ledger (${payments.length})</button>
        </div>

        <div id="billing-tab-invoices">
          <div class="ahms-card">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="receipt"></i> All Hospital Invoices</div>
              <div class="filter-bar" style="margin:0;">
                <input type="text" id="bill-search" class="form-control-ahms search-input" placeholder="Search invoice #, patient, insurer..." />
                <select id="bill-status-filter" class="form-select-ahms" style="width:155px;">
                  <option value="">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Partial">Partial</option>
                  <option value="Paid">Paid</option>
                  <option value="Refunded">Refunded</option>
                </select>
              </div>
            </div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Patient</th>
                    <th>Payer / TPA</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Paid</th>
                    <th>Balance</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="invoices-tbody"></tbody>
              </table>
            </div>
          </div>
        </div>

        <div id="billing-tab-payments" class="hidden">
          <div class="ahms-card">
            <div class="ahms-card-header">
              <div class="ahms-card-title"><i data-lucide="wallet"></i> Payment &amp; TPA Settlement Ledger</div>
            </div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead>
                  <tr>
                    <th>Receipt #</th>
                    <th>Invoice #</th>
                    <th>Patient</th>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Method</th>
                    <th>Reference</th>
                    <th>Amount</th>
                    <th>Recorded By</th>
                  </tr>
                </thead>
                <tbody>
                  ${payments.length === 0 ? `<tr><td colspan="9"><div class="empty-state"><p>No payments recorded yet.</p></div></td></tr>` : payments.map((p) => {
                    const pat = patients.find((x) => x.id === p.patientId);
                    return `
                      <tr>
                        <td><strong>${AHMS.UI.esc(p.id)}</strong></td>
                        <td><code>${AHMS.UI.esc(p.invoiceId)}</code></td>
                        <td>${AHMS.UI.esc(pat ? pat.fullName : p.patientId)}</td>
                        <td>${AHMS.UI.formatDate(p.date)}</td>
                        <td>${AHMS.UI.esc(p.type)}</td>
                        <td><span class="status-badge badge-info">${AHMS.UI.esc(p.method)}</span></td>
                        <td><small>${AHMS.UI.esc(p.reference)}</small></td>
                        <td><strong style="color:${p.amount < 0 ? 'var(--danger-text)' : 'var(--forest-800)'};">${AHMS.UI.formatCurrency(p.amount)}</strong></td>
                        <td>${AHMS.UI.esc(p.recordedBy)}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;

      const renderInvoiceRows = () => {
        const q = (container.querySelector('#bill-search')?.value || '').toLowerCase();
        const st = container.querySelector('#bill-status-filter')?.value || '';
        const list = AHMS.Data.getInvoices().filter((inv) => {
          const pat = AHMS.Data.getPatientById(inv.patientId);
          const hay = `${inv.id} ${inv.patientId} ${pat?.fullName || ''} ${inv.insuranceProvider || ''}`.toLowerCase();
          if (q && !hay.includes(q)) return false;
          if (st && inv.status !== st) return false;
          return true;
        });

        const tbody = container.querySelector('#invoices-tbody');
        if (!list.length) {
          tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><i data-lucide="receipt"></i><h5>No invoices found</h5><p>Click "Generate Invoice" to bill a patient.</p></div></td></tr>`;
          AHMS.UI.refreshIcons();
          return;
        }

        tbody.innerHTML = list.map((inv) => {
          const pat = AHMS.Data.getPatientById(inv.patientId);
          return `
            <tr>
              <td><strong style="color:var(--forest-800);">${AHMS.UI.esc(inv.id)}</strong></td>
              <td>
                <div style="font-weight:600;">${AHMS.UI.esc(pat?.fullName || inv.patientId)}</div>
                <small style="color:var(--text-muted);">${AHMS.UI.esc(inv.patientId)}</small>
              </td>
              <td>
                <div style="font-size:12.5px;">${AHMS.UI.esc(inv.insuranceProvider || inv.payerType || 'Self-Pay')}</div>
                ${inv.insurancePolicyNo ? `<small style="color:var(--text-muted);">${AHMS.UI.esc(inv.insurancePolicyNo)}</small>` : ''}
              </td>
              <td>${AHMS.UI.formatDate(inv.date)}</td>
              <td><strong>${AHMS.UI.formatCurrency(inv.total)}</strong></td>
              <td style="color:var(--success-text);font-weight:600;">${AHMS.UI.formatCurrency(inv.paidAmount)}</td>
              <td style="color:${inv.balanceAmount > 0 ? 'var(--danger-text)' : 'var(--text-muted)'};font-weight:600;">${AHMS.UI.formatCurrency(inv.balanceAmount)}</td>
              <td>${AHMS.UI.statusBadge(inv.status)}</td>
              <td>
                <div style="display:flex;gap:5px;flex-wrap:wrap;">
                  <button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-view-inv" data-id="${inv.id}" title="View / Print">
                    <i data-lucide="eye"></i>
                  </button>
                  ${inv.balanceAmount > 0 && inv.status !== 'Refunded' ? `
                    <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-pay-inv" data-id="${inv.id}">
                      <i data-lucide="indian-rupee"></i> Pay
                    </button>
                  ` : ''}
                  <button class="btn-ahms btn-sm-ahms btn-sage btn-print-inv" data-id="${inv.id}" title="Print / Download PDF">
                    <i data-lucide="printer"></i>
                  </button>
                  ${isAdmin && inv.paidAmount > 0 && inv.status !== 'Refunded' ? `
                    <button class="btn-ahms btn-sm-ahms btn-danger-ahms btn-refund-inv" data-id="${inv.id}" title="Refund">
                      <i data-lucide="rotate-ccw"></i>
                    </button>
                  ` : ''}
                </div>
              </td>
            </tr>
          `;
        }).join('');

        tbody.querySelectorAll('.btn-view-inv').forEach((b) => b.addEventListener('click', () => this.openInvoiceDetailModal(b.dataset.id, () => this.render(container, options))));
        tbody.querySelectorAll('.btn-pay-inv').forEach((b) => b.addEventListener('click', () => this.openRecordPaymentModal(b.dataset.id, () => this.render(container, options))));
        tbody.querySelectorAll('.btn-print-inv').forEach((b) => b.addEventListener('click', () => AHMS.UI.printInvoice(b.dataset.id)));
        tbody.querySelectorAll('.btn-refund-inv').forEach((b) => b.addEventListener('click', () => {
          AHMS.UI.confirmDialog('Process Refund', `Refund full paid amount for invoice ${b.dataset.id}?`, () => {
            AHMS.Data.refundInvoice(b.dataset.id, 'Approved by Super Admin');
            AHMS.UI.showToast('Refund Processed', `Invoice ${b.dataset.id} marked as Refunded.`, 'warning');
            this.render(container, options);
          }, 'Confirm Refund', true);
        }));
        AHMS.UI.refreshIcons();
      };

      renderInvoiceRows();

      container.querySelector('#bill-search')?.addEventListener('input', renderInvoiceRows);
      container.querySelector('#bill-status-filter')?.addEventListener('change', renderInvoiceRows);
      container.querySelector('#btn-new-invoice')?.addEventListener('click', () => this.openCreateInvoiceModal(null, () => this.render(container, options)));
      container.querySelector('#btn-export-billing-csv')?.addEventListener('click', () => {
        const list = AHMS.Data.getInvoices();
        AHMS.UI.exportCSV(
          'hms-invoices-report.csv',
          ['Invoice #', 'Patient ID', 'Patient Name', 'Payer / TPA', 'Date', 'Subtotal', 'Discount', 'Tax', 'Total', 'Paid', 'Balance', 'Status', 'Payment Mode'],
          list.map((i) => {
            const p = AHMS.Data.getPatientById(i.patientId);
            return [i.id, i.patientId, p?.fullName || '', i.insuranceProvider || i.payerType || 'Self-Pay', i.date, i.subtotal, i.discount, i.taxAmount, i.total, i.paidAmount, i.balanceAmount, i.status, i.paymentMethod];
          })
        );
      });

      container.querySelectorAll('#billing-tabs .ahms-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          container.querySelectorAll('#billing-tabs .ahms-tab-btn').forEach((x) => x.classList.remove('active'));
          btn.classList.add('active');
          const tab = btn.dataset.tab;
          container.querySelector('#billing-tab-invoices').classList.toggle('hidden', tab !== 'invoices');
          container.querySelector('#billing-tab-payments').classList.toggle('hidden', tab !== 'payments');
        });
      });

      AHMS.UI.refreshIcons();
    },

    openCreateInvoiceModal(preselectPatientId = null, onSaved = null) {
      const patients = AHMS.Data.getPatients();
      const settings = AHMS.Data.getSettings();
      const treatments = settings.treatmentCategories || [];
      const insurers = settings.insuranceProviders || ['Self-Pay (Direct)'];
      let lineItems = [];

      const defaultPatId = preselectPatientId || (patients[0] ? patients[0].id : '');
      const defaultPat = AHMS.Data.getPatientById(defaultPatId);
      if (defaultPatId) {
        lineItems = AHMS.Data.suggestBillableItemsForPatient(defaultPatId);
      }

      AHMS.UI.openModal({
        title: 'Generate Itemized Hospital Invoice',
        icon: 'receipt',
        size: 'modal-xl',
        bodyHtml: `
          <div class="row g-3 mb-3">
            <div class="col-md-5">
              <label class="form-label-ahms">Select Patient <span class="req">*</span></label>
              <select id="inv-patient-select" class="form-select-ahms">
                ${patients.map((p) => `<option value="${p.id}" ${p.id === defaultPatId ? 'selected' : ''}>${AHMS.UI.esc(p.fullName)} (${p.id}) — ${AHMS.UI.esc(p.workflowStatus)}</option>`).join('')}
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label-ahms">Payer / Insurance TPA</label>
              <select id="inv-ins-provider" class="form-select-ahms">
                ${insurers.map((ins) => `<option value="${AHMS.UI.esc(ins)}" ${defaultPat?.insuranceProvider === ins ? 'selected' : ''}>${AHMS.UI.esc(ins)}</option>`).join('')}
              </select>
            </div>
            <div class="col-md-2">
              <label class="form-label-ahms">Invoice Date</label>
              <input type="date" id="inv-date" class="form-control-ahms" value="${new Date().toISOString().split('T')[0]}" />
            </div>
            <div class="col-md-2">
              <label class="form-label-ahms">Quick Procedure</label>
              <select id="inv-quick-treatment" class="form-select-ahms">
                <option value="">+ Add Service...</option>
                ${treatments.map((t) => `<option value="${t.id}">${AHMS.UI.esc(t.name)} (₹${t.price})</option>`).join('')}
              </select>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
            <strong style="font-size:13.5px;color:var(--forest-800);">Itemized Charges (Auto-synced from OPD, IPD Bed Days, OT, Diagnostics &amp; Pharmacy)</strong>
            <button type="button" class="btn-ahms btn-sm-ahms btn-sage" id="btn-add-inv-line">
              <i data-lucide="plus"></i> Add Custom Charge
            </button>
          </div>

          <div class="table-wrap mb-3" style="border:1px solid var(--border);border-radius:10px;">
            <table class="ahms-table">
              <thead>
                <tr>
                  <th style="width:150px;">Department</th>
                  <th>Description</th>
                  <th style="width:72px;">Qty</th>
                  <th style="width:110px;">Rate (₹)</th>
                  <th style="width:105px;">Amount</th>
                  <th style="width:44px;"></th>
                </tr>
              </thead>
              <tbody id="inv-items-tbody"></tbody>
            </table>
          </div>

          <div class="row g-3">
            <div class="col-md-6">
              <div class="row g-2">
                <div class="col-6">
                  <label class="form-label-ahms">Discount (₹)</label>
                  <input type="number" min="0" step="1" id="inv-discount" class="form-control-ahms" value="0" />
                </div>
                <div class="col-6">
                  <label class="form-label-ahms">GST Rate (%)</label>
                  <input type="number" min="0" max="28" step="0.5" id="inv-tax-rate" class="form-control-ahms" value="${settings.gstRate ?? 5}" />
                </div>
                <div class="col-6">
                  <label class="form-label-ahms">Payment / TPA Now (₹)</label>
                  <input type="number" min="0" step="1" id="inv-initial-pay" class="form-control-ahms" value="0" placeholder="0 = Pay Later" />
                  <div class="form-hint">Enter patient advance or TPA approved amt</div>
                </div>
                <div class="col-6">
                  <label class="form-label-ahms">Payment Method</label>
                  <select id="inv-pay-method" class="form-select-ahms">
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Insurance / TPA">Insurance / TPA</option>
                  </select>
                </div>
                <div class="col-12">
                  <button type="button" class="btn-ahms btn-sm-ahms btn-beige" id="btn-fill-full-payment">
                    Set Payment Now = Grand Total (Mark Paid)
                  </button>
                </div>
              </div>
            </div>
            <div class="col-md-6">
              <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px;">
                <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                  <span style="color:var(--text-secondary);">Subtotal</span>
                  <strong id="inv-sum-subtotal">₹0.00</strong>
                </div>
                <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                  <span style="color:var(--text-secondary);">Discount</span>
                  <span id="inv-sum-discount">- ₹0.00</span>
                </div>
                <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                  <span style="color:var(--text-secondary);">GST Tax</span>
                  <span id="inv-sum-tax">₹0.00</span>
                </div>
                <div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid var(--border);font-size:16px;">
                  <strong>Grand Total</strong>
                  <strong style="color:var(--forest-800);" id="inv-sum-total">₹0.00</strong>
                </div>
                <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:13px;">
                  <span style="color:var(--text-secondary);">Balance Due</span>
                  <strong style="color:var(--danger-text);" id="inv-sum-balance">₹0.00</strong>
                </div>
              </div>
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" id="inv-cancel-btn">Cancel</button>
          <button class="btn-ahms btn-primary-ahms" id="inv-save-btn"><i data-lucide="check"></i> Generate Invoice</button>
        `
      });

      const recalc = () => {
        const sub = lineItems.reduce((s, it) => s + (Number(it.qty) || 1) * (Number(it.rate) || 0), 0);
        const disc = Math.min(sub, Math.max(0, Number(document.getElementById('inv-discount').value) || 0));
        const rate = Math.max(0, Number(document.getElementById('inv-tax-rate').value) || 0);
        const tax = Math.round(((sub - disc) * rate / 100) * 100) / 100;
        const tot = Math.round((sub - disc + tax) * 100) / 100;
        const paid = Math.min(tot, Math.max(0, Number(document.getElementById('inv-initial-pay').value) || 0));
        const bal = Math.max(0, Math.round((tot - paid) * 100) / 100);

        document.getElementById('inv-sum-subtotal').textContent = AHMS.UI.formatCurrency(sub);
        document.getElementById('inv-sum-discount').textContent = '- ' + AHMS.UI.formatCurrency(disc);
        document.getElementById('inv-sum-tax').textContent = AHMS.UI.formatCurrency(tax);
        document.getElementById('inv-sum-total').textContent = AHMS.UI.formatCurrency(tot);
        document.getElementById('inv-sum-balance').textContent = AHMS.UI.formatCurrency(bal);
        return tot;
      };

      const renderLines = () => {
        const tbody = document.getElementById('inv-items-tbody');
        if (!lineItems.length) {
          tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:16px;">No unbilled items auto-detected. Click "Add Custom Charge" above.</td></tr>`;
          recalc();
          return;
        }
        const cats = ['Registration', 'Consultation', 'Laboratory', 'Radiology', 'Cardiology', 'IPD Room & Bed', 'Surgery / OT', 'Medicine', 'Treatment', 'Other'];
        tbody.innerHTML = lineItems.map((it, idx) => `
          <tr>
            <td>
              <select class="form-select-ahms line-cat" data-idx="${idx}" style="padding:5px 8px;font-size:12.5px;">
                ${cats.map((c) => `<option value="${c}" ${it.category === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </td>
            <td><input type="text" class="form-control-ahms line-desc" data-idx="${idx}" value="${AHMS.UI.esc(it.description)}" style="padding:5px 8px;font-size:12.5px;" /></td>
            <td><input type="number" min="1" class="form-control-ahms line-qty" data-idx="${idx}" value="${it.qty || 1}" style="padding:5px 6px;font-size:12.5px;" /></td>
            <td><input type="number" min="0" class="form-control-ahms line-rate" data-idx="${idx}" value="${it.rate || 0}" style="padding:5px 6px;font-size:12.5px;" /></td>
            <td><strong>${AHMS.UI.formatCurrency((Number(it.qty) || 1) * (Number(it.rate) || 0))}</strong></td>
            <td><button type="button" class="icon-btn line-del" data-idx="${idx}" style="color:var(--danger-text);"><i data-lucide="trash-2"></i></button></td>
          </tr>
        `).join('');

        tbody.querySelectorAll('.line-cat').forEach((el) => el.addEventListener('change', (e) => { lineItems[e.target.dataset.idx].category = e.target.value; }));
        tbody.querySelectorAll('.line-desc').forEach((el) => el.addEventListener('input', (e) => { lineItems[e.target.dataset.idx].description = e.target.value; }));
        tbody.querySelectorAll('.line-qty').forEach((el) => el.addEventListener('input', (e) => {
          const i = e.target.dataset.idx;
          lineItems[i].qty = Math.max(1, Number(e.target.value) || 1);
          lineItems[i].amount = lineItems[i].qty * (Number(lineItems[i].rate) || 0);
          renderLines();
        }));
        tbody.querySelectorAll('.line-rate').forEach((el) => el.addEventListener('input', (e) => {
          const i = e.target.dataset.idx;
          lineItems[i].rate = Math.max(0, Number(e.target.value) || 0);
          lineItems[i].amount = (Number(lineItems[i].qty) || 1) * lineItems[i].rate;
          renderLines();
        }));
        tbody.querySelectorAll('.line-del').forEach((el) => el.addEventListener('click', (e) => {
          const i = Number(e.currentTarget.dataset.idx);
          lineItems.splice(i, 1);
          renderLines();
        }));
        AHMS.UI.refreshIcons();
        recalc();
      };

      renderLines();

      document.getElementById('inv-patient-select')?.addEventListener('change', (e) => {
        lineItems = AHMS.Data.suggestBillableItemsForPatient(e.target.value);
        const p = AHMS.Data.getPatientById(e.target.value);
        if (p?.insuranceProvider) {
          document.getElementById('inv-ins-provider').value = p.insuranceProvider;
        }
        renderLines();
      });

      document.getElementById('inv-quick-treatment')?.addEventListener('change', (e) => {
        const trt = treatments.find((t) => t.id === e.target.value);
        if (trt) {
          lineItems.push({ category: 'Treatment', description: `${trt.name} (${trt.duration})`, qty: 1, rate: trt.price, amount: trt.price });
          renderLines();
          e.target.value = '';
        }
      });

      document.getElementById('btn-add-inv-line')?.addEventListener('click', () => {
        lineItems.push({ category: 'Other', description: 'Additional Hospital Service', qty: 1, rate: 250, amount: 250 });
        renderLines();
      });

      ['inv-discount', 'inv-tax-rate', 'inv-initial-pay'].forEach((id) => {
        document.getElementById(id)?.addEventListener('input', recalc);
      });

      document.getElementById('btn-fill-full-payment')?.addEventListener('click', () => {
        const tot = recalc();
        document.getElementById('inv-initial-pay').value = tot;
        recalc();
      });

      document.getElementById('inv-cancel-btn')?.addEventListener('click', AHMS.UI.closeModal);

      document.getElementById('inv-save-btn')?.addEventListener('click', () => {
        const patId = document.getElementById('inv-patient-select').value;
        if (!patId) {
          AHMS.UI.showToast('Patient Required', 'Please select a patient.', 'warning');
          return;
        }
        if (!lineItems.length) {
          AHMS.UI.showToast('No Items', 'Add at least one billable item to generate an invoice.', 'warning');
          return;
        }
        const finalItems = lineItems.map((it) => ({
          ...it,
          qty: Number(it.qty) || 1,
          rate: Number(it.rate) || 0,
          amount: (Number(it.qty) || 1) * (Number(it.rate) || 0)
        }));
        const insProv = document.getElementById('inv-ins-provider').value;
        const payMethod = document.getElementById('inv-pay-method').value;
        const initPay = Number(document.getElementById('inv-initial-pay').value) || 0;

        const inv = AHMS.Data.createInvoice({
          patientId: patId,
          date: document.getElementById('inv-date').value,
          insuranceProvider: insProv,
          payerType: insProv === 'Self-Pay (Direct)' ? 'Self-Pay (Direct)' : 'Insurance / TPA Cashless',
          insuranceCoveredAmount: payMethod === 'Insurance / TPA' ? initPay : 0,
          items: finalItems,
          discount: Number(document.getElementById('inv-discount').value) || 0,
          taxRate: Number(document.getElementById('inv-tax-rate').value) || 0,
          initialPayment: initPay,
          paymentMethod: payMethod
        });
        AHMS.UI.closeModal();
        AHMS.UI.showToast('Invoice Generated', `${inv.id} created (${AHMS.UI.formatCurrency(inv.total)}).`, 'success');
        if (onSaved) onSaved(inv);
      });
    },

    openRecordPaymentModal(invoiceId, onPaid = null) {
      const inv = AHMS.Data.getInvoices().find((i) => i.id === invoiceId);
      if (!inv) return;
      const pat = AHMS.Data.getPatientById(inv.patientId);

      AHMS.UI.openModal({
        title: `Collect Payment / TPA Settlement — ${inv.id}`,
        icon: 'indian-rupee',
        size: 'modal-sm',
        bodyHtml: `
          <div style="background:var(--surface);padding:12px 14px;border-radius:10px;margin-bottom:14px;font-size:13px;">
            <div><strong>Patient:</strong> ${AHMS.UI.esc(pat?.fullName || inv.patientId)}</div>
            <div style="display:flex;justify-content:space-between;margin-top:6px;">
              <span>Invoice Total: <strong>${AHMS.UI.formatCurrency(inv.total)}</strong></span>
              <span>Balance Due: <strong style="color:var(--danger-text);">${AHMS.UI.formatCurrency(inv.balanceAmount)}</strong></span>
            </div>
          </div>
          <div class="mb-3">
            <label class="form-label-ahms">Amount Receiving (₹) <span class="req">*</span></label>
            <input type="number" id="pay-amount" class="form-control-ahms" min="1" max="${inv.balanceAmount}" step="0.5" value="${inv.balanceAmount}" />
            <div class="form-hint">Enter less than balance for partial / co-pay settlement.</div>
          </div>
          <div class="mb-3">
            <label class="form-label-ahms">Payment Method <span class="req">*</span></label>
            <select id="pay-method" class="form-select-ahms">
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Insurance / TPA">Insurance / TPA Settlement</option>
            </select>
          </div>
          <div class="mb-2">
            <label class="form-label-ahms">Transaction / TPA Claim Ref ID</label>
            <input type="text" id="pay-ref" class="form-control-ahms" placeholder="e.g. UPI-83920192 or TPA-CLAIM-01" />
          </div>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" id="pay-cancel">Cancel</button>
          <button class="btn-ahms btn-primary-ahms" id="pay-confirm"><i data-lucide="check-circle-2"></i> Record Payment</button>
        `
      });

      document.getElementById('pay-cancel')?.addEventListener('click', AHMS.UI.closeModal);
      document.getElementById('pay-confirm')?.addEventListener('click', () => {
        try {
          const amt = Number(document.getElementById('pay-amount').value);
          const method = document.getElementById('pay-method').value;
          const ref = document.getElementById('pay-ref').value.trim();
          const updated = AHMS.Data.recordPayment(invoiceId, amt, method, ref);
          AHMS.UI.closeModal();
          AHMS.UI.showToast('Payment Recorded', `${AHMS.UI.formatCurrency(amt)} received via ${method}. Status: ${updated.status}.`, 'success');
          if (onPaid) onPaid(updated);
        } catch (err) {
          AHMS.UI.showToast('Payment Error', err.message, 'danger');
        }
      });
    },

    openInvoiceDetailModal(invoiceId, onUpdated = null) {
      const inv = AHMS.Data.getInvoices().find((i) => i.id === invoiceId);
      if (!inv) return;
      const pat = AHMS.Data.getPatientById(inv.patientId);
      const pays = AHMS.Data.getPayments().filter((p) => p.invoiceId === inv.id);

      AHMS.UI.openModal({
        title: `Invoice Details — ${inv.id}`,
        icon: 'file-text',
        size: 'modal-lg',
        bodyHtml: `
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;background:var(--surface);padding:14px;border-radius:10px;margin-bottom:14px;">
            <div>
              <div style="font-weight:700;font-size:15px;">${AHMS.UI.esc(pat?.fullName || inv.patientId)}</div>
              <small style="color:var(--text-secondary);">${AHMS.UI.esc(inv.patientId)} | Ph: ${AHMS.UI.esc(pat?.mobile || '—')} | Payer: ${AHMS.UI.esc(inv.insuranceProvider || 'Self-Pay')}</small>
            </div>
            <div style="text-align:right;">
              ${AHMS.UI.statusBadge(inv.status)}
              <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">Date: ${AHMS.UI.formatDate(inv.date)}</div>
            </div>
          </div>
          <table class="ahms-table mb-3">
            <thead><tr><th>Department</th><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
            <tbody>
              ${(inv.items || []).map((it) => `
                <tr>
                  <td><span class="status-badge badge-sage">${AHMS.UI.esc(it.category)}</span></td>
                  <td>${AHMS.UI.esc(it.description)}</td>
                  <td>${it.qty || 1}</td>
                  <td>${AHMS.UI.formatCurrency(it.rate)}</td>
                  <td><strong>${AHMS.UI.formatCurrency(it.amount)}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div style="max-width:300px;margin-left:auto;background:var(--surface);padding:12px 14px;border-radius:10px;font-size:13px;">
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Subtotal:</span><span>${AHMS.UI.formatCurrency(inv.subtotal)}</span></div>
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Discount:</span><span>- ${AHMS.UI.formatCurrency(inv.discount)}</span></div>
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;"><span>GST (${inv.taxRate || 0}%):</span><span>${AHMS.UI.formatCurrency(inv.taxAmount)}</span></div>
            <div style="display:flex;justify-content:space-between;padding-top:6px;border-top:1px solid var(--border);font-size:15px;"><strong>Total:</strong><strong>${AHMS.UI.formatCurrency(inv.total)}</strong></div>
            <div style="display:flex;justify-content:space-between;margin-top:4px;color:var(--success-text);"><span>Paid / TPA:</span><strong>${AHMS.UI.formatCurrency(inv.paidAmount)}</strong></div>
            <div style="display:flex;justify-content:space-between;color:var(--danger-text);"><span>Balance:</span><strong>${AHMS.UI.formatCurrency(inv.balanceAmount)}</strong></div>
          </div>
          ${pays.length ? `
            <h5 style="font-size:13.5px;margin:16px 0 8px;">Payment &amp; TPA History</h5>
            <table class="ahms-table">
              <thead><tr><th>Receipt</th><th>Date</th><th>Type</th><th>Method</th><th>Ref</th><th>Amount</th></tr></thead>
              <tbody>
                ${pays.map((p) => `<tr><td>${AHMS.UI.esc(p.id)}</td><td>${AHMS.UI.formatDate(p.date)}</td><td>${AHMS.UI.esc(p.type)}</td><td>${AHMS.UI.esc(p.method)}</td><td>${AHMS.UI.esc(p.reference)}</td><td><strong>${AHMS.UI.formatCurrency(p.amount)}</strong></td></tr>`).join('')}
              </tbody>
            </table>
          ` : ''}
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" id="inv-det-close">Close</button>
          <button class="btn-ahms btn-sage" id="inv-det-print"><i data-lucide="printer"></i> Print / Save PDF</button>
          ${inv.balanceAmount > 0 && inv.status !== 'Refunded' ? `<button class="btn-ahms btn-primary-ahms" id="inv-det-pay"><i data-lucide="indian-rupee"></i> Record Payment</button>` : ''}
        `
      });

      document.getElementById('inv-det-close')?.addEventListener('click', AHMS.UI.closeModal);
      document.getElementById('inv-det-print')?.addEventListener('click', () => AHMS.UI.printInvoice(inv.id));
      document.getElementById('inv-det-pay')?.addEventListener('click', () => {
        AHMS.UI.closeModal();
        this.openRecordPaymentModal(inv.id, onUpdated);
      });
    }
  };

  AHMS.Billing = Billing;
})(window.AHMS);
