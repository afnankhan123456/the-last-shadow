(function () {
  'use strict';

  /**
   * locations.js - room generator + furnished cartoon interiors.
   * generateRoomsMap  : unchanged (wide rooms + 2-tile hallways)
   * buildLocationInteriors : now fills every room corner with cartoon props from props.js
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
  const PR = function () { return window.PROPS; };
  // Phone slow? Change 4 to 2 -> fewer props per room, faster game.
  const PROP_CORNERS = 4;

  // which prop goes in the room corners, per location (picked by room index)
  function propList(locId, idx) {
    const P = PR();
    const blanket = idx % 2 === 0 ? 0x34d399 : 0x60a5fa;
    switch (locId) {
      case 'hospital':
        return [function () { return P.hospitalBed(blanket); }, P.doctorDesk, P.cabinet, P.plant, P.ivStand, function () { return P.hospitalBed(0xfda4af); }, P.curtainScreen];
      case 'forest':
        return [P.tree, P.bush, P.stonePillar, function () { return P.mushrooms(true); }, P.crate, P.log, P.rocks, P.tree];
      case 'carnival':
        return [P.tent, P.balloons, P.clown, P.popcornCart, 'ferris', P.balloons, P.tent];
      case 'drowned':
        return [P.boat, function () { return P.crate(0x78350f); }, P.buoy, P.barrel, P.puddleLamp, P.barrel];
      case 'lab':
        return [P.console, P.serverRack, P.capsule, P.holoRing, P.serverRack, P.console];
      default: // station
        return [P.bench, P.lampPost, P.suitcases, P.stationSign, P.stoppedClock, P.bench];
    }
  }

  function buildLocationInteriors(worldGroup, L, S, WH, d0, openTiles, pickFn) {
    const locId = L.loc.id;
    const props = { train: null, rides: [], lights: [] };
    const rooms = L.rooms || [];
    const P = PR();

    const place = function (obj, x, z, rotY, noShadow) {
      obj.position.set(x, 0, z);
      if (rotY) obj.rotation.y = rotY;
      worldGroup.add(obj);
      if (!noShadow) { // soft contact shadow so props sit on the floor instead of floating
        obj.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(obj), sz = new THREE.Vector3(), ct = new THREE.Vector3();
        b.getSize(sz); b.getCenter(ct);
        const r = Math.max(0.5, Math.min(1.7, Math.max(sz.x, sz.z) * 0.58));
        const sh = new THREE.Mesh(new THREE.CircleGeometry(r, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false }));
        sh.rotation.x = -Math.PI / 2;
        sh.position.set(ct.x, 0.035, ct.z);
        worldGroup.add(sh);
      }
    };

    rooms.forEach(function (r, idx) {
      const wx = r.cx * S, wz = r.cy * S;

      // warm room lanterns so interiors are readable (forest stays dark: only the first room)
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

      // floor accent in the middle of the room
      const rugR = Math.min(r.w, r.h) * S * 0.3;
      if (locId === 'carnival') place(P.rug(idx % 2 ? 0xfacc15 : 0xff66aa, rugR), wx, wz, 0, true);
      else if (locId === 'lab') place(P.rug(0x38bdf8, rugR), wx, wz, 0, true);
      else if (locId === 'drowned') place(P.puddle(rugR * 0.7), wx + 0.6, wz - 0.4, 0, true);
      else if (locId === 'station' && idx % 2 === 0) place(P.rug(0xeab308, rugR * 0.8), wx, wz, 0, true);

      // props in the 4 corners (hugging the walls, facing the room)
      const m = 1.2;
      const x0 = (r.x - 0.5) * S + m, x1 = (r.x + r.w - 0.5) * S - m;
      const z0 = (r.y - 0.5) * S + m, z1 = (r.y + r.h - 0.5) * S - m;
      const corners = [
        { x: x0, z: z0, ry: 0.25 }, { x: x1, z: z0, ry: -0.25 },
        { x: x0, z: z1, ry: Math.PI - 0.25 }, { x: x1, z: z1, ry: Math.PI + 0.25 }
      ];
      const list = propList(locId, idx);
      corners.slice(0, PROP_CORNERS).forEach(function (c, k) {
        const builder = list[(idx * 2 + k) % list.length];
        // forest: skip some corners so it feels open; hospital/lab keep everything tidy (no yaw tilt)
        if (locId === 'forest' && (idx + k) % 4 === 3) return;
        const tidy = locId === 'hospital' || locId === 'lab';
        const ry = tidy ? (c.ry > 1.5 ? Math.PI : 0) : c.ry;
        if (builder === 'ferris') {
          const f = P.ferrisWheel();
          place(f.group, c.x, c.z, ry);
          props.rides.push(f.ride);
        } else {
          place(builder(), c.x, c.z, ry);
        }
      });
    });

    // Ghost Train gliding across Forgotten Station (game.js moves train.position.x)
    if (locId === 'station') {
      const train = P.ghostTrain();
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
