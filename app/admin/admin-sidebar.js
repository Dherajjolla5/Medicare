"use client";

import { useState } from "react";
import { logoutAccount } from "../actions";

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

function Icon({ name }) {
  return <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">{icons[name]}</svg>;
}

export default function AdminSidebar({ activeView, onNavigate, queueCount = 0 }) {
  const [menuOpen, setMenuOpen] = useState(false);

  async function logout() {
    try {
      await logoutAccount();
      window.location.assign("/login");
    } catch {
      window.alert("Could not reach the server to sign out. Please try again.");
    }
  }

  return (
    <>
      <button
        className={`mobile-nav-toggle${menuOpen ? " open" : ""}`}
        type="button"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-controls="admin-sidebar-navigation"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {menuOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
        </svg>
      </button>
      {menuOpen && <button className="mobile-nav-backdrop" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={menuOpen ? "mobile-open" : ""}>
        <div className="logo"><img src="/Images/Citymedicare.png" alt="City-Care Medical Clinic" /></div>
        <nav id="admin-sidebar-navigation">
          {NAV.map(([id, iconName, label]) => (
            <button type="button" key={id} className={activeView === id ? "on" : ""} aria-current={activeView === id ? "page" : undefined} onClick={() => {
              onNavigate(id);
              setMenuOpen(false);
            }}>
              <Icon name={iconName} /><span className="t">{label}</span>
              {id === "queue" && queueCount > 0 && <span className="badge">{queueCount}</span>}
            </button>
          ))}
          <button type="button" className="logout-option" onClick={logout}>
            <Icon name="logout" /><span className="t">Logout</span>
          </button>
        </nav>
        <div className="side-foot">Lincoln University College<br />Project by Dheraj Kirshan</div>
      </aside>
    </>
  );
}
