// Night one: Ledger day 1,797, 20:00 to 06:00.
// Find tonight's code in the records engine, dial it at the relay upstairs, and keep the
// Burned out of the house until dawn. Die, or reach dawn without the code, and the night
// begins again; the records you've read stay read.
import * as THREE from 'three';
import { lit, makeScreen, box, cyl, label } from './util.js';
import { register, makeCarry, makeSnap, makeHinge } from './interact.js';
import { mats, surfaces, block, gates, YARD_DOOR, HALL, UP, KEY, CLOSET, CLOSET_DOOR } from './house.js';
import { buildEngine } from './engine.js';
import { buildRelay } from './relay.js';
import { makeBurned, DOOR_POINT } from './burned.js';
import { NIGHT1_CODE, RECORDS } from './records.js';
import { sfx, noise, tone } from './audio.js';
import { drawPaper } from './reader.js';

export const NIGHT_LENGTH = 480;          // seconds of play from 20:00 to 06:00
const OIL = 300;                          // seconds of light in a full lantern
const TOP = 0.78;                         // desk height

export function buildNight1({ scene, camera, player, speak, onDeath, onDawn, onRelay, setLights }) {
  const S = {
    time: 0, relayed: false, dead: false, over: false, attempts: 1,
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

  // ---- the Ledger's terminal: tonight's order, the hour, the yard door ----
  const term = new THREE.Group();
  term.position.set(0.6, TOP, -0.05); term.rotation.y = -0.35;
  desk.add(term);
  const termBody = lit({ color: 0x2a2620 });
  box(term, 0.36, 0.3, 0.26, 0, 0.17, -0.06, termBody);
  const tscr = makeScreen(0.3, 0.22, 600, 440);
  tscr.mesh.position.set(0, 0.18, 0.071);
  term.add(tscr.mesh);
  const badge = label(0.2, 0.04, 512, (c, w, h) => {
    c.fillStyle = '#9a7a3a'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1c08'; c.font = 'bold 72px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LEDGER  VII', w / 2, h / 2 + 4);
  }, { basic: false });
  badge.position.set(0, 0.035, 0.072); term.add(badge);
  const orderRec = RECORDS.find((r) => r.id === 'ORD-1797');
  register({
    obj: term, hint: 'Ledger terminal: tonight’s order', clickMeshes: [tscr.mesh, badge],
    read: () => ({ pages: [{ heading: 'Ledger VII · day 1,797', typed: true, body: orderRec.body }] }),
  });
  let termKey = '';
  function drawTerm() {
    const c = tscr.ctx, w = 600, h = 440;
    if (!S.power) { c.fillStyle = '#040302'; c.fillRect(0, 0, w, h); tscr.refresh(); return; }
    c.fillStyle = '#120a04'; c.fillRect(0, 0, w, h);
    c.textAlign = 'left'; c.fillStyle = '#ffb040'; c.font = 'bold 24px "Courier New", monospace';
    c.fillText('LEDGER VII · RELAY HOUSE 9', 24, 40);
    c.fillText(`DAY 1,797 · ${clockText()}`, 24, 74);
    c.fillStyle = '#6a4418'; c.fillRect(24, 88, w - 48, 3);
    c.font = '21px "Courier New", monospace'; c.fillStyle = '#ffc060';
    const lines = S.relayed
      ? ['ORDERS RELEASED TO THE WORKS.', '', 'THE LEDGER THANKS YOU,', 'WREN CALLOW.']
      : ['ORDERS HELD PENDING AUTHORISATION.', '', 'CODE: THE ACCOUNT NUMBER OF', 'THE FOREMAN OF WORKS CREW 7.', '', 'DIAL IT AT THE RELAY TERMINAL,', 'HEADFRAME ROOM, BEFORE DAWN.'];
    lines.forEach((l, i) => c.fillText(l, 24, 124 + i * 27));
    const alarm = S.status !== 'QUIET';
    c.fillStyle = alarm ? (Math.floor(S.time * 2) % 2 ? '#ff5a30' : '#a02a10') : '#c88a30';
    c.font = `bold ${alarm ? 22 : 20}px "Courier New", monospace`;
    c.fillText(`YARD DOOR: ${S.status}`, 24, h - 26);
    for (let yy = 0; yy < h; yy += 4) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, yy, w, 2); }
    tscr.refresh();
  }
  function clockText() {
    const m = 20 * 60 + Math.floor(S.time * 600 / NIGHT_LENGTH), hh = Math.floor(m / 60) % 24, mm = m % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  // ---- the last operator's note ----
  const notePages = [
    { heading: 'For whoever has this desk next', body: 'The Ledger puts each night’s order on its terminal. The answer is always somewhere in the records engine. When you have it, take it upstairs to the relay in the headframe room and dial it. The crew below don’t eat until you do.\n\nThe keys are loud. Type what you need and no more.\n\nThe house circuit trips when the engine draws too hard. The breaker box is in the utility closet at the far end of the hall, by the yard door. Take the lantern: you won’t see your hand in there.' },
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
  // The relay upstairs, on the headframe room's east wall
  // ======================================================================
  const relay = buildRelay({
    parent: root, x: UP.x1 - 0.01, y: UP.y, z: 0.9, ry: -Math.PI / 2, mats,
    check: (code) => code === NIGHT1_CODE,
    onFault: (n, code) => { S.faults++; speak?.(n >= 3 ? 'The line is locked. The irregularity is recorded.' : `Authorisation ${code.split('').join(' ')} refused.`); },
    onSent: () => {
      S.relayed = true;
      speak?.('Thank you, Wren Callow.');
      onRelay?.(S);
    },
  });
  block(UP.x1 - 0.32, 0.55, UP.x1, 1.25, 2.5, 3.5);

  // ======================================================================
  // The utility closet off the west end of the hall, and the breaker box inside it
  // ======================================================================
  // the closet door: hinged on its north side, swings into the closet
  const cdW = CLOSET_DOOR.z1 - CLOSET_DOOR.z0;
  const cPivot = new THREE.Group();
  cPivot.position.set(HALL.x0 + 0.03, 0, CLOSET_DOOR.z0);
  root.add(cPivot);
  const cSlab = box(cPivot, 0.04, 2.02, cdW - 0.02, 0, 1.01, cdW / 2, doorWood);
  const cKnob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mats.brass);
  cKnob.position.set(0.04, 1.0, cdW - 0.12); cPivot.add(cKnob);
  const cSign = label(0.3, 0.08, 256, (c, w, h) => { c.fillStyle = '#c8b890'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1410'; c.font = 'bold 30px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('UTILITY', w / 2, h / 2 + 2); }, { basic: false });
  cSign.position.set(0.021, 1.6, cdW / 2); cSign.rotation.y = Math.PI / 2; cPivot.add(cSign);
  const closetIt = makeHinge({ pivot: cPivot, open: -1.6, closedDir: new THREE.Vector3(0, 0, 1), handle: cKnob, hint: 'Utility closet door' });
  closetIt.clickMeshes = [cKnob, cSlab, cSign];
  register(closetIt);
  gates.push({ x0: -2.9, z0: CLOSET_DOOR.z0, x1: -2.1, z1: CLOSET_DOOR.z1, closed: () => Math.abs(closetIt.angle) < 0.9 });

  // the breaker box on the closet's west wall, behind its own cover
  const brk = new THREE.Group();
  brk.position.set(CLOSET.x0 + 0.01, 0, (CLOSET.z0 + CLOSET.z1) / 2 + 0.05); brk.rotation.y = Math.PI / 2;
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
    engine.setPower(S.power); relay.setPower(S.power); setLever(S.power); setLights?.(S.power); drawTerm();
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
    if (!S.power || S.relayed || S.outages >= 2) return;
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
      openCloset: () => { if (Math.abs(closetIt.angle) < 1.2 && closetIt.target === null) { noise(300, 0.3, 0.5, 1); closetIt.target = -1.6; } },
    },
  });
  void _pp; void DOOR_POINT; void KEY; void cyl;

  // ======================================================================
  // Dying, dawn and starting again
  // ======================================================================
  function die() {
    if (S.dead || S.over) return;
    S.dead = true;
    onDeath?.(S);
  }
  function reset() {
    S.time = 0; S.relayed = false; S.dead = false; S.over = false; S.status = 'QUIET'; S.faults = 0; S.doorWasOpen = false;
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
    relay.reset();
    engine.reset();
    applyPower();
  }

  // start of the night
  lanternIt.snapTo(deskSnap);
  barIt.snapTo(barSnap);
  drawTerm();

  let termT = 0;
  return {
    S, parts: { engine, relay, burned, lanternIt, barIt, doorIt, barSnap, hookSnap, deskSnap, L, desk },
    toggleLantern, lanternPos, reset, cutPower, restorePower, breakerIt, closetIt, coverIt,
    update(dt, t) {
      if (S.dead || S.over) return;
      // the clock runs faster once the orders are away: just hold on till dawn
      S.time += dt * (S.relayed ? 4 : 1);
      if (S.time >= NIGHT_LENGTH) { S.over = true; onDawn?.(S); return; }
      burned.update(dt);
      engine.update(dt);
      relay.update(dt);
      // the lantern: flicker, and burn oil while it's lit
      if (L.lit) { L.oil -= dt; if (L.oil <= 0) { L.oil = 0; L.lit = false; noise(900, 0.3, 0.1, 1); } }
      lanternLight.intensity = L.lit ? 2.2 + Math.sin(t * 13) * 0.12 + Math.sin(t * 31) * 0.08 : 0;
      flame.visible = L.lit;
      if ((termT -= dt) <= 0) { termT = 0.5; drawTerm(); }
    },
  };
}
