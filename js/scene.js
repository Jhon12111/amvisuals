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

  /* ---- build several strips at varied depths ---- */
  const strips = [];
  const rand = (a, b) => a + Math.random() * (b - a);
  const configs = [
    { x: -8, y: 5, z: -6, rot: -0.5, w: 22, speed: 0.0016 },
    { x: 9, y: 2, z: -10, rot: 0.7, w: 26, speed: 0.0011 },
    { x: -6, y: -5, z: -3, rot: 0.35, w: 18, speed: 0.0022 },
    { x: 7, y: -7, z: -14, rot: -0.9, w: 30, speed: 0.0008 },
    { x: 0, y: 8, z: -16, rot: 0.15, w: 28, speed: 0.0013 },
    { x: -12, y: -1, z: -20, rot: 1.2, w: 34, speed: 0.0007 },
  ];
  configs.forEach(cf => {
    const tex = makeStripTexture();
    tex.offset.x = Math.random();
    const h = cf.w * (160 / 512);
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: gold, transparent: true, opacity: 0.5, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cf.w, h), mat);
    mesh.position.set(cf.x, cf.y, cf.z);
    mesh.rotation.z = cf.rot;
    mesh.rotation.y = rand(-0.3, 0.3);
    scene.add(mesh);
    // soft glow plane behind
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(cf.w * 1.15, h * 2.2),
      new THREE.MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.05, depthWrite: false })
    );
    glow.position.copy(mesh.position); glow.position.z -= 0.4; glow.rotation.copy(mesh.rotation);
    scene.add(glow);
    strips.push({ mesh, glow, tex, speed: cf.speed, baseY: cf.y, phase: Math.random() * 6, mats: [mat, glow.material] });
  });

  /* ---- dust particles for depth ---- */
  const pN = 260, pg = new THREE.BufferGeometry(), pa = new Float32Array(pN * 3);
  for (let i = 0; i < pN * 3; i++) pa[i] = (Math.random() - 0.5) * 44;
  pg.setAttribute("position", new THREE.BufferAttribute(pa, 3));
  const pm = new THREE.PointsMaterial({ color: gold, size: 0.05, transparent: true, opacity: 0.5, depthWrite: false });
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
    strips.forEach((s, i) => {
      s.tex.offset.x += s.speed;                    // film runs
      s.mesh.position.y = s.baseY + Math.sin(t * 0.4 + s.phase) * 0.5;
      s.glow.position.y = s.mesh.position.y;
      s.mesh.rotation.z += 0.0003 * (i % 2 ? 1 : -1);
      s.glow.rotation.z = s.mesh.rotation.z;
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
