/* =========================================================================
   AM VISUALS — 3D Background: "Film Strips"
   Recognisable cinema film strips (frames + sprocket holes) floating at
   different depths, running like film through a projector (frames scroll).
   Mouse parallax + scroll drift. Theme-tinted (gold/ember).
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
  let gold = new THREE.Color(css("--accent") || "#ffc23c");

  /* ---- draw a film-strip texture on a 2D canvas ---- */
  function makeStripTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 160;
    const g = c.getContext("2d");
    // strip body
    g.fillStyle = "#0c0a07"; g.fillRect(0, 0, c.width, c.height);
    // top/bottom edge tint
    g.fillStyle = "rgba(255,255,255,.10)";
    g.fillRect(0, 0, c.width, 3); g.fillRect(0, c.height - 3, c.width, 3);
    // sprocket holes (top & bottom rows)
    const hole = 18, gap = 32, r = 4;
    g.fillStyle = "#e9e4d6";
    for (let x = 12; x < c.width; x += gap) {
      roundRect(g, x, 12, hole, 12, r); g.fill();
      roundRect(g, x, c.height - 24, hole, 12, r); g.fill();
    }
    // frame windows (the picture cells)
    const fw = 108, fh = 78, fy = 40;
    g.lineWidth = 2;
    for (let i = 0, x = 16; x + fw < c.width; i++, x += fw + 12) {
      // cell screen — subtle vertical gradient
      const grd = g.createLinearGradient(0, fy, 0, fy + fh);
      grd.addColorStop(0, "rgba(255,255,255,.16)");
      grd.addColorStop(1, "rgba(255,255,255,.04)");
      g.fillStyle = grd;
      roundRect(g, x, fy, fw, fh, 6); g.fill();
      // bright frame border
      g.strokeStyle = "rgba(255,255,255,.55)";
      roundRect(g, x, fy, fw, fh, 6); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = 2;
    return tex;
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /* ---- build a few clean, parallel strips near the edges (center stays clear) ---- */
  const strips = [];
  const ANG = -0.32;                       // one shared angle → tidy, not messy
  const configs = [
    { x: -12, y: 7,  z: -12, w: 30, speed: 0.0011, op: 0.26 },  // top-left sweep
    { x: 13,  y: -8, z: -16, w: 34, speed: 0.0008, op: 0.20 },  // bottom-right sweep
    { x: 16,  y: 9,  z: -22, w: 26, speed: 0.0009, op: 0.14 },  // far, faint
  ];
  configs.forEach((cf, i) => {
    const tex = makeStripTexture();
    tex.offset.x = i * 0.37;
    const h = cf.w * (160 / 512);
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: gold, transparent: true, opacity: cf.op, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cf.w, h), mat);
    mesh.position.set(cf.x, cf.y, cf.z);
    mesh.rotation.z = ANG;
    scene.add(mesh);
    strips.push({ mesh, tex, speed: cf.speed, baseY: cf.y, phase: i * 2, mats: [mat] });
  });

  /* ---- a few faint dust particles for depth ---- */
  const pN = 120, pg = new THREE.BufferGeometry(), pa = new Float32Array(pN * 3);
  for (let i = 0; i < pN * 3; i++) pa[i] = (Math.random() - 0.5) * 46;
  pg.setAttribute("position", new THREE.BufferAttribute(pa, 3));
  const pm = new THREE.PointsMaterial({ color: gold, size: 0.045, transparent: true, opacity: 0.35, depthWrite: false });
  const points = new THREE.Points(pg, pm);
  scene.add(points);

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
    gold = new THREE.Color(css("--accent") || "#ffc23c");
    strips.forEach(s => s.mats.forEach(mt => mt.color.copy(gold)));
    pm.color.copy(gold);
  });

  /* ---- animate ---- */
  let t = 0;
  function animate() {
    requestAnimationFrame(animate);
    t += 0.01;
    strips.forEach((s) => {
      s.tex.offset.x += s.speed;                    // film runs
      s.mesh.position.y = s.baseY + Math.sin(t * 0.35 + s.phase) * 0.4;
    });
    points.rotation.y += 0.0004;

    m.x += (m.tx - m.x) * 0.05; m.y += (m.ty - m.y) * 0.05;
    scene.rotation.y = m.x * 0.12;
    scene.rotation.x = m.y * 0.08;
    camera.position.y = -scrollY * 0.004;
    camera.lookAt(0, camera.position.y * 0.4, 0);

    renderer.render(scene, camera);
  }
  animate();
})();
