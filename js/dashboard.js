/* =========================================================================
   AMVISUALS — Dashboard logic
   Edit everything → saved to localStorage → Publish exports content.js
   ========================================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Working copy of content
  let C = window.AMV.load();

  /* ---------- simple gate (optional PIN, not real security) ---------- */
  const GATE_KEY = "amvisuals_dash_ok";
  const gate = $("#gate");
  if (sessionStorage.getItem(GATE_KEY)) gate.style.display = "none";
  $("#gateBtn").addEventListener("click", () => {
    // PIN default is "amv" — change it here if you like
    const pin = $("#gatePin").value.trim().toLowerCase();
    if (pin === (localStorage.getItem("amvisuals_pin") || "amv")) {
      sessionStorage.setItem(GATE_KEY, "1");
      gate.style.display = "none";
    } else {
      $("#gateErr").textContent = "Wrong PIN. Default is: amv";
    }
  });
  $("#gatePin").addEventListener("keydown", e => { if (e.key === "Enter") $("#gateBtn").click(); });

  /* ---------- theme on dashboard ---------- */
  document.documentElement.dataset.theme = C.theme.active || "violet";

  /* ---------- helper: bind an input to a path in C ---------- */
  function setPath(obj, path, val) {
    const keys = path.split(".");
    let o = obj;
    for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
    o[keys[keys.length - 1]] = val;
  }
  function getPath(obj, path) {
    return path.split(".").reduce((o, k) => (o ? o[k] : undefined), obj);
  }

  function autosave() {
    window.AMV.save(C);
    flashSaved();
  }
  let saveTimer;
  function flashSaved() {
    const el = $("#saveState");
    el.textContent = "● Saved locally";
    el.style.color = "#3ddc84";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { el.textContent = "○ Idle"; el.style.color = "var(--muted)"; }, 1500);
  }

  /* ---------- bind all [data-bind] fields ---------- */
  function bindFields() {
    $$("[data-bind]").forEach(inp => {
      const path = inp.dataset.bind;
      const val = getPath(C, path);
      if (inp.type === "checkbox") inp.checked = !!val;
      else inp.value = val == null ? "" : val;

      inp.addEventListener("input", () => {
        const v = inp.type === "checkbox" ? inp.checked : inp.value;
        setPath(C, path, v);
        autosave();
        if (path === "theme.active") document.documentElement.dataset.theme = v;
      });
    });
  }

  /* ---------- YouTube ID extractor ---------- */
  function extractYt(input) {
    if (!input) return "";
    input = input.trim();
    // full URL or just id
    const m = input.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
    if (m) return m[1];
    if (/^[A-Za-z0-9_-]{6,}$/.test(input)) return input;
    return input;
  }
  // normalise any youtube field on blur
  $$("[data-yt]").forEach(inp => {
    inp.addEventListener("blur", () => {
      inp.value = extractYt(inp.value);
      inp.dispatchEvent(new Event("input"));
    });
  });

  /* ---------- photo upload (stored as data URL) ---------- */
  $("#photoFile").addEventListener("change", (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 1.5 * 1024 * 1024) {
      alert("Image too large. Please use an image under 1.5MB (or paste a URL instead).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      C.profile.photo = reader.result;
      $("#photoUrl").value = "";
      $("#photoPreview").innerHTML = `<img src="${reader.result}" style="width:100%;height:100%;object-fit:cover">`;
      autosave();
    };
    reader.readAsDataURL(f);
  });
  function refreshPhotoPreview() {
    const p = C.profile.photo;
    $("#photoPreview").innerHTML = p
      ? `<img src="${p}" style="width:100%;height:100%;object-fit:cover">`
      : `<div style="display:grid;place-items:center;height:100%;color:var(--muted)">📷</div>`;
  }

  /* ================= WORK / VIDEOS repeater ================= */
  const workList = $("#workList");
  function renderWork() {
    workList.innerHTML = C.work.map((w, i) => `
      <div class="repeat-item glass" data-i="${i}">
        <div class="repeat-head">
          <strong>#${i + 1} ${w.title || "Untitled"}</strong>
          <div class="repeat-tools">
            <button class="mini" data-act="up" data-i="${i}" title="Move up">↑</button>
            <button class="mini" data-act="down" data-i="${i}" title="Move down">↓</button>
            <button class="mini danger" data-act="del" data-i="${i}" title="Delete">✕</button>
          </div>
        </div>
        <div class="grid2">
          <label>Title<input value="${escAttr(w.title)}" data-wi="${i}" data-wf="title"></label>
          <label>Category
            <select data-wi="${i}" data-wf="category">
              ${C.categories.filter(c => c !== "All").map(c =>
                `<option ${c === w.category ? "selected" : ""}>${escHtml(c)}</option>`).join("")}
            </select>
          </label>
        </div>
        <label>YouTube link or ID
          <input value="${escAttr(w.youtubeId)}" data-wi="${i}" data-wf="youtubeId" data-ytr placeholder="https://youtu.be/xxxx or xxxx">
        </label>
        <label>Description
          <textarea rows="2" data-wi="${i}" data-wf="description">${escHtml(w.description)}</textarea>
        </label>
        ${w.youtubeId ? `<img class="wthumb" src="https://i.ytimg.com/vi/${escAttr(w.youtubeId)}/hqdefault.jpg" alt="">` : ""}
      </div>`).join("");

    // bind work field edits
    $$("[data-wf]", workList).forEach(inp => {
      inp.addEventListener("input", () => {
        const i = +inp.dataset.wi, f = inp.dataset.wf;
        C.work[i][f] = inp.value;
        autosave();
      });
    });
    $$("[data-ytr]", workList).forEach(inp => {
      inp.addEventListener("blur", () => {
        const i = +inp.dataset.wi;
        inp.value = extractYt(inp.value);
        C.work[i].youtubeId = inp.value;
        autosave(); renderWork();
      });
    });
    // tools
    $$("[data-act]", workList).forEach(btn => {
      btn.addEventListener("click", () => {
        const i = +btn.dataset.i, act = btn.dataset.act;
        if (act === "del") { if (confirm("Delete this video?")) C.work.splice(i, 1); }
        if (act === "up" && i > 0) [C.work[i - 1], C.work[i]] = [C.work[i], C.work[i - 1]];
        if (act === "down" && i < C.work.length - 1) [C.work[i + 1], C.work[i]] = [C.work[i], C.work[i + 1]];
        autosave(); renderWork();
      });
    });
  }
  $("#addWork").addEventListener("click", () => {
    C.work.push({ id: "w" + Date.now(), title: "New Video", category: C.categories[1] || "Talking Head", youtubeId: "", description: "" });
    autosave(); renderWork();
  });

  /* ================= CATEGORIES ================= */
  const catList = $("#catList");
  function renderCats() {
    catList.innerHTML = C.categories.map((c, i) => `
      <div class="tag-row">
        <input value="${escAttr(c)}" data-ci="${i}" ${c === "All" ? "disabled" : ""}>
        ${c === "All" ? '<span class="mini" style="opacity:.5">fixed</span>' : `<button class="mini danger" data-cdel="${i}">✕</button>`}
      </div>`).join("");
    $$("[data-ci]", catList).forEach(inp => inp.addEventListener("input", () => {
      C.categories[+inp.dataset.ci] = inp.value; autosave();
    }));
    $$("[data-cdel]", catList).forEach(btn => btn.addEventListener("click", () => {
      C.categories.splice(+btn.dataset.cdel, 1); autosave(); renderCats();
    }));
  }
  $("#addCat").addEventListener("click", () => { C.categories.push("New Category"); autosave(); renderCats(); });

  /* ================= STATS ================= */
  const statList = $("#statList");
  function renderStats() {
    statList.innerHTML = C.stats.map((s, i) => `
      <div class="grid2 tag-row">
        <input value="${escAttr(s.value)}" data-si="${i}" data-sf="value" placeholder="500+">
        <input value="${escAttr(s.label)}" data-si="${i}" data-sf="label" placeholder="Videos">
        <button class="mini danger" data-sdel="${i}">✕</button>
      </div>`).join("");
    $$("[data-sf]", statList).forEach(inp => inp.addEventListener("input", () => {
      C.stats[+inp.dataset.si][inp.dataset.sf] = inp.value; autosave();
    }));
    $$("[data-sdel]", statList).forEach(btn => btn.addEventListener("click", () => {
      C.stats.splice(+btn.dataset.sdel, 1); autosave(); renderStats();
    }));
  }
  $("#addStat").addEventListener("click", () => { C.stats.push({ value: "0", label: "Label" }); autosave(); renderStats(); });

  /* ================= SERVICES ================= */
  const svcList = $("#svcList");
  function renderSvc() {
    svcList.innerHTML = C.services.map((s, i) => `
      <div class="repeat-item glass">
        <div class="repeat-head"><strong>Service #${i + 1}</strong>
          <button class="mini danger" data-svdel="${i}">✕</button></div>
        <div class="grid2">
          <label>Icon (emoji)<input value="${escAttr(s.icon)}" data-svi="${i}" data-svf="icon"></label>
          <label>Title<input value="${escAttr(s.title)}" data-svi="${i}" data-svf="title"></label>
        </div>
        <label>Text<textarea rows="2" data-svi="${i}" data-svf="text">${escHtml(s.text)}</textarea></label>
      </div>`).join("");
    $$("[data-svf]", svcList).forEach(inp => inp.addEventListener("input", () => {
      C.services[+inp.dataset.svi][inp.dataset.svf] = inp.value; autosave();
    }));
    $$("[data-svdel]", svcList).forEach(btn => btn.addEventListener("click", () => {
      C.services.splice(+btn.dataset.svdel, 1); autosave(); renderSvc();
    }));
  }
  $("#addSvc").addEventListener("click", () => { C.services.push({ icon: "⭐", title: "New Service", text: "" }); autosave(); renderSvc(); });

  /* ================= SOCIALS ================= */
  const socList = $("#socList");
  function renderSoc() {
    socList.innerHTML = C.contact.socials.map((s, i) => `
      <div class="grid2 tag-row">
        <input value="${escAttr(s.platform)}" data-soi="${i}" data-sof="platform" placeholder="YouTube">
        <input value="${escAttr(s.url)}" data-soi="${i}" data-sof="url" placeholder="https://...">
        <button class="mini danger" data-sodel="${i}">✕</button>
      </div>`).join("");
    $$("[data-sof]", socList).forEach(inp => inp.addEventListener("input", () => {
      C.contact.socials[+inp.dataset.soi][inp.dataset.sof] = inp.value; autosave();
    }));
    $$("[data-sodel]", socList).forEach(btn => btn.addEventListener("click", () => {
      C.contact.socials.splice(+btn.dataset.sodel, 1); autosave(); renderSoc();
    }));
  }
  $("#addSoc").addEventListener("click", () => { C.contact.socials.push({ platform: "Platform", url: "" }); autosave(); renderSoc(); });

  /* ================= THEME PICKER ================= */
  $$("[data-theme-pick]").forEach(btn => {
    btn.addEventListener("click", () => {
      C.theme.active = btn.dataset.themePick;
      document.documentElement.dataset.theme = C.theme.active;
      $$("[data-theme-pick]").forEach(b => b.classList.toggle("active", b === btn));
      autosave();
    });
  });
  function markTheme() {
    $$("[data-theme-pick]").forEach(b => b.classList.toggle("active", b.dataset.themePick === C.theme.active));
  }

  /* ================= PUBLISH / EXPORT ================= */
  function buildContentFile() {
    const json = JSON.stringify(C, null, 2);
    return `/* =========================================================================
   AMVISUALS — Content Store  (generated by dashboard on ${new Date().toISOString()})
   Replace your js/content.js with this file to publish these changes live.
   ========================================================================= */

window.DEFAULT_CONTENT = ${json};

/* ---- Runtime loader (do not edit) ---- */
window.AMV = (function () {
  const KEY = "amvisuals_content_v1";
  function deepMerge(base, over){
    if (Array.isArray(over)) return over.slice();
    if (over && typeof over === "object"){
      const out = Array.isArray(base) ? [] : { ...base };
      for (const k in over) out[k] = deepMerge(base ? base[k] : undefined, over[k]);
      return out;
    }
    return over === undefined ? base : over;
  }
  function load(){ let s=null; try{s=JSON.parse(localStorage.getItem(KEY));}catch(e){} return s?deepMerge(window.DEFAULT_CONTENT,s):structuredClone(window.DEFAULT_CONTENT); }
  function save(c){ localStorage.setItem(KEY, JSON.stringify(c)); }
  function reset(){ localStorage.removeItem(KEY); }
  return { KEY, load, save, reset, deepMerge };
})();
`;
  }

  $("#publishBtn").addEventListener("click", () => {
    const blob = new Blob([buildContentFile()], { type: "text/javascript" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "content.js";
    a.click();
    URL.revokeObjectURL(a.href);
    $("#publishHelp").style.display = "block";
  });

  $("#exportJson").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(C, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "amvisuals-content.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("#importJson").addEventListener("change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        C = window.AMV.deepMerge(window.DEFAULT_CONTENT, data);
        window.AMV.save(C);
        alert("Imported! Reloading dashboard.");
        location.reload();
      } catch (err) { alert("Invalid JSON file."); }
    };
    r.readAsText(f);
  });

  $("#resetBtn").addEventListener("click", () => {
    if (confirm("Reset ALL local changes back to the published defaults? This cannot be undone.")) {
      window.AMV.reset();
      location.reload();
    }
  });

  $("#setPin").addEventListener("click", () => {
    const p = $("#newPin").value.trim().toLowerCase();
    if (p) { localStorage.setItem("amvisuals_pin", p); alert("Dashboard PIN updated."); $("#newPin").value = ""; }
  });

  /* ---------- tab navigation ---------- */
  $$(".dash-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      $$(".dash-tab").forEach(t => t.classList.remove("active"));
      $$(".panel").forEach(p => p.classList.remove("active"));
      tab.classList.add("active");
      $("#panel-" + tab.dataset.tab).classList.add("active");
    });
  });

  /* ---------- escaping helpers ---------- */
  function escAttr(s){ return String(s==null?"":s).replace(/"/g,"&quot;").replace(/</g,"&lt;"); }
  function escHtml(s){ return String(s==null?"":s).replace(/[&<>]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[m])); }

  /* ---------- init ---------- */
  bindFields();
  refreshPhotoPreview();
  renderWork();
  renderCats();
  renderStats();
  renderSvc();
  renderSoc();
  markTheme();
})();
