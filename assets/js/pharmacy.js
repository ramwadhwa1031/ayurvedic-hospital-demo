/* ==========================================================================
   PrakritiCare AHMS — Pharmacy / Medical Department Module
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  function daysUntil(dateStr) {
    if (!dateStr) return 999;
    const diff = new Date(dateStr).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  const Pharmacy = {
    renderRoute(route, container) {
      switch (route) {
        case 'ph-dashboard': this.renderDashboard(container); break;
        case 'ph-prescriptions': this.renderPrescriptionQueue(container); break;
        case 'ph-inventory': this.renderInventory(container); break;
        case 'ph-movements': this.renderStockMovements(container); break;
        default: this.renderDashboard(container);
      }
    },

    /* ======================================================================
       A. PHARMACY DASHBOARD
       ====================================================================== */
    renderDashboard(container) {
      const rxs = AHMS.Data.getPrescriptions();
      const meds = AHMS.Data.getMedicinesWithStock();
      const pending = rxs.filter((r) => r.status === 'Pending');
      const preparing = rxs.filter((r) => r.status === 'Preparing');
      const dispensed = rxs.filter((r) => r.status === 'Dispensed');
      const lowStock = meds.filter((m) => m.stockQty > 0 && m.stockQty <= m.minStock);
      const outStock = meds.filter((m) => m.stockQty <= 0);
      const expiringSoon = meds.filter((m) => daysUntil(m.expiryDate) <= 45);

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Ayurvedic Pharmacy Dashboard</h1>
            <p class="page-subtitle">Verify prescriptions, dispense Ayurvedic formulations, and monitor real-time stock & expiry alerts</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-sage" id="ph-dash-inv"><i data-lucide="package"></i> Manage Inventory</button>
            <button class="btn-ahms btn-primary-ahms" id="ph-dash-rx"><i data-lucide="clipboard-check"></i> New Prescriptions (${pending.length + preparing.length})</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div><div class="kpi-label">New Prescriptions</div><div class="kpi-value">${pending.length}</div><div class="kpi-sub">Awaiting verification</div></div>
            <div class="kpi-icon warning"><i data-lucide="file-plus"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Being Prepared</div><div class="kpi-value">${preparing.length}</div><div class="kpi-sub">Packaging in progress</div></div>
            <div class="kpi-icon info"><i data-lucide="package-open"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Dispensed Orders</div><div class="kpi-value">${dispensed.length}</div><div class="kpi-sub">Stock deducted & billed</div></div>
            <div class="kpi-icon sage"><i data-lucide="check-circle-2"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Low-Stock Alerts</div><div class="kpi-value" style="color:${lowStock.length ? 'var(--warning-text)' : 'inherit'};">${lowStock.length}</div><div class="kpi-sub">At or below min stock</div></div>
            <div class="kpi-icon beige"><i data-lucide="alert-triangle"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Out-of-Stock</div><div class="kpi-value" style="color:${outStock.length ? 'var(--danger-text)' : 'inherit'};">${outStock.length}</div><div class="kpi-sub">${expiringSoon.length} expiring within 45 days</div></div>
            <div class="kpi-icon danger"><i data-lucide="package-x"></i></div>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-lg-7">
            <div class="ahms-card">
              <div class="ahms-card-header">
                <div class="ahms-card-title"><i data-lucide="clipboard-list"></i> Pending Medicine Orders</div>
                <button class="btn-ahms btn-sm-ahms btn-sage" id="ph-dash-all-rx">Open Queue</button>
              </div>
              <div class="ahms-card-body">
                ${pending.length + preparing.length === 0 ? `
                  <div class="empty-state"><i data-lucide="check-circle-2"></i><h5>All prescriptions dispensed!</h5><p>New doctor prescriptions appear here automatically.</p></div>
                ` : [...pending, ...preparing].map((rx) => {
                  const pat = AHMS.Data.getPatientById(rx.patientId);
                  const doc = AHMS.Data.getDoctorById(rx.doctorId);
                  return `
                    <div style="padding:12px;background:var(--surface);border:1px solid var(--border);border-radius:10px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
                      <div>
                        <strong>${AHMS.UI.esc(pat?.fullName || rx.patientId)}</strong> <code>${rx.id}</code> ${AHMS.UI.statusBadge(rx.status)}
                        <div style="font-size:12px;color:var(--text-secondary);">Dr: ${AHMS.UI.esc(doc?.name || rx.doctorId)} · ${rx.items.length} medicine(s): ${rx.items.map((i) => AHMS.UI.esc(i.medicineName)).join(', ')}</div>
                      </div>
                      <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-dash-dispense" data-id="${rx.id}">
                        <i data-lucide="pill"></i> Verify & Dispense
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
                <div class="ahms-card-title"><i data-lucide="alert-triangle"></i> Stock & Expiry Alerts</div>
              </div>
              <div class="ahms-card-body">
                ${[...outStock, ...lowStock, ...expiringSoon].length === 0 ? '<p style="color:var(--text-muted);">Inventory is healthy.</p>' : `
                  ${outStock.map((m) => `<div class="form-warning" style="background:var(--danger-bg);color:var(--danger-text);border-color:#F5C6C2;"><strong>OUT OF STOCK:</strong> ${AHMS.UI.esc(m.name)} (Batch ${m.batchNumber})</div>`).join('')}
                  ${lowStock.map((m) => `<div class="form-warning"><strong>LOW STOCK:</strong> ${AHMS.UI.esc(m.name)} — Only ${m.stockQty} left (Min: ${m.minStock})</div>`).join('')}
                  ${expiringSoon.map((m) => `<div class="form-warning" style="background:var(--purple-bg);color:var(--purple-text);border-color:#D7CCF5;"><strong>EXPIRING SOON:</strong> ${AHMS.UI.esc(m.name)} (Batch ${m.batchNumber}) expires in ${daysUntil(m.expiryDate)} days</div>`).join('')}
                `}
              </div>
            </div>
          </div>
        </div>
      `;

      container.querySelector('#ph-dash-rx')?.addEventListener('click', () => AHMS.App.navigate('ph-prescriptions'));
      container.querySelector('#ph-dash-all-rx')?.addEventListener('click', () => AHMS.App.navigate('ph-prescriptions'));
      container.querySelector('#ph-dash-inv')?.addEventListener('click', () => AHMS.App.navigate('ph-inventory'));
      container.querySelectorAll('.btn-dash-dispense').forEach((b) => b.addEventListener('click', () => this.openDispenseModal(b.dataset.id, () => this.renderDashboard(container))));
      AHMS.UI.refreshIcons();
    },

    /* ======================================================================
       B & C. PRESCRIPTION QUEUE & DISPENSING WORKFLOW
       ====================================================================== */
    renderPrescriptionQueue(container) {
      const rxs = AHMS.Data.getPrescriptions();
      const subs = AHMS.Data.getSubstitutions();

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Pharmacy Prescription Queue</h1>
            <p class="page-subtitle">Verify availability, request substitutions if needed, dispense medicines & auto-deduct inventory</p>
          </div>
        </div>

        <div class="ahms-card mb-3">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="clipboard-check"></i> Doctor Prescriptions (${rxs.length})</div>
            <select id="ph-rx-filter" class="form-select-ahms" style="width:170px;">
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Preparing">Preparing</option>
              <option value="Dispensed">Dispensed</option>
            </select>
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead>
                <tr><th>Prescription ID</th><th>Patient</th><th>Doctor</th><th>Date</th><th>Medicines</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody id="ph-rx-tbody"></tbody>
            </table>
          </div>
        </div>

        ${subs.length ? `
          <div class="ahms-card">
            <div class="ahms-card-header"><div class="ahms-card-title"><i data-lucide="repeat"></i> Substitution Requests Log (${subs.length})</div></div>
            <div class="table-wrap">
              <table class="ahms-table">
                <thead><tr><th>ID</th><th>Rx #</th><th>Original → Proposed</th><th>Reason</th><th>Status</th></tr></thead>
                <tbody>
                  ${subs.map((s) => `
                    <tr>
                      <td><code>${s.id}</code></td>
                      <td><code>${s.prescriptionId}</code></td>
                      <td><strong>${AHMS.UI.esc(s.originalMedicine)}</strong> → <strong style="color:var(--forest-700);">${AHMS.UI.esc(s.proposedMedicine)}</strong></td>
                      <td>${AHMS.UI.esc(s.reason)}</td>
                      <td>${AHMS.UI.statusBadge(s.status)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}
      `;

      const renderRows = () => {
        const st = container.querySelector('#ph-rx-filter')?.value || '';
        const list = AHMS.Data.getPrescriptions().filter((r) => !st || r.status === st);
        const tbody = container.querySelector('#ph-rx-tbody');

        if (!list.length) {
          tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><p>No prescriptions found.</p></div></td></tr>`;
          return;
        }

        tbody.innerHTML = list.map((rx, idx) => {
          const pat = AHMS.Data.getPatientById(rx.patientId);
          const doc = AHMS.Data.getDoctorById(rx.doctorId);
          const isPending = rx.status !== 'Dispensed';
          return `
            <tr>
              <td><code>${rx.id}</code></td>
              <td><strong>${AHMS.UI.esc(pat?.fullName || rx.patientId)}</strong><br/><small style="color:var(--text-muted);">${rx.patientId}</small></td>
              <td>${AHMS.UI.esc(doc?.name || rx.doctorId)}</td>
              <td>${AHMS.UI.formatDate(rx.date)}</td>
              <td>
                ${rx.items.map((it) => `<div style="font-size:12.5px;"><strong>${AHMS.UI.esc(it.medicineName)}</strong> × ${it.quantity} <small style="color:var(--text-muted);">(${AHMS.UI.esc(it.dosage)}, ${AHMS.UI.esc(it.timing || 'After Food')})</small></div>`).join('')}
              </td>
              <td>${AHMS.UI.statusBadge(rx.status)}</td>
              <td>
                <div style="display:flex;gap:5px;flex-wrap:wrap;">
                  ${isPending ? `
                    <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-open-dispense" data-id="${rx.id}" data-tour="${isPending ? 'btn-pharmacy-dispense' : ''}">
                      <i data-lucide="pill"></i> Verify & Dispense
                    </button>
                  ` : `
                    <button class="btn-ahms btn-sm-ahms btn-sage" onclick="AHMS.UI.printPharmacyReceipt('${rx.id}')" data-tour="${idx === 0 ? 'btn-pharmacy-receipt' : ''}">
                      <i data-lucide="printer"></i> Print Receipt
                    </button>
                  `}
                </div>
              </td>
            </tr>
          `;
        }).join('');

        tbody.querySelectorAll('.btn-open-dispense').forEach((b) => b.addEventListener('click', () => this.openDispenseModal(b.dataset.id, renderRows)));
        AHMS.UI.refreshIcons();
      };

      renderRows();
      container.querySelector('#ph-rx-filter')?.addEventListener('change', renderRows);
    },

    openDispenseModal(rxId, onDone = null) {
      const rx = AHMS.Data.getPrescriptions().find((r) => r.id === rxId);
      if (!rx) return;
      const pat = AHMS.Data.getPatientById(rx.patientId);
      const doc = AHMS.Data.getDoctorById(rx.doctorId);
      const stockList = AHMS.Data.getMedicinesWithStock();

      const workingItems = rx.items.map((it) => {
        const st = stockList.find((m) => m.id === it.medicineId);
        const availStock = st ? st.stockQty : 0;
        return {
          ...it,
          currentStock: availStock,
          available: availStock >= Number(it.quantity)
        };
      });

      AHMS.UI.openModal({
        title: `Verify & Dispense Prescription — ${rx.id}`,
        icon: 'pill',
        size: 'modal-lg',
        bodyHtml: `
          <div style="background:var(--sage-50);border:1px solid var(--sage-200);border-radius:10px;padding:12px 14px;margin-bottom:14px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:13px;">
            <div><strong>Patient:</strong> ${AHMS.UI.esc(pat?.fullName || rx.patientId)} (${rx.patientId})</div>
            <div><strong>Physician:</strong> ${AHMS.UI.esc(doc?.name || rx.doctorId)} | <strong>Date:</strong> ${AHMS.UI.formatDate(rx.date)}</div>
          </div>

          <div class="table-wrap mb-3" style="border:1px solid var(--border);border-radius:10px;">
            <table class="ahms-table">
              <thead><tr><th>Available</th><th>Medicine</th><th>Dosage & Instructions</th><th>In Stock</th><th style="width:85px;">Dispense Qty</th><th>Amount</th><th>Substitute</th></tr></thead>
              <tbody id="disp-items-tbody"></tbody>
            </table>
          </div>

          <div class="mb-2">
            <label class="form-label-ahms">Dispensing & Counseling Notes</label>
            <textarea id="disp-notes" class="form-textarea-ahms" placeholder="e.g. Explained warm water dosage instructions to patient...">${AHMS.UI.esc(rx.dispensingNotes || '')}</textarea>
          </div>
          <div id="disp-error-box" class="form-warning hidden" style="background:var(--danger-bg);color:var(--danger-text);border-color:#F5C6C2;"></div>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button>
          <button class="btn-ahms btn-beige" id="btn-mark-preparing"><i data-lucide="package-open"></i> Mark Preparing</button>
          <button class="btn-ahms btn-primary-ahms" id="btn-confirm-dispense" data-tour="btn-confirm-dispense"><i data-lucide="check-circle-2"></i> Dispense Medicines & Deduct Stock</button>
        `
      });

      const renderItems = () => {
        const tbody = document.getElementById('disp-items-tbody');
        tbody.innerHTML = workingItems.map((it, idx) => {
          const insufficient = it.available && Number(it.quantity) > it.currentStock;
          return `
            <tr>
              <td><input type="checkbox" class="disp-avail" data-idx="${idx}" ${it.available ? 'checked' : ''} /></td>
              <td>
                <strong>${AHMS.UI.esc(it.medicineName)}</strong>
                <div style="font-size:11.5px;color:var(--text-muted);">${AHMS.UI.esc(it.category || '')}</div>
              </td>
              <td><small>${AHMS.UI.esc(it.dosage)} · ${AHMS.UI.esc(it.frequency)} (${AHMS.UI.esc(it.timing || 'After Food')})<br/>${AHMS.UI.esc(it.instructions || '')}</small></td>
              <td>
                <strong style="color:${it.currentStock <= 0 ? 'var(--danger-text)' : it.currentStock < it.quantity ? 'var(--warning-text)' : 'var(--forest-700)'};">${it.currentStock}</strong>
                ${insufficient ? `<div style="font-size:11px;color:var(--danger-text);">Insufficient!</div>` : ''}
              </td>
              <td><input type="number" min="0" max="${it.currentStock}" class="form-control-ahms disp-qty" data-idx="${idx}" value="${it.quantity}" ${!it.available ? 'disabled' : ''} style="padding:5px 7px;" /></td>
              <td><strong>${AHMS.UI.formatCurrency(it.available ? (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0) : 0)}</strong></td>
              <td>
                <button type="button" class="btn-ahms btn-sm-ahms btn-outline-ahms btn-req-sub" data-idx="${idx}" title="Request Doctor Substitution">Sub</button>
              </td>
            </tr>
          `;
        }).join('');

        tbody.querySelectorAll('.disp-avail').forEach((cb) => cb.addEventListener('change', (e) => {
          workingItems[e.target.dataset.idx].available = e.target.checked;
          renderItems();
        }));
        tbody.querySelectorAll('.disp-qty').forEach((inp) => inp.addEventListener('input', (e) => {
          workingItems[e.target.dataset.idx].quantity = Math.max(0, Number(e.target.value) || 0);
          renderItems();
        }));
        tbody.querySelectorAll('.btn-req-sub').forEach((b) => b.addEventListener('click', () => {
          const item = workingItems[b.dataset.idx];
          const proposed = prompt(`Enter proposed Ayurvedic substitute for ${item.medicineName}:`, 'Ashwagandha Churna');
          if (!proposed) return;
          AHMS.Data.createSubstitutionRequest({
            prescriptionId: rx.id,
            patientId: rx.patientId,
            doctorId: rx.doctorId,
            originalMedicine: item.medicineName,
            proposedMedicine: proposed.trim(),
            reason: item.currentStock <= 0 ? 'Out of stock in pharmacy' : 'Batch availability substitution'
          });
          AHMS.UI.showToast('Substitution Requested', `Sent to ${doc?.name || 'Doctor'} for approval.`, 'info');
        }));
      };

      renderItems();

      document.getElementById('btn-mark-preparing')?.addEventListener('click', () => {
        AHMS.Data.updatePrescriptionStatus(rx.id, 'Preparing');
        AHMS.UI.closeModal();
        AHMS.UI.showToast('Status Updated', `${rx.id} marked as Preparing.`, 'info');
        if (onDone) onDone();
      });

      document.getElementById('btn-confirm-dispense')?.addEventListener('click', () => {
        const errBox = document.getElementById('disp-error-box');
        try {
          const notes = document.getElementById('disp-notes').value.trim();
          AHMS.Data.dispensePrescription(rx.id, workingItems, notes);
          AHMS.UI.closeModal();
          AHMS.UI.openModal({
            title: 'Medicines Dispensed & Stock Updated',
            icon: 'check-circle-2',
            size: 'modal-sm',
            bodyHtml: `<p style="margin:0;">Prescription <strong>${rx.id}</strong> dispensed to <strong>${AHMS.UI.esc(pat?.fullName || rx.patientId)}</strong>. Inventory quantities have been automatically deducted and patient status updated to <strong>Billing Pending</strong>.</p>`,
            footerHtml: `
              <button class="btn-ahms btn-outline-ahms" id="disp-done-close">Done</button>
              <button class="btn-ahms btn-primary-ahms" id="disp-done-print"><i data-lucide="printer"></i> Print Medicine Receipt</button>
            `
          });
          document.getElementById('disp-done-close')?.addEventListener('click', () => {
            AHMS.UI.closeModal();
            if (onDone) onDone();
          });
          document.getElementById('disp-done-print')?.addEventListener('click', () => {
            AHMS.UI.printPharmacyReceipt(rx.id);
            AHMS.UI.closeModal();
            if (onDone) onDone();
          });
        } catch (err) {
          errBox.textContent = err.message;
          errBox.classList.remove('hidden');
        }
      });
    },

    /* ======================================================================
       D. INVENTORY MANAGEMENT
       ====================================================================== */
    renderInventory(container) {
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Ayurvedic Pharmacy Inventory</h1>
            <p class="page-subtitle">Manage medicine batches, stock levels, pricing, low-stock alerts & expiry dates</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-primary-ahms" id="btn-add-inv-med"><i data-lucide="plus"></i> Add Medicine</button>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="package"></i> Medicine Stock Ledger</div>
            <div class="filter-bar" style="margin:0;">
              <input type="text" id="inv-search" class="form-control-ahms search-input" placeholder="Search medicine, brand, batch..." />
              <select id="inv-alert-filter" class="form-select-ahms" style="width:170px;">
                <option value="">All Items</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
                <option value="expiring">Expiring Soon</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead>
                <tr><th>ID</th><th>Medicine & Brand</th><th>Category</th><th>Batch</th><th>Purchase / Selling</th><th>Stock (Min)</th><th>Expiry</th><th>Actions</th></tr>
              </thead>
              <tbody id="inv-tbody"></tbody>
            </table>
          </div>
        </div>
      `;

      const renderRows = () => {
        const q = (container.querySelector('#inv-search')?.value || '').toLowerCase();
        const af = container.querySelector('#inv-alert-filter')?.value || '';
        const list = AHMS.Data.getMedicinesWithStock().filter((m) => {
          const hay = `${m.id} ${m.name} ${m.brand} ${m.batchNumber} ${m.category}`.toLowerCase();
          if (q && !hay.includes(q)) return false;
          if (af === 'low' && !(m.stockQty > 0 && m.stockQty <= m.minStock)) return false;
          if (af === 'out' && m.stockQty > 0) return false;
          if (af === 'expiring' && daysUntil(m.expiryDate) > 45) return false;
          return true;
        });

        const tbody = container.querySelector('#inv-tbody');
        tbody.innerHTML = list.map((m) => {
          const expDays = daysUntil(m.expiryDate);
          const stockBadge = m.stockQty <= 0 ? 'badge-danger' : m.stockQty <= m.minStock ? 'badge-warning' : 'badge-success';
          return `
            <tr>
              <td><code>${m.id}</code></td>
              <td><strong>${AHMS.UI.esc(m.name)}</strong><br/><small style="color:var(--text-muted);">${AHMS.UI.esc(m.brand)} · ${AHMS.UI.esc(m.unit)}</small></td>
              <td><small>${AHMS.UI.esc(m.category)}</small></td>
              <td><code>${AHMS.UI.esc(m.batchNumber)}</code><br/><small style="color:var(--text-muted);">${AHMS.UI.esc(m.manufacturer)}</small></td>
              <td>${AHMS.UI.formatCurrency(m.purchasePrice)} / <strong>${AHMS.UI.formatCurrency(m.sellingPrice)}</strong></td>
              <td><span class="status-badge ${stockBadge}">${m.stockQty} units</span><br/><small style="color:var(--text-muted);">Min: ${m.minStock}</small></td>
              <td>
                ${AHMS.UI.formatDate(m.expiryDate)}
                ${expDays <= 45 ? `<br/><span class="status-badge badge-danger">${expDays <= 0 ? 'Expired' : `${expDays}d left`}</span>` : ''}
              </td>
              <td>
                <div style="display:flex;gap:5px;">
                  <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-restock" data-id="${m.id}" title="Quick Restock +20">+20</button>
                  <button class="btn-ahms btn-sm-ahms btn-sage btn-edit-med" data-id="${m.id}" title="Edit"><i data-lucide="pencil"></i></button>
                </div>
              </td>
            </tr>
          `;
        }).join('');

        tbody.querySelectorAll('.btn-restock').forEach((b) => b.addEventListener('click', () => {
          AHMS.Data.adjustStock(b.dataset.id, 20, 'Quick Pharmacy Restock');
          AHMS.UI.showToast('Stock Replenished', 'Added +20 units to inventory.', 'success');
          renderRows();
        }));
        tbody.querySelectorAll('.btn-edit-med').forEach((b) => b.addEventListener('click', () => {
          const item = AHMS.Data.getMedicinesWithStock().find((x) => x.id === b.dataset.id);
          this.openMedicineModal(item, renderRows);
        }));
        AHMS.UI.refreshIcons();
      };

      renderRows();
      container.querySelector('#inv-search')?.addEventListener('input', renderRows);
      container.querySelector('#inv-alert-filter')?.addEventListener('change', renderRows);
      container.querySelector('#btn-add-inv-med')?.addEventListener('click', () => this.openMedicineModal(null, renderRows));
    },

    openMedicineModal(med = null, onSaved = null) {
      const cats = AHMS.Data.getSettings().medicineCategories || ['Churna', 'Vati / Guggulu', 'Kashayam', 'Taila'];
      const defaultExp = new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];

      AHMS.UI.openModal({
        title: med ? `Edit Medicine & Stock — ${med.name}` : 'Add Ayurvedic Medicine to Inventory',
        icon: 'package-plus',
        size: 'modal-lg',
        bodyHtml: `
          <div class="row g-3">
            <div class="col-md-6"><label class="form-label-ahms">Medicine Name *</label><input id="mf-name" class="form-control-ahms" value="${AHMS.UI.esc(med?.name || '')}" placeholder="e.g. Guduchi Satva" /></div>
            <div class="col-md-6"><label class="form-label-ahms">Brand *</label><input id="mf-brand" class="form-control-ahms" value="${AHMS.UI.esc(med?.brand || '')}" placeholder="e.g. Kottakkal AVS" /></div>
            <div class="col-md-5">
              <label class="form-label-ahms">Ayurvedic Category</label>
              <select id="mf-cat" class="form-select-ahms">
                ${cats.map((c) => `<option value="${AHMS.UI.esc(c)}" ${med?.category === c ? 'selected' : ''}>${AHMS.UI.esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="col-md-3"><label class="form-label-ahms">Pack / Unit</label><input id="mf-unit" class="form-control-ahms" value="${AHMS.UI.esc(med?.unit || '60 Tabs')}" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Batch Number *</label><input id="mf-batch" class="form-control-ahms" value="${AHMS.UI.esc(med?.batchNumber || 'AYU-2609')}" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Manufacturer</label><input id="mf-mfr" class="form-control-ahms" value="${AHMS.UI.esc(med?.manufacturer || med?.brand || '')}" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Purchase Price (₹)</label><input type="number" min="0" id="mf-pprice" class="form-control-ahms" value="${med?.purchasePrice ?? 100}" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Selling Price (₹) *</label><input type="number" min="0" id="mf-sprice" class="form-control-ahms" value="${med?.sellingPrice ?? 160}" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Stock Quantity *</label><input type="number" min="0" id="mf-qty" class="form-control-ahms" value="${med?.stockQty ?? 30}" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Minimum Stock Alert</label><input type="number" min="0" id="mf-min" class="form-control-ahms" value="${med?.minStock ?? 10}" /></div>
            <div class="col-md-4"><label class="form-label-ahms">Expiry Date *</label><input type="date" id="mf-exp" class="form-control-ahms" value="${AHMS.UI.esc(med?.expiryDate || defaultExp)}" /></div>
          </div>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button>
          <button class="btn-ahms btn-primary-ahms" id="mf-save"><i data-lucide="save"></i> Save Medicine</button>
        `
      });

      document.getElementById('mf-save')?.addEventListener('click', () => {
        const name = document.getElementById('mf-name').value.trim();
        if (!name) {
          AHMS.UI.showToast('Medicine Name Required', 'Please enter a medicine name.', 'warning');
          return;
        }
        AHMS.Data.saveMedicineAndStock({
          id: med?.id,
          name,
          brand: document.getElementById('mf-brand').value.trim() || 'Ayurveda House',
          category: document.getElementById('mf-cat').value,
          unit: document.getElementById('mf-unit').value.trim(),
          batchNumber: document.getElementById('mf-batch').value.trim(),
          manufacturer: document.getElementById('mf-mfr').value.trim(),
          purchasePrice: Number(document.getElementById('mf-pprice').value) || 0,
          sellingPrice: Number(document.getElementById('mf-sprice').value) || 0,
          stockQty: Math.max(0, Number(document.getElementById('mf-qty').value) || 0),
          minStock: Math.max(0, Number(document.getElementById('mf-min').value) || 10),
          expiryDate: document.getElementById('mf-exp').value
        });
        AHMS.UI.closeModal();
        AHMS.UI.showToast('Inventory Saved', `${name} updated in pharmacy stock.`, 'success');
        if (onSaved) onSaved();
      });
    },

    renderStockMovements(container) {
      const movs = AHMS.Data.getStockMovements();
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Stock Movement Audit History</h1>
            <p class="page-subtitle">Complete log of pharmacy restocks, dispensing deductions, and manual adjustments</p>
          </div>
        </div>
        <div class="ahms-card">
          <div class="table-wrap">
            <table class="ahms-table">
              <thead><tr><th>Date & Time</th><th>Medicine</th><th>Type</th><th>Qty Change</th><th>Balance After</th><th>Reference</th><th>Handled By</th></tr></thead>
              <tbody>
                ${movs.map((m) => `
                  <tr>
                    <td>${AHMS.UI.formatDateTime(m.date)}</td>
                    <td><strong>${AHMS.UI.esc(m.medicineName)}</strong></td>
                    <td><span class="status-badge ${m.qtyChange >= 0 ? 'badge-success' : 'badge-warning'}">${AHMS.UI.esc(m.type)}</span></td>
                    <td><strong style="color:${m.qtyChange >= 0 ? 'var(--success-text)' : 'var(--danger-text)'};">${m.qtyChange > 0 ? '+' + m.qtyChange : m.qtyChange}</strong></td>
                    <td><strong>${m.balanceAfter}</strong></td>
                    <td><code>${AHMS.UI.esc(m.reference)}</code></td>
                    <td>${AHMS.UI.esc(m.by)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      AHMS.UI.refreshIcons();
    }
  };

  AHMS.Pharmacy = Pharmacy;
})(window.AHMS);
