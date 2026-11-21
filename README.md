# PrakritiCare AHMS — Ayurvedic Hospital Management System

A complete, modern, fully interconnected **Ayurvedic Hospital Management System (AHMS)** browser prototype built with modular HTML5, CSS3, Vanilla JavaScript, Bootstrap 5, Chart.js, Lucide Icons, Browser LocalStorage, and IndexedDB.

Every department shares a single centralized data layer so actions performed in one role (e.g., Receptionist sending a patient to a Doctor, Doctor ordering Lab Tests & Ayurvedic Prescriptions, Lab publishing Reports, Pharmacy dispensing Medicines and deducting stock, Billing collecting UPI/Cash payments) are reflected immediately across all other roles.

---

## 1. How to Launch the Application

No backend server, database, or build step is required.

### Option A — Open Directly in Browser
1. Navigate to the project folder: `ayurvedic-hospital/`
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

## 2. Demo Login Credentials

Use the login screen (or click any quick-login card) or use the **DEMO MODE Role Switcher** in the top bar during live presentations:

| Role | Username | Password | Department Scope |
|---|---|---|---|
| **Super Admin** | `admin` | `admin123` | Complete hospital control, analytics, doctors, staff, master data, billing, reports, logs |
| **Receptionist** | `reception` | `reception123` | Patient registration, duplicate detection, appointments, 12-stage queue, billing |
| **Doctor** | `doctor` | `doctor123` | Live waiting queue, 8-tab patient history, Prakriti/Vikriti consultation, prescriptions, lab orders |
| **Lab Technician** | `lab` | `lab123` | Test request queue, 5-stage sample tracking, structured results + IndexedDB PDF/image upload |
| **Pharmacist** | `pharmacy` | `pharmacy123` | Incoming prescriptions, stock verification, substitution requests, dispensing, inventory & expiry |
| **Patient Portal** | `patient` | `patient123` | Isolated patient records, consultations, prescriptions, downloadable lab reports, invoices |

---

## 3. Available Modules & Architecture

```
ayurvedic-hospital/
├── index.html
├── README.md
└── assets/
    ├── css/
    │   ├── style.css          # Design tokens, forms, tables, modals, login, print templates
    │   ├── dashboard.css      # Shell, sidebar, KPI cards, queue cards, timeline, guided tour
    │   └── responsive.css     # Desktop, tablet & mobile rules
    ├── images/
    │   └── logo.svg           # Bespoke Ayurvedic hospital emblem
    └── js/
        ├── storage.js         # LocalStorage collections, IndexedDB FileStore, Demo Seed Data
        ├── data-service.js    # Centralized reactive CRUD & inter-department sync engine
        ├── ui-helpers.js      # Modals, toasts, badges, CSV export, print views, timeline
        ├── notifications.js   # Header notification center & system audit logs
        ├── auth.js            # Authentication, session persistence, role nav & Demo Switcher
        ├── billing.js         # Centralized itemized GST billing, partial/advance/full payments, refunds
        ├── admin.js           # Admin Dashboard (Chart.js), Doctors, Staff, Master Data, Reports
        ├── receptionist.js    # Registration, Patient History, Appointments, 12-Step Queue
        ├── doctor.js          # Queue, 8-Tab Profile, Ayurvedic Consultation, Rx & Lab ordering
        ├── laboratory.js      # Sample workflow, Manual results + IndexedDB file upload, Versions
        ├── pharmacy.js        # Prescription dispensing, Substitution approval, Stock & Expiry
        ├── patient.js         # Isolated Patient Portal with Demo Patient preview switcher
        ├── guided-tour.js     # Interactive welcome popup & spotlight/arrow product tours per role
        └── app.js             # App shell, router, breadcrumbs, global search
```

---

## 4. Complete End-to-End Patient Journey Demo

Follow these steps to demonstrate the interconnected hospital workflow live:

1. **Receptionist (`reception` / `reception123`)**:
   - Open **Patients** → click **Register New Patient** (note auto-generated Patient ID, auto-calculated Age from DOB, and duplicate mobile warning).
   - Click **Save & Book Appointment** → select **Dr. Meenakshi Iyer**, set date/time/priority, and click **Book & Send to Doctor** (or book first, then click **Send to Doctor** in Appointments/Queue).
2. **Doctor (`doctor` / `doctor123` or Demo Role Switcher)**:
   - Open **Patient Queue** → see the patient automatically waiting with waiting duration & visit indicator.
   - Click **Start Consultation** → review the **8-tab Patient Medical Profile**.
   - Fill **Chief Complaint**, **Diagnosis**, **Prakriti/Vikriti/Agni/Ama**, optional Vitals (auto BMI), and dietary/lifestyle recommendations.
   - Prescribe **two Ayurvedic medicines** (e.g., *Ashwagandha Churna*, *Triphala Guggulu*).
   - Recommend **CBC** and **LFT** lab tests.
   - Click **Complete Consultation & Dispatch Orders** (optionally print the prescription).
3. **Lab Technician (`lab` / `lab123`)**:
   - Open **Test Requests Queue** → see both **CBC** and **LFT** automatically listed.
   - Progress sample status (`Sample Collection Pending` → `Sample Collected` → `Processing`).
   - Click **Upload Report** → enter values (or click **Auto-Fill Sample Values**) and optionally upload a PDF/JPG/PNG file → click **Publish Report**.
4. **Doctor & Patient Verification**:
   - Switch to **Doctor** → open **Lab Reports** → click **Review & Treat** to view results and add a clinical follow-up note.
   - Switch to **Patient Portal** (use the Demo Preview dropdown if viewing a newly registered patient) → view the published lab report & prescription.
5. **Pharmacist (`pharmacy` / `pharmacy123`)**:
   - Open **Prescription Queue** → click **Verify & Dispense** on the prescription.
   - Verify live stock availability → click **Dispense Medicines & Deduct Stock** → print the medicine receipt.
   - Open **Inventory Management** & **Stock Movements** to verify automatic stock deduction.
6. **Billing & Payment (`reception` or `admin`)**:
   - Open **Billing & Invoices** → click **Generate Invoice** → select the patient (Registration, Consultation, Lab Tests, and Dispensed Medicines auto-populate!).
   - Generate the invoice and click **Pay** to collect payment via **UPI** or **Cash** (supports partial & balance payments).
7. **Patient Portal & Super Admin**:
   - In **Patient Portal**, inspect the paid invoice, prescription, and lab reports.
   - In **Super Admin**, inspect updated Executive Dashboard KPIs, Chart.js analytics, Revenue Reports (CSV/Print), and **Activity Logs**.

---

## 5. Interactive Guided Tour & Demo Data Controls

- **Interactive Guided Tours**: Automatically offered via a Welcome Popup on first login for each role, and restartable anytime via the **Guided Tour** button in the top DEMO MODE banner, header **Tour** pill, or sidebar footer.
- **Reset Demo Data**: Click **Reset Data** in the top DEMO MODE banner (or **Admin → Hospital Settings → Reset Demo Data**) to restore clean sample data and clear IndexedDB uploads.
- **Export / Import Backup**: Use **Admin → Hospital Settings** (or the top-right User Profile menu) to export all LocalStorage collections as a `.json` file or re-import a saved snapshot.

---

## 6. Known Prototype Limitations

- **Client-Side Storage Only**: All data lives locally in the user's browser (`localStorage` + `IndexedDB`). Data does not sync across different browsers or devices unless exported/imported via JSON.
- **Demo Authentication**: Credentials are validated client-side against `ahms_users` in `localStorage`; passwords are stored in plain text strictly for demonstration purposes and must be replaced with server-side authentication before production deployment.
- **PDF Generation**: Invoices, prescriptions, lab reports, and receipts use clean `@media print` stylesheets triggered via `window.print()`, allowing users to save PDFs directly using their browser's "Save as PDF" print destination.
- **CDN Assets**: Bootstrap 5 CSS, Chart.js, Lucide Icons, and Google Fonts load from public CDNs; an internet connection is recommended for full icon and chart rendering.
