// Set dressing: everything that makes the relay house feel lived in, neglected and wrong.
// Grime, cobwebs, damp, clutter, the last operator's traces, and the things on the walls.
// Nothing here moves; the things that watch you are in watchers.js.
import * as THREE from 'three';
import { lit, canvasTexture, box, cyl, label, speckle } from './util.js';
import { mats, block, surfaces, KEY, HALL, UP, BED } from './house.js';
import { register } from './interact.js';

// ---------------------------------------------------------------------
// Decal textures
// ---------------------------------------------------------------------
const tex = {};
function rnd(a, b) { return a + Math.random() * (b - a); }
export function decalTextures() {
  if (tex.web) return tex;
  tex.web = canvasTexture(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(210,205,195,0.55)'; g.lineWidth = 1;
    const spokes = 9;
    for (let k = 0; k < spokes; k++) { const a = (k / (spokes - 1)) * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * w, Math.sin(a) * h); g.stroke(); }
    for (let r = 18; r < w; r += 14 + Math.random() * 10) {
      g.beginPath();
      for (let k = 0; k < spokes; k++) { const a = (k / (spokes - 1)) * Math.PI / 2, rr = r + Math.sin(k * 3 + r) * 3; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; k ? g.quadraticCurveTo(x * 0.96, y * 0.96, x, y) : g.moveTo(x, y); }
      g.globalAlpha = Math.max(0.15, 1 - r / w); g.stroke(); g.globalAlpha = 1;
    }
    g.strokeStyle = 'rgba(210,205,195,0.3)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(rnd(0, w), rnd(0, h)); g.lineTo(rnd(0, w), rnd(0, h)); g.stroke(); }
  });
  tex.stain = canvasTexture(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let k = 0; k < 6; k++) {
      const x = w / 2 + rnd(-40, 40), y = h * 0.35 + rnd(-30, 30), r = rnd(50, 110);
      const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r);
      gr.addColorStop(0, 'rgba(40,30,18,0.0)'); gr.addColorStop(0.75, 'rgba(48,34,18,0.32)'); gr.addColorStop(0.9, 'rgba(30,20,10,0.45)'); gr.addColorStop(1, 'rgba(30,20,10,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
    // drips running down
    for (let k = 0; k < 7; k++) { const x = rnd(70, 190), l = rnd(30, 110); const gr = g.createLinearGradient(0, h * 0.5, 0, h * 0.5 + l); gr.addColorStop(0, 'rgba(40,28,14,0.35)'); gr.addColorStop(1, 'rgba(40,28,14,0)'); g.fillStyle = gr; g.fillRect(x, h * 0.5, rnd(2, 5), l); }
  });
  tex.soot = canvasTexture(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const gr = g.createRadialGradient(w / 2, h, 10, w / 2, h * 0.6, h * 0.7);
    gr.addColorStop(0, 'rgba(8,6,4,0.7)'); gr.addColorStop(1, 'rgba(8,6,4,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const handTex = (col) => canvasTexture(128, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = col;
    const blob = (x, y, rx, ry, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.restore(); };
    blob(64, 104, 30, 34);
    [[30, 56, -0.35, 26], [46, 40, -0.12, 32], [64, 34, 0, 34], [82, 40, 0.12, 31], [102, 78, 0.7, 22]].forEach(([x, y, a, l]) => blob(x, y, 7, l, a));
    // smeared, burned skin: blotches and drag marks
    g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 40; k++) blob(rnd(20, 108), rnd(20, 150), rnd(1, 4), rnd(1, 4));
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = col; g.globalAlpha = 0.35; for (let k = 0; k < 4; k++) g.fillRect(rnd(40, 90), 120, rnd(3, 6), rnd(20, 40)); g.globalAlpha = 1;
  });
  tex.hand = handTex('rgba(14,10,8,0.75)');
  tex.handPale = handTex('rgba(190,175,155,0.55)');
  tex.scratch = canvasTexture(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let set = 0; set < 3; set++) {
      const x0 = rnd(30, 150), y0 = rnd(20, 80), len = rnd(100, 160), ang = rnd(-0.25, 0.25);
      for (let k = 0; k < 4; k++) {
        g.strokeStyle = 'rgba(200,170,130,0.55)'; g.lineWidth = rnd(1.5, 3);
        g.beginPath(); g.moveTo(x0 + k * 13, y0 + Math.abs(k - 1.5) * 6);
        g.quadraticCurveTo(x0 + k * 13 + Math.sin(ang) * len * 0.5 + 6, y0 + len * 0.5, x0 + k * 13 + Math.sin(ang) * len, y0 + len); g.stroke();
        g.strokeStyle = 'rgba(20,12,6,0.5)'; g.lineWidth = 1; g.stroke();
      }
    }
  });
  tex.foot = canvasTexture(64, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,108,96,0.75)';
    g.beginPath(); g.ellipse(32, 80, 17, 34, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(32, 26, 15, 18, 0, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(14 + k * 9, 8 - Math.abs(k - 1) * 1.5, 4, 5, 0, 0, Math.PI * 2); g.fill(); }
    g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 30; k++) { g.beginPath(); g.arc(rnd(10, 54), rnd(10, 118), rnd(1, 4), 0, Math.PI * 2); g.fill(); }
  });
  return tex;
}
// A flat decal, a hair in front of a surface. `normal` is which way it faces.
export function decal(parent, t, w, h, x, y, z, ry = 0, rx = 0, opacity = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, opacity, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ');
  parent.add(m);
  return m;
}
// a cobweb in a top corner: (x, z) is the corner, sx/sz which way the room is
function web(parent, x, y, z, sx, sz, size = 0.6) {
  const t = decalTextures().web;
  // one sheet stretched diagonally across the corner, sagging
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.7 }));
  m.position.set(x + sx * size * 0.28, y - size * 0.22, z + sz * size * 0.28);
  m.rotation.order = 'YXZ';
  m.rotation.y = Math.atan2(sx, sz) + Math.PI;
  m.rotation.x = -0.6;
  m.rotation.z = (sx * sz > 0 ? 1 : -1) * Math.PI / 4 + Math.PI;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------------
// Readable things on the walls
// ---------------------------------------------------------------------
const NOTICE_PAGES = [
  { heading: 'Pinned to the board in the hall', typed: true, body: 'MISSING · DAY 1,794\nPELL, MARTA. TERRACES ROW 9.\nMARKS: LEFT FOREARM 3 1 4 0 8.\nLAST SEEN AT THE STACKS GATE AFTER DARK.\n\nMISSING · DAY 1,795\nOKAFOR, JUDE (AGED 11).\nMARKS: LEFT FOREARM 6 6 1 0 2.\n\nMISSING · DAY 1,796\nRELAY HOUSE 4 OPERATOR, NAME WITHHELD.\nSTATION FOUND OPEN. LAMPS OUT.' },
  { heading: 'A child’s drawing, pinned under the notices', body: 'Crayon on the back of a ration slip: a square house with one lit window, and a stick figure inside it. Outside, all the way round the house, a ring of grey figures with their arms out.\n\nThe figures have no faces. Every one of them is turned towards the lit window.\n\nAcross the top, in careful letters: THEY LIKE TO WATCH YOU WORK.' },
];
const TALLY_PAGES = [
  { heading: 'Scratched into the plaster beside the bed', body: 'Tally marks, in groups of five, made with something sharp: a key or a nail. Fifty-three nights of them, neat at first, then deeper and more ragged.\n\nUnder the last group, smaller:\n\nthe window upstairs is the worst. it waits till you look away. don’t look away.\n\nUnder that, very faint, in a different hand: it doesn’t matter if you look.' },
];

// ---------------------------------------------------------------------
// Build it
// ---------------------------------------------------------------------
export function dressHouse(scene) {
  const g = new THREE.Group(); scene.add(g);
  const T = decalTextures();
  const wood = lit({ color: 0x3a2618 }), woodDark = lit({ color: 0x24170e }), iron = mats.iron, brass = mats.brass;
  const paperMat = lit({ color: 0xd8ccb0 }), cloth = lit({ color: 0x2a2620 });

  // ===================== the key room =====================
  // damp and soot on the walls and ceiling
  decal(g, T.stain, 1.4, 1.4, -2.49, 2.2, -1.1, Math.PI / 2, 0, 0.9);
  decal(g, T.stain, 1.0, 1.0, 2.49, 2.4, 0.2, -Math.PI / 2, 0, 0.8);
  decal(g, T.stain, 1.6, 1.6, 0.9, 2.89, 0.6, 0, Math.PI / 2, 0.8);
  decal(g, T.soot, 1.2, 1.2, -1.45, 2.4, 1.99, Math.PI, 0, 0.9);      // above the hall door: smoke has come under it
  // cobwebs in the corners
  web(g, KEY.x0, KEY.h, KEY.z0, 1, 1); web(g, KEY.x1, KEY.h, KEY.z0, -1, 1, 0.5); web(g, KEY.x1, KEY.h, KEY.z1, -1, -1, 0.7); web(g, KEY.x0, KEY.h, KEY.z1, 1, -1, 0.4);

  // a rug, worn through in the middle
  const rugTex = canvasTexture(256, 192, (c, w, h) => {
    c.fillStyle = '#3a2418'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#6a4a2a'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20);
    c.strokeStyle = '#2a140e'; c.lineWidth = 3; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(30 + k * 36, 30); c.lineTo(30 + k * 36, h - 30); c.stroke(); }
    const gr = c.createRadialGradient(w / 2, h / 2, 5, w / 2, h / 2, 70); gr.addColorStop(0, 'rgba(20,12,8,0.7)'); gr.addColorStop(1, 'rgba(20,12,8,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    speckle(c, w, h, 1500, ['#2a1810', '#4a2e1e']);
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.3).rotateX(-Math.PI / 2), lit({ map: rugTex }));
  rug.position.set(0.1, 0.003, -0.2); g.add(rug);

  // filing cabinet on the right wall, one drawer pulled open and rifled
  const fc = new THREE.Group(); fc.position.set(2.2, 0, -1.4); fc.rotation.y = -Math.PI / 2; g.add(fc);
  const fcMat = lit({ color: 0x3a3c38 });
  box(fc, 0.48, 1.32, 0.6, 0, 0.66, 0, fcMat);
  for (let k = 0; k < 4; k++) {
    const open = k === 1 ? 0.26 : 0;
    const d = new THREE.Group(); d.position.set(0, 0.2 + k * 0.31, 0.3 + open); fc.add(d);
    box(d, 0.44, 0.28, 0.02, 0, 0, 0.01, lit({ color: 0x45473f }));
    box(d, 0.12, 0.025, 0.03, 0, 0.06, 0.03, brass);
    const tag = label(0.1, 0.04, 128, (c, w, h) => { c.fillStyle = '#d8ccb0'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1410'; c.font = 'bold 26px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['A–F', 'G–L', 'M–R', 'S–Z'][k], w / 2, h / 2 + 2); }, { basic: false });
    tag.position.set(0, -0.02, 0.022); d.add(tag);
    if (open) {
      box(d, 0.4, 0.22, 0.26, 0, -0.02, -0.13, lit({ color: 0x2a2a26 }));
      for (let f = 0; f < 9; f++) { const p = box(d, 0.36, 0.2, 0.004, rnd(-0.01, 0.01), 0.0, -0.24 + f * 0.025, paperMat); p.rotation.x = rnd(-0.2, 0.3); }
    }
  }
  // files spilled on the floor in front of it
  for (let k = 0; k < 6; k++) { const p = box(g, 0.22, 0.004, 0.3, 1.7 + rnd(-0.25, 0.15), 0.004 + k * 0.002, -1.4 + rnd(-0.3, 0.35), k % 2 ? paperMat : lit({ color: 0xb8a070 })); p.rotation.y = rnd(-1, 1); }
  block(1.9, -1.72, 2.5, -1.08);

  // shelves of ledgers on the back wall
  const sh = new THREE.Group(); sh.position.set(1.5, 0, KEY.z1 - 0.18); sh.rotation.y = Math.PI; g.add(sh);
  for (const sx of [-0.6, 0.6]) box(sh, 0.04, 2.0, 0.32, sx, 1.0, 0, woodDark);
  for (let k = 0; k < 5; k++) box(sh, 1.24, 0.03, 0.32, 0, 0.12 + k * 0.45, 0, woodDark);
  const spineCols = ['#4a1a12', '#2a3a2a', '#3a2a18', '#1a2a3a', '#5a3a1a', '#2a1a10'];
  for (let k = 0; k < 4; k++) {
    let x = -0.56;
    while (x < 0.52) {
      const w = rnd(0.035, 0.07), hgt = rnd(0.26, 0.36), lean = Math.random() < 0.08;
      if (Math.random() < 0.1) { x += rnd(0.05, 0.15); continue; }            // gaps where books were taken
      const col = spineCols[Math.floor(Math.random() * spineCols.length)];
      const bk = box(sh, w, hgt, 0.24, x + w / 2, 0.135 + k * 0.45 + hgt / 2, 0.02, lit({ color: col }));
      if (lean) bk.rotation.z = 0.25;
      if (Math.random() < 0.5) box(sh, w + 0.002, 0.012, 0.242, x + w / 2, 0.135 + k * 0.45 + hgt * 0.8, 0.02, brass);
      x += w + 0.004;
    }
  }
  block(0.88, 1.6, 2.12, 2.0);

  // a cold radiator under the window, and pipes running along the ceiling
  const rad = new THREE.Group(); rad.position.set(-1.45, 0, -1.88); g.add(rad);
  for (let k = 0; k < 9; k++) box(rad, 0.035, 0.6, 0.1, -0.2 + k * 0.05, 0.42, 0, iron);
  box(rad, 0.5, 0.04, 0.06, 0, 0.12, 0, iron); box(rad, 0.5, 0.04, 0.06, 0, 0.72, 0, iron);
  cyl(g, 0.03, 4.0, -2.42, KEY.h - 0.18, 0, iron, 8).rotation.x = Math.PI / 2;
  cyl(g, 0.02, 4.0, -2.42, KEY.h - 0.28, 0, iron, 8).rotation.x = Math.PI / 2;
  cyl(g, 0.03, KEY.h - 0.18, -2.42, (KEY.h - 0.18) / 2, -1.92, iron, 8);
  for (let z = -1.6; z < 2; z += 0.8) box(g, 0.05, 0.12, 0.03, -2.46, KEY.h - 0.2, z, iron);

  // a pendant lamp, dead, hanging over the room (watchers.js swings it)
  const pendant = new THREE.Group(); pendant.position.set(0.1, KEY.h, -0.3); g.add(pendant);
  cyl(pendant, 0.006, 0.7, 0, -0.35, 0, lit({ color: 0x141210 }), 6);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 18, 1, true), lit({ color: 0x2a3a30, side: THREE.DoubleSide }));
  shade.position.y = -0.74; pendant.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), lit({ color: 0x3a3830 }));
  bulb.position.y = -0.79; pendant.add(bulb);

  // wall calendar by the window: days scored through up to tonight
  const cal = label(0.32, 0.44, 256, (c, w, h) => {
    c.fillStyle = '#d8ccb0'; c.fillRect(0, 0, w, h); speckle(c, w, h, 600, ['#c8b898', '#b8a888']);
    c.fillStyle = '#7a1a10'; c.fillRect(0, 0, w, 54); c.fillStyle = '#f0e0c0'; c.font = 'bold 22px Georgia'; c.textAlign = 'center'; c.fillText('LEDGER DAYS', w / 2, 24); c.font = '16px Georgia'; c.fillText('1,790 – 1,804', w / 2, 46);
    c.fillStyle = '#1a1410'; c.font = 'bold 18px monospace';
    for (let k = 0; k < 15; k++) {
      const x = 22 + (k % 4) * 58, y = 90 + Math.floor(k / 4) * 62, d = 1790 + k;
      c.fillText(String(d), x + 20, y);
      if (d < 1797) { c.strokeStyle = '#7a1a10'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 4, y - 18); c.lineTo(x + 46, y + 8); c.stroke(); }
      if (d === 1797) { c.strokeStyle = '#7a1a10'; c.lineWidth = 2; c.beginPath(); c.arc(x + 20, y - 6, 26, 0, Math.PI * 2); c.stroke(); }
    }
    c.fillStyle = '#5a1a10'; c.font = 'italic 15px Georgia'; c.fillText('eight more', w / 2, h - 14);
  }, { basic: false });
  cal.position.set(-2.49, 1.65, -1.25); cal.rotation.y = Math.PI / 2; g.add(cal);

  // framed regulations beside the poster
  const reg = label(0.36, 0.48, 256, (c, w, h) => {
    c.fillStyle = '#2a1a10'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8ccb0'; c.fillRect(14, 14, w - 28, h - 28);
    c.fillStyle = '#1a1410'; c.textAlign = 'center'; c.font = 'bold 18px Georgia'; c.fillText('STANDING ORDERS', w / 2, 46); c.font = '13px Georgia';
    ['1. The operator shall not leave the station', 'between dusk and dawn.', '2. The operator shall answer no voice', 'at the door, however familiar.', '3. The operator shall keep a light', 'at the yard door after dark.', '4. The operator shall sleep. An unrested', 'operator is a liability to the Ledger.', '5. The Ledger observes the operator', 'at all times, for the operator’s protection.'].forEach((l, i) => c.fillText(l, w / 2, 80 + i * 21));
    c.fillStyle = 'rgba(80,60,30,0.25)'; c.fillRect(14, 14, w - 28, h - 28);
  }, { basic: false });
  reg.position.set(2.49, 1.7, 0.2); reg.rotation.y = -Math.PI / 2; g.add(reg);

  // the operator's coat on a peg by the door, and a scarf on the floor
  const coat = new THREE.Group(); coat.position.set(-0.55, 0, KEY.z1 - 0.06); g.add(coat);
  box(coat, 0.03, 0.03, 0.08, 0, 1.75, 0, brass);
  const coatMat = lit({ color: 0x2a2a30 });
  const body = box(coat, 0.42, 0.95, 0.1, 0, 1.22, -0.07, coatMat); body.rotation.x = 0.04;
  box(coat, 0.2, 0.18, 0.12, 0, 1.7, -0.06, coatMat);
  for (const sx of [-1, 1]) { const sl = box(coat, 0.1, 0.75, 0.09, sx * 0.24, 1.3, -0.07, coatMat); sl.rotation.z = sx * 0.06; }
  const scarf = box(g, 0.5, 0.015, 0.12, -0.75, 0.008, KEY.z1 - 0.3, lit({ color: 0x5a1a14 })); scarf.rotation.y = 0.5;

  // desk clutter: a mug gone cold, a pencil, a crushed ration tin
  const mug = new THREE.Group(); mug.position.set(0.32, 0.78, -1.21); g.add(mug);
  cyl(mug, 0.04, 0.09, 0, 0.045, 0, lit({ color: 0xc8c0b0 }), 14);
  cyl(mug, 0.034, 0.002, 0, 0.088, 0, lit({ color: 0x1a0e06 }), 14);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 12), lit({ color: 0xc8c0b0 })); handle.position.set(0.045, 0.045, 0); mug.add(handle);
  const pencil = cyl(g, 0.004, 0.16, -0.2, 0.785, -1.18, lit({ color: 0xc8901a }), 6); pencil.rotation.z = Math.PI / 2; pencil.rotation.y = 0.7;
  const tin = cyl(g, 0.045, 0.06, 0.78, 0.81, -1.62, lit({ color: 0x6a6a5a }), 12); tin.rotation.z = 0.3;
  // cables from the two monitors, down the back of the desk to a socket
  const cableMat = lit({ color: 0x0e0c0a });
  for (const [cx, cz] of [[-0.05, -1.75], [0.55, -1.72]]) { const c1 = cyl(g, 0.007, 0.8, cx, 0.4, cz, cableMat, 5); c1.rotation.z = 0.08; }
  const cab = cyl(g, 0.007, 1.2, 0.25, 0.01, -1.85, cableMat, 5); cab.rotation.z = Math.PI / 2;
  box(g, 0.08, 0.1, 0.03, 0.9, 0.3, -1.985, lit({ color: 0x2a2620 }));

  // ===================== the hall =====================
  decal(g, T.stain, 2.0, 2.0, -2.49, 3.6, 3.3, Math.PI / 2, 0, 0.9);
  decal(g, T.stain, 1.5, 1.5, 3.0, 4.2, 2.01, 0, 0, 0.7);
  decal(g, T.soot, 1.4, 1.6, -1.3, 2.7, 4.59, Math.PI, 0, 1);         // above the yard door, smoke-black
  web(g, HALL.x0, 2.9, HALL.z0, 1, 1, 0.5); web(g, HALL.x0, 2.9, HALL.z1, 1, -1, 0.7);
  web(g, HALL.x1, HALL.h, HALL.z1, -1, -1, 1.1); web(g, HALL.x0, HALL.h, HALL.z1, 1, -1, 0.9);
  web(g, 5.45, 2.8, 4.55, -1, -1, 0.6);                                // under the landing

  // a runner from the yard door to the key room
  const runTex = canvasTexture(128, 384, (c, w, h) => {
    c.fillStyle = '#3a1a14'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7a5a2a'; c.lineWidth = 5; c.strokeRect(8, 8, w - 16, h - 16);
    speckle(c, w, h, 1200, ['#2a120e', '#4a2218', '#1a0a08']);
    c.fillStyle = 'rgba(14,10,8,0.5)'; for (let k = 0; k < 8; k++) { c.beginPath(); c.ellipse(rnd(30, 98), rnd(260, 370), 10, 16, rnd(-0.3, 0.3), 0, Math.PI * 2); c.fill(); }   // old mud at the door end
  });
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.3).rotateX(-Math.PI / 2), lit({ map: runTex }));
  runner.position.set(-1.35, 0.003, 3.3); g.add(runner);

  // coat rack and boots against the west wall, and a bench
  const rack = new THREE.Group(); rack.position.set(-2.2, 0, 2.35); g.add(rack);
  cyl(rack, 0.02, 1.8, 0, 0.9, 0, woodDark, 8);
  for (let k = 0; k < 4; k++) { const p = cyl(rack, 0.008, 0.16, Math.cos(k * 1.57) * 0.06, 1.72, Math.sin(k * 1.57) * 0.06, brass, 6); p.rotation.z = Math.cos(k * 1.57) * 0.9; p.rotation.x = -Math.sin(k * 1.57) * 0.9; }
  const oil = box(rack, 0.36, 0.8, 0.12, 0.08, 1.25, 0.04, lit({ color: 0x3a3424 })); oil.rotation.z = 0.08;
  for (const bx of [-0.08, 0.08]) { box(rack, 0.1, 0.25, 0.26, bx + 0.25, 0.125, 0.1, lit({ color: 0x1a120c })); }
  block(-2.5, 2.0, -1.95, 2.65);
  const bench = new THREE.Group(); bench.position.set(-2.3, 0, 3.75); g.add(bench);
  box(bench, 0.35, 0.04, 1.0, 0, 0.45, 0, wood);
  for (const bz of [-0.42, 0.42]) box(bench, 0.3, 0.45, 0.04, 0, 0.225, bz, woodDark);
  box(bench, 0.2, 0.12, 0.14, 0.02, 0.53, 0.25, lit({ color: 0x4a4038 }));            // a tin box on it
  block(-2.5, 3.2, -2.1, 4.3);

  // the notice board between the doors
  const nb = new THREE.Group(); nb.position.set(0.55, 0, HALL.z0 + 0.015); g.add(nb);
  box(nb, 1.2, 0.8, 0.02, 0, 1.7, 0, lit({ color: 0x6a4a2a }));
  box(nb, 1.26, 0.86, 0.015, 0, 1.7, -0.006, woodDark);
  const sheets = [
    { w: 0.22, h: 0.3, x: -0.42, y: 1.84, r: -0.05, draw: (c, w, h) => { c.fillStyle = '#e0d4b8'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1a10'; c.font = 'bold 40px Impact'; c.textAlign = 'center'; c.fillText('MISSING', w / 2, 50); c.fillStyle = '#c89a7a'; c.beginPath(); c.moveTo(20, 230); c.quadraticCurveTo(110, 160, 220, 170); c.lineTo(222, 205); c.quadraticCurveTo(120, 205, 30, 260); c.fill(); c.fillStyle = '#1a2a3a'; c.font = 'bold 18px monospace'; c.fillText('3 1 4 0 8', 128, 200); c.fillStyle = '#1a1410'; c.font = '17px monospace'; c.fillText('PELL, MARTA', w / 2, 300); } },
    { w: 0.2, h: 0.28, x: -0.16, y: 1.78, r: 0.06, draw: (c, w, h) => { c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1a10'; c.font = 'bold 38px Impact'; c.textAlign = 'center'; c.fillText('MISSING', w / 2, 46); c.fillStyle = '#c89a7a'; c.beginPath(); c.moveTo(20, 220); c.quadraticCurveTo(110, 160, 220, 170); c.lineTo(222, 200); c.quadraticCurveTo(120, 200, 30, 250); c.fill(); c.fillStyle = '#1a1410'; c.font = '17px monospace'; c.fillText('OKAFOR, JUDE (11)', w / 2, 290); } },
    { w: 0.24, h: 0.2, x: 0.16, y: 1.9, r: -0.02, draw: (c, w, h) => { c.fillStyle = '#d8ccb0'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1410'; c.font = 'bold 22px monospace'; c.textAlign = 'center'; c.fillText('RATION ORDER', w / 2, 34); c.font = '15px monospace'; ['RATIONS STAND.', 'WATER STANDS.', 'MARKS WILL BE CHECKED', 'AT EVERY GATE.'].forEach((l, i) => c.fillText(l, w / 2, 70 + i * 22)); } },
    { w: 0.22, h: 0.18, x: 0.4, y: 1.55, r: 0.12, draw: (c, w, h) => { c.fillStyle = '#efe6d0'; c.fillRect(0, 0, w, h); c.lineWidth = 4; c.strokeStyle = '#3a2a1a'; c.strokeRect(90, 70, 70, 60); c.beginPath(); c.moveTo(85, 70); c.lineTo(125, 40); c.lineTo(165, 70); c.stroke(); c.fillStyle = '#f0c040'; c.fillRect(112, 88, 22, 22); c.strokeStyle = '#6a6a6a'; for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2, x = 125 + Math.cos(a) * 100, y = 100 + Math.sin(a) * 55; c.beginPath(); c.arc(x, y - 14, 6, 0, Math.PI * 2); c.moveTo(x, y - 8); c.lineTo(x, y + 12); c.moveTo(x, y); c.lineTo(x + (125 - x) * 0.15, y + (100 - y) * 0.15); c.stroke(); } c.fillStyle = '#3a2a1a'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText('THEY LIKE TO WATCH YOU WORK', w / 2, 18); } },
    { w: 0.18, h: 0.24, x: -0.3, y: 1.5, r: 0.03, draw: (c, w, h) => { c.fillStyle = '#e0d4b8'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1a10'; c.font = 'bold 30px Impact'; c.textAlign = 'center'; c.fillText('MISSING', w / 2, 40); c.fillStyle = '#1a1410'; c.font = '15px monospace'; ['RELAY HOUSE 4', 'OPERATOR', 'NAME WITHHELD', '', 'STATION FOUND', 'OPEN. LAMPS OUT.'].forEach((l, i) => c.fillText(l, w / 2, 90 + i * 24)); } },
  ];
  const nbMeshes = [];
  for (const s of sheets) {
    const m = label(s.w, s.h, 256, s.draw, { basic: false });
    m.position.set(s.x, s.y, 0.014); m.rotation.z = s.r; nb.add(m); nbMeshes.push(m);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), lit({ color: 0xa01a10 })); pin.position.set(s.x, s.y + s.h / 2 - 0.02, 0.02); nb.add(pin);
  }
  register({ obj: nb, hint: 'Notice board', clickMeshes: nbMeshes, read: () => ({ pages: NOTICE_PAGES }) });

  // dead brass sconces (watchers.js makes one stutter)
  const sconces = [];
  for (const sx of [-0.3, 3.3]) {
    const s = new THREE.Group(); s.position.set(sx, 2.35, HALL.z0 + 0.02); g.add(s);
    box(s, 0.08, 0.14, 0.03, 0, 0, 0.015, brass);
    const arm = cyl(s, 0.008, 0.12, 0, 0.02, 0.07, brass, 6); arm.rotation.x = Math.PI / 2;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.11, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0xe8d8b0, transparent: true, opacity: 0.55, side: THREE.DoubleSide, emissive: 0x000000 }));
    glass.position.set(0, 0.06, 0.13); s.add(glass);
    sconces.push({ group: s, glass });
  }

  // scuffs and claw marks low on the yard-door wall, as if something tried the plaster
  decal(g, T.scratch, 0.5, 0.5, -2.2, 0.55, 4.59, Math.PI, 0, 0.8);
  decal(g, T.scratch, 0.4, 0.4, 0.05, 0.75, 4.59, Math.PI, 0, 0.7);

  // ===================== the closet under the stairs =====================
  web(g, 3.76, 1.6, 4.59, 1, -1, 0.4); web(g, 5.49, 2.7, 4.59, -1, -1, 0.5);

  // ===================== the bedroom =====================
  const y = UP.y;
  decal(g, T.stain, 1.2, 1.2, 4.9, y + UP.h - 0.01, 0.7, 0, Math.PI / 2, 0.8);
  decal(g, T.stain, 1.0, 1.0, UP.x1 - 0.01, y + 2.0, -0.4, -Math.PI / 2, 0, 0.8);
  web(g, UP.x0, y + UP.h, UP.z0, 1, 1, 0.6); web(g, UP.x1, y + UP.h, UP.z1, -1, -1, 0.5); web(g, UP.x1, y + UP.h, UP.z0, -1, 1, 0.4);

  // tally marks scratched beside the bed, and the words under them
  const tally = label(0.7, 0.55, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = 'rgba(220,200,170,0.6)'; c.lineCap = 'round';
    let n = 0;
    for (let row = 0; row < 4 && n < 53; row++) for (let grp = 0; grp < 4 && n < 53; grp++) {
      const x0 = 20 + grp * 120, y0 = 20 + row * 70;
      for (let k = 0; k < 5 && n < 53; k++, n++) {
        c.lineWidth = 2 + row;
        c.beginPath();
        if (k < 4) { c.moveTo(x0 + k * 18 + rnd(-2, 2), y0); c.lineTo(x0 + k * 18 + rnd(-3, 3), y0 + 50); }
        else { c.moveTo(x0 - 6, y0 + 40); c.lineTo(x0 + 70, y0 + 8); }
        c.stroke();
      }
    }
    c.fillStyle = 'rgba(30,24,20,0.8)'; c.font = 'italic 22px Georgia';
    c.fillText('the window upstairs is the worst.', 20, 320); c.fillText('it waits till you look away.', 20, 348); c.fillText('don’t look away.', 20, 376);
  }, { basic: false, transparent: true });
  tally.material.depthWrite = false;
  tally.position.set(UP.x0 + 0.012, y + 1.2, 0.55); tally.rotation.y = Math.PI / 2; g.add(tally);
  register({ obj: tally, hint: 'Marks scratched in the plaster', clickMeshes: [tally], read: () => ({ pages: TALLY_PAGES }) });

  // a chair with clothes thrown over it
  const ch = new THREE.Group(); ch.position.set(5.1, y, 1.45); ch.rotation.y = -0.6; g.add(ch);
  box(ch, 0.42, 0.04, 0.4, 0, 0.45, 0, wood);
  for (const [lx, lz] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) box(ch, 0.035, 0.45, 0.035, lx, 0.225, lz, wood);
  box(ch, 0.42, 0.45, 0.03, 0, 0.7, -0.19, wood);
  const shirt = box(ch, 0.46, 0.3, 0.02, 0, 0.78, -0.2, lit({ color: 0x8a8070 })); shirt.rotation.x = -0.2;
  box(ch, 0.36, 0.04, 0.34, 0.02, 0.49, 0.02, lit({ color: 0x2a2a3a }));
  block(4.85, 1.2, 5.35, 1.7, 2.5, 3.5);

  // books stacked by the bed, and a photograph laid face down on the nightstand
  for (let k = 0; k < 5; k++) { const b = box(g, 0.2, 0.04, 0.27, 2.75 + rnd(-0.02, 0.02), y + 0.02 + k * 0.04, 0.88, lit({ color: spineCols[k % spineCols.length] })); b.rotation.y = rnd(-0.3, 0.3); }
  const photo = box(g, 0.1, 0.008, 0.13, 2.68, y + 0.536, 0.36, woodDark); photo.rotation.y = 0.4;

  // a mirror over the washstand, with a sheet thrown over it
  const mir = new THREE.Group(); mir.position.set(UP.x1 - 0.03, y + 1.45, 0.9); mir.rotation.y = -Math.PI / 2; g.add(mir);
  box(mir, 0.5, 0.65, 0.03, 0, 0, 0, woodDark);
  const sheetGeo = new THREE.PlaneGeometry(0.62, 0.95, 6, 8);
  const pos = sheetGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const sx = pos.getX(i), sy = pos.getY(i); pos.setZ(i, 0.03 + Math.sin(sx * 18 + sy * 7) * 0.012 + (sy < -0.3 ? (-0.3 - sy) * 0.15 : 0)); }
  sheetGeo.computeVertexNormals();
  const sheetM = new THREE.Mesh(sheetGeo, lit({ color: 0xc8c0b0, side: THREE.DoubleSide })); sheetM.position.y = -0.12; mir.add(sheetM);

  // the wardrobe door stands a little open, and it's black inside
  const wd = new THREE.Group(); wd.position.set(5.6, y, -1.42); wd.rotation.y = -0.35; g.add(wd);
  box(wd, 0.44, 1.8, 0.02, 0.22, 0.95, 0.0, lit({ color: 0x2e1e14 }));
  cyl(wd, 0.012, 0.06, 0.38, 1.0, 0.03, brass, 8).rotation.x = Math.PI / 2;
  box(g, 0.42, 1.7, 0.01, 5.83, y + 0.95, -1.44, lit({ color: 0x050403 }));

  // the bedroom door: scratches on the inside, at the height of a child
  decal(g, T.scratch, 0.45, 0.45, 6.0, y + 0.7, UP.z1 - 0.012, Math.PI, 0, 0.7);

  // ===================== handprints on the key room window (watchers reveals them) =====================
  const hands = [];
  const hp = [[-1.25, 1.55], [-0.9, 1.75], [0.2, 1.35], [0.45, 1.6], [1.2, 1.9], [-0.25, 2.1], [1.0, 1.4], [-1.5, 2.2], [0.75, 2.25], [-0.6, 1.25]];
  for (const [hx, hy] of hp) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.17), new THREE.MeshBasicMaterial({ map: T.handPale, transparent: true, depthWrite: false, opacity: 0.9, fog: false }));
    m.position.set(hx, hy, KEY.z0 - 0.015); m.rotation.z = rnd(-0.3, 0.3); if (Math.random() < 0.5) m.scale.x = -1;
    m.visible = false; g.add(m); hands.push(m);
  }

  void surfaces; void BED; void cloth; void HALL;
  return { group: g, pendant, sconces, hands };
}
