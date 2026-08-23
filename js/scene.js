/* =========================================================================
   AMVISUALS — 3D Background Scene
   A morphing glass icosahedron + particle field, theme-reactive, mouse
   parallax. Uses Three.js (loaded from CDN in index.html).
   Falls back silently if WebGL / THREE is unavailable.
   ========================================================================= */
(function () {
  if (typeof THREE === "undefined") return;

  const canvas = document.getElementById("bg-canvas");
  if (!canvas) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 100);
  camera.position.z = 6;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  /* ---- theme colours read from CSS variables ---- */
  function themeColors() {
    const s = getComputedStyle(document.documentElement);
    const a = s.getPropertyValue("--accent").trim() || "#8b5cff";
    const b = s.getPropertyValue("--accent-2").trim() || "#2f7bff";
    return { a: new THREE.Color(a), b: new THREE.Color(b) };
  }
  let col = themeColors();

  /* ---- Morphing blob (wireframe glass) ---- */
  const geo = new THREE.IcosahedronGeometry(2, 24);
  const basePos = geo.attributes.position.array.slice();

  const mat = new THREE.MeshBasicMaterial({
    color: col.a, wireframe: true, transparent: true, opacity: 0.32,
  });
  const blob = new THREE.Mesh(geo, mat);
  scene.add(blob);

  // inner solid glow shell
  const innerGeo = new THREE.IcosahedronGeometry(1.4, 6);
  const innerMat = new THREE.MeshBasicMaterial({ color: col.b, transparent: true, opacity: 0.06 });
  const inner = new THREE.Mesh(innerGeo, innerMat);
  scene.add(inner);

  /* ---- Particle field ---- */
  const pCount = 900;
  const pGeo = new THREE.BufferGeometry();
  const pArr = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount * 3; i++) pArr[i] = (Math.random() - 0.5) * 26;
  pGeo.setAttribute("position", new THREE.BufferAttribute(pArr, 3));
  const pMat = new THREE.PointsMaterial({ color: col.a, size: 0.03, transparent: true, opacity: 0.6 });
  const points = new THREE.Points(pGeo, pMat);
  scene.add(points);

  /* ---- 3D simplex-ish noise (cheap value noise) ---- */
  function noise(x, y, z) {
    return (
      Math.sin(x * 1.5 + z) * 0.5 +
      Math.sin(y * 1.8 + x) * 0.3 +
      Math.sin(z * 1.3 + y) * 0.2
    );
  }

  /* ---- Interaction ---- */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", (e) => {
    mouse.tx = (e.clientX / innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / innerHeight - 0.5) * 2;
  });
  let scrollY = 0;
  addEventListener("scroll", () => { scrollY = scrollY = window.scrollY || 0; }, { passive: true });

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  /* ---- allow theme swap to recolour live ---- */
  window.addEventListener("amv:themechange", () => {
    col = themeColors();
    mat.color = col.a; innerMat.color = col.b; pMat.color = col.a;
  });

  /* ---- Animate ---- */
  const pos = geo.attributes.position;
  let t = 0;
  function animate() {
    requestAnimationFrame(animate);
    t += 0.004;

    // morph vertices
    const amp = 0.34;
    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      const ox = basePos[ix], oy = basePos[ix + 1], oz = basePos[ix + 2];
      const len = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
      const nx = ox / len, ny = oy / len, nz = oz / len;
      const d = 1 + noise(nx * 1.6 + t, ny * 1.6 + t, nz * 1.6 + t) * amp;
      pos.array[ix] = ox * d;
      pos.array[ix + 1] = oy * d;
      pos.array[ix + 2] = oz * d;
    }
    pos.needsUpdate = true;

    blob.rotation.y += 0.0015;
    blob.rotation.x += 0.0007;
    inner.rotation.y -= 0.002;
    points.rotation.y += 0.0004;

    // smooth mouse parallax
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    camera.position.x = mouse.x * 0.8;
    camera.position.y = -mouse.y * 0.8 - scrollY * 0.0008;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }
  animate();
})();
