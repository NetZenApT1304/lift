// The Burned, up close. One figure is shared by the visits at the yard door, the thing
// that hunts you through the house, and the watcher at the windows.
//
// What they look like: people kept awake too long in the Burn's aftermath, who stopped
// being people. Starved to the bone, skin gone the grey of ash, bruised and veined, with
// a few cracks that still smoulder. They've torn their own chests and bellies open: the
// ribs show, and what's under them. The eyes are huge and never close. The lips are gone,
// so the mouth is a wide grimace of teeth. Long lank hair. Fingers too long, the tips
// torn away. Rags at the hips. One forearm wears a stolen patch of someone's skin,
// stitched on, with their marks on it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------------------------------------------------------------------
// Textures, drawn once and shared
// ---------------------------------------------------------------------
let TEX = null;
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, repeat = 1) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4;
  return t;
}
function textures() {
  if (TEX) return TEX;
  const R = rng(1797);
  // grey, starved skin: mottled, bruised, veined, filthy; and faint smouldering cracks
  const [cc, c] = canvas(512, 512), [gc, g] = canvas(512, 512);
  c.fillStyle = '#6e6a64'; c.fillRect(0, 0, 512, 512);
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 500; k++) { const v = 70 + R() * 50; c.fillStyle = `rgba(${v},${v - 4},${v - 10},${0.15 + R() * 0.25})`; c.beginPath(); c.arc(R() * 512, R() * 512, 4 + R() * 26, 0, Math.PI * 2); c.fill(); }
  // bruises: purple going yellow-green at the edges
  for (let k = 0; k < 40; k++) {
    const x = R() * 512, y = R() * 512, r = 10 + R() * 40;
    const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(60,30,50,0.55)'); gr.addColorStop(0.6, 'rgba(80,70,50,0.3)'); gr.addColorStop(1, 'rgba(90,90,60,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  // veins under the skin
  for (let k = 0; k < 26; k++) {
    let x = R() * 512, y = R() * 512, a = R() * Math.PI * 2; c.strokeStyle = `rgba(40,46,70,${0.25 + R() * 0.25})`; c.lineWidth = 0.8 + R() * 1.6;
    c.beginPath(); c.moveTo(x, y); for (let s = 0; s < 14; s++) { a += (R() - 0.5) * 0.8; x += Math.cos(a) * 9; y += Math.sin(a) * 9; c.lineTo(x, y); } c.stroke();
  }
  // sores and scratches (they scratch themselves raw)
  for (let k = 0; k < 50; k++) { c.fillStyle = `rgba(${90 + R() * 50},20,16,${0.4 + R() * 0.4})`; c.beginPath(); c.ellipse(R() * 512, R() * 512, 1.5 + R() * 4, 1 + R() * 3, R() * 3, 0, Math.PI * 2); c.fill(); }
  for (let k = 0; k < 60; k++) { const x = R() * 512, y = R() * 512, a = R() * 6, l = 8 + R() * 30; c.strokeStyle = `rgba(110,24,18,${0.35 + R() * 0.3})`; c.lineWidth = 1 + R(); for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(x + j * 3, y); c.lineTo(x + j * 3 + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } }
  // grime and soot
  for (let k = 0; k < 2200; k++) { c.fillStyle = `rgba(20,16,12,${0.1 + R() * 0.3})`; c.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1 + R() * 2); }
  for (let k = 0; k < 30; k++) { c.fillStyle = `rgba(16,12,10,${0.2 + R() * 0.25})`; c.beginPath(); c.ellipse(R() * 512, R() * 512, 10 + R() * 40, 5 + R() * 20, R() * 3, 0, Math.PI * 2); c.fill(); }
  // a few cracks where it burned, still smouldering (the same cracks in both maps)
  const cracks = [];
  function crack(x, y, a, len, w, depth) {
    const pts = [[x, y]];
    for (let s = 0; s < len; s++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; pts.push([x, y]); if (depth < 2 && R() < 0.12) crack(x, y, a + (R() < 0.5 ? 1 : -1) * (0.6 + R() * 0.6), len * 0.5 | 0, w * 0.6, depth + 1); }
    cracks.push({ pts, w });
  }
  for (let k = 0; k < 9; k++) crack(R() * 512, R() * 512, R() * Math.PI * 2, 6 + (R() * 14 | 0), 1.2 + R() * 1.4, 0);
  for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) for (const { pts, w } of cracks) {
    const path = (ctx) => { ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x + ox, y + oy)); ctx.stroke(); };
    c.strokeStyle = '#1a0c08'; c.lineWidth = w + 3; c.lineJoin = 'round'; path(c);
    g.shadowColor = '#a02006'; g.shadowBlur = 5; g.strokeStyle = '#d0400e'; g.lineWidth = w; path(g);
    g.shadowBlur = 0; g.strokeStyle = '#ff8a3a'; g.lineWidth = Math.max(0.5, w * 0.3); path(g);
  }

  // raw muscle and wound
  const [rc, r] = canvas(256, 256);
  r.fillStyle = '#4a0f0b'; r.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 160; k++) { r.strokeStyle = `rgba(${120 + R() * 60},${20 + R() * 20},${18 + R() * 10},${0.25 + R() * 0.4})`; r.lineWidth = 1 + R() * 2.5; const x = R() * 256; r.beginPath(); r.moveTo(x, 0); r.bezierCurveTo(x + (R() - 0.5) * 30, 90, x + (R() - 0.5) * 30, 170, x + (R() - 0.5) * 20, 256); r.stroke(); }
  for (let k = 0; k < 40; k++) { r.fillStyle = `rgba(14,2,2,${0.3 + R() * 0.5})`; r.beginPath(); r.ellipse(R() * 256, R() * 256, 4 + R() * 16, 2 + R() * 7, R() * 3, 0, Math.PI * 2); r.fill(); }
  for (let k = 0; k < 30; k++) { r.fillStyle = `rgba(220,190,150,${0.12 + R() * 0.2})`; r.fillRect(R() * 256, R() * 256, 2, 5 + R() * 10); }

  // guts: wet, dark pink and purple
  const [uc, u] = canvas(128, 128);
  u.fillStyle = '#6a2428'; u.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 80; k++) { u.fillStyle = `rgba(${90 + R() * 80},${30 + R() * 30},${40 + R() * 40},${0.25 + R() * 0.4})`; u.beginPath(); u.arc(R() * 128, R() * 128, 2 + R() * 10, 0, Math.PI * 2); u.fill(); }
  for (let k = 0; k < 20; k++) { u.fillStyle = 'rgba(255,220,220,0.25)'; u.fillRect(R() * 128, R() * 128, 1 + R() * 3, 1); }

  // bone and teeth: yellowed and stained
  const [bc, b] = canvas(128, 128);
  b.fillStyle = '#c8b99a'; b.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 70; k++) { b.fillStyle = `rgba(${70 + R() * 40},${50 + R() * 20},${30},${0.06 + R() * 0.18})`; b.beginPath(); b.arc(R() * 128, R() * 128, 1 + R() * 8, 0, Math.PI * 2); b.fill(); }
  { const gr = b.createRadialGradient(64, 64, 20, 64, 64, 90); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,20,10,0.5)'); b.fillStyle = gr; b.fillRect(0, 0, 128, 128); }

  // rags: filthy cloth, holed, ragged at the bottom
  const [fc, f] = canvas(128, 512);
  f.fillStyle = '#3a342c'; f.fillRect(0, 0, 128, 512);
  for (let y = 0; y < 512; y += 6) { f.fillStyle = `rgba(0,0,0,${0.1 + R() * 0.15})`; f.fillRect(0, y, 128, 2); }
  for (let k = 0; k < 60; k++) { f.fillStyle = `rgba(${60 + R() * 30},${30 + R() * 20},${20},${0.2 + R() * 0.3})`; f.fillRect(R() * 128, R() * 512, 4 + R() * 20, 2 + R() * 10); }
  f.globalCompositeOperation = 'destination-out';
  f.beginPath(); f.moveTo(0, 512); for (let x = 0; x <= 128; x += 8) f.lineTo(x, 330 + R() * 180); f.lineTo(128, 512); f.fill();
  for (let k = 0; k < 14; k++) { f.beginPath(); f.ellipse(R() * 128, 80 + R() * 320, 4 + R() * 14, 6 + R() * 20, R() * 3, 0, Math.PI * 2); f.fill(); }
  f.globalCompositeOperation = 'source-over';

  // the stolen skin: warmer than theirs, stitched on, with somebody's marks
  const [sc, s] = canvas(256, 256);
  s.fillStyle = '#b89070'; s.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 60; k++) { s.fillStyle = `rgba(${120 + R() * 40},${70 + R() * 30},${60},${0.1 + R() * 0.2})`; s.beginPath(); s.arc(R() * 256, R() * 256, 3 + R() * 14, 0, Math.PI * 2); s.fill(); }
  s.fillStyle = '#1e2430'; s.font = 'bold 44px monospace'; s.textAlign = 'center';
  s.save(); s.translate(128, 120); s.rotate(-0.04); s.fillText('W7·4096', 0, 0); s.restore();
  for (let k = 0; k < 16; k++) s.fillRect(44 + k * 11, 150, k % 3 ? 4 : 7, 34);
  s.strokeStyle = '#2a0c08'; s.lineWidth = 3;
  for (const y of [8, 248]) for (let x = 6; x < 256; x += 16) { s.beginPath(); s.moveTo(x, y - 7); s.lineTo(x + 8, y + 7); s.stroke(); }
  s.strokeStyle = 'rgba(90,20,14,0.8)'; s.lineWidth = 5; s.strokeRect(2, 2, 252, 252);

  // the whites of the eyes: bloodshot
  const [yc, y] = canvas(128, 64);
  y.fillStyle = '#e8e0d0'; y.fillRect(0, 0, 128, 64);
  for (let k = 0; k < 40; k++) { let x = R() < 0.5 ? 0 : 128, yy = R() * 64, a = x ? Math.PI : 0; y.strokeStyle = `rgba(170,20,20,${0.4 + R() * 0.4})`; y.lineWidth = 0.6 + R() * 0.8; y.beginPath(); y.moveTo(x, yy); for (let st = 0; st < 6; st++) { a += (R() - 0.5) * 1.2; x += Math.cos(a) * 6; yy += Math.sin(a) * 6; y.lineTo(x, yy); } y.stroke(); }

  // a soft dot for embers, and a soft puff for smoke
  const [ec, e] = canvas(32, 32); { const gr = e.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,230,170,1)'); gr.addColorStop(0.35, 'rgba(255,120,30,0.9)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); e.fillStyle = gr; e.fillRect(0, 0, 32, 32); }
  const [mc, m] = canvas(64, 64); { const gr = m.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(60,54,50,0.7)'); gr.addColorStop(1, 'rgba(60,54,50,0)'); m.fillStyle = gr; m.fillRect(0, 0, 64, 64); }

  const cloth = tex(fc); cloth.wrapS = cloth.wrapT = THREE.ClampToEdgeWrapping;
  const skin = tex(sc); skin.wrapS = skin.wrapT = THREE.ClampToEdgeWrapping;
  TEX = { flesh: tex(cc), glow: tex(gc), raw: tex(rc), gut: tex(uc), bone: tex(bc), cloth, skin, sclera: tex(yc), ember: tex(ec), smoke: tex(mc) };
  return TEX;
}

// ---------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------
// Push vertices in and out along their normals: lumpy, wasted.
function lumpy(geo, amt, seed = 0) {
  geo.computeVertexNormals();
  const p = geo.attributes.position, n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const h = (Math.sin(x * 37 + seed) * Math.sin(y * 41 + seed * 2.1) * Math.sin(z * 29 + seed * 3.3)
      + 0.5 * Math.sin(x * 91 + y * 73 + z * 57 + seed * 1.7)) * amt;
    p.setXYZ(i, x + n.getX(i) * h, y + n.getY(i) * h, z + n.getZ(i) * h);
  }
  geo.computeVertexNormals();
  return geo;
}
// A tapered limb segment hanging down from its joint (the joint is at y = 0).
function limb(r0, r1, len, seg = 10, amt = 0.006, seed = 0) {
  const g = new THREE.CylinderGeometry(r0, r1, len, seg, 6); g.translate(0, -len / 2, 0);
  return lumpy(g, amt, seed);
}
function mesh(parent, geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; }
function group(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

// Merge every mesh that doesn't move on its own into the joint that carries it, one mesh
// per material per joint. The figure is built from ~170 parts; this draws it in ~60.
function bake(root, joints) {
  root.updateMatrixWorld(true);
  const buckets = new Map();   // joint -> material -> [geometry]
  const doomed = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    let j = o.parent; while (j && !joints.has(j)) j = j.parent;
    if (!j) return;
    const rel = new THREE.Matrix4().copy(j.matrixWorld).invert().multiply(o.matrixWorld);
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (!geo.attributes.normal) geo.computeVertexNormals();
    geo.applyMatrix4(rel);
    if (!buckets.has(j)) buckets.set(j, new Map());
    const mm = buckets.get(j); if (!mm.has(o.material)) mm.set(o.material, []);
    mm.get(o.material).push(geo);
    doomed.push(o);
  });
  for (const o of doomed) o.parent.remove(o);
  for (const [j, mm] of buckets) for (const [mat, geos] of mm) {
    const merged = mergeGeometries(geos, false);
    j.add(new THREE.Mesh(merged, mat));
  }
}

// ---------------------------------------------------------------------
// The figure
// ---------------------------------------------------------------------
export function buildFigure() {
  const T = textures();
  const seed = Math.random() * 10;
  // every figure gets its own skin material, so its smoulder can pulse on its own
  const flesh = new THREE.MeshLambertMaterial({ map: T.flesh, emissiveMap: T.glow, emissive: 0xff7030, emissiveIntensity: 0.5 });
  const raw = new THREE.MeshLambertMaterial({ map: T.raw, emissive: 0x200403 });
  const gut = new THREE.MeshLambertMaterial({ map: T.gut, emissive: 0x1a0406 });
  const bone = new THREE.MeshLambertMaterial({ map: T.bone });
  const tooth = new THREE.MeshLambertMaterial({ color: 0xd0c098, emissive: 0x141008 });
  const nail = new THREE.MeshLambertMaterial({ color: 0x2a1410 });
  const rag = new THREE.MeshLambertMaterial({ map: T.cloth, alphaTest: 0.5, side: THREE.DoubleSide });
  const stolen = new THREE.MeshLambertMaterial({ map: T.skin });
  const hair = new THREE.MeshLambertMaterial({ color: 0x0c0a08 });
  const black = new THREE.MeshBasicMaterial({ color: 0x030101 });
  // the eyes don't take the room's light: they stare out of the dark
  const white = new THREE.MeshBasicMaterial({ map: T.sclera, color: 0xb0a898, fog: false });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x3a3028 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050202 });

  const g = new THREE.Group();
  const body = group(g);
  const joints = new Set([body]);
  const J = (o) => { joints.add(o); return o; };

  // ---------------- pelvis, rags ----------------
  mesh(body, lumpy(new THREE.SphereGeometry(0.14, 14, 10).scale(1.05, 0.6, 0.7), 0.01, seed), flesh, 0, 0.88, 0);
  // hip bones jutting
  for (const s of [-1, 1]) mesh(body, lumpy(new THREE.SphereGeometry(0.03, 8, 6).scale(1, 0.7, 1.2), 0.003, s), flesh, s * 0.13, 0.94, 0.04);
  for (let k = 0; k < 6; k++) {
    const a = -1.2 + k * 0.48 + (k > 2 ? 0.9 : 0) + (Math.random() - 0.5) * 0.2;
    const pivot = group(body, Math.sin(a) * 0.15, 0.95, Math.cos(a) * 0.105);
    pivot.rotation.y = a; pivot.rotation.x = -0.08;
    const h = 0.2 + Math.random() * 0.2, w = 0.07 + Math.random() * 0.05;
    const pg = new THREE.PlaneGeometry(w, h, 1, 4); pg.translate(0, -h / 2, 0.005);
    const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + (k % 2) * 0.5);
    mesh(pivot, pg, rag);
  }
  { const belt = mesh(body, new THREE.TorusGeometry(0.15, 0.01, 6, 20, Math.PI * 1.5), hair, 0, 0.96, 0); belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.72, 1); }

  // ---------------- torso: starved, torn open ----------------
  const torso = J(group(body, 0, 0.92, 0));
  torso.rotation.x = 0.42;                                        // hunched over
  const chest = J(group(torso));
  const trunkGeo = lumpy(new THREE.CapsuleGeometry(0.15, 0.34, 6, 16), 0.01, seed + 1);
  trunkGeo.scale(1.08, 1, 0.64);
  // a wasted waist: the belly's sunk to nothing
  { const p = trunkGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1 - 0.32 * Math.exp(-((y + 0.12) ** 2) / 0.012); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } trunkGeo.computeVertexNormals(); }
  mesh(chest, trunkGeo, flesh, 0, 0.28, 0);
  // torn open from the breastbone to the belly: raw muscle, then the ribs over it
  const cavity = new THREE.CylinderGeometry(0.158, 0.13, 0.42, 18, 6, true, -0.8, 1.6); cavity.scale(1.08, 1, 0.66);
  mesh(chest, lumpy(cavity, 0.006, seed), raw, 0, 0.27, 0.004);
  for (let k = 0; k < 6; k++) {
    const wrap = group(chest, 0, 0.3 + k * 0.042, 0.003);
    wrap.scale.set(1.12, 1, 0.74); wrap.rotation.x = 0.32;
    const len = 0.62 - Math.abs(k - 2) * 0.05;
    for (const side of [-1, 1]) {
      // seen from the front the ribs arch: their outer ends fall away from the breastbone
      const tilt = group(wrap, side * 0.012, 0, 0); tilt.rotation.z = -side * 0.42;
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.0065, 5, 12, len), bone);
      rib.rotation.x = Math.PI / 2;
      const holder = group(tilt); holder.add(rib);
      holder.rotation.y = side > 0 ? (len + 0.06) - Math.PI / 2 : -(Math.PI / 2 + 0.06);
    }
  }
  mesh(chest, new THREE.BoxGeometry(0.02, 0.22, 0.014), bone, 0, 0.4, 0.108);
  // guts in the opened belly, coiled and sagging out
  {
    const pts = []; for (let k = 0; k <= 40; k++) { const t = k / 40, a = t * Math.PI * 7; pts.push(new THREE.Vector3(Math.sin(a) * 0.06 * (1 - t * 0.3), 0.22 - t * 0.2 + Math.cos(a * 0.5) * 0.015, 0.075 + Math.cos(a) * 0.022)); }
    mesh(chest, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.016, 7), gut);
    // a loop hanging out, below the wound
    const hang = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.03, 0.06, 0.09), new THREE.Vector3(-0.02, -0.04, 0.13), new THREE.Vector3(0.03, -0.09, 0.12), new THREE.Vector3(0.05, -0.02, 0.09)]);
    mesh(chest, new THREE.TubeGeometry(hang, 20, 0.014, 7), gut);
  }
  // torn skin at the edges of the wound, curling back
  for (let k = 0; k < 14; k++) {
    const side = k % 2 ? 1 : -1, yy = 0.07 + (k >> 1) * 0.055, a = side * (0.82 + Math.random() * 0.1);
    const flap = new THREE.PlaneGeometry(0.035 + Math.random() * 0.02, 0.05, 2, 2); flap.translate(0.017 * side, 0, 0);
    const fm = mesh(chest, lumpy(flap, 0.004, k), flesh, Math.sin(a) * 0.165, yy, Math.cos(a) * 0.105);
    fm.rotation.y = a + side * 0.9; fm.material = flesh;
  }
  // collarbones and the shoulder points stand out; the spine down the back
  for (const s of [-1, 1]) { const cb = mesh(chest, new THREE.CylinderGeometry(0.01, 0.009, 0.16, 6), bone, s * 0.08, 0.52, 0.068); cb.rotation.z = Math.PI / 2 + s * 0.2; cb.rotation.y = s * 0.4; }
  for (let k = 0; k < 11; k++) mesh(chest, lumpy(new THREE.SphereGeometry(0.02, 8, 6).scale(1.3, 0.8, 1), 0.003, k), flesh, 0, 0.02 + k * 0.05, -0.097 - Math.sin(k / 10 * Math.PI) * 0.012);
  for (const s of [-1, 1]) { const sb = mesh(chest, lumpy(new THREE.SphereGeometry(0.068, 10, 8).scale(1, 1.3, 0.35), 0.006, s), flesh, s * 0.09, 0.42, -0.082); sb.rotation.z = s * 0.25; }

  // ---------------- neck, head ----------------
  const neck = J(group(torso, 0, 0.56, 0.03));
  neck.rotation.x = 0.4;                                          // the head juts forward
  mesh(neck, limb(0.03, 0.036, 0.13, 10, 0.003, seed), flesh, 0, 0.13, 0).rotation.x = Math.PI;
  for (const s of [-1, 1]) { const t = mesh(neck, new THREE.CylinderGeometry(0.007, 0.009, 0.14, 5), flesh, s * 0.022, 0.065, 0.02); t.rotation.z = s * 0.18; }
  const head = J(group(neck, 0, 0.15, 0.02));
  head.rotation.x = -0.95;                                        // staring up at you
  // a gaunt skull with the skin shrunk onto it
  const skullGeo = lumpy(new THREE.SphereGeometry(0.1, 24, 18).scale(0.86, 1.1, 1), 0.005, seed + 2);
  // hollow the cheeks
  { const p = skullGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z > 0.02 && y < 0.0 && y > -0.08 && Math.abs(x) > 0.035) { const k = 0.82; p.setX(i, x * k); } } skullGeo.computeVertexNormals(); }
  mesh(head, skullGeo, flesh, 0, 0.06, -0.005);
  mesh(head, lumpy(new THREE.SphereGeometry(0.05, 12, 8).scale(1.3, 0.3, 0.5), 0.003, seed), flesh, 0, 0.074, 0.074);   // brow
  for (const s of [-1, 1]) {
    mesh(head, lumpy(new THREE.SphereGeometry(0.016, 8, 6).scale(1.5, 0.7, 1), 0.002, s), flesh, s * 0.05, 0.012, 0.07);  // cheekbones
    // dark, bruised hollows round the eyes...
    mesh(head, new THREE.SphereGeometry(0.026, 12, 10).scale(1.15, 0.95, 0.8), black, s * 0.037, 0.034, 0.068);
    // ...and the eyes: too big, wide open, the lids gone
    const eye = group(head, s * 0.037, 0.034, 0.077);
    // one eye drifts a little off: they don't quite look the same way
    if (s > 0) eye.rotation.set(-0.08, 0.22, 0);
    mesh(eye, new THREE.SphereGeometry(0.0165, 16, 12), white);
    mesh(eye, new THREE.SphereGeometry(0.005, 10, 8).scale(1, 1, 0.35), irisMat, 0, 0, 0.016);
    mesh(eye, new THREE.SphereGeometry(0.0024, 8, 6).scale(1, 1, 0.4), pupilMat, 0, 0, 0.0167);
    const rim = mesh(eye, new THREE.TorusGeometry(0.016, 0.0028, 5, 16), raw, 0, 0, 0.005);
    void rim;
  }
  const eyes = [new THREE.Vector3(-0.037, 0.034, 0.098), new THREE.Vector3(0.037, 0.034, 0.098)];
  // where the nose was: two slits
  for (const s of [-1, 1]) mesh(head, new THREE.BoxGeometry(0.004, 0.015, 0.01), black, s * 0.006, 0.002, 0.097).rotation.z = s * 0.25;
  // lipless: the mouth is a wide grimace of long teeth, gums bare
  mesh(head, new THREE.BoxGeometry(0.085, 0.045, 0.04), black, 0, -0.045, 0.058);
  mesh(head, lumpy(new THREE.BoxGeometry(0.086, 0.009, 0.042, 3, 1, 2), 0.002), raw, 0, -0.024, 0.062);
  for (let k = 0; k < 12; k++) {
    const a = (k - 5.5) * 0.15, rr = 0.06;
    const t = mesh(head, new THREE.BoxGeometry(0.0078, 0.026 + (k % 4 === 1 ? 0.006 : 0), 0.0075), tooth, Math.sin(a) * rr, -0.04, 0.034 + Math.cos(a) * rr * 0.85);
    t.rotation.y = a; t.rotation.z = (Math.random() - 0.5) * 0.25;
  }
  // the jaw hangs open, too far, and works when it breathes
  const jaw = J(group(head, 0, -0.03, 0.0));
  mesh(jaw, lumpy(new THREE.SphereGeometry(0.058, 12, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55).scale(0.9, 0.95, 1.15), 0.003, seed), flesh, 0, -0.005, 0.035);
  mesh(jaw, new THREE.BoxGeometry(0.075, 0.014, 0.045), black, 0, -0.018, 0.058);
  mesh(jaw, lumpy(new THREE.BoxGeometry(0.08, 0.009, 0.038, 3, 1, 2), 0.002), raw, 0, -0.027, 0.06);
  for (let k = 0; k < 11; k++) {
    const a = (k - 5) * 0.155, rr = 0.054;
    const t = mesh(jaw, new THREE.BoxGeometry(0.0072, 0.022, 0.0072), tooth, Math.sin(a) * rr, -0.012, 0.034 + Math.cos(a) * rr * 0.85);
    t.rotation.y = a; t.rotation.z = (Math.random() - 0.5) * 0.3;
  }
  // ears shrivelled to stubs
  for (const s of [-1, 1]) mesh(head, lumpy(new THREE.SphereGeometry(0.02, 8, 6).scale(0.45, 1.1, 0.8), 0.005, s), flesh, s * 0.086, 0.035, -0.008);
  // long lank hair hanging from a patchy scalp
  for (let k = 0; k < 34; k++) {
    const a = k < 4 ? (Math.random() - 0.5) * 0.9 : Math.PI + (Math.random() - 0.5) * 3.2, up = 0.05 + Math.random() * 0.06;
    const x = Math.sin(a) * 0.082, z = Math.cos(a) * 0.08 - 0.005, y0 = 0.06 + up;
    const len = 0.22 + Math.random() * 0.26;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, y0, z), new THREE.Vector3(x * 1.25, y0 - 0.06, z * 1.25),
      new THREE.Vector3(x * 1.35 + (Math.random() - 0.5) * 0.04, y0 - len * 0.55, z * 1.4 + 0.01),
      new THREE.Vector3(x * 1.3 + (Math.random() - 0.5) * 0.08, y0 - len, z * 1.3 + 0.03)]);
    mesh(head, new THREE.TubeGeometry(curve, 10, 0.0016 + Math.random() * 0.0012, 3), hair);
  }

  // ---------------- arms: long and thin, with long hands ----------------
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = J(group(torso, 0.19 * s, 0.47, 0.0));
    mesh(sh, lumpy(new THREE.SphereGeometry(0.044, 10, 8), 0.005, s), flesh);
    mesh(sh, limb(0.036, 0.026, 0.35, 10, 0.005, seed + s), flesh);
    const el = J(group(sh, 0, -0.35, 0));
    mesh(el, lumpy(new THREE.SphereGeometry(0.03, 8, 6), 0.004, s + 4), flesh);         // knobbed elbow
    mesh(el, limb(0.026, 0.019, 0.32, 10, 0.004, seed + s * 2), flesh);
    // self-inflicted: the inside of the forearm scratched open
    { const sc = new THREE.CylinderGeometry(0.0265, 0.021, 0.16, 10, 1, true, -0.5, 1.0); sc.translate(0, -0.14, 0); mesh(el, sc, raw).rotation.y = s * 1.2; }
    if (s < 0) {
      // the stolen skin, stitched round the forearm
      const sk = new THREE.CylinderGeometry(0.029, 0.024, 0.18, 14, 1, true, -2.2, 4.4); sk.translate(0, -0.16, 0);
      mesh(el, sk, stolen).rotation.y = Math.PI;
    }
    const hand = J(group(el, 0, -0.32, 0));
    mesh(hand, lumpy(new THREE.BoxGeometry(0.062, 0.088, 0.022, 3, 3, 1), 0.004, s), flesh, 0, -0.044, 0);
    for (let k = 0; k < 4; k++) mesh(hand, new THREE.SphereGeometry(0.0085, 6, 5), flesh, (k - 1.5) * 0.016, -0.086, 0.008);
    const fingers = [];
    const finger = (x, z, rz, ry, lens) => {
      let parent = group(hand, x, -0.086, z);
      parent.rotation.z = rz; parent.rotation.y = ry;
      const segs = [];
      lens.forEach((l, i) => {
        const j = J(i ? group(parent, 0, -lens[i - 1], 0) : group(parent));
        mesh(j, limb(0.0078 - i * 0.002, 0.0066 - i * 0.002, l, 6, 0.001, i + x * 50), flesh);
        mesh(j, new THREE.SphereGeometry(0.0072 - i * 0.002, 6, 5), flesh, 0, -l, 0);       // knuckle
        segs.push(j); parent = j;
      });
      // the fingertips are torn away: raw ends, the nail cracked off
      const last = lens[lens.length - 1];
      mesh(parent, new THREE.SphereGeometry(0.0052, 6, 5).scale(1, 1.3, 1), raw, 0, -last - 0.004, 0);
      mesh(parent, new THREE.BoxGeometry(0.008, 0.012, 0.002), nail, 0, -last + 0.006, -0.004);
      fingers.push({ segs, base: Math.random() * 0.2 });
    };
    for (let k = 0; k < 4; k++) finger((k - 1.5) * 0.016, 0, (k - 1.5) * -0.05 * s, 0, [0.075 - Math.abs(k - 1.4) * 0.008, 0.062]);
    finger(-0.034 * s, 0.01, 0.7 * -s, 0.5 * -s, [0.05, 0.042]);                               // thumb
    arms.push({ sh, el, hand, fingers, s });
  }

  // ---------------- legs: bone-thin ----------------
  const legs = [];
  for (const s of [-1, 1]) {
    const hp = J(group(body, 0.1 * s, 0.86, 0));
    mesh(hp, limb(0.058, 0.036, 0.42, 10, 0.006, seed + s * 3), flesh);
    const kn = J(group(hp, 0, -0.42, 0));
    mesh(kn, lumpy(new THREE.SphereGeometry(0.04, 8, 6), 0.004, s), flesh, 0, 0, 0.018);       // knobbed knee
    mesh(kn, limb(0.036, 0.024, 0.4, 10, 0.005, seed + s * 4), flesh);
    const ft = J(group(kn, 0, -0.4, 0));
    mesh(ft, lumpy(new THREE.BoxGeometry(0.062, 0.035, 0.17, 3, 1, 4), 0.005, s), flesh, 0, -0.02, 0.05);
    for (let k = 0; k < 5; k++) {
      mesh(ft, limb(0.009, 0.007, 0.035, 5, 0.001), flesh, (k - 2) * 0.013, -0.025, 0.135).rotation.x = -Math.PI / 2 - 0.3;
      mesh(ft, new THREE.BoxGeometry(0.008, 0.002, 0.008), nail, (k - 2) * 0.013, -0.02, 0.165);
    }
    legs.push({ hp, kn, ft, s });
  }

  bake(g, joints);

  // ---------------- embers rising off the smouldering cracks, and smoke ----------------
  const N = 24;
  const ePos = new Float32Array(N * 3), eLife = new Float32Array(N), eVel = new Float32Array(N * 3);
  const emberGeo = new THREE.BufferGeometry(); emberGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
  const embers = new THREE.Points(emberGeo, new THREE.PointsMaterial({ map: T.ember, size: 0.022, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  embers.frustumCulled = false; g.add(embers);
  const spawnEmber = (i) => {
    ePos[i * 3] = (Math.random() - 0.5) * 0.34; ePos[i * 3 + 1] = 0.7 + Math.random() * 0.9; ePos[i * 3 + 2] = (Math.random() - 0.5) * 0.22 + 0.05;
    eVel[i * 3] = (Math.random() - 0.5) * 0.08; eVel[i * 3 + 1] = 0.12 + Math.random() * 0.3; eVel[i * 3 + 2] = (Math.random() - 0.5) * 0.08;
    eLife[i] = 0.8 + Math.random() * 1.6;
  };
  for (let i = 0; i < N; i++) { spawnEmber(i); eLife[i] *= Math.random(); }
  const smokeMat = new THREE.SpriteMaterial({ map: T.smoke, transparent: true, depthWrite: false, opacity: 0.25 });
  const smoke = [];
  for (let k = 0; k < 4; k++) { const sp = new THREE.Sprite(smokeMat.clone()); g.add(sp); smoke.push({ sp, life: Math.random() * 3 }); }
  const spawnSmoke = (p) => { p.sp.position.set((Math.random() - 0.5) * 0.3, 1.0 + Math.random() * 0.5, (Math.random() - 0.5) * 0.2); p.life = 0; p.max = 2.2 + Math.random() * 1.5; };
  smoke.forEach(spawnSmoke);

  // ---------------- animation ----------------
  let phase = 0, t = 0, twitch = 0, r = 0.2;
  const twitchHead = new THREE.Euler();
  const F = {
    group: g, head, jaw, eyes, glow: 1,
    // How far the arms reach forward, 0 (hanging) to 1 (grasping at you). Kept low near
    // walls and glass so the hands don't pass through them; raised only to grab.
    reach: 0.2,
    setReach(v) { F.reach = v; r = v; },
    // walking (speed in m/s) or standing and twitching
    animate(dt, speed) {
      t += dt;
      r += (F.reach - r) * Math.min(1, dt * 4);
      const walking = speed > 0.05;
      phase += dt * (walking ? 5.5 : 1.2);
      const sw = walking ? Math.sin(phase) : 0;
      // a limping, uneven gait, knees bent
      for (const l of legs) {
        l.hp.rotation.x = sw * 0.5 * l.s - 0.22 + (l.s > 0 ? 0.05 : 0);
        l.kn.rotation.x = Math.max(0, -sw * l.s) * 0.9 + 0.38;
        l.ft.rotation.x = -l.kn.rotation.x * 0.5 - l.hp.rotation.x * 0.5;
      }
      body.position.y = Math.abs(sw) * 0.03 - 0.07;
      body.rotation.z = sw * 0.05;
      // breathing: fast and shallow, the ribs heaving
      const br = Math.sin(t * (walking ? 4.2 : 2.6)) * 0.5 + 0.5;
      chest.scale.set(1 + br * 0.03, 1 + br * 0.015, 1 + br * 0.05);
      torso.rotation.x = 0.42 + br * 0.03 + r * 0.08;
      // arms: hang, or reach and grasp; the fingers never stop moving
      for (const a of arms) {
        a.sh.rotation.x = 0.28 - 1.1 * r - sw * (0.12 + 0.12 * r) * a.s + Math.sin(phase * 0.7 + a.s) * 0.05;
        a.sh.rotation.z = a.s * (0.1 + r * 0.15);
        a.el.rotation.x = -0.32 - 0.25 * r;
        a.hand.rotation.x = -0.1 + r * 0.3;
        a.fingers.forEach((f, i) => {
          const curl = 0.25 + f.base + r * 0.35 + Math.sin(t * 3 + i * 1.3 + a.s) * 0.12 + (r > 0.7 ? Math.sin(t * 9 + i) * 0.25 : 0);
          f.segs.forEach((sg, k) => { sg.rotation.x = curl * (k ? 1.2 : 0.8); });
        });
      }
      // the head: sudden jerks, then a slow tilt; it never looks away for long
      if ((twitch -= dt) <= 0) { twitch = 0.6 + Math.random() * 2.5; twitchHead.set((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.9); }
      head.rotation.x += (-0.95 + twitchHead.x - head.rotation.x) * Math.min(1, dt * (twitch > 0.4 ? 14 : 2));
      head.rotation.y += (twitchHead.y - head.rotation.y) * Math.min(1, dt * 10);
      head.rotation.z += (twitchHead.z * 0.6 + Math.sin(t * 0.37) * 0.12 - head.rotation.z) * Math.min(1, dt * 6);
      // the jaw hangs open, wider when it reaches for you, and judders
      jaw.rotation.x = 0.3 + br * 0.1 + r * 0.3 + (Math.random() < 0.03 ? 0.15 : 0);
      // the burns smoulder
      flesh.emissiveIntensity = F.glow * (0.45 + Math.sin(t * 1.7 + seed) * 0.1 + Math.sin(t * 7.3) * 0.05 + (walking ? 0.1 : 0));
      for (let i = 0; i < N; i++) {
        if ((eLife[i] -= dt) <= 0) spawnEmber(i);
        ePos[i * 3] += eVel[i * 3] * dt + Math.sin(t * 3 + i) * 0.002; ePos[i * 3 + 1] += eVel[i * 3 + 1] * dt; ePos[i * 3 + 2] += eVel[i * 3 + 2] * dt;
      }
      emberGeo.attributes.position.needsUpdate = true;
      for (const p of smoke) {
        p.life += dt; if (p.life > p.max) spawnSmoke(p);
        const k = p.life / p.max;
        p.sp.position.y += dt * 0.18; p.sp.position.x += Math.sin(t + p.max) * dt * 0.03;
        p.sp.scale.setScalar(0.15 + k * 0.5);
        p.sp.material.opacity = Math.sin(k * Math.PI) * 0.22;
      }
    },
  };
  F.animate(0, 0);
  return F;
}
