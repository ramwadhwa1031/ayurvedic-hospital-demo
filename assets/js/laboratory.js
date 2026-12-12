/* ==========================================================================
   ApexCare HMS — Diagnostics Module (Pathology, Radiology & Cardiology Queue, IndexedDB Upload)
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const Laboratory = {
    renderRoute(route, container) {
      switch (route) {
        case 'lab-dashboard': this.renderDashboard(container); break;
        case 'lab-queue': this.renderQueue(container); break;
        case 'lab-reports': this.renderPublishedReports(container); break;
        default: this.renderDashboard(container);
      }
    },

    /* ======================================================================
       A. DIAGNOSTICS DASHBOARD
       ====================================================================== */
    renderDashboard(container) {
      const orders = AHMS.Data.getLabOrders();
      const newReq = orders.filter((o) => o.status === 'Test Requested').length;
      const samplePend = orders.filter((o) => o.status === 'Sample / Scan Pending').length;
      const collected = orders.filter((o) => o.status === 'Sample Collected / Scan Done').length;
      const processing = orders.filter((o) => o.status === 'Processing').length;
      const ready = orders.filter((o) => o.status === 'Report Ready').length;
      const pendingTotal = orders.length - ready;
      const radPending = orders.filter((o) => ['Radiology', 'Cardiology'].includes(o.modality) && o.status !== 'Report Ready').length;

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Diagnostics Center Dashboard</h1>
            <p class="page-subtitle">Manage Pathology labs, Digital Radiology (X-Ray / USG / CT) &amp; Cardiology imaging workflows</p>
          </div>
          <div class="page-actions">
            <button class="btn-ahms btn-primary-ahms" id="lab-dash-open-q"><i data-lucide="flask-conical"></i> Open Diagnostic Queue (${pendingTotal} pending)</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div><div class="kpi-label">New Requests</div><div class="kpi-value">${newReq}</div><div class="kpi-sub">Just ordered by consultants</div></div>
            <div class="kpi-icon warning"><i data-lucide="bell-ring"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Sample / Scan Pending</div><div class="kpi-value">${samplePend}</div><div class="kpi-sub">${radPending} Radiology / Cardiology</div></div>
            <div class="kpi-icon beige"><i data-lucide="test-tube-2"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Collected / Scanned</div><div class="kpi-value">${collected}</div><div class="kpi-sub">Ready for analysis</div></div>
            <div class="kpi-icon info"><i data-lucide="droplets"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Processing</div><div class="kpi-value">${processing}</div><div class="kpi-sub">Analyzing / Reporting</div></div>
            <div class="kpi-icon purple"><i data-lucide="microscope"></i></div>
          </div>
          <div class="kpi-card">
            <div><div class="kpi-label">Reports Completed</div><div class="kpi-value">${ready}</div><div class="kpi-sub">Published to Doctor &amp; Patient</div></div>
            <div class="kpi-icon sage"><i data-lucide="file-check-2"></i></div>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="flask-conical"></i> Pending Pathology &amp; Radiology Orders</div>
            <button class="btn-ahms btn-sm-ahms btn-sage" id="lab-dash-view-all">Full Diagnostic Queue</button>
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead><tr><th>Order ID</th><th>Patient</th><th>Doctor</th><th>Study &amp; Modality</th><th>Priority</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${orders.filter((o) => o.status !== 'Report Ready').length === 0 ? `
                  <tr><td colspan="7"><div class="empty-state"><i data-lucide="check-circle-2"></i><h5>All Diagnostic Orders Completed!</h5><p>New orders placed by Doctors will automatically appear here.</p></div></td></tr>
                ` : orders.filter((o) => o.status !== 'Report Ready').map((o) => {
                  const pat = AHMS.Data.getPatientById(o.patientId);
                  const doc = AHMS.Data.getDoctorById(o.doctorId);
                  return `
                    <tr>
                      <td><code>${o.id}</code></td>
                      <td><strong>${AHMS.UI.esc(pat?.fullName || o.patientId)}</strong><br/><small style="color:var(--text-muted);">${o.patientId}</small></td>
                      <td>${AHMS.UI.esc(doc?.name || o.doctorId)}</td>
                      <td><strong>${AHMS.UI.esc(o.testName)}</strong> ${AHMS.UI.statusBadge(o.modality || 'Pathology')}</td>
                      <td>${AHMS.UI.priorityBadge(o.priority)}</td>
                      <td>${AHMS.UI.statusBadge(o.status)}</td>
                      <td>
                        <button class="btn-ahms btn-sm-ahms btn-primary-ahms btn-lab-upload-quick" data-id="${o.id}">
                          <i data-lucide="upload"></i> Enter / Upload Report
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

      container.querySelector('#lab-dash-open-q')?.addEventListener('click', () => AHMS.App.navigate('lab-queue'));
      container.querySelector('#lab-dash-view-all')?.addEventListener('click', () => AHMS.App.navigate('lab-queue'));
      container.querySelectorAll('.btn-lab-upload-quick').forEach((b) => b.addEventListener('click', () => this.openReportUploadModal(b.dataset.id, () => this.renderDashboard(container))));
      AHMS.UI.refreshIcons();
    },

    /* ======================================================================
       B & C. LAB & RADIOLOGY QUEUE & STATUS PROGRESSION
       ====================================================================== */
    renderQueue(container) {
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Pathology, Radiology &amp; Cardiology Queue</h1>
            <p class="page-subtitle">Update sample/imaging statuses step-by-step and publish structured or uploaded PDF/DICOM/image reports</p>
          </div>
        </div>

        <div class="ahms-card">
          <div class="ahms-card-header">
            <div class="ahms-card-title"><i data-lucide="list-checks"></i> All Diagnostic Orders</div>
            <div class="filter-bar" style="margin:0;">
              <input type="text" id="lab-q-search" class="form-control-ahms search-input" placeholder="Search patient, order ID, test..." />
              <select id="lab-q-modality" class="form-select-ahms" style="width:150px;">
                <option value="">All Modalities</option>
                <option value="Pathology">Pathology</option>
                <option value="Radiology">Radiology</option>
                <option value="Cardiology">Cardiology</option>
              </select>
              <select id="lab-q-status" class="form-select-ahms" style="width:215px;">
                <option value="">All Statuses</option>
                ${AHMS.Data.LAB_STATUSES.map((s) => `<option value="${s}">${s}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="ahms-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Test / Imaging &amp; Reason</th>
                  <th>Priority</th>
                  <th>Order Date</th>
                  <th>Workflow Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="lab-queue-tbody"></tbody>
            </table>
          </div>
        </div>
      `;

      const renderRows = () => {
        const q = (container.querySelector('#lab-q-search')?.value || '').toLowerCase();
        const mod = container.querySelector('#lab-q-modality')?.value || '';
        const st = container.querySelector('#lab-q-status')?.value || '';
        const list = AHMS.Data.getLabOrders().filter((o) => {
          const pat = AHMS.Data.getPatientById(o.patientId);
          const hay = `${o.id} ${o.patientId} ${pat?.fullName || ''} ${o.testName}`.toLowerCase();
          if (q && !hay.includes(q)) return false;
          if (mod && (o.modality || 'Pathology') !== mod) return false;
          if (st && o.status !== st) return false;
          return true;
        });

        const tbody = container.querySelector('#lab-queue-tbody');
        if (!list.length) {
          tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><i data-lucide="flask-conical"></i><h5>No diagnostic orders matching filter</h5></div></td></tr>`;
          AHMS.UI.refreshIcons();
          return;
        }

        tbody.innerHTML = list.map((o, idx) => {
          const pat = AHMS.Data.getPatientById(o.patientId);
          const doc = AHMS.Data.getDoctorById(o.doctorId);
          const isPending = o.status !== 'Report Ready';
          return `
            <tr>
              <td><code>${o.id}</code></td>
              <td><strong>${AHMS.UI.esc(pat?.fullName || o.patientId)}</strong><br/><small style="color:var(--text-muted);">${o.patientId}</small></td>
              <td>${AHMS.UI.esc(doc?.name || o.doctorId)}</td>
              <td>
                <strong>${AHMS.UI.esc(o.testName)}</strong> ${AHMS.UI.statusBadge(o.modality || 'Pathology')}
                <div style="font-size:11.5px;color:var(--text-muted);">${AHMS.UI.esc(o.clinicalReason || 'Routine')} ${o.instructions ? `· ${AHMS.UI.esc(o.instructions)}` : ''}</div>
              </td>
              <td>${AHMS.UI.priorityBadge(o.priority)}</td>
              <td>${AHMS.UI.formatDate(o.orderDate)}</td>
              <td>
                <select class="form-select-ahms lab-status-sel" data-id="${o.id}" style="padding:5px 8px;font-size:12px;min-width:190px;" data-tour="${idx === 0 || isPending ? 'lab-status-select' : ''}">
                  ${AHMS.Data.LAB_STATUSES.map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </td>
              <td>
                <div style="display:flex;gap:5px;flex-wrap:wrap;">
                  <button class="btn-ahms btn-sm-ahms ${isPending ? 'btn-primary-ahms' : 'btn-sage'} btn-open-upload" data-id="${o.id}" data-tour="${isPending ? 'btn-lab-upload-report' : ''}">
                    <i data-lucide="${isPending ? 'upload' : 'pencil'}"></i> ${isPending ? 'Upload Report' : 'Update Report'}
                  </button>
                  ${o.reportId ? `
                    <button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-preview-rep" data-rep="${o.reportId}" title="Preview / Download"><i data-lucide="eye"></i></button>
                  ` : ''}
                </div>
              </td>
            </tr>
          `;
        }).join('');

        tbody.querySelectorAll('.lab-status-sel').forEach((sel) => sel.addEventListener('change', (e) => {
          AHMS.Data.updateLabOrderStatus(e.target.dataset.id, e.target.value);
          AHMS.UI.showToast('Status Updated', `${e.target.dataset.id} → ${e.target.value}`, 'info');
          renderRows();
        }));
        tbody.querySelectorAll('.btn-open-upload').forEach((b) => b.addEventListener('click', () => this.openReportUploadModal(b.dataset.id, renderRows)));
        tbody.querySelectorAll('.btn-preview-rep').forEach((b) => b.addEventListener('click', () => this.openReportPreviewModal(b.dataset.rep)));
        AHMS.UI.refreshIcons();
      };

      renderRows();
      container.querySelector('#lab-q-search')?.addEventListener('input', renderRows);
      container.querySelector('#lab-q-modality')?.addEventListener('change', renderRows);
      container.querySelector('#lab-q-status')?.addEventListener('change', renderRows);
    },

    /* ======================================================================
       D. UPLOAD / ENTER DIAGNOSTIC REPORT MODAL (IndexedDB + Parameter Table)
       ====================================================================== */
    openReportUploadModal(orderId, onPublished = null) {
      const order = AHMS.Data.getLabOrders().find((o) => o.id === orderId);
      if (!order) return;
      const pat = AHMS.Data.getPatientById(order.patientId);
      const existingRep = order.reportId ? AHMS.Data.getLabReports().find((r) => r.id === order.reportId) : null;
      const testTemplate = (AHMS.Data.getSettings().labTestCatalog || []).find((t) => t.id === order.testId || t.code === order.testCode);

      let params = existingRep?.parameters?.length
        ? JSON.parse(JSON.stringify(existingRep.parameters))
        : (testTemplate?.parameters || [{ name: order.testName, unit: 'units', range: 'Normal' }]).map((p) => ({
            name: p.name,
            result: '',
            unit: p.unit || '',
            range: p.range || '',
            flag: 'Normal'
          }));

      let uploadedFilePayload = null;

      AHMS.UI.openModal({
        title: `${existingRep ? 'Update' : 'Publish'} ${order.modality || 'Diagnostic'} Report — ${order.testName}`,
        icon: 'file-up',
        size: 'modal-lg',
        bodyHtml: `
          <div style="background:var(--sage-50);border:1px solid var(--sage-200);border-radius:10px;padding:10px 14px;margin-bottom:14px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:13px;">
            <div><strong>Patient:</strong> ${AHMS.UI.esc(pat?.fullName || order.patientId)} (${order.patientId})</div>
            <div><strong>Modality:</strong> ${AHMS.UI.esc(order.modality || 'Pathology')} · <strong>Order:</strong> ${order.id} ${existingRep ? `· v${existingRep.version}` : ''}</div>
          </div>

          <div class="row g-3 mb-3">
            <div class="col-md-4">
              <label class="form-label-ahms">Report Date</label>
              <input type="date" id="lr-date" class="form-control-ahms" value="${existingRep?.reportDate || new Date().toISOString().split('T')[0]}" />
            </div>
            <div class="col-md-8">
              <label class="form-label-ahms">Upload Report / Scan Image (PDF / JPG / PNG — stored in IndexedDB)</label>
              <input type="file" id="lr-file" class="form-control-ahms" accept=".pdf,image/png,image/jpeg,image/jpg" />
              <div class="form-hint" id="lr-file-hint">${existingRep?.fileName ? `Currently attached: ${AHMS.UI.esc(existingRep.fileName)}` : 'Optional: attach scanned PDF, X-Ray image, or ECG strip.'}</div>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:13.5px;color:var(--forest-800);">Structured Parameters / Imaging Findings</strong>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn-ahms btn-sm-ahms btn-beige" id="btn-autofill-demo-results"><i data-lucide="sparkles"></i> Auto-Fill Sample Values</button>
              <button type="button" class="btn-ahms btn-sm-ahms btn-sage" id="btn-add-param-row"><i data-lucide="plus"></i> Add Row</button>
            </div>
          </div>

          <div class="table-wrap mb-3" style="border:1px solid var(--border);border-radius:10px;">
            <table class="ahms-table">
              <thead>
                <tr>
                  <th>Parameter / Anatomical Region</th>
                  <th style="width:150px;">Result / Finding</th>
                  <th style="width:85px;">Unit</th>
                  <th style="width:130px;">Reference Range</th>
                  <th style="width:105px;">Flag</th>
                  <th style="width:40px;"></th>
                </tr>
              </thead>
              <tbody id="lr-params-tbody"></tbody>
            </table>
          </div>

          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label-ahms">Clinical Findings / Radiologist Impression</label>
              <textarea id="lr-obs" class="form-textarea-ahms" placeholder="Summary interpretation / impression of study...">${AHMS.UI.esc(existingRep?.observations || '')}</textarea>
            </div>
            <div class="col-md-6">
              <label class="form-label-ahms">Technician / QC Notes</label>
              <textarea id="lr-notes" class="form-textarea-ahms" placeholder="Analyzer QC, modality protocol, sample notes...">${AHMS.UI.esc(existingRep?.technicianNotes || '')}</textarea>
            </div>
            ${existingRep ? `
              <div class="col-12">
                <label class="form-label-ahms">Version Update Reason</label>
                <input type="text" id="lr-ver-note" class="form-control-ahms" placeholder="e.g. Corrected value after re-run / addendum" />
              </div>
            ` : ''}
          </div>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Cancel</button>
          <button class="btn-ahms btn-primary-ahms" id="btn-publish-lab-report" data-tour="btn-publish-report">
            <i data-lucide="check-circle-2"></i> Publish Report to Doctor &amp; Patient
          </button>
        `
      });

      const renderParamRows = () => {
        const tbody = document.getElementById('lr-params-tbody');
        tbody.innerHTML = params.map((pm, idx) => `
          <tr>
            <td><input class="form-control-ahms pm-name" data-idx="${idx}" value="${AHMS.UI.esc(pm.name)}" style="padding:5px 8px;font-size:12.5px;" /></td>
            <td><input class="form-control-ahms pm-result" data-idx="${idx}" value="${AHMS.UI.esc(pm.result)}" placeholder="Value / Finding" style="padding:5px 8px;font-size:12.5px;font-weight:700;" /></td>
            <td><input class="form-control-ahms pm-unit" data-idx="${idx}" value="${AHMS.UI.esc(pm.unit)}" style="padding:5px 8px;font-size:12.5px;" /></td>
            <td><input class="form-control-ahms pm-range" data-idx="${idx}" value="${AHMS.UI.esc(pm.range)}" style="padding:5px 8px;font-size:12.5px;" /></td>
            <td>
              <select class="form-select-ahms pm-flag" data-idx="${idx}" style="padding:5px 6px;font-size:12.5px;">
                <option value="Normal" ${pm.flag === 'Normal' ? 'selected' : ''}>Normal</option>
                <option value="High" ${pm.flag === 'High' ? 'selected' : ''}>High</option>
                <option value="Low" ${pm.flag === 'Low' ? 'selected' : ''}>Low</option>
              </select>
            </td>
            <td><button type="button" class="icon-btn pm-del" data-idx="${idx}" style="color:var(--danger-text);"><i data-lucide="trash-2"></i></button></td>
          </tr>
        `).join('');

        tbody.querySelectorAll('.pm-name').forEach((el) => el.addEventListener('input', (e) => { params[e.target.dataset.idx].name = e.target.value; }));
        tbody.querySelectorAll('.pm-result').forEach((el) => el.addEventListener('input', (e) => { params[e.target.dataset.idx].result = e.target.value; }));
        tbody.querySelectorAll('.pm-unit').forEach((el) => el.addEventListener('input', (e) => { params[e.target.dataset.idx].unit = e.target.value; }));
        tbody.querySelectorAll('.pm-range').forEach((el) => el.addEventListener('input', (e) => { params[e.target.dataset.idx].range = e.target.value; }));
        tbody.querySelectorAll('.pm-flag').forEach((el) => el.addEventListener('change', (e) => { params[e.target.dataset.idx].flag = e.target.value; }));
        tbody.querySelectorAll('.pm-del').forEach((el) => el.addEventListener('click', (e) => {
          params.splice(Number(e.currentTarget.dataset.idx), 1);
          renderParamRows();
        }));
        AHMS.UI.refreshIcons();
      };

      renderParamRows();

      document.getElementById('btn-add-param-row')?.addEventListener('click', () => {
        params.push({ name: 'New Parameter', result: '', unit: '', range: '', flag: 'Normal' });
        renderParamRows();
      });

      document.getElementById('btn-autofill-demo-results')?.addEventListener('click', () => {
        params = params.map((p, i) => {
          let val = 'Normal', flag = 'Normal';
          const n = p.name.toLowerCase();
          if (n.includes('hemoglobin')) val = '13.8';
          else if (n.includes('wbc')) val = '7,800';
          else if (n.includes('rbc')) val = '4.9';
          else if (n.includes('platelet')) val = '2.4';
          else if (n.includes('esr')) { val = '26'; flag = 'High'; }
          else if (n.includes('fasting')) { val = '118'; flag = 'High'; }
          else if (n.includes('post-prandial')) { val = '156'; flag = 'High'; }
          else if (n.includes('hba1c')) { val = '6.8'; flag = 'High'; }
          else if (n.includes('bilirubin')) val = '0.8';
          else if (n.includes('sgot')) val = '34';
          else if (n.includes('sgpt')) { val = '61'; flag = 'High'; }
          else if (n.includes('phosphatase')) val = '98';
          else if (n.includes('albumin')) val = '4.3';
          else if (n.includes('creatinine')) val = '0.9';
          else if (n.includes('urea')) val = '24';
          else if (n.includes('troponin')) val = '0.01';
          else if (n.includes('lung')) val = 'Bilateral lung fields clear; no consolidation';
          else if (n.includes('cardiac silhouette')) val = 'Normal size and contour';
          else if (n.includes('costophrenic')) val = 'Sharp and clear bilaterally';
          else if (n.includes('liver echotexture')) { val = 'Mildly increased (Grade I Fatty Liver)'; flag = 'High'; }
          else if (n.includes('lvef')) val = '60';
          else val = String(10 + i * 5);
          return { ...p, result: val, flag };
        });
        renderParamRows();
        const obsEl = document.getElementById('lr-obs');
        if (obsEl && !obsEl.value.trim()) {
          obsEl.value = order.modality === 'Radiology'
            ? 'Normal study; no acute cardiopulmonary abnormality detected. Correlate clinically.'
            : 'Values verified on calibrated diagnostic analyzer. Correlate clinically.';
        }
        AHMS.UI.showToast('Sample Results Filled', 'You can edit any finding or flag before publishing.', 'info');
      });

      document.getElementById('lr-file')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          uploadedFilePayload = { name: file.name, type: file.type, size: file.size, dataUrl: reader.result };
          document.getElementById('lr-file-hint').innerHTML = `<strong style="color:var(--forest-700);">Ready to save in IndexedDB:</strong> ${AHMS.UI.esc(file.name)} (${Math.round(file.size / 1024)} KB)`;
        };
        reader.readAsDataURL(file);
      });

      document.getElementById('btn-publish-lab-report')?.addEventListener('click', async () => {
        const filledParams = params.filter((p) => p.name.trim() && p.result.trim());
        if (!filledParams.length && !uploadedFilePayload && !existingRep?.fileId) {
          AHMS.UI.showToast('Result Required', 'Enter at least one finding/parameter or upload a PDF/Image report.', 'warning');
          return;
        }
        try {
          const rep = await AHMS.Data.publishLabReport({
            labOrderId: order.id,
            reportDate: document.getElementById('lr-date').value,
            observations: document.getElementById('lr-obs').value.trim(),
            technicianNotes: document.getElementById('lr-notes').value.trim(),
            parameters: filledParams,
            versionNote: document.getElementById('lr-ver-note')?.value.trim() || ''
          }, uploadedFilePayload);

          AHMS.UI.closeModal();
          AHMS.UI.showToast('Report Published', `${rep.id} is now visible in Doctor’s dashboard & Patient Portal.`, 'success');
          if (onPublished) onPublished(rep);
        } catch (err) {
          AHMS.UI.showToast('Publish Failed', err.message, 'danger');
        }
      });
    },

    /* ======================================================================
       E. PUBLISHED REPORTS ARCHIVE
       ====================================================================== */
    renderPublishedReports(container) {
      const reports = AHMS.Data.getLabReports();
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Published Diagnostic Reports Archive</h1>
            <p class="page-subtitle">Preview, download, print, update Pathology &amp; Radiology reports, and inspect full version history</p>
          </div>
        </div>

        <div class="ahms-card">
          <div class="table-wrap">
            <table class="ahms-table">
              <thead><tr><th>Report ID</th><th>Order ID</th><th>Patient</th><th>Study &amp; Modality</th><th>Date</th><th>Version</th><th>Attachment</th><th>Actions</th></tr></thead>
              <tbody>
                ${reports.length === 0 ? `<tr><td colspan="8"><div class="empty-state"><p>No published reports yet.</p></div></td></tr>` : reports.map((r) => {
                  const p = AHMS.Data.getPatientById(r.patientId);
                  return `
                    <tr>
                      <td><code>${r.id}</code></td>
                      <td><small>${r.labOrderId}</small></td>
                      <td><strong>${AHMS.UI.esc(p?.fullName || r.patientId)}</strong><br/><small style="color:var(--text-muted);">${r.patientId}</small></td>
                      <td><strong>${AHMS.UI.esc(r.testName)}</strong><br/>${AHMS.UI.statusBadge(r.modality || 'Pathology')}</td>
                      <td>${AHMS.UI.formatDate(r.reportDate)}</td>
                      <td><span class="status-badge badge-sage">v${r.version || 1}</span></td>
                      <td>${r.fileName ? `<span class="status-badge badge-info">${AHMS.UI.esc(r.fileName)}</span>` : '<small style="color:var(--text-muted);">Structured Report</small>'}</td>
                      <td>
                        <div style="display:flex;gap:5px;">
                          <button class="btn-ahms btn-sm-ahms btn-outline-ahms btn-rep-prev" data-id="${r.id}" title="Preview & Versions"><i data-lucide="eye"></i> Preview</button>
                          <button class="btn-ahms btn-sm-ahms btn-sage btn-rep-upd" data-ord="${r.labOrderId}" title="Update Report"><i data-lucide="pencil"></i></button>
                          <button class="btn-ahms btn-sm-ahms btn-beige" onclick="AHMS.UI.printLabReport('${r.id}')" title="Print / Download"><i data-lucide="printer"></i></button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelectorAll('.btn-rep-prev').forEach((b) => b.addEventListener('click', () => this.openReportPreviewModal(b.dataset.id)));
      container.querySelectorAll('.btn-rep-upd').forEach((b) => b.addEventListener('click', () => this.openReportUploadModal(b.dataset.ord, () => this.renderPublishedReports(container))));
      AHMS.UI.refreshIcons();
    },

    async openReportPreviewModal(reportId) {
      const rep = AHMS.Data.getLabReports().find((r) => r.id === reportId);
      if (!rep) return;
      const pat = AHMS.Data.getPatientById(rep.patientId);
      const fileRec = rep.fileId ? await AHMS.Storage.FileStore.getFile(rep.fileId) : null;

      AHMS.UI.openModal({
        title: `Diagnostic Report Preview — ${rep.testName} (${rep.id})`,
        icon: 'file-check-2',
        size: 'modal-lg',
        bodyHtml: `
          <div style="display:flex;justify-content:space-between;background:var(--surface);padding:12px 14px;border-radius:10px;margin-bottom:14px;">
            <div><strong>Patient:</strong> ${AHMS.UI.esc(pat?.fullName || rep.patientId)} (${rep.patientId})</div>
            <div><strong>Modality:</strong> ${AHMS.UI.esc(rep.modality || 'Pathology')} | <strong>Order:</strong> ${rep.labOrderId} | <strong>Date:</strong> ${AHMS.UI.formatDate(rep.reportDate)} | <strong>v${rep.version || 1}</strong></div>
          </div>

          ${(rep.parameters && rep.parameters.length) ? `
            <table class="ahms-table mb-3">
              <thead><tr><th>Parameter / Component</th><th>Finding / Result</th><th>Unit</th><th>Reference Range</th><th>Flag</th></tr></thead>
              <tbody>
                ${rep.parameters.map((p) => `
                  <tr>
                    <td><strong>${AHMS.UI.esc(p.name)}</strong></td>
                    <td><strong>${AHMS.UI.esc(p.result)}</strong></td>
                    <td>${AHMS.UI.esc(p.unit)}</td>
                    <td>${AHMS.UI.esc(p.range)}</td>
                    <td>${AHMS.UI.statusBadge(p.flag)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          ${fileRec ? `
            <div style="margin-bottom:14px;padding:12px;background:var(--sage-50);border:1px solid var(--sage-200);border-radius:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong>Attached Document / Scan: ${AHMS.UI.esc(fileRec.name)}</strong>
                <a href="${fileRec.dataUrl}" download="${AHMS.UI.esc(fileRec.name)}" class="btn-ahms btn-sm-ahms btn-primary-ahms"><i data-lucide="download"></i> Download File</a>
              </div>
              ${fileRec.type && fileRec.type.startsWith('image/') ? `<img src="${fileRec.dataUrl}" alt="Uploaded report" style="max-width:100%;max-height:320px;border-radius:8px;" />` : `<embed src="${fileRec.dataUrl}" type="application/pdf" width="100%" height="260px" />`}
            </div>
          ` : ''}

          <div style="font-size:13px;margin-bottom:14px;">
            <div><strong>Findings / Impression:</strong> ${AHMS.UI.esc(rep.observations || '—')}</div>
            <div><strong>Technical Notes:</strong> ${AHMS.UI.esc(rep.technicianNotes || '—')}</div>
            ${rep.doctorFollowUpNote ? `<div style="margin-top:6px;padding:8px 10px;background:var(--sage-50);border-radius:8px;"><strong>Doctor Follow-Up Note:</strong> ${AHMS.UI.esc(rep.doctorFollowUpNote)}</div>` : ''}
          </div>

          <div style="border-top:1px solid var(--border);padding-top:10px;">
            <strong style="font-size:12.5px;color:var(--text-muted);text-transform:uppercase;">Report Version History</strong>
            <ul style="margin:6px 0 0;padding-left:18px;font-size:12.5px;color:var(--text-secondary);">
              ${(rep.versionHistory || []).map((v) => `<li><strong>v${v.version}</strong> (${AHMS.UI.formatDate(v.date)}) by ${AHMS.UI.esc(v.updatedBy)} — ${AHMS.UI.esc(v.note)}</li>`).join('')}
            </ul>
          </div>
        `,
        footerHtml: `
          <button class="btn-ahms btn-outline-ahms" onclick="AHMS.UI.closeModal()">Close</button>
          <button class="btn-ahms btn-primary-ahms" onclick="AHMS.UI.printLabReport('${rep.id}')"><i data-lucide="printer"></i> Print / Download PDF</button>
        `
      });
    }
  };

  AHMS.Laboratory = Laboratory;
})(window.AHMS);
