// The feeling of being watched.
//   · The Ledger's eyes: brass lenses high in the corners that turn to follow you.
//   · A portrait in the hall whose eyes follow you.
//   · Faces at the windows that are only there at the edge of your sight; look straight
//     at one and it drops away.
//   · Eyes in the dark corners that go out when the lantern comes near.
//   · The house itself: footsteps upstairs when you're down, knocking in the walls, the
//     dead lamp swinging, a sconce that stutters, someone whispering your name.
//   · Handprints that build up on the outside of the key room window through the night.
import * as THREE from 'three';
import { lit, box, cyl, label } from './util.js';
import { noise, tone } from './audio.js';
import { buildFigure } from './burned.js';
import { mats, HALL } from './house.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _f = new THREE.Vector3(), _q = new THREE.Quaternion();

// Which room a point is in (for who can see whom).
function roomOf(x, y, z) {
  if (y > 2.4) return z < 2 ? 'bed' : 'landing';
  if (x > 3.75 && x < 5.5 && z > 3.6) return 'closet';
  if (z < 2) return 'key';
  return 'hall';
}

export function buildWatchers({ scene, camera, player, dressing, S, lightNear, whisper }) {
  const root = new THREE.Group(); scene.add(root);
  const W = { faceT: 30 + Math.random() * 20, eyesT: 35 + Math.random() * 20, houseT: 18 + Math.random() * 14, enabled: true };

  // view helpers
  function eye(out = _a) { return camera.getWorldPosition(out); }
  function lookDir(out = _f) { camera.getWorldQuaternion(_q); return out.set(0, 0, -1).applyQuaternion(_q); }
  // cosine of the angle between where you're looking and a point
  function lookCos(p) { const e = eye(_b); const d = _a.copy(p).sub(e).normalize(); return d.dot(lookDir()); }
  function playerRoom() { eye(_b); return roomOf(_b.x, player.position.y + 0.1, _b.z); }
  function vol(p, v) { const d = eye(_b).distanceTo(p); return v * THREE.MathUtils.clamp(2 / Math.max(d, 0.4), 0.15, 1); }

  // ===================================================================
  // The Ledger's eyes
  // ===================================================================
  const lensOn = new THREE.MeshBasicMaterial({ color: 0xff2a10 });
  const lensOff = new THREE.MeshBasicMaterial({ color: 0x1a0806 });
  const eyes = [];
  function ledgerEye(x, y, z, room, rest) {
    const mount = new THREE.Group(); mount.position.set(x, y, z); root.add(mount);
    box(mount, 0.1, 0.04, 0.1, 0, 0.02, 0, mats.iron);
    cyl(mount, 0.012, 0.08, 0, -0.04, 0, mats.iron, 6);
    const yawG = new THREE.Group(); yawG.position.y = -0.08; mount.add(yawG);
    const pitchG = new THREE.Group(); yawG.add(pitchG);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.16, 14), mats.brass); body.rotation.x = Math.PI / 2; pitchG.add(body);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14, 1, true), lit({ color: 0x1a1612, side: THREE.DoubleSide })); hood.rotation.x = Math.PI / 2; hood.position.z = 0.09; pitchG.add(hood);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), lensOn); lens.position.z = 0.081; pitchG.add(lens);
    const glint = new THREE.PointLight(0xff2a10, 0.25, 0.8, 2); glint.position.z = 0.12; pitchG.add(glint);
    const plate = label(0.12, 0.03, 256, (c, w, h) => { c.fillStyle = '#8a6a2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1006'; c.font = 'bold 40px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LEDGER VII', w / 2, h / 2 + 2); }, { basic: false });
    plate.position.set(0, -0.03, 0.06); body.add(plate); plate.rotation.x = -Math.PI / 2;
    const e = { mount, yawG, pitchG, lens, glint, room, rest, yaw: rest[0], pitch: rest[1], sweep: Math.random() * 6, whirT: 0 };
    eyes.push(e);
    return e;
  }
  ledgerEye(2.3, 2.88, 1.82, 'key', [Math.PI * 1.25, -0.5]);
  ledgerEye(-2.32, 2.95, 2.2, 'hall', [Math.PI * 0.6, -0.35]);
  ledgerEye(6.3, 5.78, 1.8, 'bed', [Math.PI * 1.25, -0.55]);
  ledgerEye(6.3, 5.9, 4.4, 'landing', [Math.PI * 1.5, -0.6]);
  function updateEyes(dt) {
    const pr = playerRoom();
    eye(_b);
    for (const e of eyes) {
      e.lens.material = S.power ? lensOn : lensOff;
      e.glint.visible = S.power;
      if (!S.power) continue;
      let ty, tp;
      const sees = e.room === pr || (e.room === 'hall' && pr === 'landing') || (e.room === 'landing' && pr === 'hall');
      if (sees) {
        e.mount.getWorldPosition(_a); _a.y -= 0.08;
        const dx = _b.x - _a.x, dy = _b.y - _a.y, dz = _b.z - _a.z;
        ty = Math.atan2(dx, dz); tp = -Math.atan2(-dy, Math.hypot(dx, dz));
      } else {
        // nobody to watch: a slow sweep of the room
        e.sweep += dt * 0.25;
        ty = e.rest[0] + Math.sin(e.sweep) * 0.6; tp = e.rest[1];
      }
      const dyaw = Math.atan2(Math.sin(ty - e.yaw), Math.cos(ty - e.yaw));
      const step = Math.min(1, dt * (sees ? 2.2 : 1));
      e.yaw += dyaw * step; e.pitch += (tp - e.pitch) * step;
      e.yawG.rotation.y = e.yaw; e.pitchG.rotation.x = e.pitch;
      // a servo whine when it swings to catch up with you
      if (Math.abs(dyaw) > 0.35 && (e.whirT -= dt) <= 0 && sees) { e.mount.getWorldPosition(_a); tone(880, 0.25, vol(_a, 0.025), 'triangle', 1100); e.whirT = 0.8; }
      e.lens.scale.setScalar(sees ? 1 + Math.sin(performance.now() * 0.004) * 0.08 : 0.8);
    }
  }

  // ===================================================================
  // The portrait in the hall
  // ===================================================================
  const portrait = new THREE.Group(); portrait.position.set(2.65, 1.75, HALL.z0 + 0.02); root.add(portrait);
  box(portrait, 0.56, 0.72, 0.04, 0, 0, 0.02, lit({ color: 0x3a2410 }));
  box(portrait, 0.6, 0.76, 0.03, 0, 0, 0.005, mats.brass);
  const face = label(0.46, 0.62, 512, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2a2018'); bg.addColorStop(1, '#120c08'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    // a Concordat official: high collar, sash, thin smile
    c.fillStyle = '#1a1410'; c.beginPath(); c.moveTo(60, h); c.quadraticCurveTo(w / 2, 380, w - 60, h); c.fill();
    c.fillStyle = '#7a1a10'; c.beginPath(); c.moveTo(120, h); c.lineTo(w - 160, 480); c.lineTo(w - 120, 500); c.lineTo(170, h); c.fill();
    c.fillStyle = '#d8ccb0'; c.fillRect(w / 2 - 50, 410, 100, 40);
    const sk = c.createRadialGradient(w / 2 - 20, 250, 20, w / 2, 270, 150); sk.addColorStop(0, '#c8a888'); sk.addColorStop(1, '#5a4030'); c.fillStyle = sk;
    c.beginPath(); c.ellipse(w / 2, 270, 105, 140, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2a1a10'; c.beginPath(); c.ellipse(w / 2, 160, 110, 60, 0, Math.PI, 0); c.fill();
    // eye sockets left pale: the pupils are separate, so they can move
    c.fillStyle = '#d8d0c0'; for (const ex of [-42, 42]) { c.beginPath(); c.ellipse(w / 2 + ex, 250, 22, 11, 0, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = '#3a2418'; c.lineWidth = 4; for (const ex of [-42, 42]) { c.beginPath(); c.moveTo(w / 2 + ex - 28, 230); c.lineTo(w / 2 + ex + 26, 226); c.stroke(); }
    c.strokeStyle = '#4a2a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2 - 34, 345); c.quadraticCurveTo(w / 2, 352, w / 2 + 36, 340); c.stroke();
    c.beginPath(); c.moveTo(w / 2, 265); c.lineTo(w / 2 - 8, 310); c.lineTo(w / 2 + 6, 312); c.stroke();
    c.fillStyle = '#c8a860'; c.font = 'italic 22px Georgia'; c.textAlign = 'center'; c.fillText('Commissioner of Accounts', w / 2, h - 20);
  }, { basic: false });
  face.position.z = 0.042; portrait.add(face);
  const pupils = [];
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0a0604 });
  for (const ex of [-42, 42]) {
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.008, 10), pupilMat);
    const bx = (ex / 512) * 0.46, by = (0.5 - 250 / 692) * 0.62;
    pupil.position.set(bx, by, 0.044); portrait.add(pupil);
    pupils.push({ m: pupil, bx, by });
  }
  function updatePortrait() {
    eye(_b); portrait.worldToLocal(_b);
    for (const p of pupils) {
      const dx = _b.x - p.bx, dy = _b.y - p.by, dz = Math.max(0.3, _b.z);
      p.m.position.x = p.bx + THREE.MathUtils.clamp(dx / dz, -1, 1) * 0.011;
      p.m.position.y = p.by + THREE.MathUtils.clamp(dy / dz, -1, 1) * 0.004;
    }
  }

  // ===================================================================
  // Faces at the windows
  // ===================================================================
  const watcher = buildFigure();
  watcher.group.visible = false;
  root.add(watcher.group);
  const FACE_SPOTS = [
    { room: 'key', pos: () => new THREE.Vector3(THREE.MathUtils.randFloat(-1.4, 1.4), -0.15, -2.35), ry: 0 },
    { room: 'bed', pos: () => new THREE.Vector3(THREE.MathUtils.randFloat(4.0, 5.4), 2.85, -2.35), ry: 0 },
    { room: 'hall', pos: () => new THREE.Vector3(0.1, -0.1, 4.95), ry: Math.PI },
  ];
  const face_ = { on: false, t: 0, seen: 0, drop: 0 };
  function trySpawnFace() {
    const room = playerRoom();
    const spots = FACE_SPOTS.filter((s) => s.room === room);
    if (!spots.length) return false;
    const s = spots[Math.floor(Math.random() * spots.length)];
    const p = s.pos();
    _a.copy(p); _a.y += 1.55;
    // only at the edge of your sight: not straight ahead, not behind you
    const c = lookCos(_a);
    if (c > 0.85 || c < 0.2) return false;
    watcher.group.position.copy(p); watcher.group.rotation.y = s.ry;
    watcher.group.visible = true; watcher.animate(0, 0);
    Object.assign(face_, { on: true, t: 0, seen: 0, drop: 0, room: s.room });
    return true;
  }
  function updateFace(dt) {
    if (!face_.on) return;
    face_.t += dt;
    watcher.head.getWorldPosition(_a);
    if (face_.drop > 0) {
      // ducking down out of sight, fast
      face_.drop += dt;
      watcher.group.position.y -= dt * 3.5;
      if (face_.drop > 0.45) { watcher.group.visible = false; face_.on = false; }
      return;
    }
    watcher.head.rotation.z = Math.sin(face_.t * 0.7) * 0.2;
    if (lookCos(_a) > 0.93) face_.seen += dt;
    // looked at: it holds your eye a moment, then drops away
    if (face_.seen > 0.35) { face_.drop = 0.001; noise(300, 0.25, vol(_a, 0.25), 1.2); tone(55, 0.6, vol(_a, 0.08), 'sine', 40); }
    else if (face_.t > 9 || playerRoom() !== face_.room) { watcher.group.visible = false; face_.on = false; }
  }

  // ===================================================================
  // Eyes in the dark
  // ===================================================================
  const EYE_SPOTS = [
    { p: new THREE.Vector3(6.2, 1.45, 4.25), dark: false, room: 'hall' },     // under the landing
    { p: new THREE.Vector3(5.75, 4.45, -1.45), dark: false, room: 'bed' },    // inside the wardrobe
    { p: new THREE.Vector3(5.2, 1.0, 4.35), dark: false, room: 'closet' },    // back of the closet
    { p: new THREE.Vector3(-2.2, 1.55, 4.3), dark: true, room: 'hall' },      // corner by the yard door
    { p: new THREE.Vector3(1.75, 4.6, 4.3), dark: true, room: 'hall' },       // up in the stairwell
    { p: new THREE.Vector3(2.2, 1.45, 1.75), dark: true, room: 'key' },       // key room, by the shelves
  ];
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe8e0c8, transparent: true, opacity: 0, fog: false });
  const darkEyes = new THREE.Group(); root.add(darkEyes); darkEyes.visible = false;
  for (const ex of [-0.04, 0.04]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), eyeMat); m.position.x = ex; m.scale.y = 0.55; darkEyes.add(m); }
  // a faint glow around them, so they read from across a dark room
  const glowTex = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,200,0.6)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })());
  const glowMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  for (const ex of [-0.04, 0.04]) { const sp = new THREE.Sprite(glowMat); sp.scale.setScalar(0.09); sp.position.x = ex; darkEyes.add(sp); }
  const de = { on: false, t: 0, seen: 0, spot: null };
  function trySpawnEyes() {
    eye(_b);
    const pr = playerRoom();
    const canSee = (r) => r === pr || (pr === 'hall' && (r === 'closet' || r === 'landing')) || (pr === 'landing' && r === 'hall') || (pr === 'closet' && r === 'hall');
    const ok = EYE_SPOTS.filter((s) => {
      if (!canSee(s.room)) return false;
      const d = s.p.distanceTo(_b);
      if (d < 2.2 || d > 9) return false;
      if (s.dark && S.power) return false;
      if (lightNear(s.p, 3.2)) return false;
      const c = lookCos(s.p);
      return c > 0.25 && c < 0.85;
    });
    if (!ok.length) return false;
    const s = ok[Math.floor(Math.random() * ok.length)];
    darkEyes.position.copy(s.p); darkEyes.lookAt(_b.x, s.p.y, _b.z);
    Object.assign(de, { on: true, t: 0, seen: 0, spot: s });
    darkEyes.visible = true;
    return true;
  }
  function updateDarkEyes(dt) {
    if (!de.on) return;
    de.t += dt;
    eye(_b); darkEyes.lookAt(_b.x, de.spot.p.y, _b.z);
    // fade in, blink now and then
    const blink = (de.t % 3.1) > 2.95;
    eyeMat.opacity = blink ? 0 : Math.min(0.9, de.t * 0.6); glowMat.opacity = eyeMat.opacity * 0.5;
    if (lookCos(de.spot.p) > 0.97) de.seen += dt;
    if (lightNear(de.spot.p, 3.0) || de.seen > 1.4 || de.t > 14) {
      if (de.seen > 1.4) noise(500, 0.4, vol(de.spot.p, 0.12), 0.8);
      de.on = false; darkEyes.visible = false; eyeMat.opacity = 0; glowMat.opacity = 0;
    }
  }

  // ===================================================================
  // The house: sounds and small movements
  // ===================================================================
  const pendant = dressing.pendant, sconce = dressing.sconces[1];
  const sway = { a: 0, v: 0 };
  let sconceT = 0, sconceOn = 0;
  const sconceLight = new THREE.PointLight(0xffc080, 0, 3, 1.6);
  sconce.group.add(sconceLight); sconceLight.position.set(0, 0.06, 0.18);
  function houseEvent() {
    const room = playerRoom();
    const down = room !== 'bed' && room !== 'landing';
    const opts = [];
    if (down) opts.push('overhead', 'overhead');
    else opts.push('below');
    opts.push('walls', 'sway', 'stairs');
    if (Math.random() < 0.35) opts.push('whisper');
    const pick = opts[Math.floor(Math.random() * opts.length)];
    if (pick === 'overhead') {
      // slow footsteps crossing the bedroom floor above you
      const n = 4 + Math.floor(Math.random() * 4);
      for (let k = 0; k < n; k++) setTimeout(() => { noise(140 + Math.random() * 40, 0.18, 0.22, 1.1); if (Math.random() < 0.5) tone(90 + Math.random() * 30, 0.35, 0.03, 'sawtooth', 70); }, k * (650 + Math.random() * 200));
      if (room === 'key') sway.v += 0.25;            // dust and the lamp shiver
    } else if (pick === 'below') {
      for (let k = 0; k < 3; k++) setTimeout(() => noise(180, 0.2, 0.2, 1), k * 900);
    } else if (pick === 'walls') {
      // three knocks inside the wall, then one more, later
      for (let k = 0; k < 3; k++) setTimeout(() => { noise(260, 0.09, 0.3, 2); tone(80, 0.08, 0.1, 'triangle'); }, k * 240);
      setTimeout(() => { noise(260, 0.09, 0.22, 2); }, 2600);
    } else if (pick === 'sway') {
      sway.v += 0.6;
      noise(1200, 0.5, 0.03, 3);
    } else if (pick === 'stairs') {
      // one stair creaks, as if someone put a foot on it
      tone(120, 0.7, 0.05, 'sawtooth', 85); noise(300, 0.3, 0.1, 1.5);
    } else if (pick === 'whisper') {
      whisper?.(Math.random() < 0.5 ? 'Wren.' : 'We see you, Wren.', 0.25);
    }
  }
  function updateHouse(dt) {
    // the lamp: a damped pendulum
    sway.v += -sway.a * dt * 9 - sway.v * dt * 0.4;
    sway.a += sway.v * dt;
    pendant.rotation.z = sway.a * 0.35; pendant.rotation.x = sway.a * 0.12;
    // the stuttering sconce by the stairs (only when there's power)
    sconceT -= dt;
    if (S.power && sconceT <= 0) { sconceOn = 0.05 + Math.random() * 0.25; sconceT = 6 + Math.random() * 14; }
    if (sconceOn > 0) { sconceOn -= dt; const f = Math.random() < 0.5 ? 0.6 : 0.1; sconceLight.intensity = f; sconce.glass.material.emissive.setRGB(f * 0.6, f * 0.45, f * 0.2); if (Math.random() < 0.1) noise(6000, 0.02, 0.04, 5); }
    else { sconceLight.intensity = 0; sconce.glass.material.emissive.setRGB(0, 0, 0); }
  }

  // ===================================================================
  // Handprints on the window, one more every hour or so
  // ===================================================================
  let shownHands = 0;
  function updateHands() {
    const want = Math.min(dressing.hands.length, Math.floor(S.time / 42));
    while (shownHands < want) {
      dressing.hands[shownHands].visible = true; shownHands++;
      // a soft slap on the glass, if you're in the room to hear it
      if (playerRoom() === 'key') { noise(400, 0.12, 0.18, 1.5); }
    }
  }

  return {
    eyes, portrait, watcher, darkEyes, W,
    update(dt) {
      updateEyes(dt); updatePortrait(); updateHouse(dt); updateHands();
      updateFace(dt); updateDarkEyes(dt);
      if (!W.enabled) return;
      if (!face_.on && (W.faceT -= dt) <= 0) W.faceT = trySpawnFace() ? 45 + Math.random() * 40 : 4;
      if (!de.on && (W.eyesT -= dt) <= 0) W.eyesT = trySpawnEyes() ? 30 + Math.random() * 30 : 5;
      if ((W.houseT -= dt) <= 0) { houseEvent(); W.houseT = 20 + Math.random() * 25; }
    },
    reset() {
      face_.on = false; watcher.group.visible = false; de.on = false; darkEyes.visible = false;
      for (const h of dressing.hands) h.visible = false; shownHands = 0;
      W.faceT = 30 + Math.random() * 20; W.eyesT = 35 + Math.random() * 20; W.houseT = 18 + Math.random() * 14;
      sway.a = 0; sway.v = 0;
    },
    forceFace: () => { W.faceT = 0; }, forceEyes: () => { W.eyesT = 0; }, houseEvent,
    get faceOn() { return face_.on; }, get eyesOn() { return de.on; },
  };
}
