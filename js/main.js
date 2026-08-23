/* =========================================================================
   AMVISUALS — Main site logic
   Renders all content from the AMV store, handles TV intro, theme, filters,
   modal, reveal animations.
   ========================================================================= */
(function () {
  const C = window.AMV.load();
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, m => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

  const ytThumb = (id) => id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
  const ytEmbed = (id, extra = "") => `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1${extra}`;

  /* ---- reveal-on-scroll observer (declared early to avoid TDZ) ---- */
  let io;
  function observeReveals() {
    if (!io) {
      io = new IntersectionObserver((entries) => {
        entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
      }, { threshold: 0.12 });
    }
    $$(".reveal:not(.in)").forEach(el => io.observe(el));
  }

  /* ---------------- THEME ---------------- */
  function applyTheme(name) {
    document.documentElement.dataset.theme = name;
    window.dispatchEvent(new Event("amv:themechange"));
  }
  applyTheme(C.theme.active || "violet");

  $("#themeToggle")?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "violet" ? "gold" : "violet";
    applyTheme(next);
    // persist choice for the visitor session (not published)
    try {
      const saved = JSON.parse(localStorage.getItem(window.AMV.KEY) || "{}");
      saved.theme = { active: next };
      localStorage.setItem(window.AMV.KEY, JSON.stringify(saved));
    } catch (e) {}
  });

  /* ---------------- RENDER: profile / hero ---------------- */
  $("#brandName").textContent = C.meta.siteName || "AM Visuals";
  $("#brandMark").textContent = (C.profile.name || "AM").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  $("#heroName").innerHTML = esc(C.profile.name);
  $("#heroRole").innerHTML = `A professional <b>${esc(C.profile.role)}</b>`;
  $("#heroTag").textContent = C.profile.tagline;
  $("#availability").textContent = C.profile.availability || "Available";

  /* ---------------- RENDER: stats ---------------- */
  $("#stats").innerHTML = C.stats.map(s => `
    <div class="stat glass reveal">
      <div class="num"><span>${esc(s.value)}</span></div>
      <div class="lbl">${esc(s.label)}</div>
    </div>`).join("");

  /* ---------------- RENDER: services ---------------- */
  $("#services").innerHTML = C.services.map((s, i) => `
    <div class="svc glass reveal d${(i % 3) + 1}">
      <div class="ico">${esc(s.icon)}</div>
      <h3>${esc(s.title)}</h3>
      <p>${esc(s.text)}</p>
    </div>`).join("");

  /* ---------------- RENDER: work + filters ---------------- */
  const workGrid = $("#workGrid");
  const filterBar = $("#filters");
  let activeCat = "All";

  filterBar.innerHTML = C.categories.map(c =>
    `<button class="filter ${c === "All" ? "active" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`
  ).join("");

  function renderWork() {
    const items = C.work.filter(w => activeCat === "All" || w.category === activeCat);
    if (!items.length) {
      workGrid.innerHTML = `<div class="work-empty glass">No videos in this category yet. Add them from the dashboard.</div>`;
      return;
    }
    workGrid.innerHTML = items.map(w => {
      const thumb = w.youtubeId ? ytThumb(w.youtubeId) : "";
      // onerror: if the thumbnail is slow/blocked/deleted, hide the broken img
      // and let the branded gradient backdrop + play button show instead.
      const thumbHtml = thumb
        ? `<img src="${thumb}" alt="${esc(w.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">`
        : `<div style="width:100%;height:100%;display:grid;place-items:center;color:var(--muted);font-size:2rem">🎬</div>`;
      return `
      <div class="work-card glass reveal" data-yt="${esc(w.youtubeId)}" data-title="${esc(w.title)}">
        <div class="work-thumb">
          ${thumbHtml}
          <div class="play"><span>▶</span></div>
        </div>
        <div class="work-body">
          <div class="cat">${esc(w.category)}</div>
          <h3>${esc(w.title)}</h3>
          <p>${esc(w.description)}</p>
        </div>
      </div>`;
    }).join("");
    observeReveals();
    $$(".work-card", workGrid).forEach(card => {
      card.addEventListener("click", () => {
        const yt = card.dataset.yt;
        if (yt) openModal(yt);
      });
    });
  }

  filterBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter");
    if (!btn) return;
    $$(".filter", filterBar).forEach(f => f.classList.remove("active"));
    btn.classList.add("active");
    activeCat = btn.dataset.cat;
    renderWork();
  });
  renderWork();

  /* ---------------- RENDER: about ---------------- */
  $("#aboutBio").textContent = C.profile.bio;
  const photoBox = $("#aboutPhoto");
  const photoInner = C.profile.photo
    ? `<img src="${esc(C.profile.photo)}" alt="${esc(C.profile.name)}">`
    : `<div class="ph">📷</div>`;
  photoBox.innerHTML = photoInner +
    `<div class="badge glass" id="aboutBadge"><b>${esc(C.profile.name)}</b><br>` +
    `<span style="color:var(--muted)">${esc(C.profile.location)}</span></div>`;
  $("#aboutChips").innerHTML = C.categories.filter(c => c !== "All")
    .map(c => `<span class="chip">${esc(c)}</span>`).join("");

  /* ---------------- RENDER: contact ---------------- */
  $("#contactCta").textContent = C.contact.cta;
  const mail = C.contact.email;
  $("#contactBtns").innerHTML = `
    ${mail ? `<a class="btn btn-primary" href="mailto:${esc(mail)}">✉ Email Me</a>` : ""}
    ${C.contact.phone ? `<a class="btn btn-ghost" href="tel:${esc(C.contact.phone)}">📞 ${esc(C.contact.phone)}</a>` : ""}`;
  $("#socials").innerHTML = C.contact.socials.filter(s => s.url)
    .map(s => `<a class="social" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.platform)} ↗</a>`).join("");

  $("#footerName").textContent = C.profile.name;
  $("#year").textContent = new Date().getFullYear();

  /* ---------------- VIDEO MODAL ---------------- */
  const modal = $("#modal");
  const modalFrame = $("#modalFrame");
  function openModal(id) {
    modalFrame.innerHTML = `<iframe src="${ytEmbed(id, "&autoplay=1")}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
    modal.classList.add("open");
  }
  function closeModal() { modal.classList.remove("open"); modalFrame.innerHTML = ""; }
  $("#modalClose").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  /* ---------------- ANALOG TV INTRO ---------------- */
  const stage = $("#tvStage");
  const tv = $("#tv");
  const tvScreen = $("#tvScreen");
  const introSeenKey = "amvisuals_intro_seen";

  function bootTv() {
    if (!C.intro.enabled) { stage.classList.add("hidden"); return; }
    $("#tvHintH").textContent = C.intro.heading || "PRESS PLAY";
    $("#tvHintS").textContent = C.intro.subheading || "";

    const start = () => {
      stage.classList.add("enlarged");
      setTimeout(() => {
        tv.classList.add("on");
        if (C.intro.youtubeId) {
          tvScreen.innerHTML = `<iframe src="${ytEmbed(C.intro.youtubeId, "&autoplay=1")}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
        } else {
          tvScreen.innerHTML = `<div style="width:100%;height:100%;display:grid;place-items:center;color:#666;text-align:center;padding:20px">Set your intro video ID<br>from the dashboard</div>`;
        }
      }, 700);
    };

    // click TV to power on
    tv.addEventListener("click", (e) => {
      if (e.target.closest(".tv-skip")) return;
      if (!tv.classList.contains("on")) start();
    });

    if (C.intro.autoOpen) setTimeout(start, 1400);
  }

  function closeIntro() {
    stage.classList.add("hidden");
    tvScreen.innerHTML = "";
    sessionStorage.setItem(introSeenKey, "1");
    document.body.style.overflow = "";
  }
  $("#tvSkip").addEventListener("click", closeIntro);
  $("#tvEnter").addEventListener("click", closeIntro);

  // Only show intro once per session
  if (sessionStorage.getItem(introSeenKey)) {
    stage.classList.add("hidden");
  } else {
    document.body.style.overflow = "hidden";
    bootTv();
  }

  /* ---------------- NAV scroll + burger ---------------- */
  const nav = $("#nav");
  addEventListener("scroll", () => {
    nav.classList.toggle("scrolled", window.scrollY > 40);
  }, { passive: true });

  $("#burger").addEventListener("click", () => {
    const links = $("#navLinks");
    const open = links.style.display === "flex";
    Object.assign(links.style, open ? { display: "" } : {
      display: "flex", position: "absolute", top: "70px", right: "20px",
      flexDirection: "column", background: "var(--bg-2)", padding: "20px 26px",
      borderRadius: "16px", border: "1px solid var(--border)", gap: "18px",
    });
  });

  /* ---------------- REVEAL on scroll ---------------- */
  observeReveals();

  /* ---------------- Loader off ---------------- */
  addEventListener("load", () => setTimeout(() => $("#loader")?.classList.add("done"), 400));
  setTimeout(() => $("#loader")?.classList.add("done"), 2500); // safety
})();
