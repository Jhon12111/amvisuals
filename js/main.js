/* =========================================================================
   AM VISUALS — Main site logic
   Scroll-driven analog-TV hero · split-text · tilt hovers · spotlight ·
   gold/ember theme · content rendered from the AMV store.
   ========================================================================= */
(function () {
  const C = window.AMV.load();
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, m => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const ytThumb = (id) => id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
  const ytEmbed = (id, extra = "") => `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&playsinline=1${extra}`;
  const THEMES = ["gold", "ember"];

  /* ---- reveal observer (declared early) ---- */
  let io;
  function observeReveals() {
    if (!io) io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
    $$(".reveal:not(.in)").forEach(el => io.observe(el));
  }

  /* ---------------- THEME ---------------- */
  function applyTheme(name) {
    document.documentElement.dataset.theme = name;
    window.dispatchEvent(new Event("amv:themechange"));
  }
  applyTheme(THEMES.includes(C.theme.active) ? C.theme.active : "gold");
  $("#themeToggle").addEventListener("click", () => {
    const cur = document.documentElement.dataset.theme;
    const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
    applyTheme(next);
    try { const s = JSON.parse(localStorage.getItem(window.AMV.KEY) || "{}"); s.theme = { active: next }; localStorage.setItem(window.AMV.KEY, JSON.stringify(s)); } catch (e) {}
  });

  /* ---------------- PROFILE / HERO ---------------- */
  $("#brandName").textContent = C.meta.siteName || "AM Visuals";
  $("#brandMark").textContent = (C.profile.name || "AM").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  $("#heroRole").innerHTML = `A professional <b>${esc(C.profile.role)}</b>`;
  $("#heroTag").textContent = C.profile.tagline;
  $("#availability").textContent = C.profile.availability || "Available";

  // split-text hero name
  (function splitName() {
    const el = $("#heroName");
    const text = C.profile.name || "";
    el.textContent = "";
    [...text].forEach((c, i) => {
      const s = document.createElement("span");
      s.className = "ch"; s.textContent = c === " " ? " " : c;
      s.style.animationDelay = (0.5 + i * 0.045) + "s";
      el.appendChild(s);
    });
  })();

  /* ---------------- STATS ---------------- */
  $("#stats").innerHTML = C.stats.map(s => `
    <div class="stat glass reveal"><div class="num"><span>${esc(s.value)}</span></div><div class="lbl">${esc(s.label)}</div></div>`).join("");

  /* ---------------- SERVICES ---------------- */
  $("#servicesGrid").innerHTML = C.services.map((s, i) => `
    <div class="svc glass reveal d${(i % 3) + 1}">
      <span class="svc-idx">${String(i + 1).padStart(2, "0")}</span>
      <div class="ico">${esc(s.icon)}</div>
      <h3>${esc(s.title)}</h3>
      <p>${esc(s.text)}</p>
      <span class="svc-line"></span>
    </div>`).join("");

  /* ---------------- WORK + FILTERS ---------------- */
  const workGrid = $("#workGrid"), filterBar = $("#filters");
  let activeCat = "All";
  filterBar.innerHTML = C.categories.map(c => `<button class="filter ${c === "All" ? "active" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");

  function renderWork() {
    const items = C.work.filter(w => activeCat === "All" || w.category === activeCat);
    if (!items.length) { workGrid.innerHTML = `<div class="work-empty glass">No videos here yet. Add them from the dashboard.</div>`; return; }
    workGrid.innerHTML = items.map(w => {
      const thumb = w.youtubeId ? ytThumb(w.youtubeId) : "";
      const t = thumb ? `<img src="${thumb}" alt="${esc(w.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : "";
      return `<div class="work-card glass reveal" data-yt="${esc(w.youtubeId)}">
        <div class="work-thumb">${t}
          <span class="work-chip">${esc(w.category)}</span>
          <span class="work-badge">▶</span>
          <div class="work-hover"><span class="wh-play">▶</span><span class="wh-text">Watch Reel</span></div>
        </div>
        <div class="work-body"><h3>${esc(w.title)}</h3><p>${esc(w.description)}</p></div></div>`;
    }).join("");
    observeReveals();
    $$(".work-card", workGrid).forEach(card => {
      card.addEventListener("click", () => { if (card.dataset.yt) openModal(card.dataset.yt); });
      attachTilt(card);
    });
  }
  filterBar.addEventListener("click", e => {
    const b = e.target.closest(".filter"); if (!b) return;
    $$(".filter", filterBar).forEach(f => f.classList.remove("active"));
    b.classList.add("active"); activeCat = b.dataset.cat; renderWork();
  });
  renderWork();

  /* ---------------- ABOUT ---------------- */
  $("#aboutBio").textContent = C.profile.bio;
  const photoInner = C.profile.photo ? `<img src="${esc(C.profile.photo)}" alt="${esc(C.profile.name)}">` : `<div class="ph">📷</div>`;
  $("#aboutPhoto").innerHTML = photoInner + `<div class="badge glass"><b>${esc(C.profile.name)}</b><br><span style="color:var(--muted)">${esc(C.profile.location)}</span></div>`;
  $("#aboutChips").innerHTML = C.categories.filter(c => c !== "All").map(c => `<span class="chip">${esc(c)}</span>`).join("");

  /* ---------------- CONTACT ---------------- */
  $("#contactCta").textContent = C.contact.cta;
  $("#contactBtns").innerHTML = `${C.contact.email ? `<a class="btn btn-primary" href="mailto:${esc(C.contact.email)}">✉ Email Me</a>` : ""}${C.contact.phone ? `<a class="btn btn-ghost" href="tel:${esc(C.contact.phone)}">📞 ${esc(C.contact.phone)}</a>` : ""}`;
  $("#socials").innerHTML = C.contact.socials.filter(s => s.url).map(s => `<a class="social" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.platform)} ↗</a>`).join("");
  $("#footerName").textContent = C.profile.name;
  $("#year").textContent = new Date().getFullYear();

  /* ---------------- VIDEO MODAL ---------------- */
  const modal = $("#modal"), modalFrame = $("#modalFrame");
  function openModal(id) { modalFrame.innerHTML = `<iframe src="${ytEmbed(id, "&autoplay=1")}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`; modal.classList.add("open"); }
  function closeModal() { modal.classList.remove("open"); modalFrame.innerHTML = ""; }
  $("#modalClose").addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  /* =========================================================================
     ANALOG TV HERO — plays once on load, scroll rotates it up & away
     ========================================================================= */
  const tv = $("#tv"), tvScreen = $("#tvScreen"), tvScroll = $("#tvScroll");
  const heroStage = $("#heroStage"), heroCopy = $("#heroCopy"), heroHint = $("#heroHint");
  const tvClick = $("#tvClick"), ppIcon = $("#ppIcon");
  let player = null, muted = true, paused = false, playing = false;

  function setPlaying(v) {
    playing = v;
    tv.classList.toggle("paused", !v);
    if (ppIcon) ppIcon.textContent = v ? "❚❚" : "▶";
  }

  // load the YouTube IFrame Player API once, then run cb
  function loadYT(cb) {
    if (window.YT && window.YT.Player) return cb();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (prev) try { prev(); } catch (e) {} cb(); };
    if (!document.getElementById("yt-api")) {
      const s = document.createElement("script");
      s.id = "yt-api"; s.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(s);
    }
  }

  function powerOn() {
    if (!(C.intro && C.intro.youtubeId)) {
      tvScreen.innerHTML = `<div style="width:100%;height:100%;display:grid;place-items:center;color:#8a7f68;text-align:center;padding:20px;font-size:.9rem">Set your intro video<br>from the dashboard</div>`;
      setTimeout(() => tv.classList.add("on"), 550);
      return;
    }
    loadYT(() => {
      player = new YT.Player("tvScreen", {
        videoId: C.intro.youtubeId,
        playerVars: { autoplay: 1, mute: 1, controls: 0, rel: 0, modestbranding: 1, playsinline: 1, loop: 0, fs: 0, disablekb: 1, iv_load_policy: 3 },
        events: {
          onReady: (e) => { try { e.target.mute(); e.target.playVideo(); } catch (x) {} tv.classList.add("on"); setPlaying(true); },
          onStateChange: (e) => {
            if (e.data === 1) setPlaying(true);            // playing
            else if (e.data === 2 || e.data === 0) setPlaying(false); // paused / ended
          },
        },
      });
    });
  }
  setTimeout(powerOn, 900); // let the fly-in read first

  // click the screen to toggle play / pause
  tvClick.addEventListener("click", () => {
    if (!player) return;
    try {
      if (playing) { player.pauseVideo(); }
      else { player.playVideo(); paused = false; }
    } catch (x) {}
  });

  // Bulletproof "play once": pause the reel as soon as the hero scrolls out of view.
  const heroEl = document.querySelector(".hero");
  if (heroEl && "IntersectionObserver" in window) {
    const hio = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting || e.intersectionRatio < 0.4) {
          if (player && typeof player.pauseVideo === "function") { paused = true; try { player.pauseVideo(); } catch (x) {} }
        }
      });
    }, { threshold: [0, 0.4, 0.8] });
    hio.observe(heroEl);
  }

  // sound toggle (robust via player API)
  $("#tvSound").addEventListener("click", (e) => {
    e.stopPropagation();
    if (!player) return;
    muted = !muted;
    try {
      if (muted) { player.mute(); }
      else { player.unMute(); player.playVideo(); paused = false; }
    } catch (x) {}
    $("#tvSound").textContent = muted ? "🔇" : "🔊";
  });

  /* ---- scroll-driven transform ---- */
  function onScroll() {
    const vh = innerHeight || 800;
    const p = clamp((window.scrollY || 0) / vh, 0, 1);
    // TV rises + tilts up gently + fades (cleaner, less disorienting)
    tvScroll.style.transform = `translateY(${-p * 82}%) translateZ(${-p * 180}px) rotateX(${-p * 40}deg) scale(${1 - p * 0.1})`;
    tvScroll.style.opacity = `${clamp(1 - p * 1.3, 0, 1)}`;
    heroCopy.style.transform = `translateY(${p * 40}px)`;
    heroCopy.style.opacity = `${clamp(1 - p * 1.4, 0, 1)}`;
    // once past the hero, fully remove the fixed stage from hit-testing so it
    // can't block clicks on the sections below
    heroStage.classList.toggle("gone", p > 0.82);
    heroHint.style.opacity = p > 0.04 ? "0" : "0.75";
    // pause once when scrolled away — it won't auto-resume (plays once)
    if (p > 0.9 && !paused && player && typeof player.pauseVideo === "function") { paused = true; try { player.pauseVideo(); } catch (x) {} }
    // nav bg
    $("#nav").classList.toggle("scrolled", (window.scrollY || 0) > 40);
  }
  tvScroll.style.transformOrigin = "center bottom";
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* =========================================================================
     Micro-interactions
     ========================================================================= */
  // 3D tilt on hover for cards
  function attachTilt(el) {
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect();
      const rx = ((e.clientY - r.top) / r.height - 0.5) * -8;
      const ry = ((e.clientX - r.left) / r.width - 0.5) * 8;
      el.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-8px)`;
    });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  }
  $$(".svc").forEach(attachTilt);

  // spotlight follows cursor
  const spot = $("#spot");
  addEventListener("pointermove", e => { spot.style.left = e.clientX + "px"; spot.style.top = e.clientY + "px"; spot.style.opacity = ".12"; }, { passive: true });

  /* ---- nav burger ---- */
  $("#burger").addEventListener("click", () => {
    const links = $("#navLinks");
    const open = links.style.display === "flex";
    Object.assign(links.style, open ? { display: "" } : {
      display: "flex", position: "absolute", top: "70px", right: "20px", flexDirection: "column",
      background: "var(--bg-2)", padding: "20px 26px", borderRadius: "16px", border: "1px solid var(--border)", gap: "18px",
    });
  });

  /* ---------------- SKILLS MARQUEE ---------------- */
  (function marquee() {
    const track = $("#marqueeTrack");
    if (!track) return;
    const items = ["Video Editing", "Color Grading", "Sound Design", "Motion Graphics",
      "Storytelling", "Retention Editing", "Premiere Pro", "After Effects", "DaVinci Resolve"];
    const chunk = items.map(x => `<span class="mq-item">${esc(x)}</span><span class="mq-dot">✦</span>`).join("");
    track.innerHTML = chunk + chunk; // duplicated for a seamless loop
  })();

  /* ---------------- SCROLL PROGRESS BAR ---------------- */
  const scrollbar = $("#scrollbar");
  function updateProgress() {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const pct = max > 0 ? (h.scrollTop || document.body.scrollTop) / max : 0;
    if (scrollbar) scrollbar.style.transform = `scaleX(${clamp(pct, 0, 1)})`;
  }
  addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  /* ---------------- ACTIVE NAV LINK ---------------- */
  (function activeNav() {
    const links = $$("#navLinks a");
    const map = {};
    links.forEach(a => { const id = a.getAttribute("href").slice(1); if (id) map[id] = a; });
    const secObs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          links.forEach(l => l.classList.remove("active"));
          map[e.target.id]?.classList.add("active");
        }
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    ["work", "services", "about", "contact"].forEach(id => { const s = document.getElementById(id); if (s) secObs.observe(s); });
  })();

  observeReveals();
  addEventListener("load", () => setTimeout(() => $("#loader")?.classList.add("done"), 300));
  setTimeout(() => $("#loader")?.classList.add("done"), 2500);
})();
