/* ==========================================================================
   ApexCare HMS — LocalStorage, IndexedDB File Store & Multispecialty Seed Data
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const KEYS = {
    USERS: 'hms_users',
    PATIENTS: 'hms_patients',
    DOCTORS: 'hms_doctors',
    APPOINTMENTS: 'hms_appointments',
    CONSULTATIONS: 'hms_consultations',
    PRESCRIPTIONS: 'hms_prescriptions',
    MEDICINES: 'hms_medicines',
    INVENTORY: 'hms_inventory',
    LAB_ORDERS: 'hms_lab_orders',
    LAB_REPORTS: 'hms_lab_reports',
    BEDS: 'hms_beds',
    ADMISSIONS: 'hms_admissions',
    SURGERIES: 'hms_surgeries',
    INVOICES: 'hms_invoices',
    PAYMENTS: 'hms_payments',
    NOTIFICATIONS: 'hms_notifications',
    ACTIVITY_LOGS: 'hms_activity_logs',
    SETTINGS: 'hms_settings',
    STOCK_MOVEMENTS: 'hms_stock_movements',
    SUBSTITUTIONS: 'hms_substitutions',
    SEEDED: 'hms_seeded_v2'
  };

  function todayISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  }

  function nowISO(offsetMinutes = 0) {
    const d = new Date(Date.now() + offsetMinutes * 60000);
    return d.toISOString();
  }

  /* ------------------------------------------------------------------------
     IndexedDB Wrapper for Diagnostic Report Attachments (PDF / JPG / PNG)
     ------------------------------------------------------------------------ */
  const DB_NAME = 'hms_files_db';
  const STORE_NAME = 'uploaded_reports';
  let dbPromise = null;

  function openFileDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (!window.indexedDB) {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = () => resolve(null);
    });
    return dbPromise;
  }

  const FileStore = {
    async saveFile(id, fileMeta) {
      const db = await openFileDB();
      if (!db) {
        try {
          localStorage.setItem('hms_file_' + id, JSON.stringify(fileMeta));
        } catch (e) { /* ignore quota */ }
        return id;
      }
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ id, ...fileMeta });
        tx.oncomplete = () => resolve(id);
        tx.onerror = () => reject(tx.error);
      });
    },

    async getFile(id) {
      const db = await openFileDB();
      if (!db) {
        const raw = localStorage.getItem('hms_file_' + id);
        return raw ? JSON.parse(raw) : null;
      }
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    },

    async clearAll() {
      const db = await openFileDB();
      if (!db) return;
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  };

  /* ------------------------------------------------------------------------
     Default Multispecialty Hospital Demo Seed Data
     ------------------------------------------------------------------------ */
  function buildSeedData() {
    const t0 = todayISO(0);
    const tPrev1 = todayISO(-1);
    const tPrev2 = todayISO(-2);
    const tPrev3 = todayISO(-3);
    const tPrev7 = todayISO(-7);
    const tPrev14 = todayISO(-14);
    const tNext1 = todayISO(1);
    const tNext7 = todayISO(7);
    const tNext14 = todayISO(14);
    const expSoon = todayISO(24);
    const expNormal1 = todayISO(240);
    const expNormal2 = todayISO(380);

    const settings = {
      hospitalName: 'ApexCare Multi-Specialty Hospital',
      tagline: 'Integrated Clinical Excellence · OPD, IPD, Emergency & Critical Care',
      logo: 'assets/images/logo.svg',
      address: '140, Richmond Road, Langford Gardens, Bengaluru, Karnataka 560025',
      phone: '+91 80 4128 7700',
      email: 'care@apexcarehms.in',
      website: 'www.apexcarehms.in',
      gstNumber: '29AABCA4821K1Z5',
      gstRate: 5,
      registrationFee: 250,
      defaultConsultationFee: 600,
      workingHours: '24x7 Emergency & IPD · OPD 08:00 AM - 08:00 PM',
      insuranceProviders: [
        'Self-Pay (Direct)',
        'Star Health & Allied Insurance',
        'HDFC ERGO Health Insurance',
        'ICICI Lombard General Insurance',
        'Niva Bupa Health Insurance',
        'CGHS / ECHS Government Scheme',
        'Corporate TPA Tie-Up'
      ],
      icd10QuickCodes: [
        { code: 'J06.9', label: 'Acute Upper Respiratory Infection' },
        { code: 'I10', label: 'Essential (Primary) Hypertension' },
        { code: 'E11.9', label: 'Type 2 Diabetes Mellitus' },
        { code: 'I20.0', label: 'Unstable Angina / Cardiac Chest Pain' },
        { code: 'G43.9', label: 'Migraine, Unspecified' },
        { code: 'K21.9', label: 'Gastro-Esophageal Reflux Disease (GERD)' },
        { code: 'M17.1', label: 'Primary Osteoarthritis of Knee' },
        { code: 'M54.2', label: 'Cervicalgia / Cervical Spondylosis' },
        { code: 'K76.0', label: 'Fatty Liver (NAFLD)' },
        { code: 'S82.9', label: 'Fracture / Acute Orthopedic Trauma' }
      ],
      departments: [
        { id: 'DEPT-01', name: 'General Medicine (Internal Medicine)', head: 'Dr. Meenakshi Iyer', status: 'Active' },
        { id: 'DEPT-02', name: 'Cardiology & Critical Care', head: 'Dr. Arvind Menon', status: 'Active' },
        { id: 'DEPT-03', name: 'Orthopedics & Joint Replacement', head: 'Dr. Raghavendra Rao', status: 'Active' },
        { id: 'DEPT-04', name: 'Obstetrics & Gynecology', head: 'Dr. Nandini Nair', status: 'Active' },
        { id: 'DEPT-05', name: 'General & Laparoscopic Surgery', head: 'Dr. Karthikeya Hegde', status: 'Active' },
        { id: 'DEPT-06', name: 'Pediatrics & Neonatology', head: 'Dr. Priya Kulkarni', status: 'Active' },
        { id: 'DEPT-07', name: 'Emergency & Trauma Care (ER)', head: 'Dr. Arvind Menon', status: 'Active' },
        { id: 'DEPT-08', name: 'Neurology', head: 'Dr. Meenakshi Iyer', status: 'Active' },
        { id: 'DEPT-09', name: 'ENT & Dermatology', head: 'Dr. Priya Kulkarni', status: 'Active' },
        { id: 'DEPT-10', name: 'Radiology & Diagnostics', head: 'Vikramaditya Nair', status: 'Active' }
      ],
      medicineCategories: [
        'Tablet / Capsule',
        'Syrup / Suspension',
        'Injection / IV Fluid',
        'Inhaler / Nebulizer',
        'Ointment / Cream / Gel',
        'Drops (Eye / Ear / Nasal)',
        'Supplement / Vitamin',
        'Surgical & Consumables'
      ],
      treatmentCategories: [
        { id: 'TRT-01', name: 'ECG (12-Lead Electrocardiogram)', price: 450, duration: '15 mins' },
        { id: 'TRT-02', name: 'Physiotherapy & Rehab Session', price: 900, duration: '45 mins' },
        { id: 'TRT-03', name: 'Nebulization & Oxygen Support', price: 350, duration: '30 mins' },
        { id: 'TRT-04', name: 'Wound Dressing & Suturing (ER)', price: 1200, duration: '30 mins' },
        { id: 'TRT-05', name: 'Coronary Angiography (Cath Lab)', price: 18500, duration: '90 mins' },
        { id: 'TRT-06', name: 'Total Knee Replacement (TKR) Package', price: 95000, duration: '180 mins' },
        { id: 'TRT-07', name: 'Laparoscopic Cholecystectomy', price: 42000, duration: '120 mins' },
        { id: 'TRT-08', name: 'Hemodialysis Session', price: 3200, duration: '4 hrs' }
      ],
      labTestCatalog: [
        {
          id: 'TST-01',
          code: 'CBC',
          name: 'Complete Blood Count (CBC)',
          modality: 'Pathology',
          category: 'Hematology',
          price: 450,
          turnaround: '3 hrs',
          parameters: [
            { name: 'Hemoglobin', unit: 'g/dL', range: '13.0 - 17.0' },
            { name: 'Total WBC Count', unit: 'cells/mcL', range: '4,000 - 11,000' },
            { name: 'RBC Count', unit: 'million/mcL', range: '4.5 - 5.9' },
            { name: 'Platelet Count', unit: 'lakh/mcL', range: '1.5 - 4.5' },
            { name: 'ESR', unit: 'mm/hr', range: '0 - 20' }
          ]
        },
        {
          id: 'TST-02',
          code: 'FBS',
          name: 'Blood Sugar (Fasting, PP & HbA1c)',
          modality: 'Pathology',
          category: 'Biochemistry',
          price: 400,
          turnaround: '2 hrs',
          parameters: [
            { name: 'Fasting Blood Glucose', unit: 'mg/dL', range: '70 - 100' },
            { name: 'Post-Prandial Glucose', unit: 'mg/dL', range: '70 - 140' },
            { name: 'HbA1c', unit: '%', range: '4.0 - 5.6' }
          ]
        },
        {
          id: 'TST-03',
          code: 'LFT',
          name: 'Liver Function Test (LFT)',
          modality: 'Pathology',
          category: 'Biochemistry',
          price: 750,
          turnaround: '4 hrs',
          parameters: [
            { name: 'Total Bilirubin', unit: 'mg/dL', range: '0.2 - 1.2' },
            { name: 'SGOT (AST)', unit: 'U/L', range: '5 - 40' },
            { name: 'SGPT (ALT)', unit: 'U/L', range: '7 - 56' },
            { name: 'Alkaline Phosphatase', unit: 'U/L', range: '44 - 147' },
            { name: 'Serum Albumin', unit: 'g/dL', range: '3.5 - 5.0' }
          ]
        },
        {
          id: 'TST-04',
          code: 'KFT',
          name: 'Kidney Function Test (KFT / RFT)',
          modality: 'Pathology',
          category: 'Biochemistry',
          price: 700,
          turnaround: '4 hrs',
          parameters: [
            { name: 'Blood Urea', unit: 'mg/dL', range: '15 - 40' },
            { name: 'Serum Creatinine', unit: 'mg/dL', range: '0.7 - 1.3' },
            { name: 'Uric Acid', unit: 'mg/dL', range: '3.5 - 7.2' },
            { name: 'Serum Sodium', unit: 'mEq/L', range: '136 - 145' },
            { name: 'Serum Potassium', unit: 'mEq/L', range: '3.5 - 5.1' }
          ]
        },
        {
          id: 'TST-05',
          code: 'LIPID',
          name: 'Lipid Profile',
          modality: 'Pathology',
          category: 'Biochemistry',
          price: 650,
          turnaround: '4 hrs',
          parameters: [
            { name: 'Total Cholesterol', unit: 'mg/dL', range: '< 200' },
            { name: 'Triglycerides', unit: 'mg/dL', range: '< 150' },
            { name: 'HDL Cholesterol', unit: 'mg/dL', range: '> 40' },
            { name: 'LDL Cholesterol', unit: 'mg/dL', range: '< 100' }
          ]
        },
        {
          id: 'TST-06',
          code: 'THYROID',
          name: 'Thyroid Profile (T3, T4, TSH)',
          modality: 'Pathology',
          category: 'Endocrinology',
          price: 800,
          turnaround: '6 hrs',
          parameters: [
            { name: 'Total T3', unit: 'ng/dL', range: '80 - 200' },
            { name: 'Total T4', unit: 'mcg/dL', range: '5.1 - 14.1' },
            { name: 'TSH', unit: 'mIU/L', range: '0.4 - 4.2' }
          ]
        },
        {
          id: 'TST-07',
          code: 'TROP-I',
          name: 'Cardiac Troponin-I & CK-MB (STAT)',
          modality: 'Pathology',
          category: 'Cardiac Markers',
          price: 1200,
          turnaround: '45 mins',
          parameters: [
            { name: 'Troponin-I (hs)', unit: 'ng/mL', range: '< 0.04' },
            { name: 'CK-MB', unit: 'U/L', range: '0 - 25' }
          ]
        },
        {
          id: 'TST-08',
          code: 'URINE',
          name: 'Urine Routine & Microscopy',
          modality: 'Pathology',
          category: 'Clinical Pathology',
          price: 250,
          turnaround: '2 hrs',
          parameters: [
            { name: 'Color', unit: '-', range: 'Pale Yellow' },
            { name: 'pH', unit: '-', range: '4.5 - 8.0' },
            { name: 'Glucose', unit: '-', range: 'Nil' },
            { name: 'Protein / Albumin', unit: '-', range: 'Nil' },
            { name: 'Pus Cells', unit: '/hpf', range: '0 - 5' }
          ]
        },
        {
          id: 'TST-09',
          code: 'XRAY-CHEST',
          name: 'Digital X-Ray Chest (PA View)',
          modality: 'Radiology',
          category: 'X-Ray Imaging',
          price: 550,
          turnaround: '1 hr',
          parameters: [
            { name: 'Lung Fields', unit: '-', range: 'Clear bilaterally' },
            { name: 'Cardiac Silhouette', unit: '-', range: 'Normal cardiothoracic ratio' },
            { name: 'Costophrenic Angles', unit: '-', range: 'Clear' }
          ]
        },
        {
          id: 'TST-10',
          code: 'USG-ABD',
          name: 'Ultrasound (USG) Abdomen & Pelvis',
          modality: 'Radiology',
          category: 'Sonography',
          price: 1400,
          turnaround: '2 hrs',
          parameters: [
            { name: 'Liver Echotexture', unit: '-', range: 'Normal homogenous' },
            { name: 'Gallbladder & CBD', unit: '-', range: 'Normal wall, no calculi' },
            { name: 'Kidneys (B/L)', unit: '-', range: 'Normal size & CMD' }
          ]
        },
        {
          id: 'TST-11',
          code: 'CT-BRAIN',
          name: 'CT Scan Brain (Plain)',
          modality: 'Radiology',
          category: 'CT Imaging',
          price: 3500,
          turnaround: '2 hrs',
          parameters: [
            { name: 'Brain Parenchyma', unit: '-', range: 'Normal attenuation' },
            { name: 'Ventricles & Cisterns', unit: '-', range: 'Normal symmetry' },
            { name: 'Intracranial Bleed', unit: '-', range: 'None seen' }
          ]
        },
        {
          id: 'TST-12',
          code: 'ECHO-2D',
          name: '2D Echocardiography + Color Doppler',
          modality: 'Cardiology',
          category: 'Cardiac Imaging',
          price: 2200,
          turnaround: '2 hrs',
          parameters: [
            { name: 'LVEF (Ejection Fraction)', unit: '%', range: '55 - 70' },
            { name: 'Wall Motion', unit: '-', range: 'No RWMA' },
            { name: 'Valves', unit: '-', range: 'Structurally normal' }
          ]
        }
      ],
      created_at: nowISO(-20000),
      updated_at: nowISO(-60)
    };

    const users = [
      {
        id: 'USR-001',
        username: 'admin',
        password: 'admin123',
        name: 'Dr. Rajeshwar Kulkarni',
        role: 'admin',
        roleLabel: 'Super Admin',
        department: 'Hospital Administration',
        email: 'admin@apexcarehms.in',
        phone: '+91 98450 10001',
        status: 'Active',
        permissions: ['all'],
        created_at: nowISO(-20000),
        updated_at: nowISO(-1000)
      },
      {
        id: 'USR-002',
        username: 'reception',
        password: 'reception123',
        name: 'Ananya Deshmukh',
        role: 'receptionist',
        roleLabel: 'Receptionist / Front Desk',
        department: 'Front Desk, Admissions & Billing',
        email: 'reception@apexcarehms.in',
        phone: '+91 98450 10002',
        status: 'Active',
        permissions: ['patients', 'emergency', 'appointments', 'queue', 'ipd_admissions', 'billing'],
        created_at: nowISO(-19000),
        updated_at: nowISO(-1000)
      },
      {
        id: 'USR-003',
        username: 'nurse',
        password: 'nurse123',
        name: 'Sister Clara Fernandes',
        role: 'nurse',
        roleLabel: 'Head Nurse (Triage & IPD)',
        department: 'Nursing Station & Ward Care',
        email: 'nursing@apexcarehms.in',
        phone: '+91 98450 10006',
        status: 'Active',
        permissions: ['triage_vitals', 'ward_beds', 'ipd_mar', 'ot_preop'],
        created_at: nowISO(-19000),
        updated_at: nowISO(-1000)
      },
      {
        id: 'USR-004',
        username: 'doctor',
        password: 'doctor123',
        name: 'Dr. Meenakshi Iyer',
        role: 'doctor',
        roleLabel: 'Senior Consultant Physician',
        department: 'General Medicine (Internal Medicine)',
        doctorId: 'DOC-001',
        email: 'dr.meenakshi@apexcarehms.in',
        phone: '+91 98450 10003',
        status: 'Active',
        permissions: ['queue', 'consultation', 'prescriptions', 'diagnostics', 'ipd_rounds', 'ot_schedule'],
        created_at: nowISO(-19000),
        updated_at: nowISO(-1000)
      },
      {
        id: 'USR-005',
        username: 'lab',
        password: 'lab123',
        name: 'Vikramaditya Nair',
        role: 'lab',
        roleLabel: 'Diagnostics Chief (Lab & Radiology)',
        department: 'Pathology & Radiology Diagnostics',
        email: 'diagnostics@apexcarehms.in',
        phone: '+91 98450 10004',
        status: 'Active',
        permissions: ['diagnostic_queue', 'sample_tracking', 'reports'],
        created_at: nowISO(-18500),
        updated_at: nowISO(-1000)
      },
      {
        id: 'USR-006',
        username: 'pharmacy',
        password: 'pharmacy123',
        name: 'Kavita Joshi',
        role: 'pharmacy',
        roleLabel: 'Chief Pharmacist',
        department: 'Central Hospital Pharmacy',
        email: 'pharmacy@apexcarehms.in',
        phone: '+91 98450 10005',
        status: 'Active',
        permissions: ['prescriptions', 'dispensing', 'inventory'],
        created_at: nowISO(-18500),
        updated_at: nowISO(-1000)
      },
      {
        id: 'USR-007',
        username: 'patient',
        password: 'patient123',
        name: 'Aarav Sharma',
        role: 'patient',
        roleLabel: 'Patient',
        department: 'Patient Portal',
        patientId: 'PAT-2026-0001',
        email: 'aarav.sharma@example.com',
        phone: '+91 98801 23456',
        status: 'Active',
        permissions: ['patient_portal'],
        created_at: nowISO(-15000),
        updated_at: nowISO(-500)
      }
    ];

    const doctors = [
      {
        id: 'DOC-001',
        name: 'Dr. Meenakshi Iyer',
        specialization: 'Internal Medicine & Diabetology',
        department: 'General Medicine (Internal Medicine)',
        qualification: 'MBBS, MD (Internal Medicine)',
        experience: 14,
        phone: '+91 98450 10003',
        email: 'dr.meenakshi@apexcarehms.in',
        consultationFee: 600,
        availability: 'Available',
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        workingHours: '09:00 AM - 05:00 PM',
        slotDuration: 30,
        bio: 'Senior consultant specializing in metabolic syndromes, hypertension, infectious diseases, and chronic multi-organ care.',
        status: 'Active',
        created_at: nowISO(-19000),
        updated_at: nowISO(-500)
      },
      {
        id: 'DOC-002',
        name: 'Dr. Arvind Menon',
        specialization: 'Interventional Cardiology',
        department: 'Cardiology & Critical Care',
        qualification: 'MBBS, MD, DM (Cardiology)',
        experience: 16,
        phone: '+91 98450 20011',
        email: 'dr.arvind@apexcarehms.in',
        consultationFee: 1000,
        availability: 'Available',
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        workingHours: '09:00 AM - 06:00 PM',
        slotDuration: 30,
        bio: 'Lead cardiologist managing acute coronary syndromes, ICU critical care, echocardiography, and cath lab interventions.',
        status: 'Active',
        created_at: nowISO(-18500),
        updated_at: nowISO(-500)
      },
      {
        id: 'DOC-003',
        name: 'Dr. Raghavendra Rao',
        specialization: 'Orthopedics & Joint Replacement',
        department: 'Orthopedics & Joint Replacement',
        qualification: 'MBBS, MS (Orthopedics)',
        experience: 12,
        phone: '+91 98450 20014',
        email: 'dr.raghavendra@apexcarehms.in',
        consultationFee: 800,
        availability: 'Available',
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        workingHours: '10:00 AM - 06:00 PM',
        slotDuration: 30,
        bio: 'Specialist in trauma surgery, arthroscopy, spine disorders, and robotic knee/hip arthroplasty.',
        status: 'Active',
        created_at: nowISO(-18000),
        updated_at: nowISO(-500)
      },
      {
        id: 'DOC-004',
        name: 'Dr. Nandini Nair',
        specialization: 'Obstetrics & Gynecology',
        department: 'Obstetrics & Gynecology',
        qualification: 'MBBS, MS (OBG), DNB',
        experience: 10,
        phone: '+91 98450 20019',
        email: 'dr.nandini@apexcarehms.in',
        consultationFee: 700,
        availability: 'Available',
        workingDays: ['Mon', 'Wed', 'Thu', 'Fri', 'Sat'],
        workingHours: '09:30 AM - 04:30 PM',
        slotDuration: 30,
        bio: 'Consultant obstetrician and laparoscopic gynecologist handling high-risk pregnancies and women’s health.',
        status: 'Active',
        created_at: nowISO(-17500),
        updated_at: nowISO(-500)
      },
      {
        id: 'DOC-005',
        name: 'Dr. Karthikeya Hegde',
        specialization: 'General & Laparoscopic Surgery',
        department: 'General & Laparoscopic Surgery',
        qualification: 'MBBS, MS, FMAS',
        experience: 13,
        phone: '+91 98450 20025',
        email: 'dr.karthikeya@apexcarehms.in',
        consultationFee: 750,
        availability: 'On Leave',
        workingDays: ['Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        workingHours: '11:00 AM - 07:00 PM',
        slotDuration: 30,
        bio: 'Experienced in minimally invasive GI, hernia, gallbladder, and emergency surgical procedures.',
        status: 'Active',
        created_at: nowISO(-17000),
        updated_at: nowISO(-500)
      },
      {
        id: 'DOC-006',
        name: 'Dr. Priya Kulkarni',
        specialization: 'Pediatrics & Neonatology',
        department: 'Pediatrics & Neonatology',
        qualification: 'MBBS, MD (Pediatrics)',
        experience: 9,
        phone: '+91 98450 20031',
        email: 'dr.priya@apexcarehms.in',
        consultationFee: 600,
        availability: 'Available',
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        workingHours: '09:00 AM - 05:00 PM',
        slotDuration: 30,
        bio: 'Pediatrician focused on neonatal care, childhood immunization, respiratory care, and developmental pediatrics.',
        status: 'Active',
        created_at: nowISO(-16500),
        updated_at: nowISO(-500)
      }
    ];

    const patients = [
      {
        id: 'PAT-2026-0001',
        fullName: 'Aarav Sharma',
        gender: 'Male',
        dob: '1992-04-15',
        age: 34,
        mobile: '9880123456',
        email: 'aarav.sharma@example.com',
        address: '14, Palm Meadows, Whitefield, Bengaluru',
        emergencyContact: 'Sneha Sharma (+91 98801 23450)',
        bloodGroup: 'B+',
        patientType: 'OPD',
        insuranceProvider: 'Self-Pay (Direct)',
        insurancePolicyNo: '',
        allergies: 'Penicillin, Sulfa drugs',
        conditions: 'GERD (Hyperacidity), Mild Hypertension',
        medicalHistory: 'Appendectomy in 2019. Seasonal allergic rhinitis.',
        currentMedications: 'Pantoprazole 40mg OD, Amlodipine 5mg OD',
        registrationDate: tPrev14,
        workflowStatus: 'Visit / Discharge Completed',
        triageLevel: 'Green',
        vitalsHistory: [
          { date: tPrev7, bp: '124/80', pulse: '76', spo2: '99', rr: '16', temp: '98.4', weight: '72', height: '175', bmi: '23.5', recordedBy: 'Sister Clara Fernandes' }
        ],
        created_at: nowISO(-20160),
        updated_at: nowISO(-120)
      },
      {
        id: 'PAT-2026-0002',
        fullName: 'Priya Nair',
        gender: 'Female',
        dob: '1997-08-22',
        age: 29,
        mobile: '9900456781',
        email: 'priya.nair@example.com',
        address: '88, 4th Block Koramangala, Bengaluru',
        emergencyContact: 'Ramesh Nair (+91 99004 56780)',
        bloodGroup: 'O+',
        patientType: 'OPD',
        insuranceProvider: 'HDFC ERGO Health Insurance',
        insurancePolicyNo: 'HDFC-HL-883920',
        allergies: 'Dust mites',
        conditions: 'Migraine, Iron Deficiency Anemia',
        medicalHistory: 'Treated for iron deficiency anemia in 2024.',
        currentMedications: 'None currently',
        registrationDate: tPrev7,
        workflowStatus: 'Sent to Doctor',
        triageLevel: 'Yellow',
        vitalsHistory: [
          { date: t0, bp: '118/76', pulse: '84', spo2: '98', rr: '18', temp: '99.1', weight: '58', height: '163', bmi: '21.8', painScore: '7', recordedBy: 'Sister Clara Fernandes' }
        ],
        created_at: nowISO(-10080),
        updated_at: nowISO(-18)
      },
      {
        id: 'PAT-2026-0003',
        fullName: 'Suresh Patel',
        gender: 'Male',
        dob: '1974-01-10',
        age: 52,
        mobile: '9845177822',
        email: 'suresh.patel@example.com',
        address: '21, Jayanagar 3rd Block, Bengaluru',
        emergencyContact: 'Kiran Patel (+91 98451 77820)',
        bloodGroup: 'A+',
        patientType: 'OPD',
        insuranceProvider: 'ICICI Lombard General Insurance',
        insurancePolicyNo: 'ICICI-901244',
        allergies: 'None known',
        conditions: 'Type 2 Diabetes Mellitus, Bilateral Knee OA',
        medicalHistory: 'Dyslipidemia since 2023 on Statins.',
        currentMedications: 'Metformin 500mg BD, Atorvastatin 20mg HS',
        registrationDate: tPrev7,
        workflowStatus: 'Waiting for Diagnostics',
        triageLevel: 'Green',
        vitalsHistory: [
          { date: t0, bp: '134/86', pulse: '74', spo2: '98', rr: '16', temp: '98.2', weight: '81', height: '170', bmi: '28.0', glucose: '168', recordedBy: 'Sister Clara Fernandes' }
        ],
        created_at: nowISO(-9500),
        updated_at: nowISO(-45)
      },
      {
        id: 'PAT-2026-0004',
        fullName: 'Meera Krishnan',
        gender: 'Female',
        dob: '1985-11-03',
        age: 41,
        mobile: '9740233199',
        email: 'meera.k@example.com',
        address: '305, Brigade Lakefront, Hebbal, Bengaluru',
        emergencyContact: 'Arjun Krishnan (+91 97402 33190)',
        bloodGroup: 'AB+',
        patientType: 'OPD',
        insuranceProvider: 'Niva Bupa Health Insurance',
        insurancePolicyNo: 'NB-338192',
        allergies: 'Peanuts, Ibuprofen',
        conditions: 'Cervical Spondylosis, Radiculopathy',
        medicalHistory: 'Desk-job neck strain; physiotherapy in 2025.',
        currentMedications: 'Calcium + Vitamin D3 OD',
        registrationDate: tPrev3,
        workflowStatus: 'Waiting for Pharmacy',
        triageLevel: 'Green',
        vitalsHistory: [
          { date: t0, bp: '116/74', pulse: '78', spo2: '99', rr: '16', temp: '98.5', weight: '61', height: '162', bmi: '23.2', recordedBy: 'Sister Clara Fernandes' }
        ],
        created_at: nowISO(-4320),
        updated_at: nowISO(-30)
      },
      {
        id: 'PAT-2026-0005',
        fullName: 'Rohan Verma',
        gender: 'Male',
        dob: '1988-06-18',
        age: 38,
        mobile: '9611890432',
        email: 'rohan.verma@example.com',
        address: '59, HSR Layout Sector 2, Bengaluru',
        emergencyContact: 'Pooja Verma (+91 96118 90430)',
        bloodGroup: 'O-',
        patientType: 'OPD',
        insuranceProvider: 'Self-Pay (Direct)',
        insurancePolicyNo: '',
        allergies: 'None known',
        conditions: 'Non-Alcoholic Fatty Liver Grade I, Dyspepsia',
        medicalHistory: 'Mildly elevated transaminases on annual health screen.',
        currentMedications: 'Pantoprazole 40mg OD',
        registrationDate: tPrev3,
        workflowStatus: 'Billing Pending',
        triageLevel: 'Green',
        vitalsHistory: [
          { date: t0, bp: '126/82', pulse: '72', spo2: '98', rr: '16', temp: '98.4', weight: '84', height: '174', bmi: '27.7', recordedBy: 'Sister Clara Fernandes' }
        ],
        created_at: nowISO(-4100),
        updated_at: nowISO(-15)
      },
      {
        id: 'PAT-2026-0006',
        fullName: 'Vikram Singhania',
        gender: 'Male',
        dob: '1965-02-14',
        age: 61,
        mobile: '9845099112',
        email: 'vikram.s@example.com',
        address: '12, Lavelle Road, Bengaluru',
        emergencyContact: 'Anjali Singhania (+91 98450 99110)',
        bloodGroup: 'A+',
        patientType: 'IPD',
        insuranceProvider: 'Star Health & Allied Insurance',
        insurancePolicyNo: 'STAR-2026-77491',
        allergies: 'Aspirin sensitivity',
        conditions: 'Coronary Artery Disease, Hypertension, Type 2 DM',
        medicalHistory: 'Hypertensive for 12 years. Admitted via ER for acute chest discomfort.',
        currentMedications: 'Atorvastatin 20mg, Amlodipine 5mg, Metformin 500mg',
        registrationDate: tPrev2,
        workflowStatus: 'Admitted (IPD)',
        triageLevel: 'Red',
        vitalsHistory: [
          { date: tPrev2, bp: '158/96', pulse: '104', spo2: '93', rr: '22', temp: '98.6', weight: '78', height: '172', bmi: '26.4', painScore: '8', recordedBy: 'Sister Clara Fernandes' },
          { date: t0, bp: '132/82', pulse: '78', spo2: '97', rr: '17', temp: '98.4', weight: '78', height: '172', bmi: '26.4', painScore: '2', recordedBy: 'Sister Clara Fernandes' }
        ],
        created_at: nowISO(-3000),
        updated_at: nowISO(-25)
      },
      {
        id: 'PAT-2026-0007',
        fullName: 'Kavita Deshmukh',
        gender: 'Female',
        dob: '1979-09-09',
        age: 47,
        mobile: '9886234510',
        email: 'kavita.d@example.com',
        address: '402, Prestige Shantiniketan, Whitefield, Bengaluru',
        emergencyContact: 'Sandeep Deshmukh (+91 98862 34511)',
        bloodGroup: 'B+',
        patientType: 'IPD',
        insuranceProvider: 'CGHS / ECHS Government Scheme',
        insurancePolicyNo: 'CGHS-BLR-55102',
        allergies: 'None known',
        conditions: 'Severe Right Knee Osteoarthritis (Post-TKR)',
        medicalHistory: 'Underwent Right Total Knee Replacement under spinal anesthesia.',
        currentMedications: 'Ceftriaxone 1g IV, Paracetamol 650mg',
        registrationDate: tPrev3,
        workflowStatus: 'Admitted (IPD)',
        triageLevel: 'Yellow',
        vitalsHistory: [
          { date: tPrev1, bp: '124/78', pulse: '80', spo2: '98', rr: '16', temp: '98.6', weight: '68', height: '160', bmi: '26.6', painScore: '4', recordedBy: 'Sister Clara Fernandes' }
        ],
        created_at: nowISO(-4200),
        updated_at: nowISO(-50)
      },
      {
        id: 'PAT-2026-0008',
        fullName: 'Arjun Reddy',
        gender: 'Male',
        dob: '2002-05-19',
        age: 24,
        mobile: '9739011223',
        email: 'arjun.reddy@example.com',
        address: '19, Indiranagar 12th Main, Bengaluru',
        emergencyContact: 'Prakash Reddy (+91 97390 11220)',
        bloodGroup: 'O+',
        patientType: 'Emergency',
        insuranceProvider: 'Self-Pay (Direct)',
        insurancePolicyNo: '',
        allergies: 'None known',
        conditions: 'Acute Right Ankle Sprain & Minor Laceration (ER Walk-in)',
        medicalHistory: 'Sports injury during football match.',
        currentMedications: 'None',
        registrationDate: t0,
        workflowStatus: 'Triage / Vitals Recorded',
        triageLevel: 'Yellow',
        vitalsHistory: [
          { date: t0, bp: '128/80', pulse: '92', spo2: '99', rr: '18', temp: '98.6', weight: '71', height: '178', bmi: '22.4', painScore: '6', recordedBy: 'Sister Clara Fernandes' }
        ],
        created_at: nowISO(-25),
        updated_at: nowISO(-12)
      }
    ];

    const appointments = [
      {
        id: 'APT-2026-0001',
        tokenNumber: 'TKN-01',
        patientId: 'PAT-2026-0001',
        doctorId: 'DOC-001',
        department: 'General Medicine (Internal Medicine)',
        date: tPrev7,
        time: '10:00',
        visitType: 'OPD',
        priority: 'Normal',
        triageLevel: 'Green',
        reason: 'Epigastric burning post meals & elevated blood pressure check',
        status: 'Completed',
        sentToDoctorAt: nowISO(-10100),
        created_at: nowISO(-10200),
        updated_at: nowISO(-10000)
      },
      {
        id: 'APT-2026-0002',
        tokenNumber: 'TKN-02',
        patientId: 'PAT-2026-0002',
        doctorId: 'DOC-001',
        department: 'General Medicine (Internal Medicine)',
        date: t0,
        time: '10:30',
        visitType: 'OPD',
        priority: 'Urgent',
        triageLevel: 'Yellow',
        reason: 'Severe throbbing unilateral headache (migraine) & nausea since 2 days',
        status: 'Sent to Doctor',
        sentToDoctorAt: nowISO(-18),
        created_at: nowISO(-45),
        updated_at: nowISO(-18)
      },
      {
        id: 'APT-2026-0003',
        tokenNumber: 'TKN-03',
        patientId: 'PAT-2026-0003',
        doctorId: 'DOC-001',
        department: 'General Medicine (Internal Medicine)',
        date: t0,
        time: '09:30',
        visitType: 'OPD',
        priority: 'Normal',
        triageLevel: 'Green',
        reason: 'Quarterly diabetes review, HbA1c & chronic knee stiffness',
        status: 'Waiting for Diagnostics',
        sentToDoctorAt: nowISO(-95),
        created_at: nowISO(-180),
        updated_at: nowISO(-45)
      },
      {
        id: 'APT-2026-0004',
        tokenNumber: 'TKN-04',
        patientId: 'PAT-2026-0004',
        doctorId: 'DOC-003',
        department: 'Orthopedics & Joint Replacement',
        date: t0,
        time: '11:00',
        visitType: 'OPD',
        priority: 'Normal',
        triageLevel: 'Green',
        reason: 'Cervical neck pain radiating to right shoulder & tingling',
        status: 'Waiting for Pharmacy',
        sentToDoctorAt: nowISO(-70),
        created_at: nowISO(-160),
        updated_at: nowISO(-30)
      },
      {
        id: 'APT-2026-0005',
        tokenNumber: 'TKN-05',
        patientId: 'PAT-2026-0005',
        doctorId: 'DOC-001',
        department: 'General Medicine (Internal Medicine)',
        date: t0,
        time: '09:00',
        visitType: 'OPD',
        priority: 'Normal',
        triageLevel: 'Green',
        reason: 'Follow-up for NAFLD Grade I & right upper quadrant discomfort',
        status: 'Billing Pending',
        sentToDoctorAt: nowISO(-120),
        created_at: nowISO(-210),
        updated_at: nowISO(-15)
      },
      {
        id: 'APT-2026-0006',
        tokenNumber: 'TKN-06',
        patientId: 'PAT-2026-0008',
        doctorId: 'DOC-003',
        department: 'Emergency & Trauma Care (ER)',
        date: t0,
        time: '12:30',
        visitType: 'Emergency',
        priority: 'Urgent',
        triageLevel: 'Yellow',
        reason: 'ER Walk-in: Right ankle twist & laceration during sports',
        status: 'Waiting for Consultation',
        sentToDoctorAt: null,
        created_at: nowISO(-25),
        updated_at: nowISO(-12)
      },
      {
        id: 'APT-2026-0007',
        tokenNumber: 'TKN-07',
        patientId: 'PAT-2026-0001',
        doctorId: 'DOC-001',
        department: 'General Medicine (Internal Medicine)',
        date: tNext7,
        time: '11:30',
        visitType: 'Follow-up',
        priority: 'Normal',
        triageLevel: 'Green',
        reason: 'Scheduled Follow-up: BP & GERD medication review',
        status: 'Waiting for Consultation',
        sentToDoctorAt: null,
        created_at: nowISO(-10000),
        updated_at: nowISO(-10000)
      }
    ];

    const medicines = [
      { id: 'MED-001', name: 'Dolo 650', genericName: 'Paracetamol 650mg', brand: 'Micro Labs', category: 'Tablet / Capsule', unit: 'Strip of 15 Tabs', scheduleType: 'OTC', rackLocation: 'A-01', purchasePrice: 22, sellingPrice: 35, description: 'Analgesic & antipyretic for fever and mild-to-moderate pain.' },
      { id: 'MED-002', name: 'Augmentin 625 Duo', genericName: 'Amoxicillin 500mg + Clavulanic Acid 125mg', brand: 'GSK Pharma', category: 'Tablet / Capsule', unit: 'Strip of 10 Tabs', scheduleType: 'Schedule H', rackLocation: 'A-04', purchasePrice: 145, sellingPrice: 210, description: 'Broad-spectrum beta-lactamase inhibitor antibiotic.' },
      { id: 'MED-003', name: 'Pan 40', genericName: 'Pantoprazole 40mg', brand: 'Alkem Laboratories', category: 'Tablet / Capsule', unit: 'Strip of 15 Tabs', scheduleType: 'Rx', rackLocation: 'B-02', purchasePrice: 95, sellingPrice: 155, description: 'Proton pump inhibitor for GERD, hyperacidity & ulcer prophylaxis.' },
      { id: 'MED-004', name: 'Atorva 20', genericName: 'Atorvastatin 20mg', brand: 'Zydus Cadila', category: 'Tablet / Capsule', unit: 'Strip of 15 Tabs', scheduleType: 'Rx', rackLocation: 'B-08', purchasePrice: 140, sellingPrice: 215, description: 'HMG-CoA reductase inhibitor for dyslipidemia & CAD prevention.' },
      { id: 'MED-005', name: 'Glycomet 500 SR', genericName: 'Metformin Hydrochloride 500mg SR', brand: 'USV Private Ltd', category: 'Tablet / Capsule', unit: 'Strip of 20 Tabs', scheduleType: 'Rx', rackLocation: 'C-01', purchasePrice: 60, sellingPrice: 95, description: 'First-line oral biguanide antihyperglycemic for Type 2 Diabetes.' },
      { id: 'MED-006', name: 'Amlopres 5', genericName: 'Amlodipine 5mg', brand: 'Cipla', category: 'Tablet / Capsule', unit: 'Strip of 15 Tabs', scheduleType: 'Rx', rackLocation: 'C-05', purchasePrice: 48, sellingPrice: 82, description: 'Calcium channel blocker for hypertension & angina.' },
      { id: 'MED-007', name: 'Monocef 1g IV', genericName: 'Ceftriaxone Sodium 1000mg', brand: 'Aristo Pharma', category: 'Injection / IV Fluid', unit: '1g Vial + WFI', scheduleType: 'Schedule H', rackLocation: 'D-02', purchasePrice: 45, sellingPrice: 78, description: 'Third-generation cephalosporin IV antibiotic for IPD/ER infections.' },
      { id: 'MED-008', name: 'Voveran Emulgel', genericName: 'Diclofenac Diethylamine 1.16% Gel', brand: 'Novartis', category: 'Ointment / Cream / Gel', unit: '30g Tube', scheduleType: 'OTC', rackLocation: 'E-01', purchasePrice: 88, sellingPrice: 135, description: 'Topical NSAID analgesic gel for musculoskeletal & joint pain.' },
      { id: 'MED-009', name: 'Asthalin Inhaler', genericName: 'Salbutamol 100mcg MDI', brand: 'Cipla', category: 'Inhaler / Nebulizer', unit: '200 MD Inhaler', scheduleType: 'Rx', rackLocation: 'F-03', purchasePrice: 120, sellingPrice: 175, description: 'Short-acting beta-2 agonist bronchodilator for acute bronchospasm.' },
      { id: 'MED-010', name: 'Azithral 500', genericName: 'Azithromycin 500mg', brand: 'Alembic Pharma', category: 'Tablet / Capsule', unit: 'Strip of 5 Tabs', scheduleType: 'Schedule H', rackLocation: 'A-09', purchasePrice: 85, sellingPrice: 130, description: 'Macrolide antibiotic for respiratory & ENT infections.' },
      { id: 'MED-011', name: 'Neurobion Forte', genericName: 'Vitamin B-Complex + Methylcobalamin', brand: 'Procter & Gamble', category: 'Supplement / Vitamin', unit: 'Strip of 30 Tabs', scheduleType: 'OTC', rackLocation: 'G-01', purchasePrice: 34, sellingPrice: 48, description: 'Neurotropic B-vitamins for neuropathy & radiculopathy support.' },
      { id: 'MED-012', name: 'Normal Saline 0.9% IV', genericName: 'Sodium Chloride 0.9% w/v', brand: 'Baxter Healthcare', category: 'Injection / IV Fluid', unit: '500ml Bottle', scheduleType: 'Rx', rackLocation: 'D-10', purchasePrice: 28, sellingPrice: 52, description: 'Isotonic crystalloid IV fluid for hydration & medication infusion.' }
    ];

    const inventory = [
      { id: 'INV-ST-01', medicineId: 'MED-001', batchNumber: 'DOL-2601', manufacturer: 'Micro Labs', purchasePrice: 22, sellingPrice: 35, stockQty: 92, minStock: 25, expiryDate: expNormal1, updated_at: nowISO(-100) },
      { id: 'INV-ST-02', medicineId: 'MED-002', batchNumber: 'AUG-2604', manufacturer: 'GSK Pharma', purchasePrice: 145, sellingPrice: 210, stockQty: 44, minStock: 15, expiryDate: expNormal2, updated_at: nowISO(-100) },
      { id: 'INV-ST-03', medicineId: 'MED-003', batchNumber: 'PAN-2512', manufacturer: 'Alkem Labs', purchasePrice: 95, sellingPrice: 155, stockQty: 9, minStock: 15, expiryDate: expNormal1, updated_at: nowISO(-100) },
      { id: 'INV-ST-04', medicineId: 'MED-004', batchNumber: 'ATV-2602', manufacturer: 'Zydus Cadila', purchasePrice: 140, sellingPrice: 215, stockQty: 28, minStock: 10, expiryDate: expSoon, updated_at: nowISO(-100) },
      { id: 'INV-ST-05', medicineId: 'MED-005', batchNumber: 'GLY-2603', manufacturer: 'USV Ltd', purchasePrice: 60, sellingPrice: 95, stockQty: 60, minStock: 20, expiryDate: expNormal2, updated_at: nowISO(-100) },
      { id: 'INV-ST-06', medicineId: 'MED-006', batchNumber: 'AML-2601', manufacturer: 'Cipla', purchasePrice: 48, sellingPrice: 82, stockQty: 42, minStock: 15, expiryDate: expNormal1, updated_at: nowISO(-100) },
      { id: 'INV-ST-07', medicineId: 'MED-007', batchNumber: 'MON-2511', manufacturer: 'Aristo Pharma', purchasePrice: 45, sellingPrice: 78, stockQty: 7, minStock: 15, expiryDate: expNormal1, updated_at: nowISO(-100) },
      { id: 'INV-ST-08', medicineId: 'MED-008', batchNumber: 'VOV-2605', manufacturer: 'Novartis', purchasePrice: 88, sellingPrice: 135, stockQty: 35, minStock: 10, expiryDate: expNormal2, updated_at: nowISO(-100) },
      { id: 'INV-ST-09', medicineId: 'MED-009', batchNumber: 'AST-2602', manufacturer: 'Cipla', purchasePrice: 120, sellingPrice: 175, stockQty: 0, minStock: 8, expiryDate: expNormal1, updated_at: nowISO(-100) },
      { id: 'INV-ST-10', medicineId: 'MED-010', batchNumber: 'AZI-2606', manufacturer: 'Alembic', purchasePrice: 85, sellingPrice: 130, stockQty: 30, minStock: 10, expiryDate: expNormal2, updated_at: nowISO(-100) },
      { id: 'INV-ST-11', medicineId: 'MED-011', batchNumber: 'NEU-2604', manufacturer: 'P&G Health', purchasePrice: 34, sellingPrice: 48, stockQty: 50, minStock: 15, expiryDate: expNormal2, updated_at: nowISO(-100) },
      { id: 'INV-ST-12', medicineId: 'MED-012', batchNumber: 'NSL-2607', manufacturer: 'Baxter', purchasePrice: 28, sellingPrice: 52, stockQty: 80, minStock: 20, expiryDate: expNormal1, updated_at: nowISO(-100) }
    ];

    const beds = [
      { id: 'BED-01', bedNumber: 'ICU-01', ward: 'Intensive Care Unit (ICU)', wardType: 'ICU', dailyRate: 6500, status: 'Occupied', currentAdmissionId: 'ADM-2026-0001', currentPatientId: 'PAT-2026-0006' },
      { id: 'BED-02', bedNumber: 'ICU-02', ward: 'Intensive Care Unit (ICU)', wardType: 'ICU', dailyRate: 6500, status: 'Available', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-03', bedNumber: 'ICU-03', ward: 'Intensive Care Unit (ICU)', wardType: 'ICU', dailyRate: 6500, status: 'Available', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-04', bedNumber: 'ICU-04', ward: 'Intensive Care Unit (ICU)', wardType: 'ICU', dailyRate: 6500, status: 'Cleaning', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-05', bedNumber: 'PVT-301', ward: 'Private Deluxe Wing', wardType: 'Private Room', dailyRate: 4500, status: 'Occupied', currentAdmissionId: 'ADM-2026-0002', currentPatientId: 'PAT-2026-0007' },
      { id: 'BED-06', bedNumber: 'PVT-302', ward: 'Private Deluxe Wing', wardType: 'Private Room', dailyRate: 4500, status: 'Available', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-07', bedNumber: 'PVT-303', ward: 'Private Deluxe Wing', wardType: 'Private Room', dailyRate: 4500, status: 'Available', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-08', bedNumber: 'SP-201', ward: 'Semi-Private Ward', wardType: 'Semi-Private', dailyRate: 2500, status: 'Available', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-09', bedNumber: 'SP-202', ward: 'Semi-Private Ward', wardType: 'Semi-Private', dailyRate: 2500, status: 'Available', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-10', bedNumber: 'GW-101', ward: 'General Medical Ward', wardType: 'General Ward', dailyRate: 1200, status: 'Available', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-11', bedNumber: 'GW-102', ward: 'General Medical Ward', wardType: 'General Ward', dailyRate: 1200, status: 'Available', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-12', bedNumber: 'GW-103', ward: 'General Medical Ward', wardType: 'General Ward', dailyRate: 1200, status: 'Maintenance', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-13', bedNumber: 'ER-01', ward: 'Emergency & Trauma Bay', wardType: 'Emergency Bay', dailyRate: 1800, status: 'Available', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-14', bedNumber: 'ER-02', ward: 'Emergency & Trauma Bay', wardType: 'Emergency Bay', dailyRate: 1800, status: 'Available', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-15', bedNumber: 'MAT-401', ward: 'Maternity & Pediatric Ward', wardType: 'Maternity / Ped', dailyRate: 3000, status: 'Available', currentAdmissionId: null, currentPatientId: null },
      { id: 'BED-16', bedNumber: 'PED-402', ward: 'Maternity & Pediatric Ward', wardType: 'Maternity / Ped', dailyRate: 3000, status: 'Available', currentAdmissionId: null, currentPatientId: null }
    ];

    const admissions = [
      {
        id: 'ADM-2026-0001',
        patientId: 'PAT-2026-0006',
        doctorId: 'DOC-002',
        bedId: 'BED-01',
        bedNumber: 'ICU-01',
        ward: 'Intensive Care Unit (ICU)',
        dailyRate: 6500,
        admissionType: 'Emergency Admission',
        provisionalDiagnosis: 'Unstable Angina (I20.0) — Rule out NSTEMI',
        triageLevel: 'Red',
        admittedAt: tPrev2,
        status: 'Admitted',
        roundNotes: [
          {
            id: 'RND-001',
            date: tPrev1,
            time: '09:15 AM',
            author: 'Dr. Arvind Menon',
            role: 'Doctor',
            type: 'Doctor Round',
            note: 'Hemodynamically stabilized on antiplatelets and statins. Troponin-I serial repeat negative. Scheduled for diagnostic Coronary Angiography.',
            vitals: { bp: '136/84', pulse: '80', spo2: '97', temp: '98.4' }
          },
          {
            id: 'RND-002',
            date: t0,
            time: '08:00 AM',
            author: 'Sister Clara Fernandes',
            role: 'Nurse',
            type: 'Nursing Vitals & Round',
            note: 'Patient comfortable, chest pain resolved (pain score 2/10). IV line patent, NPO maintained from 6 AM for Cath Lab.',
            vitals: { bp: '132/82', pulse: '78', spo2: '97', temp: '98.4' }
          }
        ],
        marTasks: [
          { id: 'MAR-101', medicineName: 'Atorva 20 (Atorvastatin 20mg)', dose: '1 Tab Oral', scheduledTime: '09:00 PM', status: 'Given', givenBy: 'Sister Clara Fernandes', givenAt: nowISO(-720) },
          { id: 'MAR-102', medicineName: 'Amlopres 5 (Amlodipine 5mg)', dose: '1 Tab Oral', scheduledTime: '08:00 AM', status: 'Given', givenBy: 'Sister Clara Fernandes', givenAt: nowISO(-180) },
          { id: 'MAR-103', medicineName: 'Normal Saline 0.9% IV 500ml', dose: '60 ml/hr IV', scheduledTime: '02:00 PM', status: 'Pending', givenBy: null, givenAt: null }
        ],
        dischargeSummary: null,
        created_at: nowISO(-3000),
        updated_at: nowISO(-25)
      },
      {
        id: 'ADM-2026-0002',
        patientId: 'PAT-2026-0007',
        doctorId: 'DOC-003',
        bedId: 'BED-05',
        bedNumber: 'PVT-301',
        ward: 'Private Deluxe Wing',
        dailyRate: 4500,
        admissionType: 'Planned IPD',
        provisionalDiagnosis: 'Severe Right Knee Osteoarthritis — Post Right TKR',
        triageLevel: 'Yellow',
        admittedAt: tPrev3,
        status: 'Admitted',
        roundNotes: [
          {
            id: 'RND-003',
            date: tPrev1,
            time: '10:30 AM',
            author: 'Dr. Raghavendra Rao',
            role: 'Doctor',
            type: 'Doctor Round',
            note: 'Surgical dressing clean and dry. Distal neurovascular status intact. Start assisted walker ambulation & knee CPM physiotherapy.',
            vitals: { bp: '124/78', pulse: '80', spo2: '98', temp: '98.6' }
          }
        ],
        marTasks: [
          { id: 'MAR-201', medicineName: 'Monocef 1g IV (Ceftriaxone)', dose: '1g IV BD', scheduledTime: '08:00 AM', status: 'Given', givenBy: 'Sister Clara Fernandes', givenAt: nowISO(-240) },
          { id: 'MAR-202', medicineName: 'Dolo 650 (Paracetamol)', dose: '1 Tab Oral', scheduledTime: '02:00 PM', status: 'Pending', givenBy: null, givenAt: null },
          { id: 'MAR-203', medicineName: 'Monocef 1g IV (Ceftriaxone)', dose: '1g IV BD', scheduledTime: '08:00 PM', status: 'Pending', givenBy: null, givenAt: null }
        ],
        dischargeSummary: null,
        created_at: nowISO(-4200),
        updated_at: nowISO(-50)
      }
    ];

    const surgeries = [
      {
        id: 'OT-2026-0001',
        patientId: 'PAT-2026-0006',
        surgeonId: 'DOC-002',
        anesthetist: 'Dr. Vikram Sethi (Cardiac Anesthesia)',
        otRoom: 'Cath Lab (OT-3)',
        procedureName: 'Coronary Angiography (Diagnostic)',
        procedurePrice: 18500,
        date: t0,
        time: '14:30',
        duration: '90 mins',
        anesthesiaType: 'Local + Conscious Sedation',
        status: 'Pre-Op Ready',
        preOpChecklist: {
          consentSigned: true,
          npoConfirmed: true,
          vitalsChecked: true,
          labsCleared: true,
          allergiesVerified: true
        },
        notes: 'Radial approach planned. Cardiology ICU bed ICU-01 reserved post-procedure.',
        created_at: nowISO(-400),
        updated_at: nowISO(-30)
      },
      {
        id: 'OT-2026-0002',
        patientId: 'PAT-2026-0007',
        surgeonId: 'DOC-003',
        anesthetist: 'Dr. Sunita Verma',
        otRoom: 'OT-2 (Orthopedics)',
        procedureName: 'Right Total Knee Replacement (TKR)',
        procedurePrice: 95000,
        date: tPrev2,
        time: '09:00',
        duration: '150 mins',
        anesthesiaType: 'Spinal + Epidural',
        status: 'Completed',
        preOpChecklist: {
          consentSigned: true,
          npoConfirmed: true,
          vitalsChecked: true,
          labsCleared: true,
          allergiesVerified: true
        },
        notes: 'Cruciate-retaining prosthesis implanted uneventfully. Transferred to PVT-301.',
        created_at: nowISO(-3500),
        updated_at: nowISO(-2800)
      },
      {
        id: 'OT-2026-0003',
        patientId: 'PAT-2026-0004',
        surgeonId: 'DOC-003',
        anesthetist: 'Dr. Sunita Verma',
        otRoom: 'Minor OT / Day Care',
        procedureName: 'Cervical Epidural / Trigger Point Physiotherapy',
        procedurePrice: 4500,
        date: tNext1,
        time: '11:00',
        duration: '45 mins',
        anesthesiaType: 'Local Anesthesia',
        status: 'Scheduled',
        preOpChecklist: {
          consentSigned: true,
          npoConfirmed: false,
          vitalsChecked: true,
          labsCleared: false,
          allergiesVerified: true
        },
        notes: 'Day-care orthopedic procedure if conservative oral meds insufficient.',
        created_at: nowISO(-60),
        updated_at: nowISO(-60)
      }
    ];

    const consultations = [
      {
        id: 'CON-2026-0001',
        patientId: 'PAT-2026-0001',
        doctorId: 'DOC-001',
        appointmentId: 'APT-2026-0001',
        date: tPrev7,
        chiefComplaint: 'Post-prandial epigastric burning, reflux, and blood pressure review',
        symptoms: 'Heartburn after spicy meals, mild sleep disruption, no chest pain or dyspnea',
        symptomDuration: '3 weeks',
        observations: 'Soft abdomen, mild epigastric tenderness, lungs clear, S1/S2 normal',
        diagnosis: 'Gastro-Esophageal Reflux Disease (GERD) with Essential Hypertension',
        icdCode: 'K21.9',
        severity: 'Moderate',
        disposition: 'Follow-up Required',
        vitals: { bp: '124/80', pulse: '76', spo2: '99', rr: '16', temp: '98.4', weight: '72', height: '175', bmi: '23.5', glucose: '96', painScore: '2' },
        lifestyleRecs: 'Elevate head-end of bed by 15 degrees; avoid lying down within 2 hours of dinner; 30 mins daily brisk walk.',
        dietaryRecs: 'Low-sodium DASH diet; avoid caffeine, carbonated beverages, and deep-fried foods.',
        treatmentPlan: 'PPI therapy (Pantoprazole 40mg OD) + continue Amlodipine 5mg OD. Review CBC report.',
        followUpDate: tNext7,
        referredDepartment: '',
        notes: 'Discussed medication adherence and salt restriction.',
        status: 'Completed',
        created_at: nowISO(-10050),
        updated_at: nowISO(-10000)
      },
      {
        id: 'CON-2026-0002',
        patientId: 'PAT-2026-0003',
        doctorId: 'DOC-001',
        appointmentId: 'APT-2026-0003',
        date: t0,
        chiefComplaint: 'Routine Type 2 Diabetes follow-up & bilateral knee stiffness',
        symptoms: 'Morning knee crepitus, mild afternoon fatigue, polyuria absent',
        symptomDuration: '2 months',
        observations: 'No joint effusion, intact pedal pulses, normal monofilament foot sensation',
        diagnosis: 'Type 2 Diabetes Mellitus with Early Knee Osteoarthritis',
        icdCode: 'E11.9',
        severity: 'Routine',
        disposition: 'Follow-up Required',
        vitals: { bp: '134/86', pulse: '74', spo2: '98', rr: '16', temp: '98.2', weight: '81', height: '170', bmi: '28.0', glucose: '168', painScore: '3' },
        lifestyleRecs: '30 mins daily low-impact walking or cycling; quadriceps strengthening.',
        dietaryRecs: 'Complex carbohydrate controlled diabetic diet; high fiber vegetables, avoid refined sugars.',
        treatmentPlan: 'Ordered CBC, Fasting/PP Blood Glucose & HbA1c, and Chest X-Ray prior to dose adjustment.',
        followUpDate: tNext14,
        referredDepartment: 'Orthopedics & Joint Replacement',
        notes: 'Referred to Orthopedics if knee pain persists after weight reduction.',
        status: 'Completed',
        created_at: nowISO(-80),
        updated_at: nowISO(-45)
      },
      {
        id: 'CON-2026-0003',
        patientId: 'PAT-2026-0004',
        doctorId: 'DOC-003',
        appointmentId: 'APT-2026-0004',
        date: t0,
        chiefComplaint: 'Persistent neck stiffness radiating to right shoulder & arm',
        symptoms: 'Pain worsens after prolonged laptop work; intermittent mild paresthesia',
        symptomDuration: '3 weeks',
        observations: 'Paraspinal trapezius spasm, positive Spurling test mild, grip strength 5/5 bilaterally',
        diagnosis: 'Cervical Spondylosis / Cervicalgia with Mild Radiculopathy',
        icdCode: 'M54.2',
        severity: 'Moderate',
        disposition: 'OPD Discharge',
        vitals: { bp: '116/74', pulse: '78', spo2: '99', rr: '16', temp: '98.5', weight: '61', height: '162', bmi: '23.2', painScore: '5' },
        lifestyleRecs: 'Ergonomic monitor elevation, cervical isometric exercises, avoid heavy overhead lifting.',
        dietaryRecs: 'Adequate calcium & protein intake; Vitamin D supplementation.',
        treatmentPlan: 'Neurotropic B-complex + topical Diclofenac gel + PPI cover (avoiding oral NSAIDs due to Ibuprofen allergy).',
        followUpDate: tNext7,
        referredDepartment: '',
        notes: 'Prescription dispatched to Pharmacy. Note Ibuprofen allergy respected.',
        status: 'Completed',
        created_at: nowISO(-60),
        updated_at: nowISO(-30)
      },
      {
        id: 'CON-2026-0004',
        patientId: 'PAT-2026-0005',
        doctorId: 'DOC-001',
        appointmentId: 'APT-2026-0005',
        date: t0,
        chiefComplaint: 'Post-prandial bloating and follow-up for Fatty Liver Grade I',
        symptoms: 'Upper abdominal fullness after lunch, mild right hypochondriac ache',
        symptomDuration: '1 month',
        observations: 'Soft abdomen, mild hepatomegaly 1cm below costal margin, no icterus',
        diagnosis: 'Non-Alcoholic Fatty Liver Disease (NAFLD Grade I)',
        icdCode: 'K76.0',
        severity: 'Routine',
        disposition: 'OPD Discharge',
        vitals: { bp: '126/82', pulse: '72', spo2: '98', rr: '16', temp: '98.4', weight: '84', height: '174', bmi: '27.7', painScore: '1' },
        lifestyleRecs: 'Target 5-7% weight reduction over 3 months; 45 mins daily aerobic exercise.',
        dietaryRecs: 'High-protein, low-fructose diet; avoid alcohol, sugary drinks, and saturated fats.',
        treatmentPlan: 'Pantoprazole 40mg + Vitamin B-Complex; repeat LFT & Lipid Profile in 3 months.',
        followUpDate: tNext14,
        referredDepartment: '',
        notes: 'Reviewed LFT report; medicines dispensed.',
        status: 'Completed',
        created_at: nowISO(-110),
        updated_at: nowISO(-35)
      }
    ];

    const prescriptions = [
      {
        id: 'RX-2026-0001',
        patientId: 'PAT-2026-0001',
        doctorId: 'DOC-001',
        consultationId: 'CON-2026-0001',
        context: 'OPD',
        date: tPrev7,
        status: 'Dispensed',
        dispensedAt: nowISO(-9950),
        dispensedBy: 'Kavita Joshi',
        dispensingNotes: 'Counseled on empty-stomach timing for Pantoprazole.',
        items: [
          { medicineId: 'MED-003', medicineName: 'Pan 40 (Pantoprazole 40mg)', category: 'Tablet / Capsule', dosage: '1 Tablet', frequency: 'Once daily (OD)', duration: '15 days', quantity: 1, unitPrice: 155, timing: 'Before Food', instructions: 'Take 30 mins before breakfast', available: true },
          { medicineId: 'MED-006', medicineName: 'Amlopres 5 (Amlodipine 5mg)', category: 'Tablet / Capsule', dosage: '1 Tablet', frequency: 'Once daily (OD)', duration: '15 days', quantity: 1, unitPrice: 82, timing: 'After Food', instructions: 'Take at the same time every morning', available: true }
        ],
        created_at: nowISO(-10000),
        updated_at: nowISO(-9950)
      },
      {
        id: 'RX-2026-0002',
        patientId: 'PAT-2026-0004',
        doctorId: 'DOC-003',
        consultationId: 'CON-2026-0003',
        context: 'OPD',
        date: t0,
        status: 'Pending',
        dispensedAt: null,
        dispensedBy: null,
        dispensingNotes: '',
        items: [
          { medicineId: 'MED-011', medicineName: 'Neurobion Forte', category: 'Supplement / Vitamin', dosage: '1 Tablet', frequency: 'Once daily (OD)', duration: '30 days', quantity: 1, unitPrice: 48, timing: 'After Food', instructions: 'Take after lunch with water', available: true },
          { medicineId: 'MED-008', medicineName: 'Voveran Emulgel', category: 'Ointment / Cream / Gel', dosage: 'Topical thin layer', frequency: 'Twice daily (BD)', duration: '14 days', quantity: 1, unitPrice: 135, timing: 'External Application', instructions: 'Apply gently over neck & right trapezius; do not massage vigorously', available: true }
        ],
        created_at: nowISO(-30),
        updated_at: nowISO(-30)
      },
      {
        id: 'RX-2026-0003',
        patientId: 'PAT-2026-0005',
        doctorId: 'DOC-001',
        consultationId: 'CON-2026-0004',
        context: 'OPD',
        date: t0,
        status: 'Dispensed',
        dispensedAt: nowISO(-20),
        dispensedBy: 'Kavita Joshi',
        dispensingNotes: 'Dispensed fresh batch.',
        items: [
          { medicineId: 'MED-003', medicineName: 'Pan 40 (Pantoprazole 40mg)', category: 'Tablet / Capsule', dosage: '1 Tablet', frequency: 'Once daily (OD)', duration: '15 days', quantity: 1, unitPrice: 155, timing: 'Before Food', instructions: 'Before breakfast', available: true },
          { medicineId: 'MED-011', medicineName: 'Neurobion Forte', category: 'Supplement / Vitamin', dosage: '1 Tablet', frequency: 'Once daily (OD)', duration: '30 days', quantity: 1, unitPrice: 48, timing: 'After Food', instructions: 'After breakfast', available: true }
        ],
        created_at: nowISO(-40),
        updated_at: nowISO(-20)
      }
    ];

    const labOrders = [
      {
        id: 'LAB-2026-0001',
        patientId: 'PAT-2026-0001',
        doctorId: 'DOC-001',
        consultationId: 'CON-2026-0001',
        testId: 'TST-01',
        testCode: 'CBC',
        testName: 'Complete Blood Count (CBC)',
        modality: 'Pathology',
        price: 450,
        clinicalReason: 'Baseline fatigue & inflammatory markers',
        priority: 'Normal',
        instructions: 'No fasting required',
        status: 'Report Ready',
        orderDate: tPrev7,
        reportId: 'REP-2026-0001',
        created_at: nowISO(-10000),
        updated_at: nowISO(-9800)
      },
      {
        id: 'LAB-2026-0002',
        patientId: 'PAT-2026-0003',
        doctorId: 'DOC-001',
        consultationId: 'CON-2026-0002',
        testId: 'TST-01',
        testCode: 'CBC',
        testName: 'Complete Blood Count (CBC)',
        modality: 'Pathology',
        price: 450,
        clinicalReason: 'Check ESR & baseline hemoglobin for joint inflammation',
        priority: 'Normal',
        instructions: 'EDTA sample',
        status: 'Test Requested',
        orderDate: t0,
        reportId: null,
        created_at: nowISO(-45),
        updated_at: nowISO(-45)
      },
      {
        id: 'LAB-2026-0003',
        patientId: 'PAT-2026-0003',
        doctorId: 'DOC-001',
        consultationId: 'CON-2026-0002',
        testId: 'TST-02',
        testCode: 'FBS',
        testName: 'Blood Sugar (Fasting, PP & HbA1c)',
        modality: 'Pathology',
        price: 400,
        clinicalReason: 'Quarterly Type 2 Diabetes glycemic control assessment',
        priority: 'Urgent',
        instructions: '8-10 hrs fasting sample required',
        status: 'Sample Collection Pending',
        orderDate: t0,
        reportId: null,
        created_at: nowISO(-44),
        updated_at: nowISO(-40)
      },
      {
        id: 'LAB-2026-0004',
        patientId: 'PAT-2026-0003',
        doctorId: 'DOC-001',
        consultationId: 'CON-2026-0002',
        testId: 'TST-09',
        testCode: 'XRAY-CHEST',
        testName: 'Digital X-Ray Chest (PA View)',
        modality: 'Radiology',
        price: 550,
        clinicalReason: 'Pre-exercise baseline cardiopulmonary screening',
        priority: 'Normal',
        instructions: 'Remove metallic jewelry before imaging',
        status: 'Test Requested',
        orderDate: t0,
        reportId: null,
        created_at: nowISO(-43),
        updated_at: nowISO(-43)
      },
      {
        id: 'LAB-2026-0005',
        patientId: 'PAT-2026-0005',
        doctorId: 'DOC-001',
        consultationId: 'CON-2026-0004',
        testId: 'TST-03',
        testCode: 'LFT',
        testName: 'Liver Function Test (LFT)',
        modality: 'Pathology',
        price: 750,
        clinicalReason: 'NAFLD Grade I baseline transaminases',
        priority: 'Normal',
        instructions: 'Morning fasting sample',
        status: 'Report Ready',
        orderDate: t0,
        reportId: 'REP-2026-0002',
        created_at: nowISO(-105),
        updated_at: nowISO(-40)
      },
      {
        id: 'LAB-2026-0006',
        patientId: 'PAT-2026-0006',
        doctorId: 'DOC-002',
        consultationId: null,
        testId: 'TST-12',
        testCode: 'ECHO-2D',
        testName: '2D Echocardiography + Color Doppler',
        modality: 'Cardiology',
        price: 2200,
        clinicalReason: 'Evaluate LV systolic function & RWMA prior to Cath Lab',
        priority: 'Urgent',
        instructions: 'Bedside ICU portable Echo',
        status: 'Report Ready',
        orderDate: tPrev1,
        reportId: 'REP-2026-0003',
        created_at: nowISO(-1500),
        updated_at: nowISO(-1200)
      }
    ];

    const labReports = [
      {
        id: 'REP-2026-0001',
        labOrderId: 'LAB-2026-0001',
        patientId: 'PAT-2026-0001',
        doctorId: 'DOC-001',
        testName: 'Complete Blood Count (CBC)',
        modality: 'Pathology',
        reportDate: tPrev7,
        uploadedBy: 'Vikramaditya Nair',
        observations: 'All hematological indices are within normal physiological limits.',
        technicianNotes: 'Sample processed on automated 5-part analyzer.',
        fileId: null,
        fileName: null,
        fileType: null,
        parameters: [
          { name: 'Hemoglobin', result: '14.6', unit: 'g/dL', range: '13.0 - 17.0', flag: 'Normal' },
          { name: 'Total WBC Count', result: '7,200', unit: 'cells/mcL', range: '4,000 - 11,000', flag: 'Normal' },
          { name: 'RBC Count', result: '5.1', unit: 'million/mcL', range: '4.5 - 5.9', flag: 'Normal' },
          { name: 'Platelet Count', result: '2.6', unit: 'lakh/mcL', range: '1.5 - 4.5', flag: 'Normal' },
          { name: 'ESR', result: '12', unit: 'mm/hr', range: '0 - 20', flag: 'Normal' }
        ],
        version: 1,
        versionHistory: [
          { version: 1, date: tPrev7, updatedBy: 'Vikramaditya Nair', note: 'Initial published report' }
        ],
        doctorFollowUpNote: 'CBC is normal. Continue Pantoprazole & Amlodipine regimen.',
        created_at: nowISO(-9800),
        updated_at: nowISO(-9700)
      },
      {
        id: 'REP-2026-0002',
        labOrderId: 'LAB-2026-0005',
        patientId: 'PAT-2026-0005',
        doctorId: 'DOC-001',
        testName: 'Liver Function Test (LFT)',
        modality: 'Pathology',
        reportDate: t0,
        uploadedBy: 'Vikramaditya Nair',
        observations: 'Mildly elevated SGPT & SGOT consistent with NAFLD Grade I.',
        technicianNotes: 'Re-verified elevated transaminases on duplicate run.',
        fileId: null,
        fileName: null,
        fileType: null,
        parameters: [
          { name: 'Total Bilirubin', result: '0.9', unit: 'mg/dL', range: '0.2 - 1.2', flag: 'Normal' },
          { name: 'SGOT (AST)', result: '48', unit: 'U/L', range: '5 - 40', flag: 'High' },
          { name: 'SGPT (ALT)', result: '64', unit: 'U/L', range: '7 - 56', flag: 'High' },
          { name: 'Alkaline Phosphatase', result: '112', unit: 'U/L', range: '44 - 147', flag: 'Normal' },
          { name: 'Serum Albumin', result: '4.2', unit: 'g/dL', range: '3.5 - 5.0', flag: 'Normal' }
        ],
        version: 1,
        versionHistory: [
          { version: 1, date: t0, updatedBy: 'Vikramaditya Nair', note: 'Published LFT results' }
        ],
        doctorFollowUpNote: '',
        created_at: nowISO(-40),
        updated_at: nowISO(-40)
      },
      {
        id: 'REP-2026-0003',
        labOrderId: 'LAB-2026-0006',
        patientId: 'PAT-2026-0006',
        doctorId: 'DOC-002',
        testName: '2D Echocardiography + Color Doppler',
        modality: 'Cardiology',
        reportDate: tPrev1,
        uploadedBy: 'Vikramaditya Nair',
        observations: 'Preserved left ventricular systolic function (LVEF 56%). Mild concentric LVH. No pericardial effusion.',
        technicianNotes: 'Bedside ICU portable 2D-Echo performed in supine position.',
        fileId: null,
        fileName: null,
        fileType: null,
        parameters: [
          { name: 'LVEF (Ejection Fraction)', result: '56', unit: '%', range: '55 - 70', flag: 'Normal' },
          { name: 'Wall Motion', result: 'Mild basal hypokinesia', unit: '-', range: 'No RWMA', flag: 'High' },
          { name: 'Valves', result: 'Trivial MR, otherwise normal', unit: '-', range: 'Structurally normal', flag: 'Normal' }
        ],
        version: 1,
        versionHistory: [
          { version: 1, date: tPrev1, updatedBy: 'Vikramaditya Nair', note: 'Cardiology Echo report published' }
        ],
        doctorFollowUpNote: 'LVEF preserved. Proceed with planned Coronary Angiography.',
        created_at: nowISO(-1200),
        updated_at: nowISO(-1100)
      }
    ];

    const invoices = [
      {
        id: 'INV-2026-0001',
        patientId: 'PAT-2026-0001',
        date: tPrev7,
        payerType: 'Self-Pay (Direct)',
        insuranceProvider: 'Self-Pay (Direct)',
        insurancePolicyNo: '',
        insuranceCoveredAmount: 0,
        items: [
          { category: 'Registration', description: 'New Patient Registration Fee', qty: 1, rate: 250, amount: 250 },
          { category: 'Consultation', description: 'Consultation — Dr. Meenakshi Iyer', qty: 1, rate: 600, amount: 600 },
          { category: 'Laboratory', description: 'Complete Blood Count (CBC)', qty: 1, rate: 450, amount: 450 },
          { category: 'Medicine', description: 'Pan 40 (1), Amlopres 5 (1)', qty: 1, rate: 237, amount: 237 }
        ],
        subtotal: 1537,
        discount: 37,
        taxRate: 5,
        taxAmount: 75,
        total: 1575,
        paidAmount: 1575,
        balanceAmount: 0,
        status: 'Paid',
        paymentMethod: 'UPI',
        createdBy: 'Ananya Deshmukh',
        created_at: nowISO(-9750),
        updated_at: nowISO(-9740)
      },
      {
        id: 'INV-2026-0002',
        patientId: 'PAT-2026-0005',
        date: t0,
        payerType: 'Self-Pay (Direct)',
        insuranceProvider: 'Self-Pay (Direct)',
        insurancePolicyNo: '',
        insuranceCoveredAmount: 0,
        items: [
          { category: 'Consultation', description: 'Consultation — Dr. Meenakshi Iyer', qty: 1, rate: 600, amount: 600 },
          { category: 'Laboratory', description: 'Liver Function Test (LFT)', qty: 1, rate: 750, amount: 750 },
          { category: 'Medicine', description: 'Pan 40 (1), Neurobion Forte (1)', qty: 1, rate: 203, amount: 203 }
        ],
        subtotal: 1553,
        discount: 53,
        taxRate: 5,
        taxAmount: 75,
        total: 1575,
        paidAmount: 500,
        balanceAmount: 1075,
        status: 'Partial',
        paymentMethod: 'UPI',
        createdBy: 'Ananya Deshmukh',
        created_at: nowISO(-18),
        updated_at: nowISO(-15)
      },
      {
        id: 'INV-2026-0003',
        patientId: 'PAT-2026-0006',
        date: t0,
        payerType: 'Insurance / TPA Cashless',
        insuranceProvider: 'Star Health & Allied Insurance',
        insurancePolicyNo: 'STAR-2026-77491',
        insuranceCoveredAmount: 25000,
        items: [
          { category: 'IPD Room & Bed', description: 'ICU Stay — ICU-01 (2 days @ ₹6,500/day)', qty: 2, rate: 6500, amount: 13000 },
          { category: 'Cardiology', description: '2D Echocardiography + Color Doppler', qty: 1, rate: 2200, amount: 2200 },
          { category: 'Surgery / OT', description: 'Coronary Angiography (Cath Lab)', qty: 1, rate: 18500, amount: 18500 }
        ],
        subtotal: 33700,
        discount: 0,
        taxRate: 0,
        taxAmount: 0,
        total: 33700,
        paidAmount: 25000,
        balanceAmount: 8700,
        status: 'Partial',
        paymentMethod: 'Insurance / TPA',
        createdBy: 'Ananya Deshmukh',
        created_at: nowISO(-60),
        updated_at: nowISO(-55)
      }
    ];

    const payments = [
      {
        id: 'PAY-2026-0001',
        invoiceId: 'INV-2026-0001',
        patientId: 'PAT-2026-0001',
        amount: 1575,
        method: 'UPI',
        type: 'Full Payment',
        reference: 'UPI-4108293102',
        date: tPrev7,
        recordedBy: 'Ananya Deshmukh',
        created_at: nowISO(-9740)
      },
      {
        id: 'PAY-2026-0002',
        invoiceId: 'INV-2026-0002',
        patientId: 'PAT-2026-0005',
        amount: 500,
        method: 'UPI',
        type: 'Advance Payment',
        reference: 'UPI-5910283741',
        date: t0,
        recordedBy: 'Ananya Deshmukh',
        created_at: nowISO(-15)
      },
      {
        id: 'PAY-2026-0003',
        invoiceId: 'INV-2026-0003',
        patientId: 'PAT-2026-0006',
        amount: 25000,
        method: 'Insurance / TPA',
        type: 'TPA Pre-Authorization Approval',
        reference: 'TPA-STAR-89210',
        date: t0,
        recordedBy: 'Ananya Deshmukh',
        created_at: nowISO(-55)
      }
    ];

    const stockMovements = [
      { id: 'MOV-001', medicineId: 'MED-003', medicineName: 'Pan 40', type: 'Dispense', qtyChange: -1, balanceAfter: 9, reference: 'RX-2026-0001', by: 'Kavita Joshi', date: nowISO(-9950) },
      { id: 'MOV-002', medicineId: 'MED-006', medicineName: 'Amlopres 5', type: 'Dispense', qtyChange: -1, balanceAfter: 42, reference: 'RX-2026-0001', by: 'Kavita Joshi', date: nowISO(-9950) },
      { id: 'MOV-003', medicineId: 'MED-003', medicineName: 'Pan 40', type: 'Dispense', qtyChange: -1, balanceAfter: 9, reference: 'RX-2026-0003', by: 'Kavita Joshi', date: nowISO(-20) },
      { id: 'MOV-004', medicineId: 'MED-011', medicineName: 'Neurobion Forte', type: 'Dispense', qtyChange: -1, balanceAfter: 50, reference: 'RX-2026-0003', by: 'Kavita Joshi', date: nowISO(-20) }
    ];

    const notifications = [
      { id: 'NTF-001', title: 'Patient Sent to Doctor', message: 'Priya Nair (PAT-2026-0002) is waiting for Dr. Meenakshi Iyer [Urgent].', targetRoles: ['doctor', 'admin', 'receptionist'], recordId: 'PAT-2026-0002', readBy: [], created_at: nowISO(-18) },
      { id: 'NTF-002', title: 'ER Triage Intake', message: 'Arjun Reddy (PAT-2026-0008) triaged Yellow in ER — ready for Orthopedic evaluation.', targetRoles: ['doctor', 'nurse', 'receptionist', 'admin'], recordId: 'PAT-2026-0008', readBy: [], created_at: nowISO(-12) },
      { id: 'NTF-003', title: 'New Diagnostics Ordered', message: 'CBC, Blood Sugar & Chest X-Ray ordered for Suresh Patel (PAT-2026-0003).', targetRoles: ['lab', 'admin'], recordId: 'LAB-2026-0002', readBy: [], created_at: nowISO(-45) },
      { id: 'NTF-004', title: 'New Prescription Order', message: 'RX-2026-0002 received for Meera Krishnan (PAT-2026-0004).', targetRoles: ['pharmacy', 'admin'], recordId: 'RX-2026-0002', readBy: [], created_at: nowISO(-30) },
      { id: 'NTF-005', title: 'IPD Cath Lab Pre-Op Ready', message: 'Vikram Singhania (ICU-01) cleared pre-op checklist for Coronary Angiography at 14:30.', targetRoles: ['doctor', 'nurse', 'admin'], recordId: 'OT-2026-0001', readBy: [], created_at: nowISO(-30) },
      { id: 'NTF-006', title: 'Low Stock Alert', message: 'Pan 40 (9) & Monocef 1g IV (7) are below minimum stock. Asthalin Inhaler is Out of Stock.', targetRoles: ['pharmacy', 'admin'], recordId: 'MED-003', readBy: [], created_at: nowISO(-10) }
    ];

    const activityLogs = [
      { id: 'ACT-001', user: 'Sister Clara Fernandes', role: 'nurse', action: 'Recorded Yellow triage vitals for ER walk-in Arjun Reddy', recordId: 'PAT-2026-0008', timestamp: nowISO(-12) },
      { id: 'ACT-002', user: 'Ananya Deshmukh', role: 'receptionist', action: 'Sent patient Priya Nair to Dr. Meenakshi Iyer', recordId: 'PAT-2026-0002', timestamp: nowISO(-18) },
      { id: 'ACT-003', user: 'Kavita Joshi', role: 'pharmacy', action: 'Dispensed prescription RX-2026-0003 for Rohan Verma', recordId: 'RX-2026-0003', timestamp: nowISO(-20) },
      { id: 'ACT-004', user: 'Dr. Raghavendra Rao', role: 'doctor', action: 'Created prescription RX-2026-0002 for Meera Krishnan', recordId: 'RX-2026-0002', timestamp: nowISO(-30) },
      { id: 'ACT-005', user: 'Vikramaditya Nair', role: 'lab', action: 'Published LFT report REP-2026-0002 for Rohan Verma', recordId: 'REP-2026-0002', timestamp: nowISO(-40) },
      { id: 'ACT-006', user: 'Dr. Meenakshi Iyer', role: 'doctor', action: 'Ordered CBC, FBS & Digital Chest X-Ray for Suresh Patel', recordId: 'LAB-2026-0002', timestamp: nowISO(-45) },
      { id: 'ACT-007', user: 'Ananya Deshmukh', role: 'receptionist', action: 'Recorded Star Health TPA Pre-Auth ₹25,000 for INV-2026-0003', recordId: 'INV-2026-0003', timestamp: nowISO(-55) }
    ];

    return {
      [KEYS.SETTINGS]: settings,
      [KEYS.USERS]: users,
      [KEYS.DOCTORS]: doctors,
      [KEYS.PATIENTS]: patients,
      [KEYS.APPOINTMENTS]: appointments,
      [KEYS.CONSULTATIONS]: consultations,
      [KEYS.PRESCRIPTIONS]: prescriptions,
      [KEYS.MEDICINES]: medicines,
      [KEYS.INVENTORY]: inventory,
      [KEYS.LAB_ORDERS]: labOrders,
      [KEYS.LAB_REPORTS]: labReports,
      [KEYS.BEDS]: beds,
      [KEYS.ADMISSIONS]: admissions,
      [KEYS.SURGERIES]: surgeries,
      [KEYS.INVOICES]: invoices,
      [KEYS.PAYMENTS]: payments,
      [KEYS.NOTIFICATIONS]: notifications,
      [KEYS.ACTIVITY_LOGS]: activityLogs,
      [KEYS.STOCK_MOVEMENTS]: stockMovements,
      [KEYS.SUBSTITUTIONS]: []
    };
  }

  /* ------------------------------------------------------------------------
     Storage API
     ------------------------------------------------------------------------ */
  const Storage = {
    KEYS,
    FileStore,

    init(forceReset = false) {
      if (forceReset || !localStorage.getItem(KEYS.SEEDED)) {
        const seed = buildSeedData();
        Object.keys(seed).forEach((k) => {
          localStorage.setItem(k, JSON.stringify(seed[k]));
        });
        localStorage.setItem(KEYS.SEEDED, 'true');
        if (forceReset) {
          FileStore.clearAll();
          localStorage.removeItem('hms_tour_seen_roles');
        }
      }
    },

    get(key, fallback = []) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (err) {
        console.error('HMS Storage get error:', key, err);
        return fallback;
      }
    },

    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (err) {
        console.error('HMS Storage set error:', key, err);
      }
    },

    exportAll() {
      const payload = {
        exportedAt: new Date().toISOString(),
        app: 'ApexCare Multi-Specialty HMS',
        version: '2.0',
        data: {}
      };
      Object.values(KEYS).forEach((k) => {
        if (k === KEYS.SEEDED) return;
        payload.data[k] = this.get(k, null);
      });
      return JSON.stringify(payload, null, 2);
    },

    importAll(jsonString) {
      const parsed = JSON.parse(jsonString);
      const dataObj = parsed.data || parsed;
      const validKeys = Object.values(KEYS).filter((k) => k !== KEYS.SEEDED);
      let importedCount = 0;
      validKeys.forEach((k) => {
        if (dataObj[k] !== undefined && dataObj[k] !== null) {
          this.set(k, dataObj[k]);
          importedCount++;
        }
      });
      if (importedCount === 0) {
        throw new Error('No valid HMS collections found in JSON file.');
      }
      localStorage.setItem(KEYS.SEEDED, 'true');
      return importedCount;
    },

    resetDemoData() {
      this.init(true);
    }
  };

  AHMS.Storage = Storage;
  window.HMS = AHMS;
})(window.AHMS);
