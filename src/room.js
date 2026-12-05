// The key room of the Lift Head relay house: walls, the big window over Calder,
// the sealed doors, and the fixtures that don't move.
import * as THREE from 'three';
import { lit, canvasTexture, speckle, box, cyl, label } from './util.js';

export const ROOM = { x0: -2.5, x1: 2.5, z0: -2, z1: 2, h: 2.9 };
export const WIN = { x0: -1.8, x1: 1.8, y0: 1.05, y1: 2.55 };

// Places you can't stand: axis-aligned boxes on the floor plan (x0, z0, x1, z1)
const blocked = [];
export function block(x0, z0, x1, z1) { blocked.push([x0, z0, x1, z1]); }
const PAD = 0.22; // keep your head this far from walls
export function canStand(x, z) {
  if (x < ROOM.x0 + PAD || x > ROOM.x1 - PAD || z < ROOM.z0 + PAD || z > ROOM.z1 - PAD) return false;
  for (const [a, b, c, d] of blocked) if (x > a - 0.12 && x < c + 0.12 && z > b - 0.12 && z < d + 0.12) return false;
  return true;
}

// Surfaces things can be set down on: { x0, z0, x1, z1, y }
export const surfaces = [];
export function surfaceAt(x, z) {
  let y = 0;
  for (const s of surfaces) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.y > y) y = s.y;
  return y;
}

function woodTexture(base = '#3a2618', streak = '#2a1a10', planks = true) {
  const tex = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = i % 3 ? streak : '#4a3020'; g.globalAlpha = 0.35; g.lineWidth = 1 + Math.random() * 2;
      const y = Math.random() * h; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 3);
      g.stroke();
    }
    g.globalAlpha = 1;
    if (planks) { g.fillStyle = '#140c08'; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 3); for (let y = 0; y < h; y += 64) g.fillRect(((y / 64) % 2) * 256 + 120, y, 3, 64); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function plasterTexture() {
  const tex = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#4a4238'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 6000, ['#544a40', '#3e362e', '#5a5046', '#3a3028']);
    // water stains and soot
    for (let i = 0; i < 10; i++) {
      const x = Math.random() * w, y = Math.random() * h * 0.5, r = 30 + Math.random() * 90;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(30,22,16,0.35)'); grad.addColorStop(1, 'rgba(30,22,16,0)');
      g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export const mats = {};

export function buildRoom(scene) {
  const room = new THREE.Group();
  scene.add(room);
  const { x0, x1, z0, z1, h } = ROOM;
  const W = x1 - x0, D = z1 - z0;

  const floorTex = woodTexture('#2e2016', '#1e140c'); floorTex.repeat.set(2.5, 2);
  const plaster = plasterTexture(); plaster.repeat.set(2, 1);
  const wainTex = woodTexture('#3a2a1c', '#281a10', false); wainTex.repeat.set(3, 1);
  mats.floor = lit({ map: floorTex });
  mats.plaster = lit({ map: plaster });
  mats.wain = lit({ map: wainTex });
  mats.trim = lit({ color: 0x2a1c12 });
  mats.iron = lit({ color: 0x2c2a28 });
  mats.brass = lit({ color: 0x8a6a2a, emissive: 0x1a1004 });
  mats.ceiling = lit({ color: 0x2a2620 });
  mats.dark = lit({ color: 0x141210 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), mats.floor);
  floor.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  room.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), mats.ceiling);
  ceil.position.set((x0 + x1) / 2, h, (z0 + z1) / 2);
  room.add(ceil);
  // ceiling beams
  for (const x of [-1.6, 0, 1.6]) box(room, 0.16, 0.18, D, x, h - 0.09, 0, mats.trim);

  // A wall made of a plaster upper part and a wood wainscot lower part.
  // len along its own +x; placed by position/rotation.
  const WAIN = 1.0;
  function wall(len, height, x, z, ry, yBase = 0) {
    const g = new THREE.Group();
    g.position.set(x, yBase, z); g.rotation.y = ry;
    const wainH = Math.max(0, Math.min(WAIN - yBase, height));
    if (wainH > 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, wainH), mats.wain); m.position.y = wainH / 2; g.add(m); }
    const upH = height - wainH;
    if (upH > 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, upH), mats.plaster); m.position.y = wainH + upH / 2; g.add(m); }
    if (wainH > 0 && wainH === WAIN - yBase) box(g, len, 0.05, 0.03, 0, wainH, 0.015, mats.trim);   // dado rail
    box(g, len, 0.12, 0.02, 0, 0.06, 0.01, mats.trim).visible = yBase === 0;                     // skirting
    room.add(g);
    return g;
  }
  wall(D, h, x0, 0, Math.PI / 2);        // left
  wall(D, h, x1, 0, -Math.PI / 2);       // right
  wall(W, h, 0, z1, Math.PI);            // back
  // window wall, built around the opening
  wall(W, WIN.y0, 0, z0, 0);
  const top = wall(W, h - WIN.y1, 0, z0, 0, WIN.y1);
  wall(WIN.x0 - x0, WIN.y1 - WIN.y0, (x0 + WIN.x0) / 2, z0, 0, WIN.y0);
  wall(x1 - WIN.x1, WIN.y1 - WIN.y0, (x1 + WIN.x1) / 2, z0, 0, WIN.y0);
  void top;

  // Window frame, mullions, sill and the grimy glass
  const frame = lit({ color: 0x1e1610 });
  const wx = (WIN.x0 + WIN.x1) / 2, ww = WIN.x1 - WIN.x0, wy = (WIN.y0 + WIN.y1) / 2, wh = WIN.y1 - WIN.y0;
  box(room, ww + 0.16, 0.08, 0.14, wx, WIN.y0 - 0.04, z0 + 0.04, frame);
  box(room, ww + 0.3, 0.04, 0.26, wx, WIN.y0 - 0.0, z0 + 0.1, mats.trim);          // sill
  box(room, ww + 0.16, 0.08, 0.14, wx, WIN.y1 + 0.04, z0 + 0.04, frame);
  for (const x of [WIN.x0 - 0.04, WIN.x1 + 0.04]) box(room, 0.08, wh + 0.16, 0.14, x, wy, z0 + 0.04, frame);
  for (const x of [-0.6, 0.6]) box(room, 0.05, wh, 0.06, x, wy, z0 + 0.01, frame);
  box(room, ww, 0.04, 0.06, wx, WIN.y0 + wh * 0.62, z0 + 0.01, frame);
  const grime = canvasTexture(512, 256, (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * w, y = Math.random() * hh, r = 20 + Math.random() * 80;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(60,45,35,0.22)'); grad.addColorStop(1, 'rgba(60,45,35,0)');
      g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const grad = g.createLinearGradient(0, hh, 0, hh * 0.6);
    grad.addColorStop(0, 'rgba(40,30,22,0.45)'); grad.addColorStop(1, 'rgba(40,30,22,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, hh);
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: grime, transparent: true, depthWrite: false, fog: false }));
  glass.position.set(wx, wy, z0 - 0.005);
  room.add(glass);
  // a crack in one pane
  const crack = label(0.6, 0.6, 256, (g) => {
    g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(220,210,200,0.35)'; g.lineWidth = 1.5;
    for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(128, 128); let x = 128, y = 128; const a = k * 0.9 + Math.random() * 0.4; for (let s = 0; s < 6; s++) { x += Math.cos(a + (Math.random() - 0.5) * 0.6) * 22; y += Math.sin(a + (Math.random() - 0.5) * 0.6) * 22; g.lineTo(x, y); } g.stroke(); }
  }, { transparent: true });
  crack.material.depthWrite = false;
  crack.position.set(1.25, 2.2, z0 + 0.002);
  room.add(crack);

  // ---- Sealed doors ----
  function sealedDoor(x, z, ry, title, sub) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = ry;
    room.add(g);
    const dw = 0.95, dh = 2.1;
    box(g, dw + 0.16, dh + 0.08, 0.06, 0, (dh + 0.08) / 2, 0.02, mats.trim);             // frame
    const doorTex = woodTexture('#2a1e14', '#1a120a', false);
    box(g, dw, dh, 0.05, 0, dh / 2, 0.05, lit({ map: doorTex }));
    cyl(g, 0.025, 0.08, 0.36, 1.02, 0.1, mats.brass, 10).rotation.x = Math.PI / 2;       // knob
    // foreclosure band: a steel strap bolted across, with the Ledger's seal
    box(g, dw + 0.3, 0.14, 0.02, 0, 1.15, 0.085, lit({ color: 0x4a4440 }));
    for (const bx of [-0.58, 0.58]) cyl(g, 0.02, 0.03, bx, 1.15, 0.1, mats.iron, 8).rotation.x = Math.PI / 2;
    const seal = label(0.62, 0.42, 512, (c, w, hh) => {
      c.fillStyle = '#d8ccb0'; c.fillRect(0, 0, w, hh);
      c.strokeStyle = '#8a1a10'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, hh - 20);
      c.fillStyle = '#8a1a10'; c.textAlign = 'center';
      c.font = 'bold 44px Georgia, serif'; c.fillText('SEALED', w / 2, 82);
      c.font = 'bold 22px monospace'; c.fillText('BY ORDER OF THE LEDGER', w / 2, 122);
      c.fillStyle = '#1a1410'; c.font = 'bold 30px monospace'; c.fillText(title, w / 2, 190);
      c.font = '20px monospace'; c.fillText(sub, w / 2, 228);
      c.fillStyle = '#8a1a10'; c.font = 'bold 18px monospace'; c.fillText('FORECLOSURE LOCK · DAY 1,791', w / 2, 300);
      c.beginPath(); c.arc(w - 80, hh - 70, 42, 0, Math.PI * 2); c.fillStyle = 'rgba(160,30,20,0.85)'; c.fill();
      c.fillStyle = '#f0d8c0'; c.font = 'bold 22px Georgia'; c.fillText('L·I', w - 80, hh - 62);
    }, { basic: false });
    seal.position.set(0, 1.55, 0.082);
    g.add(seal);
    // red lamp over the door
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xff2a10 });
    cyl(g, 0.05, 0.06, 0, dh + 0.2, 0.06, lampMat, 12).rotation.x = Math.PI / 2;
    box(g, 0.14, 0.14, 0.03, 0, dh + 0.2, 0.02, mats.iron);
    return { group: g, lampMat };
  }
  const yardDoor = sealedDoor(-1.45, z1 - 0.01, Math.PI, 'YARD & LIFT CAGE', 'NO ACCESS TO THE SHAFT');
  const batteryDoor = sealedDoor(x0 + 0.01, 0.95, Math.PI / 2, 'BATTERY ROOM', 'STATION POWER SUSPENDED');

  // ---- Brass plate beside the yard door: half of the cabinet's combination ----
  const plate = label(0.36, 0.22, 512, (c, w, hh) => {
    const grad = c.createLinearGradient(0, 0, w, hh);
    grad.addColorStop(0, '#b8924a'); grad.addColorStop(0.5, '#8a6a30'); grad.addColorStop(1, '#a8823e');
    c.fillStyle = grad; c.fillRect(0, 0, w, hh);
    c.strokeStyle = '#4a3410'; c.lineWidth = 8; c.strokeRect(12, 12, w - 24, hh - 24);
    c.fillStyle = '#2a1c08'; c.textAlign = 'center';
    c.font = 'bold 34px Georgia, serif'; c.fillText('CONCORDAT TELEGRAPH', w / 2, 72);
    c.font = '28px Georgia, serif'; c.fillText('LIFT HEAD RELAY HOUSE', w / 2, 120);
    c.font = 'bold 46px Georgia, serif'; c.fillText('LINE 2  ·  RELAY 9', w / 2, 196);
    c.font = 'italic 22px Georgia, serif'; c.fillText('serving the Tithe Reclamation Works', w / 2, 244);
    c.fillStyle = '#4a3410'; for (const [px, py] of [[30, 30], [w - 30, 30], [30, hh - 30], [w - 30, hh - 30]]) { c.beginPath(); c.arc(px, py, 8, 0, 7); c.fill(); }
  }, { basic: false });
  plate.position.set(-0.55, 1.5, z1 - 0.012);
  plate.rotation.y = Math.PI;
  room.add(plate);

  // ---- Concordat poster ----
  const poster = label(0.5, 0.7, 512, (c, w, hh) => {
    c.fillStyle = '#c8b890'; c.fillRect(0, 0, w, hh);
    speckle(c, w, hh, 1500, ['#b8a880', '#a89870']);
    c.fillStyle = '#7a1a10'; c.fillRect(0, 0, w, 150);
    c.fillStyle = '#f0e0c0'; c.textAlign = 'center'; c.font = 'bold 64px Impact, sans-serif'; c.fillText('EVERY DEBT', w / 2, 95);
    c.fillStyle = '#1a1410'; c.font = 'bold 82px Impact, sans-serif'; c.fillText('IS REPAID', w / 2, 260);
    // a stylised ledger book
    c.fillStyle = '#2a1c14'; c.fillRect(140, 320, 230, 200); c.fillStyle = '#c8b890'; c.fillRect(150, 330, 100, 180); c.fillRect(262, 330, 100, 180);
    c.strokeStyle = '#2a1c14'; c.lineWidth = 3; for (let y = 350; y < 500; y += 18) { c.beginPath(); c.moveTo(158, y); c.lineTo(242, y); c.moveTo(270, y); c.lineTo(354, y); c.stroke(); }
    c.fillStyle = '#7a1a10'; c.font = 'bold 26px Georgia'; c.fillText('THE CONCORDAT OF CALDER', w / 2, 580);
    c.fillStyle = '#3a2a1c'; c.font = 'italic 22px Georgia'; c.fillText('Your balance is your bond.', w / 2, 630);
    // torn corner
    c.fillStyle = '#4a4238'; c.beginPath(); c.moveTo(w, hh); c.lineTo(w - 90, hh); c.lineTo(w, hh - 70); c.fill();
  }, { basic: false });
  poster.position.set(x1 - 0.01, 1.75, 1.2);
  poster.rotation.y = -Math.PI / 2;
  room.add(poster);

  // ---- A stopped wall clock ----
  const clock = label(0.32, 0.32, 256, (c, w) => {
    c.fillStyle = '#e8dcc0'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 6, 0, 7); c.fill();
    c.strokeStyle = '#2a1c10'; c.lineWidth = 10; c.stroke();
    c.fillStyle = '#1a1410'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 22px Georgia';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; c.fillText(String(i), w / 2 + Math.sin(a) * 96, w / 2 - Math.cos(a) * 96); }
    c.lineCap = 'round'; c.lineWidth = 7; c.beginPath(); c.moveTo(w / 2, w / 2); c.lineTo(w / 2 + 40, w / 2 + 30); c.stroke();
    c.lineWidth = 4; c.beginPath(); c.moveTo(w / 2, w / 2); c.lineTo(w / 2 - 20, w / 2 - 80); c.stroke();
  }, { basic: false });
  clock.position.set(0.9, 2.35, z1 - 0.012);
  clock.rotation.y = Math.PI;
  room.add(clock);

  // ---- Chair (decor) and a coat hook rail ----
  const chair = new THREE.Group();
  chair.position.set(-0.15, 0, -0.65); chair.rotation.y = 0.25;
  room.add(chair);
  const cw = lit({ color: 0x3a2618 });
  box(chair, 0.44, 0.04, 0.42, 0, 0.46, 0, cw);
  for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) box(chair, 0.035, 0.46, 0.035, lx, 0.23, lz, cw);
  box(chair, 0.44, 0.42, 0.03, 0, 0.7, 0.2, cw);
  block(-0.4, -0.9, 0.1, -0.4);

  box(room, 0.7, 0.05, 0.04, -0.45, 1.75, z1 - 0.03, mats.trim);   // coat rail (the lantern hangs here)

  // Overhead lamp (lit only when the LAMP circuit is powered)
  const lampShade = new THREE.Group();
  lampShade.position.set(0, h - 0.6, -0.2);
  room.add(lampShade);
  cyl(lampShade, 0.006, 0.6, 0, 0.3, 0, mats.iron, 6);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 20, 1, true), lit({ color: 0x2a3a2a, side: THREE.DoubleSide }));
  lampShade.add(shade);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0x3a3020 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), bulbMat);
  bulb.position.y = -0.07;
  lampShade.add(bulb);
  const lampLight = new THREE.PointLight(0xffd6a0, 0, 7, 1.5);
  lampLight.position.y = -0.15;
  lampShade.add(lampLight);

  return { room, yardDoor, batteryDoor, lamp: { bulbMat, light: lampLight } };
}
