// The Lift Head relay house: the key room, the hall with its stairs and the utility closet
// under them, and the operator's bedroom upstairs. Also where you can stand and where things can rest.
import * as THREE from 'three';
import { lit, canvasTexture, speckle, box, cyl, label } from './util.js';

// ---------------------------------------------------------------------
// Where you can stand. Floors are rectangles at a height (or a ramp for the stairs);
// you move from one to another only if the step is small, so you can't fall off things.
// ---------------------------------------------------------------------
const PAD = 0.07;   // how close you can stand to a wall: near enough to touch it
const floors = [];
function floor(x0, z0, x1, z1, y, pads = {}) {
  const p = { x0: pads.x0 ?? PAD, x1: pads.x1 ?? PAD, z0: pads.z0 ?? PAD, z1: pads.z1 ?? PAD };
  floors.push({ x0, z0, x1, z1, y, p });
}
const obstacles = [];   // [x0, z0, x1, z1, yMin, yMax]: no standing here at those heights
export function block(x0, z0, x1, z1, yMin = -0.5, yMax = 0.5) { obstacles.push([x0, z0, x1, z1, yMin, yMax]); }
export const gates = [];  // { x0, z0, x1, z1, closed() }: no passing while shut
const yOf = (f, x, z) => (typeof f.y === 'function' ? f.y(x, z) : f.y);

// The floor height you'd be standing on at (x, z), coming from height `from`; null if you can't.
export function standAt(x, z, from = 0) {
  let best = null, bestD = 0.45;
  for (const f of floors) {
    if (x < f.x0 + f.p.x0 || x > f.x1 - f.p.x1 || z < f.z0 + f.p.z0 || z > f.z1 - f.p.z1) continue;
    const y = yOf(f, x, z), d = Math.abs(y - from);
    if (d > bestD) continue;
    let hit = false;
    for (const [a, b, c, e, lo, hi] of obstacles) if (x > a - 0.06 && x < c + 0.06 && z > b - 0.06 && z < e + 0.06 && y >= lo && y < hi) { hit = true; break; }
    if (hit) continue;
    if (gates.some((g) => g.closed() && x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1)) continue;
    best = y; bestD = d;
  }
  return best;
}

// Things you put down rest on furniture or the floor below them.
export const surfaces = [];   // { x0, z0, x1, z1, y }
export function surfaceAt(x, z, from = 10) {
  let y = -Infinity;
  for (const s of surfaces) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.y <= from + 0.05 && s.y > y) y = s.y;
  for (const f of floors) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) { const fy = yOf(f, x, z); if (fy <= from + 0.05 && fy > y) y = fy; }
  return y === -Infinity ? 0 : y;
}

// ---------------------------------------------------------------------
// Layout (metres). Ground floor at y = 0, upstairs at y = 3.
// ---------------------------------------------------------------------
export const KEY = { x0: -2.5, x1: 2.5, z0: -2, z1: 2, h: 2.9 };
export const HALL = { x0: -2.5, x1: 6.5, z0: 2, z1: 4.6, h: 6 };
export const STAIRS = { x0: 1.5, x1: 5.5, z0: 3.6, z1: 4.6, rise: 3 };
export const UP = { x0: 2.5, x1: 6.5, z0: -2, z1: 2, y: 3, h: 2.8 };
export const WIN = { x0: -1.8, x1: 1.8, y0: 1.05, y1: 2.55 };
export const KEY_DOOR = { x0: -1.9, x1: -1.0 };      // key room <-> hall, in the z = 2 wall
export const YARD_DOOR = { x0: -1.8, x1: -0.8 };     // hall <-> yard, in the z = 4.6 wall
export const HALL_WIN = { x0: -0.4, x1: 0.6, y0: 1.0, y1: 2.0 };
export const UP_DOOR = { x0: 5.6, x1: 6.4 };         // landing <-> bedroom, z = 2, y = 3
export const CLOSET = { x0: 3.75, x1: 5.5, z0: 3.6, z1: 4.6 };   // utility closet under the high end of the stairs
export const CLOSET_DOOR = { x0: 4.45, x1: 5.15, h: 1.95 };       // in its north wall, z = 3.6
export const BED = { x0: 2.6, x1: 3.6, z0: -1.95, z1: 0.1 };      // the operator's bed, upstairs
const ramp = (x) => STAIRS.rise * THREE.MathUtils.clamp((x - STAIRS.x0) / (STAIRS.x1 - STAIRS.x0), 0, 1);

floor(KEY.x0, KEY.z0, KEY.x1, KEY.z1, 0);
floor(HALL.x0, HALL.z0, HALL.x1, HALL.z1, 0);
floor(KEY_DOOR.x0, 1.6, KEY_DOOR.x1, 2.4, 0, { x0: 0.05, x1: 0.05, z0: 0, z1: 0 });
// the closet floor sits a hair above the hall's so the under-stairs block (below 5 mm) keeps
// the hall out of it everywhere but its doorway
floor(CLOSET.x0, CLOSET.z0, CLOSET.x1, CLOSET.z1, 0.01, { x0: 0.25, x1: 0.07, z0: 0.07, z1: 0.07 });
floor(CLOSET_DOOR.x0, 3.25, CLOSET_DOOR.x1, 3.95, 0.01, { x0: 0.05, x1: 0.05, z0: 0, z1: 0 });
floor(STAIRS.x0, STAIRS.z0, STAIRS.x1, STAIRS.z1, (x) => ramp(x), { x0: 0, x1: 0, z0: 0.07, z1: 0.07 });
floor(5.5, 2, 6.5, 4.6, 3, { x0: 0 });                                          // landing
floor(UP_DOOR.x0, 1.6, UP_DOOR.x1, 2.4, 3, { x0: 0.05, x1: 0.05, z0: 0, z1: 0 });
floor(UP.x0, UP.z0, UP.x1, UP.z1, 3);
block(1.95, 3.6, 5.5, 4.6, -0.5, 0.005);                // the space under the stairs
block(5.35, 2.0, 5.6, 3.55, 2.5, 3.5);                  // landing rail
block(BED.x0, BED.z0, BED.x1, BED.z1, 2.5, 3.5);        // the bed
block(5.6, -2.0, 6.5, -1.4, 2.5, 3.5);                  // wardrobe

// ---------------------------------------------------------------------
// Materials and textures
// ---------------------------------------------------------------------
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
export function woodMat(base, streak, planks) { return lit({ map: woodTexture(base, streak, planks) }); }

// A wall plane facing +z in its own frame, `len` long and `height` tall, with rectangular
// holes { x0, x1, y0, y1 } measured from its left end and its base. Wood below 1 m.
function holedWall(parent, len, height, holes, x, y, z, ry, { wain = true } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = ry;
  parent.add(g);
  const cuts = [0, len];
  for (const h of holes) cuts.push(h.x0, h.x1);
  const xs = [...new Set(cuts)].sort((a, b) => a - b);
  const WAIN = wain ? 1.0 : 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], b = xs[i + 1], w = b - a;
    if (w < 1e-3) continue;
    // solid spans in this column: [0, height] minus holes covering it
    let spans = [[0, height]];
    for (const h of holes) {
      if (h.x0 >= b || h.x1 <= a) continue;
      spans = spans.flatMap(([s, e]) => (h.y1 <= s || h.y0 >= e) ? [[s, e]] : [[s, Math.max(s, h.y0)], [Math.min(e, h.y1), e]].filter(([p, q]) => q - p > 1e-3));
    }
    for (const [s, e] of spans) {
      // split each span at the dado line
      const parts = WAIN && s < WAIN && e > WAIN ? [[s, WAIN, mats.wain], [WAIN, e, mats.plaster]] : [[s, e, s < WAIN ? mats.wain : mats.plaster]];
      for (const [p, q, m] of parts) {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, q - p), m);
        mesh.position.set(a + w / 2 - len / 2, p + (q - p) / 2, 0);
        g.add(mesh);
      }
    }
  }
  if (WAIN) {
    // dado rail and skirting, broken where a hole reaches the floor
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1], w = b - a;
      if (w < 1e-3) continue;
      const doorHere = holes.some((h) => h.x0 < b && h.x1 > a && h.y0 <= 0.01);
      if (doorHere) continue;
      const winHere = holes.some((h) => h.x0 < b && h.x1 > a && h.y0 < WAIN + 0.03 && h.y1 > WAIN);
      if (!winHere) box(g, w, 0.05, 0.03, a + w / 2 - len / 2, WAIN, 0.015, mats.trim);
      box(g, w, 0.12, 0.02, a + w / 2 - len / 2, 0.06, 0.01, mats.trim);
    }
  }
  return g;
}
function slab(parent, x0, z0, x1, z1, y, mat, up = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(up ? -Math.PI / 2 : Math.PI / 2), mat);
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------------
// Build it
// ---------------------------------------------------------------------
export function buildHouse(scene) {
  const house = new THREE.Group();
  scene.add(house);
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
  mats.black = new THREE.MeshBasicMaterial({ color: 0x020202 });

  // ---------------- key room ----------------
  slab(house, KEY.x0, KEY.z0, KEY.x1, KEY.z1, 0, mats.floor);
  slab(house, KEY.x0, KEY.z0, KEY.x1, KEY.z1, KEY.h, mats.ceiling, false);
  for (const x of [-1.6, 0, 1.6]) box(house, 0.16, 0.18, KEY.z1 - KEY.z0, x, KEY.h - 0.09, 0, mats.trim);
  holedWall(house, 4, KEY.h, [], KEY.x0, 0, 0, Math.PI / 2);                                             // left
  holedWall(house, 4, KEY.h, [], KEY.x1, 0, 0, -Math.PI / 2);                                             // right
  holedWall(house, 5, KEY.h, [{ x0: 0.7, x1: 4.3, y0: WIN.y0, y1: WIN.y1 }], 0, 0, KEY.z0, 0);           // window wall
  // back wall (seen from inside, facing -z): its left end is at x = +2.5
  holedWall(house, 5, KEY.h, [{ x0: KEY.x1 - KEY_DOOR.x1, x1: KEY.x1 - KEY_DOOR.x0, y0: 0, y1: 2.1 }], 0, 0, KEY.z1, Math.PI);
  doorFrame(house, (KEY_DOOR.x0 + KEY_DOOR.x1) / 2, 0, KEY.z1, Math.PI, KEY_DOOR.x1 - KEY_DOOR.x0, 2.1);
  doorFrame(house, (KEY_DOOR.x0 + KEY_DOOR.x1) / 2, 0, KEY.z1, 0, KEY_DOOR.x1 - KEY_DOOR.x0, 2.1);

  // window frame, glass, crack
  const frame = lit({ color: 0x1e1610 });
  const wx = 0, ww = WIN.x1 - WIN.x0, wy = (WIN.y0 + WIN.y1) / 2, wh = WIN.y1 - WIN.y0, z0 = KEY.z0;
  box(house, ww + 0.16, 0.08, 0.14, wx, WIN.y0 - 0.04, z0 + 0.04, frame);
  box(house, ww + 0.3, 0.04, 0.26, wx, WIN.y0, z0 + 0.1, mats.trim);
  box(house, ww + 0.16, 0.08, 0.14, wx, WIN.y1 + 0.04, z0 + 0.04, frame);
  for (const x of [WIN.x0 - 0.04, WIN.x1 + 0.04]) box(house, 0.08, wh + 0.16, 0.14, x, wy, z0 + 0.04, frame);
  for (const x of [-0.6, 0.6]) box(house, 0.05, wh, 0.06, x, wy, z0 + 0.01, frame);
  box(house, ww, 0.04, 0.06, wx, WIN.y0 + wh * 0.62, z0 + 0.01, frame);
  house.add(grimeGlass(ww, wh, wx, wy, z0 - 0.005, 0));
  const crack = label(0.6, 0.6, 256, (g) => {
    g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(220,210,200,0.35)'; g.lineWidth = 1.5;
    for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(128, 128); let x = 128, y = 128; const a = k * 0.9 + Math.random() * 0.4; for (let s = 0; s < 6; s++) { x += Math.cos(a + (Math.random() - 0.5) * 0.6) * 22; y += Math.sin(a + (Math.random() - 0.5) * 0.6) * 22; g.lineTo(x, y); } g.stroke(); }
  }, { transparent: true });
  crack.material.depthWrite = false;
  crack.position.set(1.25, 2.2, z0 + 0.002);
  house.add(crack);

  // sealed battery room door (opens on a later night)
  const batteryDoor = sealedDoor(house, KEY.x0 + 0.01, 0.3, Math.PI / 2, 'BATTERY ROOM', 'STATION POWER SUSPENDED');
  // poster and a working clock
  house.add(poster(KEY.x1 - 0.01, 1.75, 1.0, -Math.PI / 2));
  const chair = new THREE.Group();
  chair.position.set(-1.3, 0, -1.2); chair.rotation.y = 0.9;
  house.add(chair);
  const cw = lit({ color: 0x3a2618 });
  box(chair, 0.44, 0.04, 0.42, 0, 0.46, 0, cw);
  for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) box(chair, 0.035, 0.46, 0.035, lx, 0.23, lz, cw);
  box(chair, 0.44, 0.42, 0.03, 0, 0.7, 0.2, cw);
  block(-1.6, -1.5, -1.0, -0.9);

  // ---------------- hall and stairs ----------------
  slab(house, HALL.x0, HALL.z0, HALL.x1, HALL.z1, 0, mats.floor);
  slab(house, HALL.x0, HALL.z0, HALL.x1, HALL.z1, HALL.h, mats.ceiling, false);
  // north wall, hall side (faces +z): its left end is at x = HALL.x0
  holedWall(house, 9, HALL.h, [
    { x0: KEY_DOOR.x0 - HALL.x0, x1: KEY_DOOR.x1 - HALL.x0, y0: 0, y1: 2.1 },
    { x0: UP_DOOR.x0 - HALL.x0, x1: UP_DOOR.x1 - HALL.x0, y0: 3, y1: 5.1 },
  ], (HALL.x0 + HALL.x1) / 2, 0, HALL.z0, 0);
  // south wall (faces -z): left end at x = HALL.x1
  holedWall(house, 9, HALL.h, [
    { x0: HALL.x1 - YARD_DOOR.x1, x1: HALL.x1 - YARD_DOOR.x0, y0: 0, y1: 2.1 },
    { x0: HALL.x1 - HALL_WIN.x1, x1: HALL.x1 - HALL_WIN.x0, y0: HALL_WIN.y0, y1: HALL_WIN.y1 },
  ], (HALL.x0 + HALL.x1) / 2, 0, HALL.z1, Math.PI);
  holedWall(house, 2.6, HALL.h, [], HALL.x0, 0, (HALL.z0 + HALL.z1) / 2, Math.PI / 2);
  // a stores door under the headframe room, locked tonight
  const storesDoor = sealedDoor(house, 4.2, HALL.z0 + 0.01, 0, 'STORES', 'LOCKED TONIGHT', true);
  // stairs: solid steps up along the south wall
  const stepMat = lit({ map: woodTexture('#33241a', '#22170e', false) });
  const N = 16, run = (STAIRS.x1 - STAIRS.x0) / N, rise = STAIRS.rise / N, sd = STAIRS.z1 - STAIRS.z0;
  const zc = (STAIRS.z0 + STAIRS.z1) / 2;
  for (let i = 0; i < N; i++) {
    const top = rise * (i + 1), xc = STAIRS.x0 + run * (i + 0.5);
    // solid at the low end; above the closet, just treads and risers
    if (xc < CLOSET.x0) box(house, run, top, sd, xc, top / 2, zc, stepMat);
    else { box(house, run, 0.05, sd, xc, top - 0.025, zc, stepMat); box(house, 0.03, rise, sd, xc - run / 2 + 0.015, top - rise / 2, zc, stepMat); }
    box(house, run + 0.01, 0.025, sd + 0.02, STAIRS.x0 + run * (i + 0.5), top, (STAIRS.z0 + STAIRS.z1) / 2 - 0.0, mats.trim);
  }
  buildCloset(house, ramp, rise);
  // landing slab and its underside
  box(house, 1.0, 0.15, HALL.z1 - HALL.z0, 6.0, 2.925, (HALL.z0 + HALL.z1) / 2, stepMat);
  slab(house, 5.5, HALL.z0, 6.5, HALL.z1, 3.001, mats.floor);
  // rails: along the open side of the stairs and the landing's edge
  const railMat = lit({ color: 0x2a1c12 });
  const railAt = (x0, y0, x1, y1, z) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const r = box(house, len, 0.05, 0.05, (x0 + x1) / 2, (y0 + y1) / 2 + 0.95, z, railMat);
    r.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    for (let k = 0; k <= Math.round(len / 0.5); k++) {
      const t = k / Math.round(len / 0.5);
      box(house, 0.035, 0.95, 0.035, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 0.475, z, railMat);
    }
  };
  railAt(STAIRS.x0 + 0.3, ramp(STAIRS.x0 + 0.3), STAIRS.x1, STAIRS.rise, STAIRS.z0 + 0.02);
  { const r = box(house, 0.05, 0.05, 1.55, 5.5, 3.95, 2.78, railMat); void r; for (let k = 0; k < 4; k++) box(house, 0.035, 0.95, 0.035, 5.5, 3.475, 2.05 + k * 0.5, railMat); }

  // the hall's frosted window beside the yard door, and the fire glow beyond it
  const hwx = (HALL_WIN.x0 + HALL_WIN.x1) / 2, hwy = (HALL_WIN.y0 + HALL_WIN.y1) / 2;
  const hww = HALL_WIN.x1 - HALL_WIN.x0, hwh = HALL_WIN.y1 - HALL_WIN.y0;
  for (const x of [HALL_WIN.x0 - 0.03, HALL_WIN.x1 + 0.03]) box(house, 0.06, hwh + 0.12, 0.12, x, hwy, HALL.z1 - 0.03, frame);
  for (const y of [HALL_WIN.y0 - 0.03, HALL_WIN.y1 + 0.03]) box(house, hww + 0.12, 0.06, 0.12, hwx, y, HALL.z1 - 0.03, frame);
  box(house, 0.03, hwh, 0.04, hwx, hwy, HALL.z1 - 0.02, frame);
  const frosted = new THREE.Mesh(new THREE.PlaneGeometry(hww, hwh), new THREE.MeshBasicMaterial({ color: 0x8a4a28, transparent: true, opacity: 0.82, side: THREE.DoubleSide, fog: false }));
  frosted.position.set(hwx, hwy, HALL.z1);
  house.add(frosted);
  // outside the yard door: a strip of yard so the opening isn't a void
  slab(house, -3, HALL.z1, 1.5, HALL.z1 + 4, -0.02, lit({ color: 0x1a1410 }));
  const yardGlow = new THREE.PointLight(0xff6a30, 0.0, 6, 1.5);
  yardGlow.position.set(-1.0, 2.2, HALL.z1 + 1.6);
  house.add(yardGlow);
  const yardBack = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshBasicMaterial({ color: 0x2a0e06, fog: false }));
  yardBack.position.set(-0.75, 2, HALL.z1 + 4);
  yardBack.rotation.y = Math.PI;
  house.add(yardBack);

  // ---------------- the operator's bedroom, upstairs ----------------
  const U = UP;
  slab(house, U.x0, U.z0, U.x1, U.z1, U.y, mats.floor);
  slab(house, U.x0, U.z0, U.x1, U.z1, U.y + U.h, mats.ceiling, false);
  holedWall(house, 4, U.h, [], U.x0, U.y, 0, Math.PI / 2);
  holedWall(house, 4, U.h, [], U.x1, U.y, 0, -Math.PI / 2);
  holedWall(house, 4, U.h, [{ x0: 1.2, x1: 3.2, y0: 1.0, y1: 2.1 }], (U.x0 + U.x1) / 2, U.y, U.z0, 0);   // north, with a window
  holedWall(house, 4, U.h, [{ x0: U.x1 - UP_DOOR.x1, x1: U.x1 - UP_DOOR.x0, y0: 0, y1: 2.1 }], (U.x0 + U.x1) / 2, U.y, U.z1, Math.PI);
  doorFrame(house, (UP_DOOR.x0 + UP_DOOR.x1) / 2, U.y, U.z1, Math.PI, UP_DOOR.x1 - UP_DOOR.x0, 2.1);
  doorFrame(house, (UP_DOOR.x0 + UP_DOOR.x1) / 2, U.y, U.z1, 0, UP_DOOR.x1 - UP_DOOR.x0, 2.1);
  // window over the city
  const uwx = U.x0 + 2.2, uwy = U.y + 1.55;
  for (const x of [uwx - 1.03, uwx + 1.03]) box(house, 0.06, 1.2, 0.12, x, uwy, U.z0 + 0.03, frame);
  for (const y of [uwy - 0.58, uwy + 0.58]) box(house, 2.12, 0.06, 0.12, uwx, y, U.z0 + 0.03, frame);
  box(house, 0.04, 1.1, 0.05, uwx, uwy, U.z0 + 0.01, frame);
  house.add(grimeGlass(2.0, 1.1, uwx, uwy, U.z0 - 0.005, 0));
  // thin curtains either side
  const curtain = lit({ color: 0x4a2a20, side: THREE.DoubleSide });
  for (const cx of [uwx - 1.15, uwx + 1.15]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 1.6), curtain); c.position.set(cx, uwy - 0.05, U.z0 + 0.08); house.add(c); }
  // skylight (boarded for now; a way in on a later night)
  box(house, 1.2, 0.02, 0.9, 5.4, U.y + U.h - 0.01, -1.0, lit({ color: 0x0a0c12 }));
  for (let k = 0; k < 3; k++) box(house, 1.3, 0.03, 0.12, 5.4, U.y + U.h - 0.03, -1.3 + k * 0.3, mats.trim);
  const bed = buildBed(house);
  // a rug, a nightstand with a candle stub, a wardrobe, a washstand
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1).rotateX(-Math.PI / 2), lit({ map: canvasTexture(256, 176, (g, w, h) => {
    g.fillStyle = '#4a1a14'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6a3a'; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
    g.strokeStyle = '#2a0e0a'; g.lineWidth = 4; g.strokeRect(30, 30, w - 60, h - 60); speckle(g, w, h, 900, ['#3a120e', '#5a2218']);
  }) }));
  rug.position.set(4.4, U.y + 0.004, -0.4); house.add(rug);
  const nightWood = lit({ color: 0x2e1e14 });
  box(house, 0.4, 0.5, 0.36, 2.75, U.y + 0.25, 0.4, nightWood);
  box(house, 0.44, 0.03, 0.4, 2.75, U.y + 0.515, 0.4, mats.trim);
  cyl(house, 0.035, 0.02, 2.75, U.y + 0.54, 0.4, mats.brass, 12);
  cyl(house, 0.018, 0.06, 2.75, U.y + 0.58, 0.4, lit({ color: 0xd8ccb0 }), 10);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc070 }));
  flame.scale.y = 1.8; flame.position.set(2.75, U.y + 0.625, 0.4); house.add(flame);
  const candle = new THREE.PointLight(0xffa850, 0.9, 4.5, 1.6);
  candle.position.set(2.75, U.y + 0.75, 0.4); house.add(candle);
  box(house, 0.9, 1.9, 0.55, 6.05, U.y + 0.95, -1.7, nightWood);                  // wardrobe
  box(house, 0.02, 1.7, 0.01, 6.05, U.y + 0.95, -1.42, mats.trim);
  for (const hx of [5.98, 6.12]) cyl(house, 0.012, 0.06, hx, U.y + 1.0, -1.4, mats.brass, 8).rotation.x = Math.PI / 2;
  box(house, 0.6, 0.8, 0.4, 6.25, U.y + 0.4, 0.9, nightWood);                    // washstand
  cyl(house, 0.17, 0.08, 6.25, U.y + 0.84, 0.9, lit({ color: 0xc8c0b0 }), 16, 0.12);
  surfaces.push({ x0: 5.95, z0: 0.7, x1: 6.5, z1: 1.1, y: U.y + 0.8 }, { x0: 2.55, z0: 0.22, x1: 2.95, z1: 0.58, y: U.y + 0.53 });
  block(5.95, 0.7, 6.5, 1.1, 2.5, 3.5); block(2.55, 0.22, 2.95, 0.58, 2.5, 3.5);

  return { house, batteryDoor, storesDoor, yardGlow, frosted, bed, candle };
}

// ---------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------
// The utility closet under the stairs: a sloping ceiling (the stairs' underside), plastered
// walls, a low doorway on the hall side. The door and the breaker box are night props.
function buildCloset(house, ramp, rise) {
  const C = CLOSET, D = CLOSET_DOOR;
  const under = (x) => ramp(x) - rise - 0.02;                  // the underside of the treads
  const y0 = under(C.x0), y1 = Math.min(under(C.x1), 2.84);
  // north wall, both faces: a shape with the doorway cut out of it
  const shape = new THREE.Shape([new THREE.Vector2(C.x0, 0), new THREE.Vector2(C.x1, 0), new THREE.Vector2(C.x1, y1), new THREE.Vector2(C.x0, y0)]);
  shape.holes.push(new THREE.Path([new THREE.Vector2(D.x0, 0), new THREE.Vector2(D.x0, D.h), new THREE.Vector2(D.x1, D.h), new THREE.Vector2(D.x1, 0)]));
  const geo = new THREE.ShapeGeometry(shape);
  const inner = new THREE.Mesh(geo, mats.plaster); inner.position.z = C.z0 + 0.005; house.add(inner);               // faces +z (inside)
  const outer = new THREE.Mesh(geo, mats.wain); outer.rotation.y = Math.PI; outer.scale.x = -1; outer.position.z = C.z0 - 0.005; house.add(outer);  // faces -z (hall)
  // trim along the stairs' edge, and around the doorway
  const edge = box(house, Math.hypot(C.x1 - C.x0, y1 - y0) + 0.04, 0.05, 0.04, (C.x0 + C.x1) / 2, (y0 + y1) / 2, C.z0 - 0.02, mats.trim);
  edge.rotation.z = Math.atan2(y1 - y0, C.x1 - C.x0);
  doorFrame(house, (D.x0 + D.x1) / 2, 0, C.z0, Math.PI, D.x1 - D.x0, D.h);
  doorFrame(house, (D.x0 + D.x1) / 2, 0, C.z0, 0, D.x1 - D.x0, D.h);
  // west end (inside face) and east end (both faces: the hall side is under the landing)
  const west = new THREE.Mesh(new THREE.PlaneGeometry(C.z1 - C.z0, y0), mats.plaster);
  west.position.set(C.x0 + 0.005, y0 / 2, (C.z0 + C.z1) / 2); west.rotation.y = Math.PI / 2; house.add(west);
  const eastH = 2.85;
  const eastIn = new THREE.Mesh(new THREE.PlaneGeometry(C.z1 - C.z0, eastH), mats.plaster);
  eastIn.position.set(C.x1 - 0.005, eastH / 2, (C.z0 + C.z1) / 2); eastIn.rotation.y = -Math.PI / 2; house.add(eastIn);
  const eastOut = new THREE.Mesh(new THREE.PlaneGeometry(C.z1 - C.z0, eastH), mats.wain);
  eastOut.position.set(C.x1 + 0.005, eastH / 2, (C.z0 + C.z1) / 2); eastOut.rotation.y = Math.PI / 2; house.add(eastOut);
  // the sloping ceiling
  const ceil = new THREE.BufferGeometry();
  ceil.setAttribute('position', new THREE.Float32BufferAttribute([C.x0, y0, C.z0, C.x1, y1, C.z0, C.x1, y1, C.z1, C.x0, y0, C.z0, C.x1, y1, C.z1, C.x0, y0, C.z1], 3));
  ceil.computeVertexNormals();
  house.add(new THREE.Mesh(ceil, lit({ color: 0x2a1c12, side: THREE.DoubleSide })));
  // junk: a shelf, a bucket, a broom
  const shelfWood = lit({ color: 0x2e2016 });
  box(house, 0.5, 0.03, 0.28, C.x0 + 0.45, 1.25, C.z1 - 0.16, shelfWood);
  for (let k = 0; k < 3; k++) box(house, 0.11, 0.15, 0.11, C.x0 + 0.28 + k * 0.15, 1.34, C.z1 - 0.16, lit({ color: [0x4a3a28, 0x3a3a36, 0x5a2a18][k] }));
  cyl(house, 0.13, 0.28, C.x0 + 0.35, 0.14, C.z1 - 0.25, mats.iron, 14, 0.11);
  const broom = box(house, 0.03, 1.3, 0.03, C.x0 + 0.85, 0.65, C.z1 - 0.1, shelfWood); broom.rotation.z = 0.2;
}

// The bed: frame, mattress, a pillow and a rumpled blanket.
function buildBed(house) {
  const B = BED, y = UP.y, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, w = B.x1 - B.x0, l = B.z1 - B.z0;
  const g = new THREE.Group(); house.add(g);
  const frameMat = lit({ color: 0x2a1a10 });
  box(g, w, 0.25, l, cx, y + 0.2, cz, frameMat);
  box(g, w + 0.04, 0.85, 0.06, cx, y + 0.425, B.z0 + 0.03, frameMat);            // headboard
  box(g, w + 0.04, 0.45, 0.06, cx, y + 0.225, B.z1 - 0.03, frameMat);            // footboard
  box(g, w - 0.06, 0.16, l - 0.14, cx, y + 0.4, cz, lit({ color: 0xc8bca0 }));    // mattress
  box(g, w - 0.3, 0.1, 0.32, cx, y + 0.53, B.z0 + 0.26, lit({ color: 0xe0d8c8 })); // pillow
  const blanket = box(g, w - 0.02, 0.05, l * 0.62, cx, y + 0.5, cz + l * 0.16, lit({ color: 0x3a3a52 }));
  blanket.rotation.z = 0.02;
  box(g, w * 0.5, 0.06, 0.2, cx + 0.1, y + 0.53, cz - 0.05, lit({ color: 0x3a3a52 })).rotation.y = 0.3;
  return g;
}
function doorFrame(parent, x, y, z, ry, w, h) {
  const g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = ry;
  parent.add(g);
  box(g, 0.08, h + 0.06, 0.06, -w / 2 - 0.04, (h + 0.06) / 2, 0.03, mats.trim);
  box(g, 0.08, h + 0.06, 0.06, w / 2 + 0.04, (h + 0.06) / 2, 0.03, mats.trim);
  box(g, w + 0.16, 0.08, 0.06, 0, h + 0.04, 0.03, mats.trim);
  return g;
}

function grimeGlass(w, h, x, y, z, ry) {
  const grime = canvasTexture(512, 256, (g, cw, ch) => {
    g.clearRect(0, 0, cw, ch);
    for (let i = 0; i < 40; i++) {
      const px = Math.random() * cw, py = Math.random() * ch, r = 20 + Math.random() * 80;
      const grad = g.createRadialGradient(px, py, 0, px, py, r);
      grad.addColorStop(0, 'rgba(60,45,35,0.22)'); grad.addColorStop(1, 'rgba(60,45,35,0)');
      g.fillStyle = grad; g.fillRect(px - r, py - r, r * 2, r * 2);
    }
    const grad = g.createLinearGradient(0, ch, 0, ch * 0.6);
    grad.addColorStop(0, 'rgba(40,30,22,0.45)'); grad.addColorStop(1, 'rgba(40,30,22,0)');
    g.fillStyle = grad; g.fillRect(0, 0, cw, ch);
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: grime, transparent: true, depthWrite: false, fog: false }));
  glass.position.set(x, y, z); glass.rotation.y = ry;
  return glass;
}

function sealedDoor(parent, x, z, ry, title, sub, plain = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z); g.rotation.y = ry;
  parent.add(g);
  const dw = 0.95, dh = 2.1;
  box(g, dw + 0.16, dh + 0.08, 0.06, 0, (dh + 0.08) / 2, 0.02, mats.trim);
  box(g, dw, dh, 0.05, 0, dh / 2, 0.05, woodMat('#2a1e14', '#1a120a', false));
  cyl(g, 0.025, 0.08, 0.36, 1.02, 0.1, mats.brass, 10).rotation.x = Math.PI / 2;
  if (!plain) {
    box(g, dw + 0.3, 0.14, 0.02, 0, 1.15, 0.085, lit({ color: 0x4a4440 }));
    for (const bx of [-0.58, 0.58]) cyl(g, 0.02, 0.03, bx, 1.15, 0.1, mats.iron, 8).rotation.x = Math.PI / 2;
  }
  const seal = label(0.62, 0.42, 512, (c, w, hh) => {
    c.fillStyle = '#d8ccb0'; c.fillRect(0, 0, w, hh);
    c.strokeStyle = '#8a1a10'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, hh - 20);
    c.fillStyle = '#8a1a10'; c.textAlign = 'center';
    c.font = 'bold 44px Georgia, serif'; c.fillText(plain ? 'LOCKED' : 'SEALED', w / 2, 82);
    c.font = 'bold 22px monospace'; c.fillText(plain ? 'KEY HELD BY THE OPERATOR' : 'BY ORDER OF THE LEDGER', w / 2, 122);
    c.fillStyle = '#1a1410'; c.font = 'bold 30px monospace'; c.fillText(title, w / 2, 190);
    c.font = '20px monospace'; c.fillText(sub, w / 2, 228);
    if (!plain) {
      c.fillStyle = '#8a1a10'; c.font = 'bold 18px monospace'; c.fillText('FORECLOSURE LOCK · DAY 1,791', w / 2, 300);
      c.beginPath(); c.arc(w - 80, hh - 70, 42, 0, Math.PI * 2); c.fillStyle = 'rgba(160,30,20,0.85)'; c.fill();
      c.fillStyle = '#f0d8c0'; c.font = 'bold 22px Georgia'; c.fillText('L·I', w - 80, hh - 62);
    }
  }, { basic: false });
  seal.position.set(0, 1.55, 0.082);
  g.add(seal);
  return g;
}

function poster(x, y, z, ry) {
  const m = label(0.5, 0.7, 512, (c, w, hh) => {
    c.fillStyle = '#c8b890'; c.fillRect(0, 0, w, hh);
    speckle(c, w, hh, 1500, ['#b8a880', '#a89870']);
    c.fillStyle = '#7a1a10'; c.fillRect(0, 0, w, 150);
    c.fillStyle = '#f0e0c0'; c.textAlign = 'center'; c.font = 'bold 64px Impact, sans-serif'; c.fillText('YOUR MARKS', w / 2, 95);
    c.fillStyle = '#1a1410'; c.font = 'bold 74px Impact, sans-serif'; c.fillText('ARE YOUR', w / 2, 250);
    c.fillText('ACCOUNT', w / 2, 330);
    // a forearm with its tattooed number
    c.fillStyle = '#c89a7a'; c.beginPath(); c.moveTo(90, 520); c.quadraticCurveTo(250, 380, 430, 400); c.lineTo(440, 470); c.quadraticCurveTo(260, 470, 120, 580); c.fill();
    c.fillStyle = '#1a2a3a'; c.font = 'bold 36px monospace'; c.save(); c.translate(250, 455); c.rotate(-0.28); c.fillText('2 2 6 3 1', 0, 0); c.restore();
    c.fillStyle = '#7a1a10'; c.font = 'bold 24px Georgia'; c.fillText('Show them at every gate.', w / 2, 630);
    c.fillStyle = '#3a2a1c'; c.font = 'italic 20px Georgia'; c.fillText('The Concordat of Calder', w / 2, 670);
  }, { basic: false });
  m.position.set(x, y, z); m.rotation.y = ry;
  return m;
}
