(function () {
  'use strict';

  /* =====================================================================
     characters.js  -  CARTOON CHARACTERS + ANIMATION
     Needs cartoon.js loaded first.
     Every character is:  Group(root)  ->  rig (animated body)  [+ extras]
     The game moves / rotates / scales the ROOT. Animation only touches the
     rig and limbs, so game logic never fights the animation.
     ===================================================================== */
  const C = window.CARTOON;
  const tm = C.toonMat, part = C.part;
  const TAU = Math.PI * 2;
  const MB = function (c, o) { return new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {})); };
  const SP = function (r, w, h) { return new THREE.SphereGeometry(r, w || 12, h || 10); };

  /* ---------- movement tracker: works out walking speed from position change ---------- */
  function track(g, t) {
    const u = g.userData;
    if (u._t === undefined) {
      u._t = t; u._x = g.position.x; u._z = g.position.z; u.spd = 0; u.ph = Math.random() * 6;
      return 0;
    }
    let dt = t - u._t;
    if (dt < 0.0001) return u.spd;
    if (dt > 0.25) dt = 0.25;
    let v = Math.hypot(g.position.x - u._x, g.position.z - u._z) / dt;
    if (v > 16) v = u.spd; // teleport / new level
    u.spd += (Math.min(v, 10) - u.spd) * Math.min(1, dt * 12);
    u.ph += dt * (4 + u.spd * 2.4);
    u._t = t; u._x = g.position.x; u._z = g.position.z;
    return u.spd;
  }

  /* ---------- eyes ---------- */
  function eyePair(parent, y, spread, z, r, style, col) {
    const g = new THREE.Group();
    g.position.y = y;
    parent.add(g);
    for (const s of [-1, 1]) {
      if (style === 'cute') {
        part(g, SP(r), MB(0xffffff), [s * spread, 0, z], { scale: [1, 1.25, 0.55] });
        part(g, SP(r * 0.55, 10, 8), MB(0x0f172a), [s * spread, -r * 0.1, z + r * 0.35], { scale: [1, 1.2, 0.5] });
        part(g, SP(r * 0.2, 6, 6), MB(0xffffff), [s * spread + r * 0.18, r * 0.25, z + r * 0.55]);
      } else if (style === 'creepy') {
        part(g, SP(r), MB(0x05060a), [s * spread, 0, z], { scale: [1, 1.3, 0.5] });
        part(g, SP(r * 0.22, 6, 6), MB(0xffffff), [s * spread, r * 0.1, z + r * 0.35]);
      } else {
        part(g, SP(r), MB(col || 0xfef08a), [s * spread, 0, z], { scale: [1, 1.25, 0.55] });
      }
    }
    return g;
  }

  function smile(parent, y, z, r, color, arc) {
    return part(parent, new THREE.TorusGeometry(r, r * 0.22, 6, 14, arc || Math.PI), MB(color || 0x7c2d12), [0, y, z], { rot: [0, 0, Math.PI] });
  }

  function blinkScale(t, off, every) {
    const b = (t + off) % (every || 3.6);
    return b > (every || 3.6) - 0.12 ? 0.12 : 1;
  }

  /* =====================================================================
     HUMAN BUILDER  (player, The Copy, ghost doubles)
     ===================================================================== */
  function buildHuman(o) {
    const g = new THREE.Group();
    const rig = new THREE.Group();
    g.add(rig);
    const om = o.outMat || null;
    const jacket = tm(o.jacket, o.jacketE || 0);
    const skin = tm(o.skin, o.skinE || 0);
    const pants = tm(o.pants || 0x1e293b, o.pantsE || 0);
    const shoe = tm(o.shoe || 0x3b2a1e);

    // legs (pivot at hip)
    const legs = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(s * 0.17, 0.56, 0);
      rig.add(p);
      part(p, new THREE.CylinderGeometry(0.12, 0.13, 0.42, 8), pants, [0, -0.24, 0], { out: 1.1, outMat: om });
      part(p, SP(0.16, 10, 8), shoe, [0, -0.47, 0.06], { scale: [1, 0.6, 1.4], out: 1.1, outMat: om });
      legs.push(p);
    }

    // torso
    part(rig, new THREE.CylinderGeometry(0.34, 0.4, 0.68, 10), jacket, [0, 0.88, 0], { out: 1.08, outMat: om });
    if (o.scarf) {
      part(rig, new THREE.TorusGeometry(0.33, 0.09, 8, 14), tm(o.scarf), [0, 1.24, 0], { rot: [Math.PI / 2, 0, 0], out: 1.1, outMat: om });
      part(rig, new THREE.BoxGeometry(0.14, 0.4, 0.07), tm(o.scarf), [0.12, 1.0, 0.36], { rot: [0, 0, 0.15] });
    }
    if (o.pack) {
      part(rig, new THREE.BoxGeometry(0.5, 0.55, 0.26), tm(o.pack), [0, 0.92, -0.42], { out: 1.1, outMat: om });
      part(rig, new THREE.BoxGeometry(0.3, 0.18, 0.06), tm(0xfacc15), [0, 0.82, -0.57]);
    }

    // head
    const head = new THREE.Group();
    head.position.y = 1.62;
    rig.add(head);
    part(head, SP(0.5, 16, 14), skin, [0, 0, 0], { out: 1.07, outMat: om });
    for (const s of [-1, 1]) part(head, SP(0.09, 8, 6), skin, [s * 0.49, 0, 0]);          // ears
    for (const s of [-1, 1]) part(head, SP(0.075, 8, 6), MB(0xfb7185, { transparent: true, opacity: 0.55 }), [s * 0.3, -0.12, 0.385], { scale: [1, 0.65, 0.3] }); // cheeks
    if (o.hair) {
      const hm = tm(o.hair);
      part(head, new THREE.SphereGeometry(0.53, 14, 10, 0, TAU, 0, Math.PI * 0.5), hm, [0, 0.03, -0.02], { rot: [-0.38, 0, 0], out: 1.06, outMat: om });
      part(head, new THREE.ConeGeometry(0.07, 0.28, 6), hm, [0.04, 0.6, 0.1], { rot: [0.25, 0, -0.35] }); // ahoge tuft
    }
    const eyes = eyePair(head, -0.02, 0.19, 0.44, 0.14, o.eyes || 'cute');
    if (o.mouth === 'grin') {
      smile(head, -0.18, 0.455, 0.17, 0xf8fafc, Math.PI);
    } else {
      smile(head, -0.17, 0.465, 0.09, 0x7c2d12, Math.PI);
    }

    // arms (pivot at shoulder)
    const arms = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(s * 0.43, 1.12, 0);
      rig.add(p);
      part(p, new THREE.CylinderGeometry(0.085, 0.095, 0.46, 8), jacket, [0, -0.23, 0], { out: 1.1, outMat: om });
      part(p, SP(0.105, 8, 6), skin, [0, -0.5, 0], { out: 1.1, outMat: om });
      arms.push(p);
    }

    // lantern in the right hand
    if (o.lantern) {
      const lan = new THREE.Group();
      lan.position.set(0, -0.54, 0.1);
      arms[1].add(lan);
      part(lan, new THREE.CylinderGeometry(0.11, 0.13, 0.24, 8), tm(0xfacc15, 0xca8a04), [0, 0, 0], { out: 1.12, outMat: om });
      part(lan, SP(0.085, 8, 6), MB(0xfff4b0), [0, 0, 0]);
      part(lan, new THREE.ConeGeometry(0.12, 0.1, 8), tm(0x334155), [0, 0.16, 0]);
      part(lan, new THREE.TorusGeometry(0.07, 0.015, 5, 10, Math.PI), tm(0x334155), [0, 0.2, 0]);
      g.userData.lantern = lan;
    }

    g.userData.rig = rig;
    g.userData.legs = legs;
    g.userData.arms = arms;
    g.userData.head = head;
    g.userData.eyes = eyes;
    g.userData.hasLantern = !!o.lantern;
    g.userData.blinkOff = Math.random() * 3;
    g.userData.anim = animHuman;
    return g;
  }

  function animHuman(g, t) {
    const u = g.userData, spd = track(g, t), w = Math.min(1, spd / 3);
    const s = Math.sin(u.ph) * 0.95 * w;
    u.legs[0].rotation.x = s;
    u.legs[1].rotation.x = -s;
    u.arms[0].rotation.x = -s * 0.9;
    const rec = u.recoil || 0;
    if (rec > 0.001) u.recoil = Math.max(0, rec - 0.14);
    const hasWpn = u.weaponIdx != null && u.weaponIdx >= 0;
    u.arms[1].rotation.x = (hasWpn ? -1.15 + s * 0.18 : (u.hasLantern ? -0.55 + s * 0.3 : s * 0.9)) - rec * 0.38;
    if (u.weaponMesh) u.weaponMesh.position.z = 0.15 - rec * 0.09;
    if (u.flashMesh) {
      if ((u.flashT || 0) > 0) {
        u.flashT = Math.max(0, u.flashT - 0.06);
        u.flashMesh.visible = u.flashT > 0;
        const sc = 0.7 + u.flashT * 1.4;
        u.flashMesh.scale.set(sc, sc, sc * 1.6);
        u.flashMesh.rotation.z += 0.9;
      } else {
        u.flashMesh.visible = false;
      }
    }
    u.arms[0].rotation.z = -0.06 - Math.sin(t * 2.2) * 0.02 * (1 - w);
    u.arms[1].rotation.z = 0.06 + Math.sin(t * 2.2) * 0.02 * (1 - w);
    u.rig.position.y = Math.abs(Math.sin(u.ph)) * 0.07 * w + Math.sin(t * 2.2) * 0.015 * (1 - w);
    u.rig.rotation.z = Math.sin(u.ph) * 0.05 * w;
    u.rig.rotation.x = 0.1 * w;
    u.head.scale.y = 1 + Math.sin(t * 2.2) * 0.018;
    u.head.rotation.z = Math.sin(u.ph * 0.5) * 0.05 * w;
    u.eyes.scale.y = blinkScale(t, u.blinkOff, 3.6);
  }

  function mkCartoonPlayer() {
    const g = buildHuman({
      jacket: 0x38bdf8, jacketE: 0x0c4a6e, skin: 0xfde0c2, skinE: 0x2b190e,
      pants: 0x1e293b, hair: 0x3b2314, scarf: 0xf97316, pack: 0xea580c, lantern: true, eyes: 'cute'
    });
    // warm lantern pool on the floor (kept outside the rig so it never bobs)
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(3.6, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe875, transparent: true, opacity: 0.2, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.04;
    g.add(pool);
    // soft round blob shadow
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.05;
    g.add(blob);
    return g;
  }

  // Ghost-like human for The Double / The Stranger (own outline material so fading works)
  function mkCartoonHuman(color, emissive) {
    const lighter = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.55).getHex();
    return buildHuman({
      jacket: color, jacketE: emissive || 0, skin: lighter, skinE: emissive || 0,
      pants: 0x111827, hair: null, eyes: 'creepy', mouth: 'grin',
      outMat: new THREE.MeshBasicMaterial({ color: 0x09090d, side: THREE.BackSide })
    });
  }

  /* =====================================================================
     THE SHADOW  (spooky-cute, glowing eyes, jagged grin)
     IMPORTANT for game.js: userData.eye = eye material, LAST child = purple ring
     ===================================================================== */
  function mkCartoonShadow() {
    const g = new THREE.Group();
    const rig = new THREE.Group();
    g.add(rig);
    const dark = MB(0x050509);
    const rim = new THREE.MeshBasicMaterial({ color: 0x7c3aed, side: THREE.BackSide });

    part(rig, new THREE.ConeGeometry(0.58, 1.3, 14), dark, [0, 0.72, 0], { out: 1.1, outMat: rim });
    const hem = new THREE.Group();
    rig.add(hem);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      part(hem, SP(0.17, 8, 6), dark, [Math.cos(a) * 0.52, 0.14, Math.sin(a) * 0.52]);
    }
    part(rig, SP(0.52, 16, 14), dark, [0, 1.5, 0], { out: 1.1, outMat: rim });

    const arms = [];
    for (const s of [-1, 1]) {
      part(rig, new THREE.ConeGeometry(0.15, 0.5, 6), dark, [s * 0.3, 2.02, 0], { rot: [0, 0, -s * 0.35] }); // horns
      const p = new THREE.Group();
      p.position.set(s * 0.5, 1.05, 0.1);
      rig.add(p);
      part(p, new THREE.CylinderGeometry(0.08, 0.12, 0.6, 6), dark, [0, -0.28, 0]);
      for (let k = -1; k <= 1; k++) part(p, new THREE.ConeGeometry(0.04, 0.16, 4), MB(0xe9d5ff), [k * 0.05, -0.64, 0.02], { rot: [Math.PI, 0, 0] });
      arms.push(p);
    }

    const eyeMat = MB(0xff2244);
    const eyes = new THREE.Group();
    eyes.position.y = 1.58;
    rig.add(eyes);
    for (const s of [-1, 1]) {
      part(eyes, SP(0.15, 10, 8), eyeMat, [s * 0.2, 0, 0.4], { scale: [1, 1.4, 0.55] });
    }
    smile(rig, 1.36, 0.46, 0.22, 0xffffff, Math.PI);
    for (let k = -2; k <= 2; k++) {
      part(rig, new THREE.ConeGeometry(0.035, 0.1, 4), MB(0xffffff), [k * 0.09, 1.3 - Math.abs(k) * 0.012, 0.47], { rot: [Math.PI, 0, 0] });
    }

    // ring MUST stay the last child (game pulses children[last])
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 1.28, 24),
      new THREE.MeshBasicMaterial({ color: 0x9333ea, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    g.add(ring);

    g.userData.eye = eyeMat;
    g.userData.rig = rig;
    g.userData.hem = hem;
    g.userData.arms = arms;
    g.userData.eyes = eyes;
    g.userData.anim = animShadow;
    return g;
  }

  function animShadow(g, t) {
    const u = g.userData, spd = track(g, t), w = Math.min(1, spd / 3);
    u.rig.position.y = 0.1 + Math.sin(t * 3) * 0.09;
    u.rig.rotation.z = Math.sin(t * 2) * 0.06;
    u.rig.rotation.x = 0.12 * w;
    u.hem.rotation.y = t * 0.9;
    u.arms[0].rotation.z = -(0.65 + Math.sin(t * 5 + 1) * 0.28 * (0.5 + w));
    u.arms[1].rotation.z = 0.65 + Math.sin(t * 5) * 0.28 * (0.5 + w);
    u.eyes.scale.y = blinkScale(t, 0.7, 4.2);
  }

  /* =====================================================================
     MONSTERS
     ===================================================================== */
  function finish(g, rig, extra) {
    g.userData.rig = rig;
    Object.assign(g.userData, extra || {});
    return g;
  }

  function mkCopy() {
    const g = buildHuman({
      jacket: 0x3b82f6, jacketE: 0x1d4ed8, skin: 0x93c5fd, skinE: 0x1e3a8a,
      pants: 0x1e3a8a, hair: null, eyes: 'creepy', mouth: 'grin', scarf: 0xe0f2fe
    });
    return g;
  }

  function mkFollower() {
    const g = new THREE.Group(), rig = new THREE.Group();
    g.add(rig);
    const cloak = tm(0xb91c1c, 0x450a0a);
    part(rig, new THREE.ConeGeometry(0.62, 1.7, 14), cloak, [0, 0.86, 0], { out: true });
    const hem = new THREE.Group();
    rig.add(hem);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      part(hem, SP(0.17, 8, 6), cloak, [Math.cos(a) * 0.58, 0.14, Math.sin(a) * 0.58]);
    }
    part(rig, SP(0.46, 14, 12), cloak, [0, 1.62, 0], { out: true });
    part(rig, SP(0.34, 12, 10), MB(0x0a0204), [0, 1.6, 0.2], { scale: [1, 1.05, 0.8] });
    const eyes = eyePair(rig, 1.66, 0.15, 0.47, 0.085, 'glow', 0xfef08a);
    smile(rig, 1.5, 0.49, 0.12, 0xfef08a, Math.PI);
    const arms = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(s * 0.5, 1.2, 0.12);
      rig.add(p);
      part(p, new THREE.CylinderGeometry(0.09, 0.15, 0.55, 8), cloak, [0, -0.26, 0], { out: 1.1 });
      part(p, SP(0.1, 8, 6), tm(0x1f0808), [0, -0.56, 0]);
      arms.push(p);
    }
    g.userData.anim = function (gg, t) {
      const u = gg.userData, spd = track(gg, t), w = Math.min(1, spd / 3);
      u.rig.position.y = 0.1 + Math.sin(t * 3 + 1) * 0.08;
      u.rig.rotation.z = Math.sin(t * 2.4) * 0.07;
      u.rig.rotation.x = 0.14 * w;
      u.hem.rotation.y = -t * 0.9;
      u.arms[0].rotation.x = -0.9 + Math.sin(t * 4) * 0.2;
      u.arms[1].rotation.x = -0.9 - Math.sin(t * 4) * 0.2;
      u.arms[0].rotation.z = -0.25; u.arms[1].rotation.z = 0.25;
      u.eyes.scale.y = blinkScale(t, 1.3, 4);
    };
    return finish(g, rig, { hem: hem, arms: arms, eyes: eyes });
  }

  function mkWatcher() {
    const g = new THREE.Group(), rig = new THREE.Group();
    g.add(rig);
    const pale = tm(0xe2e8f0, 0x334155);
    part(rig, new THREE.CylinderGeometry(0.4, 0.5, 1.7, 10), pale, [0, 0.95, 0], { out: true });
    part(rig, SP(0.52, 14, 12), pale, [0, 2.1, 0], { out: true });
    const eyeG = new THREE.Group();
    eyeG.position.y = 2.12;
    rig.add(eyeG);
    part(eyeG, SP(0.31, 14, 12), MB(0xffffff), [0, 0, 0.36], { scale: [1, 1, 0.55] });
    part(eyeG, SP(0.2, 12, 10), MB(0xfacc15), [0, 0, 0.5], { scale: [1, 1, 0.4] });
    const pupil = part(eyeG, SP(0.1, 8, 8), MB(0x000000), [0, 0, 0.58], { scale: [0.8, 1.3, 0.4] });
    // thin stitched mouth
    part(rig, new THREE.BoxGeometry(0.36, 0.04, 0.05), MB(0x1e293b), [0, 1.72, 0.48]);
    for (let k = -3; k <= 3; k++) part(rig, new THREE.BoxGeometry(0.02, 0.12, 0.05), MB(0x1e293b), [k * 0.055, 1.72, 0.48]);
    const arms = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(s * 0.52, 1.7, 0);
      rig.add(p);
      part(p, new THREE.CylinderGeometry(0.07, 0.06, 1.1, 6), pale, [0, -0.55, 0], { out: 1.12 });
      part(p, SP(0.11, 8, 6), pale, [0, -1.12, 0]);
      arms.push(p);
    }
    g.userData.anim = function (gg, t) {
      const u = gg.userData, spd = track(gg, t), w = Math.min(1, spd / 3);
      u.pupil.position.x = Math.sin(t * 0.9) * 0.07;
      u.pupil.position.y = Math.sin(t * 1.3) * 0.04;
      u.eyeG.scale.y = blinkScale(t, 2.2, 5);
      u.rig.rotation.z = Math.sin(t * 1.2) * 0.025;
      u.rig.position.y = Math.abs(Math.sin(u.ph)) * 0.06 * w;
      u.arms[0].rotation.x = Math.sin(u.ph) * 0.4 * w;
      u.arms[1].rotation.x = -Math.sin(u.ph) * 0.4 * w;
      u.arms[0].rotation.z = -0.08; u.arms[1].rotation.z = 0.08;
    };
    return finish(g, rig, { eyeG: eyeG, pupil: pupil, arms: arms });
  }

  function mkCrawler() {
    const g = new THREE.Group(), rig = new THREE.Group();
    g.add(rig);
    const m = tm(0x10b981, 0x064e3b), dk = tm(0x065f46);
    part(rig, SP(0.56, 12, 10), m, [0, 0.4, 0], { scale: [1.2, 0.58, 1.4], out: true });
    part(rig, SP(0.3, 10, 8), m, [0, 0.46, 0.78], { scale: [1, 0.85, 0.9], out: true });
    part(rig, SP(0.22, 8, 6), dk, [0, 0.55, -0.7], { scale: [1, 0.7, 1] });
    // dots on the shell
    for (const p of [[-0.3, 0.72, -0.1], [0.3, 0.7, 0.1], [0, 0.78, -0.35]]) part(rig, SP(0.09, 6, 6), tm(0xa7f3d0), p, { scale: [1, 0.5, 1] });
    // eye stalks
    const stalks = [];
    for (const s of [-1, 1]) {
      const sg = new THREE.Group();
      sg.position.set(s * 0.14, 0.62, 0.85);
      rig.add(sg);
      part(sg, new THREE.CylinderGeometry(0.03, 0.04, 0.3, 5), dk, [0, 0.15, 0]);
      part(sg, SP(0.11, 8, 8), MB(0xffffff), [0, 0.34, 0.02]);
      part(sg, SP(0.055, 6, 6), MB(0x0f172a), [0, 0.34, 0.1]);
      stalks.push(sg);
    }
    smile(rig, 0.4, 1.05, 0.1, 0x064e3b, Math.PI);
    const legs = [];
    for (const s of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        const p = new THREE.Group();
        p.position.set(s * 0.52, 0.28, i * 0.42);
        p.rotation.z = -s * 0.5;
        rig.add(p);
        part(p, new THREE.BoxGeometry(0.66, 0.11, 0.11), dk, [s * 0.32, 0, 0], { out: 1.2 });
        legs.push({ p: p, i: i, s: s });
      }
    }
    g.userData.anim = function (gg, t) {
      const u = gg.userData, spd = track(gg, t), w = Math.min(1, spd / 2.5);
      for (const l of u.legs) {
        const ph = u.ph * 1.4 + (l.i + 1) * 1.1 + (l.s > 0 ? Math.PI : 0);
        l.p.rotation.y = Math.sin(ph) * 0.45 * (0.25 + w);
        l.p.rotation.z = -l.s * (0.5 + Math.max(0, Math.cos(ph)) * 0.2 * w);
      }
      u.rig.position.y = Math.abs(Math.sin(u.ph * 1.4)) * 0.04 * w;
      u.stalks[0].rotation.z = Math.sin(t * 3) * 0.2;
      u.stalks[1].rotation.z = Math.sin(t * 3 + 1.5) * 0.2;
    };
    return finish(g, rig, { legs: legs, stalks: stalks });
  }

  function mkCollector() {
    const g = new THREE.Group(), rig = new THREE.Group();
    g.add(rig);
    part(rig, SP(0.65, 14, 12), tm(0xf59e0b, 0x78350f), [0, 0.7, 0], { scale: [1.05, 1, 1], out: true });
    part(rig, SP(0.4, 12, 10), tm(0xfef3c7), [0, 0.66, 0.35], { scale: [1, 1.05, 0.55] }); // belly
    const head = new THREE.Group();
    head.position.y = 1.42;
    rig.add(head);
    part(head, SP(0.42, 14, 12), tm(0xfde68a), [0, 0, 0], { out: true });
    const eyes = eyePair(head, 0.04, 0.16, 0.34, 0.11, 'cute');
    smile(head, -0.1, 0.38, 0.15, 0x7c2d12, Math.PI);
    part(head, new THREE.CylinderGeometry(0.28, 0.3, 0.3, 10), tm(0x1f2937), [0, 0.5, 0], { out: 1.1 });  // top hat
    part(head, new THREE.CylinderGeometry(0.46, 0.46, 0.05, 12), tm(0x1f2937), [0, 0.37, 0]);
    part(head, new THREE.CylinderGeometry(0.29, 0.29, 0.07, 10), tm(0xdc2626), [0, 0.42, 0]);
    // sack of coins on the back
    const sack = new THREE.Group();
    sack.position.set(0, 0.75, -0.6);
    rig.add(sack);
    part(sack, SP(0.45, 10, 8), tm(0x92400e), [0, 0, 0], { out: true });
    for (let i = 0; i < 3; i++) part(sack, new THREE.CylinderGeometry(0.15, 0.15, 0.04, 10), tm(0xfacc15, 0xa16207), [(i - 1) * 0.18, 0.42, 0.02 * i], { rot: [0.6, 0, (i - 1) * 0.4] });
    const arms = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(s * 0.62, 0.95, 0.1);
      rig.add(p);
      part(p, new THREE.CylinderGeometry(0.09, 0.1, 0.4, 8), tm(0xf59e0b), [0, -0.18, 0], { out: 1.1 });
      part(p, SP(0.11, 8, 6), tm(0xfde68a), [0, -0.42, 0]);
      arms.push(p);
    }
    const coin = part(arms[1], new THREE.CylinderGeometry(0.17, 0.17, 0.04, 12), tm(0xfacc15, 0xa16207), [0, -0.55, 0.12], { rot: [Math.PI / 2, 0, 0] });
    g.userData.anim = function (gg, t) {
      const u = gg.userData, spd = track(gg, t), w = Math.min(1, spd / 2.5);
      u.rig.position.y = Math.abs(Math.sin(u.ph)) * 0.14 * w + Math.sin(t * 2) * 0.015;
      u.rig.rotation.z = Math.sin(u.ph) * 0.07 * w;
      u.sack.rotation.x = Math.sin(u.ph + 1) * 0.12 * w;
      u.sack.scale.y = 1 + Math.sin(u.ph * 2) * 0.04 * w;
      u.arms[0].rotation.x = -Math.sin(u.ph) * 0.6 * w;
      u.arms[1].rotation.x = -1.1 + Math.sin(t * 3) * 0.08;
      u.coin.rotation.z = t * 4;
      u.eyes.scale.y = blinkScale(t, 0.4, 3.2);
    };
    return finish(g, rig, { sack: sack, arms: arms, coin: coin, eyes: eyes });
  }

  function zzzSprite() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.font = 'bold 48px Arial';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineWidth = 6;
    x.strokeStyle = '#1e1b4b';
    x.strokeText('Z', 32, 34);
    x.fillStyle = '#e9d5ff';
    x.fillText('Z', 32, 34);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    sp.scale.set(0.5, 0.5, 1);
    return sp;
  }

  function mkSleeper() {
    const g = new THREE.Group(), rig = new THREE.Group();
    g.add(rig);
    const body = tm(0x9333ea, 0x3b0764);
    part(rig, new THREE.BoxGeometry(1.35, 1.15, 1.35), body, [0, 0.75, 0], { out: true });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(rig, new THREE.CylinderGeometry(0.16, 0.2, 0.18, 8), tm(0x581c87), [sx * 0.46, 0.09, sz * 0.46]);
    // sleeping face: closed arcs + little round mouth
    const sleepFace = new THREE.Group();
    rig.add(sleepFace);
    for (const s of [-1, 1]) {
      part(sleepFace, new THREE.TorusGeometry(0.13, 0.03, 5, 10, Math.PI), MB(0x1e0b33), [s * 0.3, 0.88, 0.685], { rot: [0, 0, Math.PI] });
    }
    const snore = part(sleepFace, new THREE.TorusGeometry(0.06, 0.025, 5, 10), MB(0x1e0b33), [0, 0.6, 0.685]);
    // awake face: glowing eyes + jagged mouth
    const awakeFace = new THREE.Group();
    rig.add(awakeFace);
    for (const s of [-1, 1]) {
      part(awakeFace, SP(0.17, 10, 8), MB(0xfef08a), [s * 0.3, 0.92, 0.69], { scale: [1, 1.2, 0.4] });
      part(awakeFace, SP(0.08, 8, 6), MB(0xb91c1c), [s * 0.3, 0.9, 0.74], { scale: [1, 1.2, 0.4] });
      part(awakeFace, new THREE.BoxGeometry(0.34, 0.07, 0.04), MB(0x1e0b33), [s * 0.3, 1.12, 0.7], { rot: [0, 0, -s * 0.4] }); // angry brows
    }
    part(awakeFace, new THREE.BoxGeometry(0.6, 0.2, 0.04), MB(0x1e0b33), [0, 0.55, 0.69]);
    for (let k = -2; k <= 2; k++) part(awakeFace, new THREE.ConeGeometry(0.05, 0.12, 4), MB(0xffffff), [k * 0.11, 0.6, 0.71], { rot: [Math.PI, 0, 0] });
    awakeFace.visible = false;
    const z = zzzSprite();
    z.position.set(0.55, 1.75, 0.2);
    rig.add(z);
    g.userData.anim = function (gg, t) {
      const u = gg.userData, spd = track(gg, t), awake = !!u.awake;
      u.sleepFace.visible = !awake;
      u.awakeFace.visible = awake;
      u.z.visible = !awake;
      if (awake) {
        u.rig.rotation.z = Math.sin(t * 22) * 0.035;
        u.rig.position.y = Math.abs(Math.sin(u.ph)) * 0.1 * Math.min(1, spd / 3);
        u.rig.scale.set(1, 1, 1);
      } else {
        u.rig.rotation.z = 0;
        u.rig.position.y = 0;
        u.rig.scale.set(1 + Math.sin(t * 2) * 0.015, 1 + Math.sin(t * 2) * 0.035, 1);
        u.snore.scale.setScalar(1 + (Math.sin(t * 2) + 1) * 0.6);
        u.z.position.y = 1.75 + ((t * 0.5) % 1) * 0.5;
        u.z.material.opacity = 1 - ((t * 0.5) % 1);
      }
    };
    return finish(g, rig, { sleepFace: sleepFace, awakeFace: awakeFace, snore: snore, z: z });
  }

  function addBlob(g, r) {
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(r, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.05;
    g.add(blob);
    return g;
  }

  function mkCartoonMonster(type) {
    if (type === 'copy') return addBlob(mkCopy(), 0.6);
    if (type === 'follower') return addBlob(mkFollower(), 0.85);
    if (type === 'watcher') return addBlob(mkWatcher(), 0.75);
    if (type === 'crawler') return addBlob(mkCrawler(), 1.0);
    if (type === 'collector') return addBlob(mkCollector(), 0.95);
    return addBlob(mkSleeper(), 1.0);
  }

  // Called once per frame from game.js render():  CARTOON.animateAll([meshes...], seconds)
  function animateAll(list, t) {
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (m && m.userData && m.userData.anim) m.userData.anim(m, t);
    }
  }

  
  /* ---------- REALISTIC HERO PLAYER (Proportions, Jacket, Hair, Boots, Weapon) ---------- */
  function buildRealisticHero() {
    const g = new THREE.Group();
    const rig = new THREE.Group();
    g.add(rig);

    const stdM = (c, r, m, e) => new THREE.MeshStandardMaterial({
      color: c, roughness: r || 0.65, metalness: m || 0.1,
      emissive: e || 0x000000, emissiveIntensity: e ? 0.35 : 0
    });
    const skin = stdM(0xd8a382, 0.6, 0.05);
    const jacket = stdM(0x1d4ed8, 0.5, 0.2, 0x0c4a6e);
    const armor = stdM(0x38bdf8, 0.35, 0.35, 0x0284c7);
    const pants = stdM(0x1e293b, 0.75, 0.1);
    const boots = stdM(0x0f172a, 0.4, 0.3);
    const hairM = stdM(0x1c1410, 0.85, 0.0);

    // Articulated Legs + Boots
    const legs = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(s * 0.16, 0.86, 0);
      rig.add(p);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.09, 0.42, 10), pants);
      thigh.position.y = -0.21;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.38, 10), pants);
      shin.position.y = -0.58;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.31), boots);
      boot.position.set(0, -0.8, 0.05);
      p.add(thigh, shin, boot);
      legs.push(p);
    }

    // Athletic Torso + Tactical Chest Plate + Belt
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.66, 12), jacket);
    torso.position.y = 1.2; torso.scale.set(1.15, 1, 0.75);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.26), armor);
    chest.position.set(0, 1.3, 0.04);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), boots);
    belt.position.y = 0.9; belt.scale.set(1.15, 1, 0.78);
    rig.add(torso, chest, belt);

    // Realistic Proportioned Head + Styled Hair + Eyes
    const head = new THREE.Group();
    head.position.y = 1.72;
    rig.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skin);
    skull.scale.set(0.94, 1.08, 0.98);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12, 0, TAU, 0, Math.PI * 0.58), hairM);
    hair.position.set(0, 0.03, -0.02); hair.rotation.x = -0.25;
    head.add(skull, hair);

    const eyes = new THREE.Group();
    eyes.position.set(0, 0.02, 0.185);
    head.add(eyes);
    for (const s of [-1, 1]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), MB(0xffffff));
      ew.position.set(s * 0.075, 0, 0);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), MB(0x0f172a));
      ep.position.set(s * 0.075, 0, 0.024);
      eyes.add(ew, ep);
    }

    // Arms + Right-Hand Weapon
    const arms = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(s * 0.31, 1.46, 0);
      rig.add(p);
      const uArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.34, 10), jacket);
      uArm.position.y = -0.17;
      const fArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.32, 10), skin);
      fArm.position.y = -0.46;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skin);
      hand.position.y = -0.64;
      p.add(uArm, fArm, hand);
      if (s === 1) {
        const wpn = new THREE.Group();
        wpn.position.set(0, -0.62, 0.15);
        p.add(wpn);
        g.userData.weaponMesh = wpn;
        g.userData.rightArm = p;
      }
      arms.push(p);
    }

    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe875, transparent: true, opacity: 0.18, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.04; g.add(pool);

    g.userData.rig = rig;
    g.userData.legs = legs;
    g.userData.arms = arms;
    g.userData.head = head;
    g.userData.eyes = eyes;
    g.userData.hasLantern = true;
    g.userData.blinkOff = 1.2;
    g.userData.anim = animHuman;
    return g;
  }

  /* ---------- REALISTIC HORROR MONSTER (Long arms, long hair, fanged mouth, fresh variant each time) ---------- */
  let horrorVariantCounter = 0;
  function mkRealisticHorrorMonster(type, isBig) {
    horrorVariantCounter++;
    const v = horrorVariantCounter;
    const g = new THREE.Group(), rig = new THREE.Group();
    g.add(rig);

    const palettes = [
      { skin: 0x1e161a, hair: 0x09090b, eye: 0xff1e1e },
      { skin: 0x2b1d16, hair: 0x120a07, eye: 0xfacc15 },
      { skin: 0x162226, hair: 0x05090c, eye: 0x38bdf8 },
      { skin: 0x261429, hair: 0x0d0610, eye: 0xf43f5e },
      { skin: 0x1f2418, hair: 0x0a0d08, eye: 0xa3e635 }
    ];
    const pal = palettes[v % palettes.length];
    const skin = new THREE.MeshStandardMaterial({ color: pal.skin, roughness: 0.85, metalness: 0.05, emissive: 0x220004, emissiveIntensity: 0.4 });
    const hairM = new THREE.MeshStandardMaterial({ color: pal.hair, roughness: 0.95 });
    const bone = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.5 });

    // Hunched gaunt torso + exposed ribs
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 1.35, 10), skin);
    torso.position.set(0, 1.25, 0.1); torso.rotation.x = 0.26;
    rig.add(torso);
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.24 - r * 0.015, 0.022, 6, 12, Math.PI * 1.15), bone);
      rib.position.set(0, 1.0 + r * 0.15, 0.22); rib.rotation.x = 0.26;
      rig.add(rib);
    }

    // Spindly legs
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.055, 0.88, 8), skin);
      leg.position.set(s * 0.18, 0.44, -0.04);
      rig.add(leg);
    }

    // Horror Head + Gaping Fanged Mouth + Glowing Eyes + Long Tangled Hair
    const head = new THREE.Group();
    head.position.set(0, 2.0, 0.24);
    rig.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), skin);
    skull.scale.set(0.86, 1.18, 1.04);
    head.add(skull);

    // Glowing eyes (extra eyes on odd variants)
    const eyeMat = MB(pal.eye);
    const ePos = [[-0.11, 0.06, 0.29], [0.11, 0.06, 0.29]];
    if (v % 2 === 1) ePos.push([0, 0.16, 0.3], [-0.17, -0.01, 0.26], [0.17, -0.01, 0.26]);
    for (const [ex, ey, ez] of ePos) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
      e.position.set(ex, ey, ez); head.add(e);
    }

    // Gaping dark mouth + sharp teeth
    const maw = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), MB(0x050002));
    maw.scale.set(0.85, 1.35, 0.6); maw.position.set(0, -0.13, 0.26);
    head.add(maw);
    for (let k = -2; k <= 2; k++) {
      const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.08, 5), bone);
      t1.position.set(k * 0.042, -0.04, 0.34); t1.rotation.x = Math.PI;
      const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.075, 5), bone);
      t2.position.set(k * 0.042, -0.22, 0.33);
      head.add(t1, t2);
    }

    // Long tangled hair strands
    const strands = [];
    for (let h = 0; h < 14; h++) {
      const ang = (h / 14) * TAU;
      const len = 1.0 + (h % 4) * 0.22;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.01, len, 5), hairM);
      st.position.set(Math.sin(ang) * 0.3, -len * 0.34 + 0.08, Math.cos(ang) * 0.3 - 0.05);
      st.rotation.z = Math.sin(ang) * 0.16;
      st.rotation.x = Math.cos(ang) * 0.16;
      head.add(st); strands.push(st);
    }

    // Long elongated clawed arms
    const arms = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(s * 0.38, 1.75, 0.14);
      rig.add(p);
      const uArm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.95, 7), skin);
      uArm.position.y = -0.46;
      const fArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.036, 1.05, 7), skin);
      fArm.position.set(0, -1.35, 0.16); fArm.rotation.x = -0.3;
      p.add(uArm, fArm);
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.25, 5), bone);
        claw.position.set(c * 0.038, -1.9, 0.34); claw.rotation.x = Math.PI * 0.82;
        p.add(claw);
      }
      arms.push(p);
    }

    if (isBig || type === 'titan') g.scale.setScalar(1.55);

    g.userData.anim = function (gg, t) {
      const u = gg.userData, spd = track(gg, t), w = Math.min(1, spd / 3);
      u.rig.position.y = Math.abs(Math.sin(u.ph)) * 0.07 * w;
      u.rig.rotation.z = Math.sin(u.ph * 0.7) * 0.07;
      u.head.rotation.z = Math.sin(t * 3.2 + v) * 0.16;
      u.arms[0].rotation.x = -0.65 + Math.sin(t * 5 + v) * 0.45;
      u.arms[1].rotation.x = -0.65 - Math.sin(t * 5 + v) * 0.45;
    };
    return finish(g, rig, { arms: arms, head: head, strands: strands });
  }

  function buildWeaponModel(wpIdx) {
    const g = new THREE.Group();
    if (wpIdx == null || wpIdx < 0) return g;
    const metal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.28, metalness: 0.88 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.7 });
    const gripM = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.85, metalness: 0.15 });
    const cols = [0x38bdf8, 0xfacc15, 0xf97316, 0xe879f9];
    const col = cols[wpIdx] || 0x38bdf8;
    const glowM = new THREE.MeshBasicMaterial({ color: col });

    // Grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.08), gripM);
    grip.position.set(0, -0.07, -0.03);
    grip.rotation.x = 0.22;
    g.add(grip);

    let mz = 0.34;
    if (wpIdx === 0) {
      // Shadow Pistol
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.085, 0.34), metal);
      body.position.set(0, 0.02, 0.08);
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.035, 0.36), dark);
      slide.position.set(0, 0.065, 0.08);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.22), glowM);
      strip.position.set(0, 0.035, 0.11);
      g.add(body, slide, strip);
      mz = 0.27;
    } else if (wpIdx === 1) {
      // Pulse Blaster
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.46), metal);
      body.position.set(0, 0.02, 0.14);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 8), glowM);
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0.05, 0.18);
      const muzzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.12, 8), dark);
      muzzleTip.rotation.x = Math.PI / 2;
      muzzleTip.position.set(0, 0.02, 0.4);
      g.add(body, core, muzzleTip);
      mz = 0.47;
    } else if (wpIdx === 2) {
      // Scattergun
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.52), dark);
      stock.position.set(0, 0.02, 0.16);
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 8), metal);
      b1.rotation.x = Math.PI / 2; b1.position.set(-0.025, 0.055, 0.26);
      const b2 = b1.clone(); b2.position.x = 0.025;
      const heat = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.03, 0.24), glowM);
      heat.position.set(0, 0.01, 0.28);
      g.add(stock, b1, b2, heat);
      mz = 0.52;
    } else {
      // Diamond Railgun
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.12, 0.58), dark);
      frame.position.set(0, 0.02, 0.2);
      const railT = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.028, 0.56), metal);
      railT.position.set(0, 0.085, 0.28);
      const railB = railT.clone(); railB.position.y = -0.02;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glowM);
      crystal.position.set(0, 0.035, 0.34);
      g.add(frame, railT, railB, crystal);
      mz = 0.58;
    }

    // Muzzle flash cone + star
    const flash = new THREE.Group();
    flash.position.set(0, 0.035, mz);
    const fm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 8), fm);
    cone.rotation.x = Math.PI / 2;
    cone.position.z = 0.14;
    const coreF = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    flash.add(cone, coreF);
    flash.visible = false;
    g.add(flash);
    g.userData.flashMesh = flash;
    g.userData.muzzleZ = mz;
    return g;
  }

  C.setHeroWeapon = function (g, wpIdx) {
    if (!g || !g.userData || !g.userData.weaponMesh) return;
    if (g.userData.weaponIdx === wpIdx) return;
    g.userData.weaponIdx = wpIdx;
    const wm = g.userData.weaponMesh;
    while (wm.children.length) wm.remove(wm.children[0]);
    const model = buildWeaponModel(wpIdx);
    wm.add(model);
    g.userData.flashMesh = model.userData.flashMesh || null;
    g.userData.hasLantern = wpIdx < 0;
  };

  C.triggerHeroFire = function (g, col) {
    if (!g || !g.userData) return;
    g.userData.recoil = 1.0;
    g.userData.flashT = 1.0;
    if (g.userData.flashMesh) {
      g.userData.flashMesh.visible = true;
      if (col && g.userData.flashMesh.children[0]) {
        g.userData.flashMesh.children[0].material.color.setHex(col);
      }
    }
  };

  C.mkCartoonPlayer = function () {
    const g = buildRealisticHero();
    C.setHeroWeapon(g, -1);
    return g;
  };
  C.mkCartoonMonster = function (type, isBig) {
    return addBlob(mkRealisticHorrorMonster(type, isBig), isBig ? 1.35 : 0.85);
  };
})();
