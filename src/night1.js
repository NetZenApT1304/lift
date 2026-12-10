// Night one: Ledger day 1,797, 20:00 to 06:00.
// Find tonight's code in the records engine, key it into the relay monitor beside it, keep
// the Burned out of the house, then go up to bed: the night ends when you sleep. Die, or
// let dawn come before you're asleep, and the night begins again; records you've read stay read.
import * as THREE from 'three';
import { lit, makeScreen, box, cyl, label } from './util.js';
import { register, makeCarry, makeSnap, makeHinge } from './interact.js';
import { mats, surfaces, block, gates, YARD_DOOR, HALL, KEY, CLOSET, CLOSET_DOOR } from './house.js';
import { buildEngine } from './engine.js';
import { buildRelay } from './relay.js';
import { makeBurned, DOOR_POINT } from './burned.js';
import { NIGHT1_ORDERS, RECORDS } from './records.js';
import { sfx, noise, tone } from './audio.js';
import { drawPaper } from './reader.js';
import { buildWatchers } from './watchers.js';
import { decalTextures, decal } from './dressing.js';

export const NIGHT_LENGTH = 720;          // seconds of play from 20:00 to 06:00: four orders take time
const OIL = 300;                          // seconds of light in a full lantern
const TOP = 0.78;                         // desk height

export function buildNight1({ scene, camera, player, bed, dressing, speak, onDeath, onDawn, onRelay, onSleep, notice, setLights }) {
  const S = {
    time: 0, sent: 0, totalRecords: RECORDS.length, relayed: false, slept: false, dead: false, over: false, attempts: 1,
    found: new Set(),                     // records read: these survive a restart
    status: 'QUIET', faults: 0,
    power: true, keys: 0, nextCut: 0, outages: 0,
  };
  const root = new THREE.Group();
  scene.add(root);
  const wood = lit({ color: 0x3a2618 });
  const woodDark = lit({ color: 0x24170e });

  // ======================================================================
  // The desk under the key room window
  // ======================================================================
  const desk = new THREE.Group();
  desk.position.set(0, 0, -1.45);
  root.add(desk);
  box(desk, 1.7, 0.05, 0.62, 0, TOP - 0.025, 0, wood);
  for (const x of [-0.82, 0.82]) box(desk, 0.05, TOP - 0.05, 0.58, x, (TOP - 0.05) / 2, 0, woodDark);
  box(desk, 1.6, 0.5, 0.03, 0, 0.45, -0.28, woodDark);
  surfaces.push({ x0: -0.85, z0: -1.76, x1: 0.85, z1: -1.14, y: TOP });
  block(-0.85, -1.76, 0.85, -1.14);

  const engine = buildEngine({
    parent: desk, x: -0.05, y: TOP, z: 0.02, mats, found: S.found,
    onKey: () => { burned.noise(0.6); keyPressed(); },
  });

  // ---- the relay monitor: the second screen, with tonight's order, the hour and the yard door ----
  const orderRec = RECORDS.find((r) => r.id === 'ORD-1797');
  const relay = buildRelay({
    parent: desk, x: 0.6, y: TOP, z: 0.04, ry: -0.3, mats,
    orders: NIGHT1_ORDERS,
    info: () => ({ clock: clockText(), status: S.status, flash: Math.floor(S.time * 2) % 2 === 1 }),
    onOrder: (n, of) => { S.sent = n; speak?.(`Order ${n} released. ${of - n} remain.`); notice?.(`Order ${n} of ${of} released. ${of - n} to go.`); },
    onKey: () => { burned.noise(0.6); keyPressed(); },
    onFault: (n, code) => { S.faults++; speak?.(n >= 3 ? 'The line is locked. The irregularity is recorded.' : `Authorisation ${code.split('').join(' ')} refused.`); },
    onSent: () => {
      S.sent = NIGHT1_ORDERS.length; S.relayed = true;
      speak?.('Thank you, Wren Callow. Get some sleep.');
      onRelay?.(S);
    },
  });
  register({
    obj: relay.group, hint: 'Relay monitor: tonight’s orders', clickMeshes: [relay.screen, relay.badge],
    read: () => ({ pages: [{ heading: 'Ledger VII · day 1,797', typed: true, body: orderRec.body }] }),
  });
  const drawTerm = () => relay.draw();
  function clockText() {
    const m = 20 * 60 + Math.floor(S.time * 600 / NIGHT_LENGTH), hh = Math.floor(m / 60) % 24, mm = m % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  // ---- a wind-up desk clock: it keeps going when the power doesn't ----
  const clock = new THREE.Group();
  clock.position.set(-0.6, TOP, -0.17); clock.rotation.y = 0.35;
  desk.add(clock);
  const clockWood = lit({ color: 0x3a2214 });
  box(clock, 0.2, 0.025, 0.09, 0, 0.0125, 0, clockWood);                           // plinth
  const caseM = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 28), clockWood);
  caseM.rotation.x = Math.PI / 2; caseM.position.set(0, 0.11, 0); clock.add(caseM);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.007, 8, 28), mats.brass);
  bezel.position.set(0, 0.11, 0.031); clock.add(bezel);
  const dial = label(0.15, 0.15, 256, (c, w, h) => {
    c.fillStyle = '#e8dcc0'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1a1006'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 26px Georgia';
    for (let k = 1; k <= 12; k++) { const a = k * Math.PI / 6; c.fillText(String(k), w / 2 + Math.sin(a) * w * 0.36, h / 2 - Math.cos(a) * h * 0.36); }
    for (let k = 0; k < 60; k++) { const a = k * Math.PI / 30, r0 = k % 5 ? 0.45 : 0.43; c.fillRect(w / 2 + Math.sin(a) * w * r0 - 1, h / 2 - Math.cos(a) * h * r0 - 1, 2, 2); }
    c.font = 'italic 13px Georgia'; c.fillText('Concordat', w / 2, h * 0.66);
  }, { basic: false, transparent: true });
  dial.position.set(0, 0.11, 0.0305); clock.add(dial);
  const handMat = lit({ color: 0x141008 });
  const mkHand = (len, wid, z) => { const g = new THREE.Group(); g.position.set(0, 0.11, z); clock.add(g); box(g, wid, len, 0.002, 0, len / 2 - 0.008, 0, handMat); return g; };
  const hourHand = mkHand(0.04, 0.006, 0.033), minHand = mkHand(0.062, 0.004, 0.035);
  for (const fx of [-0.06, 0.06]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mats.brass); f.position.set(fx, 0.2, 0); clock.add(f); }   // bells
  surfaces.push({ x0: -0.72, z0: -1.68, x1: -0.48, z1: -1.56, y: TOP + 0.03 });
  register({ obj: clock, clickMeshes: [caseM, dial], get hint() { return `Desk clock: ${clockText()}`; } });
  function updateClock() {
    const m = 20 * 60 + S.time * 600 / NIGHT_LENGTH;
    minHand.rotation.z = -((m % 60) / 60) * Math.PI * 2;
    hourHand.rotation.z = -(((m / 60) % 12) / 12) * Math.PI * 2;
  }
  updateClock();

  // ---- the last operator's note ----
  const notePages = [
    { heading: 'For whoever has this desk next', body: 'The Ledger puts each night’s orders on the relay monitor, the second screen on the desk, one at a time. Some nights it’s one, some nights four. Each wants a code, and the answer is always somewhere in the records engine, usually in two records, not one. Key each code into the relay and send it. The crew below don’t eat until you do. Then go up to bed: the Ledger wants its operator fit, and it counts the hours you sleep.\n\nThe keys are loud. Type what you need and no more.\n\nThe house circuit trips when the engine draws too hard. The breaker box is in the utility closet under the stairs. Take the lantern: you won’t see your hand in there.' },
    { heading: 'After dark', body: 'They come to the yard door. You’ll hear them scratching first, and the Ledger will tell you.\n\nKeep the bar across the door. They’ll work at it; if it starts to lift, take it off and drop it home again.\n\nThey won’t stand near a light. Hang the lantern on the hook by the hall window when they come and they’ll go. The oil won’t last all night, so put it out when they’re gone.\n\nIf one gets in, hold the light up to it.', sign: '— H. Orrin' },
  ];
  const note = makeScreen(0.17, 0.22, 300, 390, { basic: false });
  note.mesh.geometry.rotateX(-Math.PI / 2);
  note.mesh.position.set(-0.4, TOP + 0.003, 0.08); note.mesh.rotation.y = 0.25;
  { const off = document.createElement('canvas'); off.width = 1200; off.height = 1560; drawPaper(off.getContext('2d'), notePages[0]); note.ctx.drawImage(off, 0, 0, 300, 390); note.refresh(); }
  desk.add(note.mesh);
  register({ obj: note.mesh, hint: 'A note from the last operator', clickMeshes: [note.mesh], read: () => ({ pages: notePages }) });

  // ======================================================================
  // The lantern: light it, carry it, hang it by the hall window
  // ======================================================================
  const iron = mats.iron;
  const lantern = new THREE.Group();
  const lanternLight = new THREE.PointLight(0xffa850, 0, 6, 1.5);
  lanternLight.position.y = 0.12;
  lantern.add(lanternLight);
  box(lantern, 0.12, 0.02, 0.12, 0, 0.01, 0, iron);
  box(lantern, 0.12, 0.02, 0.12, 0, 0.2, 0, iron);
  for (const [lx, lz] of [[-0.055, -0.055], [0.055, -0.055], [-0.055, 0.055], [0.055, 0.055]]) box(lantern, 0.01, 0.18, 0.01, lx, 0.11, lz, iron);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc070 }));
  flame.scale.y = 1.6; flame.position.y = 0.1; flame.visible = false;
  lantern.add(flame);
  const glassM = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
  glassM.position.y = 0.11; lantern.add(glassM);
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.004, 6, 16, Math.PI), iron);
  bail.position.y = 0.21; lantern.add(bail);
  const L = { lit: false, oil: OIL };

  const deskSpot = new THREE.Object3D(); deskSpot.position.set(-0.68, TOP, 0.12); desk.add(deskSpot);
  const deskSnapMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.2), new THREE.MeshBasicMaterial({ visible: false }));
  deskSnapMesh.position.set(-0.68, TOP + 0.03, 0.12); desk.add(deskSnapMesh);
  const hookSpot = new THREE.Object3D(); hookSpot.position.set(0.95, 1.42, HALL.z1 - 0.1); root.add(hookSpot);
  box(root, 0.02, 0.12, 0.08, 0.95, 1.7, HALL.z1 - 0.05, iron);
  box(root, 0.02, 0.02, 0.06, 0.95, 1.64, HALL.z1 - 0.1, iron);
  const hookMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.12), new THREE.MeshBasicMaterial({ visible: false }));
  hookMesh.position.set(0.95, 1.55, HALL.z1 - 0.1); root.add(hookMesh);
  const hookLabel = label(0.18, 0.06, 256, (c, w, h) => { c.fillStyle = '#c8b890'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1a10'; c.font = 'bold 26px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LAMP HERE', w / 2, h / 2 + 2); }, { basic: false });
  hookLabel.position.set(0.95, 1.86, HALL.z1 - 0.01); hookLabel.rotation.y = Math.PI; root.add(hookLabel);

  const isLantern = (it) => it === lanternIt;
  const deskSnap = makeSnap({ anchor: deskSpot, accepts: isLantern, clickMeshes: [deskSnapMesh], hint: 'lantern’s place on the desk', radius: 0.25 });
  const hookSnap = makeSnap({ anchor: hookSpot, accepts: isLantern, clickMeshes: [hookMesh], hint: 'hook by the hall window', radius: 0.25 });
  const lanternIt = register(makeCarry({
    obj: lantern, hint: 'Lantern', restHeight: 0,
    snapsFor: () => [deskSnap, hookSnap],
    deskPose: { pos: new THREE.Vector3(-0.3, -0.12, 0.02) },
    trigger: () => toggleLantern(),
  }));
  Object.defineProperty(lanternIt, 'hint', {
    get: () => `Lantern (${L.oil <= 0 ? 'out of oil' : L.lit ? `lit · oil ${Math.round(L.oil / OIL * 100)}%` : `out · oil ${Math.round(L.oil / OIL * 100)}%`})`,
    set: () => {},
  });
  function toggleLantern() {
    if (!L.lit && L.oil <= 0) { sfx.buzz(); return; }
    L.lit = !L.lit;
    if (L.lit) { noise(4000, 0.08, 0.2, 2, 'highpass'); noise(600, 0.4, 0.12, 0.8); } else noise(900, 0.2, 0.1, 1);
  }
  const _lp = new THREE.Vector3();
  function lanternPos(out = _lp) { lantern.getWorldPosition(out); out.y += 0.1; return out; }
  function lightNear(p, r) { return L.lit && lanternPos().distanceTo(p) < r; }

  // ======================================================================
  // The yard door and its drop bar
  // ======================================================================
  const doorW = YARD_DOOR.x1 - YARD_DOOR.x0;
  const pivot = new THREE.Group();
  pivot.position.set(YARD_DOOR.x0, 0, HALL.z1 - 0.03);
  root.add(pivot);
  const doorWood = lit({ color: 0x2e2016 });
  const slab = box(pivot, doorW - 0.02, 2.08, 0.05, doorW / 2, 1.04, 0, doorWood);
  for (const yy of [0.35, 1.04, 1.75]) box(pivot, doorW - 0.08, 0.1, 0.02, doorW / 2, yy, -0.035, woodDark);
  const handle = new THREE.Group(); handle.position.set(doorW - 0.13, 1.0, -0.06); pivot.add(handle);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), mats.brass); handle.add(knob);
  const doorIt = makeHinge({
    pivot, open: 1.55, closedDir: new THREE.Vector3(1, 0, 0), handle,
    hint: 'Yard door', lockedHint: 'Yard door (barred)',
    canGrab: () => !barSnap.occupant,
    onChange: (a) => { if (a > 0.3) S.doorWasOpen = true; },
  });
  // claw marks on the inside face: something has been in, and wanted out again
  decal(pivot, decalTextures().scratch, 0.7, 0.7, doorW / 2 + 0.05, 1.25, -0.03, Math.PI, 0, 0.75);
  decal(pivot, decalTextures().scratch, 0.5, 0.5, doorW / 2 - 0.15, 0.55, -0.03, Math.PI, 0, 0.6);
  doorIt.clickMeshes = [knob, slab];
  register(doorIt);

  // brackets either side of the door, and the bar that drops into them
  const barY = 1.1, barZ = HALL.z1 - 0.12, barX = (YARD_DOOR.x0 + YARD_DOOR.x1) / 2;
  for (const bx of [YARD_DOOR.x0 - 0.13, YARD_DOOR.x1 + 0.13]) {
    box(root, 0.06, 0.14, 0.1, bx, barY - 0.02, HALL.z1 - 0.06, iron);
    box(root, 0.06, 0.06, 0.02, bx, barY + 0.03, barZ - 0.05, iron);
  }
  const barSpot = new THREE.Object3D(); barSpot.position.set(barX, barY, barZ); root.add(barSpot);
  const barSnapMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.25, 0.15), new THREE.MeshBasicMaterial({ visible: false }));
  barSnapMesh.position.copy(barSpot.position); root.add(barSnapMesh);
  const bar = new THREE.Group();
  box(bar, 1.36, 0.09, 0.06, 0, 0, 0, lit({ color: 0x4a3420 }));
  for (const bx of [-0.4, 0.4]) box(bar, 0.04, 0.1, 0.07, bx, 0, 0, iron);
  const barSnap = makeSnap({
    anchor: barSpot, accepts: (it) => it === barIt && Math.abs(doorIt.angle) < 0.08,
    clickMeshes: [barSnapMesh], hint: 'brackets across the door', radius: 0.3,
    onSnap: () => { sfx.clunk(); burned.pry = 0; setPry(0); },
  });
  const barIt = register(makeCarry({
    obj: bar, hint: 'Drop bar', restHeight: 0.045, snapsFor: () => [barSnap],
    deskPose: { pos: new THREE.Vector3(0.05, -0.25, -0.15), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.5, 0)) },
  }));
  function setPry(p) { if (barIt.placed) { bar.position.y = p * 0.08 + (p > 0 ? (Math.random() - 0.5) * 0.006 : 0); bar.rotation.z = p * 0.05; } }

  // ======================================================================
  // The utility closet under the stairs, and the breaker box inside it
  // ======================================================================
  // the closet door: hinged at its west edge, swings out into the hall
  const cdW = CLOSET_DOOR.x1 - CLOSET_DOOR.x0;
  const cPivot = new THREE.Group();
  cPivot.position.set(CLOSET_DOOR.x0, 0, CLOSET.z0 - 0.03);
  root.add(cPivot);
  const cSlab = box(cPivot, cdW - 0.02, CLOSET_DOOR.h - 0.02, 0.04, cdW / 2, CLOSET_DOOR.h / 2, 0, doorWood);
  const cKnob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mats.brass);
  cKnob.position.set(cdW - 0.1, 0.95, -0.04); cPivot.add(cKnob);
  const cSign = label(0.3, 0.08, 256, (c, w, h) => { c.fillStyle = '#c8b890'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1410'; c.font = 'bold 30px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('UTILITY', w / 2, h / 2 + 2); }, { basic: false });
  cSign.position.set(cdW / 2, 1.55, -0.021); cSign.rotation.y = Math.PI; cPivot.add(cSign);
  const closetIt = makeHinge({ pivot: cPivot, open: 1.6, closedDir: new THREE.Vector3(1, 0, 0), handle: cKnob, hint: 'Utility closet door' });
  closetIt.clickMeshes = [cKnob, cSlab, cSign];
  register(closetIt);
  gates.push({ x0: CLOSET_DOOR.x0, z0: 3.4, x1: CLOSET_DOOR.x1, z1: 3.9, closed: () => Math.abs(closetIt.angle) < 0.9 });

  // the breaker box on the closet's west wall, behind its own cover
  const brk = new THREE.Group();
  brk.position.set(CLOSET.x1 - 0.01, 0, (CLOSET.z0 + CLOSET.z1) / 2); brk.rotation.y = -Math.PI / 2;
  root.add(brk);
  const greyMat = lit({ color: 0x3a3a36 });
  const BW = 0.42, BH = 0.56, BD = 0.13, BY = 1.35;
  box(brk, BW, BH, 0.02, 0, BY, 0.01, greyMat);
  for (const sx of [-1, 1]) box(brk, 0.02, BH, BD, sx * (BW / 2 - 0.01), BY, BD / 2, greyMat);
  for (const sy of [-1, 1]) box(brk, BW, 0.02, BD, 0, BY + sy * (BH / 2 - 0.01), BD / 2, greyMat);
  const brkFace = label(BW - 0.04, BH - 0.04, 512, (c, w, h) => {
    c.fillStyle = '#2a2a26'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c8a860'; c.font = 'bold 36px monospace'; c.textAlign = 'center'; c.fillText('HOUSE CIRCUIT', w / 2, 52);
    c.font = '22px monospace'; c.fillText('ENGINE · LEDGER · RELAY', w / 2, 88);
    c.fillText('UP: ON   DOWN: OFF', w / 2, 150);
    for (let k = 0; k < 4; k++) { c.fillStyle = '#141412'; c.fillRect(56 + k * 104, 500, 64, 120); c.fillStyle = '#8a8a80'; c.fillRect(68 + k * 104, 512, 40, 50); }
    c.fillStyle = '#7a1a10'; c.font = 'bold 28px monospace'; c.fillText('MAIN', w / 2, 470);
  }, { basic: false });
  brkFace.position.set(0, BY, 0.021); brk.add(brkFace);
  const lever = new THREE.Group(); lever.position.set(0, BY + 0.04, 0.035); brk.add(lever);
  box(lever, 0.06, 0.06, 0.03, 0, 0, 0, iron);
  const leverArm = box(lever, 0.03, 0.15, 0.03, 0, 0.075, 0.02, iron);
  const leverKnob = box(lever, 0.08, 0.05, 0.05, 0, 0.15, 0.03, lit({ color: 0x7a1a10, emissive: 0x200402 }));
  const leverPP = new THREE.Object3D(); leverPP.position.set(0, 0.15, 0.04); lever.add(leverPP);
  function setLever(on) { lever.rotation.x = on ? -0.3 : Math.PI + 0.3; }
  setLever(true);
  // the cover: a steel door you swing open towards you
  const cover = new THREE.Group(); cover.position.set(-BW / 2, BY, BD); brk.add(cover);
  const coverPanel = new THREE.Group(); cover.add(coverPanel);
  box(coverPanel, BW, BH, 0.015, BW / 2, 0, 0.008, lit({ color: 0x4a4a44 }));
  const coverSign = label(0.26, 0.1, 256, (c, w, h) => { c.fillStyle = '#d8c020'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1410'; for (let k = -2; k < 12; k++) { c.beginPath(); c.moveTo(k * 24, h); c.lineTo(k * 24 + 12, h); c.lineTo(k * 24 + 12 + h, 0); c.lineTo(k * 24 + h, 0); c.fill(); } c.fillStyle = '#d8c020'; c.fillRect(30, 18, w - 60, h - 36); c.fillStyle = '#1a1410'; c.font = 'bold 30px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DANGER', w / 2, h / 2 + 2); }, { basic: false });
  coverSign.position.set(BW / 2, 0.12, 0.017); coverPanel.add(coverSign);
  const latch = box(coverPanel, 0.03, 0.08, 0.025, BW - 0.04, 0, 0.025, mats.brass);
  const coverIt = makeHinge({ pivot: cover, open: -1.9, closedDir: new THREE.Vector3(1, 0, 0), handle: coverPanel, hint: 'Breaker box: open the cover' });
  coverIt.grabPoint = latch;
  register(coverIt);
  const canSeeBreaker = () => lightNear(brk.localToWorld(new THREE.Vector3(0, BY, 0.3)), 2.0);
  const breakerIt = register({
    obj: lever, clickMeshes: [leverKnob, leverArm], pressPoint: leverPP, pressReach: 0.07,
    get hint() { return S.power ? 'Main breaker (on)' : canSeeBreaker() ? 'Main breaker: tripped. Push it up' : 'Too dark to see the breaker. Bring a light'; },
    press() {
      if (!coverIt.open) return;
      if (S.power) { sfx.click(); return; }
      if (!canSeeBreaker()) { sfx.buzz(); return; }
      restorePower();
    },
    unpress() {},
  });
  function applyPower() {
    engine.setPower(S.power); relay.setPower(S.power); setLever(S.power); setLights?.(S.power);
  }
  function cutPower() {
    if (!S.power) return;
    S.power = false; S.outages++;
    noise(200, 0.5, 0.5, 1); tone(120, 1.2, 0.1, 'sawtooth', 40);
    burned.noise(12);              // the dark brings them sooner
    applyPower();
  }
  function restorePower() {
    S.power = true;
    sfx.clunk(); tone(50, 0.8, 0.08, 'sawtooth', 100);
    S.nextCut = S.keys + 30 + Math.random() * 20;
    applyPower();
  }
  // the engine draws hard: after enough typing, the circuit trips
  function keyPressed() {
    if (!S.power || S.relayed || S.outages >= 3) return;
    S.keys++;
    if (S.keys >= S.nextCut) cutPower();
  }
  S.nextCut = 18 + Math.random() * 12;

  // ======================================================================
  // The Burned
  // ======================================================================
  const _pp = new THREE.Vector3();
  const burned = makeBurned({
    scene,
    ctx: {
      lightNear,
      playerPos: (out) => { camera.getWorldPosition(out); out.y = player.position.y; return out; },
      doorOpen: () => doorIt.angle > 0.25,
      barSeated: () => !!barSnap.occupant,
      setPry,
      dropBar: () => {
        if (!barIt.placed) return;
        barSnap.occupant = null; barIt.placed = null;
        barIt.drop();
        sfx.thud();
      },
      burstDoor: () => { noise(300, 0.4, 0.6, 1); sfx.clunk(); doorIt.target = 1.55; },
      status: (s) => { if (s !== S.status) { S.status = s; drawTerm(); } },
      onCatch: () => die(),
      openCloset: () => { if (Math.abs(closetIt.angle) < 1.2 && closetIt.target === null) { noise(300, 0.3, 0.5, 1); closetIt.target = 1.6; } },
    },
  });
  void _pp; void DOOR_POINT; void KEY; void cyl;

  // ======================================================================
  // The bed upstairs: the night ends when you sleep
  // ======================================================================
  const bedMeshes = []; bed.traverse((o) => { if (o.isMesh) bedMeshes.push(o); });
  const bedIt = register({
    obj: bed, clickMeshes: bedMeshes,
    get hint() { return S.relayed ? 'Bed: go to sleep' : `Bed (${NIGHT1_ORDERS.length - S.sent} orders still held)`; },
    click() {
      if (S.dead || S.over) return;
      if (!S.relayed) { sfx.buzz(); notice?.(`You can’t sleep. ${NIGHT1_ORDERS.length - S.sent} of the ${NIGHT1_ORDERS.length} orders are still held.`); return; }
      S.slept = true; S.over = true;
      noise(500, 1.2, 0.08, 0.6);
      onSleep?.(S);
    },
  });

  // ======================================================================
  // The things that watch you
  // ======================================================================
  function whisper(text, v = 0.4) {
    try { if (!('speechSynthesis' in window)) return; const u = new SpeechSynthesisUtterance(text); u.rate = 0.55; u.pitch = 0.1; u.volume = v; speechSynthesis.speak(u); } catch { /* optional */ }
  }
  const watchers = buildWatchers({ scene, camera, player, dressing, S, lightNear, whisper, onDeath: (cause) => die(cause) });

  // ======================================================================
  // Dying, dawn and starting again
  // ======================================================================
  function die(cause = 'burned') {
    if (S.dead || S.over) return;
    S.dead = true; S.cause = cause;
    onDeath?.(S);
  }
  function reset() {
    S.time = 0; S.sent = 0; S.relayed = false; S.slept = false; S.dead = false; S.over = false; S.status = 'QUIET'; S.faults = 0; S.doorWasOpen = false;
    S.attempts++;
    S.power = true; S.keys = 0; S.outages = 0; S.nextCut = 18 + Math.random() * 12;
    // put everything back where the night started
    for (const h of [lanternIt, barIt]) { if (h.holder) { h.holder.held = null; h.holder = null; } }
    L.lit = false; L.oil = OIL;
    lanternIt.snapTo(deskSnap);
    doorIt.target = null; doorIt.set(0);
    closetIt.target = null; closetIt.set(0); coverIt.target = null; coverIt.set(0);
    barIt.snapTo(barSnap);
    burned.reset();
    watchers.reset();
    relay.reset();
    engine.reset();
    applyPower();
    updateClock();
  }

  // start of the night
  lanternIt.snapTo(deskSnap);
  barIt.snapTo(barSnap);
  drawTerm();

  let termT = 0;
  return {
    S, parts: { watchers, clock, engine, relay, burned, lanternIt, barIt, doorIt, barSnap, hookSnap, deskSnap, L, desk },
    toggleLantern, lanternPos, reset, cutPower, restorePower, breakerIt, closetIt, coverIt, bedIt,
    update(dt, t) {
      if (S.dead || S.over) return;
      S.time += dt;
      if (S.time >= NIGHT_LENGTH) { S.over = true; onDawn?.(S); return; }
      burned.update(dt);
      watchers.update(dt);
      engine.update(dt);
      relay.update(dt);
      // the lantern: flicker, and burn oil while it's lit
      if (L.lit) { L.oil -= dt; if (L.oil <= 0) { L.oil = 0; L.lit = false; noise(900, 0.3, 0.1, 1); } }
      lanternLight.intensity = L.lit ? 2.2 + Math.sin(t * 13) * 0.12 + Math.sin(t * 31) * 0.08 : 0;
      flame.visible = L.lit;
      if ((termT -= dt) <= 0) { termT = 0.5; drawTerm(); }
      updateClock();
    },
  };
}
