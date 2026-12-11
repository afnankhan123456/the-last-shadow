(function () {
  'use strict';

  /* =====================================================================
     props.js  -  REUSABLE CARTOON PROPS
     Each builder returns a Group standing on y = 0, front facing +z.
     locations.js decides WHERE they go.
     ===================================================================== */
  const C = window.CARTOON;
  const tm = C.toonMat, part = C.part;
  const TAU = Math.PI * 2;
  const MB = function (c, o) { return new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {})); };
  const SP = function (r, w, h) { return new THREE.SphereGeometry(r, w || 12, h || 10); };
  const BX = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); };
  const CY = function (a, b, h, s) { return new THREE.CylinderGeometry(a, b, h, s || 10); };

  function signTexture(text, bg, fg) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, 256, 96);
    x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(6, 6, 244, 84);
    x.fillStyle = fg;
    x.font = 'bold 34px Arial';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, 128, 50);
    return new THREE.CanvasTexture(c);
  }

  const PROPS = {};

  /* ============================ STATION ============================ */
  PROPS.bench = function () {
    const g = new THREE.Group(), wood = tm(0x92400e), iron = tm(0x334155);
    part(g, BX(1.7, 0.12, 0.6), wood, [0, 0.5, 0], { out: true });
    part(g, BX(1.7, 0.5, 0.1), wood, [0, 0.85, -0.28], { rot: [-0.12, 0, 0], out: true });
    for (const s of [-1, 1]) part(g, BX(0.1, 0.5, 0.55), iron, [s * 0.75, 0.25, 0], { out: true });
    return g;
  };

  PROPS.lampPost = function (glow) {
    const g = new THREE.Group(), iron = tm(0x334155);
    part(g, CY(0.14, 0.18, 0.3, 8), iron, [0, 0.15, 0], { out: true });
    part(g, CY(0.07, 0.1, 2.1, 8), iron, [0, 1.3, 0], { out: true });
    part(g, SP(0.28, 10, 8), MB(glow || 0xfde047), [0, 2.45, 0]);
    part(g, new THREE.ConeGeometry(0.34, 0.26, 8), iron, [0, 2.8, 0], { out: true });
    part(g, new THREE.CircleGeometry(0.9, 18), MB(glow || 0xfde047, { transparent: true, opacity: 0.14, depthWrite: false }), [0, 0.04, 0], { rot: [-Math.PI / 2, 0, 0] });
    return g;
  };

  PROPS.suitcases = function () {
    const g = new THREE.Group();
    const defs = [[0x7c2d12, 0.9, 0.6, 0.4, -0.2, 0, 0.1], [0x1e3a8a, 0.7, 0.5, 0.35, 0.5, 0, -0.3], [0x15803d, 0.6, 0.4, 0.3, 0.1, 0.6, 0.2]];
    for (const d of defs) {
      part(g, BX(d[1], d[2], d[3]), tm(d[0]), [d[4], d[2] / 2 + d[5], d[6]], { rot: [0, d[6], 0], out: true });
      part(g, BX(d[1] * 0.3, 0.05, 0.05), tm(0xfacc15), [d[4], d[2] + d[5] + 0.04, d[6]], { rot: [0, d[6], 0] });
    }
    return g;
  };

  PROPS.stationSign = function () {
    const g = new THREE.Group(), iron = tm(0x334155);
    for (const s of [-1, 1]) part(g, CY(0.06, 0.07, 1.8, 6), iron, [s * 0.75, 0.9, 0], { out: true });
    part(g, BX(1.8, 0.62, 0.1), tm(0x1d4ed8), [0, 1.7, 0], { out: true });
    part(g, new THREE.PlaneGeometry(1.64, 0.5), tm(0xffffff, 0, { map: signTexture('PLATFORM 0', '#1d4ed8', '#ffffff') }), [0, 1.7, 0.06]);
    return g;
  };

  PROPS.stoppedClock = function () {
    const g = new THREE.Group(), iron = tm(0x334155);
    part(g, CY(0.07, 0.09, 2.0, 8), iron, [0, 1.0, 0], { out: true });
    part(g, CY(0.5, 0.5, 0.16, 20), tm(0xf8fafc), [0, 2.25, 0], { rot: [Math.PI / 2, 0, 0], out: true });
    part(g, CY(0.42, 0.42, 0.02, 20), tm(0xfef9c3), [0, 2.25, 0.09], { rot: [Math.PI / 2, 0, 0] });
    part(g, BX(0.05, 0.3, 0.03), MB(0x111827), [0, 2.4, 0.11]);
    part(g, BX(0.05, 0.22, 0.03), MB(0x111827), [0.1, 2.2, 0.11], { rot: [0, 0, 1.0] });
    return g;
  };

  /* ============================ CARNIVAL ============================ */
  function stripeTexture(c1, c2) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 32;
    const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? c1 : c2; x.fillRect(i * 16, 0, 16, 32); }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    return t;
  }

  PROPS.tent = function () {
    const g = new THREE.Group();
    const mat = tm(0xffffff, 0, { map: stripeTexture('#ef4444', '#fde7c8') });
    part(g, CY(1.1, 1.1, 0.9, 16), mat, [0, 0.45, 0], { out: true });
    part(g, new THREE.ConeGeometry(1.3, 1.1, 16), mat, [0, 1.45, 0], { out: true });
    part(g, CY(0.03, 0.03, 0.6, 5), tm(0x334155), [0, 2.25, 0]);
    part(g, new THREE.ConeGeometry(0.3, 0.22, 3), tm(0xfacc15), [0.17, 2.4, 0], { rot: [0, 0, -Math.PI / 2] });
    part(g, BX(0.5, 0.7, 0.05), tm(0x1f0a18), [0, 0.35, 1.08]);
    return g;
  };

  PROPS.balloons = function () {
    const g = new THREE.Group();
    const cols = [0xef4444, 0xfacc15, 0x38bdf8, 0xa855f7, 0x22c55e];
    part(g, CY(0.22, 0.25, 0.18, 8), tm(0x475569), [0, 0.09, 0], { out: true });
    for (let i = 0; i < cols.length; i++) {
      const a = (i / cols.length) * TAU, rx = Math.cos(a) * 0.42, rz = Math.sin(a) * 0.42, h = 1.7 + (i % 3) * 0.28;
      part(g, CY(0.012, 0.012, h, 4), MB(0xe5e7eb), [rx * 0.5, h / 2 + 0.1, rz * 0.5], { rot: [rz * 0.4, 0, -rx * 0.4] });
      part(g, SP(0.3, 10, 8), tm(cols[i], cols[i]), [rx, h + 0.35, rz], { scale: [1, 1.2, 1], out: true });
    }
    return g;
  };

  PROPS.clown = function () {
    const g = new THREE.Group();
    part(g, new THREE.ConeGeometry(0.5, 1.2, 12), tm(0xfacc15), [0, 0.6, 0], { out: true });
    for (let i = 0; i < 3; i++) part(g, SP(0.09, 6, 6), MB(0xef4444), [0, 0.35 + i * 0.28, 0.4 - i * 0.12]);
    part(g, new THREE.TorusGeometry(0.3, 0.1, 8, 14), tm(0xf43f5e), [0, 1.25, 0], { rot: [Math.PI / 2, 0, 0], out: true });
    part(g, SP(0.38, 12, 10), tm(0xffffff), [0, 1.62, 0], { out: true });
    part(g, SP(0.11, 8, 6), MB(0xef4444), [0, 1.58, 0.36]);
    for (const s of [-1, 1]) {
      part(g, SP(0.055, 6, 6), MB(0x111827), [s * 0.14, 1.7, 0.33]);
      part(g, SP(0.2, 8, 6), tm(s > 0 ? 0x22c55e : 0xef4444), [s * 0.36, 1.78, 0], { out: true });
    }
    part(g, new THREE.TorusGeometry(0.15, 0.03, 5, 10, Math.PI), MB(0xef4444), [0, 1.5, 0.34], { rot: [0, 0, Math.PI] });
    part(g, new THREE.ConeGeometry(0.2, 0.4, 8), tm(0x7c3aed), [0, 2.1, 0], { out: true });
    return g;
  };

  PROPS.popcornCart = function () {
    const g = new THREE.Group();
    const stripes = tm(0xffffff, 0, { map: stripeTexture('#ef4444', '#ffffff') });
    part(g, BX(1.2, 0.8, 0.8), stripes, [0, 0.7, 0], { out: true });
    part(g, BX(1.1, 0.7, 0.7), tm(0x7dd3fc, 0, { transparent: true, opacity: 0.55 }), [0, 1.4, 0]);
    for (let i = 0; i < 7; i++) part(g, SP(0.1, 6, 6), tm(0xfef9c3), [(i % 4 - 1.5) * 0.22, 1.2 + Math.floor(i / 4) * 0.2, (i % 2) * 0.12 - 0.05]);
    part(g, new THREE.ConeGeometry(0.85, 0.35, 4), tm(0xef4444), [0, 1.95, 0], { rot: [0, Math.PI / 4, 0], out: true });
    for (const s of [-1, 1]) part(g, CY(0.25, 0.25, 0.1, 12), tm(0x1f2937), [s * 0.5, 0.25, 0.42], { rot: [Math.PI / 2, 0, 0], out: true });
    return g;
  };

  PROPS.ferrisWheel = function () {
    const g = new THREE.Group();
    const iron = tm(0x475569);
    for (const s of [-1, 1]) part(g, BX(0.14, 2.3, 0.14), iron, [s * 0.5, 1.15, 0], { rot: [0, 0, -s * 0.25], out: true });
    const wheel = new THREE.Group();
    wheel.position.y = 1.9;
    g.add(wheel);
    part(wheel, new THREE.TorusGeometry(1.05, 0.08, 6, 20), tm(0xf43f5e, 0x9f1239), [0, 0, 0], { out: true });
    for (let i = 0; i < 4; i++) part(wheel, BX(2.1, 0.05, 0.05), iron, [0, 0, 0], { rot: [0, 0, (i / 4) * Math.PI] });
    const cols = [0xfacc15, 0x38bdf8, 0x22c55e, 0xa855f7, 0xef4444, 0xfb923c];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      part(wheel, BX(0.34, 0.3, 0.3), tm(cols[i]), [Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0], { out: true });
    }
    part(wheel, SP(0.14, 8, 6), tm(0xfacc15, 0xa16207), [0, 0, 0.06]);
    return { group: g, ride: wheel };
  };

  /* ============================ HOSPITAL ============================ */
  PROPS.hospitalBed = function (blanket) {
    const g = new THREE.Group();
    part(g, BX(1.15, 0.12, 2.0), tm(0x94a3b8), [0, 0.5, 0], { out: true });
    part(g, BX(1.05, 0.2, 1.9), tm(0xf1f5f9), [0, 0.65, 0], { out: true });
    part(g, BX(1.08, 0.18, 1.2), tm(blanket || 0x34d399), [0, 0.8, 0.3], { out: true });
    part(g, BX(0.75, 0.16, 0.4), tm(0xffffff), [0, 0.8, -0.7], { out: true });
    for (const s of [-1, 1]) {
      part(g, BX(0.08, 0.5, 0.08), tm(0x94a3b8), [s * 0.55, 0.25, 0.95]);
      part(g, BX(0.08, 0.5, 0.08), tm(0x94a3b8), [s * 0.55, 0.25, -0.95]);
    }
    part(g, BX(1.15, 0.7, 0.07), tm(0x94a3b8), [0, 0.85, -1.0], { out: true });
    return g;
  };

  PROPS.doctorDesk = function () {
    const g = new THREE.Group();
    part(g, BX(1.5, 0.12, 0.85), tm(0xb45309), [0, 0.72, 0], { out: true });
    for (const sx of [-1, 1]) part(g, BX(0.12, 0.7, 0.75), tm(0x92400e), [sx * 0.66, 0.35, 0], { out: true });
    part(g, BX(0.55, 0.4, 0.1), tm(0x1e293b), [-0.2, 1.05, -0.15], { out: true });
    part(g, BX(0.46, 0.31, 0.03), MB(0x7dd3fc), [-0.2, 1.05, -0.09]);
    part(g, BX(0.42, 0.03, 0.5), tm(0xfef9c3), [0.4, 0.79, 0.08], { rot: [0, 0.2, 0] });
    part(g, CY(0.07, 0.07, 0.14, 8), tm(0xef4444), [0.55, 0.85, -0.2]);
    return g;
  };

  PROPS.cabinet = function () {
    const g = new THREE.Group();
    part(g, BX(0.8, 1.5, 0.6), tm(0x94a3b8), [0, 0.75, 0], { out: true });
    for (let i = 0; i < 3; i++) {
      part(g, BX(0.7, 0.4, 0.04), tm(0xcbd5e1), [0, 0.3 + i * 0.45, 0.31], { out: 1.05 });
      part(g, BX(0.2, 0.05, 0.05), tm(0x334155), [0, 0.36 + i * 0.45, 0.35]);
    }
    return g;
  };

  PROPS.plant = function () {
    const g = new THREE.Group();
    part(g, CY(0.3, 0.22, 0.45, 10), tm(0xc2410c), [0, 0.22, 0], { out: true });
    const leaf = tm(0x16a34a);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      part(g, SP(0.22, 8, 6), leaf, [Math.cos(a) * 0.2, 0.75 + (i % 2) * 0.2, Math.sin(a) * 0.2], { scale: [0.7, 1.5, 0.7], rot: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], out: true });
    }
    return g;
  };

  PROPS.ivStand = function () {
    const g = new THREE.Group(), steel = tm(0xcbd5e1);
    part(g, CY(0.04, 0.04, 2.0, 6), steel, [0, 1.05, 0], { out: true });
    part(g, BX(0.6, 0.05, 0.05), steel, [0, 2.05, 0]);
    for (let i = 0; i < 3; i++) part(g, CY(0.025, 0.025, 0.2, 5), steel, [Math.cos(i * 2.1) * 0.25, 0.08, Math.sin(i * 2.1) * 0.25], { rot: [0, 0, 0] });
    part(g, BX(0.22, 0.32, 0.07), tm(0xbae6fd, 0, { transparent: true, opacity: 0.85 }), [0.2, 1.85, 0], { out: true });
    part(g, BX(0.14, 0.14, 0.075), MB(0xef4444), [0.2, 1.8, 0.01]);
    return g;
  };

  PROPS.curtainScreen = function () {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      part(g, BX(0.6, 1.7, 0.06), tm(0x7dd3fc), [(i - 1) * 0.58, 0.9, (i % 2) * 0.16], { rot: [0, (i % 2 ? 0.5 : -0.5), 0], out: true });
    }
    return g;
  };

  /* ============================ FOREST ============================ */
  PROPS.tree = function () {
    const g = new THREE.Group();
    part(g, CY(0.24, 0.38, 1.8, 8), tm(0x5c3a21), [0, 0.9, 0], { out: true });
    const leaf = tm(0x365314);
    part(g, SP(1.05, 10, 8), leaf, [0, 2.3, 0], { scale: [1, 0.9, 1], out: true });
    part(g, SP(0.75, 10, 8), tm(0x4d7c0f), [0.55, 2.0, 0.3], { out: true });
    part(g, SP(0.7, 10, 8), tm(0x4d7c0f), [-0.5, 2.7, -0.2], { out: true });
    for (const p of [[0.2, 2.5, 0.95], [-0.6, 2.2, 0.6]]) part(g, SP(0.09, 6, 6), tm(0xef4444, 0x7f1d1d), p);
    return g;
  };

  PROPS.bush = function () {
    const g = new THREE.Group(), m = tm(0x4d7c0f);
    part(g, SP(0.6, 10, 8), m, [0, 0.4, 0], { scale: [1.2, 0.9, 1], out: true });
    part(g, SP(0.42, 10, 8), tm(0x65a30d), [0.5, 0.3, 0.2], { out: true });
    part(g, SP(0.08, 6, 6), tm(0xfb7185), [0.1, 0.8, 0.45]);
    part(g, SP(0.08, 6, 6), tm(0xfde047), [-0.3, 0.7, 0.4]);
    return g;
  };

  PROPS.stonePillar = function () {
    const g = new THREE.Group(), st = tm(0x9ca3af);
    part(g, BX(0.95, 0.35, 0.95), tm(0x6b7280), [0, 0.18, 0], { out: true });
    part(g, BX(0.75, 1.9, 0.75), st, [0, 1.3, 0], { out: true });
    part(g, BX(0.95, 0.3, 0.95), tm(0x6b7280), [0, 2.4, 0], { rot: [0, 0.2, 0.05], out: true });
    part(g, SP(0.3, 8, 6), tm(0x4d7c0f), [0.2, 2.62, 0.1], { scale: [1.2, 0.5, 1] });
    return g;
  };

  PROPS.crate = function (color) {
    const g = new THREE.Group(), w = tm(color || 0xb45309), d = tm(0x78350f);
    part(g, BX(0.95, 0.95, 0.95), w, [0, 0.48, 0], { out: true });
    for (const s of [-1, 1]) part(g, BX(0.99, 0.1, 0.99), d, [0, 0.48 + s * 0.3, 0]);
    part(g, BX(0.1, 1.0, 1.0), d, [0, 0.48, 0]);
    part(g, BX(1.0, 0.1, 0.1), d, [0, 0.48, 0.48]);
    return g;
  };

  PROPS.mushrooms = function (glow) {
    const g = new THREE.Group();
    const defs = [[0, 0, 0.5, 0xef4444], [0.5, 0.2, 0.35, 0xf97316], [-0.4, 0.3, 0.3, 0xa855f7]];
    for (const d of defs) {
      part(g, CY(0.09 * d[2] * 2, 0.12 * d[2] * 2, d[2], 8), tm(0xfef3c7), [d[0], d[2] / 2, d[1]], { out: true });
      part(g, SP(d[2] * 0.7, 10, 8), tm(d[3], glow ? d[3] : 0), [d[0], d[2] + 0.02, d[1]], { scale: [1, 0.6, 1], out: true });
      part(g, SP(0.06, 5, 5), MB(0xffffff), [d[0] + 0.1, d[2] + 0.18, d[1] + 0.1]);
    }
    return g;
  };

  PROPS.log = function () {
    const g = new THREE.Group();
    part(g, CY(0.28, 0.28, 1.5, 10), tm(0x78350f), [0, 0.28, 0], { rot: [0, 0, Math.PI / 2], out: true });
    part(g, CY(0.22, 0.22, 0.02, 10), tm(0xfcd34d), [0.76, 0.28, 0], { rot: [0, 0, Math.PI / 2] });
    part(g, SP(0.18, 6, 6), tm(0x4d7c0f), [-0.2, 0.55, 0], { scale: [1.4, 0.4, 1] });
    return g;
  };

  PROPS.rocks = function () {
    const g = new THREE.Group();
    part(g, new THREE.DodecahedronGeometry(0.5), tm(0x6b7280), [0, 0.35, 0], { out: true });
    part(g, new THREE.DodecahedronGeometry(0.32), tm(0x9ca3af), [0.55, 0.22, 0.2], { out: true });
    part(g, new THREE.DodecahedronGeometry(0.25), tm(0x6b7280), [-0.45, 0.17, 0.35], { out: true });
    return g;
  };

  /* ============================ DROWNED ============================ */
  PROPS.barrel = function () {
    const g = new THREE.Group();
    part(g, CY(0.42, 0.42, 0.95, 12), tm(0x78350f), [0, 0.48, 0], { out: true });
    for (const y of [0.2, 0.75]) part(g, CY(0.44, 0.44, 0.08, 12), tm(0x334155), [0, y, 0]);
    return g;
  };

  PROPS.buoy = function () {
    const g = new THREE.Group();
    part(g, CY(0.3, 0.38, 0.5, 10), tm(0xef4444, 0x7f1d1d), [0, 0.5, 0], { out: true });
    part(g, CY(0.24, 0.3, 0.4, 10), tm(0xffffff), [0, 0.95, 0], { out: true });
    part(g, new THREE.ConeGeometry(0.24, 0.35, 10), tm(0xef4444, 0x7f1d1d), [0, 1.33, 0], { out: true });
    part(g, SP(0.09, 6, 6), MB(0xfde047), [0, 1.6, 0]);
    return g;
  };

  PROPS.boat = function () {
    const g = new THREE.Group();
    const hull = tm(0x0369a1, 0x0c4a6e, { side: THREE.DoubleSide });
    part(g, new THREE.SphereGeometry(1, 14, 10, 0, TAU, Math.PI / 2, Math.PI / 2), hull, [0, 0.62, 0], { scale: [0.62, 0.55, 1.4], out: true });
    part(g, CY(0.55, 0.55, 0.03, 14), tm(0xfcd34d), [0, 0.6, 0], { scale: [0.8, 1, 2.0] });
    part(g, BX(0.9, 0.08, 0.14), tm(0x78350f), [0, 0.62, 0.2]);
    part(g, CY(0.025, 0.025, 1.4, 5), tm(0x78350f), [0.4, 0.8, -0.2], { rot: [0.3, 0, 0.9] });
    return g;
  };

  PROPS.puddleLamp = function () { return PROPS.lampPost(0x7dd3fc); };

  PROPS.puddle = function (r) {
    const g = new THREE.Group();
    part(g, new THREE.CircleGeometry(r || 1.0, 20), MB(0x38bdf8, { transparent: true, opacity: 0.35, depthWrite: false }), [0, 0.03, 0], { rot: [-Math.PI / 2, 0, 0], scale: [1.2, 1, 1] });
    part(g, new THREE.RingGeometry((r || 1.0) * 0.5, (r || 1.0) * 0.56, 20), MB(0xe0f2fe, { transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }), [0, 0.035, 0], { rot: [-Math.PI / 2, 0, 0] });
    return g;
  };

  /* ============================ MEMORY LAB ============================ */
  PROPS.console = function () {
    const g = new THREE.Group();
    part(g, BX(1.2, 1.0, 0.75), tm(0x1e3a8a), [0, 0.5, 0], { out: true });
    part(g, BX(1.2, 0.1, 0.9), tm(0x334155), [0, 1.0, 0.05], { rot: [-0.25, 0, 0], out: true });
    part(g, BX(0.9, 0.5, 0.08), tm(0x1e293b), [0, 1.45, -0.2], { out: true });
    part(g, BX(0.78, 0.38, 0.03), MB(0x38bdf8), [0, 1.45, -0.15]);
    for (let i = 0; i < 4; i++) part(g, SP(0.05, 6, 6), MB([0xef4444, 0x22c55e, 0xfacc15, 0x38bdf8][i]), [(i - 1.5) * 0.2, 1.06, 0.2]);
    return g;
  };

  PROPS.serverRack = function () {
    const g = new THREE.Group();
    part(g, BX(0.9, 2.1, 0.7), tm(0x1e293b), [0, 1.05, 0], { out: true });
    for (let i = 0; i < 6; i++) {
      part(g, BX(0.74, 0.22, 0.04), tm(0x334155), [0, 0.35 + i * 0.3, 0.36]);
      part(g, SP(0.035, 6, 6), MB(i % 2 ? 0x22c55e : 0x38bdf8), [-0.28, 0.35 + i * 0.3, 0.39]);
      part(g, SP(0.035, 6, 6), MB(i % 3 ? 0xfacc15 : 0xef4444), [-0.18, 0.35 + i * 0.3, 0.39]);
    }
    return g;
  };

  PROPS.capsule = function () {
    const g = new THREE.Group();
    part(g, CY(0.55, 0.62, 0.2, 14), tm(0x475569), [0, 0.1, 0], { out: true });
    part(g, CY(0.45, 0.45, 1.5, 14), tm(0x86efac, 0x16a34a, { transparent: true, opacity: 0.55 }), [0, 0.95, 0]);
    part(g, CY(0.55, 0.5, 0.2, 14), tm(0x475569), [0, 1.8, 0], { out: true });
    part(g, SP(0.12, 6, 6), MB(0xbbf7d0), [0.1, 0.6, 0.1]);
    part(g, SP(0.08, 6, 6), MB(0xbbf7d0), [-0.15, 1.1, -0.05]);
    return g;
  };

  PROPS.holoRing = function () {
    const g = new THREE.Group();
    part(g, CY(0.35, 0.4, 0.15, 12), tm(0x334155), [0, 0.08, 0], { out: true });
    part(g, new THREE.TorusGeometry(0.4, 0.04, 6, 20), MB(0x38bdf8), [0, 0.9, 0], { rot: [Math.PI / 2, 0, 0] });
    part(g, new THREE.TorusGeometry(0.28, 0.03, 6, 20), MB(0x7dd3fc), [0, 0.9, 0], { rot: [Math.PI / 2, 0, 0] });
    part(g, SP(0.13, 8, 8), MB(0xe0f2fe), [0, 0.9, 0]);
    return g;
  };

  /* ============================ GHOST TRAIN (station) ============================ */
  PROPS.ghostTrain = function () {
    const g = new THREE.Group();
    const body = tm(0x475569);
    part(g, BX(12, 2.2, 2.8), body, [0, 1.4, 0], { out: true });
    part(g, BX(12.1, 0.3, 2.9), tm(0xb91c1c), [0, 0.75, 0], {});
    part(g, BX(12.2, 0.2, 3.0), tm(0x1f2937), [0, 2.6, 0], { out: true });
    for (let i = 0; i < 5; i++) {
      const x = -4.6 + i * 2.3;
      for (const s of [-1, 1]) {
        part(g, BX(1.5, 0.9, 0.06), MB(0xfef08a, { transparent: true, opacity: 0.75 }), [x, 1.7, s * 1.42]);
        part(g, SP(0.26, 8, 8), MB(0x000000), [x, 1.62, s * 1.46], { scale: [1, 1.1, 0.4] });
        part(g, SP(0.38, 8, 6), MB(0x000000), [x, 1.2, s * 1.46], { scale: [1, 0.55, 0.4] });
      }
    }
    for (let i = 0; i < 6; i++) {
      for (const s of [-1, 1]) part(g, CY(0.36, 0.36, 0.14, 12), tm(0x111827), [-5 + i * 2, 0.36, s * 1.2], { rot: [Math.PI / 2, 0, 0], out: true });
    }
    part(g, CY(0.55, 0.55, 2.2, 12), tm(0x334155), [6.4, 1.2, 0], { rot: [0, 0, Math.PI / 2], out: true });
    part(g, SP(0.3, 8, 6), MB(0xfde047), [7.55, 1.2, 0]);
    part(g, CY(0.2, 0.28, 0.8, 8), tm(0x111827), [5.8, 2.5, 0], { out: true });
    return g;
  };

  /* ============================ FLOOR RUGS ============================ */
  PROPS.rug = function (color, r) {
    const g = new THREE.Group();
    part(g, new THREE.CircleGeometry(r || 1.6, 24), MB(color, { transparent: true, opacity: 0.32, depthWrite: false }), [0, 0.025, 0], { rot: [-Math.PI / 2, 0, 0] });
    part(g, new THREE.RingGeometry((r || 1.6) * 0.78, (r || 1.6) * 0.86, 24), MB(color, { transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }), [0, 0.03, 0], { rot: [-Math.PI / 2, 0, 0] });
    return g;
  };

  /* ============================ WEAPON CRATE, STATION, DIAMOND & POWER ORB ============================ */
  PROPS.weaponCrate = function (col) {
    const g = new THREE.Group();
    const cMain = col || 0x0284c7;
    part(g, BX(1.05, 0.9, 1.05), tm(cMain, 0x0369a1), [0, 0.45, 0], { out: true });
    part(g, BX(1.12, 0.14, 1.12), tm(0x38bdf8, 0x0ea5e9), [0, 0.85, 0]);
    part(g, BX(0.45, 0.14, 0.12), MB(0xfacc15), [0, 1.18, 0]);
    part(g, new THREE.RingGeometry(0.85, 1.25, 24), MB(0x38bdf8, { transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }), [0, 0.05, 0], { rot: [-Math.PI / 2, 0, 0] });
    return g;
  };

  PROPS.weaponStation = function () {
    const g = new THREE.Group();
    const steel = C.realMat(0x27303f, 0, { roughness: 0.45, metalness: 0.75 });
    const trim = C.realMat(0xf59e0b, 0x78350f, { roughness: 0.35, metalness: 0.6 });
    const dark = C.realMat(0x111827, 0, { roughness: 0.7, metalness: 0.5 });

    // Base pedestal & glowing floor ring
    part(g, CY(0.9, 1.05, 0.24, 16), steel, [0, 0.12, 0], { out: true });
    part(g, new THREE.RingGeometry(1.15, 1.48, 28), MB(0xf59e0b, { transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }), [0, 0.04, 0], { rot: [-Math.PI / 2, 0, 0] });

    // Main kiosk body
    part(g, BX(1.1, 1.65, 0.72), steel, [0, 1.05, 0], { out: true });
    part(g, BX(1.18, 0.12, 0.78), trim, [0, 1.88, 0]);
    part(g, BX(1.18, 0.1, 0.78), trim, [0, 0.28, 0]);

    // Front glowing screen & sign
    part(g, BX(0.88, 0.56, 0.06), dark, [0, 1.42, 0.36]);
    part(g, new THREE.PlaneGeometry(0.82, 0.48), MB(0xffffff, { map: signTexture('ARMORY', '#0f172a', '#fbbf24') }), [0, 1.42, 0.4]);

    // Counter ledge & ammo boxes
    part(g, BX(1.06, 0.08, 0.42), dark, [0, 0.94, 0.42]);
    part(g, BX(0.24, 0.16, 0.18), tm(0xca8a04, 0x713f12), [-0.28, 1.06, 0.44]);
    part(g, BX(0.24, 0.16, 0.18), tm(0x0284c7, 0x0c4a6e), [0.28, 1.06, 0.44]);

    // Side mounted rifle silhouettes
    for (const sx of [-1, 1]) {
      part(g, BX(0.08, 0.85, 0.14), dark, [sx * 0.6, 1.25, 0]);
      part(g, BX(0.05, 0.55, 0.06), trim, [sx * 0.65, 1.28, 0.05], { rot: [0.25, 0, 0] });
    }

    // Floating rotating hologram crystal on top
    const holo = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), MB(0x38bdf8, { transparent: true, opacity: 0.9 }));
    holo.position.set(0, 2.38, 0);
    g.add(holo);
    g.userData.holo = holo;

    return g;
  };

  PROPS.diamond = function () {
    const g = new THREE.Group();
    part(g, new THREE.OctahedronGeometry(0.48, 0), tm(0x38bdf8, 0x0284c7), [0, 0.95, 0], { out: true });
    return g;
  };

  PROPS.powerOrb = function () {
    const g = new THREE.Group();
    part(g, new THREE.TorusGeometry(0.42, 0.11, 8, 16), tm(0x22c55e, 0x15803d), [0, 0.95, 0], { out: true });
    return g;
  };

  window.PROPS = PROPS;
})();
