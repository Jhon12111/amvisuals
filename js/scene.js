/* =========================================================================
   AM VISUALS — 3D Background: "Floating Edit Tools"
   Recognisable editing tools (trim, hand, camera, erase, play, pen, zoom,
   magnet, audio, clapper, timer) floating as glass chips at varied depths,
   with gentle bob, drift, mouse parallax and scroll drift. Theme-tinted.
   Falls back silently if THREE / WebGL is unavailable.
   ========================================================================= */
(function () {
  if (typeof THREE === "undefined") return;
  const canvas = document.getElementById("bg-canvas");
  if (!canvas) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, 0, 20);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function accentRGBA(a) {
    const c = new THREE.Color(css("--accent") || "#ffc23c");
    return `rgba(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0},${a})`;
  }
  let borderColor = accentRGBA(0.55);

  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  /* draw a tool glyph + its NAME on a glass chip so it's obvious what it is */
  function toolTexture(emoji, label) {
    const S = 256;
    const c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d");
    // glass chip
    g.fillStyle = "rgba(16,11,6,0.82)"; roundRect(g, 18, 24, S - 36, S - 78, 40); g.fill();
    g.lineWidth = 3.5; g.strokeStyle = borderColor; roundRect(g, 18, 24, S - 36, S - 78, 40); g.stroke();
    // top highlight
    g.fillStyle = "rgba(255,240,210,0.10)"; roundRect(g, 24, 30, S - 48, 60, 30); g.fill();
    // glyph
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = '104px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",serif';
    g.fillText(emoji, S / 2, 118);
    // label
    g.font = '700 30px "Space Grotesk","Segoe UI",sans-serif';
    g.fillStyle = accentRGBA(1);
    g.fillText(label.toUpperCase(), S / 2, 196);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }

  const TOOLS = [
    ["✂️", "Trim"], ["✋", "Hand"], ["🎥", "Camera"], ["🧽", "Erase"], ["▶️", "Play"],
    ["✏️", "Pen"], ["🔍", "Zoom"], ["🧲", "Snap"], ["🔊", "Audio"], ["🎬", "Cut"], ["⏱️", "Speed"],
  ];
  const group = new THREE.Group();
  scene.add(group);
  const chips = [];
  const rand = (a, b) => a + Math.random() * (b - a);

  // spread across an oval ring so the centre stays clear but each chip is clearly on-screen
  TOOLS.forEach((tl, i) => {
    const tex = toolTexture(tl[0], tl[1]);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: rand(0.8, 1.0), depthWrite: false });
    const sp = new THREE.Sprite(mat);
    const ang = (i / TOOLS.length) * Math.PI * 2 + rand(-0.2, 0.2);
    const rad = rand(8, 12);
    const depth = rand(-1, -9);
    const scl = 3.4 + depth * 0.06;
    sp.position.set(Math.cos(ang) * rad * 1.35, Math.sin(ang) * rad * 0.78, depth);
    sp.scale.set(scl, scl, 1);
    group.add(sp);
    chips.push({ sp, tl, base: sp.position.clone(), phase: rand(0, 6.28), spd: rand(0.3, 0.7), amp: rand(0.4, 1.0), mat });
  });

  /* faint dust for depth */
  const pN = 90, pg = new THREE.BufferGeometry(), pa = new Float32Array(pN * 3);
  for (let i = 0; i < pN * 3; i++) pa[i] = (Math.random() - 0.5) * 46;
  pg.setAttribute("position", new THREE.BufferAttribute(pa, 3));
  const pm = new THREE.PointsMaterial({ color: new THREE.Color(css("--accent") || "#ffc23c"), size: 0.045, transparent: true, opacity: 0.3, depthWrite: false });
  scene.add(new THREE.Points(pg, pm));

  /* interaction */
  const m = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", e => { m.tx = (e.clientX / innerWidth - .5) * 2; m.ty = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
  let scrollY = 0;
  addEventListener("scroll", () => { scrollY = window.scrollY || 0; }, { passive: true });
  addEventListener("resize", () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  window.addEventListener("amv:themechange", () => {
    borderColor = accentRGBA(0.55);
    chips.forEach(ch => { if (ch.mat.map) ch.mat.map.dispose(); ch.mat.map = toolTexture(ch.tl[0], ch.tl[1]); ch.mat.needsUpdate = true; });
    pm.color.copy(new THREE.Color(css("--accent") || "#ffc23c"));
  });

  /* animate */
  let t = 0;
  function animate() {
    requestAnimationFrame(animate);
    t += 0.01;
    chips.forEach(ch => {
      ch.sp.position.y = ch.base.y + Math.sin(t * ch.spd + ch.phase) * ch.amp;
      ch.sp.position.x = ch.base.x + Math.cos(t * ch.spd * 0.7 + ch.phase) * ch.amp * 0.5;
      ch.sp.material.rotation = Math.sin(t * 0.3 + ch.phase) * 0.12;
    });
    m.x += (m.tx - m.x) * 0.05; m.y += (m.ty - m.y) * 0.05;
    group.rotation.y = m.x * 0.14;
    group.rotation.x = m.y * 0.1;
    group.position.y = -scrollY * 0.005;
    camera.lookAt(0, group.position.y * 0.5, 0);
    renderer.render(scene, camera);
  }
  animate();
})();
