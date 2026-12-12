(function () {
  'use strict';

  /**
   * Room-Based 3D Dungeon Generator & Furnished Location Interiors
   * Replaces narrow 1-tile corridors with wide rooms, hallways, doorways,
   * and rich props + occlusion tracking & weapon station placement.
   */
  function generateRoomsMap(cells) {
    const n = cells * 2 + 3;
    const g = Array.from({ length: n }, () => Array(n).fill(true));
    const rooms = [];
    const targetRooms = Math.min(9, 4 + Math.floor(cells / 2));

    for (let attempt = 0; attempt < targetRooms * 14 && rooms.length < targetRooms; attempt++) {
      const w = 3 + Math.floor(Math.random() * 3);
      const h = 3 + Math.floor(Math.random() * 3);
      const x = 1 + Math.floor(Math.random() * (n - w - 2));
      const y = 1 + Math.floor(Math.random() * (n - h - 2));
      const overlaps = rooms.some(r =>
        x <= r.x + r.w + 1 && x + w + 1 >= r.x && y <= r.y + r.h + 1 && y + h + 1 >= r.y
      );
      if (!overlaps) {
        rooms.push({ x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) });
        for (let ry = y; ry < y + h; ry++) {
          for (let rx = x; rx < x + w; rx++) {
            g[ry][rx] = false;
          }
        }
      }
    }

    if (rooms.length === 0) {
      rooms.push({ x: 1, y: 1, w: 3, h: 3, cx: 2, cy: 2 });
      for (let ry = 1; ry <= 3; ry++) for (let rx = 1; rx <= 3; rx++) g[ry][rx] = false;
    }

    for (let i = 1; i < rooms.length; i++) {
      const a = rooms[i - 1];
      const b = rooms[i];
      let x = a.cx, y = a.cy;
      while (x !== b.cx) {
        g[y][x] = false;
        if (y + 1 < n - 1) g[y + 1][x] = false;
        x += x < b.cx ? 1 : -1;
      }
      while (y !== b.cy) {
        g[y][x] = false;
        if (x + 1 < n - 1) g[y][x + 1] = false;
        y += y < b.cy ? 1 : -1;
      }
    }

    return { g, n, rooms };
  }

  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- REALISTIC ROOM INTERIORS ---------- */
  function buildLocationInteriors(worldGroup, L, S, WH, d0, openTiles, pickFn) {
    const locId = L.loc.id;
    const props = { train: null, rides: [], lights: [], weaponSpots: [], weaponStations: [], occluders: [] };
    const rm = window.CARTOON.realMat;
    const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
    const cyl = (rt, rb, h, mat, x, y, z, seg) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat); m.position.set(x, y, z); return m; };
    const rooms = L.rooms || [];

    const metal = rm(0x8d949c, 0, { roughness: 0.45, metalness: 0.75 });
    const darkMetal = rm(0x2f3338, 0, { roughness: 0.5, metalness: 0.7 });
    const oldWood = rm(0x5b4030, 0, { roughness: 0.95 });
    const rust = rm(0x6e3b24, 0, { roughness: 0.9, metalness: 0.35 });

    const place = (mesh, x, y, z, rotY, skipOcc) => {
      mesh.position.set(x, y, z);
      if (rotY) mesh.rotation.y = rotY;
      worldGroup.add(mesh);
      if (!skipOcc) props.occluders.push(mesh);
    };

    rooms.forEach((r, idx) => {
      const wx = r.cx * S;
      const wz = r.cy * S;
      if (idx > 0) props.weaponSpots.push({ x: wx, z: wz });
      const glowColor = locId === 'carnival' ? (idx % 2 === 0 ? 0xff7a9a : 0xffc65a)
        : locId === 'hospital' ? 0xd8f0ff
        : locId === 'drowned' ? 0x7fc4e0
        : locId === 'lab' ? 0x8ab8ff
        : 0xffd79a;

      if (locId !== 'forest' || idx === 0) {
        const light = new THREE.PointLight(glowColor, locId === 'forest' ? 0.6 : 1.05, 17, 1.6);
        light.position.set(wx, 3.4, wz);
        worldGroup.add(light);
        props.lights.push(light);
        if (locId !== 'forest') {
          const fix = new THREE.Group();
          fix.add(cyl(0.02, 0.02, 0.6, darkMetal, 0, 0.3, 0, 6));
          const shadeM = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 16, 1, true), rm(0x3a3d42, 0, { roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide }));
          shadeM.position.y = -0.05; fix.add(shadeM);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: glowColor }));
          bulb.position.y = -0.14; fix.add(bulb);
          place(fix, wx, 3.55, wz, 0, true);
        }
      }

      const cornerX = (r.x + 0.35) * S;
      const cornerZ = (r.y + 0.35) * S;
      const farX = (r.x + r.w - 1.35) * S;
      const farZ = (r.y + r.h - 1.35) * S;

      if (locId === 'refinery') {
        const texBase = 'textures/modal/location/textures/';
        const tl = new THREE.TextureLoader();
        const lt = (f, rx, ry) => { const t = tl.load(texBase + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); return t; };
        const stackMat = rm(0xffffff, 0, { map: lt('deewar_gandha_concrete_albedo_1.jpg', 1, 2), normalMap: lt('deewar_gandha_concrete_normal_1.jpg', 1, 2), roughness: 0.9 });
        const corrMat = rm(0xffffff, 0, { map: lt('corrugated_sheet_albedo_rusty.jpg', 1, 1), normalMap: lt('corrugated_sheet_normal.jpg', 1, 1), roughness: 0.78, metalness: 0.45 });
        const jaaliMat = rm(0xffffff, 0, { map: lt('chainlink_jaali_albedo.jpg', 2, 1), alphaMap: lt('chainlink_jaali_alpha.jpg', 2, 1), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
        const barrelMat = rm(0xffffff, 0, { map: lt('drum_barrel_albedo_rusty_paint.jpg'), normalMap: lt('drum_barrel_normal.jpg'), roughness: 0.7 });
        const boxMat = rm(0xffffff, 0, { map: lt('cardboard_box_brown_albedo.jpg'), normalMap: lt('cardboard_box_normal.jpg'), roughness: 0.9 });
        const solarMat = rm(0xffffff, 0, { map: lt('solar_panel_albedo_1.jpg'), normalMap: lt('solar_panel_normal.jpg'), roughness: 0.25, metalness: 0.7 });

        // Minar / Smokestack tower in corner
        const minar = new THREE.Group();
        minar.add(cyl(0.55, 0.72, 3.6, stackMat, 0, 1.8, 0, 12));
        minar.add(cyl(0.85, 0.85, 0.14, darkMetal, 0, 2.5, 0, 12));
        minar.add(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.45, 12, 1, true), jaaliMat));
        minar.children[minar.children.length - 1].position.y = 2.78;
        minar.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2a2a })));
        minar.children[minar.children.length - 1].position.y = 3.72;
        place(minar, cornerX, 0, cornerZ, 0);

        // Scaffolded Dabba + Solar Panel + Barrels + Crates
        const dabba = new THREE.Group();
        dabba.add(box(1.7, 1.3, 1.4, corrMat, 0, 0.65, 0));
        dabba.add(box(1.85, 0.65, 1.55, jaaliMat, 0, 1.62, 0));
        const sp = box(1.2, 0.08, 0.8, solarMat, 0, 2.02, 0); sp.rotation.x = 0.35; dabba.add(sp);
        place(dabba, farX, 0, farZ, 0.2);
        place(cyl(0.35, 0.35, 0.95, barrelMat, 0, 0.47, 0, 12), cornerX + 1.2, 0, cornerZ + 0.4, 0);
        place(box(0.8, 0.7, 0.8, boxMat, 0, 0.35, 0), farX - 1.3, 0, farZ + 0.5, 0.4);
        const gc = new THREE.Group();
        const gcMat = rm(0xffffff, 0, { map: lt('gas_cylinder_grey_metal_albedo.jpg'), normalMap: lt('gas_cylinder_grey_metal_normal.jpg'), roughness: 0.45, metalness: 0.7 });
        gc.add(cyl(0.22, 0.22, 1.3, gcMat, -0.25, 0.65, 0, 10));
        gc.add(cyl(0.22, 0.22, 1.3, gcMat, 0.25, 0.65, 0, 10));
        const xMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
        const xb1 = box(0.9, 0.14, 0.08, xMat, 0, 1.75, 0); xb1.rotation.z = Math.PI / 4;
        const xb2 = box(0.9, 0.14, 0.08, xMat, 0, 1.75, 0); xb2.rotation.z = -Math.PI / 4;
        gc.add(xb1, xb2);
        place(gc, cornerX + 1.8, 0, farZ - 0.5, 0);
      } else if (locId === 'hospital') {
        const sheet = rm(0xd9ddd6, 0, { roughness: 0.95 });
        const blanketM = rm(idx % 2 === 0 ? 0x6d8a7a : 0x6b7f96, 0, { roughness: 1 });
        for (let b = 0; b < Math.min(2, r.w - 1); b++) {
          const bed = new THREE.Group();
          bed.add(box(1.05, 0.08, 2.0, metal, 0, 0.55, 0));
          for (const [lx, lz] of [[-0.48, -0.94], [0.48, -0.94], [-0.48, 0.94], [0.48, 0.94]]) bed.add(cyl(0.035, 0.035, 0.55, metal, lx, 0.27, lz, 8));
          bed.add(box(1.05, 0.7, 0.05, metal, 0, 0.9, -1.0));
          bed.add(box(1.0, 0.16, 1.9, sheet, 0, 0.67, 0));
          bed.add(box(1.02, 0.08, 1.15, blanketM, 0, 0.78, 0.35));
          bed.add(box(0.7, 0.12, 0.38, sheet, 0, 0.8, -0.7));
          place(bed, cornerX + b * 2.2, 0, cornerZ, 0);
          const iv = new THREE.Group();
          iv.add(cyl(0.025, 0.025, 1.9, metal, 0, 0.95, 0, 8));
          iv.add(cyl(0.28, 0.28, 0.03, metal, 0, 0.02, 0, 10));
          iv.add(box(0.18, 0.3, 0.06, rm(0xcfe6e8, 0, { transparent: true, opacity: 0.7, roughness: 0.2 }), 0.12, 1.7, 0));
          place(iv, cornerX + b * 2.2 + 0.85, 0, cornerZ - 0.7, 0);
        }
        const desk = new THREE.Group();
        desk.add(box(1.5, 0.06, 0.8, oldWood, 0, 0.76, 0));
        for (const [lx, lz] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]]) desk.add(box(0.06, 0.76, 0.06, oldWood, lx, 0.38, lz));
        desk.add(box(0.5, 0.36, 0.08, darkMetal, -0.25, 1.0, -0.2));
        desk.add(box(0.44, 0.3, 0.01, new THREE.MeshBasicMaterial({ color: 0x5f8f9a }), -0.25, 1.0, -0.155));
        desk.add(box(0.4, 0.015, 0.5, rm(0xe9e2cc), 0.38, 0.8, 0.05));
        place(desk, farX, 0, farZ, 0.1);
        place(box(0.6, 1.3, 0.5, rm(0x7c8a84, 0, { roughness: 0.6, metalness: 0.5 }), 0, 0.65, 0), farX + 1.2, 0, farZ, 0);
      } else if (locId === 'forest') {
        const stone = rm(0x6f7268, 0, { roughness: 1 });
        const pillar = new THREE.Group();
        pillar.add(cyl(0.42, 0.5, 2.6, stone, 0, 1.3, 0, 10));
        pillar.add(box(1.1, 0.25, 1.1, stone, 0, 0.12, 0));
        place(pillar, cornerX, 0, cornerZ, 0.3);
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), stone);
        rock.scale.set(1.3, 0.7, 1);
        place(rock, cornerX + 1.3, 0.3, cornerZ + 0.4, 0.8);
        const logM = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 2.2, 10), rm(0x4a3626, 0, { roughness: 1 }));
        logM.rotation.z = Math.PI / 2;
        place(logM, farX, 0.28, farZ, 0.4);
        const leaf = rm(0x2f4a22, 0, { roughness: 1 });
        const bush = new THREE.Group();
        for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(rnd(0.35, 0.55), 9, 7), leaf); s.position.set(rnd(-0.4, 0.4), rnd(0.3, 0.55), rnd(-0.4, 0.4)); bush.add(s); }
        place(bush, cornerX, 0, farZ, 0);
        if (idx > 0) {
          const tree = new THREE.Group();
          tree.add(cyl(0.18, 0.32, 3.2, rm(0x3b2b1f, 0, { roughness: 1 }), 0, 1.6, 0, 9));
          for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(rnd(0.7, 1.1), 10, 8), rm(k % 2 ? 0x253d1c : 0x1d3216, 0, { roughness: 1 })); s.position.set(rnd(-0.6, 0.6), rnd(3.0, 3.9), rnd(-0.6, 0.6)); tree.add(s); }
          place(tree, farX, 0, cornerZ, 0);
        }
      } else if (locId === 'station') {
        const bench = new THREE.Group();
        for (let k = 0; k < 3; k++) bench.add(box(1.8, 0.05, 0.16, oldWood, 0, 0.48, -0.2 + k * 0.2));
        for (let k = 0; k < 2; k++) bench.add(box(1.8, 0.16, 0.05, oldWood, 0, 0.75 + k * 0.2, -0.32));
        for (const lx of [-0.8, 0.8]) { bench.add(box(0.06, 0.48, 0.5, darkMetal, lx, 0.24, 0)); bench.add(box(0.06, 0.5, 0.06, darkMetal, lx, 0.8, -0.32)); }
        place(bench, cornerX + 0.5, 0, cornerZ, 0);
        const lamp = new THREE.Group();
        lamp.add(cyl(0.07, 0.11, 3.2, darkMetal, 0, 1.6, 0, 10));
        lamp.add(cyl(0.2, 0.25, 0.2, darkMetal, 0, 0.1, 0, 10));
        lamp.add(box(0.36, 0.42, 0.36, rm(0xfff1c0, 0xffd27a, { transparent: true, opacity: 0.85, roughness: 0.3 }), 0, 3.35, 0));
        lamp.add(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 4), darkMetal));
        lamp.children[lamp.children.length - 1].position.y = 3.67;
        lamp.children[lamp.children.length - 1].rotation.y = Math.PI / 4;
        place(lamp, farX, 0, farZ, 0);
        const suit = new THREE.Group();
        suit.add(box(0.7, 0.5, 0.25, rm(0x4b3324, 0, { roughness: 0.8 }), 0, 0.25, 0));
        suit.add(box(0.55, 0.38, 0.22, rm(0x2e3b4a, 0, { roughness: 0.8 }), 0.05, 0.69, 0));
        place(suit, farX - 1.2, 0, farZ + 0.4, 0.5);
      } else if (locId === 'carnival') {
        const ride = new THREE.Group();
        ride.add(new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 8, 32), rust));
        for (let k = 0; k < 8; k++) {
          const sp = box(0.04, 2.5, 0.04, rust, 0, 0, 0);
          sp.rotation.z = k * Math.PI / 8; ride.add(sp);
          const a = k * Math.PI / 4;
          const cab = box(0.34, 0.3, 0.3, rm(k % 2 ? 0x8f2f3c : 0xd8c27a, 0, { roughness: 0.7 }), Math.cos(a) * 1.25, Math.sin(a) * 1.25 - 0.18, 0);
          ride.add(cab);
        }
        place(ride, farX, 2.1, cornerZ, 0);
        props.rides.push(ride);
        const stand = new THREE.Group();
        stand.add(box(0.14, 2.1, 0.14, rust, -0.35, 1.05, 0));
        stand.add(box(0.14, 2.1, 0.14, rust, 0.35, 1.05, 0));
        place(stand, farX, 0, cornerZ, 0);

        const stall = new THREE.Group();
        stall.add(box(1.6, 0.9, 0.8, oldWood, 0, 0.45, 0));
        for (const lx of [-0.75, 0.75]) stall.add(box(0.07, 2.1, 0.07, oldWood, lx, 1.05, 0.35));
        const ac = document.createElement('canvas'); ac.width = 128; ac.height = 32;
        const ax = ac.getContext('2d');
        for (let k = 0; k < 8; k++) { ax.fillStyle = k % 2 ? '#c9bea7' : '#7e2433'; ax.fillRect(k * 16, 0, 16, 32); }
        stall.add(box(1.8, 0.08, 1.0, rm(0xffffff, 0, { map: new THREE.CanvasTexture(ac), roughness: 0.9 }), 0, 2.1, 0.2));
        place(stall, cornerX + 1.4, 0, cornerZ, 0);

        const clown = new THREE.Group();
        clown.add(new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.3, 14), rm(0x9a7d2a, 0, { roughness: 0.9 })));
        clown.children[0].position.y = 0.65;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), rm(0xe8e2d6, 0, { roughness: 0.6 }));
        head.position.y = 1.45; clown.add(head);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), rm(0x8a1414, 0, { roughness: 0.4 }));
        nose.position.set(0, 1.45, 0.29); clown.add(nose);
        for (const sx of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), new THREE.MeshBasicMaterial({ color: 0x050505 })); e.position.set(sx, 1.53, 0.27); clown.add(e); }
        clown.castShadow = false;
        place(clown, cornerX, 0, farZ, 0);
      } else if (locId === 'drowned') {
        const crate = new THREE.Group();
        crate.add(box(0.95, 0.75, 0.95, rm(0x4a3a2a, 0, { roughness: 1 }), 0, 0.37, 0));
        for (const y of [0.1, 0.65]) crate.add(box(1.0, 0.08, 1.0, rm(0x352a1f, 0, { roughness: 1 }), 0, y, 0));
        place(crate, cornerX, 0, cornerZ, 0.35);
        const barrel = cyl(0.34, 0.34, 0.95, rust, 0, 0.47, 0, 14);
        place(barrel, cornerX + 1.1, 0, cornerZ + 0.3, 0);
        const lamp = new THREE.Group();
        lamp.add(cyl(0.06, 0.09, 3.0, darkMetal, 0, 1.5, 0, 10));
        lamp.add(box(0.7, 0.05, 0.05, darkMetal, 0.32, 2.95, 0));
        lamp.add(box(0.22, 0.12, 0.22, rm(0xcfe8f0, 0x7fc4e0, { roughness: 0.3 }), 0.62, 2.88, 0));
        const lt = new THREE.Group(); lt.add(lamp); lt.rotation.z = 0.08;
        place(lt, farX, 0, farZ, 0.6);
      } else {
        const rack = new THREE.Group();
        rack.add(box(0.9, 2.2, 0.8, darkMetal, 0, 1.1, 0));
        const led = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        const led2 = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        for (let k = 0; k < 8; k++) {
          rack.add(box(0.8, 0.02, 0.02, rm(0x111317, 0, { roughness: 0.5, metalness: 0.6 }), 0, 0.3 + k * 0.24, 0.41));
          rack.add(box(0.04, 0.03, 0.02, k % 3 ? led : led2, 0.3, 0.38 + k * 0.24, 0.415));
        }
        place(rack, cornerX, 0, cornerZ, 0);
        const cons = new THREE.Group();
        cons.add(box(1.4, 0.9, 0.7, rm(0x3a3f48, 0, { roughness: 0.5, metalness: 0.6 }), 0, 0.45, 0));
        const top = box(1.4, 0.05, 0.75, darkMetal, 0, 0.92, 0.05); top.rotation.x = -0.25; cons.add(top);
        cons.add(box(0.9, 0.5, 0.05, darkMetal, 0, 1.25, -0.25));
        cons.add(box(0.82, 0.42, 0.01, new THREE.MeshBasicMaterial({ color: 0x2b6f8f }), 0, 1.25, -0.22));
        place(cons, farX, 0, farZ, 0);
      }
    });

    /* Weapon Stations placed in rooms (outside spawn room 0 when possible) */
    if (rooms.length >= 2) {
      const s1 = rooms[1];
      props.weaponStations.push({ x: s1.cx * S, z: s1.cy * S });
      if (rooms.length >= 4) {
        const s2 = rooms[Math.floor(rooms.length * 0.65)];
        props.weaponStations.push({ x: s2.cx * S, z: s2.cy * S });
      }
    } else if (rooms.length === 1) {
      const r0 = rooms[0];
      props.weaponStations.push({ x: (r0.x + r0.w - 0.8) * S, z: (r0.y + 0.8) * S });
    }

    /* Ghost Train: Forgotten Station */
    if (locId === 'station') {
      const train = new THREE.Group();
      const body = rm(0x3d4a44, 0, { roughness: 0.7, metalness: 0.4 });
      train.add(box(12, 2.4, 2.8, body, 0, 1.45, 0));
      train.add(box(12.2, 0.2, 3.0, darkMetal, 0, 2.75, 0));
      train.add(box(11.6, 0.35, 2.6, darkMetal, 0, 0.2, 0));
      for (let k = 0; k < 6; k++) train.add(box(1.3, 0.75, 2.86, new THREE.MeshBasicMaterial({ color: 0xd9c27a, transparent: true, opacity: 0.55 }), -4.6 + k * 1.85, 1.75, 0));
      for (const wx of [-4.5, -3.3, 3.3, 4.5]) for (const wz of [-1.3, 1.3]) {
        const wh = cyl(0.42, 0.42, 0.15, darkMetal, wx, 0.42, wz, 14); wh.rotation.x = Math.PI / 2; train.add(wh);
      }
      const innerShadow = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: 0x000000 }));
      innerShadow.position.set(0, 1.6, 0);
      train.add(innerShadow);
      train.position.set(-30, 0, Math.floor(L.n / 2) * S);
      worldGroup.add(train);
      props.train = train;
      props.occluders.push(train);
    }

    return props;
  }

  window.LOCATIONS_ENGINE = {
    generateRoomsMap: generateRoomsMap,
    buildLocationInteriors: buildLocationInteriors
  };
})();