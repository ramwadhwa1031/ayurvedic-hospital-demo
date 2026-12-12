/* ==========================================================================
   ApexCare HMS — Centralized Data Service & Inter-Department Sync Engine
   ========================================================================== */

window.AHMS = window.AHMS || {};

(function (AHMS) {
  'use strict';

  const WORKFLOW_STATUSES = [
    'Registered',
    'Triage / Vitals Recorded',
    'Waiting for Consultation',
    'Sent to Doctor',
    'Consultation in Progress',
    'Diagnostics Recommended',
    'Waiting for Diagnostics',
    'Diagnostic Report Uploaded',
    'Waiting for Pharmacy',
    'Medicine Dispensed',
    'Admitted (IPD)',
    'Billing Pending',
    'Payment Completed',
    'Visit / Discharge Completed'
  ];

  const LAB_STATUSES = [
    'Test Requested',
    'Sample / Scan Pending',
    'Sample Collected / Scan Done',
    'Processing',
    'Report Ready'
  ];

  const OT_STATUSES = [
    'Scheduled',
    'Pre-Op Ready',
    'In Surgery',
    'Recovery / PACU',
    'Completed',
    'Cancelled'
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

  function dayAbbrev(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    if (isNaN(d.getTime())) return '';
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
  }

  const Data = {
    WORKFLOW_STATUSES,
    LAB_STATUSES,
    OT_STATUSES,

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
      AHMS.Storage.set(AHMS.Storage.KEYS.NOTIFICATIONS, list.slice(0, 140));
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
      AHMS.Storage.set(AHMS.Storage.KEYS.ACTIVITY_LOGS, list.slice(0, 300));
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
          this.logActivity(`Updated staff account ${userData.name} (${userData.role})`, userData.id);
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
      this.logActivity(`Created staff account ${newUser.name} (${newUser.role})`, newUser.id);
      emitChange('users');
      return newUser;
    },

    deleteUser(id) {
      const list = this.getUsers();
      const target = list.find((u) => u.id === id);
      if (!target) return;
      if (['admin', 'reception', 'nurse', 'doctor', 'lab', 'pharmacy', 'patient'].includes(target.username)) {
        target.status = target.status === 'Active' ? 'Inactive' : 'Active';
        target.updated_at = now();
        AHMS.Storage.set(AHMS.Storage.KEYS.USERS, list);
        this.logActivity(`Toggled account status for ${target.name} to ${target.status}`, id);
      } else {
        const filtered = list.filter((u) => u.id !== id);
        AHMS.Storage.set(AHMS.Storage.KEYS.USERS, filtered);
        this.logActivity(`Removed staff account ${target.name}`, id);
      }
      emitChange('users');
    },

    /* ---------------- Doctors & Slot Availability ---------------- */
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
        slotDuration: Number(docData.slotDuration) || 30,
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

    getDoctorSlotsForDate(doctorId, dateStr, excludeAptId = null) {
      const doc = this.getDoctorById(doctorId);
      const baseSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'];
      if (!doc) return { available: false, reason: 'Doctor not found', slots: [] };
      if (doc.availability === 'On Leave') {
        return { available: false, reason: `${doc.name} is currently On Leave`, slots: [] };
      }
      const dayName = dayAbbrev(dateStr);
      if (dayName && Array.isArray(doc.workingDays) && doc.workingDays.length && !doc.workingDays.includes(dayName)) {
        return { available: false, reason: `${doc.name} does not have OPD hours on ${dayName} (${doc.workingDays.join(', ')})`, slots: [] };
      }
      const bookedTimes = new Set(
        this.getAppointments()
          .filter((a) => a.doctorId === doctorId && a.date === dateStr && a.status !== 'Cancelled' && a.id !== excludeAptId)
          .map((a) => a.time)
      );
      return {
        available: true,
        reason: '',
        slots: baseSlots.map((time) => ({ time, booked: bookedTimes.has(time) }))
      };
    },

    /* ---------------- Patients & Vitals ---------------- */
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
        patientType: patientData.patientType || 'OPD',
        triageLevel: patientData.triageLevel || 'Green',
        insuranceProvider: patientData.insuranceProvider || 'Self-Pay (Direct)',
        insurancePolicyNo: patientData.insurancePolicyNo || '',
        vitalsHistory: patientData.vitalsHistory || [],
        registrationDate: patientData.registrationDate || today(),
        workflowStatus: patientData.workflowStatus || 'Registered',
        created_at: now(),
        updated_at: now()
      };
      list.unshift(newPatient);
      AHMS.Storage.set(AHMS.Storage.KEYS.PATIENTS, list);
      this.logActivity(`Registered new patient: ${newPatient.fullName}`, newPatient.id);
      this.notify('New Patient Registered', `${newPatient.fullName} (${newPatient.id}) registered at front desk.`, ['admin', 'receptionist'], newPatient.id);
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

    recordPatientVitals(patientId, vitalsObj, triageLevel = null, appointmentId = null) {
      const list = this.getPatients();
      const p = list.find((item) => item.id === patientId);
      if (!p) return null;

      const actor = currentActor();
      const entry = {
        date: today(),
        recordedAt: now(),
        recordedBy: actor.user,
        ...vitalsObj
      };
      p.vitalsHistory = [entry, ...(p.vitalsHistory || [])].slice(0, 30);
      if (triageLevel) p.triageLevel = triageLevel;
      if (['Registered', 'Waiting for Consultation'].includes(p.workflowStatus)) {
        p.workflowStatus = 'Triage / Vitals Recorded';
      }
      p.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.PATIENTS, list);

      if (appointmentId && triageLevel) {
        const apts = this.getAppointments();
        const apt = apts.find((a) => a.id === appointmentId);
        if (apt) {
          apt.triageLevel = triageLevel;
          if (triageLevel === 'Red') apt.priority = 'Urgent';
          else if (triageLevel === 'Yellow' && apt.priority === 'Normal') apt.priority = 'High';
          apt.updated_at = now();
          AHMS.Storage.set(AHMS.Storage.KEYS.APPOINTMENTS, apts);
        }
      }

      this.logActivity(`Recorded triage vitals (BP: ${vitalsObj.bp || '—'}, SpO2: ${vitalsObj.spo2 || '—'}%) for ${p.fullName}`, p.id);
      this.notify('Triage Vitals Updated', `${p.fullName} (${p.id}) vitals recorded${triageLevel ? ` [Triage: ${triageLevel}]` : ''}.`, ['doctor', 'nurse', 'receptionist'], p.id);
      emitChange('patients', p);
      emitChange('appointments');
      return entry;
    },

    registerEmergencyCase(erData) {
      const pat = erData.existingPatientId
        ? this.getPatientById(erData.existingPatientId)
        : this.savePatient({
            fullName: erData.fullName,
            gender: erData.gender || 'Male',
            dob: erData.dob || '',
            age: Number(erData.age) || 35,
            mobile: erData.mobile || '9999999999',
            bloodGroup: erData.bloodGroup || '',
            patientType: 'Emergency',
            triageLevel: erData.triageLevel || 'Red',
            allergies: erData.allergies || 'Unknown',
            conditions: erData.chiefComplaint,
            emergencyContact: erData.emergencyContact || '',
            insuranceProvider: erData.insuranceProvider || 'Self-Pay (Direct)',
            workflowStatus: 'Sent to Doctor'
          });

      if (erData.vitals) {
        this.recordPatientVitals(pat.id, erData.vitals, erData.triageLevel || 'Red', null);
      }

      const nowTime = new Date().toTimeString().slice(0, 5);
      const apt = this.saveAppointment({
        patientId: pat.id,
        doctorId: erData.doctorId,
        department: 'Emergency & Trauma Care (ER)',
        date: today(),
        time: nowTime,
        visitType: 'Emergency',
        priority: 'Urgent',
        triageLevel: erData.triageLevel || 'Red',
        reason: `[ER ${erData.mlc ? 'MLC' : 'Walk-In'}] ${erData.chiefComplaint}`
      });

      this.sendPatientToDoctor(apt.id);

      if (erData.assignBedId) {
        this.admitPatient({
          patientId: pat.id,
          doctorId: erData.doctorId,
          bedId: erData.assignBedId,
          admissionType: 'Emergency Admission',
          provisionalDiagnosis: erData.chiefComplaint,
          triageLevel: erData.triageLevel || 'Red'
        });
      }

      this.logActivity(`Registered Emergency Case (${erData.triageLevel}) for ${pat.fullName}`, pat.id);
      this.notify(
        `EMERGENCY ALERT (${erData.triageLevel})`,
        `${pat.fullName} (${pat.id}) triaged ${erData.triageLevel}: ${erData.chiefComplaint}`,
        ['doctor', 'nurse', 'admin', 'receptionist'],
        pat.id
      );

      return { patient: pat, appointment: apt };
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

      const sameDayCount = list.filter((a) => a.date === (aptData.date || today())).length;
      const tokenNumber = 'TKN-' + String(sameDayCount + 1).padStart(2, '0');

      const newApt = {
        ...aptData,
        id: nextId('APT', list, 4),
        tokenNumber,
        visitType: aptData.visitType || 'OPD',
        triageLevel: aptData.triageLevel || patient?.triageLevel || 'Green',
        status: aptData.status || 'Waiting for Consultation',
        priority: aptData.priority || 'Normal',
        sentToDoctorAt: null,
        created_at: now(),
        updated_at: now()
      };
      list.unshift(newApt);
      AHMS.Storage.set(AHMS.Storage.KEYS.APPOINTMENTS, list);

      if (patient && !['Admitted (IPD)', 'Sent to Doctor'].includes(patient.workflowStatus)) {
        this.updatePatientWorkflowStatus(patient.id, 'Waiting for Consultation');
      }
      this.logActivity(`Booked ${newApt.visitType} appointment ${newApt.id} (${tokenNumber}) for ${patient ? patient.fullName : newApt.patientId} with ${doctor ? doctor.name : newApt.doctorId}`, newApt.id);
      this.notify(
        'Appointment Scheduled',
        `${patient ? patient.fullName : newApt.patientId} (${tokenNumber}) booked with ${doctor ? doctor.name : ''} on ${newApt.date} at ${newApt.time}.`,
        ['admin', 'receptionist', 'doctor', 'nurse', 'patient'],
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
      this.logActivity(`Sent patient ${patient ? patient.fullName : apt.patientId} (${apt.tokenNumber || apt.id}) to ${doctor ? doctor.name : 'Doctor'}`, apt.id);
      this.notify(
        'Patient Sent to Doctor',
        `${patient ? patient.fullName : apt.patientId} (${apt.tokenNumber || apt.id}) is waiting in ${doctor ? doctor.name : 'Doctor'}'s queue.`,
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

      // Save recorded vitals to patient vitalsHistory when complete
      if (isComplete && saved.vitals && (saved.vitals.bp || saved.vitals.pulse || saved.vitals.temp)) {
        const patients = this.getPatients();
        const patObj = patients.find((x) => x.id === saved.patientId);
        if (patObj) {
          patObj.vitalsHistory = [
            { date: saved.date, recordedAt: now(), recordedBy: currentActor().user, ...saved.vitals },
            ...(patObj.vitalsHistory || [])
          ].slice(0, 30);
          AHMS.Storage.set(AHMS.Storage.KEYS.PATIENTS, patients);
        }
      }

      if (isComplete) {
        let nextWorkflow = 'Billing Pending';
        if (saved.disposition === 'Admit to IPD / Ward' || this.getActiveAdmissionForPatient(saved.patientId)) {
          nextWorkflow = 'Admitted (IPD)';
        } else if (options.hasLabTests) {
          nextWorkflow = 'Waiting for Diagnostics';
        } else if (options.hasPrescription) {
          nextWorkflow = 'Waiting for Pharmacy';
        }
        if (saved.appointmentId) {
          this.updateAppointmentStatus(saved.appointmentId, 'Completed');
        }
        this.updatePatientWorkflowStatus(saved.patientId, nextWorkflow);

        if (saved.disposition === 'Admit to IPD / Ward' && !this.getActiveAdmissionForPatient(saved.patientId)) {
          this.notify(
            'IPD Admission Recommended',
            `Doctor recommended IPD Ward Admission for ${patient ? patient.fullName : saved.patientId} (${saved.diagnosis}).`,
            ['receptionist', 'nurse', 'admin'],
            saved.id
          );
        }

        if (saved.followUpDate) {
          const existingFU = this.getAppointments().find(
            (a) => a.patientId === saved.patientId && a.date === saved.followUpDate && a.status !== 'Cancelled'
          );
          if (!existingFU) {
            this.saveAppointment({
              patientId: saved.patientId,
              doctorId: saved.doctorId,
              department: this.getDoctorById(saved.doctorId)?.department || 'General Medicine (Internal Medicine)',
              date: saved.followUpDate,
              time: '10:30',
              visitType: 'Follow-up',
              priority: 'Normal',
              reason: `Follow-up: ${saved.diagnosis || 'Post-consultation review'}`,
              status: 'Waiting for Consultation'
            });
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
            'Cross-Specialty Referral',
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
        context: rxData.context || 'OPD',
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

      if (patient) {
        const medNames = newRx.items.map((i) => `${i.medicineName} (${i.dosage})`).join(', ');
        const patients = this.getPatients();
        const pObj = patients.find((p) => p.id === patient.id);
        if (pObj) {
          pObj.currentMedications = medNames;
          if (!['Waiting for Diagnostics', 'Diagnostics Recommended', 'Admitted (IPD)'].includes(pObj.workflowStatus)) {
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
        ['pharmacy', 'nurse', 'patient', 'admin'],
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
      if (patient && patient.workflowStatus !== 'Admitted (IPD)') {
        this.updatePatientWorkflowStatus(rx.patientId, 'Billing Pending');
      }

      this.logActivity(`Dispensed medicines for ${rx.id} (${patient ? patient.fullName : rx.patientId})`, rx.id);
      this.notify(
        'Medicines Dispensed',
        `Prescription ${rx.id} dispensed for ${patient ? patient.fullName : rx.patientId}. Ready for billing.`,
        ['receptionist', 'nurse', 'patient', 'admin'],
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
      sub.status = decision;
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
          genericName: data.genericName || meds[idx].genericName || '',
          brand: data.brand,
          category: data.category,
          unit: data.unit || meds[idx].unit || 'Pack',
          scheduleType: data.scheduleType || meds[idx].scheduleType || 'Rx',
          rackLocation: data.rackLocation || meds[idx].rackLocation || '',
          purchasePrice: Number(data.purchasePrice) || 0,
          sellingPrice: Number(data.sellingPrice) || 0,
          description: data.description || meds[idx].description || ''
        };
      } else {
        medId = nextId('MED-', meds, 3);
        meds.push({
          id: medId,
          name: data.name,
          genericName: data.genericName || '',
          brand: data.brand,
          category: data.category,
          unit: data.unit || 'Pack',
          scheduleType: data.scheduleType || 'Rx',
          rackLocation: data.rackLocation || '',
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

    /* ---------------- Laboratory & Radiology Diagnostics ---------------- */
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
          modality: ord.modality || 'Pathology',
          price: Number(ord.price) || 450,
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
        if (patient && patient.workflowStatus !== 'Admitted (IPD)') {
          this.updatePatientWorkflowStatus(patientId, 'Waiting for Diagnostics');
        }
        const names = created.map((c) => c.testName).join(', ');
        this.logActivity(`Ordered diagnostics (${names}) for ${patientName}`, created[0].id);
        this.notify(
          'New Diagnostic Request',
          `${names} ordered for ${patientName} (${patientId}).`,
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
      if (newStatus === 'Sample Collected / Scan Done') {
        this.notify('Sample / Scan Completed', `${ord.modality || 'Lab'} sample/scan completed for ${ord.testName} — ${patient ? patient.fullName : ord.patientId}.`, ['doctor', 'admin'], ord.id);
      }
      this.logActivity(`Updated diagnostic order ${orderId} (${ord.testName}) status to ${newStatus}`, orderId);
      emitChange('lab_orders', ord);
      return ord;
    },

    async publishLabReport(reportData, uploadedFile = null) {
      const reports = this.getLabReports();
      const orders = this.getLabOrders();
      const order = orders.find((o) => o.id === reportData.labOrderId);
      if (!order) throw new Error('Diagnostic order not found');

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
              { version: nextVer, date: today(), updatedBy: actor.user, note: reportData.versionNote || 'Updated diagnostic report' }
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
          modality: order.modality || 'Pathology',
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

      const pat = this.getPatientById(order.patientId);
      const hasPendingRx = this.getPrescriptions().some((r) => r.patientId === order.patientId && r.status !== 'Dispensed');
      const hasOtherPendingLab = orders.some((o) => o.patientId === order.patientId && o.id !== order.id && o.status !== 'Report Ready');
      if (pat && pat.workflowStatus !== 'Admitted (IPD)' && !hasOtherPendingLab) {
        this.updatePatientWorkflowStatus(order.patientId, hasPendingRx ? 'Waiting for Pharmacy' : 'Diagnostic Report Uploaded');
      }

      this.logActivity(`Published diagnostic report ${savedReport.id} (${order.testName}) for ${pat ? pat.fullName : order.patientId}`, savedReport.id);
      this.notify(
        'Diagnostic Report Uploaded',
        `${order.testName} report (${savedReport.id}) is now ready for ${pat ? pat.fullName : order.patientId}.`,
        ['doctor', 'nurse', 'patient', 'receptionist', 'admin'],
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
      this.logActivity(`Doctor added clinical review note on report ${reportId}`, reportId);
      this.notify('Doctor Reviewed Diagnostic Report', `Physician added follow-up guidance on ${rep.testName} (${reportId}).`, ['patient', 'nurse', 'admin'], reportId);
      emitChange('lab_reports', rep);
      return rep;
    },

    /* ---------------- IPD Wards, Beds & Admissions ---------------- */
    getBeds() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.BEDS, []);
    },

    saveBed(bedData) {
      const beds = this.getBeds();
      if (bedData.id) {
        const idx = beds.findIndex((b) => b.id === bedData.id);
        if (idx >= 0) {
          beds[idx] = { ...beds[idx], ...bedData };
          AHMS.Storage.set(AHMS.Storage.KEYS.BEDS, beds);
          this.logActivity(`Updated bed ${beds[idx].bedNumber}`, beds[idx].id);
          emitChange('beds');
          return beds[idx];
        }
      }
      const newBed = {
        ...bedData,
        id: nextId('BED-', beds, 2),
        status: bedData.status || 'Available',
        currentAdmissionId: null,
        currentPatientId: null
      };
      beds.push(newBed);
      AHMS.Storage.set(AHMS.Storage.KEYS.BEDS, beds);
      this.logActivity(`Added new bed ${newBed.bedNumber} (${newBed.ward})`, newBed.id);
      emitChange('beds');
      return newBed;
    },

    updateBedStatus(bedId, status) {
      const beds = this.getBeds();
      const bed = beds.find((b) => b.id === bedId);
      if (!bed) return null;
      if (bed.status === 'Occupied' && status !== 'Occupied') {
        throw new Error(`Bed ${bed.bedNumber} is currently occupied by a patient. Discharge or transfer the patient first.`);
      }
      bed.status = status;
      AHMS.Storage.set(AHMS.Storage.KEYS.BEDS, beds);
      this.logActivity(`Changed bed ${bed.bedNumber} status to ${status}`, bedId);
      emitChange('beds');
      return bed;
    },

    deleteBed(bedId) {
      const beds = this.getBeds();
      const bed = beds.find((b) => b.id === bedId);
      if (!bed) return;
      if (bed.status === 'Occupied') throw new Error('Cannot remove an occupied bed.');
      AHMS.Storage.set(AHMS.Storage.KEYS.BEDS, beds.filter((b) => b.id !== bedId));
      this.logActivity(`Removed bed ${bed.bedNumber}`, bedId);
      emitChange('beds');
    },

    getAdmissions() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.ADMISSIONS, []);
    },

    getAdmissionById(id) {
      return this.getAdmissions().find((a) => a.id === id) || null;
    },

    getActiveAdmissionForPatient(patientId) {
      return this.getAdmissions().find((a) => a.patientId === patientId && a.status === 'Admitted') || null;
    },

    admitPatient(admData) {
      const beds = this.getBeds();
      const admissions = this.getAdmissions();
      const bed = beds.find((b) => b.id === admData.bedId);
      if (!bed || bed.status !== 'Available') {
        throw new Error('Selected bed is not available for admission.');
      }
      if (this.getActiveAdmissionForPatient(admData.patientId)) {
        throw new Error('Patient already has an active IPD admission.');
      }

      const pat = this.getPatientById(admData.patientId);
      const doc = this.getDoctorById(admData.doctorId);

      const newAdm = {
        id: nextId('ADM', admissions, 4),
        patientId: admData.patientId,
        doctorId: admData.doctorId,
        bedId: bed.id,
        bedNumber: bed.bedNumber,
        ward: bed.ward,
        dailyRate: Number(bed.dailyRate) || 1500,
        admissionType: admData.admissionType || 'Planned IPD',
        provisionalDiagnosis: admData.provisionalDiagnosis || 'Under Clinical Evaluation',
        triageLevel: admData.triageLevel || pat?.triageLevel || 'Yellow',
        admittedAt: admData.admittedAt || today(),
        status: 'Admitted',
        roundNotes: [
          {
            id: 'RND-' + Date.now(),
            date: today(),
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            author: currentActor().user,
            role: currentActor().role,
            type: 'Admission Note',
            note: `Admitted to ${bed.ward} (${bed.bedNumber}) under ${doc ? doc.name : 'Attending Physician'}. Provisional Diagnosis: ${admData.provisionalDiagnosis || 'Observation'}.`,
            vitals: pat?.vitalsHistory?.[0] || null
          }
        ],
        marTasks: [],
        dischargeSummary: null,
        created_at: now(),
        updated_at: now()
      };

      admissions.unshift(newAdm);
      bed.status = 'Occupied';
      bed.currentAdmissionId = newAdm.id;
      bed.currentPatientId = newAdm.patientId;

      AHMS.Storage.set(AHMS.Storage.KEYS.ADMISSIONS, admissions);
      AHMS.Storage.set(AHMS.Storage.KEYS.BEDS, beds);

      const patients = this.getPatients();
      const pObj = patients.find((p) => p.id === admData.patientId);
      if (pObj) {
        pObj.patientType = 'IPD';
        pObj.workflowStatus = 'Admitted (IPD)';
        pObj.updated_at = now();
        AHMS.Storage.set(AHMS.Storage.KEYS.PATIENTS, patients);
      }

      this.logActivity(`Admitted ${pat ? pat.fullName : admData.patientId} to bed ${bed.bedNumber} (${bed.ward})`, newAdm.id);
      this.notify(
        'IPD Patient Admitted',
        `${pat ? pat.fullName : admData.patientId} admitted to ${bed.bedNumber} (${bed.ward}) under ${doc ? doc.name : 'Doctor'}.`,
        ['nurse', 'doctor', 'receptionist', 'admin'],
        newAdm.id
      );

      emitChange('admissions', newAdm);
      emitChange('beds');
      emitChange('patients');
      return newAdm;
    },

    transferBed(admissionId, newBedId) {
      const admissions = this.getAdmissions();
      const beds = this.getBeds();
      const adm = admissions.find((a) => a.id === admissionId);
      if (!adm || adm.status !== 'Admitted') throw new Error('Active admission not found.');

      const oldBed = beds.find((b) => b.id === adm.bedId);
      const newBed = beds.find((b) => b.id === newBedId);
      if (!newBed || newBed.status !== 'Available') throw new Error('Target bed is not available.');

      if (oldBed) {
        oldBed.status = 'Cleaning';
        oldBed.currentAdmissionId = null;
        oldBed.currentPatientId = null;
      }

      newBed.status = 'Occupied';
      newBed.currentAdmissionId = adm.id;
      newBed.currentPatientId = adm.patientId;

      const prevBedNum = adm.bedNumber;
      adm.bedId = newBed.id;
      adm.bedNumber = newBed.bedNumber;
      adm.ward = newBed.ward;
      adm.dailyRate = Number(newBed.dailyRate) || adm.dailyRate;
      adm.roundNotes = adm.roundNotes || [];
      adm.roundNotes.push({
        id: 'RND-' + Date.now(),
        date: today(),
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        author: currentActor().user,
        role: currentActor().role,
        type: 'Bed Transfer',
        note: `Transferred from ${prevBedNum} to ${newBed.bedNumber} (${newBed.ward}).`,
        vitals: null
      });
      adm.updated_at = now();

      AHMS.Storage.set(AHMS.Storage.KEYS.ADMISSIONS, admissions);
      AHMS.Storage.set(AHMS.Storage.KEYS.BEDS, beds);

      const pat = this.getPatientById(adm.patientId);
      this.logActivity(`Transferred ${pat ? pat.fullName : adm.patientId} from ${prevBedNum} to ${newBed.bedNumber}`, adm.id);
      this.notify('IPD Bed Transfer', `${pat ? pat.fullName : adm.patientId} moved from ${prevBedNum} to ${newBed.bedNumber}.`, ['nurse', 'doctor', 'receptionist', 'admin'], adm.id);
      emitChange('admissions', adm);
      emitChange('beds');
      return adm;
    },

    addAdmissionRoundNote(admissionId, noteObj) {
      const admissions = this.getAdmissions();
      const adm = admissions.find((a) => a.id === admissionId);
      if (!adm) return null;

      const actor = currentActor();
      const entry = {
        id: 'RND-' + Date.now(),
        date: today(),
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        author: actor.user,
        role: actor.role,
        type: noteObj.type || (actor.role === 'doctor' ? 'Doctor Round' : 'Nursing Note'),
        note: noteObj.note,
        vitals: noteObj.vitals || null
      };
      adm.roundNotes = adm.roundNotes || [];
      adm.roundNotes.push(entry);
      adm.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.ADMISSIONS, admissions);

      if (noteObj.vitals && (noteObj.vitals.bp || noteObj.vitals.pulse || noteObj.vitals.spo2)) {
        const patients = this.getPatients();
        const pat = patients.find((p) => p.id === adm.patientId);
        if (pat) {
          pat.vitalsHistory = [{ date: today(), recordedAt: now(), recordedBy: actor.user, ...noteObj.vitals }, ...(pat.vitalsHistory || [])].slice(0, 30);
          AHMS.Storage.set(AHMS.Storage.KEYS.PATIENTS, patients);
        }
      }

      this.logActivity(`Added ${entry.type} for ${adm.id}`, adm.id);
      emitChange('admissions', adm);
      return entry;
    },

    addMarTask(admissionId, taskData) {
      const admissions = this.getAdmissions();
      const adm = admissions.find((a) => a.id === admissionId);
      if (!adm) return null;
      adm.marTasks = adm.marTasks || [];
      const task = {
        id: 'MAR-' + Date.now().toString().slice(-5),
        medicineName: taskData.medicineName,
        dose: taskData.dose,
        scheduledTime: taskData.scheduledTime || '08:00 PM',
        status: 'Pending',
        givenBy: null,
        givenAt: null
      };
      adm.marTasks.push(task);
      adm.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.ADMISSIONS, admissions);
      this.logActivity(`Scheduled IPD MAR dose: ${task.medicineName} (${adm.id})`, adm.id);
      emitChange('admissions', adm);
      return task;
    },

    updateMarTaskStatus(admissionId, taskId, status) {
      const admissions = this.getAdmissions();
      const adm = admissions.find((a) => a.id === admissionId);
      if (!adm) return null;
      const task = (adm.marTasks || []).find((t) => t.id === taskId);
      if (!task) return null;
      task.status = status;
      task.givenBy = status === 'Given' ? currentActor().user : null;
      task.givenAt = status === 'Given' ? now() : null;
      adm.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.ADMISSIONS, admissions);
      this.logActivity(`Marked MAR ${task.medicineName} as ${status} (${adm.id})`, adm.id);
      emitChange('admissions', adm);
      return task;
    },

    getAdmissionStayDays(adm) {
      const start = new Date(adm.admittedAt + 'T00:00:00');
      const endStr = adm.dischargeSummary?.dischargedAt || today();
      const end = new Date(endStr + 'T00:00:00');
      if (isNaN(start.getTime()) || isNaN(end.getTime())) return 1;
      const days = Math.round((end.getTime() - start.getTime()) / 86400000);
      return Math.max(1, days + 1);
    },

    dischargePatient(admissionId, summaryData) {
      const admissions = this.getAdmissions();
      const beds = this.getBeds();
      const adm = admissions.find((a) => a.id === admissionId);
      if (!adm || adm.status !== 'Admitted') throw new Error('Active admission not found.');

      const bed = beds.find((b) => b.id === adm.bedId);
      if (bed) {
        bed.status = 'Cleaning';
        bed.currentAdmissionId = null;
        bed.currentPatientId = null;
      }

      adm.status = 'Discharged';
      adm.dischargeSummary = {
        dischargedAt: summaryData.dischargedAt || today(),
        finalDiagnosis: summaryData.finalDiagnosis || adm.provisionalDiagnosis,
        hospitalCourse: summaryData.hospitalCourse || '',
        proceduresPerformed: summaryData.proceduresPerformed || 'None',
        dischargeMedications: summaryData.dischargeMedications || '',
        followUpInstructions: summaryData.followUpInstructions || '',
        followUpDate: summaryData.followUpDate || '',
        dischargedBy: currentActor().user
      };
      adm.updated_at = now();

      AHMS.Storage.set(AHMS.Storage.KEYS.ADMISSIONS, admissions);
      AHMS.Storage.set(AHMS.Storage.KEYS.BEDS, beds);

      const pat = this.getPatientById(adm.patientId);
      this.updatePatientWorkflowStatus(adm.patientId, 'Billing Pending');

      this.logActivity(`Discharged IPD patient ${pat ? pat.fullName : adm.patientId} from bed ${adm.bedNumber}`, adm.id);
      this.notify(
        'IPD Discharge Initiated',
        `${pat ? pat.fullName : adm.patientId} discharged from ${adm.bedNumber}. Bed marked Cleaning; final invoice ready at Billing.`,
        ['receptionist', 'nurse', 'patient', 'admin'],
        adm.id
      );
      emitChange('admissions', adm);
      emitChange('beds');
      return adm;
    },

    /* ---------------- Operation Theatre (OT) & Surgical Schedule ---------------- */
    getSurgeries() {
      return AHMS.Storage.get(AHMS.Storage.KEYS.SURGERIES, []);
    },

    saveSurgery(surgData) {
      const list = this.getSurgeries();
      const pat = this.getPatientById(surgData.patientId);
      if (surgData.id) {
        const idx = list.findIndex((s) => s.id === surgData.id);
        if (idx >= 0) {
          list[idx] = { ...list[idx], ...surgData, updated_at: now() };
          AHMS.Storage.set(AHMS.Storage.KEYS.SURGERIES, list);
          this.logActivity(`Updated OT procedure ${list[idx].id} (${list[idx].procedureName})`, list[idx].id);
          emitChange('surgeries', list[idx]);
          return list[idx];
        }
      }
      const newSurg = {
        ...surgData,
        id: nextId('OT', list, 4),
        status: surgData.status || 'Scheduled',
        preOpChecklist: surgData.preOpChecklist || {
          consentSigned: false,
          npoConfirmed: false,
          vitalsChecked: false,
          labsCleared: false,
          allergiesVerified: false
        },
        created_at: now(),
        updated_at: now()
      };
      list.unshift(newSurg);
      AHMS.Storage.set(AHMS.Storage.KEYS.SURGERIES, list);
      this.logActivity(`Scheduled OT procedure ${newSurg.procedureName} for ${pat ? pat.fullName : newSurg.patientId}`, newSurg.id);
      this.notify(
        'OT Surgery Scheduled',
        `${newSurg.procedureName} scheduled in ${newSurg.otRoom} on ${newSurg.date} at ${newSurg.time} for ${pat ? pat.fullName : newSurg.patientId}.`,
        ['doctor', 'nurse', 'admin', 'receptionist'],
        newSurg.id
      );
      emitChange('surgeries', newSurg);
      return newSurg;
    },

    updateSurgeryStatus(surgeryId, status) {
      const list = this.getSurgeries();
      const s = list.find((x) => x.id === surgeryId);
      if (!s) return null;
      s.status = status;
      s.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.SURGERIES, list);
      this.logActivity(`Updated OT ${surgeryId} status to ${status}`, surgeryId);
      emitChange('surgeries', s);
      return s;
    },

    updateSurgeryChecklist(surgeryId, checklistPatch) {
      const list = this.getSurgeries();
      const s = list.find((x) => x.id === surgeryId);
      if (!s) return null;
      s.preOpChecklist = { ...(s.preOpChecklist || {}), ...checklistPatch };
      const allReady = Object.values(s.preOpChecklist).every(Boolean);
      if (allReady && s.status === 'Scheduled') {
        s.status = 'Pre-Op Ready';
      }
      s.updated_at = now();
      AHMS.Storage.set(AHMS.Storage.KEYS.SURGERIES, list);
      this.logActivity(`Updated Pre-Op checklist for ${s.id}`, s.id);
      emitChange('surgeries', s);
      return s;
    },

    /* ---------------- Billing, Invoices & Insurance/TPA ---------------- */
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
      const billedRefs = new Set(
        existingInvoices.flatMap((i) => (i.items || []).map((it) => it.refId).filter(Boolean))
      );

      // Registration fee if never invoiced
      if (existingInvoices.length === 0) {
        items.push({
          category: 'Registration',
          description: 'Patient Registration Charges',
          qty: 1,
          rate: Number(settings.registrationFee) || 250,
          amount: Number(settings.registrationFee) || 250,
          refId: 'REG-' + patientId
        });
      }

      // Consultations
      const cons = this.getConsultations().filter((c) => c.patientId === patientId && c.status === 'Completed');
      cons.forEach((c) => {
        if (billedRefs.has(c.id)) return;
        const doc = this.getDoctorById(c.doctorId);
        const fee = doc ? Number(doc.consultationFee) : (Number(settings.defaultConsultationFee) || 600);
        items.push({
          category: 'Consultation',
          description: `Consultation — ${doc ? doc.name : 'Physician'} (${c.date})`,
          qty: 1,
          rate: fee,
          amount: fee,
          refId: c.id
        });
      });

      // Diagnostics (Pathology / Radiology / Cardiology)
      const labs = this.getLabOrders().filter((l) => l.patientId === patientId);
      labs.forEach((l) => {
        if (billedRefs.has(l.id)) return;
        const cat = l.modality === 'Radiology' ? 'Radiology' : l.modality === 'Cardiology' ? 'Cardiology' : 'Laboratory';
        items.push({
          category: cat,
          description: `${cat}: ${l.testName}`,
          qty: 1,
          rate: Number(l.price) || 450,
          amount: Number(l.price) || 450,
          refId: l.id
        });
      });

      // Prescriptions
      const rxs = this.getPrescriptions().filter((r) => r.patientId === patientId);
      rxs.forEach((r) => {
        if (billedRefs.has(r.id)) return;
        const rxTotal = (r.items || []).reduce((sum, it) => {
          if (it.available === false) return sum;
          return sum + (Number(it.quantity) || 1) * (Number(it.unitPrice) || 100);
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

      // IPD Admissions (Bed & Nursing Stay)
      const adms = this.getAdmissions().filter((a) => a.patientId === patientId);
      adms.forEach((a) => {
        if (billedRefs.has(a.id)) return;
        const days = this.getAdmissionStayDays(a);
        const rate = Number(a.dailyRate) || 1500;
        items.push({
          category: 'IPD Room & Bed',
          description: `${a.ward} — Bed ${a.bedNumber} (${days} day${days > 1 ? 's' : ''} @ ₹${rate}/day)`,
          qty: days,
          rate,
          amount: days * rate,
          refId: a.id
        });
      });

      // OT Surgeries & Procedures
      const surgs = this.getSurgeries().filter((s) => s.patientId === patientId && s.status !== 'Cancelled');
      surgs.forEach((s) => {
        if (billedRefs.has(s.id)) return;
        const price = Number(s.procedurePrice) || 5000;
        items.push({
          category: 'Surgery / OT',
          description: `${s.otRoom}: ${s.procedureName}`,
          qty: 1,
          rate: price,
          amount: price,
          refId: s.id
        });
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

      const patient = this.getPatientById(invData.patientId);

      const newInv = {
        id: nextId('INV', invoices, 4),
        patientId: invData.patientId,
        date: invData.date || today(),
        payerType: invData.payerType || (patient?.insuranceProvider && patient.insuranceProvider !== 'Self-Pay (Direct)' ? 'Insurance / TPA Cashless' : 'Self-Pay (Direct)'),
        insuranceProvider: invData.insuranceProvider || patient?.insuranceProvider || 'Self-Pay (Direct)',
        insurancePolicyNo: invData.insurancePolicyNo || patient?.insurancePolicyNo || '',
        insuranceCoveredAmount: Number(invData.insuranceCoveredAmount) || 0,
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

      if (initialPaid > 0) {
        this._recordPaymentEntry(newInv.id, newInv.patientId, initialPaid, newInv.paymentMethod, balanceAmount <= 0 ? 'Full Payment' : 'Advance / TPA Payment', invData.paymentRef || '');
      }

      if (status === 'Paid') {
        if (patient && patient.workflowStatus !== 'Admitted (IPD)') {
          this.updatePatientWorkflowStatus(newInv.patientId, 'Visit / Discharge Completed');
        }
      } else if (patient && patient.workflowStatus !== 'Admitted (IPD)') {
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
        reference: reference || `${method.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${Date.now().toString().slice(-6)}`,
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
      if (inv.status === 'Paid' && patient && patient.workflowStatus !== 'Admitted (IPD)') {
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
        admissions: this.getAdmissions().filter((a) => a.patientId === patientId),
        surgeries: this.getSurgeries().filter((s) => s.patientId === patientId),
        invoices: this.getInvoices().filter((i) => i.patientId === patientId),
        payments: this.getPayments().filter((p) => p.patientId === patientId)
      };
    }
  };

  AHMS.Data = Data;
})(window.AHMS);
