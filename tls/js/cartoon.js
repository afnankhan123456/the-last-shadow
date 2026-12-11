(function () {
  'use strict';

  /* =====================================================================
     cartoon.js  -  BASE LAYER
     Toon materials, outlines, helper "part()", floor + wall textures.
     Characters  -> characters.js
     Props       -> props.js
     Rooms       -> locations.js
     ===================================================================== */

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

  // Inverted-hull outline. Call AFTER position / rotation / scale are set and the mesh has a parent.
  // 3rd argument = optional own material (needed for ghosts that fade, so the shared one is untouched).
  function addOutline(mesh, scale, mat) {
    const s = scale || 1.08;
    const out = new THREE.Mesh(mesh.geometry, mat || outlineMat);
    out.position.copy(mesh.position);
    out.rotation.copy(mesh.rotation);
    out.scale.copy(mesh.scale).multiplyScalar(s);
    if (mesh.parent) mesh.parent.add(out);
    return out;
  }

  // Tiny helper:  part(parent, geometry, material, [x,y,z], {rot:[..], scale:[..], out:true|1.1, outMat})
  function part(parent, geo, mat, p, o) {
    o = o || {};
    const m = new THREE.Mesh(geo, mat);
    if (p) m.position.set(p[0], p[1], p[2]);
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.scale) m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    parent.add(m);
    if (o.out) addOutline(m, o.out === true ? 1.09 : o.out, o.outMat);
    return m;
  }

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


  /* ---------- PER-LOCATION CARTOON WALL TEXTURES (128x128, same on every face) ---------- */
  function shadeHex(n, amt) {
    const f = function (v) { return Math.max(0, Math.min(255, Math.round(v + amt))); };
    return 'rgb(' + f((n >> 16) & 255) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }

  function makeWallTex(locId, baseHex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = shadeHex(baseHex, 0);
    x.fillRect(0, 0, 128, 128);

    if (locId === 'station') {
      // red-grey brick + yellow safety stripe at the bottom
      for (let row = 0; row < 7; row++) {
        const off = (row % 2) * 16;
        for (let col = -1; col < 5; col++) {
          x.fillStyle = shadeHex(baseHex, ((row + col) % 3) * 9 - 8);
          x.fillRect(col * 32 + off + 1, row * 16 + 1, 30, 14);
        }
      }
      x.fillStyle = '#eab308';
      x.fillRect(0, 114, 128, 14);
      x.fillStyle = '#1d2129';
      for (let i = 0; i < 128; i += 32) x.fillRect(i, 114, 14, 14);
    } else if (locId === 'carnival') {
      // circus tent stripes + scalloped top
      for (let i = 0; i < 8; i++) {
        x.fillStyle = i % 2 === 0 ? shadeHex(baseHex, 10) : '#fde7c8';
        x.fillRect(i * 16, 0, 16, 128);
      }
      for (let i = 0; i < 8; i++) {
        x.fillStyle = i % 2 === 0 ? '#fde7c8' : shadeHex(baseHex, 10);
        x.beginPath(); x.arc(i * 16 + 8, 14, 8, 0, Math.PI); x.fill();
      }
      x.fillStyle = '#facc15';
      for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(16 + i * 32, 100, 5, 0, 7); x.fill(); }
    } else if (locId === 'hospital') {
      // pale tiles on top, darker wainscot below, drip stain
      x.fillStyle = shadeHex(baseHex, 14);
      x.fillRect(0, 0, 128, 76);
      x.strokeStyle = 'rgba(0,0,0,0.25)';
      x.lineWidth = 2;
      for (let i = 0; i <= 128; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 76); x.stroke(); }
      for (let j = 0; j <= 76; j += 25) { x.beginPath(); x.moveTo(0, j); x.lineTo(128, j); x.stroke(); }
      x.fillStyle = shadeHex(baseHex, -36);
      x.fillRect(0, 76, 128, 52);
      x.fillStyle = '#e2e8f0';
      x.fillRect(0, 72, 128, 6);
      x.fillStyle = 'rgba(130,20,25,0.35)';
      x.fillRect(86, 20, 6, 30);
      x.beginPath(); x.arc(89, 52, 6, 0, 7); x.fill();
    } else if (locId === 'drowned') {
      // wet blue bricks, light waterline, moss
      for (let row = 0; row < 8; row++) {
        const off = (row % 2) * 16;
        for (let col = -1; col < 5; col++) {
          x.fillStyle = shadeHex(baseHex, ((row * 3 + col) % 3) * 8 - 6);
          x.fillRect(col * 32 + off + 1, row * 16 + 1, 30, 14);
        }
      }
      x.fillStyle = 'rgba(125,211,252,0.32)';
      x.beginPath(); x.moveTo(0, 128);
      for (let i = 0; i <= 128; i += 8) x.lineTo(i, 84 + Math.sin(i / 10) * 5);
      x.lineTo(128, 128); x.fill();
      x.fillStyle = '#3f7d3a';
      x.fillRect(18, 4, 6, 28); x.fillRect(90, 4, 8, 20);
    } else if (locId === 'forest') {
      // mossy stone blocks + vine
      const blocks = [[2, 2, 58, 40], [62, 2, 64, 40], [2, 44, 40, 40], [44, 44, 82, 40], [2, 86, 70, 40], [74, 86, 52, 40]];
      for (let i = 0; i < blocks.length; i++) {
        x.fillStyle = shadeHex(baseHex, (i % 3) * 8 - 4);
        x.fillRect(blocks[i][0], blocks[i][1], blocks[i][2], blocks[i][3]);
        x.strokeStyle = '#0d1a0d'; x.lineWidth = 3;
        x.strokeRect(blocks[i][0], blocks[i][1], blocks[i][2], blocks[i][3]);
      }
      x.fillStyle = '#4d7c0f';
      x.fillRect(0, 0, 128, 12);
      x.strokeStyle = '#65a30d'; x.lineWidth = 4;
      x.beginPath(); x.moveTo(30, 12); x.quadraticCurveTo(44, 54, 26, 100); x.stroke();
      x.fillStyle = '#84cc16';
      x.beginPath(); x.arc(40, 52, 6, 0, 7); x.fill();
      x.beginPath(); x.arc(30, 90, 5, 0, 7); x.fill();
    } else if (locId === 'lab') {
      // sci-fi panels with glowing line + rivets
      x.fillStyle = shadeHex(baseHex, 8);
      x.fillRect(6, 6, 54, 54); x.fillRect(68, 6, 54, 54);
      x.fillRect(6, 68, 54, 54); x.fillRect(68, 68, 54, 54);
      x.fillStyle = '#38bdf8';
      x.fillRect(6, 62, 116, 4);
      x.fillStyle = 'rgba(56,189,248,0.5)';
      x.fillRect(24, 28, 18, 4); x.fillRect(86, 90, 24, 4);
      x.fillStyle = '#94a3b8';
      for (const p of [[12, 12], [54, 12], [74, 12], [116, 12], [12, 114], [116, 114]]) {
        x.beginPath(); x.arc(p[0], p[1], 3, 0, 7); x.fill();
      }
    } else {
      x.lineWidth = 2;
      x.strokeStyle = '#0d0e14';
      for (let y = 32; y < 128; y += 32) { x.beginPath(); x.moveTo(0, y); x.lineTo(128, y); x.stroke(); }
    }

    // NO black border any more: walls must join into one solid 3D block.
    // soft contact-shadow at the foot of the wall + light edge at the top = depth
    const gr = x.createLinearGradient(0, 70, 0, 128);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.38)');
    x.fillStyle = gr;
    x.fillRect(0, 70, 128, 58);
    x.fillStyle = 'rgba(255,255,255,0.16)';
    x.fillRect(0, 0, 128, 8);

    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }

  // Roof of the wall block: flat, lighter, no lines (so the tops join into one clean surface)
  function makeWallTopTex(locId, baseHex) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const col = { station: 0x5b6475, carnival: 0xfde7c8, hospital: 0x9fb8b4, drowned: 0x2f6f93, forest: 0x4d7c0f, lab: 0x3b4a78 }[locId];
    x.fillStyle = shadeHex(col === undefined ? baseHex : col, 12);
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = shadeHex(col === undefined ? baseHex : col, -14);
    for (const p of [[10, 12, 6], [44, 20, 5], [26, 46, 7], [54, 54, 4], [8, 52, 4]]) {
      x.beginPath(); x.arc(p[0], p[1], p[2], 0, 7); x.fill();
    }
    if (locId === 'carnival') { x.fillStyle = '#ef4444'; for (let i = 0; i < 64; i += 16) x.fillRect(i, 0, 8, 64); }
    if (locId === 'lab') { x.fillStyle = '#38bdf8'; x.fillRect(30, 30, 4, 4); }
    return new THREE.CanvasTexture(c);
  }

  // [+x, -x, roof, floor, +z, -z]  ->  BoxGeometry material order
  function makeWallMats(locId, baseHex) {
    const side = toonMat(0xffffff, 0, { map: makeWallTex(locId, baseHex) });
    const top = toonMat(0xffffff, 0, { map: makeWallTopTex(locId, baseHex) });
    const bottom = toonMat(0x222222);
    return [side, side, top, bottom, side, side];
  }

  /* NOTE: characters (player / shadow / monsters) now live in characters.js.
     Wall/floor textures are created per level, so clearWorld() can dispose them safely. */
  window.CARTOON = {
    toonMat: toonMat,
    addOutline: addOutline,
    outlineMat: outlineMat,
    part: part,
    makeFloorTex: makeFloorTex,
    makeWallTex: makeWallTex,
    makeWallMats: makeWallMats
  };
})();
