(function () {
  'use strict';

  // 3-band cel-shading gradient map for Three.js r128 MeshToonMaterial
  const gradData = new Uint8Array([80, 80, 80, 255, 165, 165, 165, 255, 255, 255, 255, 255]);
  const toonGrad = new THREE.DataTexture(gradData, 3, 1, THREE.RGBAFormat);
  toonGrad.minFilter = THREE.NearestFilter;
  toonGrad.magFilter = THREE.NearestFilter;
  toonGrad.needsUpdate = true;

  function toonMat(color, emissive, opts) {
    const o = Object.assign({
      color: color,
      gradientMap: toonGrad,
      emissive: emissive || 0x000000,
      emissiveIntensity: emissive ? 0.5 : 0
    }, opts || {});
    return new THREE.MeshToonMaterial(o);
  }

  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x08080c, side: THREE.BackSide });
  function addOutline(mesh, scale) {
    const s = scale || 1.07;
    const out = new THREE.Mesh(mesh.geometry, outlineMat);
    out.position.copy(mesh.position);
    out.rotation.copy(mesh.rotation);
    out.scale.copy(mesh.scale).multiplyScalar(s);
    if (mesh.parent) mesh.parent.add(out);
    return out;
  }

  /* ---------- PROCEDURAL CARTOON FLOOR & WALL TEXTURES ---------- */
  function makeFloorTex(locId, repeatN) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');

    if (locId === 'hospital') {
      // Sterile/grimy hospital tiles with subtle cracks & stains (Screenshots 688-695)
      x.fillStyle = '#536260';
      x.fillRect(0, 0, 128, 128);
      for (let ty = 0; ty < 4; ty++) {
        for (let tx = 0; tx < 4; tx++) {
          x.fillStyle = (tx + ty) % 2 === 0 ? '#5c6c6a' : '#4b5a58';
          x.fillRect(tx * 32 + 1, ty * 32 + 1, 30, 30);
        }
      }
      x.strokeStyle = '#252f2e';
      x.lineWidth = 2;
      for (let i = 0; i <= 128; i += 32) {
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke();
        x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke();
      }
      // Subtle dark stain
      x.fillStyle = 'rgba(110, 18, 22, 0.28)';
      x.beginPath(); x.arc(82, 46, 11, 0, 7); x.fill();
    } else if (locId === 'forest') {
      // Mossy grass & stone ruin tiles (Screenshot 687)
      x.fillStyle = '#4f6d28';
      x.fillRect(0, 0, 128, 128);
      // Stone path tiles in center
      x.fillStyle = '#6f7378';
      x.fillRect(16, 16, 44, 44);
      x.fillRect(68, 20, 40, 36);
      x.fillRect(22, 70, 38, 42);
      x.strokeStyle = '#2d3238';
      x.lineWidth = 3;
      x.strokeRect(16, 16, 44, 44);
      x.strokeRect(68, 20, 40, 36);
      x.strokeRect(22, 70, 38, 42);
      // Grass tufts
      x.fillStyle = '#698f36';
      x.fillRect(80, 82, 10, 6);
      x.fillRect(96, 98, 8, 6);
      x.fillRect(8, 92, 10, 5);
    } else if (locId === 'station') {
      // Old railway cobblestone & platform tiles
      x.fillStyle = '#3b404a';
      x.fillRect(0, 0, 128, 128);
      for (let ty = 0; ty < 4; ty++) {
        for (let tx = 0; tx < 4; tx++) {
          x.fillStyle = (tx + ty) % 2 === 0 ? '#454b57' : '#353a44';
          x.fillRect(tx * 32 + 2, ty * 32 + 2, 28, 28);
        }
      }
      // Yellow platform safety stripe on edge
      x.fillStyle = '#caa030';
      x.fillRect(0, 116, 128, 8);
    } else if (locId === 'carnival') {
      // Checkered carnival plaza
      for (let ty = 0; ty < 4; ty++) {
        for (let tx = 0; tx < 4; tx++) {
          x.fillStyle = (tx + ty) % 2 === 0 ? '#5c2648' : '#3a1830';
          x.fillRect(tx * 32, ty * 32, 32, 32);
        }
      }
      x.strokeStyle = '#220b1a';
      x.lineWidth = 2;
      x.strokeRect(0, 0, 128, 128);
    } else if (locId === 'drowned') {
      // Wet blue-slate tiles with water ripples
      x.fillStyle = '#153b52';
      x.fillRect(0, 0, 128, 128);
      x.strokeStyle = '#0b2230';
      x.lineWidth = 3;
      for (let i = 0; i <= 128; i += 32) {
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke();
        x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke();
      }
      x.strokeStyle = 'rgba(110, 210, 255, 0.35)';
      x.lineWidth = 2;
      x.beginPath(); x.arc(54, 64, 18, 0.3, 2.5); x.stroke();
      x.beginPath(); x.arc(90, 32, 12, 0.8, 3.1); x.stroke();
    } else {
      // Memory Lab clean sci-fi grid
      x.fillStyle = '#293048';
      x.fillRect(0, 0, 128, 128);
      x.strokeStyle = '#405080';
      x.lineWidth = 2;
      x.strokeRect(2, 2, 124, 124);
      x.strokeRect(32, 32, 64, 64);
      x.fillStyle = '#5070c0';
      x.fillRect(60, 60, 8, 8);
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
    // Cartoon brick / panel lines
    x.strokeStyle = '#121218';
    x.lineWidth = 4;
    x.strokeRect(2, 2, 124, 124);
    x.lineWidth = 2;
    for (let y = 32; y < 128; y += 32) {
      x.beginPath(); x.moveTo(0, y); x.lineTo(128, y); x.stroke();
    }
    if (locId === 'hospital' || locId === 'lab') {
      // Top trim band
      x.fillStyle = 'rgba(255,255,255,0.16)';
      x.fillRect(4, 4, 120, 18);
    }
    return new THREE.CanvasTexture(c);
  }

  /* ---------- CARTOON CHARACTERS & MONSTERS ---------- */
  function mkCartoonPlayer() {
    const g = new THREE.Group();
    const shirt = toonMat(0x38bdf8, 0x0a2540);
    const skin = toonMat(0xfde0c2, 0x2a1a10);
    const pants = toonMat(0x1e293b);
    const pack = toonMat(0xd97706);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.85, 10), shirt);
    torso.position.y = 0.72;
    g.add(torso); addOutline(torso);

    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.45, 10), pants);
    legs.position.y = 0.22;
    g.add(legs); addOutline(legs);

    // Big expressive cartoon head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), skin);
    head.position.y = 1.48;
    g.add(head); addOutline(head);

    // Hair cap
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.47, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), toonMat(0x2b1d14));
    hair.position.y = 1.54;
    g.add(hair);

    // Cartoon eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeMat);
      eye.position.set(s * 0.16, 1.48, 0.41);
      g.add(eye);
    }

    // Backpack
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.55, 0.28), pack);
    bp.position.set(0, 0.78, -0.36);
    g.add(bp); addOutline(bp);

    // Handheld warm flashlight
    const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.35, 8), toonMat(0xfacc15, 0xca8a04));
    torch.rotation.x = Math.PI / 2;
    torch.position.set(0.36, 0.75, 0.38);
    g.add(torch);

    // Warm yellow ground lantern pool (like Screenshot 687!)
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe875, transparent: true, opacity: 0.16, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.04;
    g.add(pool);

    g.userData.body = torso;
    return g;
  }

  function mkCartoonShadow() {
    // Spooky-cute cartoon shadow creature with big glowing eyes & jagged grin (Screenshot 687)
    const g = new THREE.Group();
    const dark = new THREE.MeshBasicMaterial({ color: 0x050508 });

    const body = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.35, 10), dark);
    body.position.y = 0.72;
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), dark);
    head.position.y = 1.48;
    g.add(head);

    // Jagged cartoon shadow horns/wisps
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), dark);
      horn.position.set(s * 0.3, 1.92, 0);
      horn.rotation.z = -s * 0.35;
      g.add(horn);

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CylinderGeometry(0.08, 0.12, 0.55, 6) : new THREE.CylinderGeometry(0.08, 0.12, 0.55, 6), dark);
      arm.position.set(s * 0.52, 0.95, 0.15);
      arm.rotation.z = s * 0.65;
      g.add(arm);
    }

    // Glowing eyes + jagged cartoon grin
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
      eye.position.set(s * 0.18, 1.54, 0.41);
      eye.scale.set(1, 1.3, 0.6);
      g.add(eye);
    }
    const grin = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.09, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    grin.position.set(0, 1.32, 0.43);
    g.add(grin);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.25, 24),
      new THREE.MeshBasicMaterial({ color: 0x7a1a7a, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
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
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), m);
      h.position.y = 1.38;
      g.add(b, h); addOutline(b); addOutline(h);
      return g;
    }

    if (type === 'follower') {
      const m = toonMat(0xb91c1c, 0x450a0a);
      const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.75, 10), m);
      cloak.position.y = 0.88;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), toonMat(0x1f0808));
      head.position.y = 1.55;
      g.add(cloak, head); addOutline(cloak); addOutline(head);
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        e.position.set(s * 0.14, 1.56, 0.34);
        g.add(e);
      }
    } else if (type === 'watcher') {
      const m = toonMat(0xe2e8f0, 0x334155);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.95, 0.65), m);
      b.position.y = 1.0;
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), m);
      h.position.y = 2.1;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      eye.position.set(0, 2.1, 0.38);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0x000000 }));
      pupil.position.set(0, 2.1, 0.55);
      g.add(b, h, eye, pupil); addOutline(b); addOutline(h);
    } else if (type === 'crawler') {
      const m = toonMat(0x10b981, 0x064e3b);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), m);
      body.scale.set(1.2, 0.55, 1.4);
      body.position.y = 0.38;
      g.add(body); addOutline(body);
      for (const s of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.1), toonMat(0x064e3b));
          leg.position.set(s * 0.65, 0.25, i * 0.35);
          leg.rotation.z = -s * 0.4;
          g.add(leg);
        }
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), new THREE.MeshBasicMaterial({ color: 0xa7f3d0 }));
        e.position.set(s * 0.2, 0.48, 0.62);
        g.add(e);
      }
    } else if (type === 'collector') {
      const m = toonMat(0xf59e0b, 0x78350f);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), m);
      body.position.y = 0.7;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), toonMat(0xfde68a));
      head.position.y = 1.42;
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), toonMat(0x92400e));
      sack.position.set(0, 0.75, -0.55);
      g.add(body, head, sack); addOutline(body); addOutline(head); addOutline(sack);
    } else {
      // Sleeper
      const m = toonMat(0x9333ea, 0x3b0764);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.25, 1.35), m);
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

  /* ---------- LOCATION-SPECIFIC CARTOON PROPS & ROOMS ---------- */
  function decorateLocation(worldGroup, L, S, WH, d0, openTiles, pickFn) {
    const locId = L.loc.id;
    const props = { train: null, rides: [] };

    // Pick safe open tiles that aren't start (1,1) or exit
    const candidates = openTiles.filter(t => d0[t.i + t.j * L.n] >= 2 && !(t.i === L.exit.i && t.j === L.exit.j));

    const placeProp = (mesh, x, y, z, rotY) => {
      mesh.position.set(x, y, z);
      if (rotY) mesh.rotation.y = rotY;
      worldGroup.add(mesh);
    };

    const count = Math.min(14, Math.floor(candidates.length * 0.14));
    for (let k = 0; k < count; k++) {
      const t = pickFn(candidates);
      const px = t.i * S + (Math.random() - 0.5) * 1.1;
      const pz = t.j * S + (Math.random() - 0.5) * 1.1;

      if (locId === 'hospital') {
        // Hospital Beds, Desks, Filing Cabinets, Potted Plants (Screenshots 688-696)
        if (k % 3 === 0) {
          const bed = new THREE.Group();
          const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.9), toonMat(0xcbd5e1));
          frame.position.y = 0.22;
          const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.18, 1.2), toonMat(0x34d399));
          blanket.position.set(0, 0.42, 0.25);
          const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.4), toonMat(0xf8fafc));
          pillow.position.set(0, 0.44, -0.65);
          bed.add(frame, blanket, pillow); addOutline(frame);
          placeProp(bed, px, 0, pz, (k % 2) * Math.PI / 2);
        } else if (k % 3 === 1) {
          const desk = new THREE.Group();
          const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 0.8), toonMat(0xb45309));
          top.position.y = 0.35;
          const paper = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.5), toonMat(0xfef3c7));
          paper.position.set(0.2, 0.7, 0);
          desk.add(top, paper); addOutline(top);
          placeProp(desk, px, 0, pz, 0);
        } else {
          const plant = new THREE.Group();
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.18, 0.35, 8), toonMat(0x9a3412));
          pot.position.y = 0.18;
          const bush = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), toonMat(0x22c55e));
          bush.position.y = 0.55;
          plant.add(pot, bush); addOutline(bush);
          placeProp(plant, px, 0, pz, 0);
        }
      } else if (locId === 'forest') {
        // Cartoon Stone Pillars, Bushes, Wooden Crates (Screenshot 687!)
        if (k % 3 === 0) {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.5, 0.95), toonMat(0x78716c));
          placeProp(pillar, px, 1.25, pz, 0); addOutline(pillar);
        } else if (k % 3 === 1) {
          const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), toonMat(0xb45309));
          placeProp(crate, px, 0.45, pz, 0.2); addOutline(crate);
        } else {
          const bush = new THREE.Mesh(new THREE.SphereGeometry(0.58, 9, 8), toonMat(0x4d7c0f));
          placeProp(bush, px, 0.42, pz, 0); addOutline(bush);
        }
      } else if (locId === 'station') {
        // Station benches, crates & glowing lantern posts
        if (k % 2 === 0) {
          const bench = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.6), toonMat(0x92400e));
          placeProp(bench, px, 0.22, pz, 0); addOutline(bench);
        } else {
          const lamp = new THREE.Group();
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8), toonMat(0x334155));
          post.position.y = 1.1;
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          bulb.position.y = 2.25;
          lamp.add(post, bulb);
          placeProp(lamp, px, 0, pz, 0);
        }
      } else if (locId === 'carnival') {
        // Spinning rides + shadowless cartoon clowns
        if (k % 3 === 0) {
          const ride = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.16, 8, 16), toonMat(0xf43f5e, 0x881337));
          placeProp(ride, px, 1.7, pz, 0); addOutline(ride);
          props.rides.push(ride);
        } else if (k % 3 === 1) {
          const clown = new THREE.Group();
          const body = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 10), toonMat(0xfacc15));
          body.position.y = 0.6;
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          head.position.y = 1.35;
          const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
          nose.position.set(0, 1.35, 0.34);
          clown.add(body, head, nose);
          clown.castShadow = false; // Clown has no shadow!
          placeProp(clown, px, 0, pz, 0);
        }
      } else if (locId === 'drowned') {
        // Floating wooden crates & streetlamps
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.85), toonMat(0x78350f));
        placeProp(crate, px, 0.25, pz, 0.4); addOutline(crate);
      } else {
        // Memory Lab: glowing consoles & server racks
        const cons = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.7), toonMat(0x1e3a8a));
        box.position.y = 0.8;
        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        scr.position.set(0, 1.15, 0.36);
        cons.add(box, scr); addOutline(box);
        placeProp(cons, px, 0, pz, 0);
      }
    }

    // Ghost Train for Forgotten Station
    if (locId === 'station') {
      const train = new THREE.Group();
      const car = new THREE.Mesh(new THREE.BoxGeometry(11, 2.4, 2.8), toonMat(0x475569));
      car.position.y = 1.4;
      const win = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.8, 2.9), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.55 }));
      win.position.y = 1.7;
      const innerShadow = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0x000000 }));
      innerShadow.position.set(0, 1.6, 0);
      train.add(car, win, innerShadow); addOutline(car);
      train.position.set(-30, 0, Math.floor(L.n / 2) * S);
      worldGroup.add(train);
      props.train = train;
    }

    return props;
  }

  window.CARTOON = {
    toonMat: toonMat,
    addOutline: addOutline,
    makeFloorTex: makeFloorTex,
    makeWallTex: makeWallTex,
    mkCartoonPlayer: mkCartoonPlayer,
    mkCartoonShadow: mkCartoonShadow,
    mkCartoonMonster: mkCartoonMonster,
    decorateLocation: decorateLocation
  };
})();
