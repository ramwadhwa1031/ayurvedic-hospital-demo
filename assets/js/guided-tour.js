/* ==========================================================================
   ApexCare HMS — Interactive Guided Demo Tour System (All 7 Roles)
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const SEEN_KEY = 'hms_tour_seen_roles';

  const ROLE_WELCOME = {
    receptionist: {
      title: 'Welcome to Receptionist Front Desk & Admissions',
      desc: 'Follow our interactive product tour to register patients with Insurance/TPA, log Emergency/ER walk-ins, schedule doctor time slots, allocate IPD beds, and generate itemized GST bills.'
    },
    nurse: {
      title: 'Welcome to Nursing Station & Ward Care',
      desc: 'Walk through the Nursing workflow: record OPD & ER triage vitals (BP, SpO₂, Temp, BMI), manage the live Ward & ICU Bed Map, administer IPD MAR doses, and verify WHO OT Pre-Op checklists.'
    },
    doctor: {
      title: 'Welcome to Physician Clinical Workspace',
      desc: 'Explore the Doctor workflow: review Nurse triage vitals in your waiting queue, inspect the 8-tab patient record, complete SOAP evaluations with ICD-10 diagnosis, prescribe meds, order Lab/Radiology studies, and manage IPD rounds & OT schedules.'
    },
    lab: {
      title: 'Welcome to Diagnostics Center (Lab & Radiology)',
      desc: 'Walk through the Diagnostics workflow: filter Pathology, Radiology & Cardiology requests, progress sample/scan statuses, enter findings or attach PDF/scan files in IndexedDB, and publish live to Doctors & Patients.'
    },
    pharmacy: {
      title: 'Welcome to Central Hospital Pharmacy',
      desc: 'Explore Central Pharmacy operations: verify doctor prescriptions with allergy safety alerts, handle counter/walk-in dispenses, deduct stock automatically without negative inventory, and track expiry & batch alerts.'
    },
    admin: {
      title: 'Welcome to Super Admin Control Center',
      desc: 'Take an executive tour covering hospital KPIs, Bed Occupancy & Revenue charts, Specialist & Staff management, Master Catalogues (Diagnostics, Formulary, Wards/Beds, OT Packages), and CSV/JSON exports.'
    },
    patient: {
      title: 'Welcome to the Patient Health Portal',
      desc: 'See how patients view their isolated health records, self-book doctor appointments on live slots, inspect consultations, prescriptions, Lab & Radiology reports, IPD discharge summaries, and pay bills online.'
    }
  };

  const ROLE_TOURS = {
    receptionist: [
      {
        route: 'rec-dashboard',
        selector: '[data-route="rec-patients"]',
        title: 'Open Patient Directory',
        text: 'Manage OPD, IPD, and Emergency patient registrations, Insurance/TPA policies, duplicate mobile checks, and complete medical timelines.',
        tip: 'Next step opens the Patients directory.'
      },
      {
        route: 'rec-patients',
        selector: '[data-tour="btn-register-patient"]',
        title: 'Register a New Patient',
        text: 'Click "Register New Patient" for auto-generated Patient IDs, age calculation from DOB, duplicate mobile warnings, and TPA policy capture.',
        tip: 'Next step shows the live patient table.'
      },
      {
        route: 'rec-emergency',
        selector: '#er-intake-form',
        title: 'Emergency / Casualty Triage Intake',
        text: 'Log walk-in or ambulance emergencies with Red/Yellow/Green triage levels, MLC flag, initial vitals, and instant ER Bay / ICU bed assignment.',
        tip: 'Emergency intakes push directly to the ER Doctor queue.'
      },
      {
        route: 'rec-appointments',
        selector: '[data-tour="btn-book-apt"]',
        title: 'Book Appointments with Live Slots',
        text: 'Schedule appointments with real-time doctor slot availability checks, leave warnings, and automatic token numbers.',
        tip: 'Next highlights the Send to Doctor action.'
      },
      {
        route: 'rec-appointments',
        selector: '[data-tour="btn-send-to-doctor"]',
        fallbackSelector: '#appointments-tbody',
        title: 'Send Patient to Doctor',
        text: 'Click "Send to Doctor" to push a checked-in patient directly into the Doctor’s live waiting queue (and Nurse triage queue).',
        tip: 'Next shows IPD Admissions & Bed Allocation.'
      },
      {
        route: 'rec-ipd',
        selector: '#ward-bed-grid',
        title: 'Live IPD Wards & Bed Allocation',
        text: 'View ICU, Private, Semi-Private, General, and ER bay occupancy in real time, admit patients, transfer beds, or initiate billing on discharge.',
        tip: 'Use the top DEMO MODE switcher to continue as Nurse or Doctor!'
      }
    ],
    nurse: [
      {
        route: 'nurse-dashboard',
        selector: '[data-route="nurse-triage"]',
        title: 'Nursing Station Overview',
        text: 'Monitor OPD/ER patients awaiting triage vitals, due IPD Medication Administration (MAR) doses, and beds awaiting sanitization.',
        tip: 'Next opens the OPD & ER Triage Vitals queue.'
      },
      {
        route: 'nurse-triage',
        selector: '[data-tour="btn-record-vitals"]',
        fallbackSelector: '#main-content',
        title: 'Record OPD & ER Triage Vitals',
        text: 'Capture BP, Pulse, SpO₂, Temp, Respiratory Rate, Weight/Height (auto-BMI), GRBS, and Triage Acuity (Red/Yellow/Green). Abnormal vitals auto-highlight!',
        tip: 'Recorded vitals pre-fill automatically inside the Doctor’s consultation form.'
      },
      {
        route: 'nurse-ipd',
        selector: '#ward-bed-grid',
        title: 'Manage IPD Beds, Rounds & MAR',
        text: 'Open any occupied bed’s IPD Chart to record Nursing Vitals, administer scheduled MAR medications, or mark Cleaning beds Ready for admission.',
        tip: 'Next opens OT Pre-Op Checklists.'
      },
      {
        route: 'nurse-ot',
        selector: '#main-content',
        title: 'WHO Surgical Safety Pre-Op Checklists',
        text: 'Verify Consent, NPO fasting status, Vitals, Pre-Op Labs, and Allergies before clearing surgical patients into the Operation Theatre.',
        tip: 'Switch to Doctor in the DEMO MODE bar to continue the clinical journey!'
      }
    ],
    doctor: [
      {
        route: 'doc-dashboard',
        selector: '[data-route="doc-queue"]',
        title: 'Open OPD / ER Patient Queue',
        text: 'View all patients sent by Reception and triaged by Nursing along with waiting duration, Token #, and Triage badge.',
        tip: 'Next opens your live waiting queue.'
      },
      {
        route: 'doc-queue',
        selector: '[data-tour="doctor-queue-card"]',
        fallbackSelector: '#main-content',
        title: 'Inspect Triage Vitals & Waiting Card',
        text: 'Each card surfaces Token #, Nurse-recorded vitals (highlighting abnormal BP/SpO₂/Temp), prior visit count, and urgency.',
        tip: 'Patients sent from Reception or ER appear here instantly.'
      },
      {
        route: 'doc-queue',
        selector: '[data-tour="btn-start-consultation"]',
        fallbackSelector: '#main-content',
        title: 'Start Clinical Consultation',
        text: 'Opens the 8-Tab Patient Profile, SOAP Evaluation Form, Prescription Builder, and Pathology/Radiology Diagnostics ordering.',
        tip: 'Clicking Next opens the live consultation workspace!'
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
        title: '8-Tab Comprehensive Medical Profile',
        text: 'Inspect Timeline, Medical History, Previous Consultations, Prescriptions, Diagnostic Reports, Allergies, Active Meds, and Billing in one view.',
        tip: 'All clinical history stays unified across specialties.'
      },
      {
        route: 'doc-workspace',
        selector: '[data-tour="doc-consultation-form"]',
        title: 'SOAP Evaluation, ICD-10 & Disposition',
        text: 'Record HPI, Systemic Examination, ICD-10 Diagnosis, Vitals (pre-filled from Nurse triage), and Disposition (OPD Discharge vs Admit to IPD / Ward).',
        tip: 'Choosing "Admit to IPD / Ward" lets you allocate a bed right after completion.'
      },
      {
        route: 'doc-workspace',
        selector: '[data-tour="doc-prescription-section"]',
        title: 'Allergy-Checked Prescription Builder',
        text: 'Review the patient’s Allergy Safety Alert banner, pick medicines from the Hospital Formulary (showing generic salt & live stock), and dispatch to Pharmacy.',
        tip: 'Saved prescriptions appear immediately in Central Pharmacy!'
      },
      {
        route: 'doc-workspace',
        selector: '[data-tour="doc-lab-section"]',
        title: 'Order Pathology, Radiology & Cardiology',
        text: 'Order CBC, LFT, Troponin-I, X-Ray Chest, USG Abdomen, CT Brain, or 2D Echo with clinical indication and priority.',
        tip: 'Orders appear immediately in the Diagnostics Queue!'
      },
      {
        route: 'doc-ipd',
        selector: '#main-content',
        title: 'IPD Ward Rounds & Discharge Summaries',
        text: 'Manage admitted IPD patients, write daily Doctor Round notes, order MAR doses, and generate printable Discharge Summaries.',
        tip: 'Tour complete — switch to Diagnostics or Pharmacy next!'
      }
    ],
    lab: [
      {
        route: 'lab-dashboard',
        selector: '[data-route="lab-queue"]',
        title: 'Open Lab & Radiology Queue',
        text: 'All Pathology, Radiology, and Cardiology requests ordered by physicians land here with priority and modality tags.',
        tip: 'Next opens the live Diagnostics Queue.'
      },
      {
        route: 'lab-queue',
        selector: '#lab-queue-tbody',
        title: 'Filter by Modality & Order',
        text: 'Filter requests across Pathology, Radiology (X-Ray / USG / CT), and Cardiology (2D Echo). Notice Suresh Patel’s pending CBC, FBS & Chest X-Ray!',
        tip: 'Supports both lab parameters and imaging findings.'
      },
      {
        route: 'lab-queue',
        selector: '[data-tour="lab-status-select"]',
        fallbackSelector: '#lab-queue-tbody',
        title: 'Progress Sample / Scan Status',
        text: 'Update status through: Test Requested → Sample / Scan Pending → Sample Collected / Scan Done → Processing → Report Ready.',
        tip: 'Doctors receive live notifications as samples/scans progress.'
      },
      {
        route: 'lab-queue',
        selector: '[data-tour="btn-lab-upload-report"]',
        fallbackSelector: '#lab-queue-tbody',
        title: 'Publish Structured or Uploaded Reports',
        text: 'Enter parameter values or Radiology impressions (or click Auto-Fill Sample Values) and attach scanned PDF/image files saved in IndexedDB.',
        tip: 'Published reports sync live to Doctors & Patient Portal!'
      },
      {
        route: 'lab-reports',
        selector: '#main-content',
        title: 'Published Archive & Version History',
        text: 'Preview attached scans, print clean diagnostic reports, or publish revised versions with full v1/v2 audit history.',
        tip: 'Switch to Doctor or Patient Portal to inspect published reports.'
      }
    ],
    pharmacy: [
      {
        route: 'ph-dashboard',
        selector: '[data-route="ph-prescriptions"]',
        title: 'Open Pharmacy Prescription Queue',
        text: 'All OPD & IPD prescriptions submitted by hospital consultants flow directly into Central Pharmacy.',
        tip: 'Next opens the live Prescription Queue.'
      },
      {
        route: 'ph-prescriptions',
        selector: '[data-tour="btn-pharmacy-dispense"]',
        fallbackSelector: '#ph-rx-tbody',
        title: 'Verify Stock, Allergies & Dispense',
        text: 'Inspect patient allergy alerts, rack locations, and real-time stock, request doctor substitution if out of stock, dispense & print receipts.',
        tip: 'Zero negative inventory guard protects stock accuracy.'
      },
      {
        route: 'ph-inventory',
        selector: '#main-content',
        title: 'Formulary, Generic Salts & Expiry Alerts',
        text: 'Manage brand & generic names, Schedule H/Rx flags, batch numbers, rack locations, low-stock & expiry alerts, and "+20" restock.',
        tip: 'Also supports direct Counter / Walk-In Dispense.'
      },
      {
        route: 'ph-movements',
        selector: '#main-content',
        title: 'Stock Movement Audit Ledger',
        text: 'Every prescription dispense, restock, and adjustment is logged with before/after balances and Rx references.',
        tip: 'Switch to Receptionist next to generate final TPA/GST bills!'
      }
    ],
    admin: [
      {
        route: 'admin-dashboard',
        selector: '.kpi-grid',
        title: 'Hospital Executive KPIs & Charts',
        text: 'Monitor total patients, IPD Bed Occupancy %, today’s OPD & OT volume, collected/TPA revenue, and Chart.js analytics.',
        tip: 'All metrics update dynamically across every department.'
      },
      {
        route: 'admin-ipd',
        selector: '#ward-bed-grid',
        title: 'Wards, ICU & Bed Matrix Overview',
        text: 'Track bed occupancy across ICU, Private, Semi-Private, General, Maternity, and ER bays; add new beds or oversee admissions.',
        tip: 'Next visits Doctor & Staff Management.'
      },
      {
        route: 'admin-doctors',
        selector: '#btn-add-doctor',
        title: 'Multi-Specialty Doctors & Staff',
        text: 'Manage consultants across Cardiology, Orthopedics, Internal Medicine, OBG, Surgery & Pediatrics, plus Nurses & Technicians.',
        tip: 'Added doctors sync immediately to Appointment Slot Pickers.'
      },
      {
        route: 'admin-master',
        selector: '#master-tabs',
        title: 'Master Clinical Catalogues',
        text: 'Configure Diagnostics (Lab/Radiology), Hospital Formulary, Departments, OT Surgery Packages, Wards/Beds, and Categories centrally.',
        tip: 'Next visits Billing & Reports.'
      },
      {
        route: 'admin-billing',
        selector: '#btn-new-invoice',
        title: 'Centralized Billing & Insurance/TPA',
        text: 'Review itemized GST invoices combining OPD, IPD bed days, OT surgeries, diagnostics & pharmacy, plus TPA pre-auth & refunds.',
        tip: 'Visit Reports & Settings for CSV exports and JSON backups.'
      }
    ],
    patient: [
      {
        route: 'pat-dashboard',
        selector: '#demo-pat-switcher',
        title: 'Isolated Patient Portal (with Demo Switcher)',
        text: 'Patients see only their own records, vitals, insurance info & IPD status. Use this dropdown in demos to inspect any patient (try Vikram Singhania for IPD!).',
        tip: 'Patients can also self-book appointments online.'
      },
      {
        route: 'pat-appointments',
        selector: '#pat-book-apt-btn',
        title: 'Self-Service Appointment Booking',
        text: 'Patients can pick a department, doctor, date, and live available time slot to book an appointment directly.',
        tip: 'Bookings appear immediately in Receptionist & Doctor schedules.'
      },
      {
        route: 'pat-consultations',
        selector: '#main-content',
        title: 'Consultations & Clinical Summary',
        text: 'Inspect recorded vitals, ICD-10 diagnosis, treatment plan, dietary & activity guidance, and follow-up dates.',
        tip: 'Synced live from the Physician Workspace.'
      },
      {
        route: 'pat-lab-reports',
        selector: '#main-content',
        title: 'Lab & Radiology Reports',
        text: 'Track pending diagnostic studies, inspect results with abnormal flags & consultant notes, and download/print reports.',
        tip: 'Uploaded PDF/scan images open directly here.'
      },
      {
        route: 'pat-ipd',
        selector: '#main-content',
        title: 'IPD Admissions & Discharge Summaries',
        text: 'Review ward stays, doctor round progress notes, scheduled surgeries, and print official In-Patient Discharge Summaries.',
        tip: 'Visit Invoices & Payments to settle pending bills via UPI/Card.'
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

      if (typeof step.beforeStep === 'function') {
        step.beforeStep();
      } else if (step.route && AHMS.App.currentRoute !== step.route) {
        AHMS.App.navigate(step.route);
      }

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
