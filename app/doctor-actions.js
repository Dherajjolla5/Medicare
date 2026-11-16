"use server";

import { cookies } from "next/headers";
import { getDatabase } from "../lib/db";
import { SESSION_COOKIE, verifySessionToken } from "../lib/session";

let doctorTableReady;
const DEFAULT_DOCTORS = [
  [1, "Dr. Farah Siddiqui", "General Physician"],
  [2, "Dr. Omar Sheikh", "Pediatrician"],
  [3, "Dr. Neha Kapoor", "Dermatologist"]
];

async function requireAdmin() {
  const cookieStore = await cookies();
  if (!verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value)) {
    throw new Error("You must be signed in to manage clinic doctors.");
  }
}

async function ensureDoctorTable() {
  const database = getDatabase();
  if (!doctorTableReady) {
    doctorTableReady = database.execute(`
      CREATE TABLE IF NOT EXISTS \`clinic_doctors\` (
        \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
        \`name\` VARCHAR(150) NOT NULL,
        \`specialty\` VARCHAR(150) NOT NULL,
        \`days\` JSON NOT NULL,
        \`hours\` VARCHAR(100) NOT NULL,
        \`average_consult\` INT NOT NULL DEFAULT 12,
        \`is_in_clinic\` BOOLEAN NOT NULL DEFAULT TRUE,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `).then(() => database.execute(`
      CREATE TABLE IF NOT EXISTS \`clinic_doctor_state\` (
        \`id\` TINYINT UNSIGNED NOT NULL,
        \`initialized\` BOOLEAN NOT NULL DEFAULT FALSE,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `)).catch((error) => {
      doctorTableReady = null;
      throw error;
    });
  }
  await doctorTableReady;
  return database;
}

function toDoctor(row) {
  return {
    id: Number(row.id),
    name: row.name,
    spec: row.spec,
    days: Array.isArray(row.days) ? row.days : JSON.parse(row.days),
    hours: row.hours,
    avg: Number(row.avg),
    isInClinic: Boolean(row.isInClinic)
  };
}

async function readDoctors(database, activeOnly = false) {
  const [rows] = await database.execute(
    `SELECT \`id\`, \`name\`, \`specialty\` AS \`spec\`, \`days\`, \`hours\`,
      \`average_consult\` AS \`avg\`, \`is_in_clinic\` AS \`isInClinic\`
    FROM \`clinic_doctors\` ${activeOnly ? "WHERE `is_in_clinic` = TRUE" : ""} ORDER BY \`id\``
  );
  return rows.map(toDoctor);
}

async function seedInitialDoctors(database, initialDoctors) {
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      "INSERT IGNORE INTO `clinic_doctor_state` (`id`, `initialized`) VALUES (1, FALSE)"
    );
    const [state] = await connection.execute(
      "SELECT `initialized` FROM `clinic_doctor_state` WHERE `id` = 1 FOR UPDATE"
    );
    if (!state[0].initialized) {
      for (const initialDoctor of initialDoctors) {
        if (DEFAULT_DOCTORS.some(([id, name, spec]) =>
          Number(initialDoctor.id) === id && initialDoctor.name === name && initialDoctor.spec === spec)) continue;
        const doctor = validateDoctor(initialDoctor);
        await connection.execute(
          `INSERT IGNORE INTO \`clinic_doctors\` (\`id\`, \`name\`, \`specialty\`, \`days\`, \`hours\`, \`average_consult\`, \`is_in_clinic\`)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [initialDoctor.id, doctor.name, doctor.spec, JSON.stringify(doctor.days), doctor.hours, doctor.avg, doctor.isInClinic]
        );
      }
      await connection.execute("UPDATE `clinic_doctor_state` SET `initialized` = TRUE WHERE `id` = 1");
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function validateDoctor(doctor) {
  if (!doctor || typeof doctor !== "object" ||
      typeof doctor.name !== "string" || !doctor.name.trim() || doctor.name.trim().length > 150 ||
      typeof doctor.spec !== "string" || !doctor.spec.trim() || doctor.spec.trim().length > 150 ||
      typeof doctor.hours !== "string" || !doctor.hours.trim() || doctor.hours.trim().length > 100 ||
      !Array.isArray(doctor.days) || doctor.days.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) {
    throw new Error("Doctor details are invalid.");
  }
  return {
    name: doctor.name.trim(),
    spec: doctor.spec.trim(),
    days: [...new Set(doctor.days)],
    hours: doctor.hours.trim(),
    avg: Number.isInteger(doctor.avg) && doctor.avg >= 3 ? doctor.avg : 12,
    isInClinic: doctor.isInClinic !== false
  };
}

export async function listClinicDoctors(initialDoctors = []) {
  await requireAdmin();
  const database = await ensureDoctorTable();
  let doctors = await readDoctors(database);

  if (!doctors.length && initialDoctors.length) {
    await seedInitialDoctors(database, initialDoctors);
    doctors = await readDoctors(database);
  }

  return doctors;
}

export async function getPublicClinicDoctors() {
  const database = await ensureDoctorTable();
  return readDoctors(database, true);
}

export async function createClinicDoctor(input) {
  await requireAdmin();
  const doctor = validateDoctor(input);
  const database = await ensureDoctorTable();
  const [result] = await database.execute(
    `INSERT INTO \`clinic_doctors\` (\`name\`, \`specialty\`, \`days\`, \`hours\`, \`average_consult\`, \`is_in_clinic\`)
    VALUES (?, ?, ?, ?, ?, ?)`,
    [doctor.name, doctor.spec, JSON.stringify(doctor.days), doctor.hours, doctor.avg, doctor.isInClinic]
  );
  return { ...doctor, id: result.insertId };
}

export async function updateClinicDoctor(id, input) {
  await requireAdmin();
  if (!Number.isInteger(id) || id < 1) throw new Error("Doctor ID is invalid.");
  const doctor = validateDoctor(input);
  const database = await ensureDoctorTable();
  const [result] = await database.execute(
    `UPDATE \`clinic_doctors\` SET \`name\` = ?, \`specialty\` = ?, \`days\` = ?, \`hours\` = ?,
      \`average_consult\` = ?, \`is_in_clinic\` = ? WHERE \`id\` = ?`,
    [doctor.name, doctor.spec, JSON.stringify(doctor.days), doctor.hours, doctor.avg, doctor.isInClinic, id]
  );
  if (!result.affectedRows) {
    const [existing] = await database.execute("SELECT `id` FROM `clinic_doctors` WHERE `id` = ?", [id]);
    if (!existing.length) throw new Error("Doctor was not found.");
  }
  return { ...doctor, id: Number(id) };
}

export async function setClinicDoctorStatus(id, isInClinic) {
  await requireAdmin();
  if (!Number.isInteger(id) || id < 1 || typeof isInClinic !== "boolean") throw new Error("Doctor status is invalid.");
  const database = await ensureDoctorTable();
  const [result] = await database.execute(
    "UPDATE `clinic_doctors` SET `is_in_clinic` = ? WHERE `id` = ?",
    [isInClinic, id]
  );
  if (!result.affectedRows) {
    const [existing] = await database.execute("SELECT `id` FROM `clinic_doctors` WHERE `id` = ?", [id]);
    if (!existing.length) throw new Error("Doctor was not found.");
  }
  return { id, isInClinic };
}

export async function deleteClinicDoctor(id) {
  await requireAdmin();
  if (!Number.isInteger(id) || id < 1) throw new Error("Doctor ID is invalid.");
  const database = await ensureDoctorTable();
  const [result] = await database.execute("DELETE FROM `clinic_doctors` WHERE `id` = ?", [id]);
  if (!result.affectedRows) throw new Error("Doctor was not found.");
  return { success: true };
}
