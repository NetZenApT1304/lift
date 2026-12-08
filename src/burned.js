// The Burned: survivors of the Long Burn with no marks left to show at a gate.
// They come to the yard door, scratch and whisper, then force it. Light drives them off.
// Inside, one walks the house towards you. If it reaches you, it takes your skin.
import * as THREE from 'three';
import { lit, box, cyl } from './util.js';
import { noise, tone } from './audio.js';
import { standAt } from './house.js';
import { decalTextures } from './dressing.js';

// ---------------------------------------------------------------------
// Where they walk inside: a few points joined up, and how to tell which part of
// the house a position is in.
// ---------------------------------------------------------------------
const NODES = [
  [-1.3, 5.7],   // 0 out in the yard
  [-1.3, 4.15],  // 1 inside the yard door
  [0.5, 3.0],    // 2 middle of the hall
  [-1.45, 2.0],  // 3 key room doorway
  [0.0, 0.2],    // 4 key room
  [1.3, 4.1],    // 5 foot of the stairs
  [5.6, 4.1],    // 6 top of the stairs
  [6.0, 3.0],    // 7 landing
  [6.0, 1.8],    // 8 headframe room doorway
  [5.0, 0.8],    // 9 bedroom
  [4.8, 3.15],   // 10 outside the utility closet, under the stairs
  [4.7, 4.1],    // 11 in the utility closet
];
const EDGES = [[0, 1], [1, 2], [1, 3], [2, 3], [2, 5], [3, 4], [5, 6], [6, 7], [7, 8], [8, 9], [2, 10], [10, 11]];
const NEXT = NODES.map(() => []);
for (const [a, b] of EDGES) { NEXT[a].push(b); NEXT[b].push(a); }
function path(from, to) {
  const prev = new Map([[from, -1]]), q = [from];
  while (q.length) { const n = q.shift(); if (n === to) break; for (const m of NEXT[n]) if (!prev.has(m)) { prev.set(m, n); q.push(m); } }
  const out = []; for (let n = to; n !== -1 && n !== undefined; n = prev.get(n)) out.unshift(n);
  return out;
}
// the node for the part of the house a point is in
export function regionNode(x, y, z) {
  if (x > 3.75 && x < 5.5 && z > 3.6 && y < 0.25) return 11;     // in the closet under the stairs
  if (y > 2.4) return z < 2 ? 9 : (x > 5.45 ? 7 : 6);
  if (x > 1.5 && z > 3.6 && y > 0.25) return x > 3.5 ? 6 : 5;
  if (z < 2) return 4;
  if (z > 4.6) return 0;
  return 2;
}

// ---------------------------------------------------------------------
// The figure
// ---------------------------------------------------------------------
export function buildFigure() {
  const g = new THREE.Group();
  const char = lit({ color: 0x1c130e });
  const raw = lit({ color: 0x3a1a12 });
  const ember = new THREE.MeshBasicMaterial({ color: 0xff5a1a });
  const skin = lit({ color: 0xc89a7a });
  const body = new THREE.Group(); g.add(body);
  box(body, 0.34, 0.2, 0.2, 0, 0.84, 0, char);                    // hips
  const torso = box(body, 0.38, 0.56, 0.22, 0, 1.18, 0.02, char);
  torso.rotation.x = 0.25;                                          // hunched
  box(body, 0.2, 0.3, 0.02, -0.06, 1.16, 0.14, raw).rotation.x = 0.25;
  const head = new THREE.Group(); head.position.set(0, 1.5, 0.14); body.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), char); skull.scale.set(1, 1.15, 1.05); head.add(skull);
  const jaw = box(head, 0.12, 0.05, 0.1, 0, -0.1, 0.03, raw);
  for (const ex of [-0.04, 0.04]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf0e8d0, fog: false })); e.position.set(ex, 0.01, 0.1); head.add(e); }
  // arms: long, reaching
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(0.23 * s, 1.38, 0.08); body.add(sh);
    cyl(sh, 0.045, 0.34, 0, -0.17, 0, char, 8, 0.04);
    const el = new THREE.Group(); el.position.y = -0.34; sh.add(el);
    cyl(el, 0.04, 0.32, 0, -0.16, 0, s < 0 ? skin : char, 8, 0.032);   // the left forearm wears someone's marks
    for (let k = 0; k < 4; k++) box(el, 0.008, 0.08, 0.008, (k - 1.5) * 0.014, -0.36, 0.01, char);
    sh.rotation.x = -0.3; el.rotation.x = -0.18;
    arms.push({ sh, el, s });
  }
  // legs
  const legs = [];
  for (const s of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(0.1 * s, 0.78, 0); body.add(hp);
    cyl(hp, 0.06, 0.42, 0, -0.21, 0, char, 8, 0.05);
    const kn = new THREE.Group(); kn.position.y = -0.42; hp.add(kn);
    cyl(kn, 0.05, 0.38, 0, -0.19, 0, char, 8, 0.04);
    legs.push({ hp, kn, s });
  }
  // embers still glowing in the cracks
  for (let k = 0; k < 14; k++) {
    const e = box(body, 0.012, 0.03 + Math.random() * 0.05, 0.012, (Math.random() - 0.5) * 0.34, 0.75 + Math.random() * 0.75, 0.11 + Math.random() * 0.02, ember);
    e.rotation.z = Math.random() * 3;
  }
  let phase = 0;
  // How far the arms reach forward, 0 (hanging) to 1 (grasping at you). Kept low near
  // walls and glass so the hands don't pass through them; raised only to grab.
  let r = 0.2;
  const F = {
    group: g, head, jaw, reach: 0.2,
    setReach(v) { F.reach = v; r = v; },
    // walking (speed in m/s) or standing and twitching
    animate(dt, speed) {
      r += (F.reach - r) * Math.min(1, dt * 4);
      phase += dt * (speed > 0.05 ? 5.5 : 1.2);
      const sw = speed > 0.05 ? Math.sin(phase) : 0;
      for (const l of legs) { l.hp.rotation.x = sw * 0.5 * l.s; l.kn.rotation.x = Math.max(0, -sw * l.s) * 0.8; }
      for (const a of arms) {
        a.sh.rotation.x = -0.12 - 0.85 * r - sw * (0.1 + 0.15 * r) * a.s + Math.sin(phase * 0.7 + a.s) * 0.06;
        a.el.rotation.x = -0.12 - 0.3 * r;
      }
      body.position.y = Math.abs(sw) * 0.03;
      head.rotation.z = Math.sin(phase * 0.37) * 0.15 + (Math.random() < 0.01 ? (Math.random() - 0.5) * 0.6 : 0);
      jaw.position.y = -0.1 - Math.max(0, Math.sin(phase * 0.5)) * 0.02;
    },
  };
  return F;
}

// ---------------------------------------------------------------------
// The visits
// ---------------------------------------------------------------------
const WINDOW_SPOT = new THREE.Vector3(0.1, 0, 5.3);
const DOOR_SPOT = new THREE.Vector3(-1.3, 0, 5.3);
export const DOOR_POINT = new THREE.Vector3(-1.3, 1.2, 4.6);
const WHISPERS = ['Wren.', 'Open the door, Wren.', 'We can hear you.', 'Let us in.', 'Your arm, Wren. Your good arm.', 'Wren Callow.'];

export function makeBurned({ scene, ctx }) {
  const fig = buildFigure();
  scene.add(fig.group);
  fig.group.visible = false;
  const B = {
    phase: 'idle',       // idle · scratch · force · inside · flee · leave
    timer: 55,           // until the next visit
    t: 0,                // time in this phase
    lightT: 0,           // how long light has been on them
    pry: 0,              // 0..1 how far the bar has been prised up
    route: [], node: 0,
    visits: 0, inside: false,
    fade: 0,
  };
  const pos = fig.group.position;
  // soot footprints wherever one has walked inside; they stay until the night starts again
  const footMat = new THREE.MeshBasicMaterial({ map: decalTextures().foot, transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
  const feet = [];
  for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.24).rotateX(-Math.PI / 2), footMat); m.visible = false; scene.add(m); feet.push(m); }
  let footI = 0, footD = 0, footSide = 1;
  const lastFoot = new THREE.Vector3();
  function stepPrint() {
    if (pos.z > 4.6) return;                       // only indoors
    const m = feet[footI++ % feet.length];
    const r = fig.group.rotation.y;
    m.position.set(pos.x + Math.cos(r) * 0.09 * footSide, pos.y + 0.004, pos.z - Math.sin(r) * 0.09 * footSide);
    m.rotation.y = r; m.visible = true; footSide = -footSide;
  }
  const _p = new THREE.Vector3(), _q = new THREE.Vector3();

  function vol(v) { ctx.playerPos(_p); const d = _p.distanceTo(pos); return v * THREE.MathUtils.clamp(1.6 / Math.max(d, 0.3), 0.12, 1); }
  const sound = {
    scratch() { for (let k = 0; k < 4; k++) setTimeout(() => noise(700 + Math.random() * 500, 0.18, vol(0.35), 1.5), k * 160); },
    knock() { for (let k = 0; k < 3; k++) setTimeout(() => { noise(220, 0.12, vol(0.6), 1.5); tone(70, 0.1, vol(0.25), 'triangle'); }, k * 260); },
    pry() { tone(110 + Math.random() * 40, 0.6, vol(0.06), 'sawtooth', 80); noise(1500, 0.3, vol(0.15), 2); },
    breath() { noise(400 + Math.random() * 200, 0.7, vol(0.22), 0.7); },
    step() { noise(180, 0.08, vol(0.25), 1.2); },
  };
  function whisper(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.62; u.pitch = 0.1; u.volume = vol(0.9);
      speechSynthesis.speak(u);
    } catch { /* optional */ }
  }

  function setPhase(p) { B.phase = p; B.t = 0; B.lightT = 0; }
  function nextVisit() { B.timer = 45 + Math.random() * 30; }
  function standAtSpot(spot) { pos.copy(spot); fig.group.rotation.y = Math.PI; fig.group.visible = true; }
  function goTo(targetNode) { B.route = path(B.node, targetNode).slice(1); }

  // steer along the route; returns true when it has arrived
  function walk(dt, speed, target) {
    const dx = target.x - pos.x, dz = target.z - pos.z, d = Math.hypot(dx, dz);
    if (d < 0.08) return true;
    const s = Math.min(d, speed * dt);
    pos.x += dx / d * s; pos.z += dz / d * s;
    const y = standAt(pos.x, pos.z, pos.y);
    pos.y = y ?? (pos.z > 4.6 ? 0 : pos.y);
    const want = Math.atan2(dx, dz);
    fig.group.rotation.y += Math.atan2(Math.sin(want - fig.group.rotation.y), Math.cos(want - fig.group.rotation.y)) * Math.min(1, dt * 8);
    return false;
  }
  let stepT = 0, breathT = 0;

  B.update = (dt) => {
    B.t += dt;
    let speed = 0;
    switch (B.phase) {
      case 'idle':
        fig.group.visible = false;
        if (B.inside) break;
        B.timer -= dt;
        ctx.status('QUIET');
        if (B.timer <= 0) {
          B.visits++;
          // the door's open: walk straight in (unless there's light)
          if (ctx.doorOpen()) { standAtSpot(DOOR_SPOT); setPhase('force'); }
          else { standAtSpot(WINDOW_SPOT); setPhase('scratch'); sound.knock(); whisper(WHISPERS[(B.visits - 1) % WHISPERS.length]); }
        }
        break;
      case 'scratch':
        ctx.status('SOMEONE AT THE YARD DOOR');
        if (Math.floor(B.t / 1.6) !== Math.floor((B.t - dt) / 1.6)) Math.random() < 0.5 ? sound.scratch() : sound.knock();
        if (ctx.lightNear(DOOR_POINT, 2.8)) B.lightT += dt;
        if (B.lightT > 1.5) { setPhase('leave'); break; }
        if (B.t > 10) { standAtSpot(DOOR_SPOT); setPhase('force'); }
        break;
      case 'force':
        if (ctx.lightNear(DOOR_POINT, 2.8)) B.lightT += dt;
        if (B.lightT > 1.5) { ctx.setPry(0); B.pry = 0; setPhase('leave'); break; }
        if (ctx.doorOpen()) { enter(); break; }
        if (ctx.barSeated()) {
          ctx.status('THE YARD DOOR IS BEING FORCED');
          B.pry += dt / 25;
          ctx.setPry(B.pry);
          if (Math.floor(B.t / 1.1) !== Math.floor((B.t - dt) / 1.1)) sound.pry();
          if (B.pry >= 1) { ctx.dropBar(); ctx.burstDoor(); enter(); }
        } else {
          ctx.status('THE YARD DOOR IS NOT BARRED');
          if (B.t > 3) { ctx.burstDoor(); enter(); }
        }
        break;
      case 'inside': {
        ctx.status('THE YARD DOOR IS OPEN');
        _q.set(pos.x, pos.y + 1.3, pos.z);
        if (ctx.lightNear(_q, 2.6)) B.lightT += dt; else B.lightT = Math.max(0, B.lightT - dt);
        if (B.lightT > 0.6) { B.node = nearestNode(); goTo(0); setPhase('flee'); whisper('No.'); break; }
        ctx.playerPos(_p);
        const pn = regionNode(_p.x, _p.y, _p.z);
        const here = regionNode(pos.x, pos.y, pos.z);
        speed = 1.25;
        if (pn === here && Math.abs(_p.y - pos.y) < 1) {
          walk(dt, speed, _p);
          if (Math.hypot(_p.x - pos.x, _p.z - pos.z) < 0.55) { ctx.onCatch(); setPhase('caught'); }
        } else {
          if (!B.route.length || B.route[B.route.length - 1] !== pn) { B.node = nearestNode(); goTo(pn); if (!B.route.length) B.route = [pn]; }
          const n = NODES[B.route[0]];
          _q.set(n[0], 0, n[1]);
          if (B.route[0] === 11) ctx.openCloset?.();
          if (walk(dt, speed, _q)) { B.node = B.route.shift(); }
        }
        break;
      }
      case 'flee': {
        ctx.status('THE YARD DOOR IS OPEN');
        speed = 1.9;
        if (!B.route.length) { B.inside = false; fig.group.visible = false; nextVisit(); setPhase('idle'); break; }
        const n = NODES[B.route[0]];
        _q.set(n[0], 0, n[1]);
        if (walk(dt, speed, _q)) B.node = B.route.shift();
        break;
      }
      case 'leave':
        ctx.status('QUIET');
        // backs away from the light into the yard, and is gone
        speed = 0.8;
        pos.z += dt * 0.8;
        if (B.t > 2.5) { fig.group.visible = false; nextVisit(); setPhase('idle'); }
        break;
      case 'caught':
        break;
    }
    if (fig.group.visible) {
      // arms up only when it's in the room with you and close enough to grab
      let reach = 0.15;
      if (B.phase === 'inside' || B.phase === 'caught') {
        ctx.playerPos(_p);
        const close = Math.hypot(_p.x - pos.x, _p.z - pos.z) < 1.8 && Math.abs(_p.y - pos.y) < 1 && regionNode(_p.x, _p.y, _p.z) === regionNode(pos.x, pos.y, pos.z);
        reach = close ? 1 : 0.3;
      }
      fig.reach = reach;
      fig.animate(dt, speed);
      if (B.inside) { footD += pos.distanceTo(lastFoot); lastFoot.copy(pos); if (footD > 0.5) { footD = 0; stepPrint(); } }
      if (speed > 0.05 && (stepT -= dt) <= 0) { sound.step(); stepT = 0.45; }
      if (B.inside && (breathT -= dt) <= 0) { sound.breath(); breathT = 1.6 + Math.random(); }
    }
  };
  function nearestNode() {
    let best = 0, bd = Infinity;
    NODES.forEach(([x, z], i) => { const d = Math.hypot(x - pos.x, z - pos.z) + (Math.abs((i >= 6 && i <= 9 ? 3 : 0) - pos.y) > 1 ? 99 : 0); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function enter() {
    B.inside = true; B.pry = 0; ctx.setPry(0);
    pos.copy(DOOR_SPOT); lastFoot.copy(pos); B.node = 0; B.route = [1];
    setPhase('inside'); whisper('Wren.');
  }
  // the player heard typing: the next visit comes sooner
  B.noise = (s) => { if (B.phase === 'idle' && !B.inside) B.timer -= s; };
  B.reset = () => { for (const f of feet) f.visible = false; footI = 0; B.inside = false; B.pry = 0; B.route = []; B.node = 0; B.visits = 0; B.timer = 55; fig.group.visible = false; setPhase('idle'); };
  B.fig = fig;
  B.forceVisit = () => { B.timer = 0; };
  return B;
}
