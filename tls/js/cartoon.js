(function () {
  'use strict';

  // 4-band crisp cel-shading gradient for Three.js r128 MeshToonMaterial
  const gradData = new Uint8Array([
    70, 70, 70, 255,
    135, 135, 135, 255,
    205, 205, 205, 255,
    255, 255, 255, 255
  ]);
  const toonGrad = new THREE.DataTexture(gradData, 4, 1, THREE.RGBAFormat);
  toonGrad.minFilter = THREE.NearestFilter;
  toonGrad.magFilter = THREE.NearestFilter;
  toonGrad.needsUpdate = true;

  function toonMat(color, emissive, opts) {
    return new THREE.MeshToonMaterial(Object.assign({
      color: color,
      gradientMap: toonGrad,
      emissive: emissive || 0x000000,
      emissiveIntensity: emissive ? 0.45 : 0
    }, opts || {}));
  }

  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x09090d, side: THREE.BackSide });
  function addOutline(mesh, scale) {
    const s = scale || 1.08;
    const out = new THREE.Mesh(mesh.geometry, outlineMat);
    out.position.copy(mesh.position);
    out.rotation.copy(mesh.rotation);
    out.scale.copy(mesh.scale).multiplyScalar(s);
    if (mesh.parent) mesh.parent.add(out);
    return out;
  }

  /* ---------- REALISTIC MATERIAL (sirf locations ke liye: floor, deewar, props) ---------- */
  function realMat(color, emissive, opts) {
    const o = Object.assign({
      color: color,
      roughness: 0.88,
      metalness: 0.0,
      emissive: emissive || 0x000000,
      emissiveIntensity: emissive ? 0.35 : 0
    }, opts || {});
    if (o.map && !o.bumpMap) { o.bumpMap = o.map; o.bumpScale = o.bumpScale || 0.045; }
    return new THREE.MeshStandardMaterial(o);
  }

  /* ---------- REALISTIC 512x512 TEXTURE HELPERS ---------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function noise(x, n, a, light) {
    for (let i = 0; i < n; i++) {
      const v = light ? 255 : 0;
      x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + rnd(0.02, a) + ')';
      const s = rnd(1, 3.2);
      x.fillRect(rnd(0, 512), rnd(0, 512), s, s);
    }
  }
  function blotches(x, n, col, rMin, rMax) {
    for (let i = 0; i < n; i++) {
      const cx = rnd(0, 512), cy = rnd(0, 512), r = rnd(rMin, rMax);
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  }
  function streaks(x, n, col) {
    for (let i = 0; i < n; i++) {
      const sx = rnd(0, 512), w = rnd(3, 14), h = rnd(80, 320);
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(sx, 0, w, h);
    }
  }
  function crack(x, n, col) {
    x.strokeStyle = col;
    x.lineWidth = 1.3;
    for (let i = 0; i < n; i++) {
      let px = rnd(0, 512), py = rnd(0, 512);
      x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 6; k++) { px += rnd(-22, 22); py += rnd(-22, 22); x.lineTo(px, py); }
      x.stroke();
    }
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const c = v => Math.max(0, Math.min(255, Math.round(v + amt)));
    return 'rgb(' + c(n >> 16) + ',' + c((n >> 8) & 255) + ',' + c(n & 255) + ')';
  }
  function bricks(x, base, mortar, bw, bh, jitter) {
    x.fillStyle = mortar; x.fillRect(0, 0, 512, 512);
    for (let row = 0, y = 0; y < 512; row++, y += bh) {
      const off = row % 2 ? bw / 2 : 0;
      for (let bx = -off; bx < 512; bx += bw) {
        x.fillStyle = shade(base, rnd(-jitter, jitter));
        x.fillRect(bx + 3, y + 3, bw - 6, bh - 6);
      }
    }
  }
  function finishTex(c, rep) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (rep) t.repeat.set(rep, rep);
    t.anisotropy = 4;
    return t;
  }

  function makeFloorTex(locId, repeatN) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const x = c.getContext('2d');

    if (locId === 'hospital') {
      /* purani vinyl tiles, grout, daag */
      x.fillStyle = '#4c5551'; x.fillRect(0, 0, 512, 512);
      for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) {
        x.fillStyle = shade((tx + ty) % 2 ? '#a9b2ab' : '#c3c7bd', rnd(-10, 8));
        x.fillRect(tx * 128 + 2, ty * 128 + 2, 124, 124);
      }
      noise(x, 2600, 0.12, false);
      blotches(x, 6, 'rgba(70,60,40,0.22)', 30, 90);
      blotches(x, 2, 'rgba(95,18,22,0.28)', 12, 34);
      crack(x, 4, 'rgba(40,40,38,0.55)');
    } else if (locId === 'forest') {
      /* geeli mitti, ghaas aur patte */
      x.fillStyle = '#3d3424'; x.fillRect(0, 0, 512, 512);
      blotches(x, 40, 'rgba(58,82,34,0.55)', 30, 90);
      blotches(x, 18, 'rgba(25,20,12,0.5)', 20, 60);
      for (let i = 0; i < 900; i++) {
        x.strokeStyle = 'rgba(' + Math.round(rnd(60, 110)) + ',' + Math.round(rnd(100, 150)) + ',' + Math.round(rnd(30, 60)) + ',0.7)';
        x.lineWidth = 1.2;
        const gx = rnd(0, 512), gy = rnd(0, 512);
        x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + rnd(-3, 3), gy - rnd(4, 10)); x.stroke();
      }
      for (let i = 0; i < 70; i++) {
        x.fillStyle = 'rgba(' + Math.round(rnd(90, 140)) + ',' + Math.round(rnd(55, 80)) + ',20,0.75)';
        x.beginPath(); x.ellipse(rnd(0, 512), rnd(0, 512), rnd(3, 7), rnd(1.5, 3), rnd(0, 3), 0, 7); x.fill();
      }
      noise(x, 2000, 0.15, false);
    } else if (locId === 'station') {
      /* ghise hue concrete pavers + peeli tactile patti */
      x.fillStyle = '#3a3936'; x.fillRect(0, 0, 512, 512);
      for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) {
        x.fillStyle = shade('#77736b', rnd(-14, 10));
        x.fillRect(tx * 128 + 3, ty * 128 + 3, 122, 122);
      }
      noise(x, 3500, 0.16, false);
      noise(x, 900, 0.08, true);
      x.fillStyle = '#b8901f'; x.fillRect(0, 452, 512, 40);
      x.fillStyle = 'rgba(60,45,10,0.45)';
      for (let i = 6; i < 512; i += 14) for (let j = 458; j < 490; j += 12) { x.beginPath(); x.arc(i, j, 3, 0, 7); x.fill(); }
      blotches(x, 7, 'rgba(20,18,15,0.3)', 25, 80);
      crack(x, 5, 'rgba(25,25,22,0.6)');
    } else if (locId === 'carnival') {
      /* purana lakdi ka boardwalk */
      x.fillStyle = '#2c1d14'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 8; i++) {
        x.fillStyle = shade('#6e4a33', rnd(-16, 12));
        x.fillRect(i * 64 + 2, 0, 60, 512);
        x.strokeStyle = 'rgba(30,18,10,0.35)'; x.lineWidth = 1;
        for (let k = 0; k < 7; k++) {
          const gx = i * 64 + rnd(6, 56);
          x.beginPath(); x.moveTo(gx, 0); x.bezierCurveTo(gx + rnd(-6, 6), 170, gx + rnd(-6, 6), 340, gx, 512); x.stroke();
        }
        const cut = rnd(60, 450);
        x.fillStyle = '#21150e'; x.fillRect(i * 64 + 2, cut, 60, 3);
        x.fillStyle = '#9a9a9a';
        x.fillRect(i * 64 + 8, cut - 9, 3, 3); x.fillRect(i * 64 + 52, cut - 9, 3, 3);
      }
      noise(x, 2200, 0.14, false);
      blotches(x, 5, 'rgba(120,20,60,0.18)', 30, 70);
    } else if (locId === 'drowned') {
      /* geele cobblestone aur paani ke puddle */
      x.fillStyle = '#10181c'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 160; i++) {
        x.fillStyle = shade('#3c4a52', rnd(-16, 14));
        x.beginPath(); x.ellipse(rnd(0, 512), rnd(0, 512), rnd(16, 26), rnd(12, 20), rnd(0, 3), 0, 7); x.fill();
      }
      noise(x, 2000, 0.14, false);
      blotches(x, 6, 'rgba(40,90,120,0.4)', 40, 110);
      blotches(x, 10, 'rgba(160,210,235,0.12)', 6, 18);
    } else {
      /* Memory Lab: metal floor plates */
      x.fillStyle = '#1b1e24'; x.fillRect(0, 0, 512, 512);
      for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
        const px = tx * 256 + 3, py = ty * 256 + 3;
        x.fillStyle = shade('#5a606b', rnd(-8, 8)); x.fillRect(px, py, 250, 250);
        for (let k = 0; k < 60; k++) { x.fillStyle = 'rgba(255,255,255,0.04)'; x.fillRect(px, py + rnd(0, 250), 250, 1); }
        x.fillStyle = '#2e323a';
        for (const [rx, ry] of [[14, 14], [236, 14], [14, 236], [236, 236]]) { x.beginPath(); x.arc(px + rx, py + ry, 5, 0, 7); x.fill(); }
      }
      noise(x, 1500, 0.1, false);
      blotches(x, 4, 'rgba(0,0,0,0.25)', 40, 90);
    }
    return finishTex(c, repeatN);
  }

  function makeWallTex(locId, baseHex) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const x = c.getContext('2d');

    if (locId === 'hospital') {
      /* upar purana plaster, neeche tiles, seelan ke nishaan */
      x.fillStyle = '#9aa39b'; x.fillRect(0, 0, 512, 512);
      blotches(x, 14, 'rgba(120,110,80,0.25)', 40, 120);
      for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 8; tx++) {
        x.fillStyle = shade('#d0d6cf', rnd(-10, 6));
        x.fillRect(tx * 64 + 2, 300 + ty * 53 + 2, 60, 49);
      }
      x.fillStyle = '#5d6b66'; x.fillRect(0, 290, 512, 12);
      streaks(x, 10, 'rgba(70,60,40,0.3)');
      crack(x, 6, 'rgba(40,40,35,0.6)');
    } else if (locId === 'forest') {
      /* kaai lage purane patthar */
      bricks(x, '#5d6056', '#22241f', 128, 74, 18);
      blotches(x, 26, 'rgba(60,95,35,0.55)', 20, 70);
      noise(x, 2600, 0.18, false);
    } else if (locId === 'station') {
      /* purani laal eent + ganda plaster */
      bricks(x, '#7a4a3a', '#3b342e', 96, 40, 16);
      blotches(x, 8, 'rgba(160,150,135,0.5)', 50, 140);
      streaks(x, 14, 'rgba(20,18,15,0.4)');
      noise(x, 2500, 0.15, false);
    } else if (locId === 'carnival') {
      /* rang utri hui laal-safed lakdi ki patti */
      for (let i = 0; i < 8; i++) {
        x.fillStyle = shade(i % 2 ? '#d8cdb8' : '#8f2f3c', rnd(-12, 6));
        x.fillRect(i * 64, 0, 64, 512);
        x.fillStyle = 'rgba(20,10,8,0.6)'; x.fillRect(i * 64, 0, 2, 512);
      }
      blotches(x, 14, 'rgba(60,40,25,0.35)', 20, 70);
      streaks(x, 12, 'rgba(30,15,10,0.35)');
      noise(x, 2600, 0.16, false);
      x.fillStyle = '#3b2a20'; x.fillRect(0, 470, 512, 42);
    } else if (locId === 'drowned') {
      /* geeli kaali eent, paani ki line aur kaai */
      bricks(x, '#3e4a52', '#1a2024', 110, 44, 12);
      const g = x.createLinearGradient(0, 340, 0, 512);
      g.addColorStop(0, 'rgba(20,60,45,0)');
      g.addColorStop(1, 'rgba(25,70,50,0.75)');
      x.fillStyle = g; x.fillRect(0, 340, 512, 172);
      x.fillStyle = 'rgba(150,200,210,0.25)'; x.fillRect(0, 380, 512, 3);
      streaks(x, 12, 'rgba(10,15,18,0.45)');
      noise(x, 2400, 0.16, false);
    } else {
      /* Memory Lab: metal panels, rivets */
      x.fillStyle = '#23272f'; x.fillRect(0, 0, 512, 512);
      for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
        const px = tx * 256 + 3, py = ty * 256 + 3;
        x.fillStyle = shade('#59606d', rnd(-10, 8)); x.fillRect(px, py, 250, 250);
        x.fillStyle = '#2c3038';
        for (let k = 12; k < 250; k += 40) { x.beginPath(); x.arc(px + 8, py + k, 3, 0, 7); x.fill(); x.beginPath(); x.arc(px + 242, py + k, 3, 0, 7); x.fill(); }
      }
      x.fillStyle = 'rgba(56,189,248,0.6)'; x.fillRect(0, 248, 512, 4);
      streaks(x, 6, 'rgba(0,0,0,0.3)');
      noise(x, 1600, 0.1, false);
    }
    return finishTex(c, 0);
  }

  /* ---------- CARTOON CHARACTERS & MONSTERS ---------- */
  function mkCartoonPlayer() {
    const g = new THREE.Group();
    const jacket = toonMat(0x38bdf8, 0x0c4a6e);
    const skin = toonMat(0xfde0c2, 0x2b190e);
    const pants = toonMat(0x1e293b);
    const pack = toonMat(0xea580c);

    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.45, 10), pants);
    legs.position.y = 0.22;
    g.add(legs); addOutline(legs);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.85, 10), jacket);
    torso.position.y = 0.72;
    g.add(torso); addOutline(torso);

    // Expressive cartoon head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), skin);
    head.position.y = 1.5;
    g.add(head); addOutline(head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.49, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      toonMat(0x291a10)
    );
    hair.position.y = 1.56;
    g.add(hair);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
      eye.position.set(s * 0.17, 1.5, 0.42);
      g.add(eye);
    }

    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.28), pack);
    bp.position.set(0, 0.78, -0.38);
    g.add(bp); addOutline(bp);

    // Lantern / Flashlight
    const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.36, 8), toonMat(0xfacc15, 0xca8a04));
    torch.rotation.x = Math.PI / 2;
    torch.position.set(0.38, 0.78, 0.4);
    g.add(torch);

    // Warm yellow lantern pool on floor (Screenshot 687)
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(3.6, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe875, transparent: true, opacity: 0.2, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.04;
    g.add(pool);

    g.userData.body = torso;
    return g;
  }

  function mkCartoonShadow() {
    // Spooky-cute cartoon shadow creature with glowing eyes & jagged grin (Screenshot 687)
    const g = new THREE.Group();
    const dark = new THREE.MeshBasicMaterial({ color: 0x050509 });

    const body = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.35, 10), dark);
    body.position.y = 0.72;
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 12), dark);
    head.position.y = 1.5;
    g.add(head);

    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.45, 6), dark);
      horn.position.set(s * 0.32, 1.96, 0);
      horn.rotation.z = -s * 0.35;
      g.add(horn);

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.58, 6), dark);
      arm.position.set(s * 0.55, 0.96, 0.16);
      arm.rotation.z = s * 0.65;
      g.add(arm);
    }

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeMat);
      eye.position.set(s * 0.19, 1.56, 0.43);
      eye.scale.set(1, 1.3, 0.6);
      g.add(eye);
    }

    const grin = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.1, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    grin.position.set(0, 1.34, 0.45);
    g.add(grin);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 1.28, 24),
      new THREE.MeshBasicMaterial({ color: 0x9333ea, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    g.add(ring);

    g.userData.eye = eyeMat;
    g.userData.head = head;
    return g;
  }

  function mkCartoonMonster(type) {
    const g = new THREE.Group();
    if (type === 'copy') {
      const m = toonMat(0x3b82f6, 0x1d4ed8);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 1.0, 10), m);
      b.position.y = 0.55;
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 10), m);
      h.position.y = 1.4;
      g.add(b, h); addOutline(b); addOutline(h);
      return g;
    }

    if (type === 'follower') {
      const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.75, 10), toonMat(0xb91c1c, 0x450a0a));
      cloak.position.y = 0.88;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), toonMat(0x1f0808));
      head.position.y = 1.55;
      g.add(cloak, head); addOutline(cloak); addOutline(head);
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        e.position.set(s * 0.15, 1.58, 0.36);
        g.add(e);
      }
    } else if (type === 'watcher') {
      const m = toonMat(0xe2e8f0, 0x334155);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.9, 0.65), m);
      b.position.y = 0.98;
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), m);
      h.position.y = 2.08;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      eye.position.set(0, 2.08, 0.4);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0x000000 }));
      pupil.position.set(0, 2.08, 0.58);
      g.add(b, h, eye, pupil); addOutline(b); addOutline(h);
    } else if (type === 'crawler') {
      const m = toonMat(0x10b981, 0x064e3b);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), m);
      body.scale.set(1.2, 0.55, 1.4);
      body.position.y = 0.38;
      g.add(body); addOutline(body);
      for (const s of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.11, 0.11), toonMat(0x064e3b));
          leg.position.set(s * 0.65, 0.25, i * 0.35);
          leg.rotation.z = -s * 0.4;
          g.add(leg);
        }
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), new THREE.MeshBasicMaterial({ color: 0xa7f3d0 }));
        e.position.set(s * 0.2, 0.48, 0.64);
        g.add(e);
      }
    } else if (type === 'collector') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), toonMat(0xf59e0b, 0x78350f));
      body.position.y = 0.7;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), toonMat(0xfde68a));
      head.position.y = 1.42;
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), toonMat(0x92400e));
      sack.position.set(0, 0.75, -0.55);
      g.add(body, head, sack); addOutline(body); addOutline(head); addOutline(sack);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.25, 1.35), toonMat(0x9333ea, 0x3b0764));
      body.position.y = 0.65;
      g.add(body); addOutline(body);
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0xe9d5ff }));
        e.position.set(s * 0.28, 0.95, 0.68);
        g.add(e);
      }
    }
    return g;
  }

  window.CARTOON = {
    toonMat: toonMat,
    realMat: realMat,
    addOutline: addOutline,
    makeFloorTex: makeFloorTex,
    makeWallTex: makeWallTex,
    mkCartoonPlayer: mkCartoonPlayer,
    mkCartoonShadow: mkCartoonShadow,
    mkCartoonMonster: mkCartoonMonster
  };
})();
