/* ==========================================================================
   PrakritiCare AHMS — Interactive Guided Demo Tour System
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const SEEN_KEY = 'ahms_tour_seen_roles';

  const ROLE_WELCOME = {
    receptionist: {
      title: 'Welcome to Receptionist Front Desk',
      desc: 'Follow our interactive 6-step product tour to register a patient, book an appointment, send them directly to the Doctor’s waiting queue, and generate GST invoices.'
    },
    doctor: {
      title: 'Welcome to Physician Clinical Workspace',
      desc: 'Take an 8-step guided tour through the live waiting queue, 8-tab patient history, Prakriti/Vikriti consultation form, Ayurvedic prescriptions, and lab test ordering.'
    },
    lab: {
      title: 'Welcome to Diagnostics & Laboratory Portal',
      desc: 'Walk through the 6-step lab workflow: view doctor test requests, update sample collection statuses, enter parameter flags or upload PDF/image reports, and publish live to doctors.'
    },
    pharmacy: {
      title: 'Welcome to Ayurvedic Pharmacy Department',
      desc: 'Explore the 5-step dispensing flow: verify incoming doctor prescriptions against real-time stock, dispense medicines with auto-stock deduction, and monitor low-stock & expiry alerts.'
    },
    admin: {
      title: 'Welcome to Super Admin Control Center',
      desc: 'Take a 5-step executive tour covering hospital KPIs, Doctor & Employee management, Master Data catalogues, Billing & Finance, and exportable CSV/Print reports.'
    },
    patient: {
      title: 'Welcome to the Patient Health Portal',
      desc: 'See how patients access their isolated medical profile, Ayurvedic consultations, prescriptions, downloadable lab reports, and invoices.'
    }
  };

  const ROLE_TOURS = {
    receptionist: [
      {
        route: 'rec-dashboard',
        selector: '[data-route="rec-patients"]',
        title: 'Open Patient Directory',
        text: 'Start here to manage all hospital patients, view complete chronological records, and register walk-in or new patients.',
        tip: 'Next step opens the Patients screen automatically.'
      },
      {
        route: 'rec-patients',
        selector: '[data-tour="btn-register-patient"]',
        title: 'Register a New Patient',
        text: 'Click "Register New Patient" to open the registration form with auto-generated Patient ID, automatic age calculation from DOB, and duplicate mobile detection.',
        tip: 'Try registering a demo patient or press Next to continue.'
      },
      {
        route: 'rec-patients',
        selector: '#patients-tbody',
        title: 'View History & Quick Actions',
        text: 'Every patient row tracks their live 12-stage hospital workflow status, complete medical history, edit form, and 1-click appointment booking.',
        tip: 'Changes here immediately sync with Doctor, Lab, Pharmacy & Billing.'
      },
      {
        route: 'rec-appointments',
        selector: '[data-tour="btn-book-apt"]',
        title: 'Schedule Appointments',
        text: 'Book appointments by selecting the patient, Ayurvedic department, physician, date/time, and priority level (Normal / High / Urgent).',
        tip: 'You can also book and immediately send a patient to the doctor in one click.'
      },
      {
        route: 'rec-appointments',
        selector: '[data-tour="btn-send-to-doctor"]',
        fallbackSelector: '#appointments-tbody',
        title: 'Click "Send to Doctor"',
        text: 'Clicking "Send to Doctor" changes the patient status to Sent to Doctor and instantly pushes them into the physician’s live waiting queue.',
        tip: 'After sending, switch to the Doctor role in the top DEMO MODE bar!'
      },
      {
        route: 'rec-queue',
        selector: '#demo-role-switcher',
        title: 'Live 12-Step Queue & Role Switcher',
        text: 'Monitor all 12 stages from Registration to Visit Completed. Use this DEMO MODE role switcher anytime during presentations to follow the patient across departments!',
        tip: 'Try switching to Doctor next to continue the end-to-end journey.'
      }
    ],
    doctor: [
      {
        route: 'doc-dashboard',
        selector: '[data-route="doc-queue"]',
        title: 'Open Doctor Patient Queue',
        text: 'All patients sent by Reception appear automatically in your Patient Queue with real-time waiting duration and urgency tags.',
        tip: 'We will open your live waiting queue next.'
      },
      {
        route: 'doc-queue',
        selector: '[data-tour="doctor-queue-card"]',
        fallbackSelector: '#main-content',
        title: 'Inspect Waiting Patient Card',
        text: 'Each waiting card displays Patient ID, age/gender, priority, previous visit indicator, appointment time, waiting duration, and reason for visit.',
        tip: 'Patients sent from Reception land here automatically.'
      },
      {
        route: 'doc-queue',
        selector: '[data-tour="btn-start-consultation"]',
        fallbackSelector: '#main-content',
        title: 'Click "Start Consultation"',
        text: 'Starting consultation updates the hospital queue to "Consultation in Progress" and opens the full 8-tab Ayurvedic clinical workspace.',
        tip: 'Clicking Next automatically launches the consultation workspace for you!'
      },
      {
        beforeStep: () => {
          const apt = AHMS.Data.getAppointments().find((a) => ['Sent to Doctor', 'Consultation in Progress', 'Waiting for Consultation'].includes(a.status));
          if (apt && !AHMS.Doctor.activeConsultationState) {
            AHMS.Doctor.openConsultation(apt.id, apt.patientId);
          } else if (!AHMS.Doctor.activeConsultationState) {
            const firstPat = AHMS.Data.getPatients()[0];
            if (firstPat) AHMS.Doctor.openConsultation(null, firstPat.id);
          }
        },
        route: 'doc-workspace',
        selector: '[data-tour="doc-patient-history"]',
        title: 'Review 8-Tab Patient Medical History',
        text: 'Inspect Overview timeline, Medical History, Previous Consultations, Prescriptions, Lab Reports, Allergies, Current Medications, and Billing History in one view.',
        tip: 'Click across any of the 8 tabs to review full context.'
      },
      {
        route: 'doc-workspace',
        selector: '[data-tour="doc-consultation-form"]',
        title: 'Record Diagnosis & Ayurvedic Prakriti',
        text: 'Capture Chief Complaint, Diagnosis, Prakriti (Vata/Pitta/Kapha), Vikriti, Agni, Ama, Sleep/Appetite/Bowel habits, Vitals (with auto-BMI), and Pathya/Vihara advice.',
        tip: 'Chief Complaint and Diagnosis are validated before completion.'
      },
      {
        route: 'doc-workspace',
        selector: '[data-tour="doc-prescription-section"]',
        title: 'Prescribe Ayurvedic Medicines',
        text: 'Pick formulations from the hospital medicine catalogue (with live stock visibility), set dosage, frequency, timing (before/after food), and quantity.',
        tip: 'Saved prescriptions appear immediately in the Pharmacy Queue!'
      },
      {
        route: 'doc-workspace',
        selector: '[data-tour="doc-lab-section"]',
        title: 'Recommend Laboratory Tests',
        text: 'Order CBC, LFT, Blood Sugar, Lipid Profile, or any configurable test with clinical reason and priority.',
        tip: 'Recommended tests appear immediately in the Lab Technician Queue!'
      },
      {
        route: 'doc-workspace',
        selector: '[data-tour="doc-complete-bar"]',
        title: 'Complete Consultation & Auto-Dispatch',
        text: 'Save as Draft anytime or click "Complete Consultation & Dispatch Orders" to finalize, print the prescription, and notify Lab & Pharmacy automatically.',
        tip: 'After completing, switch to Lab or Pharmacy in the DEMO MODE bar!'
      }
    ],
    lab: [
      {
        route: 'lab-dashboard',
        selector: '[data-route="lab-queue"]',
        title: 'Open New Test Requests',
        text: 'All tests ordered by physicians appear here immediately along with priority badges and clinical instructions.',
        tip: 'Next step navigates to your live Lab Test Queue.'
      },
      {
        route: 'lab-queue',
        selector: '#lab-queue-tbody',
        title: 'Select a Patient Test Request',
        text: 'Each row shows the Order ID, Patient details, referring Doctor, Test Name, Priority, and current processing stage.',
        tip: 'Notice Suresh Patel’s pending CBC & Blood Sugar tests ready for demo!'
      },
      {
        route: 'lab-queue',
        selector: '[data-tour="lab-status-select"]',
        fallbackSelector: '#lab-queue-tbody',
        title: 'Update Sample Status Step-by-Step',
        text: 'Progress samples through: Test Requested → Sample Collection Pending → Sample Collected → Processing → Report Ready.',
        tip: 'Marking "Sample Collected" sends a live notification to the Doctor.'
      },
      {
        route: 'lab-queue',
        selector: '[data-tour="btn-lab-upload-report"]',
        fallbackSelector: '#lab-queue-tbody',
        title: 'Enter Results or Upload PDF/Image Report',
        text: 'Click "Upload Report" to enter structured parameter values with High/Low/Normal flags (or use Auto-Fill) and optionally attach a PDF/JPG/PNG stored in IndexedDB.',
        tip: 'Clicking "Publish Report" syncs instantly to Doctor & Patient Portal!'
      },
      {
        route: 'lab-reports',
        selector: '#main-content',
        title: 'Manage Published Reports & Version History',
        text: 'Preview attached files, print/download reports, or update a report while maintaining a full version audit history (v1, v2...).',
        tip: 'Every report stays linked to its Patient ID and Lab Order ID.'
      },
      {
        route: 'lab-reports',
        selector: '#demo-role-switcher',
        title: 'Verify Report in Doctor & Patient Portals',
        text: 'Use the DEMO MODE role switcher to log into Doctor or Patient Portal and see your newly published lab report reflected immediately!',
        tip: 'Doctors can also add follow-up treatment notes directly on your report.'
      }
    ],
    pharmacy: [
      {
        route: 'ph-dashboard',
        selector: '[data-route="ph-prescriptions"]',
        title: 'Open New Prescriptions Queue',
        text: 'All Ayurvedic prescriptions submitted by physicians flow directly into your Pharmacy Prescription Queue.',
        tip: 'Next step opens the live Prescription Queue.'
      },
      {
        route: 'ph-prescriptions',
        selector: '[data-tour="btn-pharmacy-dispense"]',
        fallbackSelector: '#ph-rx-tbody',
        title: 'Verify Availability & Dispense Medicines',
        text: 'Click "Verify & Dispense" to inspect real-time stock per item, mark available/unavailable, request a doctor substitution if needed, and dispense with receipt printing.',
        tip: 'Dispensing automatically deducts inventory and prevents negative stock!'
      },
      {
        route: 'ph-inventory',
        selector: '#main-content',
        title: 'Manage Inventory, Batches & Expiry Alerts',
        text: 'Add/edit Ayurvedic medicines, track batch numbers, monitor low-stock & expiry alerts, and use "+20" for rapid restocking.',
        tip: 'All pricing updates sync automatically to Doctor prescriptions & Billing.'
      },
      {
        route: 'ph-movements',
        selector: '#main-content',
        title: 'Stock Movement Audit Trail',
        text: 'Every dispense, restock, and manual stock adjustment is recorded with before/after balances and prescription references.',
        tip: 'Full accountability across the entire medical department.'
      },
      {
        route: 'ph-prescriptions',
        selector: '#demo-role-switcher',
        title: 'Proceed to Reception Billing',
        text: 'Once medicines are dispensed, the patient automatically moves to "Billing Pending". Switch to Receptionist to generate the final itemized invoice!',
        tip: 'You have completed the Pharmacy tour.'
      }
    ],
    admin: [
      {
        route: 'admin-dashboard',
        selector: '.kpi-grid',
        title: 'Hospital Executive KPIs & Charts',
        text: 'Monitor total patients, appointments, active doctors, collected revenue, pending lab/pharmacy orders, and interactive Chart.js analytics.',
        tip: 'All metrics update dynamically as departments perform actions.'
      },
      {
        route: 'admin-doctors',
        selector: '#btn-add-doctor',
        title: 'Doctor & Employee Management',
        text: 'Add, edit, or deactivate Ayurvedic physicians and staff accounts (receptionists, lab techs, pharmacists) with role-based permissions.',
        tip: 'Added doctors appear immediately in Reception booking dropdowns.'
      },
      {
        route: 'admin-master',
        selector: '#master-tabs',
        title: 'Master Data Catalogues',
        text: 'Configure Laboratory Tests, Ayurvedic Medicines, Departments, Panchakarma Treatments, and Medicine Categories centrally.',
        tip: 'Changes propagate instantly to all clinical modules.'
      },
      {
        route: 'admin-billing',
        selector: '#btn-new-invoice',
        title: 'Centralized Billing & Finance',
        text: 'Review itemized GST invoices, revenue breakdown by service, payment history, partial payments, and refund processing.',
        tip: 'Supports Cash, UPI, Card, and Bank Transfer.'
      },
      {
        route: 'admin-reports',
        selector: '#rep-csv-btn',
        title: 'Reports, CSV Exports & Data Backup',
        text: 'Export Patient, Doctor, Revenue, Lab, and Pharmacy reports to CSV or Print. Visit Hospital Settings for JSON backup/import and Demo Data Reset.',
        tip: 'Tour complete — explore freely!'
      }
    ],
    patient: [
      {
        route: 'pat-dashboard',
        selector: '#demo-pat-switcher',
        title: 'Isolated Patient Portal (with Demo Switcher)',
        text: 'Patients see ONLY their own records. During client demos, use this preview selector to inspect any patient — including one you just registered!',
        tip: 'Try selecting a newly registered patient at the end of the journey.'
      },
      {
        route: 'pat-consultations',
        selector: '#main-content',
        title: 'Consultations & Ayurvedic Recommendations',
        text: 'Patients can review their Prakriti assessment, diagnosis, Pathya (dietary advice), Vihara (lifestyle plan), and follow-up dates.',
        tip: 'All clinical notes published by the doctor appear here.'
      },
      {
        route: 'pat-prescriptions',
        selector: '#main-content',
        title: 'Prescriptions & Dosage Instructions',
        text: 'View exact Ayurvedic dosages, before/after food timings, dispensing status, and print clean prescriptions anytime.',
        tip: 'Synced live with Doctor and Pharmacy.'
      },
      {
        route: 'pat-lab-reports',
        selector: '#main-content',
        title: 'Lab Tests & Downloadable Reports',
        text: 'Track pending lab tests, preview published results (with abnormal flags & doctor review notes), and download/print reports.',
        tip: 'Uploaded PDF/image files from IndexedDB open right here.'
      },
      {
        route: 'pat-billing',
        selector: '#main-content',
        title: 'Invoices & Online Payment',
        text: 'Review itemized bills, print/save PDF receipts, and pay pending balances via UPI, Card, or Cash.',
        tip: 'Payment immediately updates Admin & Receptionist financial dashboards!'
      }
    ]
  };

  let currentSteps = [];
  let currentIdx = 0;
  let isActive = false;

  function getSeenRoles() {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch (e) { return []; }
  }

  function markRoleSeen(role) {
    const seen = getSeenRoles();
    if (!seen.includes(role)) {
      seen.push(role);
      localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
    }
  }

  const GuidedTour = {
    checkFirstTimeWelcome(role) {
      const seen = getSeenRoles();
      if (!seen.includes(role)) {
        this.showWelcomeModal(role);
      }
    },

    showWelcomeModal(role) {
      const info = ROLE_WELCOME[role] || ROLE_WELCOME.admin;
      const root = document.getElementById('tour-overlay-root');
      if (!root) return;
      root.classList.remove('hidden');
      root.innerHTML = `
        <div class="tour-backdrop" id="tour-welcome-bg"></div>
        <div class="tour-welcome-card">
          <div class="tour-welcome-hero">
            <span class="demo-pill"><i data-lucide="compass"></i> INTERACTIVE PRODUCT GUIDE</span>
            <h3>${AHMS.UI.esc(info.title)}</h3>
          </div>
          <div class="tour-welcome-body">
            <p style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;margin:0 0 18px;">
              ${AHMS.UI.esc(info.desc)}
            </p>
            <div style="background:var(--sage-50);border:1px solid var(--sage-200);border-radius:10px;padding:10px 12px;font-size:12.5px;color:var(--forest-800);margin-bottom:18px;">
              <strong>Pro Tip:</strong> You can restart this guided tour anytime using the <strong>"Guided Tour"</strong> button in the top bar.
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;">
              <button class="btn-ahms btn-outline-ahms" id="btn-skip-welcome">Skip for Now</button>
              <button class="btn-ahms btn-primary-ahms" id="btn-take-tour"><i data-lucide="play"></i> Take a Product Tour</button>
            </div>
          </div>
        </div>
      `;
      AHMS.UI.refreshIcons();

      const closeWelcome = () => {
        markRoleSeen(role);
        root.classList.add('hidden');
        root.innerHTML = '';
      };

      document.getElementById('btn-skip-welcome')?.addEventListener('click', closeWelcome);
      document.getElementById('tour-welcome-bg')?.addEventListener('click', closeWelcome);
      document.getElementById('btn-take-tour')?.addEventListener('click', () => {
        markRoleSeen(role);
        this.start(role);
      });
    },

    start(role) {
      const targetRole = role || AHMS.Auth.getCurrentUser()?.role || 'admin';
      currentSteps = ROLE_TOURS[targetRole] || ROLE_TOURS.admin;
      currentIdx = 0;
      isActive = true;
      this.renderStep();
    },

    stop() {
      isActive = false;
      const root = document.getElementById('tour-overlay-root');
      if (root) {
        root.classList.add('hidden');
        root.innerHTML = '';
      }
    },

    renderStep() {
      if (!isActive || !currentSteps.length) return;
      const step = currentSteps[currentIdx];
      const root = document.getElementById('tour-overlay-root');
      if (!root) return;

      // Navigate or run prep callback if required
      if (typeof step.beforeStep === 'function') {
        step.beforeStep();
      } else if (step.route && AHMS.App.currentRoute !== step.route) {
        AHMS.App.navigate(step.route);
      }

      // Wait a tick for DOM render
      setTimeout(() => {
        let el = document.querySelector(step.selector);
        if (!el && step.fallbackSelector) {
          el = document.querySelector(step.fallbackSelector);
        }
        if (!el) el = document.getElementById('main-content');

        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }

        setTimeout(() => this.positionOverlay(el, step), 220);
      }, 100);
    },

    positionOverlay(el, step) {
      if (!isActive) return;
      const root = document.getElementById('tour-overlay-root');
      const rect = el ? el.getBoundingClientRect() : { top: 120, left: 200, width: 320, height: 60, right: 520, bottom: 180 };
      const pad = 6;
      const sTop = Math.max(4, rect.top - pad);
      const sLeft = Math.max(4, rect.left - pad);
      const sWidth = Math.min(window.innerWidth - 8, rect.width + pad * 2);
      const sHeight = Math.min(window.innerHeight - 8, rect.height + pad * 2);

      // Compute smart popover coordinates
      const popW = Math.min(350, window.innerWidth - 24);
      const popH = 235;
      let popTop = rect.bottom + 18;
      let popLeft = rect.left;
      let arrowTop = rect.bottom + 2;
      let arrowLeft = Math.min(window.innerWidth - 40, Math.max(20, rect.left + Math.min(rect.width / 2, 120)));
      let arrowDir = 'up';

      if (popTop + popH > window.innerHeight - 12) {
        popTop = Math.max(12, rect.top - popH - 18);
        arrowTop = Math.max(10, rect.top - 28);
        arrowDir = 'down';
      }
      if (popLeft + popW > window.innerWidth - 12) {
        popLeft = window.innerWidth - popW - 14;
      }
      if (popLeft < 12) popLeft = 12;

      const arrowSvg = arrowDir === 'up'
        ? `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>`
        : `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>`;

      root.classList.remove('hidden');
      root.innerHTML = `
        <div class="tour-spotlight" style="top:${sTop}px;left:${sLeft}px;width:${sWidth}px;height:${sHeight}px;"></div>
        <div class="tour-pointer-arrow" style="top:${arrowTop}px;left:${arrowLeft}px;">${arrowSvg}</div>
        <div class="tour-popover" style="top:${popTop}px;left:${popLeft}px;">
          <div class="tour-popover-header">
            <span class="tour-step-pill">Step ${currentIdx + 1} of ${currentSteps.length}</span>
            <button id="tour-close-x" style="background:none;border:none;color:#E7F2EC;cursor:pointer;font-size:18px;line-height:1;" title="Close Tour">&times;</button>
          </div>
          <div class="tour-popover-body">
            <h4>${currentIdx + 1}. ${AHMS.UI.esc(step.title)}</h4>
            <p>${AHMS.UI.esc(step.text)}</p>
            ${step.tip ? `<div class="tour-action-tip"><i data-lucide="lightbulb" style="width:15px;height:15px;flex-shrink:0;"></i> <span>${AHMS.UI.esc(step.tip)}</span></div>` : ''}
          </div>
          <div class="tour-popover-footer">
            <button class="btn-ahms btn-sm-ahms btn-outline-ahms" id="tour-skip">Skip</button>
            <div style="display:flex;gap:6px;">
              <button class="btn-ahms btn-sm-ahms btn-outline-ahms" id="tour-prev" ${currentIdx === 0 ? 'disabled' : ''}>Previous</button>
              <button class="btn-ahms btn-sm-ahms btn-primary-ahms" id="tour-next">
                ${currentIdx === currentSteps.length - 1 ? 'Finish Tour' : 'Next →'}
              </button>
            </div>
          </div>
        </div>
      `;

      AHMS.UI.refreshIcons();

      document.getElementById('tour-close-x')?.addEventListener('click', () => this.stop());
      document.getElementById('tour-skip')?.addEventListener('click', () => this.stop());
      document.getElementById('tour-prev')?.addEventListener('click', () => {
        if (currentIdx > 0) {
          currentIdx--;
          this.renderStep();
        }
      });
      document.getElementById('tour-next')?.addEventListener('click', () => {
        if (currentIdx < currentSteps.length - 1) {
          currentIdx++;
          this.renderStep();
        } else {
          this.stop();
          AHMS.UI.showToast('Guided Tour Completed', 'Use the DEMO MODE role switcher in the top bar to test another department!', 'success');
        }
      });
    }
  };

  window.addEventListener('resize', () => {
    if (isActive) GuidedTour.renderStep();
  });

  AHMS.GuidedTour = GuidedTour;
})(window.AHMS);
