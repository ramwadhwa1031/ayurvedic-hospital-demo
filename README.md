# ApexCare HMS — Multi-Specialty Hospital Management System

A complete, modern, fully interconnected **Multi-Specialty Hospital Management System (HMS)** browser prototype built with modular HTML5, CSS3, Vanilla JavaScript, Bootstrap 5, Chart.js, Lucide Icons, Browser LocalStorage, and IndexedDB.

Every department shares a centralized reactive data layer so actions performed in one role (Receptionist registering patients or logging Emergency/ER cases, Nurse recording triage vitals & IPD MAR medications, Doctor performing SOAP evaluations with ICD-10 diagnoses & admitting patients to ICU/Wards, Lab/Radiology publishing Pathology & Imaging reports, Pharmacy dispensing medications with allergy warnings & stock deduction, and Billing settling Insurance/TPA or UPI/Cash invoices) reflect immediately across all portals.

---

## 1. How to Launch the Application

No backend server, database, or build step is required.

### Option A — Open Directly in Browser
1. Navigate to the project folder.
2. Double-click `index.html` to open it in Chrome, Edge, Firefox, or Safari.

### Option B — Local Development Server (Optional)
```bash
# Using Python
python -m http.server 8080

# OR using Node
npx serve .
```
Then open `http://localhost:8080` in your browser.

---

## 2. Demo Login Credentials (7 Role-Based Portals)

Use the login screen (or click any quick-login card) or use the **DEMO MODE Role Switcher** in the top bar during live presentations:

| Role | Username | Password | Department Scope |
|---|---|---|---|
| **Super Admin** | `admin` | `admin123` | Hospital KPIs, Specialists, Staff/Nurses, Wards/Beds, OT Schedule, Master Catalogues, Billing, Reports, Logs |
| **Receptionist** | `reception` | `reception123` | Patient registration, Insurance/TPA capture, Emergency/ER triage intake, live doctor slot scheduling, IPD bed allocation, billing |
| **Nurse (Triage & IPD)** | `nurse` | `nurse123` | OPD/ER triage vitals (auto-BMI & abnormal flags), live Ward/ICU Bed Map, IPD Medication Administration Record (MAR), WHO OT Pre-Op checklists |
| **Doctor / Specialist** | `doctor` | `doctor123` | OPD/ER waiting queue, 8-tab patient record, SOAP + ICD-10 consultations, allergy-checked Rx, Lab/Radiology ordering, IPD rounds & Discharge Summaries, OT schedule |
| **Diagnostics (Lab/Rad)** | `lab` | `lab123` | Pathology, Radiology (X-Ray, USG, CT) & Cardiology (2D Echo) queue, 5-stage tracking, structured results + IndexedDB PDF/image upload |
| **Pharmacist** | `pharmacy` | `pharmacy123` | Incoming Rx queue, allergy checks, counter/walk-in dispenses, substitution requests, generic/rack/batch inventory & expiry alerts |
| **Patient Portal** | `patient` | `patient123` | Isolated patient records, self-service appointment booking, consultations, prescriptions, Lab & Radiology reports, IPD summaries, online billing |

---

## 3. Available Modules & Architecture

```
├── index.html
├── README.md
└── assets/
    ├── css/
    │   ├── style.css          # Clinical Navy/Teal design tokens, forms, tables, modals, login, print templates
    │   ├── dashboard.css      # Shell, sidebar, KPIs, ward/bed matrix, slot grids, triage badges, guided tour
    │   └── responsive.css     # Desktop, tablet & mobile rules
    ├── images/
    │   └── logo.svg           # Clinical medical cross + ECG pulse emblem
    └── js/
        ├── storage.js         # LocalStorage collections, IndexedDB FileStore, Multispecialty Seed Data
        ├── data-service.js    # Centralized reactive CRUD, IPD, OT, ER, slot availability & billing auto-sync
        ├── ui-helpers.js      # Modals, toasts, badges, vital alerts, CSV export, Rx/Lab/Invoice/Discharge print views
        ├── notifications.js   # Header notification center & system audit logs
        ├── auth.js            # Authentication, session persistence, 7-role nav & Demo Switcher
        ├── billing.js         # Itemized GST billing with Insurance/TPA, IPD Bed Days, OT, Diagnostics & Pharmacy sync
        ├── ipd.js             # Live Ward/Bed matrix, IPD Admissions, Bed Transfers, Round Notes, MAR & OT Surgeries
        ├── nurse.js           # Nursing dashboard, OPD/ER Triage Vitals, IPD MAR & Bed Housekeeping
        ├── admin.js           # Executive Dashboard (Chart.js), Consultants, Staff, Master Catalogues, Reports
        ├── receptionist.js    # Registration, ER Quick Intake, Live Slot Appointments, Queue, IPD & Billing
        ├── doctor.js          # Queue, 8-Tab Profile, SOAP + ICD-10 Consultation, Allergy-Checked Rx & Diagnostics
        ├── laboratory.js      # Pathology, Radiology & Cardiology workflow, Manual findings + IndexedDB upload, Versions
        ├── pharmacy.js        # Prescription & OTC dispensing, Substitution approval, Rack/Batch/Expiry inventory
        ├── patient.js         # Isolated Patient Portal with self-booking, IPD summaries & Demo Patient switcher
        ├── guided-tour.js     # Interactive welcome popup & spotlight tours for all 7 roles
        └── app.js             # App shell, router, breadcrumbs, global search (Patients, Doctors, Beds, Invoices)
```

---

## 4. Complete End-to-End Multi-Specialty Hospital Journey Demo

1. **Receptionist (`reception` / `reception123`)**:
   - Register a new patient (or use **Emergency / ER Intake** for walk-in Red/Yellow/Green triage cases) with Insurance/TPA details.
   - Open **Appointments & Slots** → select a Consultant & Date to view live available/booked 30-min slots → book and click **Send to Doctor**.
2. **Nurse (`nurse` / `nurse123`)**:
   - Open **OPD & ER Vitals Triage** → click **Record Vitals** to enter BP, Pulse, SpO₂, Temp, Weight/Height (auto-BMI) & GRBS.
3. **Doctor (`doctor` / `doctor123`)**:
   - Open **OPD / ER Queue** → see Nurse triage vitals highlighted on the waiting card → click **Start Consultation**.
   - Review the **8-Tab Patient Profile** & allergy alerts, enter SOAP findings + **ICD-10 Code**, prescribe medications from the Hospital Formulary, order Pathology (`CBC`, `LFT`) or Radiology (`X-Ray Chest`, `USG`) studies, and choose Disposition (`OPD Discharge` or `Admit to IPD / Ward`).
4. **Diagnostics (`lab` / `lab123`)**:
   - Open **Lab & Radiology Queue** → filter by Pathology/Radiology/Cardiology, update sample/scan status, click **Upload Report** (use **Auto-Fill Sample Values** or attach PDF/image) → **Publish Report**.
5. **Central Pharmacy (`pharmacy` / `pharmacy123`)**:
   - Open **Prescription Queue** → verify stock & allergy safety alerts → click **Dispense Medicines & Deduct Stock** (or run a Counter / Walk-In sale).
6. **IPD Ward & OT Workflow (`nurse` / `doctor` / `reception`)**:
   - Open **Wards, Beds & IPD** → inspect the live **ICU / Private / Semi-Private / General / ER** bed grid, open an occupied bed’s **IPD Chart** to record Round Notes, mark **MAR** doses Given, transfer beds, or finalize a printable **Discharge Summary**.
   - Open **OT & Surgeries** to manage Cath Lab / Major OT scheduling and the 5-point WHO Surgical Safety Pre-Op checklist.
7. **Billing & Patient Portal (`reception` / `admin` / `patient`)**:
   - Open **Billing, TPA & Invoices** → click **Generate Invoice** to auto-pull Registration, Consultations, Diagnostics, Pharmacy, **IPD Bed Days**, and **OT Procedures**, apply TPA/Insurance coverage, and collect Cash/UPI/Card payment.
   - Switch to **Patient Portal** to inspect all synced records, discharge summaries, reports, and self-book follow-up appointments.
