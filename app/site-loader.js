"use client";

import { useEffect, useState } from "react";

export default function SiteLoader() {
  const [phase, setPhase] = useState("visible");

  useEffect(() => {
    let minimumElapsed = false;
    let pageLoaded = document.readyState === "complete";
    let exitTimer;

    function finishLoading() {
      if (!minimumElapsed || !pageLoaded) return;
      setPhase("exiting");
      exitTimer = window.setTimeout(() => setPhase("hidden"), 450);
    }

    const minimumTimer = window.setTimeout(() => {
      minimumElapsed = true;
      finishLoading();
    }, 850);
    function handlePageLoad() {
      pageLoaded = true;
      finishLoading();
    }

    if (!pageLoaded) window.addEventListener("load", handlePageLoad, { once: true });

    return () => {
      window.clearTimeout(minimumTimer);
      window.clearTimeout(exitTimer);
      window.removeEventListener("load", handlePageLoad);
    };
  }, []);

  if (phase === "hidden") return null;

  return (
    <div
      className={`site-loader${phase === "exiting" ? " is-exiting" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="Loading City-Care Medical Clinic"
      aria-hidden={phase === "exiting"}
    >
      <div className="site-loader-content">
        <span className="site-loader-spinner" aria-hidden="true"><span /></span>
        <span className="site-loader-name">City-Care</span>
        <span className="site-loader-caption">Preparing your care experience</span>
      </div>
    </div>
  );
}
