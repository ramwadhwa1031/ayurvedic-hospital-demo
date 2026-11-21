/* ==========================================================================
   PrakritiCare AHMS — Centralized Data Service & Inter-Department Sync Engine
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const WORKFLOW_STATUSES = [
    'Registered',
    'Waiting for Consultation',
    'Sent to Doctor',
    'Consultation in Progress',
    'Lab Test Recommended',
    'Waiting for Lab',
    'Lab Report Uploaded',
    'Waiting for Pharmacy',
    'Medicine Dispensed',
    'Billing Pending',
    'Payment Completed',
    'Visit Completed'
  ];

  const LAB_STATUSES = [
    'Test Requested',
    'Sample Collection Pending',
    'Sample Collected',
    'Processing',
    'Report Ready'
  ];

  const listeners = new Set();

  function emitChange(eventType, detail = {}) {
    listeners.forEach((fn) => {
      try { fn(eventType, detail); } catch (e) { console.error(e); }
    });
  }

  function now() {
    return new Date().toISOString();
  }

  function today() {
    return new Date().toISOString().split('T')[0];
  }

  function nextId(prefix, list, pad = 4) {
    const year = new Date().getFullYear();
    const fullPrefix = prefix.includes('-') ? prefix : `${prefix}-${year}-`;
    let maxNum = 0;
    list.forEach((item) => {
      if (item.id && item.id.startsWith(fullPrefix)) {
        const n = parseInt(item.id.slice(fullPrefix.length), 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    });
    return fullPrefix + String(maxNum + 1).padStart(pad, '0');
  }

  function currentActor() {
    const user = AHMS.Auth ? AHMS.Auth.getCurrentUser() : null;
    return {
      user: user ? user.name : 'System',
      role: user ? user.role : 'system'
    };
  }

  const Data = {
    WORKFLOW_STATUSES,
    LAB_STATUSES,

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    /* ---------------- Settings & Master Data ---------------- */
    getSettings() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.SETTINGS, {});
    },

    updateSettings(patch) {
      const current = this.getSettings();
      const updated = { ...current, ...patch, updated_at: now() };
      AHMS.Storage.set(AHMS.Storage.KEYS.SETTINGS, updated);
      this.logActivity('Updated hospital settings / master data', 'SETTINGS');
      emitChange('settings', updated);
      return updated;
    },

    /* ---------------- Notifications & Activity Logs ---------------- */
    notify(title, message, targetRoles = ['admin'], recordId = '') {
      const list = AHMS.Storage.get(AHMS.Storage.KEYS.NOTIFICATIONS, []);
      const item = {
        id: 'NTF-' + Date.now() + '-' + Math.floor(Math.random() * 100),
        title,
        message,
        targetRoles,
        recordId,
        readBy: [],
        created_at: now()
      };
      list.unshift(item);
      AHMS.Storage.set(AHMS.Storage.KEYS.NOTIFICATIONS, list.slice(0, 120));
      emitChange('notifications', item);
      return item;
    },

    getNotificationsForRole(role) {
      const list = AHMS.Storage.get(AHMS.Storage.KEYS.NOTIFICATIONS, []);
      if (role === 'admin') return list;
      return list.filter((n) => (n.targetRoles || []).includes(role));
    },

    markNotificationsRead(role) {
      const list = AHMS.Storage.get(AHMS.Storage.KEYS.NOTIFICATIONS, []);
      list.forEach((n) => {
        if (!n.readBy) n.readBy = [];
        if (!n.readBy.includes(role)) n.readBy.push(role);
      });
      AHMS.Storage.set(AHMS.Storage.KEYS.NOTIFICATIONS, list);
      emitChange('notifications');
    },

    logActivity(action, recordId = '') {
      const actor = currentActor();
      const list = AHMS.Storage.get(AHMS.Storage.KEYS.ACTIVITY_LOGS, []);
      const entry = {
        id: 'ACT-' + Date.now() + '-' + Math.floor(Math.random() * 100),
        user: actor.user,
        role: actor.role,
        action,
        recordId,
        timestamp: now()
      };
      list.unshift(entry);
      AHMS.Storage.set(AHMS.Storage.KEYS.ACTIVITY_LOGS, list.slice(0, 250));
      return entry;
    },

    getActivityLogs() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.ACTIVITY_LOGS, []);
    },

    /* ---------------- Users / Employees ---------------- */
    getUsers() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.USERS, []);
    },

    saveUser(userData) {
      const list = this.getUsers();
      if (userData.id) {
        const idx = list.findIndex((u) => u.id === userData.id);
        if (idx >= 0) {
          list[idx] = { ...list[idx], ...userData, updated_at: now() };
          AHMS.Storage.set(AHMS.Storage.KEYS.USERS, list);
          this.logActivity(`Updated employee account ${userData.name} (${userData.role})`, userData.id);
          emitChange('users');
          return list[idx];
        }
      }
      const newUser = {
        ...userData,
        id: nextId('USR-', list, 3),
        status: userData.status || 'Active',
        created_at: now(),
        updated_at: now()
      };
      list.push(newUser);
      AHMS.Storage.set(AHMS.Storage.KEYS.USERS, list);
      this.logActivity(`Created employee account ${newUser.name} (${newUser.role})`, newUser.id);
      emitChange('users');
      return newUser;
    },

    deleteUser(id) {
      const list = this.getUsers();
      const target = list.find((u) => u.id === id);
      if (!target) return;
      if (['admin', 'reception', 'doctor', 'lab', 'pharmacy', 'patient'].includes(target.username)) {
        target.status = target.status === 'Active' ? 'Inactive' : 'Active';
        target.updated_at = now();
        AHMS.Storage.set(AHMS.Storage.KEYS.USERS, list);
        this.logActivity(`Toggled account status for ${target.name} to ${target.status}`, id);
      } else {
        const filtered = list.filter((u) => u.id !== id);
        AHMS.Storage.set(AHMS.Storage.KEYS.USERS, filtered);
        this.logActivity(`Removed employee account ${target.name}`, id);
      }
      emitChange('users');
    },

    /* ---------------- Doctors ---------------- */
    getDoctors() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.DOCTORS, []);
    },

    getDoctorById(id) {
      return this.getDoctors().find((d) => d.id === id) || null;
    },

    saveDoctor(docData) {
      const list = this.getDoctors();
      if (docData.id) {
        const idx = list.findIndex((d) => d.id === docData.id);
        if (idx >= 0) {
          list[idx] = { ...list[idx], ...docData, updated_at: now() };
          AHMS.Storage.set(AHMS.Storage.KEYS.DOCTORS, list);
          this.logActivity(`Updated doctor profile: ${list[idx].name}`, list[idx].id);
          emitChange('doctors');
          return list[idx];
        }
      }
      const newDoc = {
        ...docData,
        id: nextId('DOC-', list, 3),
        status: docData.status || 'Active',
        availability: docData.availability || 'Available',
        created_at: now(),
        updated_at: now()
      };
      list.push(newDoc);
      AHMS.Storage.set(AHMS.Storage.KEYS.DOCTORS, list);
      this.logActivity(`Added new doctor: ${newDoc.name}`, newDoc.id);
      this.notify('New Doctor Added', `${newDoc.name} (${newDoc.specialization}) joined the hospital.`, ['admin', 'receptionist'], newDoc.id);
      emitChange('doctors');
      return newDoc;
    },

    toggleDoctorStatus(id) {
      const list = this.getDoctors();
      const doc = list.find((d) => d.id === id);
      if (!doc) return;
      doc.status = doc.status === 'Active' ? 'Inactive' : 'Active';
      doc.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.DOCTORS, list);
      this.logActivity(`${doc.status === 'Active' ? 'Activated' : 'Deactivated'} doctor ${doc.name}`, id);
      emitChange('doctors');
    },

    deleteDoctor(id) {
      const list = this.getDoctors();
      const doc = list.find((d) => d.id === id);
      if (!doc) return;
      AHMS.Storage.set(AHMS.Storage.KEYS.DOCTORS, list.filter((d) => d.id !== id));
      this.logActivity(`Deleted doctor ${doc.name}`, id);
      emitChange('doctors');
    },

    /* ---------------- Patients ---------------- */
    getPatients() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.PATIENTS, []);
    },

    getPatientById(id) {
      return this.getPatients().find((p) => p.id === id) || null;
    },

    findPatientByMobile(mobile, excludeId = null) {
      const clean = String(mobile || '').replace(/\D/g, '');
      if (clean.length < 7) return null;
      return this.getPatients().find((p) => {
        if (excludeId && p.id === excludeId) return false;
        return String(p.mobile || '').replace(/\D/g, '') === clean;
      }) || null;
    },

    calculateAge(dob) {
      if (!dob) return '';
      const birth = new Date(dob);
      if (isNaN(birth.getTime())) return '';
      const nowDate = new Date();
      let age = nowDate.getFullYear() - birth.getFullYear();
      const m = nowDate.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && nowDate.getDate() < birth.getDate())) age--;
      return Math.max(0, age);
    },

    generateNextPatientId() {
      return nextId('PAT', this.getPatients(), 4);
    },

    savePatient(patientData) {
      const list = this.getPatients();
      if (patientData.id && list.some((p) => p.id === patientData.id)) {
        const idx = list.findIndex((p) => p.id === patientData.id);
        list[idx] = {
          ...list[idx],
          ...patientData,
          age: patientData.dob ? this.calculateAge(patientData.dob) : patientData.age,
          updated_at: now()
        };
        AHMS.Storage.set(AHMS.Storage.KEYS.PATIENTS, list);
        this.logActivity(`Updated patient record: ${list[idx].fullName}`, list[idx].id);
        emitChange('patients', list[idx]);
        return list[idx];
      }
      const newPatient = {
        ...patientData,
        id: patientData.id || this.generateNextPatientId(),
        age: patientData.dob ? this.calculateAge(patientData.dob) : (Number(patientData.age) || 0),
        registrationDate: patientData.registrationDate || today(),
        workflowStatus: patientData.workflowStatus || 'Registered',
        created_at: now(),
        updated_at: now()
      };
      list.unshift(newPatient);
      AHMS.Storage.set(AHMS.Storage.KEYS.PATIENTS, list);
      this.logActivity(`Registered new patient: ${newPatient.fullName}`, newPatient.id);
      this.notify('New Patient Registered', `${newPatient.fullName} (${newPatient.id}) registered at reception.`, ['admin', 'receptionist'], newPatient.id);
      emitChange('patients', newPatient);
      return newPatient;
    },

    updatePatientWorkflowStatus(patientId, newStatus) {
      const list = this.getPatients();
      const p = list.find((item) => item.id === patientId);
      if (!p) return null;
      p.workflowStatus = newStatus;
      p.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.PATIENTS, list);
      emitChange('patients', p);
      return p;
    },

    /* ---------------- Appointments & Queue ---------------- */
    getAppointments() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.APPOINTMENTS, []);
    },

    saveAppointment(aptData) {
      const list = this.getAppointments();
      const patient = this.getPatientById(aptData.patientId);
      const doctor = this.getDoctorById(aptData.doctorId);

      if (aptData.id) {
        const idx = list.findIndex((a) => a.id === aptData.id);
        if (idx >= 0) {
          list[idx] = { ...list[idx], ...aptData, updated_at: now() };
          AHMS.Storage.set(AHMS.Storage.KEYS.APPOINTMENTS, list);
          this.logActivity(`Updated appointment ${list[idx].id} for ${patient ? patient.fullName : aptData.patientId}`, list[idx].id);
          emitChange('appointments', list[idx]);
          return list[idx];
        }
      }

      const newApt = {
        ...aptData,
        id: nextId('APT', list, 4),
        status: aptData.status || 'Waiting for Consultation',
        priority: aptData.priority || 'Normal',
        sentToDoctorAt: null,
        created_at: now(),
        updated_at: now()
      };
      list.unshift(newApt);
      AHMS.Storage.set(AHMS.Storage.KEYS.APPOINTMENTS, list);

      if (patient) {
        this.updatePatientWorkflowStatus(patient.id, 'Waiting for Consultation');
      }
      this.logActivity(`Booked appointment ${newApt.id} for ${patient ? patient.fullName : newApt.patientId} with ${doctor ? doctor.name : newApt.doctorId}`, newApt.id);
      this.notify(
        'Appointment Scheduled',
        `${patient ? patient.fullName : newApt.patientId} booked with ${doctor ? doctor.name : ''} on ${newApt.date} at ${newApt.time}.`,
        ['admin', 'receptionist', 'doctor', 'patient'],
        newApt.id
      );
      emitChange('appointments', newApt);
      return newApt;
    },

    sendPatientToDoctor(appointmentId) {
      const list = this.getAppointments();
      const apt = list.find((a) => a.id === appointmentId);
      if (!apt) return null;
      apt.status = 'Sent to Doctor';
      apt.sentToDoctorAt = now();
      apt.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.APPOINTMENTS, list);

      const patient = this.getPatientById(apt.patientId);
      const doctor = this.getDoctorById(apt.doctorId);
      if (patient) {
        this.updatePatientWorkflowStatus(patient.id, 'Sent to Doctor');
      }
      this.logActivity(`Sent patient ${patient ? patient.fullName : apt.patientId} to ${doctor ? doctor.name : 'Doctor'}`, apt.id);
      this.notify(
        'Patient Sent to Doctor',
        `${patient ? patient.fullName : apt.patientId} (${apt.patientId}) is now waiting in ${doctor ? doctor.name : 'Doctor'}'s queue.`,
        ['doctor', 'admin', 'receptionist'],
        apt.id
      );
      emitChange('appointments', apt);
      return apt;
    },

    cancelAppointment(appointmentId) {
      const list = this.getAppointments();
      const apt = list.find((a) => a.id === appointmentId);
      if (!apt) return;
      apt.status = 'Cancelled';
      apt.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.APPOINTMENTS, list);
      this.logActivity(`Cancelled appointment ${appointmentId}`, appointmentId);
      emitChange('appointments', apt);
    },

    updateAppointmentStatus(appointmentId, status) {
      const list = this.getAppointments();
      const apt = list.find((a) => a.id === appointmentId);
      if (!apt) return null;
      apt.status = status;
      apt.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.APPOINTMENTS, list);
      emitChange('appointments', apt);
      return apt;
    },

    /* ---------------- Consultations ---------------- */
    getConsultations() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.CONSULTATIONS, []);
    },

    startConsultation(appointmentId) {
      const apt = this.getAppointments().find((a) => a.id === appointmentId);
      if (!apt) return null;
      this.updateAppointmentStatus(appointmentId, 'Consultation in Progress');
      this.updatePatientWorkflowStatus(apt.patientId, 'Consultation in Progress');
      const patient = this.getPatientById(apt.patientId);
      this.logActivity(`Started consultation for ${patient ? patient.fullName : apt.patientId}`, appointmentId);
      emitChange('consultations');
      return apt;
    },

    saveConsultation(conData, options = {}) {
      const list = this.getConsultations();
      const patient = this.getPatientById(conData.patientId);
      const isComplete = conData.status === 'Completed';
      let saved;

      if (conData.id) {
        const idx = list.findIndex((c) => c.id === conData.id);
        if (idx >= 0) {
          list[idx] = { ...list[idx], ...conData, updated_at: now() };
          saved = list[idx];
        }
      }
      if (!saved) {
        saved = {
          ...conData,
          id: nextId('CON', list, 4),
          date: conData.date || today(),
          created_at: now(),
          updated_at: now()
        };
        list.unshift(saved);
      }
      AHMS.Storage.set(AHMS.Storage.KEYS.CONSULTATIONS, list);

      if (isComplete) {
        let nextWorkflow = 'Billing Pending';
        if (options.hasLabTests) {
          nextWorkflow = 'Waiting for Lab';
        } else if (options.hasPrescription) {
          nextWorkflow = 'Waiting for Pharmacy';
        }
        if (saved.appointmentId) {
          this.updateAppointmentStatus(saved.appointmentId, 'Completed');
        }
        this.updatePatientWorkflowStatus(saved.patientId, nextWorkflow);

        if (saved.followUpDate) {
          const existingFU = this.getAppointments().find(
            (a) => a.patientId === saved.patientId && a.date === saved.followUpDate && a.status !== 'Cancelled'
          );
          if (!existingFU) {
            this.saveAppointment({
              patientId: saved.patientId,
              doctorId: saved.doctorId,
              department: this.getDoctorById(saved.doctorId)?.department || 'Kayachikitsa (General Medicine)',
              date: saved.followUpDate,
              time: '10:30',
              priority: 'Normal',
              reason: `Follow-up: ${saved.diagnosis || 'Post-consultation review'}`,
              status: 'Waiting for Consultation'
            });
            // Keep workflow status for current visit accurate
            this.updatePatientWorkflowStatus(saved.patientId, nextWorkflow);
          }
          this.notify(
            'Follow-up Scheduled',
            `Follow-up scheduled for ${patient ? patient.fullName : saved.patientId} on ${saved.followUpDate}.`,
            ['patient', 'receptionist', 'doctor'],
            saved.id
          );
        }

        if (saved.referredDepartment) {
          this.notify(
            'Department Referral',
            `${patient ? patient.fullName : saved.patientId} referred to ${saved.referredDepartment}.`,
            ['admin', 'receptionist', 'doctor'],
            saved.id
          );
        }

        this.logActivity(`Completed consultation ${saved.id} for ${patient ? patient.fullName : saved.patientId}`, saved.id);
      } else {
        this.logActivity(`Saved consultation draft ${saved.id} for ${patient ? patient.fullName : saved.patientId}`, saved.id);
      }

      emitChange('consultations', saved);
      return saved;
    },

    /* ---------------- Prescriptions ---------------- */
    getPrescriptions() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.PRESCRIPTIONS, []);
    },

    savePrescription(rxData) {
      const list = this.getPrescriptions();
      const patient = this.getPatientById(rxData.patientId);
      const newRx = {
        ...rxData,
        id: nextId('RX', list, 4),
        date: rxData.date || today(),
        status: 'Pending',
        dispensedAt: null,
        dispensedBy: null,
        dispensingNotes: '',
        created_at: now(),
        updated_at: now()
      };
      list.unshift(newRx);
      AHMS.Storage.set(AHMS.Storage.KEYS.PRESCRIPTIONS, list);

      // Update current medications on patient record
      if (patient) {
        const medNames = newRx.items.map((i) => `${i.medicineName} (${i.dosage})`).join(', ');
        const patients = this.getPatients();
        const pObj = patients.find((p) => p.id === patient.id);
        if (pObj) {
          pObj.currentMedications = medNames;
          if (!['Waiting for Lab', 'Lab Test Recommended'].includes(pObj.workflowStatus)) {
            pObj.workflowStatus = 'Waiting for Pharmacy';
          }
          pObj.updated_at = now();
          AHMS.Storage.set(AHMS.Storage.KEYS.PATIENTS, patients);
        }
      }

      this.logActivity(`Created prescription ${newRx.id} (${newRx.items.length} medicines) for ${patient ? patient.fullName : newRx.patientId}`, newRx.id);
      this.notify(
        'New Pharmacy Order',
        `Prescription ${newRx.id} submitted for ${patient ? patient.fullName : newRx.patientId} (${newRx.items.length} items).`,
        ['pharmacy', 'patient', 'admin'],
        newRx.id
      );
      emitChange('prescriptions', newRx);
      return newRx;
    },

    updatePrescriptionStatus(rxId, status) {
      const list = this.getPrescriptions();
      const rx = list.find((r) => r.id === rxId);
      if (!rx) return null;
      rx.status = status;
      rx.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.PRESCRIPTIONS, list);
      emitChange('prescriptions', rx);
      return rx;
    },

    dispensePrescription(rxId, dispensedItems, notes = '') {
      const rxList = this.getPrescriptions();
      const rx = rxList.find((r) => r.id === rxId);
      if (!rx) throw new Error('Prescription not found');

      const inventory = this.getInventory();
      const medicines = this.getMedicines();
      const movements = this.getStockMovements();
      const actor = currentActor();

      // Step 1: Validate no negative inventory BEFORE committing
      for (const item of dispensedItems) {
        if (!item.available || Number(item.quantity) <= 0) continue;
        const inv = inventory.find((i) => i.medicineId === item.medicineId);
        if (!inv) {
          throw new Error(`No inventory record found for ${item.medicineName}.`);
        }
        if (inv.stockQty < Number(item.quantity)) {
          throw new Error(`Insufficient stock for ${item.medicineName}. Available: ${inv.stockQty}, Requested: ${item.quantity}. Negative inventory is not permitted.`);
        }
      }

      // Step 2: Deduct inventory & record movements
      const lowStockAlerts = [];
      dispensedItems.forEach((item) => {
        if (!item.available || Number(item.quantity) <= 0) return;
        const inv = inventory.find((i) => i.medicineId === item.medicineId);
        const qty = Number(item.quantity);
        inv.stockQty -= qty;
        inv.updated_at = now();

        const med = medicines.find((m) => m.id === item.medicineId);
        movements.unshift({
          id: 'MOV-' + Date.now() + '-' + Math.floor(Math.random() * 100),
          medicineId: item.medicineId,
          medicineName: item.medicineName || (med ? med.name : item.medicineId),
          type: 'Dispense',
          qtyChange: -qty,
          balanceAfter: inv.stockQty,
          reference: rx.id,
          by: actor.user,
          date: now()
        });

        if (inv.stockQty <= inv.minStock) {
          lowStockAlerts.push(`${item.medicineName} (Remaining: ${inv.stockQty})`);
        }
      });

      rx.items = dispensedItems;
      rx.status = 'Dispensed';
      rx.dispensedAt = now();
      rx.dispensedBy = actor.user;
      rx.dispensingNotes = notes;
      rx.updated_at = now();

      AHMS.Storage.set(AHMS.Storage.KEYS.INVENTORY, inventory);
      AHMS.Storage.set(AHMS.Storage.KEYS.STOCK_MOVEMENTS, movements.slice(0, 300));
      AHMS.Storage.set(AHMS.Storage.KEYS.PRESCRIPTIONS, rxList);

      const patient = this.getPatientById(rx.patientId);
      this.updatePatientWorkflowStatus(rx.patientId, 'Billing Pending');

      this.logActivity(`Dispensed medicines for ${rx.id} (${patient ? patient.fullName : rx.patientId})`, rx.id);
      this.notify(
        'Medicines Dispensed',
        `Prescription ${rx.id} dispensed for ${patient ? patient.fullName : rx.patientId}. Ready for billing.`,
        ['receptionist', 'patient', 'admin'],
        rx.id
      );

      if (lowStockAlerts.length > 0) {
        this.notify('Low Stock Alert', `Inventory low after dispensing: ${lowStockAlerts.join(', ')}.`, ['pharmacy', 'admin'], rx.id);
      }

      emitChange('prescriptions', rx);
      emitChange('inventory');
      return rx;
    },

    /* ---------------- Substitution Requests ---------------- */
    getSubstitutions() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.SUBSTITUTIONS, []);
    },

    createSubstitutionRequest(reqData) {
      const list = this.getSubstitutions();
      const item = {
        id: 'SUB-' + Date.now().toString().slice(-5),
        ...reqData,
        status: 'Pending Doctor Approval',
        created_at: now(),
        updated_at: now()
      };
      list.unshift(item);
      AHMS.Storage.set(AHMS.Storage.KEYS.SUBSTITUTIONS, list);
      this.logActivity(`Requested medicine substitution (${item.originalMedicine} → ${item.proposedMedicine})`, item.prescriptionId);
      this.notify(
        'Medicine Substitution Request',
        `Pharmacy requested substituting ${item.originalMedicine} with ${item.proposedMedicine} for ${item.prescriptionId}.`,
        ['doctor', 'admin'],
        item.prescriptionId
      );
      emitChange('substitutions', item);
      return item;
    },

    resolveSubstitutionRequest(subId, decision) {
      const list = this.getSubstitutions();
      const sub = list.find((s) => s.id === subId);
      if (!sub) return null;
      sub.status = decision; // 'Approved' or 'Rejected'
      sub.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.SUBSTITUTIONS, list);
      this.logActivity(`${decision} substitution request ${subId}`, sub.prescriptionId);
      this.notify(
        `Substitution ${decision}`,
        `Doctor ${decision.toLowerCase()} replacing ${sub.originalMedicine} with ${sub.proposedMedicine} (${sub.prescriptionId}).`,
        ['pharmacy', 'admin'],
        sub.prescriptionId
      );
      emitChange('substitutions', sub);
      return sub;
    },

    /* ---------------- Medicines & Inventory ---------------- */
    getMedicines() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.MEDICINES, []);
    },

    getInventory() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.INVENTORY, []);
    },

    getStockMovements() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.STOCK_MOVEMENTS, []);
    },

    getMedicinesWithStock() {
      const meds = this.getMedicines();
      const inv = this.getInventory();
      return meds.map((m) => {
        const stockRec = inv.find((i) => i.medicineId === m.id) || {
          id: null,
          medicineId: m.id,
          batchNumber: 'N/A',
          manufacturer: m.brand || '',
          purchasePrice: m.purchasePrice || 0,
          sellingPrice: m.sellingPrice || 0,
          stockQty: 0,
          minStock: 10,
          expiryDate: ''
        };
        return {
          ...m,
          inventoryId: stockRec.id,
          batchNumber: stockRec.batchNumber,
          manufacturer: stockRec.manufacturer || m.brand,
          purchasePrice: stockRec.purchasePrice ?? m.purchasePrice,
          sellingPrice: stockRec.sellingPrice ?? m.sellingPrice,
          stockQty: stockRec.stockQty ?? 0,
          minStock: stockRec.minStock ?? 10,
          expiryDate: stockRec.expiryDate || ''
        };
      });
    },

    saveMedicineAndStock(data) {
      const meds = this.getMedicines();
      const inv = this.getInventory();
      const movements = this.getStockMovements();
      const actor = currentActor();

      let medId = data.id;
      if (medId && meds.some((m) => m.id === medId)) {
        const idx = meds.findIndex((m) => m.id === medId);
        meds[idx] = {
          ...meds[idx],
          name: data.name,
          brand: data.brand,
          category: data.category,
          unit: data.unit || meds[idx].unit || 'Pack',
          purchasePrice: Number(data.purchasePrice) || 0,
          sellingPrice: Number(data.sellingPrice) || 0,
          description: data.description || meds[idx].description || ''
        };
      } else {
        medId = nextId('MED-', meds, 3);
        meds.push({
          id: medId,
          name: data.name,
          brand: data.brand,
          category: data.category,
          unit: data.unit || 'Pack',
          purchasePrice: Number(data.purchasePrice) || 0,
          sellingPrice: Number(data.sellingPrice) || 0,
          description: data.description || ''
        });
      }

      const newQty = Math.max(0, Number(data.stockQty) || 0);
      const existingInvIdx = inv.findIndex((i) => i.medicineId === medId);
      if (existingInvIdx >= 0) {
        const prevQty = inv[existingInvIdx].stockQty;
        inv[existingInvIdx] = {
          ...inv[existingInvIdx],
          batchNumber: data.batchNumber,
          manufacturer: data.manufacturer || data.brand,
          purchasePrice: Number(data.purchasePrice) || 0,
          sellingPrice: Number(data.sellingPrice) || 0,
          stockQty: newQty,
          minStock: Number(data.minStock) || 10,
          expiryDate: data.expiryDate,
          updated_at: now()
        };
        if (newQty !== prevQty) {
          movements.unshift({
            id: 'MOV-' + Date.now(),
            medicineId: medId,
            medicineName: data.name,
            type: newQty > prevQty ? 'Restock' : 'Adjustment',
            qtyChange: newQty - prevQty,
            balanceAfter: newQty,
            reference: data.batchNumber || 'Manual Update',
            by: actor.user,
            date: now()
          });
        }
      } else {
        inv.push({
          id: nextId('INV-ST-', inv, 2),
          medicineId: medId,
          batchNumber: data.batchNumber || 'BATCH-01',
          manufacturer: data.manufacturer || data.brand,
          purchasePrice: Number(data.purchasePrice) || 0,
          sellingPrice: Number(data.sellingPrice) || 0,
          stockQty: newQty,
          minStock: Number(data.minStock) || 10,
          expiryDate: data.expiryDate || '',
          updated_at: now()
        });
        movements.unshift({
          id: 'MOV-' + Date.now(),
          medicineId: medId,
          medicineName: data.name,
          type: 'Initial Stock',
          qtyChange: newQty,
          balanceAfter: newQty,
          reference: data.batchNumber || 'New Item',
          by: actor.user,
          date: now()
        });
      }

      AHMS.Storage.set(AHMS.Storage.KEYS.MEDICINES, meds);
      AHMS.Storage.set(AHMS.Storage.KEYS.INVENTORY, inv);
      AHMS.Storage.set(AHMS.Storage.KEYS.STOCK_MOVEMENTS, movements.slice(0, 300));
      this.logActivity(`Saved medicine & stock for ${data.name} (Qty: ${newQty})`, medId);
      emitChange('inventory');
      return medId;
    },

    adjustStock(medicineId, delta, reason = 'Restock') {
      const inv = this.getInventory();
      const meds = this.getMedicines();
      const movements = this.getStockMovements();
      const rec = inv.find((i) => i.medicineId === medicineId);
      const med = meds.find((m) => m.id === medicineId);
      if (!rec) return;
      const nextQty = rec.stockQty + Number(delta);
      if (nextQty < 0) {
        throw new Error('Stock quantity cannot be negative.');
      }
      rec.stockQty = nextQty;
      rec.updated_at = now();
      movements.unshift({
        id: 'MOV-' + Date.now(),
        medicineId,
        medicineName: med ? med.name : medicineId,
        type: Number(delta) >= 0 ? 'Restock' : 'Stock Out',
        qtyChange: Number(delta),
        balanceAfter: nextQty,
        reference: reason,
        by: currentActor().user,
        date: now()
      });
      AHMS.Storage.set(AHMS.Storage.KEYS.INVENTORY, inv);
      AHMS.Storage.set(AHMS.Storage.KEYS.STOCK_MOVEMENTS, movements.slice(0, 300));
      this.logActivity(`Adjusted stock for ${med ? med.name : medicineId} by ${delta} (New Qty: ${nextQty})`, medicineId);
      emitChange('inventory');
    },

    deleteMedicine(medicineId) {
      const meds = this.getMedicines();
      const med = meds.find((m) => m.id === medicineId);
      AHMS.Storage.set(AHMS.Storage.KEYS.MEDICINES, meds.filter((m) => m.id !== medicineId));
      AHMS.Storage.set(AHMS.Storage.KEYS.INVENTORY, this.getInventory().filter((i) => i.medicineId !== medicineId));
      if (med) this.logActivity(`Deleted medicine ${med.name}`, medicineId);
      emitChange('inventory');
    },

    /* ---------------- Laboratory Orders & Reports ---------------- */
    getLabOrders() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.LAB_ORDERS, []);
    },

    getLabReports() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.LAB_REPORTS, []);
    },

    createLabOrders(ordersArray) {
      const list = this.getLabOrders();
      const created = [];
      let patientName = '';
      let patientId = '';

      ordersArray.forEach((ord) => {
        const newOrd = {
          id: nextId('LAB', list, 4),
          patientId: ord.patientId,
          doctorId: ord.doctorId,
          consultationId: ord.consultationId || null,
          testId: ord.testId,
          testCode: ord.testCode || '',
          testName: ord.testName,
          price: Number(ord.price) || 400,
          clinicalReason: ord.clinicalReason || '',
          priority: ord.priority || 'Normal',
          instructions: ord.instructions || '',
          status: 'Test Requested',
          orderDate: today(),
          reportId: null,
          created_at: now(),
          updated_at: now()
        };
        list.unshift(newOrd);
        created.push(newOrd);
        patientId = ord.patientId;
      });

      AHMS.Storage.set(AHMS.Storage.KEYS.LAB_ORDERS, list);

      if (patientId && created.length > 0) {
        const patient = this.getPatientById(patientId);
        patientName = patient ? patient.fullName : patientId;
        this.updatePatientWorkflowStatus(patientId, 'Waiting for Lab');
        const names = created.map((c) => c.testName).join(', ');
        this.logActivity(`Ordered lab tests (${names}) for ${patientName}`, created[0].id);
        this.notify(
          'New Lab Test Requested',
          `${names} recommended for ${patientName} (${patientId}).`,
          ['lab', 'patient', 'admin'],
          created[0].id
        );
      }

      emitChange('lab_orders', created);
      return created;
    },

    updateLabOrderStatus(orderId, newStatus) {
      const list = this.getLabOrders();
      const ord = list.find((o) => o.id === orderId);
      if (!ord) return null;
      ord.status = newStatus;
      ord.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.LAB_ORDERS, list);

      const patient = this.getPatientById(ord.patientId);
      if (newStatus === 'Sample Collected') {
        this.notify('Sample Collected', `Sample collected for ${ord.testName} — ${patient ? patient.fullName : ord.patientId}.`, ['doctor', 'admin'], ord.id);
      }
      this.logActivity(`Updated lab order ${orderId} (${ord.testName}) status to ${newStatus}`, orderId);
      emitChange('lab_orders', ord);
      return ord;
    },

    async publishLabReport(reportData, uploadedFile = null) {
      const reports = this.getLabReports();
      const orders = this.getLabOrders();
      const order = orders.find((o) => o.id === reportData.labOrderId);
      if (!order) throw new Error('Lab order not found');

      let fileId = reportData.fileId || null;
      let fileName = reportData.fileName || null;
      let fileType = reportData.fileType || null;

      if (uploadedFile && uploadedFile.dataUrl) {
        fileId = 'FILE-' + Date.now();
        fileName = uploadedFile.name;
        fileType = uploadedFile.type;
        await AHMS.Storage.FileStore.saveFile(fileId, {
          name: uploadedFile.name,
          type: uploadedFile.type,
          size: uploadedFile.size,
          dataUrl: uploadedFile.dataUrl,
          uploadedAt: now()
        });
      }

      const actor = currentActor();
      let savedReport;

      if (order.reportId) {
        const idx = reports.findIndex((r) => r.id === order.reportId);
        if (idx >= 0) {
          const prev = reports[idx];
          const nextVer = (prev.version || 1) + 1;
          savedReport = {
            ...prev,
            reportDate: reportData.reportDate || today(),
            observations: reportData.observations,
            technicianNotes: reportData.technicianNotes,
            parameters: reportData.parameters || [],
            fileId: fileId || prev.fileId,
            fileName: fileName || prev.fileName,
            fileType: fileType || prev.fileType,
            uploadedBy: actor.user,
            version: nextVer,
            versionHistory: [
              ...(prev.versionHistory || []),
              { version: nextVer, date: today(), updatedBy: actor.user, note: reportData.versionNote || 'Updated lab report' }
            ],
            updated_at: now()
          };
          reports[idx] = savedReport;
        }
      }

      if (!savedReport) {
        savedReport = {
          id: nextId('REP', reports, 4),
          labOrderId: order.id,
          patientId: order.patientId,
          doctorId: order.doctorId,
          testName: order.testName,
          reportDate: reportData.reportDate || today(),
          uploadedBy: actor.user,
          observations: reportData.observations || '',
          technicianNotes: reportData.technicianNotes || '',
          parameters: reportData.parameters || [],
          fileId,
          fileName,
          fileType,
          version: 1,
          versionHistory: [
            { version: 1, date: today(), updatedBy: actor.user, note: 'Initial report published' }
          ],
          doctorFollowUpNote: '',
          created_at: now(),
          updated_at: now()
        };
        reports.unshift(savedReport);
      }

      order.status = 'Report Ready';
      order.reportId = savedReport.id;
      order.updated_at = now();

      AHMS.Storage.set(AHMS.Storage.KEYS.LAB_REPORTS, reports);
      AHMS.Storage.set(AHMS.Storage.KEYS.LAB_ORDERS, orders);

      // Update patient workflow status smartly
      const hasPendingRx = this.getPrescriptions().some((r) => r.patientId === order.patientId && r.status !== 'Dispensed');
      const hasOtherPendingLab = orders.some((o) => o.patientId === order.patientId && o.id !== order.id && o.status !== 'Report Ready');
      if (!hasOtherPendingLab) {
        this.updatePatientWorkflowStatus(order.patientId, hasPendingRx ? 'Waiting for Pharmacy' : 'Lab Report Uploaded');
      }

      const patient = this.getPatientById(order.patientId);
      this.logActivity(`Published lab report ${savedReport.id} (${order.testName}) for ${patient ? patient.fullName : order.patientId}`, savedReport.id);
      this.notify(
        'Lab Report Uploaded',
        `${order.testName} report (${savedReport.id}) is now ready for ${patient ? patient.fullName : order.patientId}.`,
        ['doctor', 'patient', 'receptionist', 'admin'],
        savedReport.id
      );

      emitChange('lab_reports', savedReport);
      emitChange('lab_orders', order);
      return savedReport;
    },

    addDoctorReportFollowUp(reportId, note) {
      const reports = this.getLabReports();
      const rep = reports.find((r) => r.id === reportId);
      if (!rep) return null;
      rep.doctorFollowUpNote = note;
      rep.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.LAB_REPORTS, reports);
      this.logActivity(`Doctor added clinical review note on lab report ${reportId}`, reportId);
      this.notify('Doctor Reviewed Lab Report', `Physician added follow-up guidance on ${rep.testName} (${reportId}).`, ['patient', 'admin'], reportId);
      emitChange('lab_reports', rep);
      return rep;
    },

    /* ---------------- Billing, Invoices & Payments ---------------- */
    getInvoices() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.INVOICES, []);
    },

    getPayments() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.PAYMENTS, []);
    },

    suggestBillableItemsForPatient(patientId) {
      const settings = this.getSettings();
      const items = [];
      const existingInvoices = this.getInvoices().filter((i) => i.patientId === patientId && i.status !== 'Refunded');
      const billedDescriptions = new Set(
        existingInvoices.flatMap((i) => (i.items || []).map((it) => it.refId).filter(Boolean))
      );

      // Registration fee if never invoiced
      if (existingInvoices.length === 0) {
        items.push({
          category: 'Registration',
          description: 'Patient Registration Charges',
          qty: 1,
          rate: Number(settings.registrationFee) || 200,
          amount: Number(settings.registrationFee) || 200,
          refId: 'REG-' + patientId
        });
      }

      // Consultations
      const cons = this.getConsultations().filter((c) => c.patientId === patientId && c.status === 'Completed');
      cons.forEach((c) => {
        if (billedDescriptions.has(c.id)) return;
        const doc = this.getDoctorById(c.doctorId);
        const fee = doc ? Number(doc.consultationFee) : (Number(settings.defaultConsultationFee) || 500);
        items.push({
          category: 'Consultation',
          description: `Consultation — ${doc ? doc.name : 'Physician'} (${c.date})`,
          qty: 1,
          rate: fee,
          amount: fee,
          refId: c.id
        });
      });

      // Lab Orders
      const labs = this.getLabOrders().filter((l) => l.patientId === patientId);
      labs.forEach((l) => {
        if (billedDescriptions.has(l.id)) return;
        items.push({
          category: 'Laboratory',
          description: `Lab Test: ${l.testName}`,
          qty: 1,
          rate: Number(l.price) || 400,
          amount: Number(l.price) || 400,
          refId: l.id
        });
      });

      // Prescriptions
      const rxs = this.getPrescriptions().filter((r) => r.patientId === patientId);
      rxs.forEach((r) => {
        if (billedDescriptions.has(r.id)) return;
        const rxTotal = (r.items || []).reduce((sum, it) => {
          if (it.available === false) return sum;
          return sum + (Number(it.quantity) || 1) * (Number(it.unitPrice) || 150);
        }, 0);
        if (rxTotal > 0) {
          const summary = (r.items || []).filter((it) => it.available !== false).map((it) => `${it.medicineName} x${it.quantity}`).join(', ');
          items.push({
            category: 'Medicine',
            description: `Pharmacy (${r.id}): ${summary}`,
            qty: 1,
            rate: rxTotal,
            amount: rxTotal,
            refId: r.id
          });
        }
      });

      return items;
    },

    createInvoice(invData) {
      const invoices = this.getInvoices();
      const subtotal = (invData.items || []).reduce((s, it) => s + (Number(it.amount) || 0), 0);
      const discount = Math.min(subtotal, Math.max(0, Number(invData.discount) || 0));
      const taxRate = Number(invData.taxRate ?? this.getSettings().gstRate ?? 5);
      const taxable = Math.max(0, subtotal - discount);
      const taxAmount = Math.round((taxable * taxRate) / 100 * 100) / 100;
      const total = Math.round((taxable + taxAmount) * 100) / 100;
      const initialPaid = Math.min(total, Math.max(0, Number(invData.initialPayment) || 0));
      const balanceAmount = Math.round((total - initialPaid) * 100) / 100;

      let status = 'Pending';
      if (balanceAmount <= 0 && total > 0) status = 'Paid';
      else if (initialPaid > 0) status = 'Partial';

      const newInv = {
        id: nextId('INV', invoices, 4),
        patientId: invData.patientId,
        date: invData.date || today(),
        items: invData.items || [],
        subtotal,
        discount,
        taxRate,
        taxAmount,
        total,
        paidAmount: initialPaid,
        balanceAmount,
        status,
        paymentMethod: invData.paymentMethod || 'UPI',
        notes: invData.notes || '',
        createdBy: currentActor().user,
        created_at: now(),
        updated_at: now()
      };

      invoices.unshift(newInv);
      AHMS.Storage.set(AHMS.Storage.KEYS.INVOICES, invoices);

      const patient = this.getPatientById(newInv.patientId);

      if (initialPaid > 0) {
        this._recordPaymentEntry(newInv.id, newInv.patientId, initialPaid, newInv.paymentMethod, balanceAmount <= 0 ? 'Full Payment' : 'Advance Payment', invData.paymentRef || '');
      }

      if (status === 'Paid') {
        this.updatePatientWorkflowStatus(newInv.patientId, 'Visit Completed');
      } else {
        this.updatePatientWorkflowStatus(newInv.patientId, 'Billing Pending');
      }

      this.logActivity(`Generated invoice ${newInv.id} (₹${total.toFixed(2)}) for ${patient ? patient.fullName : newInv.patientId}`, newInv.id);
      this.notify(
        'Invoice Generated',
        `Invoice ${newInv.id} of ₹${total.toFixed(2)} generated for ${patient ? patient.fullName : newInv.patientId}.`,
        ['patient', 'admin', 'receptionist'],
        newInv.id
      );

      emitChange('invoices', newInv);
      return newInv;
    },

    _recordPaymentEntry(invoiceId, patientId, amount, method, type, reference = '') {
      const payments = this.getPayments();
      const entry = {
        id: nextId('PAY', payments, 4),
        invoiceId,
        patientId,
        amount: Number(amount),
        method,
        type,
        reference: reference || `${method.toUpperCase()}-${Date.now().toString().slice(-6)}`,
        date: today(),
        recordedBy: currentActor().user,
        created_at: now()
      };
      payments.unshift(entry);
      AHMS.Storage.set(AHMS.Storage.KEYS.PAYMENTS, payments);
      return entry;
    },

    recordPayment(invoiceId, amount, method = 'UPI', reference = '') {
      const invoices = this.getInvoices();
      const inv = invoices.find((i) => i.id === invoiceId);
      if (!inv) throw new Error('Invoice not found');

      const payAmt = Math.min(inv.balanceAmount, Math.max(0, Number(amount) || 0));
      if (payAmt <= 0) throw new Error('Enter a valid payment amount greater than 0.');

      inv.paidAmount = Math.round((inv.paidAmount + payAmt) * 100) / 100;
      inv.balanceAmount = Math.max(0, Math.round((inv.total - inv.paidAmount) * 100) / 100);
      inv.paymentMethod = method;
      inv.status = inv.balanceAmount <= 0 ? 'Paid' : 'Partial';
      inv.updated_at = now();

      AHMS.Storage.set(AHMS.Storage.KEYS.INVOICES, invoices);
      const payType = inv.balanceAmount <= 0 ? 'Balance / Full Payment' : 'Partial Payment';
      const payEntry = this._recordPaymentEntry(inv.id, inv.patientId, payAmt, method, payType, reference);

      const patient = this.getPatientById(inv.patientId);
      if (inv.status === 'Paid') {
        this.updatePatientWorkflowStatus(inv.patientId, 'Payment Completed');
      }

      this.logActivity(`Received ${method} payment ₹${payAmt.toFixed(2)} for ${inv.id}`, inv.id);
      this.notify(
        'Payment Received',
        `₹${payAmt.toFixed(2)} received via ${method} for ${inv.id} (${patient ? patient.fullName : inv.patientId}).`,
        ['admin', 'receptionist', 'patient'],
        inv.id
      );

      emitChange('invoices', inv);
      emitChange('payments', payEntry);
      return inv;
    },

    refundInvoice(invoiceId, reason = 'Billing adjustment') {
      const invoices = this.getInvoices();
      const inv = invoices.find((i) => i.id === invoiceId);
      if (!inv || inv.paidAmount <= 0) return null;

      const refundAmt = inv.paidAmount;
      this._recordPaymentEntry(inv.id, inv.patientId, -refundAmt, inv.paymentMethod || 'Bank Transfer', 'Refund', reason);
      inv.status = 'Refunded';
      inv.balanceAmount = 0;
      inv.refundReason = reason;
      inv.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.INVOICES, invoices);

      this.logActivity(`Processed refund of ₹${refundAmt.toFixed(2)} for ${inv.id} (${reason})`, inv.id);
      this.notify('Refund Processed', `Refund of ₹${refundAmt.toFixed(2)} processed for ${inv.id}.`, ['admin', 'receptionist', 'patient'], inv.id);
      emitChange('invoices', inv);
      return inv;
    },

    /* ---------------- Patient Comprehensive Profile Helper ---------------- */
    getPatientFullProfile(patientId) {
      const patient = this.getPatientById(patientId);
      if (!patient) return null;
      return {
        patient,
        appointments: this.getAppointments().filter((a) => a.patientId === patientId),
        consultations: this.getConsultations().filter((c) => c.patientId === patientId),
        prescriptions: this.getPrescriptions().filter((r) => r.patientId === patientId),
        labOrders: this.getLabOrders().filter((l) => l.patientId === patientId),
        labReports: this.getLabReports().filter((r) => r.patientId === patientId),
        invoices: this.getInvoices().filter((i) => i.patientId === patientId),
        payments: this.getPayments().filter((p) => p.patientId === patientId)
      };
    }
  };

  AHMS.Data = Data;
})(window.AHMS);
