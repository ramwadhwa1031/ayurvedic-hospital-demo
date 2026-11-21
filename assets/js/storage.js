/* ==========================================================================
   PrakritiCare AHMS — LocalStorage, IndexedDB File Store & Demo Seed Data
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const KEYS = {
    USERS: 'ahms_users',
    PATIENTS: 'ahms_patients',
    DOCTORS: 'ahms_doctors',
    APPOINTMENTS: 'ahms_appointments',
    CONSULTATIONS: 'ahms_consultations',
    PRESCRIPTIONS: 'ahms_prescriptions',
    MEDICINES: 'ahms_medicines',
    INVENTORY: 'ahms_inventory',
    LAB_ORDERS: 'ahms_lab_orders',
    LAB_REPORTS: 'ahms_lab_reports',
    INVOICES: 'ahms_invoices',
    PAYMENTS: 'ahms_payments',
    NOTIFICATIONS: 'ahms_notifications',
    ACTIVITY_LOGS: 'ahms_activity_logs',
    SETTINGS: 'ahms_settings',
    STOCK_MOVEMENTS: 'ahms_stock_movements',
    SUBSTITUTIONS: 'ahms_substitutions',
    SEEDED: 'ahms_seeded_v1'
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
     IndexedDB Wrapper for Lab Report Uploaded Files (PDF / JPG / PNG)
     ------------------------------------------------------------------------ */
  const DB_NAME = 'ahms_files_db';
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
          localStorage.setItem('ahms_file_' + id, JSON.stringify(fileMeta));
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
        const raw = localStorage.getItem('ahms_file_' + id);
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
     Default Demo Seed Data
     ------------------------------------------------------------------------ */
  function buildSeedData() {
    const t0 = todayISO(0);
    const tPrev3 = todayISO(-3);
    const tPrev7 = todayISO(-7);
    const tPrev14 = todayISO(-14);
    const tNext7 = todayISO(7);
    const tNext14 = todayISO(14);
    const expSoon = todayISO(24);
    const expNormal1 = todayISO(240);
    const expNormal2 = todayISO(380);

    const settings = {
      hospitalName: 'PrakritiCare Ayurvedic Hospital',
      tagline: 'Holistic Ayurveda & Integrated Clinical Care',
      logo: 'assets/images/logo.svg',
      address: '42, 100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
      phone: '+91 80 4128 7700',
      email: 'care@prakriticare.in',
      website: 'www.prakriticare.in',
      gstNumber: '29AABCP4821K1Z5',
      gstRate: 5,
      registrationFee: 200,
      defaultConsultationFee: 500,
      workingHours: '08:00 AM - 08:00 PM (Mon - Sat)',
      departments: [
        { id: 'DEPT-01', name: 'Kayachikitsa (General Medicine)', head: 'Dr. Meenakshi Iyer', status: 'Active' },
        { id: 'DEPT-02', name: 'Panchakarma Therapy', head: 'Dr. Raghavendra Shastri', status: 'Active' },
        { id: 'DEPT-03', name: 'Prasuti Tantra & Stri Roga', head: 'Dr. Nandini Menon', status: 'Active' },
        { id: 'DEPT-04', name: 'Shalya & Shalakya Tantra', head: 'Dr. Karthikeya Hegde', status: 'Active' },
        { id: 'DEPT-05', name: 'Swasthavritta & Lifestyle', head: 'Dr. Meenakshi Iyer', status: 'Active' }
      ],
      medicineCategories: [
        'Churna (Herbal Powder)',
        'Vati / Guggulu (Tablets)',
        'Kashayam (Decoction)',
        'Asava / Arishta (Fermented Tonic)',
        'Taila (Medicated Oil)',
        'Lehyam (Herbal Jam)',
        'Ghrita (Medicated Ghee)'
      ],
      treatmentCategories: [
        { id: 'TRT-01', name: 'Abhyanga (Therapeutic Oil Massage)', price: 1200, duration: '45 mins' },
        { id: 'TRT-02', name: 'Shirodhara (Stress & Sleep Therapy)', price: 1800, duration: '60 mins' },
        { id: 'TRT-03', name: 'Nasya Karma (Sinus & Migraine)', price: 900, duration: '30 mins' },
        { id: 'TRT-04', name: 'Kati Basti (Lower Back Care)', price: 1500, duration: '45 mins' },
        { id: 'TRT-05', name: 'Virechana Detox Package', price: 4500, duration: '5 Days' }
      ],
      labTestCatalog: [
        {
          id: 'TST-01',
          code: 'CBC',
          name: 'Complete Blood Count (CBC)',
          category: 'Hematology',
          price: 450,
          turnaround: '4 hrs',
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
          name: 'Blood Sugar (Fasting & PP)',
          category: 'Biochemistry',
          price: 300,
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
          category: 'Biochemistry',
          price: 750,
          turnaround: '6 hrs',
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
          name: 'Kidney Function Test (KFT)',
          category: 'Biochemistry',
          price: 700,
          turnaround: '6 hrs',
          parameters: [
            { name: 'Blood Urea', unit: 'mg/dL', range: '15 - 40' },
            { name: 'Serum Creatinine', unit: 'mg/dL', range: '0.7 - 1.3' },
            { name: 'Uric Acid', unit: 'mg/dL', range: '3.5 - 7.2' },
            { name: 'Serum Sodium', unit: 'mEq/L', range: '136 - 145' }
          ]
        },
        {
          id: 'TST-05',
          code: 'LIPID',
          name: 'Lipid Profile',
          category: 'Biochemistry',
          price: 650,
          turnaround: '6 hrs',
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
          category: 'Endocrinology',
          price: 800,
          turnaround: '8 hrs',
          parameters: [
            { name: 'Total T3', unit: 'ng/dL', range: '80 - 200' },
            { name: 'Total T4', unit: 'mcg/dL', range: '5.1 - 14.1' },
            { name: 'TSH', unit: 'mIU/L', range: '0.4 - 4.2' }
          ]
        },
        {
          id: 'TST-07',
          code: 'URINE',
          name: 'Urine Routine & Microscopy',
          category: 'Clinical Pathology',
          price: 250,
          turnaround: '2 hrs',
          parameters: [
            { name: 'Color', unit: '-', range: 'Pale Yellow' },
            { name: 'pH', unit: '-', range: '4.5 - 8.0' },
            { name: 'Sugar', unit: '-', range: 'Nil' },
            { name: 'Albumin', unit: '-', range: 'Nil' },
            { name: 'Pus Cells', unit: '/hpf', range: '0 - 5' }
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
        email: 'admin@prakriticare.in',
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
        roleLabel: 'Receptionist',
        department: 'Front Desk & Registration',
        email: 'reception@prakriticare.in',
        phone: '+91 98450 10002',
        status: 'Active',
        permissions: ['patients', 'appointments', 'queue', 'billing'],
        created_at: nowISO(-19000),
        updated_at: nowISO(-1000)
      },
      {
        id: 'USR-003',
        username: 'doctor',
        password: 'doctor123',
        name: 'Dr. Meenakshi Iyer',
        role: 'doctor',
        roleLabel: 'Senior Ayurvedic Physician',
        department: 'Kayachikitsa (General Medicine)',
        doctorId: 'DOC-001',
        email: 'dr.meenakshi@prakriticare.in',
        phone: '+91 98450 10003',
        status: 'Active',
        permissions: ['queue', 'consultation', 'prescriptions', 'lab_requests'],
        created_at: nowISO(-19000),
        updated_at: nowISO(-1000)
      },
      {
        id: 'USR-004',
        username: 'lab',
        password: 'lab123',
        name: 'Vikramaditya Nair',
        role: 'lab',
        roleLabel: 'Lab Technician',
        department: 'Diagnostics & Pathology',
        email: 'lab@prakriticare.in',
        phone: '+91 98450 10004',
        status: 'Active',
        permissions: ['lab_queue', 'sample_tracking', 'lab_reports'],
        created_at: nowISO(-18500),
        updated_at: nowISO(-1000)
      },
      {
        id: 'USR-005',
        username: 'pharmacy',
        password: 'pharmacy123',
        name: 'Kavita Joshi',
        role: 'pharmacy',
        roleLabel: 'Chief Pharmacist',
        department: 'Ayurvedic Pharmacy',
        email: 'pharmacy@prakriticare.in',
        phone: '+91 98450 10005',
        status: 'Active',
        permissions: ['prescriptions', 'dispensing', 'inventory'],
        created_at: nowISO(-18500),
        updated_at: nowISO(-1000)
      },
      {
        id: 'USR-006',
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
        specialization: 'Kayachikitsa (General Medicine)',
        department: 'Kayachikitsa (General Medicine)',
        qualification: 'BAMS, MD (Ayurveda)',
        experience: 14,
        phone: '+91 98450 10003',
        email: 'dr.meenakshi@prakriticare.in',
        consultationFee: 500,
        availability: 'Available',
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        workingHours: '09:00 AM - 05:00 PM',
        bio: 'Specialist in metabolic disorders, digestive wellness, stress management, and Prakriti-aligned clinical protocols.',
        status: 'Active',
        created_at: nowISO(-19000),
        updated_at: nowISO(-500)
      },
      {
        id: 'DOC-002',
        name: 'Dr. Raghavendra Shastri',
        specialization: 'Panchakarma & Detoxification',
        department: 'Panchakarma Therapy',
        qualification: 'BAMS, MD (Panchakarma)',
        experience: 11,
        phone: '+91 98450 20014',
        email: 'dr.raghavendra@prakriticare.in',
        consultationFee: 650,
        availability: 'Available',
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        workingHours: '10:00 AM - 06:00 PM',
        bio: 'Expert in classical Shodhana therapies, chronic musculoskeletal pain, and neuromuscular rehabilitation.',
        status: 'Active',
        created_at: nowISO(-18000),
        updated_at: nowISO(-500)
      },
      {
        id: 'DOC-003',
        name: 'Dr. Nandini Menon',
        specialization: 'Prasuti Tantra & Stri Roga',
        department: 'Prasuti Tantra & Stri Roga',
        qualification: 'BAMS, MS (Ayurveda)',
        experience: 9,
        phone: '+91 98450 20019',
        email: 'dr.nandini@prakriticare.in',
        consultationFee: 600,
        availability: 'Available',
        workingDays: ['Mon', 'Wed', 'Thu', 'Fri', 'Sat'],
        workingHours: '09:30 AM - 04:30 PM',
        bio: 'Focused on women’s hormonal balance, PCOS management, and prenatal Ayurvedic nutrition.',
        status: 'Active',
        created_at: nowISO(-17500),
        updated_at: nowISO(-500)
      },
      {
        id: 'DOC-004',
        name: 'Dr. Karthikeya Hegde',
        specialization: 'Shalya & Shalakya Tantra',
        department: 'Shalya & Shalakya Tantra',
        qualification: 'BAMS, MS (Shalya)',
        experience: 12,
        phone: '+91 98450 20025',
        email: 'dr.karthikeya@prakriticare.in',
        consultationFee: 550,
        availability: 'On Leave',
        workingDays: ['Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        workingHours: '11:00 AM - 07:00 PM',
        bio: 'Experienced in Ksharasutra, ENT Ayurveda, and chronic sinusitis management.',
        status: 'Active',
        created_at: nowISO(-17000),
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
        allergies: 'Penicillin, Sulfa drugs',
        conditions: 'Mild Hyperacidity (Amlapitta), Work-related Insomnia',
        medicalHistory: 'History of seasonal allergic rhinitis (2022). No prior surgeries.',
        currentMedications: 'Avipattikar Churna (SOS), Brahmi Vati (Night)',
        registrationDate: tPrev14,
        workflowStatus: 'Visit Completed',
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
        allergies: 'Dust mites',
        conditions: 'Migraine (Ardhavabhedaka), Irregular digestion',
        medicalHistory: 'Occasional iron deficiency anemia in 2024.',
        currentMedications: 'None currently',
        registrationDate: tPrev7,
        workflowStatus: 'Sent to Doctor',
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
        allergies: 'None known',
        conditions: 'Type 2 Diabetes (Madhumeha), Joint stiffness',
        medicalHistory: 'Borderline elevated cholesterol since 2023. Managed with diet & Ayurveda.',
        currentMedications: 'Nishamalaki Churna, Chandraprabha Vati',
        registrationDate: tPrev7,
        workflowStatus: 'Waiting for Lab',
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
        allergies: 'Peanuts',
        conditions: 'Cervical spondylosis (Greeva Stambha), Fatigue',
        medicalHistory: 'Desk-job posture strain; underwent Abhyanga therapy last year.',
        currentMedications: 'Ashwagandha Capsule 500mg',
        registrationDate: tPrev3,
        workflowStatus: 'Waiting for Pharmacy',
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
        allergies: 'None known',
        conditions: 'Fatty Liver Grade I, Pitta imbalance',
        medicalHistory: 'Elevated SGOT/SGPT noted during annual checkup.',
        currentMedications: 'Arogyavardhini Vati',
        registrationDate: tPrev3,
        workflowStatus: 'Billing Pending',
        created_at: nowISO(-4100),
        updated_at: nowISO(-15)
      }
    ];

    const appointments = [
      {
        id: 'APT-2026-0001',
        patientId: 'PAT-2026-0001',
        doctorId: 'DOC-001',
        department: 'Kayachikitsa (General Medicine)',
        date: tPrev7,
        time: '10:00',
        priority: 'Normal',
        reason: 'Acidity, burning sensation post meals, disturbed sleep',
        status: 'Completed',
        sentToDoctorAt: nowISO(-10100),
        created_at: nowISO(-10200),
        updated_at: nowISO(-10000)
      },
      {
        id: 'APT-2026-0002',
        patientId: 'PAT-2026-0002',
        doctorId: 'DOC-001',
        department: 'Kayachikitsa (General Medicine)',
        date: t0,
        time: '10:30',
        priority: 'Urgent',
        reason: 'Severe throbbing headache (migraine) & nausea since 2 days',
        status: 'Sent to Doctor',
        sentToDoctorAt: nowISO(-18),
        created_at: nowISO(-45),
        updated_at: nowISO(-18)
      },
      {
        id: 'APT-2026-0003',
        patientId: 'PAT-2026-0003',
        doctorId: 'DOC-001',
        department: 'Kayachikitsa (General Medicine)',
        date: t0,
        time: '09:30',
        priority: 'Normal',
        reason: 'Quarterly diabetes review & knee stiffness',
        status: 'Waiting for Lab',
        sentToDoctorAt: nowISO(-95),
        created_at: nowISO(-180),
        updated_at: nowISO(-45)
      },
      {
        id: 'APT-2026-0004',
        patientId: 'PAT-2026-0004',
        doctorId: 'DOC-002',
        department: 'Panchakarma Therapy',
        date: t0,
        time: '11:00',
        priority: 'Normal',
        reason: 'Neck stiffness & Panchakarma consultation',
        status: 'Waiting for Pharmacy',
        sentToDoctorAt: nowISO(-70),
        created_at: nowISO(-160),
        updated_at: nowISO(-30)
      },
      {
        id: 'APT-2026-0005',
        patientId: 'PAT-2026-0005',
        doctorId: 'DOC-001',
        department: 'Kayachikitsa (General Medicine)',
        date: t0,
        time: '09:00',
        priority: 'Normal',
        reason: 'Follow-up for liver detox & digestive heaviness',
        status: 'Billing Pending',
        sentToDoctorAt: nowISO(-120),
        created_at: nowISO(-210),
        updated_at: nowISO(-15)
      },
      {
        id: 'APT-2026-0006',
        patientId: 'PAT-2026-0001',
        doctorId: 'DOC-001',
        department: 'Kayachikitsa (General Medicine)',
        date: tNext7,
        time: '11:30',
        priority: 'Normal',
        reason: 'Scheduled Follow-up: Amlapitta & Sleep evaluation',
        status: 'Waiting for Consultation',
        sentToDoctorAt: null,
        created_at: nowISO(-10000),
        updated_at: nowISO(-10000)
      }
    ];

    const medicines = [
      { id: 'MED-001', name: 'Ashwagandha Churna', brand: 'Kottakkal Arya Vaidya Sala', category: 'Churna (Herbal Powder)', unit: '100g Jar', purchasePrice: 120, sellingPrice: 185, description: 'Adaptogenic Rasayana for stress, vitality & sleep support.' },
      { id: 'MED-002', name: 'Triphala Guggulu', brand: 'Baidyanath', category: 'Vati / Guggulu (Tablets)', unit: '60 Tabs', purchasePrice: 95, sellingPrice: 150, description: 'Supports detoxification, metabolism & joint health.' },
      { id: 'MED-003', name: 'Avipattikar Churna', brand: 'Dabur Ayurveda', category: 'Churna (Herbal Powder)', unit: '100g Jar', purchasePrice: 85, sellingPrice: 140, description: 'Classical Pitta-pacifying formulation for hyperacidity.' },
      { id: 'MED-004', name: 'Brahmi Vati', brand: 'Kottakkal Arya Vaidya Sala', category: 'Vati / Guggulu (Tablets)', unit: '60 Tabs', purchasePrice: 140, sellingPrice: 220, description: 'Medhya Rasayana for calmness, focus & restorative sleep.' },
      { id: 'MED-005', name: 'Arogyavardhini Vati', brand: 'Dhootapapeshwar', category: 'Vati / Guggulu (Tablets)', unit: '40 Tabs', purchasePrice: 110, sellingPrice: 175, description: 'Hepatoprotective & digestive metabolic balancer.' },
      { id: 'MED-006', name: 'Dashamoola Kashayam', brand: 'AVP Coimbatore', category: 'Kashayam (Decoction)', unit: '200ml Bottle', purchasePrice: 130, sellingPrice: 210, description: 'Anti-inflammatory Vata pacifier for pain & stiffness.' },
      { id: 'MED-007', name: 'Dhanwantharam Tailam', brand: 'Kottakkal Arya Vaidya Sala', category: 'Taila (Medicated Oil)', unit: '200ml Bottle', purchasePrice: 190, sellingPrice: 295, description: 'External Abhyanga oil for neuromuscular & joint care.' },
      { id: 'MED-008', name: 'Chandraprabha Vati', brand: 'Baidyanath', category: 'Vati / Guggulu (Tablets)', unit: '80 Tabs', purchasePrice: 105, sellingPrice: 165, description: 'Supports urinary, metabolic & glycemic balance.' },
      { id: 'MED-009', name: 'Saraswatarishta', brand: 'AVP Coimbatore', category: 'Asava / Arishta (Fermented Tonic)', unit: '450ml Bottle', purchasePrice: 210, sellingPrice: 320, description: 'Nervine tonic for mental fatigue and migraine recovery.' },
      { id: 'MED-010', name: 'Chyawanprash Avaleha', brand: 'Kottakkal Arya Vaidya Sala', category: 'Lehyam (Herbal Jam)', unit: '500g Jar', purchasePrice: 260, sellingPrice: 390, description: 'Immunity & respiratory Rasayana formulation.' }
    ];

    const inventory = [
      { id: 'INV-ST-01', medicineId: 'MED-001', batchNumber: 'ASH-2601', manufacturer: 'Kottakkal AVS', purchasePrice: 120, sellingPrice: 185, stockQty: 48, minStock: 15, expiryDate: expNormal1, updated_at: nowISO(-100) },
      { id: 'INV-ST-02', medicineId: 'MED-002', batchNumber: 'TRI-2604', manufacturer: 'Baidyanath', purchasePrice: 95, sellingPrice: 150, stockQty: 36, minStock: 15, expiryDate: expNormal2, updated_at: nowISO(-100) },
      { id: 'INV-ST-03', medicineId: 'MED-003', batchNumber: 'AVI-2512', manufacturer: 'Dabur Ayurveda', purchasePrice: 85, sellingPrice: 140, stockQty: 9, minStock: 12, expiryDate: expNormal1, updated_at: nowISO(-100) },
      { id: 'INV-ST-04', medicineId: 'MED-004', batchNumber: 'BRA-2602', manufacturer: 'Kottakkal AVS', purchasePrice: 140, sellingPrice: 220, stockQty: 25, minStock: 10, expiryDate: expSoon, updated_at: nowISO(-100) },
      { id: 'INV-ST-05', medicineId: 'MED-005', batchNumber: 'ARO-2603', manufacturer: 'Dhootapapeshwar', purchasePrice: 110, sellingPrice: 175, stockQty: 30, minStock: 10, expiryDate: expNormal2, updated_at: nowISO(-100) },
      { id: 'INV-ST-06', medicineId: 'MED-006', batchNumber: 'DAS-2601', manufacturer: 'AVP Coimbatore', purchasePrice: 130, sellingPrice: 210, stockQty: 22, minStock: 10, expiryDate: expNormal1, updated_at: nowISO(-100) },
      { id: 'INV-ST-07', medicineId: 'MED-007', batchNumber: 'DHA-2511', manufacturer: 'Kottakkal AVS', purchasePrice: 190, sellingPrice: 295, stockQty: 6, minStock: 10, expiryDate: expNormal1, updated_at: nowISO(-100) },
      { id: 'INV-ST-08', medicineId: 'MED-008', batchNumber: 'CHA-2605', manufacturer: 'Baidyanath', purchasePrice: 105, sellingPrice: 165, stockQty: 40, minStock: 12, expiryDate: expNormal2, updated_at: nowISO(-100) },
      { id: 'INV-ST-09', medicineId: 'MED-009', batchNumber: 'SAR-2602', manufacturer: 'AVP Coimbatore', purchasePrice: 210, sellingPrice: 320, stockQty: 0, minStock: 8, expiryDate: expNormal1, updated_at: nowISO(-100) },
      { id: 'INV-ST-10', medicineId: 'MED-010', batchNumber: 'CHY-2606', manufacturer: 'Kottakkal AVS', purchasePrice: 260, sellingPrice: 390, stockQty: 18, minStock: 8, expiryDate: expNormal2, updated_at: nowISO(-100) }
    ];

    const consultations = [
      {
        id: 'CON-2026-0001',
        patientId: 'PAT-2026-0001',
        doctorId: 'DOC-001',
        appointmentId: 'APT-2026-0001',
        date: tPrev7,
        chiefComplaint: 'Heartburn, sour belching, and difficulty falling asleep',
        symptoms: 'Epigastric burning after spicy meals, early morning fatigue, restless mind',
        symptomDuration: '3 weeks',
        observations: 'Mild epigastric tenderness, coated tongue (Ama present), Pitta-aggravated pulse',
        diagnosis: 'Amlapitta (Hyperacidity) with Anidra (Mild Insomnia)',
        prakriti: 'Vata-Pitta',
        vikriti: 'Pitta Vriddhi',
        agni: 'Tikshnagni (Sharp / Irregular)',
        ama: 'Mild Ama (Sama)',
        sleepPattern: 'Disturbed (5 hrs/night)',
        appetite: 'Variable / Acidic',
        bowelHabits: 'Soft, once daily',
        vitals: { bp: '122/78', pulse: '76', temp: '98.4', weight: '72', height: '175', bmi: '23.5' },
        lifestyleRecs: 'Avoid late-night screens; practice 10 mins Sheetali Pranayama & Abhyanga on weekends.',
        dietaryRecs: 'Warm cooked meals, coconut water, soaked raisins. Avoid fermented, fried & spicy foods.',
        treatmentPlan: 'Pitta-shamana oral herbs for 14 days followed by Shirodhara review.',
        followUpDate: tNext7,
        referredDepartment: '',
        notes: 'Patient responded well to initial dietary counseling. Re-evaluate after CBC report.',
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
        chiefComplaint: 'Morning knee stiffness and routine glycemic check',
        symptoms: 'Bilateral knee crepitus, mild fatigue in afternoon',
        symptomDuration: '2 months',
        observations: 'No joint effusion, stable vitals, Kapha-Vata predominance',
        diagnosis: 'Madhumeha (Type 2 DM) with Sandhivata',
        prakriti: 'Kapha-Vata',
        vikriti: 'Kapha-Vata Prakopa',
        agni: 'Mandagni (Sluggish)',
        ama: 'Moderate Ama',
        sleepPattern: 'Sound (7 hrs)',
        appetite: 'Moderate',
        bowelHabits: 'Slightly constipated',
        vitals: { bp: '132/84', pulse: '74', temp: '98.2', weight: '81', height: '170', bmi: '28.0' },
        lifestyleRecs: '30 mins brisk morning walk, warm water sipping.',
        dietaryRecs: 'Millet rotis, bitter gourd, fenugreek water. Avoid refined sugar & curd at night.',
        treatmentPlan: 'Evaluate CBC and Blood Sugar before updating dosage.',
        followUpDate: tNext14,
        referredDepartment: '',
        notes: 'Ordered CBC and Fasting/PP Blood Sugar.',
        status: 'Completed',
        created_at: nowISO(-80),
        updated_at: nowISO(-45)
      },
      {
        id: 'CON-2026-0003',
        patientId: 'PAT-2026-0004',
        doctorId: 'DOC-002',
        appointmentId: 'APT-2026-0004',
        date: t0,
        chiefComplaint: 'Persistent neck stiffness radiating to right shoulder',
        symptoms: 'Pain worsens after computer work, mild dizziness',
        symptomDuration: '3 weeks',
        observations: 'Trapezius spasm, restricted cervical rotation',
        diagnosis: 'Greeva Stambha (Cervical Spondylosis)',
        prakriti: 'Vata',
        vikriti: 'Vata Prakopa',
        agni: 'Vishamagni (Irregular)',
        ama: 'Nirama (No Ama)',
        sleepPattern: 'Light (6 hrs)',
        appetite: 'Normal',
        bowelHabits: 'Dry, irregular',
        vitals: { bp: '118/76', pulse: '78', temp: '98.5', weight: '61', height: '162', bmi: '23.2' },
        lifestyleRecs: 'Ergonomic monitor height, gentle cervical stretches.',
        dietaryRecs: 'Warm unctuous food with cow ghee, sesame oil cooking.',
        treatmentPlan: 'Dashamoola Kashayam & Dhanwantharam Tailam local Abhyanga.',
        followUpDate: tNext7,
        referredDepartment: '',
        notes: 'Prescription dispatched to Pharmacy.',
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
        chiefComplaint: 'Digestive heaviness and follow-up for Fatty Liver Grade I',
        symptoms: 'Bloating after lunch, mild right hypochondriac discomfort',
        symptomDuration: '1 month',
        observations: 'Mild hepatomegaly on prior scan; LFT ordered for baseline',
        diagnosis: 'Yakrit Vikara (Non-Alcoholic Fatty Liver)',
        prakriti: 'Pitta-Kapha',
        vikriti: 'Pitta-Kapha Dushti',
        agni: 'Mandagni (Sluggish)',
        ama: 'Moderate Ama',
        sleepPattern: 'Normal (7 hrs)',
        appetite: 'Reduced',
        bowelHabits: 'Regular',
        vitals: { bp: '126/82', pulse: '72', temp: '98.4', weight: '84', height: '174', bmi: '27.7' },
        lifestyleRecs: 'Daily Surya Namaskar, dinner before 8 PM.',
        dietaryRecs: 'Moong dal soup, papaya, buttermilk with roasted cumin.',
        treatmentPlan: 'Arogyavardhini Vati + Triphala Guggulu for 30 days.',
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
        date: tPrev7,
        status: 'Dispensed',
        dispensedAt: nowISO(-9950),
        dispensedBy: 'Kavita Joshi',
        dispensingNotes: 'Explained warm water intake for Churna.',
        items: [
          { medicineId: 'MED-003', medicineName: 'Avipattikar Churna', category: 'Churna (Herbal Powder)', dosage: '1 tsp (5g)', frequency: 'Twice daily', duration: '14 days', quantity: 1, unitPrice: 140, timing: 'Before Food', instructions: 'With lukewarm water', available: true },
          { medicineId: 'MED-004', medicineName: 'Brahmi Vati', category: 'Vati / Guggulu (Tablets)', dosage: '1 tablet', frequency: 'Once at night', duration: '14 days', quantity: 1, unitPrice: 220, timing: 'After Food', instructions: 'With warm milk before sleep', available: true }
        ],
        created_at: nowISO(-10000),
        updated_at: nowISO(-9950)
      },
      {
        id: 'RX-2026-0002',
        patientId: 'PAT-2026-0004',
        doctorId: 'DOC-002',
        consultationId: 'CON-2026-0003',
        date: t0,
        status: 'Pending',
        dispensedAt: null,
        dispensedBy: null,
        dispensingNotes: '',
        items: [
          { medicineId: 'MED-006', medicineName: 'Dashamoola Kashayam', category: 'Kashayam (Decoction)', dosage: '15 ml + 45 ml warm water', frequency: 'Twice daily', duration: '15 days', quantity: 2, unitPrice: 210, timing: 'Before Food', instructions: 'Take warm 30 mins before meals', available: true },
          { medicineId: 'MED-007', medicineName: 'Dhanwantharam Tailam', category: 'Taila (Medicated Oil)', dosage: 'External Application', frequency: 'Once daily', duration: '15 days', quantity: 1, unitPrice: 295, timing: 'After Food', instructions: 'Warm slightly and gently massage neck/shoulders', available: true }
        ],
        created_at: nowISO(-30),
        updated_at: nowISO(-30)
      },
      {
        id: 'RX-2026-0003',
        patientId: 'PAT-2026-0005',
        doctorId: 'DOC-001',
        consultationId: 'CON-2026-0004',
        date: t0,
        status: 'Dispensed',
        dispensedAt: nowISO(-20),
        dispensedBy: 'Kavita Joshi',
        dispensingNotes: 'Dispensed fresh batch.',
        items: [
          { medicineId: 'MED-005', medicineName: 'Arogyavardhini Vati', category: 'Vati / Guggulu (Tablets)', dosage: '2 tablets', frequency: 'Twice daily', duration: '15 days', quantity: 2, unitPrice: 175, timing: 'After Food', instructions: 'With lukewarm water', available: true },
          { medicineId: 'MED-002', medicineName: 'Triphala Guggulu', category: 'Vati / Guggulu (Tablets)', dosage: '2 tablets', frequency: 'Twice daily', duration: '15 days', quantity: 1, unitPrice: 150, timing: 'After Food', instructions: 'With warm water', available: true }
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
        testName: 'Blood Sugar (Fasting & PP)',
        price: 300,
        clinicalReason: 'Quarterly Madhumeha glycemic monitoring',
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
        patientId: 'PAT-2026-0005',
        doctorId: 'DOC-001',
        consultationId: 'CON-2026-0004',
        testId: 'TST-03',
        testCode: 'LFT',
        testName: 'Liver Function Test (LFT)',
        price: 750,
        clinicalReason: 'Fatty Liver Grade I baseline enzymes',
        priority: 'Normal',
        instructions: 'Morning sample',
        status: 'Report Ready',
        orderDate: t0,
        reportId: 'REP-2026-0002',
        created_at: nowISO(-105),
        updated_at: nowISO(-40)
      }
    ];

    const labReports = [
      {
        id: 'REP-2026-0001',
        labOrderId: 'LAB-2026-0001',
        patientId: 'PAT-2026-0001',
        doctorId: 'DOC-001',
        testName: 'Complete Blood Count (CBC)',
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
        doctorFollowUpNote: 'CBC is normal. Continue Pitta-pacifying regimen for 14 days.',
        created_at: nowISO(-9800),
        updated_at: nowISO(-9700)
      },
      {
        id: 'REP-2026-0002',
        labOrderId: 'LAB-2026-0004',
        patientId: 'PAT-2026-0005',
        doctorId: 'DOC-001',
        testName: 'Liver Function Test (LFT)',
        reportDate: t0,
        uploadedBy: 'Vikramaditya Nair',
        observations: 'Mildly elevated SGPT & SGOT consistent with Grade I fatty liver.',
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
      }
    ];

    const invoices = [
      {
        id: 'INV-2026-0001',
        patientId: 'PAT-2026-0001',
        date: tPrev7,
        items: [
          { category: 'Registration', description: 'New Patient Registration Fee', qty: 1, rate: 200, amount: 200 },
          { category: 'Consultation', description: 'Consultation — Dr. Meenakshi Iyer', qty: 1, rate: 500, amount: 500 },
          { category: 'Laboratory', description: 'Complete Blood Count (CBC)', qty: 1, rate: 450, amount: 450 },
          { category: 'Medicine', description: 'Avipattikar Churna (1), Brahmi Vati (1)', qty: 1, rate: 360, amount: 360 }
        ],
        subtotal: 1510,
        discount: 60,
        taxRate: 5,
        taxAmount: 72.5,
        total: 1522.5,
        paidAmount: 1522.5,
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
        items: [
          { category: 'Consultation', description: 'Consultation — Dr. Meenakshi Iyer', qty: 1, rate: 500, amount: 500 },
          { category: 'Laboratory', description: 'Liver Function Test (LFT)', qty: 1, rate: 750, amount: 750 },
          { category: 'Medicine', description: 'Arogyavardhini Vati (2), Triphala Guggulu (1)', qty: 1, rate: 500, amount: 500 }
        ],
        subtotal: 1750,
        discount: 50,
        taxRate: 5,
        taxAmount: 85,
        total: 1785,
        paidAmount: 500,
        balanceAmount: 1285,
        status: 'Partial',
        paymentMethod: 'UPI',
        createdBy: 'Ananya Deshmukh',
        created_at: nowISO(-18),
        updated_at: nowISO(-15)
      }
    ];

    const payments = [
      {
        id: 'PAY-2026-0001',
        invoiceId: 'INV-2026-0001',
        patientId: 'PAT-2026-0001',
        amount: 1522.5,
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
      }
    ];

    const stockMovements = [
      { id: 'MOV-001', medicineId: 'MED-003', medicineName: 'Avipattikar Churna', type: 'Dispense', qtyChange: -1, balanceAfter: 9, reference: 'RX-2026-0001', by: 'Kavita Joshi', date: nowISO(-9950) },
      { id: 'MOV-002', medicineId: 'MED-004', medicineName: 'Brahmi Vati', type: 'Dispense', qtyChange: -1, balanceAfter: 25, reference: 'RX-2026-0001', by: 'Kavita Joshi', date: nowISO(-9950) },
      { id: 'MOV-003', medicineId: 'MED-005', medicineName: 'Arogyavardhini Vati', type: 'Dispense', qtyChange: -2, balanceAfter: 30, reference: 'RX-2026-0003', by: 'Kavita Joshi', date: nowISO(-20) },
      { id: 'MOV-004', medicineId: 'MED-002', medicineName: 'Triphala Guggulu', type: 'Dispense', qtyChange: -1, balanceAfter: 36, reference: 'RX-2026-0003', by: 'Kavita Joshi', date: nowISO(-20) }
    ];

    const notifications = [
      { id: 'NTF-001', title: 'Patient Sent to Doctor', message: 'Priya Nair (PAT-2026-0002) is waiting for Dr. Meenakshi Iyer [Urgent].', targetRoles: ['doctor', 'admin', 'receptionist'], recordId: 'PAT-2026-0002', readBy: [], created_at: nowISO(-18) },
      { id: 'NTF-002', title: 'New Lab Tests Requested', message: 'CBC & Blood Sugar requested for Suresh Patel (PAT-2026-0003).', targetRoles: ['lab', 'admin'], recordId: 'LAB-2026-0002', readBy: [], created_at: nowISO(-45) },
      { id: 'NTF-003', title: 'New Prescription Order', message: 'RX-2026-0002 received for Meera Krishnan (PAT-2026-0004).', targetRoles: ['pharmacy', 'admin'], recordId: 'RX-2026-0002', readBy: [], created_at: nowISO(-30) },
      { id: 'NTF-004', title: 'Lab Report Published', message: 'LFT report (REP-2026-0002) uploaded for Rohan Verma (PAT-2026-0005).', targetRoles: ['doctor', 'patient', 'admin'], recordId: 'REP-2026-0002', readBy: [], created_at: nowISO(-40) },
      { id: 'NTF-005', title: 'Low Stock Alert', message: 'Avipattikar Churna (9) and Dhanwantharam Tailam (6) are below minimum stock.', targetRoles: ['pharmacy', 'admin'], recordId: 'MED-003', readBy: [], created_at: nowISO(-10) }
    ];

    const activityLogs = [
      { id: 'ACT-001', user: 'Ananya Deshmukh', role: 'receptionist', action: 'Sent patient Priya Nair to Dr. Meenakshi Iyer', recordId: 'PAT-2026-0002', timestamp: nowISO(-18) },
      { id: 'ACT-002', user: 'Kavita Joshi', role: 'pharmacy', action: 'Dispensed prescription RX-2026-0003 for Rohan Verma', recordId: 'RX-2026-0003', timestamp: nowISO(-20) },
      { id: 'ACT-003', user: 'Dr. Raghavendra Shastri', role: 'doctor', action: 'Created prescription RX-2026-0002 for Meera Krishnan', recordId: 'RX-2026-0002', timestamp: nowISO(-30) },
      { id: 'ACT-004', user: 'Vikramaditya Nair', role: 'lab', action: 'Published LFT report REP-2026-0002 for Rohan Verma', recordId: 'REP-2026-0002', timestamp: nowISO(-40) },
      { id: 'ACT-005', user: 'Dr. Meenakshi Iyer', role: 'doctor', action: 'Recommended CBC & Blood Sugar tests for Suresh Patel', recordId: 'LAB-2026-0002', timestamp: nowISO(-45) },
      { id: 'ACT-006', user: 'Ananya Deshmukh', role: 'receptionist', action: 'Recorded advance UPI payment ₹500 for INV-2026-0002', recordId: 'INV-2026-0002', timestamp: nowISO(-15) }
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
          localStorage.removeItem('ahms_tour_seen_roles');
        }
      }
    },

    get(key, fallback = []) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (err) {
        console.error('AHMS Storage get error:', key, err);
        return fallback;
      }
    },

    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (err) {
        console.error('AHMS Storage set error:', key, err);
      }
    },

    exportAll() {
      const payload = {
        exportedAt: new Date().toISOString(),
        app: 'PrakritiCare AHMS',
        version: '1.0',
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
        throw new Error('No valid AHMS collections found in JSON file.');
      }
      localStorage.setItem(KEYS.SEEDED, 'true');
      return importedCount;
    },

    resetDemoData() {
      this.init(true);
    }
  };

  AHMS.Storage = Storage;
})(window.AHMS);
