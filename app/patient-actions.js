"use server";

import { cookies } from "next/headers";
import { getDatabase } from "../lib/db";
import { SESSION_COOKIE, verifySessionToken } from "../lib/session";

let patientTableReady;
let appointmentTableReady;

async function requireAdmin() {
  const cookieStore = await cookies();
  if (!verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value)) {
    throw new Error("You must be signed in to manage clinic patients.");
  }
}

async function ensurePatientTable() {
  const database = getDatabase();
  if (!patientTableReady) {
    patientTableReady = database.execute(`
      CREATE TABLE IF NOT EXISTS \`clinic_patients\` (
        \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
        \`name\` VARCHAR(150) NOT NULL,
        \`age\` SMALLINT UNSIGNED NOT NULL,
        \`gender\` VARCHAR(32) NOT NULL,
        \`phone\` VARCHAR(32) NOT NULL,
        \`doctor_id\` INT UNSIGNED NULL,
        \`is_active\` BOOLEAN NOT NULL DEFAULT TRUE,
        \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `).then(() => database.execute(`
      CREATE TABLE IF NOT EXISTS \`clinic_patient_state\` (
        \`id\` TINYINT UNSIGNED NOT NULL,
        \`initialized\` BOOLEAN NOT NULL DEFAULT FALSE,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `)).catch((error) => {
      patientTableReady = null;
      throw error;
    });
  }
  await patientTableReady;
  return database;
}

function validatePatient(patient) {
  const age = Number(patient?.age);
  const doctorId = patient?.did == null || patient.did === "" ? null : Number(patient.did);
  if (!patient || typeof patient !== "object" ||
      typeof patient.name !== "string" || !patient.name.trim() || patient.name.trim().length > 150 ||
      !Number.isInteger(age) || age < 0 || age > 65535 ||
      typeof patient.gender !== "string" || !["Female", "Male", "Other"].includes(patient.gender) ||
      typeof patient.phone !== "string" || !patient.phone.trim() || patient.phone.trim().length > 32 ||
      (doctorId !== null && (!Number.isInteger(doctorId) || doctorId < 1))) {
    throw new Error("Patient details are invalid.");
  }
  return {
    name: patient.name.trim(),
    age,
    gender: patient.gender,
    phone: patient.phone.trim(),
    did: doctorId
  };
}

async function readPatients(database) {
  const [rows] = await database.execute(
    `SELECT \`id\`, \`name\`, \`age\`, \`gender\`, \`phone\`, \`doctor_id\` AS \`did\`
    FROM \`clinic_patients\` WHERE \`is_active\` = TRUE ORDER BY \`id\``
  );
  return rows.map((row) => ({
    ...row,
    id: Number(row.id),
    age: Number(row.age),
    did: row.did == null ? null : Number(row.did)
  }));
}

async function importInitialPatients(database, initialPatients) {
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      "INSERT IGNORE INTO `clinic_patient_state` (`id`, `initialized`) VALUES (1, FALSE)"
    );
    const [state] = await connection.execute(
      "SELECT `initialized` FROM `clinic_patient_state` WHERE `id` = 1 FOR UPDATE"
    );
    if (!state[0].initialized) {
      for (const initialPatient of initialPatients) {
        const patient = validatePatient(initialPatient);
        await connection.execute(
          `INSERT IGNORE INTO \`clinic_patients\`
          (\`name\`, \`age\`, \`gender\`, \`phone\`, \`doctor_id\`, \`is_active\`)
          VALUES (?, ?, ?, ?, ?, TRUE)`,
          [patient.name, patient.age, patient.gender, patient.phone, patient.did]
        );
      }
      await connection.execute("UPDATE `clinic_patient_state` SET `initialized` = TRUE WHERE `id` = 1");
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function listClinicPatients(initialPatients = []) {
  await requireAdmin();
  const database = await ensurePatientTable();
  await importInitialPatients(database, initialPatients);
  return readPatients(database);
}

export async function createClinicPatient(input) {
  await requireAdmin();
  const patient = validatePatient(input);
  const database = await ensurePatientTable();
  const [result] = await database.execute(
    `INSERT INTO \`clinic_patients\`
    (\`name\`, \`age\`, \`gender\`, \`phone\`, \`doctor_id\`)
    VALUES (?, ?, ?, ?, ?)`,
    [patient.name, patient.age, patient.gender, patient.phone, patient.did]
  );
  return { ...patient, id: result.insertId };
}

export async function archiveClinicPatient(id) {
  await requireAdmin();
  if (!Number.isInteger(id) || id < 1) throw new Error("Patient ID is invalid.");
  const database = await ensurePatientTable();
  const [result] = await database.execute(
    "UPDATE `clinic_patients` SET `is_active` = FALSE WHERE `id` = ? AND `is_active` = TRUE",
    [id]
  );
  if (!result.affectedRows) throw new Error("Patient was not found or is already archived.");
  return { success: true };
}

async function ensureAppointmentTable(database) {
  if (!appointmentTableReady) {
    appointmentTableReady = database.execute(`
      CREATE TABLE IF NOT EXISTS \`clinic_appointments\` (
        \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
        \`patient_id\` INT UNSIGNED NOT NULL,
        \`doctor_id\` INT UNSIGNED NOT NULL,
        \`appointment_date\` DATE NOT NULL,
        \`appointment_time\` TIME NOT NULL,
        \`status\` VARCHAR(24) NOT NULL DEFAULT 'booked',
        \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        KEY \`idx_clinic_appointments_date\` (\`appointment_date\`)
      ) ENGINE=InnoDB
    `).catch((error) => {
      appointmentTableReady = null;
      throw error;
    });
  }
  await appointmentTableReady;
}

export async function createPublicAppointment(input) {
  const patient = validatePatient(input);
  const doctorId = Number(input?.doctorId);
  const date = input?.date;
  const time = input?.time;
  if (!Number.isInteger(doctorId) || doctorId < 1 ||
      typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new Error("Please provide a valid doctor, appointment date, and time.");
  }

  const appointmentDate = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(appointmentDate.getTime()) || appointmentDate.toISOString().slice(0, 10) !== date ||
      date < new Date().toISOString().slice(0, 10)) {
    throw new Error("Please choose a valid date that is not in the past.");
  }
  const appointmentWeekday = appointmentDate.getUTCDay();
  if (appointmentWeekday === 0 || appointmentWeekday === 6) {
    throw new Error("The clinic is closed on Saturday and Sunday. Please choose a weekday.");
  }

  const database = await ensurePatientTable();
  await ensureAppointmentTable(database);
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    const [doctors] = await connection.execute(
      "SELECT `days`, `hours`, `is_in_clinic` FROM `clinic_doctors` WHERE `id` = ? FOR UPDATE",
      [doctorId]
    );
    if (!doctors.length || !doctors[0].is_in_clinic) {
      throw new Error("This doctor is not available in clinic.");
    }
    const days = Array.isArray(doctors[0].days) ? doctors[0].days : JSON.parse(doctors[0].days);
    if (!days.includes(appointmentWeekday)) {
      throw new Error("This doctor does not work on the selected date.");
    }
    const workHours = doctors[0].hours.match(/(\d{1,2}:\d{2})\s*(?:to|–|-)\s*(\d{1,2}:\d{2})/i);
    if (workHours) {
      const minutes = (value) => {
        const [hour, minute] = value.split(":").map(Number);
        return hour * 60 + minute;
      };
      if (minutes(time) < minutes(workHours[1]) || minutes(time) >= minutes(workHours[2])) {
        throw new Error(`Please choose a time during the doctor's clinic hours (${doctors[0].hours}).`);
      }
    }
    const [patientResult] = await connection.execute(
      `INSERT INTO \`clinic_patients\` (\`name\`, \`age\`, \`gender\`, \`phone\`, \`doctor_id\`)
      VALUES (?, ?, ?, ?, ?)`,
      [patient.name, patient.age, patient.gender, patient.phone, doctorId]
    );
    const [appointmentResult] = await connection.execute(
      `INSERT INTO \`clinic_appointments\`
      (\`patient_id\`, \`doctor_id\`, \`appointment_date\`, \`appointment_time\`)
      VALUES (?, ?, ?, ?)`,
      [patientResult.insertId, doctorId, date, time]
    );
    await connection.commit();
    return {
      patientId: patientResult.insertId,
      appointmentId: appointmentResult.insertId,
      name: patient.name,
      doctorName: doctors[0].name,
      doctorId,
      date,
      time
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function listClinicAppointments() {
  await requireAdmin();
  const database = await ensurePatientTable();
  await ensureAppointmentTable(database);
  const [rows] = await database.execute(
    `SELECT a.\`id\`, a.\`patient_id\` AS \`pid\`, a.\`doctor_id\` AS \`did\`,
      DATE_FORMAT(a.\`appointment_date\`, '%Y-%m-%d') AS \`date\`,
      TIME_FORMAT(a.\`appointment_time\`, '%H:%i') AS \`time\`, a.\`status\`
    FROM \`clinic_appointments\` a
    INNER JOIN \`clinic_patients\` p ON p.\`id\` = a.\`patient_id\`
    ORDER BY a.\`appointment_date\`, a.\`appointment_time\``
  );
  return rows.map((row) => ({
    ...row,
    id: `db-${row.id}`,
    dbId: Number(row.id),
    pid: Number(row.pid),
    did: Number(row.did)
  }));
}

export async function updateClinicAppointmentStatus(id, status) {
  await requireAdmin();
  if (!Number.isInteger(id) || id < 1 || !["booked", "checked", "completed", "cancelled"].includes(status)) {
    throw new Error("Appointment update is invalid.");
  }
  const database = await ensurePatientTable();
  await ensureAppointmentTable(database);
  const [result] = await database.execute(
    "UPDATE `clinic_appointments` SET `status` = ? WHERE `id` = ?",
    [status, id]
  );
  if (!result.affectedRows) {
    const [existing] = await database.execute("SELECT `id` FROM `clinic_appointments` WHERE `id` = ?", [id]);
    if (!existing.length) throw new Error("Appointment was not found.");
  }
  return { success: true };
}
