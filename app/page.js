"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CLINIC_STORAGE_KEY,
  readClinicData,
  seedClinicData,
  writeClinicData
} from "../lib/clinic-data";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const slides = [
  {
    title: "Caring for your family, close to home",
    copy: "City-Care is your neighbourhood clinic with friendly doctors and shorter waits.",
    action: "Book an appointment",
    href: "#contact",
    icon: "medical"
  },
  {
    title: "Know your wait before you arrive",
    copy: "Our smart queue estimates your waiting time, so you spend less time in the waiting room.",
    action: "See how it works",
    href: "#services",
    icon: "clock"
  },
  {
    title: "Experienced doctors, gentle care",
    copy: "Meet our clinic team and find the care that is right for you.",
    action: "Meet our doctors",
    href: "#doctors",
    icon: "doctor"
  }
];

const services = [
  ["medical", "General checkups", "Routine exams, fever, flu and ongoing health management."],
  ["calendar", "Online appointments", "Book a time that suits you and get a reminder the day before."],
  ["clock", "Smart queue", "See your token and an estimated waiting time before you arrive."],
  ["shield", "Clinic assistance", "Get quick answers about hours, doctors and bookings at any time."],
  ["users", "Child care", "Gentle pediatric consultations and vaccination guidance."],
  ["skin", "Skin care", "Treatment for acne, allergies, rashes and other skin concerns."]
];

const chatSuggestions = ["Opening hours", "Available doctors", "Book an appointment", "Clinic location"];

const iconPaths = {
  medical: <><path d="M6 3v5a4 4 0 0 0 8 0V3M4 3h4M12 3h4M10 12v3a5 5 0 0 0 10 0v-2" /><circle cx="20" cy="11" r="2" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18M8 14h3" /></>,
  clock: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6M12 2v3" /></>,
  shield: <><path d="M12 3 4 7v5c0 5 3.4 8 8 9 4.6-1 8-4 8-9V7l-8-4Z" /><path d="m9 12 2 2 4-4" /></>,
  users: <><circle cx="9" cy="8" r="4" /><path d="M2 21v-2a7 7 0 0 1 14 0v2M19 8v6M16 11h6" /></>,
  skin: <><path d="M12 3a9 9 0 1 0 9 9c0-1.1-.9-2-2-2h-2a2 2 0 0 1-2-2V6a3 3 0 0 0-3-3Z" /><circle cx="7.5" cy="10" r="1" /><circle cx="10" cy="6.5" r="1" /><circle cx="15" cy="7" r="1" /></>,
  doctor: <><path d="M4 20a8 8 0 0 1 16 0M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z" /><path d="m9 13 3 3 3-3" /></>,
  pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  phone: <path d="M5 3h4l2 5-3 2a16 16 0 0 0 6 6l2-3 5 2v4c0 1-1 2-2 2C10 20 4 14 3 5c0-1 1-2 2-2Z" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />
};

function Icon({ name, className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      {iconPaths[name]}
    </svg>
  );
}

function doctorInitials(name) {
  const initials = name.replace(/^Dr\.?\s*/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("");
  return initials.toUpperCase() || "DR";
}

function doctorDays(days) {
  return days.map((day) => DAYS[day]).filter(Boolean).join(", ");
}

function dateInputMin() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function doctorTimeRange(hours) {
  const match = hours?.match(/(\d{1,2}:\d{2})\s*(?:to|–|-)\s*(\d{1,2}:\d{2})/i);
  if (!match) return null;
  const toMinutes = (value) => {
    const [hour, minute] = value.split(":").map(Number);
    return hour * 60 + minute;
  };
  const start = toMinutes(match[1]);
  const end = toMinutes(match[2]);
  return end > start ? { start, end } : null;
}

function formatAppointmentTime(minutes) {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const period = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${period}`;
}

function readSavedDoctors() {
  try {
    const data = readClinicData();
    return data ? data.doctors.filter((doctor) => doctor.isInClinic !== false) : [];
  } catch (error) {
    console.error("Saved clinic doctors could not be read:", error);
    return [];
  }
}

export default function HomePage() {
  const [doctors, setDoctors] = useState([]);
  const [doctorsError, setDoctorsError] = useState(false);
  const [slide, setSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [messageSent, setMessageSent] = useState(false);
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [appointmentSubmitting, setAppointmentSubmitting] = useState(false);
  const [appointmentError, setAppointmentError] = useState("");
  const [appointmentDoctorId, setAppointmentDoctorId] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [bookedAppointment, setBookedAppointment] = useState(null);
  const touchStart = useRef(0);
  const appointmentDoctor = doctors.find((doctor) => doctor.id === Number(appointmentDoctorId));
  const appointmentHours = doctorTimeRange(appointmentDoctor?.hours);
  const appointmentSlots = appointmentHours
    ? Array.from(
      { length: Math.ceil((appointmentHours.end - appointmentHours.start) / 30) },
      (_, index) => appointmentHours.start + index * 30
    ).filter((time) => time < appointmentHours.end)
    : [];
  const calendarStartDay = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay();
  const calendarDayCount = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
  const calendarDateCells = [
    ...Array.from({ length: calendarStartDay }, (_, index) => ({ key: `blank-${index}` })),
    ...Array.from({ length: calendarDayCount }, (_, index) => {
      const date = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), index + 1);
      return { key: dateKey(date), date, day: index + 1 };
    })
  ];
  const calendarCells = [
    ...calendarDateCells,
    ...Array.from({ length: (7 - calendarDateCells.length % 7) % 7 }, (_, index) => ({ key: `trailing-${index}` }))
  ];
  const earliestMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const canGoToPreviousMonth = calendarMonth > earliestMonth;
  const selectedAppointmentDate = appointmentDate
    ? new Date(`${appointmentDate}T00:00:00`)
    : null;

  useEffect(() => {
    if (!doctors.length || doctors.some((doctor) => doctor.id === Number(appointmentDoctorId))) return;
    setAppointmentDoctorId(String(doctors[0].id));
    setAppointmentDate("");
    setAppointmentTime("");
  }, [doctors, appointmentDoctorId]);

  function chooseAppointmentDate(value) {
    const weekday = new Date(`${value}T00:00:00`).getDay();
    if (appointmentDoctor && !appointmentDoctor.days.includes(weekday)) {
      setAppointmentError(`${appointmentDoctor.name} is not available on this day. Please choose another date.`);
      return;
    }
    setAppointmentDate(value);
    setAppointmentTime("");
    setAppointmentError("");
  }

  function chooseAppointmentDoctor(value) {
    setAppointmentDoctorId(value);
    setAppointmentDate("");
    setAppointmentTime("");
    setAppointmentError("");
  }

  async function submitContactMessage(event) {
    event.preventDefault();
    setContactSubmitting(true);
    setContactError("");
    setMessageSent(false);
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      const name = values.name.trim();
      const email = values.email.trim();
      const message = values.message.trim();
      if (!name || name.length > 150 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
          !message || message.length > 5000) {
        throw new Error("Please enter a valid name, email, and message.");
      }
      const data = readClinicData() || seedClinicData();
      writeClinicData({
        ...data,
        contactMessages: [
          { id: Date.now(), name, email, message, createdAt: new Date().toISOString() },
          ...data.contactMessages
        ]
      });
      setMessageSent(true);
      form.reset();
    } catch (error) {
      console.error("Contact message could not be sent:", error);
      setContactError(error.message || "Your message could not be saved in this browser.");
    } finally {
      setContactSubmitting(false);
    }
  }

  useEffect(() => {
    function syncSavedDoctors(event) {
      if (event.key && event.key !== CLINIC_STORAGE_KEY) return;
      const currentDoctors = readSavedDoctors();
      setDoctors(currentDoctors);
    }
    try {
      const data = readClinicData() || seedClinicData();
      if (!localStorage.getItem(CLINIC_STORAGE_KEY)) writeClinicData(data);
      setDoctors(data.doctors.filter((doctor) => doctor.isInClinic !== false));
      setDoctorsError(false);
    } catch (error) {
      console.error("Clinic doctors could not be loaded from this browser:", error);
      setDoctorsError(true);
    }
    window.addEventListener("storage", syncSavedDoctors);

    return () => {
      window.removeEventListener("storage", syncSavedDoctors);
    };
  }, []);

  useEffect(() => {
    let previousScrollState = window.scrollY > 40;
    setScrolled(previousScrollState);
    const syncScroll = () => {
      const nextScrollState = window.scrollY > 40;
      if (nextScrollState === previousScrollState) return;
      previousScrollState = nextScrollState;
      setScrolled(nextScrollState);
    };
    window.addEventListener("scroll", syncScroll, { passive: true });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        entry.target.querySelectorAll("[data-n]").forEach((el) => {
          const target = Number(el.dataset.n);
          const start = performance.now();
          const update = (now) => {
            const progress = Math.min(1, (now - start) / 1600);
            const value = Math.round(target * (1 - (1 - progress) ** 3));
            el.textContent = `${value}${target > 100 ? "+" : ""}`;
            if (progress < 1) requestAnimationFrame(update);
          };
          requestAnimationFrame(update);
        });
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15 });

    document.querySelectorAll(".rv").forEach((element, index) => {
      element.classList.add(`rv-delay-${index % 3}`);
      observer.observe(element);
    });

    return () => {
      window.removeEventListener("scroll", syncScroll);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setSlide((current) => (current + 1) % slides.length), 5500);
    return () => window.clearInterval(timer);
  }, [slide]);

  function getChatReply(text) {
    const message = text.toLowerCase();
    const has = (...words) => words.some((word) => message.includes(word));
    if (has("hour", "open", "close", "timing")) return "City-Care is open Monday to Saturday, 9:00 to 18:00. We are closed on Sundays.";
    if (has("doctor", "specialist", "available", "who")) {
      return doctors.length
        ? doctors.map((doctor) => `${doctor.name}, ${doctor.spec}: ${doctorDays(doctor.days)} (${doctor.hours})`).join("\n")
        : "Doctors are not available in clinic right now.";
    }
    if (has("book", "appointment", "schedule")) return "To request an appointment, use the contact form on this page or call the clinic at 0300-0000000.";
    if (has("where", "location", "address")) return "City-Care Medical Clinic is in Karachi. Call 0300-0000000 for directions.";
    if (has("emergency", "urgent", "chest pain", "bleeding")) return "This sounds urgent. Please call your local emergency number or go to the nearest emergency room now.";
    if (has("hello", "hi", "hey", "salam")) return "Hello! I can help with opening hours, doctors, appointments and our clinic location.";
    return "I can help with opening hours, available doctors, appointments and clinic location. What would you like to know?";
  }

  function sendChat(text = chatText) {
    const question = text.trim();
    if (!question) return;
    setChatMessages((current) => [
      ...current,
      { role: "u", text: question },
      { role: "b", text: getChatReply(question) }
    ]);
    setChatText("");
  }

  async function bookAppointment(event) {
    event.preventDefault();
    if (!appointmentDoctorId || !appointmentDate || !appointmentTime) {
      setAppointmentError("Choose a doctor, available date, and appointment time to continue.");
      return;
    }
    setAppointmentSubmitting(true);
    setAppointmentError("");
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      const data = readClinicData() || seedClinicData();
      const doctor = data.doctors.find((item) => item.id === Number(values.doctorId) && item.isInClinic !== false);
      const age = Number(values.age);
      const appointmentDate = new Date(`${values.date}T00:00:00`);
      const day = appointmentDate.getDay();
      const hours = doctorTimeRange(doctor?.hours);
      const [hour, minute] = values.time.split(":").map(Number);
      const time = hour * 60 + minute;
      if (!doctor ||
          typeof values.name !== "string" || !values.name.trim() || values.name.trim().length > 150 ||
          !Number.isInteger(age) || age < 0 || age > 65535 ||
          !["Female", "Male", "Other"].includes(values.gender) ||
          typeof values.phone !== "string" || !values.phone.trim() || values.phone.trim().length > 32 ||
          Number.isNaN(appointmentDate.getTime()) || appointmentDate.toISOString().slice(0, 10) !== values.date ||
          values.date < dateInputMin() || day === 0 || day === 6 || !doctor.days.includes(day) ||
          !hours || time < hours.start || time >= hours.end || time % 30 !== 0) {
        throw new Error("Please check the patient details and choose an available date and time.");
      }
      const patient = {
        id: data.ids.p,
        name: values.name.trim(),
        age,
        gender: values.gender,
        phone: values.phone.trim(),
        did: doctor.id
      };
      const appointment = {
        id: data.ids.a,
        pid: patient.id,
        did: doctor.id,
        date: values.date,
        time: values.time,
        status: "booked"
      };
      writeClinicData({
        ...data,
        patients: [...data.patients, patient],
        appts: [...data.appts, appointment],
        ids: { ...data.ids, p: data.ids.p + 1, a: data.ids.a + 1 },
        notes: [{ t: Date.now(), m: `Appointment booked: ${patient.name} with ${doctor.name} on ${values.date} at ${values.time}.` }, ...data.notes].slice(0, 40)
      });
      const bookedAppointment = {
        patientId: patient.id,
        appointmentId: appointment.id,
        name: patient.name,
        doctorName: doctor.name,
        doctorId: doctor.id,
        date: appointment.date,
        time: appointment.time
      };
      setBookedAppointment(bookedAppointment);
      form.reset();
      setAppointmentDoctorId("");
      setAppointmentDate("");
      setAppointmentTime("");
    } catch (error) {
      console.error("Public appointment could not be booked:", error);
      setAppointmentError(error.message || "Appointment could not be saved in this browser.");
    } finally {
      setAppointmentSubmitting(false);
    }
  }

  return (
    <>
      <div id="site">
        <header id="hd" className={scrolled ? "sc" : ""}>
          <div className="wrap bar">
            <a href="#home" className="logo"><img src="/Images/Citymedicare.png" alt="City-Care Medical Clinic" /></a>
            <button id="menu" type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-controls="nav" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><Icon name="menu" /></button>
            <nav id="nav" className={menuOpen ? "o" : ""}>
              {[["Home", "#home"], ["About", "#about"], ["Doctors", "#doctors"], ["Services", "#services"], ["Contact us", "#contact"]].map(([label, href]) => (
                <a href={href} key={href} onClick={() => setMenuOpen(false)}>{label}</a>
              ))}
              <Link href="/login" className="btn" onClick={() => setMenuOpen(false)}>Login</Link>
            </nav>
          </div>
        </header>

        <div
          id="home"
          className="slider"
          aria-roledescription="carousel"
          onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
          onTouchEnd={(event) => {
            const delta = event.changedTouches[0].clientX - touchStart.current;
            if (Math.abs(delta) > 50) setSlide((current) => (current + (delta < 0 ? 1 : -1) + slides.length) % slides.length);
          }}
        >
          <div className="orb orb-top" /><div className="orb orb-bottom" />
          {slides.map((item, index) => (
            <div className={`slide s${index + 1}${index === slide ? " on" : ""}`} key={item.title}>
              <div className="wrap">
                <div className="t">
                  <h1>{item.title}</h1><p>{item.copy}</p>
                  <div><a href={item.href} className="btn">{item.action}</a>{index === 0 && <> <a href="#services" className="btn line">Our services</a></>}</div>
                </div>
                <div className="art" aria-hidden="true"><Icon name={item.icon} /></div>
              </div>
            </div>
          ))}
          <button className="arr" aria-label="Previous slide" onClick={() => setSlide((slide + slides.length - 1) % slides.length)}>‹</button>
          <button className="arr" aria-label="Next slide" onClick={() => setSlide((slide + 1) % slides.length)}>›</button>
          <div className="dots">{slides.map((item, index) => <button key={item.title} className={index === slide ? "on" : ""} aria-label={`Go to slide ${index + 1}`} onClick={() => setSlide(index)} />)}</div>
        </div>

        <section className="s" id="about">
          <div className="wrap two">
            <div className="about-art rv l"><Icon name="medical" /></div>
            <div className="rv r">
              <h2>About City-Care</h2>
              <p className="muted-copy">City-Care is a small neighbourhood clinic built around one idea: healthcare should be simple. Our new management system keeps patient records, doctor schedules, appointments and queues in one place, so our team can spend more time with you.</p>
              <p className="muted-copy">With an AI assistant for everyday questions and live waiting-time estimates, visiting us is easier than ever.</p>
              <div className="stats">
                <div><b>{doctors.length}</b><span>Specialist doctors</span></div>
                <div><b data-n="1200">0</b><span>Happy patients</span></div>
                <div><b data-n="6">0</b><span>Days open per week</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="s alt" id="services">
          <div className="wrap"><div className="head rv"><h2>Our services</h2><p>Everything you need for everyday health, in one clinic.</p></div>
            <div className="grid">{services.map(([icon, title, copy]) => <div className="card rv" key={title}><div className="ic"><Icon name={icon} /></div><h3>{title}</h3><p>{copy}</p></div>)}</div>
          </div>
        </section>

        <section className="s" id="doctors">
          <div className="wrap"><div className="head rv"><h2>Meet our doctors</h2><p>Friendly specialists who take time to listen.</p></div>
            <div className="grid">
              {doctors.map((doctor) => <div className="card doc" key={doctor.id}><div className="pic">{doctorInitials(doctor.name)}</div><h3>{doctor.name}</h3><div className="sp">{doctor.spec}</div><p>{doctorDays(doctor.days)}<br />{doctor.hours}</p></div>)}
              {!doctors.length && <p className="empty">{doctorsError ? "Doctors could not be loaded right now." : "Doctors are not available in clinic right now."}</p>}
            </div>
          </div>
        </section>

        <section className="s alt" id="appointment">
          <div className="wrap">
            <div className="head"><h2>Schedule your visit</h2><p>Choose your doctor, pick a date and time, then share your details. Appointments are available Monday to Friday.</p></div>
            <form className="card appointment-form" onSubmit={bookAppointment}>
              <div className="appointment-doctor-picker">
                <label htmlFor="appointment-doctor">Select a doctor</label>
                <select id="appointment-doctor" name="doctorId" value={appointmentDoctorId} onChange={(event) => chooseAppointmentDoctor(event.target.value)} required disabled={!doctors.length}>
                  <option value="" disabled>{doctors.length ? "Select a doctor" : "No doctors available"}</option>
                  {doctors.map((doctor) => <option value={doctor.id} key={doctor.id}>{doctor.name} ({doctor.spec})</option>)}
                </select>
                <small className="appointment-hint">{appointmentDoctor ? `${appointmentDoctor.spec} · ${appointmentDoctor.hours}. Select an orange date to view available times.` : "Loading doctors and appointment availability…"}</small>
              </div>

              <div className="appointment-scheduler">
                <div className="appointment-calendar">
                  <div className="appointment-scheduler-heading"><div><h3>Choose a date</h3><p>Weekdays only · Your local time</p></div>
                    <div className="calendar-month-nav">
                      <button type="button" aria-label="Previous month" disabled={!canGoToPreviousMonth} onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
                      <b>{calendarMonth.toLocaleDateString([], { month: "long", year: "numeric" })}</b>
                      <button type="button" aria-label="Next month" onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
                    </div>
                  </div>
                  <div className="appointment-calendar-grid" role="group" aria-label="Choose appointment date">
                    {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
                    {calendarCells.map((cell) => {
                      if (!cell.date) return <span className="calendar-empty" key={cell.key} />;
                      const weekday = cell.date.getDay();
                      const unavailableDay = weekday === 0 || weekday === 6 ||
                        (appointmentDoctor && !appointmentDoctor.days.includes(weekday));
                      const unavailableDate = cell.key < dateInputMin();
                      const selected = cell.key === appointmentDate;
                      return <button
                        type="button"
                        key={cell.key}
                        className={`calendar-day${selected ? " selected" : ""}`}
                        disabled={unavailableDay || unavailableDate}
                        aria-pressed={selected}
                        aria-label={cell.date.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
                        onClick={() => chooseAppointmentDate(cell.key)}
                      >{cell.day}</button>;
                    })}
                  </div>
                  <div className="calendar-legend"><span><i /> Available</span><span><i className="unavailable" /> Unavailable</span></div>
                </div>

                <div className="appointment-time-picker">
                  <div className="appointment-scheduler-heading"><div><h3>Choose a time</h3><p>{selectedAppointmentDate ? selectedAppointmentDate.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" }) : "Select a date first"}</p></div></div>
                  {!appointmentDate && <div className="appointment-time-empty">Your available times will appear here after you select a date.</div>}
                  {appointmentDate && !appointmentSlots.length && <div className="appointment-time-empty">Please contact the clinic to arrange a time with this doctor.</div>}
                  {appointmentDate && appointmentSlots.length > 0 && <div className="appointment-time-slots" role="group" aria-label="Available appointment times">
                    {appointmentSlots.map((time) => <button type="button" className={`appointment-time-slot${appointmentTime === `${String(Math.floor(time / 60)).padStart(2, "0")}:${String(time % 60).padStart(2, "0")}` ? " selected" : ""}`} key={time} aria-pressed={appointmentTime === `${String(Math.floor(time / 60)).padStart(2, "0")}:${String(time % 60).padStart(2, "0")}`} onClick={() => {
                      setAppointmentTime(`${String(Math.floor(time / 60)).padStart(2, "0")}:${String(time % 60).padStart(2, "0")}`);
                      setAppointmentError("");
                    }}>{formatAppointmentTime(time)}</button>)}
                  </div>}
                </div>
              </div>

              <div className="appointment-patient-details">
                <div className="appointment-form-heading"><span>YOUR DETAILS</span><p>We’ll use these details to prepare your appointment.</p></div>
                <div className="appointment-fields">
                  <div><label htmlFor="appointment-name">Patient name</label><input id="appointment-name" name="name" autoComplete="name" maxLength="150" required /></div>
                  <div><label htmlFor="appointment-age">Age</label><input id="appointment-age" name="age" type="number" min="0" max="120" required /></div>
                  <div><label htmlFor="appointment-gender">Gender</label><select id="appointment-gender" name="gender" defaultValue="Female" required><option>Female</option><option>Male</option><option>Other</option></select></div>
                  <div><label htmlFor="appointment-phone">Phone number</label><input id="appointment-phone" name="phone" type="tel" autoComplete="tel" maxLength="32" required /></div>
                </div>
                <input type="hidden" name="date" value={appointmentDate} />
                <input type="hidden" name="time" value={appointmentTime} />
              </div>
              {appointmentError && <p className="appointment-error" role="alert">{appointmentError}</p>}
              <div className="appointment-submit-row">
                <p>By booking, you agree to arrive at the clinic reception at your selected time.</p>
                <button className="btn contact-submit" type="submit" disabled={appointmentSubmitting || !doctors.length || !appointmentDoctorId || !appointmentDate || !appointmentTime}>
                {appointmentSubmitting ? "Booking appointment…" : "Book appointment"}
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className="s alt" id="contact">
          <div className="wrap"><div className="head rv"><h2>Contact us</h2><p>Send us a message and we will get back to you soon.</p></div>
            <div className="contact">
              <div className="info rv l">
                <p><Icon name="pin" /><span><b>Address</b>City-Care Medical Clinic, Karachi</span></p>
                <p><Icon name="phone" /><span><b>Phone</b>0312-3456789</span></p>
                <p><Icon name="mail" /><span><b>Email</b>info@citycare.example</span></p>
                <p><Icon name="clock" /><span><b>Opening hours</b>Monday to Friday, 9:00 am to 11:00 pm</span></p>
              </div>
              <form className="card rv r" onSubmit={submitContactMessage}>
                <label htmlFor="contact-name">Your name</label><input id="contact-name" name="name" maxLength={150} required />
                <label htmlFor="contact-email">Email</label><input id="contact-email" name="email" type="email" maxLength={254} required />
                <label htmlFor="contact-message">Message</label><textarea id="contact-message" name="message" maxLength={5000} required />
                {contactError && <p className="appointment-error" role="alert">{contactError}</p>}
                <p><button className="btn contact-submit" disabled={contactSubmitting}>{contactSubmitting ? "Sending…" : "Send message"}</button></p>
                <div className={`ok${messageSent ? " visible" : ""}`} role="status">Thank you! Your message has been sent.</div>
              </form>
            </div>
          </div>
        </section>

        <footer><img className="foot-brand" src="/Images/Citymedicare.png" alt="City-Care Medical Clinic" /><p>© 2026 All rights reserved.</p><p>Powered by Dheraj Kirshan</p></footer>
      </div>

      <>
        {bookedAppointment && <div className="booking-success-overlay" role="presentation">
          <section className="booking-success" role="dialog" aria-modal="true" aria-labelledby="booking-success-title">
            <div className="booking-success-icon" aria-hidden="true">✓</div>
            <h2 id="booking-success-title">Appointment booked!</h2>
            <p>Your appointment with <strong>{bookedAppointment.doctorName}</strong> is confirmed for <strong>{new Date(`${bookedAppointment.date}T00:00`).toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</strong> at <strong>{bookedAppointment.time}</strong>.</p>
            <p>Please visit the clinic reception at your booked time.</p>
            <button type="button" className="btn" onClick={() => setBookedAppointment(null)}>Done</button>
          </section>
        </div>}
        <button className="home-chat-fab" type="button" aria-label={chatOpen ? "Close clinic assistant" : "Open clinic assistant"} aria-controls="home-chat" aria-expanded={chatOpen} onClick={() => {
          setChatOpen((open) => !open);
          if (!chatMessages.length) setChatMessages([{ role: "b", text: "Hi, I’m the City-Care assistant. How can I help?" }]);
        }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2 1-4A7.5 7.5 0 1 1 20 11.5Z" /><path d="M8 11h.01M12 11h.01M16 11h.01" /></svg>
        </button>
        <section id="home-chat" className={`home-chat${chatOpen ? " open" : ""}`} aria-label="Clinic assistant">
          <div className="home-chat-head">
            <div>Care Assistant<small>Ask about doctors, hours or appointments</small></div>
            <button type="button" aria-label="Close clinic assistant" onClick={() => setChatOpen(false)}>×</button>
          </div>
          <div className="home-chat-messages" role="log" aria-live="polite">
            {chatMessages.map((item, index) => <div className={`home-chat-message ${item.role}`} key={`${index}-${item.role}`}>{item.text}</div>)}
          </div>
          {chatMessages.length <= 1 && <div className="home-chat-suggestions">
            {chatSuggestions.map((item) => <button type="button" key={item} onClick={() => sendChat(item)}>{item}</button>)}
          </div>}
          <form className="home-chat-form" onSubmit={(event) => { event.preventDefault(); sendChat(); }}>
            <input value={chatText} onChange={(event) => setChatText(event.target.value)} placeholder="Type your question…" aria-label="Message the clinic assistant" />
            <button type="submit" className="btn">Send</button>
          </form>
        </section>
      </>
    </>
  );
}
