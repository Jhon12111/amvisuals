/* =========================================================================
   AM VISUALS — 3D Background: "The Edit Suite"
   A stylised video-editing app that assembles from separate parts:
   a preview monitor, timeline tracks with clip blocks, a sweeping playhead,
   media bin + effects panels. Explodes on load then snaps together, then
   floats with mouse parallax + scroll drift. Theme-reactive (gold/ember).
   Falls back silently if THREE / WebGL is unavailable.
   ========================================================================= */
(function () {
  if (typeof THREE === "undefined") return;
  const canvas = document.getElementById("bg-canvas");
  if (!canvas) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, 0, 22);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  /* ---- theme colours from CSS vars ---- */
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function themeCols() {
    return {
      gold: new THREE.Color(css("--accent") || "#ffc23c"),
      amber: new THREE.Color(css("--accent-2") || "#ff8a1e"),
      cream: new THREE.Color(css("--accent-3") || "#ffe6a0"),
      panel: new THREE.Color("#140f08"),
    };
  }
  let C = themeCols();

  /* ---- lights ---- */
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.PointLight(C.gold.getHex(), 1.4, 120);
  key.position.set(10, 14, 24); scene.add(key);
  const rim = new THREE.PointLight(C.amber.getHex(), 1.0, 120);
  rim.position.set(-16, -10, 10); scene.add(rim);

  /* ---- the rig ---- */
  const rig = new THREE.Group();
  scene.add(rig);
  const parts = [];       // { mesh, hp:Vector3, hr:Euler, ep:Vector3, er:Euler }
  const emissives = [];   // materials to recolor on theme change

  function rand(a, b) { return a + Math.random() * (b - a); }

  function panelMat(color, emi) {
    const m = new THREE.MeshStandardMaterial({
      color, emissive: emi || 0x000000, emissiveIntensity: emi ? 0.9 : 0.0,
      metalness: 0.4, roughness: 0.55, transparent: true, opacity: 0.96,
    });
    if (emi) emissives.push(m);
    return m;
  }
  // rounded-ish panel via box
  function box(w, h, d) { return new THREE.BoxGeometry(w, h, d); }

  function addPart(mesh, x, y, z, rx, ry, rz) {
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    rig.add(mesh);
    parts.push({
      mesh,
      hp: mesh.position.clone(),
      hr: mesh.rotation.clone(),
      ep: new THREE.Vector3(x + rand(-26, 26), y + rand(-20, 20), z + rand(-30, 24)),
      er: new THREE.Euler(rand(-3, 3), rand(-3, 3), rand(-3, 3)),
    });
  }
  function edge(w, h, d, x, y, z) {
    // glowing frame outline using a slightly larger wireframe box
    const g = new THREE.EdgesGeometry(box(w, h, d));
    const mat = new THREE.LineBasicMaterial({ color: C.gold, transparent: true, opacity: 0.5 });
    emissives.push(mat);
    const l = new THREE.LineSegments(g, mat);
    addPart(l, x, y, z);
    return l;
  }

  /* ===== 1) PREVIEW MONITOR (top) ===== */
  const mon = new THREE.Mesh(box(11, 6.4, 0.4), panelMat(C.panel));
  addPart(mon, 0, 3.6, 0);
  // screen glow inset
  const screen = new THREE.Mesh(box(10, 5.4, 0.1), panelMat(0x0b0906, C.amber.getHex()));
  screen.material.emissiveIntensity = 0.25;
  addPart(screen, 0, 3.6, 0.28);
  edge(11, 6.4, 0.4, 0, 3.6, 0);

  /* ===== 2) TIMELINE base (bottom) ===== */
  const tl = new THREE.Mesh(box(15.5, 5.2, 0.35), panelMat(C.panel));
  addPart(tl, 0, -4.2, 0);
  edge(15.5, 5.2, 0.35, 0, -4.2, 0);

  /* ===== 3) TIMELINE TRACKS + CLIPS ===== */
  const TRACKS = 4, trackH = 0.9, top = -2.6;
  const clipShades = [C.gold, C.amber, C.cream];
  for (let t = 0; t < TRACKS; t++) {
    const y = top - t * (trackH + 0.18);
    // faint track lane
    const lane = new THREE.Mesh(box(14.4, trackH, 0.12), panelMat(0x1a130a));
    addPart(lane, 0, y, 0.24);
    // clips of random widths across the lane
    let x = -6.9;
    while (x < 6.6) {
      const w = rand(1.1, 3.0);
      if (x + w > 7) break;
      const shade = clipShades[((t + Math.floor(x)) % clipShades.length + clipShades.length) % clipShades.length];
      const clip = new THREE.Mesh(box(w - 0.14, trackH - 0.18, 0.22), panelMat(0x120d07, shade.getHex()));
      clip.material.emissiveIntensity = 0.55;
      addPart(clip, x + w / 2, y, 0.42);
      x += w + rand(0.12, 0.5);
    }
  }

  /* ===== 4) PLAYHEAD (sweeps across timeline) ===== */
  const playhead = new THREE.Mesh(box(0.08, 5.4, 0.5), panelMat(0xfff2cf, C.cream.getHex()));
  playhead.material.emissiveIntensity = 1.4;
  addPart(playhead, -7, -4.0, 0.6);
  const phHome = playhead.position.clone();

  /* ===== 5) SIDE PANELS: media bin (L) + effects (R) ===== */
  const bin = new THREE.Mesh(box(2.4, 6.4, 0.3), panelMat(C.panel));
  addPart(bin, -8.9, 3.4, -0.4, 0, 0.5, 0);
  edge(2.4, 6.4, 0.3, -8.9, 3.4, -0.4);
  for (let i = 0; i < 4; i++) { // thumbnails in bin
    const th = new THREE.Mesh(box(1.7, 1.0, 0.14), panelMat(0x120d07, clipShades[i % 3].getHex()));
    th.material.emissiveIntensity = 0.4;
    addPart(th, -8.9, 5.2 - i * 1.35, -0.2, 0, 0.5, 0);
  }
  const fx = new THREE.Mesh(box(2.2, 6.4, 0.3), panelMat(C.panel));
  addPart(fx, 8.9, 3.4, -0.4, 0, -0.5, 0);
  edge(2.2, 6.4, 0.3, 8.9, 3.4, -0.4);

  /* ===== 6) TOOLBAR buttons ===== */
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(box(0.7, 0.7, 0.25), panelMat(0x161009, C.gold.getHex()));
    b.material.emissiveIntensity = 0.5;
    addPart(b, -3 + i * 1.2, 7.4, 0.2);
  }

  /* ---- init: place parts at exploded start ---- */
  parts.forEach(p => { p.mesh.position.copy(p.ep); p.mesh.rotation.copy(p.er); p.mesh.material && (p.mesh.material.opacity = 0); });

  /* ---- interaction ---- */
  const m = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", e => { m.tx = (e.clientX / innerWidth - .5) * 2; m.ty = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
  let scrollY = 0;
  addEventListener("scroll", () => { scrollY = window.scrollY || 0; }, { passive: true });
  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
  window.addEventListener("amv:themechange", () => {
    C = themeCols();
    emissives.forEach(mat => { if (mat.emissive) mat.emissive.copy(C.gold); if (mat.color && mat.isLineBasicMaterial) mat.color.copy(C.gold); });
    key.color.copy(C.gold); rim.color.copy(C.amber);
  });

  /* ---- animate ---- */
  let t = 0, asm = 0;
  const ease = x => 1 - Math.pow(1 - x, 3);
  function animate() {
    requestAnimationFrame(animate);
    t += 0.01;
    if (asm < 1) asm = Math.min(1, asm + 0.008);   // assembly progress
    const e = ease(asm);

    parts.forEach((p, i) => {
      // lerp exploded -> home
      p.mesh.position.lerpVectors(p.ep, p.hp, e);
      p.mesh.rotation.x = p.er.x + (p.hr.x - p.er.x) * e;
      p.mesh.rotation.y = p.er.y + (p.hr.y - p.er.y) * e;
      p.mesh.rotation.z = p.er.z + (p.hr.z - p.er.z) * e;
      if (p.mesh.material) p.mesh.material.opacity = (p.mesh.material.userData?.base ?? 0.96) * e * (p.mesh.type === "LineSegments" ? 0.55 : 1);
      // gentle idle bob once assembled
      if (asm > .98) p.mesh.position.y += Math.sin(t + i) * 0.006;
    });

    // playhead sweep (only after assembled)
    if (asm > .98) {
      const sweep = ((t * 0.28) % 1);
      playhead.position.x = -7 + sweep * 14;
      playhead.position.y = phHome.y;
    }

    // rig parallax + scroll drift + slow turn
    m.x += (m.tx - m.x) * 0.05; m.y += (m.ty - m.y) * 0.05;
    rig.rotation.y = m.x * 0.28 + Math.sin(t * 0.15) * 0.05;
    rig.rotation.x = m.y * 0.16 + 0.04;
    rig.position.y = -scrollY * 0.006;
    rig.position.x = m.x * 0.6;

    renderer.render(scene, camera);
  }
  // store base opacity so line vs solid keep their target
  parts.forEach(p => { if (p.mesh.material) p.mesh.material.userData = { base: p.mesh.type === "LineSegments" ? 0.55 : 0.96 }; });
  animate();
})();
