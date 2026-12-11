(function () {
  'use strict';

  /**
   * Room-Based 3D Dungeon Generator & Furnished Location Interiors
   * Replaces narrow 1-tile corridors with wide rooms, hallways, doorways,
   * and rich cartoon props matching the reference screenshots.
   */
  function generateRoomsMap(cells) {
    const n = cells * 2 + 3;
    const g = Array.from({ length: n }, () => Array(n).fill(true));
    const rooms = [];
    const targetRooms = Math.min(9, 4 + Math.floor(cells / 2));

    // Carve non-overlapping multi-tile rooms (3x3 to 5x5)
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

    // Ensure spawn room at (1,1)
    if (rooms.length === 0) {
      rooms.push({ x: 1, y: 1, w: 3, h: 3, cx: 2, cy: 2 });
      for (let ry = 1; ry <= 3; ry++) for (let rx = 1; rx <= 3; rx++) g[ry][rx] = false;
    }

    // Connect rooms with wide 2-tile hallways so player & shadow have room to maneuver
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

  /* ---------- FURNISHED CARTOON ROOM INTERIORS ---------- */
  function buildLocationInteriors(worldGroup, L, S, WH, d0, openTiles, pickFn) {
    const locId = L.loc.id;
    const props = { train: null, rides: [], lights: [] };
    const tm = window.CARTOON.toonMat;
    const out = window.CARTOON.addOutline;
    const rooms = L.rooms || [];

    const place = (mesh, x, y, z, rotY) => {
      mesh.position.set(x, y, z);
      if (rotY) mesh.rotation.y = rotY;
      worldGroup.add(mesh);
    };

    // Place warm glowing room lanterns in each room so interiors are readable & atmospheric (Screenshot 687)
    rooms.forEach((r, idx) => {
      const wx = r.cx * S;
      const wz = r.cy * S;
      const glowColor = locId === 'carnival' ? (idx % 2 === 0 ? 0xff66aa : 0xfacc15)
        : locId === 'hospital' ? 0xbef2ff
        : locId === 'drowned' ? 0x38bdf8
        : locId === 'lab' ? 0x60a5fa
        : 0xffe484;

      if (locId !== 'forest' || idx === 0) {
        const light = new THREE.PointLight(glowColor, locId === 'forest' ? 0.55 : 0.95, 16, 1.5);
        light.position.set(wx, 2.8, wz);
        worldGroup.add(light);
        props.lights.push(light);
      }

      // Room-specific structured furniture (skip room 0 center spawn)
      const cornerX = (r.x + 0.35) * S;
      const cornerZ = (r.y + 0.35) * S;
      const farX = (r.x + r.w - 1.35) * S;
      const farZ = (r.y + r.h - 1.35) * S;

      if (locId === 'hospital') {
        // Hospital Ward Beds + Doctor Desk + Filing Cabinets + Potted Plants (Screenshots 688-696)
        for (let b = 0; b < Math.min(2, r.w - 1); b++) {
          const bed = new THREE.Group();
          const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 2.0), tm(0xe2e8f0));
          frame.position.y = 0.24;
          const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.2, 1.25), tm(idx % 2 === 0 ? 0x34d399 : 0x60a5fa));
          blanket.position.set(0, 0.45, 0.25);
          const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.42), tm(0xffffff));
          pillow.position.set(0, 0.48, -0.68);
          bed.add(frame, blanket, pillow); out(frame);
          place(bed, cornerX + b * 2.2, 0, cornerZ, 0);
        }
        // Desk & papers
        const desk = new THREE.Group();
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.68, 0.85), tm(0xb45309));
        top.position.y = 0.36;
        const mon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.12), tm(0x1e293b));
        mon.position.set(-0.2, 0.9, -0.15);
        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.04), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
        scr.position.set(-0.2, 0.9, -0.08);
        const paper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.5), tm(0xfef9c3));
        paper.position.set(0.35, 0.72, 0.08);
        desk.add(top, mon, scr, paper); out(top);
        place(desk, farX, 0, farZ, 0);
      } else if (locId === 'forest') {
        // Stone Pillars, Wooden Crates, Bushes & Trees (Screenshot 687)
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.4, 0.95), tm(0x9ca3af));
        place(pillar, cornerX, 1.2, cornerZ, 0); out(pillar);

        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), tm(0xb45309));
        place(crate, farX, 0.48, farZ, 0.25); out(crate);

        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), tm(0x4d7c0f));
        place(bush, cornerX, 0.45, farZ, 0); out(bush);

        if (idx > 0) {
          const tree = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.35, 1.7, 8), tm(0x5c3a21));
          trunk.position.y = 0.85;
          const crown = new THREE.Mesh(new THREE.SphereGeometry(1.0, 10, 8), tm(0x365314));
          crown.position.y = 2.1;
          tree.add(trunk, crown); out(trunk); out(crown);
          place(tree, farX, 0, cornerZ, 0);
        }
      } else if (locId === 'station') {
        // Wooden Station Benches, Luggage Crates & Glowing Lantern Posts
        const bench = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.48, 0.65), tm(0x92400e));
        place(bench, cornerX + 0.5, 0.24, cornerZ, 0); out(bench);

        const lamp = new THREE.Group();
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.3, 8), tm(0x334155));
        post.position.y = 1.15;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
        bulb.position.y = 2.35;
        lamp.add(post, bulb);
        place(lamp, farX, 0, farZ, 0);
      } else if (locId === 'carnival') {
        // Spinning Rides + Shadowless Cartoon Clowns + Balloon Clusters
        const ride = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.18, 8, 18), tm(0xf43f5e, 0x9f1239));
        place(ride, farX, 1.75, cornerZ, 0); out(ride);
        props.rides.push(ride);

        const clown = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.25, 10), tm(0xfacc15));
        body.position.y = 0.62;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        head.position.y = 1.38;
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        nose.position.set(0, 1.38, 0.35);
        clown.add(body, head, nose);
        clown.castShadow = false; // Clown has NO shadow!
        place(clown, cornerX, 0, farZ, 0);
      } else if (locId === 'drowned') {
        // Floating wooden dock crates & glowing streetlamps
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.7, 0.95), tm(0x78350f));
        place(crate, cornerX, 0.32, cornerZ, 0.35); out(crate);
        const buoy = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.1, 8), tm(0x0284c7, 0x0369a1));
        place(buoy, farX, 0.55, farZ, 0); out(buoy);
      } else {
        // Memory Lab: Recording Consoles & Server Racks
        const cons = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.65, 0.75), tm(0x1e3a8a));
        box.position.y = 0.82;
        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        scr.position.set(0, 1.18, 0.39);
        cons.add(box, scr); out(box);
        place(cons, cornerX, 0, cornerZ, 0);
      }
    });

    // Ghost Train gliding across Forgotten Station
    if (locId === 'station') {
      const train = new THREE.Group();
      const car = new THREE.Mesh(new THREE.BoxGeometry(12, 2.3, 2.8), tm(0x475569));
      car.position.y = 1.35;
      const win = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.75, 2.9), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.6 }));
      win.position.y = 1.65;
      const innerShadow = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: 0x000000 }));
      innerShadow.position.set(0, 1.6, 0);
      train.add(car, win, innerShadow); out(car);
      train.position.set(-30, 0, Math.floor(L.n / 2) * S);
      worldGroup.add(train);
      props.train = train;
    }

    return props;
  }

  window.LOCATIONS_ENGINE = {
    generateRoomsMap: generateRoomsMap,
    buildLocationInteriors: buildLocationInteriors
  };
})();
