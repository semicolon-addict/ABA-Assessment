/* script.js - robust version (copy/paste) */

(function () {
  "use strict";

  // --- Config: remote questionnaire URLs ---
  const RAW_URL = "https://raw.githubusercontent.com/parasharesnehal/TherapyAssess-react/refs/heads/main/Parent_Questionnaire_Clinic_v3.html";
  // fallback host that serves raw html for browsers
  const GITHACK_IFRAME = "https://raw.githack.com/parasharesnehal/TherapyAssess-react/main/Parent_Questionnaire_Clinic_v3.html";

  /* Dummy data setup (unchanged) */
  const clinicians = [
    { id: "c1", name: "Dr. Anjali Patil", specialty: "Pediatric Behavior Analyst" },
    { id: "c2", name: "Rohit Sharma, BCBA", specialty: "Language & Learning" },
  ];

  let clients = [
    { id: "p1", name: "Riya P.", age: 5, clinicianId: "c1", assessments: [] },
    { id: "p2", name: "Arjun M.", age: 7, clinicianId: "c2", assessments: ["ABLLS"] },
  ];

  const assessments = ["ABLLS", "AFLLS", "Dayc-2"];

  function uid(prefix = "id") {
    return prefix + Math.random().toString(36).slice(2, 8);
  }

  /* Safely get element, with helpful console error */
  function $safe(idOrSelector) {
    const el = document.querySelector(idOrSelector);
    if (!el) console.warn(`[script.js] element not found: ${idOrSelector}`);
    return el;
  }

  /* Populate UI lists (same logic, defensive checks) */
  function populateClinicians() {
    const list = $safe("#clinician-list");
    if (!list) return;
    list.innerHTML = "";
    clinicians.forEach((c) => {
      const li = document.createElement("li");
      li.textContent = `${c.name} — ${c.specialty}`;
      list.appendChild(li);
    });

    const sel = $safe("#assign-clinician");
    if (!sel) return;
    sel.innerHTML = "";
    clinicians.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.name;
      sel.appendChild(opt);
    });
  }

  function populateAssessments() {
    const sel = $safe("#assign-assessment");
    if (!sel) return;
    sel.innerHTML = "";
    assessments.forEach((a) => {
      const opt = document.createElement("option");
      opt.value = a;
      opt.textContent = a;
      sel.appendChild(opt);
    });
  }

  function populateClinicianTable() {
    const tbody = $safe("#clinician-table tbody");
    if (!tbody) return;
    tbody.innerHTML = "";
    clients.forEach((c) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${c.name}</td>
        <td>${c.age}</td>
        <td>${c.assessments.length ? c.assessments.join(", ") : "<em>None</em>"}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  function populateClientList() {
    const ul = $safe("#client-list");
    if (!ul) return;
    ul.innerHTML = "";
    clients.slice().reverse().forEach((c) => {
      const li = document.createElement("li");
      const cliName = clinicians.find((cl) => cl.id === c.clinicianId)?.name || "Unassigned";
      li.innerHTML = `<strong>${c.name}</strong> — Age ${c.age} — Clinician: ${cliName} <br><small>Assessments: ${
        c.assessments.length ? c.assessments.join(", ") : "None"
      }</small>`;
      ul.appendChild(li);
    });
  }

  /* Admin assign logic (defensive) */
  function wireAdminAssign() {
    const btn = $safe("#btn-assign");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const nameEl = $safe("#new-client-name");
      const ageEl = $safe("#new-client-age");
      const clinicianEl = $safe("#assign-clinician");
      const assessmentEl = $safe("#assign-assessment");

      if (!nameEl || !ageEl || !clinicianEl || !assessmentEl) {
        alert("Admin assign form not found. Check markup.");
        return;
      }

      const name = nameEl.value.trim();
      const age = parseInt(ageEl.value, 10);
      const clinicianId = clinicianEl.value;
      const assessment = assessmentEl.value;

      if (!name || !age || !clinicianId || !assessment) {
        alert("Please fill in name, age, clinician and assessment.");
        return;
      }

      const newClient = { id: uid("p"), name, age, clinicianId, assessments: [assessment] };
      clients.push(newClient);

      populateClinicians();
      populateClientList();
      populateClinicianTable();

      nameEl.value = "";
      ageEl.value = "";

      alert(`${name} created & assigned ${assessment} to clinician.`);
    });
  }

  /* Parent questionnaire loader: fetch with iframe fallback */
  function wireParentQuestionnaire() {
    const startBtn = $safe("#start-questionnaire");
    const uploadBtn = $safe("#upload-answers");
    const dashboardView = $safe("#parent-dashboard");
    const questionnaireView = $safe("#questionnaire-view");

    if (!startBtn) {
      console.warn("[script.js] #start-questionnaire not found");
      return;
    }
    if (!dashboardView || !questionnaireView) {
      console.warn("[script.js] parent dashboard/questionnaire wrappers missing. See required HTML snippet.");
      return;
    }

    startBtn.addEventListener("click", () => {
      dashboardView.style.display = "none";
      questionnaireView.style.display = "block";
      questionnaireView.innerHTML = `<p>Loading questionnaire…</p>`;

      // Try fetch first
      fetch(RAW_URL, { cache: "no-store" })
        .then((res) => {
          if (!res.ok) throw new Error("Fetch failed: " + res.status + " " + res.statusText);
          return res.text();
        })
        .then((html) => {
          // If HTML contains <html> or <head>, injecting can cause CSS bleed; wrap in container
          questionnaireView.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <button id="back-to-dashboard" style="background:#2563eb;color:#fff;padding:8px 16px;border:none;border-radius:8px;cursor:pointer;">← Back</button>
              <h3 style="margin:0;color:#2563eb;">Parent Questionnaire</h3>
            </div>
            <div class="questionnaire-wrapper" style="max-height:75vh;overflow:auto;padding:8px;background:#fff;border-radius:8px;border:1px solid #eee">${html}</div>
          `;
          wireBackButton();
        })
        .catch((err) => {
          console.warn("[script.js] fetch failed, using iframe fallback:", err);
          // Fallback: show an iframe using raw.githack.com (serves raw HTML reliably)
          questionnaireView.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <button id="back-to-dashboard" style="background:#2563eb;color:#fff;padding:8px 16px;border:none;border-radius:8px;cursor:pointer;">← Back</button>
              <h3 style="margin:0;color:#2563eb;">Parent Questionnaire (iframe)</h3>
            </div>
            <iframe id="questionnaire-iframe" src="${GITHACK_IFRAME}" style="width:100%;height:78vh;border:1px solid #eee;border-radius:8px;" title="Parent Questionnaire"></iframe>
          `;
          wireBackButton();
        });
    });

    if (uploadBtn) {
      uploadBtn.addEventListener("click", () => {
        alert("Upload placeholder: implement file input + JSZip or server upload later.");
      });
    }

    function wireBackButton() {
      const back = $safe("#back-to-dashboard");
      if (!back) return;
      back.addEventListener("click", () => {
        questionnaireView.style.display = "none";
        questionnaireView.innerHTML = "";
        dashboardView.style.display = "block";
      });
    }
  }

  /* Tabs navigation (defensive) */
  function wireTabs() {
    const tabButtons = document.querySelectorAll(".tab-btn");
    if (!tabButtons || tabButtons.length === 0) {
      // Not fatal — just warn
      console.warn("[script.js] no .tab-btn found");
      return;
    }
    tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        const tab = btn.dataset.tab;
        document.querySelectorAll(".tab-panel").forEach((p) => {
          p.classList.remove("active");
          p.setAttribute("aria-hidden", "true");
        });
        const panel = document.getElementById(tab);
        if (panel) {
          panel.classList.add("active");
          panel.setAttribute("aria-hidden", "false");
        } else {
          console.warn("[script.js] tab panel missing:", tab);
        }
      });
    });
  }

  /* Init on DOM ready */
  function init() {
    populateClinicians();
    populateAssessments();
    populateClinicianTable();
    populateClientList();
    wireAdminAssign();
    wireParentQuestionnaire();
    wireTabs();
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    console.info("[script.js] init complete");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
