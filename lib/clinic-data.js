export const CLINIC_STORAGE_KEY = "citycare-v1";
export const PATIENT_EXPORT_STORAGE_KEY = "citycare-patient-export-v1";
export const QUEUE_EXPORT_STORAGE_KEY = "citycare-queue-export-v1";
export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(amount) {
  const date = new Date();
  date.setDate(date.getDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function seedClinicData() {
  const date = today();
  const now = Date.now();
  return {
    patients: [
      { id: 1, name: "Ayesha Khan", age: 34, gender: "Female", phone: "0300-1112233" },
      { id: 2, name: "Imran Ali", age: 52, gender: "Male", phone: "0301-2223344" },
      { id: 3, name: "Sara Ahmed", age: 8, gender: "Female", phone: "0302-3334455" },
      { id: 4, name: "Bilal Hussain", age: 41, gender: "Male", phone: "0333-4445566" },
      { id: 5, name: "Maria Noor", age: 27, gender: "Female", phone: "0345-5556677" }
    ],
    doctors: [
      { id: 1, name: "Dr. Farah Siddiqui", spec: "General Physician", days: [1, 2, 3, 4, 5, 6], hours: "9:00–17:00", avg: 12, isInClinic: true },
      { id: 2, name: "Dr. Omar Sheikh", spec: "Pediatrician", days: [1, 3, 5], hours: "10:00–16:00", avg: 15, isInClinic: true },
      { id: 3, name: "Dr. Neha Kapoor", spec: "Dermatologist", days: [2, 4, 6], hours: "11:00–18:00", avg: 10, isInClinic: true }
    ],
    appts: [
      { id: 1, pid: 1, did: 1, date, time: "09:30", status: "checked" },
      { id: 2, pid: 2, did: 1, date, time: "10:00", status: "checked" },
      { id: 3, pid: 3, did: 2, date, time: "10:30", status: "booked" },
      { id: 4, pid: 4, did: 3, date: addDays(1), time: "11:30", status: "booked" },
      { id: 5, pid: 5, did: 1, date: addDays(-3), time: "12:00", status: "completed" },
      { id: 6, pid: 2, did: 2, date: addDays(-6), time: "10:15", status: "cancelled" },
      { id: 7, pid: 1, did: 3, date: addDays(2), time: "15:00", status: "booked" }
    ],
    queue: [
      { id: 1, tok: 1, pid: 5, did: 1, status: "done", inAt: now - 5400000, startAt: now - 5000000, endAt: now - 4300000 },
      { id: 2, tok: 2, pid: 1, did: 1, status: "serving", inAt: now - 1500000, startAt: now - 420000 },
      { id: 3, tok: 3, pid: 2, did: 1, status: "waiting", inAt: now - 900000 },
      { id: 4, tok: 4, pid: 4, did: 3, status: "waiting", inAt: now - 300000 }
    ],
    attendance: {},
    notes: [
      { t: now - 600000, m: "Token A-2 called for Ayesha Khan." },
      { t: now - 3600000, m: "Reminder sent to Bilal Hussain for tomorrow’s appointment." }
    ],
    contactMessages: [],
    ids: { p: 6, d: 4, a: 8, q: 5 }
  };
}

export function readClinicData() {
  const saved = localStorage.getItem(CLINIC_STORAGE_KEY);
  if (!saved) return null;

  const parsed = JSON.parse(saved);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Saved clinic data has an invalid format.");
  }
  const defaults = seedClinicData();
  const patients = Array.isArray(parsed.patients) ? parsed.patients : defaults.patients;
  const doctors = Array.isArray(parsed.doctors)
    ? parsed.doctors.map((doctor) => ({ ...doctor, isInClinic: doctor.isInClinic !== false }))
    : defaults.doctors;
  const appts = Array.isArray(parsed.appts) ? parsed.appts : defaults.appts;
  const queue = Array.isArray(parsed.queue) ? parsed.queue : defaults.queue;
  const nextId = (key, items) => items.reduce((next, item) => {
    const id = Number(item?.id);
    return Number.isSafeInteger(id) && id >= 0 ? Math.max(next, id + 1) : next;
  }, Number(parsed.ids?.[key]) > 0 ? Number(parsed.ids[key]) : defaults.ids[key]);
  return {
    ...defaults,
    ...parsed,
    patients,
    doctors,
    appts,
    queue,
    attendance: parsed.attendance && typeof parsed.attendance === "object" ? parsed.attendance : {},
    notes: Array.isArray(parsed.notes) ? parsed.notes : defaults.notes,
    contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
    ids: {
      ...defaults.ids,
      ...(parsed.ids || {}),
      p: nextId("p", patients),
      d: nextId("d", doctors),
      a: nextId("a", appts),
      q: nextId("q", queue)
    }
  };
}

export function writeClinicData(data) {
  localStorage.setItem(CLINIC_STORAGE_KEY, JSON.stringify(data));
}

export function readPatientExportArchive() {
  const saved = localStorage.getItem(PATIENT_EXPORT_STORAGE_KEY);
  if (!saved) return [];

  const parsed = JSON.parse(saved);
  if (!Array.isArray(parsed) || parsed.some((patient) =>
    !patient || typeof patient !== "object" || Array.isArray(patient) || patient.id == null
  )) {
    throw new Error("Saved patient export history has an invalid format.");
  }
  return parsed;
}

export function mergePatientExportArchive(archivedPatients, currentPatients) {
  const patients = new Map(archivedPatients.map((patient) => [String(patient.id), patient]));
  currentPatients.forEach((patient) => {
    const id = String(patient.id);
    if (!patients.has(id)) patients.set(id, patient);
  });
  return [...patients.values()];
}

export function writePatientExportArchive(patients) {
  localStorage.setItem(PATIENT_EXPORT_STORAGE_KEY, JSON.stringify(patients));
}

export function readQueueExportArchive() {
  const saved = localStorage.getItem(QUEUE_EXPORT_STORAGE_KEY);
  if (!saved) return [];

  const parsed = JSON.parse(saved);
  if (!Array.isArray(parsed) || parsed.some((item) =>
    !item || typeof item !== "object" || Array.isArray(item) || item.id == null
  )) {
    throw new Error("Saved queue export history has an invalid format.");
  }
  return parsed;
}

export function mergeQueueExportArchive(archivedItems, currentItems) {
  const items = new Map(archivedItems.map((item) => [String(item.id), item]));
  currentItems.forEach((item) => items.set(String(item.id), item));
  return [...items.values()];
}

export function writeQueueExportArchive(items) {
  localStorage.setItem(QUEUE_EXPORT_STORAGE_KEY, JSON.stringify(items));
}
