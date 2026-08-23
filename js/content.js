/* =========================================================================
   AMVISUALS — Content Store
   -------------------------------------------------------------------------
   Ei file e default content thake. Dashboard theke jekono change korle seta
   browser er localStorage e save hoy. "Publish" korle notun content.js
   download hoy — seta hosting e replace korle sobar jonno live hoye jay.
   ========================================================================= */

window.DEFAULT_CONTENT = {
  meta: {
    version: 1,
    siteName: "AM Visuals",
  },

  profile: {
    name: "Ashik Mahmud",
    role: "Video Editor",
    tagline: "Talking Head · Long Form · Faceless Documentary",
    bio: "Professional video editor specializing in high-retention talking head content, cinematic long-form storytelling, and faceless documentary edits. I turn raw footage into scroll-stopping stories that keep audiences watching till the last frame.",
    // photo: paste a direct image URL, or upload from the dashboard (stored as data URL)
    photo: "",
    location: "Bangladesh",
    availability: "Available for new projects",
  },

  // Analog TV intro — plays on first entry
  // NOTE: default is a copyright-free placeholder film. Swap it from the
  //       dashboard (TV Intro tab) with your own reel.
  intro: {
    enabled: true,
    youtubeId: "R6MlUcmOul8", // placeholder (Tears of Steel) — replace with your reel
    autoOpen: true,           // TV automatically opens & enlarges on entry
    heading: "PRESS PLAY",
    subheading: "Reel of the year",
  },

  // Theme: "violet" (dark purple + blue + glow) or "gold" (dark yellow + black + glow)
  theme: {
    active: "violet",
  },

  stats: [
    { value: "8+",   label: "Years Editing" },
    { value: "500+", label: "Videos Delivered" },
    { value: "120M+",label: "Views Generated" },
    { value: "60+",  label: "Happy Clients" },
  ],

  categories: ["All", "Talking Head", "Long Form", "Faceless Documentary"],

  work: [
    // NOTE: default videos below are copyright-free placeholder films.
    //       Replace each with your own from the dashboard (Videos tab).
    {
      id: "w1",
      title: "The Discipline Blueprint",
      category: "Talking Head",
      youtubeId: "aqz-KE-bpKQ", // placeholder
      description: "High-retention talking head edit with dynamic b-roll and kinetic captions.",
    },
    {
      id: "w2",
      title: "Empires That Vanished",
      category: "Faceless Documentary",
      youtubeId: "Y-rmzh0PI3c", // placeholder
      description: "Cinematic faceless documentary — archival grade, sound design, pacing.",
    },
    {
      id: "w3",
      title: "48 Hours In Tokyo",
      category: "Long Form",
      youtubeId: "eRsGyueVLvQ", // placeholder
      description: "Long-form narrative edit with color grade and story-driven structure.",
    },
    {
      id: "w4",
      title: "Mind Over Matter",
      category: "Talking Head",
      youtubeId: "R6MlUcmOul8", // placeholder
      description: "Punchy talking-head cut with pattern interrupts and motion graphics.",
    },
    {
      id: "w5",
      title: "The Silent Ocean",
      category: "Faceless Documentary",
      youtubeId: "WhWc3b3KhnY", // placeholder
      description: "Voice-over documentary with immersive sound design and grade.",
    },
    {
      id: "w6",
      title: "Founders' Journey",
      category: "Long Form",
      youtubeId: "Y-rmzh0PI3c", // placeholder
      description: "Story-driven long-form edit built for watch-time retention.",
    },
  ],

  services: [
    { icon: "🎙️", title: "Talking Head", text: "Retention-first edits with captions, b-roll, and pattern interrupts that hold attention." },
    { icon: "🎬", title: "Long Form", text: "Cinematic storytelling, color grading, and pacing for documentaries and vlogs." },
    { icon: "🕵️", title: "Faceless Documentary", text: "Voice-over driven, archival-style edits with immersive sound design." },
  ],

  contact: {
    email: "access@coreframemedia.com",
    phone: "",
    cta: "Let's build something worth watching.",
    socials: [
      { platform: "YouTube",   url: "" },
      { platform: "Instagram", url: "" },
      { platform: "LinkedIn",  url: "" },
      { platform: "Fiverr",    url: "" },
    ],
  },
};

/* ---- Runtime loader: merges saved localStorage content over defaults ---- */
window.AMV = (function () {
  const KEY = "amvisuals_content_v1";

  function deepMerge(base, over) {
    if (Array.isArray(over)) return over.slice();
    if (over && typeof over === "object") {
      const out = Array.isArray(base) ? [] : { ...base };
      for (const k in over) out[k] = deepMerge(base ? base[k] : undefined, over[k]);
      return out;
    }
    return over === undefined ? base : over;
  }

  function load() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    return saved ? deepMerge(window.DEFAULT_CONTENT, saved) : structuredClone(window.DEFAULT_CONTENT);
  }

  function save(content) {
    localStorage.setItem(KEY, JSON.stringify(content));
  }

  function reset() {
    localStorage.removeItem(KEY);
  }

  return { KEY, load, save, reset, deepMerge };
})();
