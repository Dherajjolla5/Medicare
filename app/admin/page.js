"use client";

import { useEffect, useState } from "react";
import { logoutAccount } from "../actions";
import {
  createClinicDoctor,
  deleteClinicDoctor,
  listClinicDoctors,
  setClinicDoctorStatus,
  updateClinicDoctor
} from "../doctor-actions";
import {
  archiveClinicPatient,
  createClinicPatient,
  listClinicAppointments,
  listClinicPatients,
  updateClinicAppointmentStatus
} from "../patient-actions";
import { listClinicContactMessages } from "../contact-actions";

const KEY = "citycare-v1";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SUGGESTIONS = ["Opening hours", "Which doctors are available?", "How do I book?", "How long is my wait?"];
const NAV = [
  ["dash", "home", "Dashboard"],
  ["patients", "users", "Patients"],
  ["doctors", "doctor", "Doctors"],
  ["appts", "calendar", "Appointments"],
  ["attendance", "attendance", "Attendance"],
  ["queue", "clock", "Queue"],
  ["notifs", "bell", "Alerts"],
  ["contacts", "contact", "Contact"]
];

const icons = {
  home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" />,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  doctor: <><path d="M6 3v5a4 4 0 0 0 8 0V3M4 3h4M12 3h4M10 12v3a5 5 0 0 0 10 0v-2" /><circle cx="20" cy="11" r="2" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18M8 14h3" /></>,
  attendance: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 3v4M16 3v4M4 9h16m-11 5 2 2 4-4" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,
  contact: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6M7 16h4" /></>,
  logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>
};

function seed() {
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
    ids: { p: 6, d: 4, a: 8, q: 5 }
  };
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(amount) {
  const date = new Date();
  date.setDate(date.getDate() + amount);
  return date.toISOString().slice(0, 10);
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDate(value) {
  return new Date(`${value}T00:00`).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
}

function Icon({ name }) {
  return <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">{icons[name]}</svg>;
}

function PatientOptions({ patients }) {
  return patients.map((patient) => <option value={patient.id} key={patient.id}>{patient.name}</option>);
}

function DoctorOptions({ doctors }) {
  const availableDoctors = doctors.filter((doctor) => doctor.isInClinic !== false);
  if (!availableDoctors.length) return <option value="" disabled>Doctors are not available in clinic</option>;
  return availableDoctors.map((doctor) => <option value={doctor.id} key={doctor.id}>{doctor.name} ({doctor.spec})</option>);
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [view, setView] = useState("dash");
  const [attendanceDate, setAttendanceDate] = useState(today());
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [formError, setFormError] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [storageError, setStorageError] = useState("");
  const [contactMessages, setContactMessages] = useState([]);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [, setClock] = useState(Date.now());

  async function logout() {
    try {
      await logoutAccount();
      window.location.assign("/login");
    } catch {
      window.alert("Could not reach the server to sign out. Please try again.");
    }
  }

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      let initialData;
      try {
        const saved = localStorage.getItem(KEY);
        const parsed = saved ? JSON.parse(saved) : null;
        initialData = parsed?.patients && parsed?.doctors ? {
          ...parsed,
          doctors: parsed.doctors.map((item) => ({ ...item, isInClinic: item.isInClinic !== false })),
          attendance: parsed.attendance || {}
        } : seed();
      } catch (error) {
        console.error("Saved clinic data could not be read:", error);
        initialData = seed();
        if (active) setStorageError("Saved clinic data could not be read. The sample data is being shown.");
      }

      try {
        const [doctors, patients, appointments] = await Promise.all([
          listClinicDoctors(initialData.doctors),
          listClinicPatients(initialData.patients),
          listClinicAppointments()
        ]);
        if (!active) return;
        setData({
          ...initialData,
          doctors,
          patients,
          appts: [...initialData.appts.filter((item) => !item.dbId), ...appointments],
          ids: {
            ...initialData.ids,
            d: Math.max(initialData.ids.d, ...doctors.map((item) => item.id + 1)),
            p: Math.max(initialData.ids.p, ...patients.map((item) => item.id + 1))
          }
        });
      } catch (error) {
        console.error("Clinic records could not be loaded:", error);
        if (!active) return;
        setData(initialData);
        setStorageError("Clinic records could not be synced with the database. Check the database connection and try again.");
      }

      try {
        const contactItems = await listClinicContactMessages();
        if (active) setContactMessages(contactItems);
      } catch (error) {
        console.error("Contact messages could not be loaded:", error);
        if (active) setStorageError("Contact messages could not be loaded. Check the database connection and try again.");
      } finally {
        if (active) setContactsLoading(false);
      }
    }
    loadDashboard();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!data) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      setStorageError("Changes could not be saved in this browser.");
    }
  }, [data]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  if (!data) return <div className="dashboard-loading">Loading clinic dashboard…</div>;

  const patient = (id) => data.patients.find((item) => item.id === id) || { name: "Unknown" };
  const doctor = (id) => data.doctors.find((item) => item.id === id) || { name: "Unknown", avg: 12 };
  const activeQueue = data.queue.filter((item) => item.status !== "done");
  const serving = data.queue.find((item) => item.status === "serving");
  const next = activeQueue.find((item) => item.status === "waiting");

  function averageConsult(doctorId) {
    const recent = data.queue.filter((item) => item.did === doctorId && item.status === "done" && item.endAt)
      .slice(-5).map((item) => (item.endAt - item.startAt) / 60000);
    const base = doctor(doctorId).avg;
    return recent.length ? Math.round((base + recent.reduce((sum, item) => sum + item, 0) / recent.length) / 2 * 10) / 10 : base;
  }

  function predict(queueItem) {
    const average = averageConsult(queueItem.did);
    const inDoctorQueue = data.queue.filter((item) => item.did === queueItem.did && item.status !== "done");
    const ahead = inDoctorQueue.filter((item) => item.id < queueItem.id);
    let wait = 0;
    ahead.forEach((item) => {
      if (item.status === "serving") wait += Math.max(2, average - (Date.now() - item.startAt) / 60000);
      else wait += average;
    });
    return Math.max(0, Math.round(wait));
  }

  function addNote(message) {
    setData((current) => ({ ...current, notes: [{ t: Date.now(), m: message }, ...current.notes].slice(0, 40) }));
  }

  function openForm(kind) {
    setFormError("");
    setModal({ kind });
  }

  function editDoctor(doctorItem) {
    setFormError("");
    setModal({ kind: "editDoctor", doctor: doctorItem });
  }

  async function setDoctorClinicStatus(id, isInClinic) {
    const selectedDoctor = data.doctors.find((item) => item.id === id);
    if (!selectedDoctor || selectedDoctor.isInClinic === isInClinic) return;
    try {
      await setClinicDoctorStatus(id, isInClinic);
      const status = isInClinic ? "in clinic" : "off clinic";
      setData((current) => ({
        ...current,
        doctors: current.doctors.map((item) => item.id === id ? { ...item, isInClinic } : item),
        notes: [{ t: Date.now(), m: `${selectedDoctor.name} marked ${status}.` }, ...current.notes].slice(0, 40)
      }));
      setStorageError("");
    } catch (error) {
      console.error("Doctor clinic status could not be saved:", error);
      setStorageError("Doctor status could not be saved to the website. Please try again.");
    }
  }

  function addToQueue(pid, did, appointmentId) {
    setData((current) => {
      const token = Math.max(0, ...current.queue.map((item) => item.tok)) + 1;
      const queueItem = { id: current.ids.q, tok: token, pid, did, aid: appointmentId, status: "waiting", inAt: Date.now() };
      return {
        ...current,
        ids: { ...current.ids, q: current.ids.q + 1 },
        queue: [...current.queue, queueItem],
        notes: [{ t: Date.now(), m: `${patient(pid).name} joined the queue as token A-${token}.` }, ...current.notes].slice(0, 40)
      };
    });
  }

  async function saveModal(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const now = Date.now();

    if (modal.kind === "patient") {
      if (values.did && !data.doctors.some((item) => item.id === Number(values.did) && item.isInClinic !== false)) {
        setFormError("Doctors are not available in clinic.");
        return;
      }
      let newPatient;
      try {
        newPatient = await createClinicPatient({
          name: values.name,
          age: values.age,
          gender: values.gender,
          phone: values.phone,
          did: values.did || null
        });
      } catch (error) {
        console.error("Patient could not be saved to the database:", error);
        setFormError("Patient could not be saved to the database. Please check the database connection and try again.");
        return;
      }
      setData((current) => ({
        ...current,
        ids: { ...current.ids, p: Math.max(current.ids.p, newPatient.id + 1) },
        patients: [...current.patients, newPatient],
        notes: [{ t: now, m: `New patient registered: ${values.name.trim()}.` }, ...current.notes].slice(0, 40)
      }));
    } else if (modal.kind === "doctor" || modal.kind === "editDoctor") {
      const days = values.days.split(",").map((day) => DAYS.findIndex((item) => item.toLowerCase() === day.trim().slice(0, 3).toLowerCase())).filter((day) => day >= 0);
      if (modal.kind === "editDoctor") {
        const id = modal.doctor.id;
        const updatedDoctor = { ...modal.doctor, name: values.name.trim(), spec: values.spec.trim(), days, hours: values.hours.trim() };
        try {
          await updateClinicDoctor(id, updatedDoctor);
        } catch (error) {
          console.error("Doctor details could not be updated:", error);
          setFormError("Doctor details could not be saved to the website. Please try again.");
          return;
        }
        setData((current) => ({
          ...current,
          doctors: current.doctors.map((item) => item.id === id ? updatedDoctor : item),
          notes: [{ t: now, m: `${values.name.trim()} details updated.` }, ...current.notes].slice(0, 40)
        }));
      } else {
        let newDoctor;
        try {
          newDoctor = await createClinicDoctor({ name: values.name.trim(), spec: values.spec.trim(), days, hours: values.hours.trim(), avg: 12, isInClinic: true });
        } catch (error) {
          console.error("Doctor could not be added:", error);
          setFormError("Doctor could not be added to the website. Please try again.");
          return;
        }
        setData((current) => ({
          ...current,
          ids: { ...current.ids, d: Math.max(current.ids.d, newDoctor.id + 1) },
          doctors: [...current.doctors, newDoctor],
          notes: [{ t: now, m: `${values.name.trim()} added to the doctor list.` }, ...current.notes].slice(0, 40)
        }));
      }
    } else if (modal.kind === "appointment") {
      const doctorItem = data.doctors.find((item) => item.id === Number(values.did));
      if (!doctorItem || doctorItem.isInClinic === false) {
        setFormError("Doctors are not available in clinic.");
        return;
      }
      const day = new Date(`${values.date}T00:00`).getDay();
      if (!doctorItem.days?.includes(day)) {
        setFormError(`${doctorItem.name} does not work on ${DAYS[day]}. Pick another date.`);
        return;
      }
      const id = data.ids.a;
      setData((current) => ({
        ...current,
        ids: { ...current.ids, a: current.ids.a + 1 },
        appts: [...current.appts, { id, pid: Number(values.pid), did: Number(values.did), date: values.date, time: values.time, status: "booked" }],
        notes: [{ t: now, m: `Appointment booked: ${patient(Number(values.pid)).name} with ${doctorItem.name} on ${formatDate(values.date)} at ${values.time}. Confirmation sent.` }, ...current.notes].slice(0, 40)
      }));
    } else if (modal.kind === "walkin") {
      const pid = Number(values.pid);
      const did = Number(values.did);
      if (!data.doctors.some((item) => item.id === did && item.isInClinic !== false)) {
        setFormError("Doctors are not available in clinic.");
        return;
      }
      addToQueue(pid, did);
    }
    setModal(null);
  }

  async function removePatient(id) {
    if (!window.confirm("Remove this patient from the active list? Their database record will be kept.")) return;
    try {
      await archiveClinicPatient(id);
    } catch (error) {
      console.error("Patient could not be archived in the database:", error);
      setStorageError("Patient could not be removed from the list. The database record was not changed.");
      return;
    }
    setData((current) => ({
      ...current,
      patients: current.patients.filter((item) => item.id !== id),
      appts: current.appts.filter((item) => item.pid !== id),
      queue: current.queue.filter((item) => item.pid !== id)
    }));
    setStorageError("");
  }

  async function removeDoctor(id) {
    if (!window.confirm("Remove this doctor?")) return;
    try {
      await deleteClinicDoctor(id);
      setData((current) => ({ ...current, doctors: current.doctors.filter((item) => item.id !== id) }));
      setStorageError("");
    } catch (error) {
      console.error("Doctor could not be removed:", error);
      setStorageError("Doctor could not be removed from the website. Please try again.");
    }
  }

  async function checkIn(appointment, returnToDoctors = false) {
    if (doctor(appointment.did).isInClinic === false) {
      window.alert("Doctors are not available in clinic.");
      return;
    }
    if (data.queue.some((item) => item.aid === appointment.id && item.status !== "done")) {
      setView(returnToDoctors ? "doctors" : "queue");
      return;
    }
    if (appointment.dbId) {
      try {
        await updateClinicAppointmentStatus(appointment.dbId, "checked");
      } catch (error) {
        console.error("Appointment check-in could not be saved:", error);
        setStorageError("Appointment check-in could not be saved to the database.");
        return;
      }
    }
    setData((current) => ({
      ...current,
      appts: current.appts.map((item) => item.id === appointment.id ? { ...item, status: "checked" } : item)
    }));
    addToQueue(appointment.pid, appointment.did, appointment.id);
    setView(returnToDoctors ? "doctors" : "queue");
  }

  function callPatient(item) {
    if (doctor(item.did).isInClinic === false) {
      window.alert("Doctors are not available in clinic.");
      return;
    }
    if (data.queue.some((queued) => queued.did === item.did && queued.status === "serving")) {
      window.alert(`${doctor(item.did).name} is still with a patient. Finish that consultation first.`);
      return;
    }
    setData((current) => ({
      ...current,
      queue: current.queue.map((queued) => queued.id === item.id ? { ...queued, status: "serving", startAt: Date.now() } : queued),
      notes: [{ t: Date.now(), m: `Token A-${item.tok} called for ${patient(item.pid).name}.` }, ...current.notes].slice(0, 40)
    }));
  }

  async function finishConsultation(item) {
    const ended = Date.now();
    const appointment = data.appts.find((entry) => entry.id === item.aid);
    if (appointment?.dbId) {
      try {
        await updateClinicAppointmentStatus(appointment.dbId, "completed");
      } catch (error) {
        console.error("Appointment completion could not be saved:", error);
        setStorageError("Appointment completion could not be saved to the database.");
        return;
      }
    }
    setData((current) => ({
      ...current,
      queue: current.queue.map((queued) => queued.id === item.id ? { ...queued, status: "done", endAt: ended } : queued),
      appts: current.appts.map((appointment) => appointment.id === item.aid ? { ...appointment, status: "completed" } : appointment),
      notes: [{ t: ended, m: `Consultation finished for ${patient(item.pid).name}.` }, ...current.notes].slice(0, 40)
    }));
    setView("notifs");
  }

  async function cancelAppointment(id) {
    const appointment = data.appts.find((item) => item.id === id);
    if (appointment?.dbId) {
      try {
        await updateClinicAppointmentStatus(appointment.dbId, "cancelled");
      } catch (error) {
        console.error("Appointment cancellation could not be saved:", error);
        setStorageError("Appointment cancellation could not be saved to the database.");
        return;
      }
    }
    setData((current) => ({
      ...current,
      appts: current.appts.map((item) => item.id === id ? { ...item, status: "cancelled" } : item),
      notes: [{ t: Date.now(), m: `Appointment cancelled for ${patient(appointment.pid).name}.` }, ...current.notes].slice(0, 40)
    }));
  }

  function sendReminders() {
    const appointments = data.appts.filter((item) => item.date === addDays(1) && item.status === "booked");
    const newNotes = appointments.length
      ? appointments.map((item) => ({ t: Date.now(), m: `Reminder sent to ${patient(item.pid).name} for tomorrow at ${item.time}.` }))
      : [{ t: Date.now(), m: "No appointments tomorrow, so no reminders were needed." }];
    setData((current) => ({ ...current, notes: [...newNotes, ...current.notes].slice(0, 40) }));
  }

  function markAttendance(doctorId, status) {
    setData((current) => {
      const attendance = { ...(current.attendance || {}) };
      const dayRecords = { ...(attendance[attendanceDate] || {}) };
      if (status === "unmarked") delete dayRecords[doctorId];
      else dayRecords[doctorId] = status;
      attendance[attendanceDate] = dayRecords;
      const message = status === "unmarked" ? "attendance cleared" : `marked ${status}`;
      return {
        ...current,
        attendance,
        notes: [{ t: Date.now(), m: `${doctor(doctorId).name} ${message} for ${formatDate(attendanceDate)}.` }, ...current.notes].slice(0, 40)
      };
    });
  }

  function historyFor(id) {
    setModal({ kind: "history", patientId: id });
  }

  function reply(text) {
    const message = text.toLowerCase();
    const has = (...words) => words.some((word) => message.includes(word));
    if (has("hour", "open", "close", "timing")) return "City-Care is open Monday to Saturday, 9:00 to 18:00. We are closed on Sundays.";
    if (has("wait", "queue", "token", "turn")) {
      const item = activeQueue.find((queued) => message.includes(patient(queued.pid).name.toLowerCase().split(" ")[0]) || message.includes(`a-${queued.tok}`));
      if (item) return item.status === "serving" ? `${patient(item.pid).name}, you are in consultation now.` : `${patient(item.pid).name} (token A-${item.tok}): estimated wait is about ${predict(item)} minutes.`;
      return `${activeQueue.length} patient${activeQueue.length === 1 ? " is" : "s are"} in the queue right now. Include your first name or token number and I will estimate your wait.`;
    }
    if (has("doctor", "specialist", "available", "who")) return data.doctors.map((item) => `${item.name}, ${item.spec}: ${item.days.map((day) => DAYS[day]).join(", ")} (${item.hours})`).join("\n");
    if (has("book", "appointment", "schedule")) return "To book: use the Appointments page. Choose your doctor, a date they work on, and a time.";
    if (has("cancel", "resched")) return "You can cancel a booked appointment from the Appointments page, or ask the front desk.";
    if (has("fee", "price", "cost")) return "Consultation fees depend on the doctor. The front desk can share the current fee list.";
    if (has("where", "location", "address")) return "We are a neighbourhood clinic in Karachi. The front desk can share directions and parking details.";
    if (has("emergency", "urgent", "chest pain", "bleeding")) return "This sounds urgent. Please call your local emergency number or go to the nearest emergency room now.";
    if (has("hello", "hi", "hey", "salam")) return "Hello! I can help with opening hours, doctors, booking and your queue wait.";
    return "I’m not sure about that one. I can help with opening hours, doctors, booking, cancellations and queue waits.";
  }

  function sendChat(text = chatText) {
    const question = text.trim();
    if (!question) return;
    setMessages((current) => [...current, { role: "u", text: question }]);
    setChatText("");
    window.setTimeout(() => setMessages((current) => [...current, { role: "b", text: reply(question) }]), 250);
  }

  const todayAppointments = data.appts.filter((item) => item.date === today());
  const visiblePatients = data.patients.filter((item) => `${item.name}${item.phone}`.toLowerCase().includes(search.toLowerCase()));
  const sortedAppointments = [...data.appts].sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  const shownAppointments = sortedAppointments.filter((item) => {
    if (filter === "upcoming") return item.date >= today() && ["booked", "checked"].includes(item.status);
    return filter === "all" || item.status === filter;
  });
  const activeModal = modal?.kind;

  return (
    <div className="app">
      <aside>
        <div className="logo"><img src="/Images/Citymedicare.png" alt="City-Care Medical Clinic" /></div>
        <nav>
          {NAV.map(([id, iconName, label]) => (
            <button type="button" key={id} className={view === id ? "on" : ""} aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>
              <Icon name={iconName} /><span className="t">{label}</span>
              {id === "queue" && activeQueue.length > 0 && <span className="badge">{activeQueue.length}</span>}
            </button>
          ))}
          <button type="button" className="logout-option" onClick={logout}>
            <Icon name="logout" /><span className="t">Logout</span>
          </button>
        </nav>
        <div className="side-foot">Lincoln University College<br />Project by Dheraj Kirshan</div>
      </aside>

      <main>
        {storageError && <p className="storage-error" role="status">{storageError}</p>}
        {view === "dash" && (
          <>
            <div className="top"><div><h1>Good day, clinic team</h1><p>{new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p></div><button className="btn" onClick={() => openForm("appointment")}>+ Book appointment</button></div>
            <div className="card now"><div className="tok">{serving ? `A-${serving.tok}` : "—"}</div><div><p>Now serving</p><h2>{serving ? patient(serving.pid).name : "No one in consultation"}</h2><p>{serving ? doctor(serving.did).name : "Call the next patient from the queue"}</p></div><div className="nx"><p>Next in line</p><h2>{next ? `A-${next.tok} · ${patient(next.pid).name}` : "Queue is clear"}</h2></div></div>
            <div className="grid g4">
              <div className="card stat"><div className="num">{data.patients.length}</div><span>Registered patients</span></div>
              <div className="card stat"><div className="num">{todayAppointments.length}</div><span>Appointments today</span></div>
              <div className="card stat"><div className="num">{activeQueue.length}</div><span>In queue now</span></div>
              <div className="card stat"><div className="num">{activeQueue.filter((item) => item.status === "waiting").length ? Math.round(activeQueue.filter((item) => item.status === "waiting").reduce((sum, item) => sum + predict(item), 0) / activeQueue.filter((item) => item.status === "waiting").length) : 0}<small className="unit"> min</small></div><span>Average predicted wait</span></div>
            </div>
            <div className="grid g2 dashboard-panels">
              <div className="card"><h3>Appointments, next 7 days</h3><div className="bars">
                {Array.from({ length: 7 }, (_, index) => {
                  const date = addDays(index);
                  const count = data.appts.filter((item) => item.date === date && item.status !== "cancelled").length;
                  const max = Math.max(1, ...Array.from({ length: 7 }, (_, offset) => data.appts.filter((item) => item.date === addDays(offset) && item.status !== "cancelled").length));
                  return <div className={index === 0 ? "t" : ""} key={date}><b style={{ height: `${count / max * 100}%` }}>{count}</b>{index === 0 ? "Today" : DAYS[new Date(`${date}T00:00`).getDay()]}</div>;
                })}
              </div></div>
              <div className="card"><h3>Doctors on duty today</h3>
                {data.doctors.filter((item) => item.isInClinic !== false && item.days.includes(new Date().getDay())).map((item) => <div className="row doctor-row" key={item.id}><div><b>{item.name}</b><div className="mute">{item.spec} · {item.hours}</div></div></div>)}
                {!data.doctors.some((item) => item.isInClinic !== false) && <div className="empty">Doctors are not available in clinic.</div>}
                {data.doctors.some((item) => item.isInClinic !== false) && !data.doctors.some((item) => item.isInClinic !== false && item.days.includes(new Date().getDay())) && <div className="empty">No doctors scheduled today.</div>}
              </div>
            </div>
          </>
        )}

        {view === "patients" && (
          <>
            <div className="top"><div><h1>Patients</h1><p>{data.patients.length} registered</p></div><button className="btn" onClick={() => openForm("patient")}>+ Register patient</button></div>
            <div className="tools"><input placeholder="Search name or phone…" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search patients" /></div>
            <div className="card wrap"><table><thead><tr><th>Patient</th><th>Age</th><th>Gender</th><th>Phone</th><th /></tr></thead><tbody>
              {visiblePatients.map((item) => <tr key={item.id}><td><b>{item.name}</b></td><td>{item.age}</td><td>{item.gender}</td><td>{item.phone}</td><td className="row-actions"><button className="btn sm ghost" onClick={() => historyFor(item.id)}>History</button>{" "}<button className="btn sm bad" onClick={() => removePatient(item.id)}>Remove</button></td></tr>)}
              {!visiblePatients.length && <tr><td colSpan="5" className="empty">No patients match. Register a new patient to get started.</td></tr>}
            </tbody></table></div>
          </>
        )}

        {view === "doctors" && (
          <>
            <div className="top"><div><h1>Doctors and schedules</h1><p>Weekly availability for each doctor</p></div><button className="btn" onClick={() => openForm("doctor")}>+ Add doctor</button></div>
            <div className="grid gc">{data.doctors.map((item) => <div className="card" key={item.id}>
              <div className="row"><div><h3 className="doctor-name">{item.name}</h3><div className="mute">{item.spec}</div></div></div>
              <p className="mute">{item.isInClinic === false ? "Off clinic" : "In clinic"}</p>
              <p className="mute doctor-caption">Works on</p>{DAYS.map((day, index) => <span className={`chip ${item.days.includes(index) ? "" : "off"}`} key={day}>{day}</span>)}
              <p className="mute doctor-hours">Hours {item.hours}</p>
              <h4>Today’s appointments</h4>
              {data.appts.filter((appointment) => appointment.did === item.id && appointment.date === today() && appointment.status === "booked").map((appointment) => (
                <div className="note" key={appointment.id}>
                  <span className="dot" />
                  <div><b>{patient(appointment.pid).name}</b><div className="mute">{appointment.time}</div></div>
                  <button className="btn sm" onClick={() => checkIn(appointment, true)}>Check in</button>
                </div>
              ))}
              {activeQueue.filter((queued) => queued.did === item.id).map((queued) => (
                <div className="note" key={queued.id}>
                  <span className="dot" />
                  <div><b>{patient(queued.pid).name}</b><div className="mute">{queued.status === "serving" ? "In consultation" : "Waiting"} · A-{queued.tok}</div></div>
                  {queued.status === "waiting"
                    ? <button className="btn sm" onClick={() => callPatient(queued)}>Check in</button>
                    : <button className="btn sm" onClick={() => finishConsultation(queued)}>Done</button>}
                </div>
              ))}
              {!data.appts.some((appointment) => appointment.did === item.id && appointment.date === today() && appointment.status === "booked") &&
                !activeQueue.some((queued) => queued.did === item.id) && <p className="empty">No patients to check in today.</p>}
              <div className="row">
                <button className={`btn sm${item.isInClinic !== false ? "" : " ghost"}`} onClick={() => setDoctorClinicStatus(item.id, true)} disabled={item.isInClinic !== false}>In clinic</button>
                <button className={`btn sm${item.isInClinic === false ? "" : " ghost"}`} onClick={() => setDoctorClinicStatus(item.id, false)} disabled={item.isInClinic === false}>Off clinic</button>
                <button className="btn sm ghost" onClick={() => editDoctor(item)}>Edit</button>
                <button className="btn sm bad" onClick={() => removeDoctor(item.id)}>Remove</button>
              </div>
            </div>)}</div>
          </>
        )}

        {view === "appts" && (
          <>
            <div className="top"><div><h1>Appointments</h1><p>Booking and full appointment history</p></div><button className="btn" onClick={() => openForm("appointment")}>+ Book appointment</button></div>
            <div className="tools">{[["all", "All"], ["upcoming", "Upcoming"], ["completed", "Completed"], ["cancelled", "Cancelled"]].map(([id, label]) => <button key={id} className={`tab ${filter === id ? "on" : ""}`} onClick={() => setFilter(id)}>{label}</button>)}</div>
            <div className="card wrap"><table><thead><tr><th>When</th><th>Patient</th><th>Doctor</th><th>Status</th><th /></tr></thead><tbody>
              {shownAppointments.map((item) => <tr key={item.id}><td><b>{formatDate(item.date)}</b><div className="mute">{item.time}</div></td><td>{patient(item.pid).name}</td><td>{doctor(item.did).name}<div className="mute">{doctor(item.did).spec}</div></td><td><span className={`pill ${item.status}`}>{item.status === "checked" ? "Checked in" : `${item.status[0].toUpperCase()}${item.status.slice(1)}`}</span></td><td className="row-actions">{item.status === "booked" && <><button className="btn sm" onClick={() => checkIn(item)}>Check in</button>{" "}<button className="btn sm bad" onClick={() => cancelAppointment(item.id)}>Cancel</button></>}</td></tr>)}
              {!shownAppointments.length && <tr><td colSpan="5" className="empty">Nothing here yet. Book an appointment to see it listed.</td></tr>}
            </tbody></table></div>
          </>
        )}

        {view === "attendance" && (() => {
          const records = data.attendance?.[attendanceDate] || {};
          const weekday = new Date(`${attendanceDate}T00:00`).getDay();
          const present = data.doctors.filter((item) => records[item.id] === "present").length;
          const absent = data.doctors.filter((item) => records[item.id] === "absent").length;
          return (
            <>
              <div className="top"><div><h1>Attendance</h1><p>Track daily doctor attendance</p></div></div>
              <div className="tools attendance-date"><label htmlFor="attendance-date">Date</label><input id="attendance-date" type="date" value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value || today())} /></div>
              <div className="grid g4 attendance-summary">
                <div className="card stat"><div className="num">{present}</div><span>Present</span></div>
                <div className="card stat"><div className="num">{absent}</div><span>Absent</span></div>
                <div className="card stat"><div className="num">{Math.max(0, data.doctors.length - present - absent)}</div><span>Not marked</span></div>
              </div>
              <div className="card wrap attendance-list"><table><thead><tr><th>Doctor</th><th>Schedule</th><th>Attendance</th><th /></tr></thead><tbody>
                {data.doctors.map((item) => {
                  const status = records[item.id] || "unmarked";
                  return <tr key={item.id}>
                    <td><b>{item.name}</b><div className="mute">{item.spec}</div></td>
                    <td><span className={`chip ${item.days.includes(weekday) ? "" : "off"}`}>{item.days.includes(weekday) ? "Scheduled" : "Not scheduled"}</span><div className="mute">{item.hours}</div></td>
                    <td><span className={`pill attendance-${status}`}>{status === "unmarked" ? "Not marked" : `${status[0].toUpperCase()}${status.slice(1)}`}</span></td>
                    <td className="row-actions"><button className="btn sm" onClick={() => markAttendance(item.id, "present")}>Present</button>{" "}<button className="btn sm ghost" onClick={() => markAttendance(item.id, "absent")}>Absent</button>{status !== "unmarked" && <>{" "}<button className="btn sm ghost" onClick={() => markAttendance(item.id, "unmarked")}>Clear</button></>}</td>
                  </tr>;
                })}
                {!data.doctors.length && <tr><td colSpan="4" className="empty">Add a doctor to start tracking attendance.</td></tr>}
              </tbody></table></div>
            </>
          );
        })()}

        {view === "queue" && (
          <>
            <div className="top"><div><h1>Live queue</h1><p>{activeQueue.length} waiting or in consultation · {data.queue.filter((item) => item.status === "done").length} seen today</p></div><button className="btn" onClick={() => openForm("walkin")}>+ Check in patient</button></div>
            <div className="card">{activeQueue.map((item) => <div className="qitem" key={item.id}><div className="qtok">A-{item.tok}</div><div className="queue-person"><b>{patient(item.pid).name}</b><div className="mute">{doctor(item.did).name} · arrived {formatTime(item.inAt)}</div></div>
              {item.status === "waiting" ? <><div className="queue-wait"><div className="eta">~{predict(item)} min</div><div className="mute">predicted wait</div></div><button className="btn sm" onClick={() => callPatient(item)}>Check in</button></> : <><span className="pill serving">In consultation</span><button className="btn sm" onClick={() => finishConsultation(item)}>Done</button></>}
            </div>)}{!activeQueue.length && <div className="empty">The queue is empty. Check in an appointment or a patient.</div>}</div>
            <p className="mute queue-note">Wait times come from the number of patients ahead, multiplied by each doctor’s blended average consult time (base time plus the last 5 real consults).</p>
          </>
        )}

        {view === "contacts" && (
          <>
            <div className="top"><div><h1>Contact messages</h1><p>{contactMessages.length} messages received from the website contact form</p></div></div>
            <div className="card wrap"><table><thead><tr><th>Received</th><th>Name</th><th>Email</th><th>Message</th></tr></thead><tbody>
              {contactMessages.map((item) => <tr key={item.id}>
                <td>{new Date(`${item.createdAt.replace(" ", "T")}Z`).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td>
                <td><b>{item.name}</b></td>
                <td><a href={`mailto:${encodeURIComponent(item.email)}`}>{item.email}</a></td>
                <td style={{ whiteSpace: "pre-wrap", minWidth: "240px" }}>{item.message}</td>
              </tr>)}
              {!contactsLoading && !contactMessages.length && <tr><td colSpan="4" className="empty">No contact messages have been received yet.</td></tr>}
              {contactsLoading && <tr><td colSpan="4" className="empty">Loading contact messages…</td></tr>}
            </tbody></table></div>
          </>
        )}

        {view === "notifs" && (
          <>
            <div className="top"><div><h1>Notifications</h1><p>Recent clinic activity and patient alerts</p></div><button className="btn ghost" onClick={sendReminders}>Send reminders for tomorrow</button></div>
            <div className="card">{data.notes.map((item, index) => <div className="note" key={`${item.t}-${index}`}><span className="dot" /><div>{item.m}<div className="mute">{new Date(item.t).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div></div></div>)}
              {!data.notes.length && <div className="empty">No notifications yet.</div>}
            </div>
          </>
        )}
      </main>

      {modal && <div className="dialog-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
        <dialog open>
          {activeModal === "history" ? <>
            <h3>{patient(modal.patientId).name} · history</h3>
            {data.appts.filter((item) => item.pid === modal.patientId).sort((a, b) => b.date.localeCompare(a.date)).map((item) => <div className="note" key={item.id}><span className="dot" /><div><b>{formatDate(item.date)} {item.time}</b> with {doctor(item.did).name}<div><span className={`pill ${item.status}`}>{item.status}</span></div></div></div>)}
            {!data.appts.some((item) => item.pid === modal.patientId) && <div className="empty">No visits recorded yet.</div>}
            <div className="acts"><button className="btn" onClick={() => setModal(null)}>Close</button></div>
          </> : <>
            <form onSubmit={saveModal}>
              <h3>{activeModal === "patient" ? "Register patient" : activeModal === "doctor" ? "Add doctor" : activeModal === "editDoctor" ? "Edit doctor" : activeModal === "appointment" ? "Book appointment" : "Check in patient"}</h3>
              {activeModal === "patient" && <>
                <label htmlFor="f-name">Full name</label><input id="f-name" name="name" required />
                <label htmlFor="f-age">Age</label><input id="f-age" name="age" type="number" min="0" required />
                <label htmlFor="f-gender">Gender</label><select id="f-gender" name="gender"><option>Female</option><option>Male</option><option>Other</option></select>
                <label htmlFor="f-phone">Phone</label><input id="f-phone" name="phone" required />
                <label htmlFor="f-did">Doctor</label><select id="f-did" name="did" defaultValue="" required={data.doctors.length > 0}>
                  <option value="" disabled>{data.doctors.length ? "Select a doctor" : "No doctors available"}</option>
                  <DoctorOptions doctors={data.doctors} />
                </select>
              </>}
              {(activeModal === "doctor" || activeModal === "editDoctor") && <>
                <label htmlFor="f-name">Name</label><input id="f-name" name="name" placeholder="Dr. Aisha Rahman" defaultValue={modal.doctor?.name || ""} required />
                <label htmlFor="f-spec">Specialty</label><input id="f-spec" name="spec" defaultValue={modal.doctor?.spec || ""} required />
                <label htmlFor="f-days">Working days</label><input id="f-days" name="days" defaultValue={modal.doctor ? modal.doctor.days.map((day) => DAYS[day]).join(",") : "Mon,Tue,Wed,Thu,Fri"} required />
                <label htmlFor="f-hours">Hours</label><input id="f-hours" name="hours" defaultValue={modal.doctor?.hours || "9:00–17:00"} required />
              </>}
              {(activeModal === "appointment" || activeModal === "walkin") && <>
                <label htmlFor="f-pid">Patient</label><select id="f-pid" name="pid" required><PatientOptions patients={data.patients} /></select>
                <label htmlFor="f-did">Doctor</label><select id="f-did" name="did" required><DoctorOptions doctors={data.doctors} /></select>
                {activeModal === "appointment" && <><label htmlFor="f-date">Date</label><input id="f-date" name="date" type="date" min={today()} defaultValue={today()} required /><label htmlFor="f-time">Time</label><input id="f-time" name="time" type="time" defaultValue="10:00" required /></>}
              </>}
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="acts"><button type="button" className="btn ghost" onClick={() => setModal(null)}>Cancel</button><button className="btn">{activeModal === "walkin" ? "Check in" : "Save"}</button></div>
            </form>
          </>}
        </dialog>
      </div>}

      <button id="fab" aria-label="Open clinic assistant" onClick={() => {
        setChatOpen((open) => !open);
        if (!messages.length) setMessages([{ role: "b", text: "Hi, I’m the City-Care assistant. How can I help?" }]);
      }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2 1-4A7.5 7.5 0 1 1 20 11.5Z" /><path d="M8 11h.01M12 11h.01M16 11h.01" /></svg></button>
      <section id="chat" className={chatOpen ? "open" : ""} aria-label="Clinic assistant">
        <div className="ch">Care Assistant<small>Ask about doctors, hours, bookings or your wait</small></div>
        <div id="msgs">{messages.map((item, index) => <div className={`m ${item.role}`} key={`${index}-${item.role}`}>{item.text}</div>)}</div>
        <div className="sug">{messages.length <= 1 && SUGGESTIONS.map((item) => <button key={item} onClick={() => sendChat(item)}>{item}</button>)}</div>
        <form className="cin" onSubmit={(event) => { event.preventDefault(); sendChat(); }}>
          <input value={chatText} onChange={(event) => setChatText(event.target.value)} placeholder="Type your question…" aria-label="Message" />
          <button className="btn">Send</button>
        </form>
      </section>
    </div>
  );
}
