"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminSidebar from "../admin-sidebar";
import {
  CLINIC_STORAGE_KEY,
  mergePatientExportArchive,
  mergeQueueExportArchive,
  readPatientExportArchive,
  readQueueExportArchive,
  readClinicData,
  seedClinicData,
  today,
  writePatientExportArchive,
  writeQueueExportArchive,
  writeClinicData
} from "../../../lib/clinic-data";
import { createXlsxBlob } from "../../../lib/xlsx-export.mjs";

function DataTable({ title, columns, rows }) {
  return (
    <section className="card export-section">
      <h2>{title}</h2>
      <div className="wrap">
        <table className="export-table">
          <thead><tr><th>S.No</th>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id || `${title}-${index}`}>
                <td>{index + 1}</td>
                {columns.map((column) => (
                  <td key={column.key} className={column.key === "message" ? "export-message" : ""}>
                    {row[column.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
            {!rows.length && <tr><td className="empty" colSpan={columns.length + 1}>No records found.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function ClinicDataPage() {
  const [data, setData] = useState(null);
  const [patientArchive, setPatientArchive] = useState([]);
  const [queueArchive, setQueueArchive] = useState([]);
  const [error, setError] = useState("");
  const [section, setSection] = useState("patients");
  const [queueThroughDate, setQueueThroughDate] = useState(today());

  useEffect(() => {
    try {
      const saved = readClinicData() || seedClinicData();
      if (!localStorage.getItem(CLINIC_STORAGE_KEY)) writeClinicData(saved);
      setPatientArchive(readPatientExportArchive());
      setQueueArchive(readQueueExportArchive());
      setData(saved);
      const requestedSection = new URLSearchParams(window.location.search).get("section");
      if (["patients", "doctors", "appointments", "attendance", "contacts", "queue"].includes(requestedSection)) {
        setSection(requestedSection);
      }
    } catch (loadError) {
      console.error("Clinic data or export history could not be loaded:", loadError);
      setError("Saved clinic data or export history could not be read in this browser.");
    }
  }, []);

  const report = useMemo(() => {
    if (!data) return null;
    const patients = new Map(data.patients.map((item) => [item.id, item]));
    const doctors = new Map(data.doctors.map((item) => [item.id, item]));
    const appointments = data.appts.map((item) => ({
      ...item,
      patient: patients.get(item.pid)?.name || "Unknown",
      doctor: doctors.get(item.did)?.name || "Unknown"
    }));
    const attendance = Object.entries(data.attendance || {}).flatMap(([date, records]) =>
      Object.entries(records || {}).map(([doctorId, status]) => ({
        id: `${date}-${doctorId}`,
        date,
        doctor: doctors.get(Number(doctorId))?.name || "Unknown",
        status
      }))
    );
    const currentQueue = data.queue.map((item) => {
      const checkInDate = new Date(item.inAt);
      const date = Number.isNaN(checkInDate.getTime()) ? "" : [
        checkInDate.getFullYear(),
        String(checkInDate.getMonth() + 1).padStart(2, "0"),
        String(checkInDate.getDate()).padStart(2, "0")
      ].join("-");
      return {
        ...item,
        date,
        checkInTime: Number.isNaN(checkInDate.getTime())
          ? ""
          : checkInDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        patient: patients.get(item.pid)?.name || "Unknown",
        doctor: doctors.get(item.did)?.name || "Unknown",
        statusText: item.status === "done"
          ? "Completed"
          : item.status === "serving" ? "In consultation" : "Waiting",
        startedAt: item.startAt
          ? new Date(item.startAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : "",
        completedAt: item.endAt
          ? new Date(item.endAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : ""
      };
    });
    const queue = mergeQueueExportArchive(queueArchive, currentQueue)
      .filter((item) => item.date && item.date <= queueThroughDate)
      .sort((a, b) => a.inAt - b.inAt);
    const checkInsOnSelectedDate = queue.filter((item) => item.date === queueThroughDate).length;
    const queueSummary = [
      ["Report through date", queueThroughDate],
      ["Check-ins on selected date", checkInsOnSelectedDate],
      ["Total check-ins through date", queue.length],
      ["Waiting in report", queue.filter((item) => item.status === "waiting").length],
      ["In consultation in report", queue.filter((item) => item.status === "serving").length],
      ["Completed in report", queue.filter((item) => item.status === "done").length]
    ];
    return { appointments, attendance, queue, queueSummary, checkInsOnSelectedDate };
  }, [data, queueArchive, queueThroughDate]);

  const doctorRows = data?.doctors.map((doctor) => ({
    ...doctor,
    daysText: doctor.days.map((day) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day]).join(", "),
    statusText: doctor.isInClinic === false ? "Off clinic" : "In clinic"
  })) || [];
  const exportPatients = data
    ? mergePatientExportArchive(patientArchive, data.patients)
    : [];

  const sectionData = data && report ? {
    patients: {
      title: "Patients",
      rows: exportPatients,
      columns: [
        { key: "name", label: "Patient" }, { key: "age", label: "Age" },
        { key: "gender", label: "Gender" }, { key: "phone", label: "Phone" }
      ],
      fields: [
        ["Name", (item) => item.name], ["Age", (item) => item.age],
        ["Gender", (item) => item.gender], ["Phone", (item) => item.phone]
      ]
    },
    doctors: {
      title: "Doctors",
      rows: doctorRows,
      columns: [
        { key: "name", label: "Doctor" }, { key: "spec", label: "Specialty" },
        { key: "daysText", label: "Working days" }, { key: "hours", label: "Hours" },
        { key: "statusText", label: "Status" }
      ],
      fields: [
        ["Name", (item) => item.name], ["Specialty", (item) => item.spec],
        ["Working days", (item) => item.daysText], ["Hours", (item) => item.hours],
        ["Status", (item) => item.statusText]
      ]
    },
    appointments: {
      title: "Appointments",
      rows: report.appointments,
      columns: [
        { key: "date", label: "Date" }, { key: "time", label: "Time" },
        { key: "patient", label: "Patient" }, { key: "doctor", label: "Doctor" },
        { key: "status", label: "Status" }
      ],
      fields: [
        ["Date", (item) => item.date], ["Time", (item) => item.time],
        ["Patient", (item) => item.patient], ["Doctor", (item) => item.doctor],
        ["Status", (item) => item.status]
      ]
    },
    attendance: {
      title: "Attendance",
      rows: report.attendance,
      columns: [
        { key: "date", label: "Date" }, { key: "doctor", label: "Doctor" },
        { key: "status", label: "Status" }
      ],
      fields: [
        ["Date", (item) => item.date], ["Doctor", (item) => item.doctor],
        ["Status", (item) => item.status]
      ]
    },
    contacts: {
      title: "Contact messages",
      rows: data.contactMessages,
      columns: [
        { key: "createdAt", label: "Received" }, { key: "name", label: "Name" },
        { key: "email", label: "Email" }, { key: "message", label: "Message" }
      ],
      fields: [
        ["Received", (item) => item.createdAt], ["Name", (item) => item.name],
        ["Email", (item) => item.email], ["Message", (item) => item.message]
      ]
    },
    queue: {
      title: "Queue",
      rows: report.queue,
      columns: [
        { key: "date", label: "Check-in date" }, { key: "checkInTime", label: "Check-in time" },
        { key: "tok", label: "Token" }, { key: "patient", label: "Patient" },
        { key: "doctor", label: "Doctor" }, { key: "statusText", label: "Status" },
        { key: "startedAt", label: "Consultation started" }, { key: "completedAt", label: "Consultation ended" }
      ]
    }
  } : null;
  const selectedData = sectionData?.[section] || sectionData?.patients;
  const navigateToView = (view) => window.location.assign(`/admin?view=${view}`);

  function downloadExcel() {
    if (!data || !selectedData) return;
    const headers = ["S.No", ...selectedData.columns.map((column) => column.label)];
    const rows = selectedData.rows.map((item, index) => [
      index + 1,
      ...selectedData.columns.map((column) => item[column.key] ?? "")
    ]);
    const summaryRows = section === "queue"
      ? report.queueSummary
      : [];
    const blob = createXlsxBlob(selectedData.title, headers, rows, summaryRows);
    if (section === "patients") {
      try {
        writePatientExportArchive(selectedData.rows);
        setPatientArchive(selectedData.rows);
      } catch (saveError) {
        console.error("Patient export history could not be saved:", saveError);
        setError("Patient export history could not be saved in this browser, so the Excel file was not downloaded.");
        return;
      }
    }
    if (section === "queue") {
      try {
        const updatedArchive = mergeQueueExportArchive(queueArchive, selectedData.rows);
        writeQueueExportArchive(updatedArchive);
        setQueueArchive(updatedArchive);
      } catch (saveError) {
        console.error("Queue export history could not be saved:", saveError);
        setError("Queue export history could not be saved in this browser, so the Excel file was not downloaded.");
        return;
      }
    }
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement("a");
    link.href = url;
    link.download = section === "queue"
      ? `citycare-queue-through-${queueThroughDate}.xlsx`
      : `citycare-${section}-${today()}.xlsx`;
    window.document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (error) {
    return (
      <div className="app">
        <AdminSidebar onNavigate={navigateToView} />
        <main><p className="storage-error" role="alert">{error}</p><Link className="btn" href="/admin">Back to dashboard</Link></main>
      </div>
    );
  }
  if (!data || !report || !selectedData) {
    return (
      <div className="app">
        <AdminSidebar onNavigate={navigateToView} />
        <main className="dashboard-loading">Loading clinic data…</main>
      </div>
    );
  }

  return (
    <div className="app">
      <AdminSidebar onNavigate={navigateToView} />
      <main className="export-page">
        <div className="top export-header">
          <div>
            <h1>{selectedData.title} file</h1>
            <p>{section === "patients"
              ? "Patient export history stays here even after a patient is removed from the Patients tab."
              : section === "queue"
                ? `Queue entries and check-in totals through ${queueThroughDate}. Previously exported check-ins stay in the history.`
              : `Only ${selectedData.title.toLowerCase()} saved in this browser.`}</p>
            <p>Excel-style report with continuous serial numbers. Each download is a snapshot; patient and queue exports retain history and include new records.</p>
          </div>
          <div className="row">
            {section === "queue" && (
              <label className="export-date-filter">
                Export through
                <input
                  type="date"
                  required
                  value={queueThroughDate}
                  onChange={(event) => setQueueThroughDate(event.target.value)}
                  aria-label="Export queue data through date"
                />
              </label>
            )}
            <Link className="btn ghost" href="/admin">Back to dashboard</Link>
            <button className="btn" onClick={downloadExcel} disabled={section === "queue" && !queueThroughDate}>Download Excel (.xlsx)</button>
          </div>
        </div>
        {section === "queue" && (
          <div className="grid g4 export-queue-summary">
            <div className="card stat"><div className="num">{report.checkInsOnSelectedDate}</div><span>Check-ins on selected date</span></div>
            <div className="card stat"><div className="num">{report.queue.length}</div><span>Total check-ins through date</span></div>
            <div className="card stat"><div className="num">{report.queue.filter((item) => item.status === "waiting").length}</div><span>Waiting in report</span></div>
            <div className="card stat"><div className="num">{report.queue.filter((item) => item.status === "serving").length}</div><span>In consultation in report</span></div>
            <div className="card stat"><div className="num">{report.queue.filter((item) => item.status === "done").length}</div><span>Completed in report</span></div>
          </div>
        )}
        <DataTable title={selectedData.title} columns={selectedData.columns} rows={selectedData.rows} />
      </main>
    </div>
  );
}
