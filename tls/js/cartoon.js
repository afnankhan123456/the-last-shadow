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

  /* ---------- HIGH-DETAIL 256x256 CARTOON TEXTURES ---------- */
  function makeFloorTex(locId, repeatN) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');

    if (locId === 'hospital') {
      // Grimy hospital square tiles with cracks & bloodstains (Screenshots 688-695)
      x.fillStyle = '#5a6b68';
      x.fillRect(0, 0, 256, 256);
      for (let ty = 0; ty < 4; ty++) {
        for (let tx = 0; tx < 4; tx++) {
          x.fillStyle = (tx + ty) % 2 === 0 ? '#667874' : '#52625f';
          x.fillRect(tx * 64 + 2, ty * 64 + 2, 60, 60);
        }
      }
      x.strokeStyle = '#242e2c';
      x.lineWidth = 4;
      for (let i = 0; i <= 256; i += 64) {
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke();
        x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke();
      }
      // Tile cracks & subtle stain
      x.strokeStyle = '#2d3735';
      x.lineWidth = 2;
      x.beginPath(); x.moveTo(74, 80); x.lineTo(96, 102); x.lineTo(88, 118); x.stroke();
      x.fillStyle = 'rgba(130, 20, 25, 0.32)';
      x.beginPath(); x.arc(172, 92, 18, 0, 7); x.fill();
      x.beginPath(); x.arc(188, 104, 8, 0, 7); x.fill();
    } else if (locId === 'forest') {
      // Mossy green grass + cobblestone ruin tiles (Screenshot 687)
      x.fillStyle = '#557a2a';
      x.fillRect(0, 0, 256, 256);
      // Cobblestone ruin patches
      const stones = [[24, 24, 86, 86], [126, 32, 92, 74], [34, 136, 80, 92], [134, 132, 94, 88]];
      for (const [sx, sy, sw, sh] of stones) {
        x.fillStyle = '#7b8088';
        x.fillRect(sx, sy, sw, sh);
        x.fillStyle = '#8e939c';
        x.fillRect(sx + 6, sy + 6, sw - 16, sh - 16);
        x.strokeStyle = '#2c3036';
        x.lineWidth = 5;
        x.strokeRect(sx, sy, sw, sh);
      }
      // Cartoon grass blades
      x.fillStyle = '#73a338';
      for (const [gx, gy] of [[10, 120], [220, 20], [116, 232], [230, 140], [12, 220]]) {
        x.fillRect(gx, gy, 14, 8);
        x.fillRect(gx + 4, gy - 6, 6, 6);
      }
    } else if (locId === 'station') {
      // Railway cobblestone platform with yellow safety stripe
      x.fillStyle = '#3f4552';
      x.fillRect(0, 0, 256, 256);
      for (let ty = 0; ty < 4; ty++) {
        for (let tx = 0; tx < 4; tx++) {
          x.fillStyle = (tx + ty) % 2 === 0 ? '#4d5463' : '#383e4a';
          x.fillRect(tx * 64 + 3, ty * 64 + 3, 58, 58);
        }
      }
      x.strokeStyle = '#1d2129';
      x.lineWidth = 4;
      x.strokeRect(0, 0, 256, 256);
      x.fillStyle = '#eab308';
      x.fillRect(0, 228, 256, 18);
      x.fillStyle = '#1d2129';
      for (let i = 0; i < 256; i += 32) x.fillRect(i, 228, 12, 18);
    } else if (locId === 'carnival') {
      // Vibrant eerie carnival checkered plaza
      for (let ty = 0; ty < 4; ty++) {
        for (let tx = 0; tx < 4; tx++) {
          x.fillStyle = (tx + ty) % 2 === 0 ? '#6b2852' : '#401835';
          x.fillRect(tx * 64, ty * 64, 64, 64);
        }
      }
      x.strokeStyle = '#240b1d';
      x.lineWidth = 4;
      for (let i = 0; i <= 256; i += 64) {
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke();
        x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke();
      }
      x.fillStyle = 'rgba(250, 204, 21, 0.22)';
      x.beginPath(); x.arc(128, 128, 20, 0, 7); x.fill();
    } else if (locId === 'drowned') {
      // Wet blue-slate tiles with cartoon water ripples
      x.fillStyle = '#184763';
      x.fillRect(0, 0, 256, 256);
      for (let ty = 0; ty < 4; ty++) {
        for (let tx = 0; tx < 4; tx++) {
          x.fillStyle = (tx + ty) % 2 === 0 ? '#1d5475' : '#143f59';
          x.fillRect(tx * 64 + 2, ty * 64 + 2, 60, 60);
        }
      }
      x.strokeStyle = '#0a2233';
      x.lineWidth = 4;
      x.strokeRect(0, 0, 256, 256);
      x.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      x.lineWidth = 3;
      x.beginPath(); x.arc(96, 112, 28, 0.2, 2.4); x.stroke();
      x.beginPath(); x.arc(185, 68, 18, 0.8, 3.0); x.stroke();
    } else {
      // Memory Lab sci-fi grid tiles
      x.fillStyle = '#2b344f';
      x.fillRect(0, 0, 256, 256);
      x.strokeStyle = '#47598a';
      x.lineWidth = 4;
      x.strokeRect(2, 2, 252, 252);
      x.strokeRect(64, 64, 128, 128);
      x.fillStyle = '#38bdf8';
      x.fillRect(122, 122, 12, 12);
    }

    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatN, repeatN);
    return t;
  }

  function makeWallTex(locId, baseHex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#' + baseHex.toString(16).padStart(6, '0');
    x.fillRect(0, 0, 128, 128);
    // Bold cartoon trim & brick lines
    x.strokeStyle = '#0d0e14';
    x.lineWidth = 5;
    x.strokeRect(2, 2, 124, 124);
    x.lineWidth = 2;
    for (let y = 32; y < 128; y += 32) {
      x.beginPath(); x.moveTo(0, y); x.lineTo(128, y); x.stroke();
    }
    x.fillStyle = 'rgba(255,255,255,0.18)';
    x.fillRect(5, 5, 118, 16);
    return new THREE.CanvasTexture(c);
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
    addOutline: addOutline,
    makeFloorTex: makeFloorTex,
    makeWallTex: makeWallTex,
    mkCartoonPlayer: mkCartoonPlayer,
    mkCartoonShadow: mkCartoonShadow,
    mkCartoonMonster: mkCartoonMonster
  };
})();
