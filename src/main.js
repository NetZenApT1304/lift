// Eight Nights in Calder: a VR horror prequel to Scrap Ledger. Night one.
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { buildHouse, standAt } from './house.js';
import { buildCity } from './city.js';
import { buildNight1 } from './night1.js';
import { dressHouse } from './dressing.js';
import { noise, tone } from './audio.js';
import { makeReader } from './reader.js';
import { items, initInteract, rayPick, nearestGrab, nearestPress } from './interact.js';
import { audio, startAmbient, sfx } from './audio.js';
import { makeScreen, wrapText } from './util.js';

const MOVE_SPEED = 1.6;            // metres per second (a small room: slow and steady)
const SNAP_ANGLE = Math.PI / 6;
const POINT_FAR = 1.6;             // how far the VR pointer reaches

// ---------------------------------------------------------------------
// Renderer, scene, player
// ---------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.xr.setFramebufferScaleFactor(0.9);
renderer.xr.setFoveation(1);
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05060a);
// a thin haze in the air: the far end of the hall goes soft and dark
scene.fog = new THREE.FogExp2(0x070504, 0.05);

const player = new THREE.Group();
const START = { x: 0.1, z: -0.55, yaw: 0, pitch: -0.25 };
player.position.set(START.x, 0, START.z);
scene.add(player);
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.015, 300);
camera.position.set(0, 1.6, 0);
player.add(camera);

// Light: cold night from above, the city's fire through the window, and the lantern
const hemi = new THREE.HemisphereLight(0x4a5070, 0x24140c, 0.75);
scene.add(hemi);
const fireLight = new THREE.DirectionalLight(0xff7a3a, 0.7);
fireLight.position.set(-4, 3, -8);
scene.add(fireLight);
const windowFill = new THREE.PointLight(0xff6a30, 1.2, 6, 1.5);
windowFill.position.set(-0.6, 1.9, -1.6);
scene.add(windowFill);
// faint spill of firelight across the back of the room, so the corners aren't black
const backFill = new THREE.PointLight(0xffa070, 0.5, 6, 1.2);
backFill.position.set(0.6, 2.5, 0.9);
scene.add(backFill);

initInteract(scene);
const { yardGlow, frosted, bed, candle } = buildHouse(scene);
frosted.material.opacity = 0.6;
const dressing = dressHouse(scene);
// dust hanging in the air, drifting, catching the light
const DUST = 700;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(DUST * 3), dustVel = new Float32Array(DUST * 3);
const DUST_BOX = [[-2.4, 0.1, -1.9, 2.4, 2.8, 1.9], [-2.4, 0.1, 2.1, 6.4, 5.5, 4.5], [2.6, 3.1, -1.9, 6.4, 5.7, 1.9]];
for (let i = 0; i < DUST; i++) {
  const b = DUST_BOX[i % 3];
  dustPos.set([b[0] + Math.random() * (b[3] - b[0]), b[1] + Math.random() * (b[4] - b[1]), b[2] + Math.random() * (b[5] - b[2])], i * 3);
  dustVel.set([(Math.random() - 0.5) * 0.02, (Math.random() - 0.6) * 0.01, (Math.random() - 0.5) * 0.02], i * 3);
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xd8b890, size: 0.008, transparent: true, opacity: 0.55, depthWrite: false }));
scene.add(dust);
function updateDust(dt, t) {
  for (let i = 0; i < DUST; i++) {
    const b = DUST_BOX[i % 3], k = i * 3;
    dustPos[k] += (dustVel[k] + Math.sin(t * 0.3 + i) * 0.004) * dt;
    dustPos[k + 1] += dustVel[k + 1] * dt;
    dustPos[k + 2] += (dustVel[k + 2] + Math.cos(t * 0.27 + i) * 0.004) * dt;
    if (dustPos[k + 1] < b[1]) dustPos[k + 1] = b[4];
    if (dustPos[k] < b[0] || dustPos[k] > b[3]) dustVel[k] = -dustVel[k];
    if (dustPos[k + 2] < b[2] || dustPos[k + 2] > b[5]) dustVel[k + 2] = -dustVel[k + 2];
  }
  dustGeo.attributes.position.needsUpdate = true;
}
// a little fire spill through the hall's frosted glass, and grey sky upstairs
const upFill = new THREE.PointLight(0x8090b0, 0.5, 5, 1.5);
upFill.position.set(4.6, 5.0, -0.6);
scene.add(upFill);
const hallFill = new THREE.PointLight(0xff7a40, 0.5, 5.5, 1.4);
hallFill.position.set(0.1, 1.7, 4.0);
scene.add(hallFill);
const city = buildCity(scene);
const reader = makeReader(camera, scene);

// ---------------------------------------------------------------------
// The Ledger's voice (speech synthesis, when the browser has it)
// ---------------------------------------------------------------------
function speak(text) {
  try {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.88; u.pitch = 0.55; u.volume = 0.9;
    const v = speechSynthesis.getVoices().find((x) => /en-GB/i.test(x.lang)) ?? speechSynthesis.getVoices().find((x) => /^en/i.test(x.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch { /* optional */ }
}

// ---------------------------------------------------------------------
// Cards: the title at the start, the summary at the end
// ---------------------------------------------------------------------
const card = makeScreen(0.9, 0.5, 1152, 640, { transparent: true });
card.mesh.visible = false;
card.mesh.renderOrder = 9;
card.mesh.material.depthTest = false;
scene.add(card.mesh);
let cardTimer = 0;
function showCard(lines, seconds = 0) {
  const g = card.ctx, w = 1152, h = 640;
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(10,6,4,0.86)'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#8a5a20'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  let y = 110;
  for (const [text, style] of lines) {
    const big = style === 'title', small = style === 'small';
    g.font = big ? 'bold 76px Georgia, serif' : small ? '28px monospace' : '36px Georgia, serif';
    g.fillStyle = big ? '#ffb060' : small ? '#a8805a' : '#f0dcc0';
    for (const l of wrapText(g, text, w - 140)) { g.fillText(l, w / 2, y); y += big ? 96 : small ? 42 : 52; }
    y += 14;
  }
  card.refresh();
  // in front of you, a little below eye level
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), f = new THREE.Vector3();
  camera.getWorldPosition(p); camera.getWorldQuaternion(q);
  f.set(0, 0, -1).applyQuaternion(q);
  f.y = renderer.xr.isPresenting ? 0 : THREE.MathUtils.clamp(f.y, -0.35, 0.35); f.normalize();
  card.mesh.position.copy(p).addScaledVector(f, 1.3);
  if (renderer.xr.isPresenting) card.mesh.position.y -= 0.1;
  card.mesh.lookAt(p);
  card.mesh.visible = true;
  cardTimer = seconds;
}
function introCard() {
  showCard([
    ['NIGHT ONE', 'title'],
    ['Eight Nights in Calder · Ledger day 1,797 · 20:00'],
    ['Find tonight’s code in the records engine and send it from the relay monitor beside it. Keep the yard door barred: the Burned won’t go near a light. Then go up to bed before dawn.'],
    ['', 'small'],
    [renderer.xr.isPresenting ? 'Squeeze to grab · trigger to press or read · trigger while holding the lantern to light it · left stick to walk' : 'Click to use · click the engine to type (Esc to stop) · click the relay keys to send · F lights the lantern · WASD to walk · drag to look', 'small'],
  ], 10);
}

let finished = false;
const fader = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
fader.renderOrder = 8;
camera.add(fader);
let fade = { t: 0, dir: 0, then: null };
function fadeOut(then) { fade = { t: 0, dir: 1, then }; }
function resetPlayer() {
  for (const h of hands) letGo(h);
  if (deskHand.held) { deskHand.held.holder = null; deskHand.held = null; }
  typing = false;
  player.rotation.y = 0;
  player.position.set(START.x, 0, START.z);
  yaw = START.yaw; pitch = START.pitch; camera.rotation.set(pitch, yaw, 0, 'YXZ');
  if (renderer.xr.isPresenting) camera.rotation.set(0, 0, 0);
  reader.close();
}
function restartNight(lines) {
  night.reset();
  resetPlayer();
  showCard(lines, 7);
  fade = { t: 1, dir: -1, then: null };
}
let powerOn = true;
const night = buildNight1({
  scene, camera, player, bed, dressing, speak,
  notice: (text) => showCard([[text]], 3),
  setLights: (on) => { powerOn = on; hemi.intensity = on ? 0.75 : 0.1; backFill.intensity = on ? 0.5 : 0; upFill.intensity = on ? 0.5 : 0; },
  onDeath: (S) => {
    // something grabs you from behind; the screen goes black
    noise(5000, 0.25, 0.5, 1, 'highpass'); noise(300, 0.6, 0.6, 0.7); tone(60, 1.2, 0.3, 'sawtooth', 30);
    const glass = S?.cause === 'window';
    fadeOut(() => restartNight([
      [glass ? 'IT CAME THROUGH THE GLASS' : 'YOU WERE TAKEN', 'title'],
      [glass ? 'You looked away from the window. It only waits while you watch it.' : 'The Burned got into the house. Your marks are someone else’s now.'],
      ['Night one begins again. What you found stays found.', 'small'],
    ]));
  },
  onSleep: (S) => {
    // lie down: the screen fades, and the night is done
    fadeOut(() => {
      finished = true;
      showCard([
        ['NIGHT ONE SURVIVED', 'title'],
        ['You slept. Dawn, Ledger day 1,798. The Works got all four orders. Crew 7 signed off: all well below.'],
        [`Records read: ${S.found.size} of ${S.totalRecords}   ·   Wrong codes: ${S.faults}   ·   Attempts: ${S.attempts}`],
        ['Night two is not built yet. Reload the page to play again.', 'small'],
      ]);
      fade = { t: 1, dir: -1, then: null };
    });
  },
  onDawn: (S) => {
    fadeOut(() => restartNight(S.relayed ? [
      ['DAWN', 'title'],
      ['You never went to bed. The Ledger has marked its operator unfit.'],
      ['Night one begins again. What you found stays found.', 'small'],
    ] : [
      ['DAWN', 'title'],
      [`Only ${S.sent} of the four orders went down the line. The Ledger has recorded the failure.`],
      ['Night one begins again. What you found stays found.', 'small'],
    ]));
  },
  onRelay: () => showCard([['ALL FOUR ORDERS RELEASED', 'title'], ['Crew 7 answered: all well below. Now go upstairs and sleep before dawn.']], 6),
});

// ---------------------------------------------------------------------
// VR hands
// ---------------------------------------------------------------------
const modelFactory = new XRControllerModelFactory();
const laserMat = new THREE.LineBasicMaterial({ color: 0xffc080, transparent: true, opacity: 0.6 });
const reachMat = new THREE.MeshBasicMaterial({ color: 0xffd090, transparent: true, opacity: 0.5 });
const hands = [0, 1].map((i) => {
  const ray = renderer.xr.getController(i);
  const grip = renderer.xr.getControllerGrip(i);
  grip.add(modelFactory.createControllerModel(grip));
  player.add(ray, grip);
  const laser = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), laserMat);
  laser.visible = false;
  ray.add(laser);
  // a small glowing dot shows when something is in reach of your hand
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), reachMat);
  dot.visible = false;
  grip.add(dot);
  const hand = { ray, grip, laser, dot, side: null, inputSource: null, held: null, pressing: null, hover: null, inReach: null, turnLatched: false };
  grip.addEventListener('connected', (e) => { hand.inputSource = e.data; hand.side = e.data.handedness; });
  grip.addEventListener('disconnected', () => { letGo(hand); hand.inputSource = null; });
  grip.addEventListener('squeezestart', () => grabWith(hand));
  grip.addEventListener('squeezeend', () => letGo(hand));
  grip.addEventListener('selectstart', () => triggerDown(hand));
  grip.addEventListener('selectend', () => triggerUp(hand));
  return hand;
});

const _hp = new THREE.Vector3(), _ro = new THREE.Vector3(), _rd = new THREE.Vector3(), _rq = new THREE.Quaternion();
function pulse(hand, v, ms) { try { hand?.inputSource?.gamepad?.hapticActuators?.[0]?.pulse(v, ms); } catch { /* optional */ } }
function dismissIntro() {
  document.getElementById('info')?.remove();
  if (!finished && card.mesh.visible) card.mesh.visible = false;
}

function grabWith(hand) {
  audio(); dismissIntro();
  if (hand.held) return;
  hand.grip.getWorldPosition(_hp);
  const it = nearestGrab(_hp);
  if (!it) return;
  // only one hand holds a thing at a time
  for (const h of hands) if (h.held === it) letGo(h);
  hand.held = it;
  it.grab(hand);
  pulse(hand, 0.4, 25);
}
function letGo(hand) {
  const it = hand.held;
  if (!it) return;
  hand.held = null;
  it.release(hand);
}
function triggerDown(hand) {
  audio(); dismissIntro();
  if (reader.open) { reader.next(); return; }
  if (hand.held?.trigger) { hand.held.trigger(hand); return; }
  hand.grip.getWorldPosition(_hp);
  const near = nearestPress(_hp);
  if (near) { hand.pressing = near; near.press(hand); pulse(hand, 0.3, 15); return; }
  const it = hand.hover;
  if (!it) return;
  if (it.clickAt) { it.clickAt(hand.hoverUv); return; }
  if (it.press) { hand.pressing = it; it.press(hand); return; }
  if (it.read) { reader.show(it.read()); sfx.slide(); return; }
  if (it.click) it.click();
}
function triggerUp(hand) {
  if (hand.pressing) { hand.pressing.unpress?.(hand); hand.pressing = null; }
}

function updateHand(hand, dt) {
  if (!hand.inputSource) return;
  if (hand.held) hand.held.drag(hand, dt);
  // in reach: a dot on your hand and a tap of the motor the moment you get there
  hand.grip.getWorldPosition(_hp);
  const reach = hand.held ? null : (nearestGrab(_hp) ?? nearestPress(_hp));
  hand.dot.visible = !!reach;
  if (reach && reach !== hand.inReach) pulse(hand, 0.15, 10);
  hand.inReach = reach;
  // pointing: things you can read or press from a little way off
  hand.ray.getWorldPosition(_ro); hand.ray.getWorldQuaternion(_rq);
  _rd.set(0, 0, -1).applyQuaternion(_rq);
  const hit = reader.open ? null : rayPick(_ro, _rd, POINT_FAR);
  hand.hover = hit?.it && (hit.it.press || hit.it.read || hit.it.click || hit.it.clickAt) ? hit.it : null;
  hand.hoverUv = hit?.uv ?? null;
  hand.laser.visible = !!hand.hover;
  if (hand.hover) hand.laser.scale.z = hit.distance;
  // sticks: left walks, right snap-turns
  const axes = hand.inputSource.gamepad?.axes;
  if (!axes) return;
  const x = axes.length >= 4 ? axes[2] : axes[0] ?? 0, y = axes.length >= 4 ? axes[3] : axes[1] ?? 0;
  if (hand.side === 'right') {
    if (!hand.turnLatched && Math.abs(x) > 0.7) { snapTurn(x > 0 ? -SNAP_ANGLE : SNAP_ANGLE); hand.turnLatched = true; }
    else if (Math.abs(x) < 0.3) hand.turnLatched = false;
  } else walk(x, y, dt);
}

// ---------------------------------------------------------------------
// Moving about
// ---------------------------------------------------------------------
const _cw = new THREE.Vector3(), _hq = new THREE.Quaternion(), _fw = new THREE.Vector3(), _rt = new THREE.Vector3(), _st = new THREE.Vector3();
function walk(x, y, dt) {
  if (Math.hypot(x, y) < 0.15) return;
  camera.getWorldQuaternion(_hq);
  _fw.set(0, 0, -1).applyQuaternion(_hq); _fw.y = 0; _fw.normalize();
  _rt.set(1, 0, 0).applyQuaternion(_hq); _rt.y = 0; _rt.normalize();
  _st.copy(_fw).multiplyScalar(-y).addScaledVector(_rt, x);
  if (_st.lengthSq() > 1) _st.normalize();
  _st.multiplyScalar(MOVE_SPEED * dt);
  camera.getWorldPosition(_cw);
  // Try the way you're pushing; if that's blocked, try angles either side of it and
  // take the first that's free, moving less the further it bends. You slide along
  // walls and round corners and door frames instead of stopping dead on them.
  const y0 = player.position.y, len = _st.length(), ang = Math.atan2(_st.x, _st.z);
  for (const da of WALK_FAN) {
    const scale = len * Math.cos(da);
    const dx = Math.sin(ang + da) * scale, dz = Math.cos(ang + da) * scale;
    const fy = standAt(_cw.x + dx, _cw.z + dz, y0);
    if (fy !== null) { player.position.x += dx; player.position.z += dz; player.position.y = fy; return; }
  }
}
const WALK_FAN = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.45, -1.45];
function snapTurn(a) {
  camera.getWorldPosition(_cw);
  player.position.sub(_cw).applyAxisAngle(THREE.Object3D.DEFAULT_UP, a).add(_cw);
  player.rotation.y += a;
}

// ---------------------------------------------------------------------
// Desktop: drag to look, WASD to walk, click to use, hold on the key to tap
// ---------------------------------------------------------------------
const deskHand = { grip: new THREE.Group(), isDesk: true, held: null };
deskHand.grip.position.set(0.22, -0.2, -0.45);
camera.add(deskHand.grip);
const hintEl = document.getElementById('hint');
let typing = false;
let yaw = START.yaw, pitch = START.pitch, dragging = false, moved = 0, lx = 0, ly = 0, deskPressing = null;
camera.rotation.set(pitch, yaw, 0, 'YXZ');
const keys = new Set();
const mouse = new THREE.Vector2(), _ray = new THREE.Raycaster();

function deskPick(cx, cy) {
  mouse.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
  _ray.setFromCamera(mouse, camera);
  return rayPick(_ray.ray.origin, _ray.ray.direction, 3.2, { heldIt: deskHand.held });
}
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (renderer.xr.isPresenting) return;
  audio(); startAmbient();
  dragging = true; moved = 0; lx = e.clientX; ly = e.clientY;
  if (reader.open) return;
  // the telegraph key works on press and release, so it can't wait for the click
  const hit = deskPick(e.clientX, e.clientY);
  if (hit?.it?.press && hit.it.pressPoint && !hit.snap) { deskPressing = hit.it; hit.it.press(null); typing = !!hit.it.engineKey; }
});
window.addEventListener('pointermove', (e) => {
  if (!dragging) {
    if (!renderer.xr.isPresenting) updateHint(e.clientX, e.clientY);
    return;
  }
  const dx = e.clientX - lx, dy = e.clientY - ly;
  moved += Math.abs(dx) + Math.abs(dy);
  if (moved > 6 && !deskPressing) {
    yaw -= dx * 0.004; pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -1.3, 1.3);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }
  lx = e.clientX; ly = e.clientY;
});
window.addEventListener('pointerup', (e) => {
  if (!dragging) return;
  dragging = false;
  if (deskPressing) { deskPressing.unpress?.(null); deskPressing = null; return; }
  if (moved > 6 || renderer.xr.isPresenting) return;
  desktopClick(e.clientX, e.clientY);
});
function desktopClick(cx, cy) {
  desktopUse(cx, cy);
  updateHint(cx, cy);
}
function desktopUse(cx, cy) {
  dismissIntro();
  if (reader.open) { reader.next(); return; }
  const hit = deskPick(cx, cy);
  const held = deskHand.held;
  if (held) {
    // holding something: click where it should go
    if (hit?.snap && hit.snap.accepts(held)) { deskHand.held = null; held.snapTo(hit.snap); return; }
    // your other hand is free: doors and covers still open
    if (hit?.it?.click && hit.it !== held) { hit.it.click(); return; }
    sfx.buzz();
    return;
  }
  const it = hit?.it;
  typing = !!it?.clickAt;
  if (!it) return;
  if (it.clickAt) { it.clickAt(hit.uv); return; }
  if (it.read && (!it.canGrab || it.canGrab())) { reader.show(it.read()); sfx.slide(); return; }
  if (it.click) { it.click(); return; }
  if (it.press) { it.press(null); it.unpress?.(null); return; }
  if (it.grab && it.canGrab()) { deskHand.held = it; it.grab(deskHand); return; }
  sfx.buzz();
}
// put down what you're holding: it goes back where it came from, or drops in front of you
function deskDrop() {
  const it = deskHand.held;
  if (!it) return;
  deskHand.held = null;
  it.holder = null;
  if (it.release) {
    // a carry with no snap nearby drops to the floor or the surface below it
    const p = new THREE.Vector3(); camera.getWorldPosition(p);
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion())); f.y = 0; f.normalize();
    it.obj.removeFromParent(); scene.add(it.obj);
    it.obj.position.copy(p).addScaledVector(f, 0.5); it.obj.position.y = player.position.y + 1.0;
    it.obj.rotation.set(0, yaw, 0);
    it.release({ isDesk: true, grip: scene });
  }
}
function updateHint(cx, cy) {
  if (!hintEl) return;
  if (reader.open) { hintEl.textContent = 'Click for the next page · Esc to close'; return; }
  if (typing) { hintEl.textContent = 'Typing on the records engine · arrows pick · Enter opens · Esc to stop'; return; }
  const hit = deskPick(cx, cy);
  const held = deskHand.held;
  if (held) {
    hintEl.textContent = hit?.snap && hit.snap.accepts(held) ? `Put it in the ${hit.snap.hint ?? 'slot'}` : `Holding: ${held.hint} · click where it goes · Q to put it down`;
    return;
  }
  const it = hit?.it;
  if (!it) { hintEl.textContent = ''; return; }
  const locked = it.canGrab && !it.canGrab() && !it.press;
  hintEl.textContent = (typeof it.hint === 'string' ? it.hint : '') + (locked ? ' (can’t reach it yet)' : '');
}
window.addEventListener('keydown', (e) => {
  if (renderer.xr.isPresenting) return;
  const k = e.key.toLowerCase();
  if (typing) {
    if (e.key === 'Escape') { typing = false; if (hintEl) hintEl.textContent = ''; return; }
    if (night.parts.engine.keyFromKeyboard(e)) e.preventDefault();
    return;
  }
  keys.add(k);
  if (e.key === 'Escape') reader.close();
  if (k === 'q') deskDrop();
  if (k === 'f') { audio(); const p = new THREE.Vector3(); camera.getWorldPosition(p); if (night.parts.lanternIt.holder || night.lanternPos().distanceTo(p) < 2.2) night.toggleLantern(); }
});
window.addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); });
function desktopMove(dt) {
  if (typing) {
    // walk away from the engine and you stop typing
    const p = new THREE.Vector3(); camera.getWorldPosition(p);
    if (p.distanceTo(night.parts.engine.group.getWorldPosition(new THREE.Vector3())) > 2.4) typing = false;
    return;
  }
  let x = 0, y = 0;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (x || y) walk(x, y, dt);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------------
// Frame rate: a readout (press P, or open with ?fps), and on desktop the render
// resolution drops when frames run slow and comes back when there's room.
// (In a headset the resolution is fixed for the session; foveation is already on.)
// ---------------------------------------------------------------------
const MAX_RATIO = Math.min(window.devicePixelRatio, 2);
let pixelRatio = MAX_RATIO, fpsFrames = 0, fpsTime = 0, fpsShown = 0;
let fpsOn = /[?&]fps\b/.test(location.search);
const fpsCanvas = document.createElement('canvas'); fpsCanvas.width = 256; fpsCanvas.height = 64;
const fpsTex = new THREE.CanvasTexture(fpsCanvas);
const fpsPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.02), new THREE.MeshBasicMaterial({ map: fpsTex, transparent: true, depthTest: false, fog: false }));
fpsPanel.position.set(-0.11, 0.075, -0.3); fpsPanel.renderOrder = 999; fpsPanel.visible = fpsOn; camera.add(fpsPanel);
window.addEventListener('keydown', (e) => { if ((e.key === 'p' || e.key === 'P') && !typing) { fpsOn = !fpsOn; fpsPanel.visible = fpsOn; } });
function drawFps() {
  const g = fpsCanvas.getContext('2d'); g.clearRect(0, 0, 256, 64);
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, 256, 64);
  g.fillStyle = fpsShown >= 70 ? '#7f7' : fpsShown >= 45 ? '#fd6' : '#f66'; g.font = 'bold 30px monospace';
  g.fillText(`${fpsShown} fps` + (renderer.xr.isPresenting ? ' VR' : ` x${pixelRatio.toFixed(2)}`), 10, 42);
  fpsTex.needsUpdate = true;
}
function frameRate(dt) {
  fpsFrames++; fpsTime += clock.getElapsedTime() - (frameRate.last ?? 0); frameRate.last = clock.getElapsedTime();
  if (fpsTime < 1) return;
  fpsShown = Math.round(fpsFrames / fpsTime); fpsFrames = 0; fpsTime = 0;
  if (fpsOn) drawFps();
  if (renderer.xr.isPresenting) return;
  // desktop: aim for a smooth 50+
  let want = pixelRatio;
  if (fpsShown < 45) want = Math.max(0.5, pixelRatio - 0.15);
  else if (fpsShown > 58) want = Math.min(MAX_RATIO, pixelRatio + 0.1);
  if (want !== pixelRatio) { pixelRatio = want; renderer.setPixelRatio(pixelRatio); renderer.setSize(window.innerWidth, window.innerHeight); }
}

renderer.xr.addEventListener('sessionstart', () => {
  audio(); startAmbient();
  // VR: your real head height takes over; drop anything held on the desktop
  camera.rotation.set(0, 0, 0);
  if (deskHand.held) deskDrop();
  setTimeout(introCard, 300);
});
renderer.xr.addEventListener('sessionend', () => { camera.position.set(0, 1.6, 0); camera.rotation.set(pitch, yaw, 0, 'YXZ'); });

// ---------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  frameRate(dt);
  if (!renderer.xr.isPresenting) desktopMove(dt);
  for (const h of hands) updateHand(h, dt);
  for (const it of items) it.update?.(dt);
  night.update(dt, t);
  city.update(dt, t);
  updateDust(dt, t);
  windowFill.intensity = 1.1 + Math.sin(t * 2.1) * 0.15 + Math.sin(t * 5.3) * 0.08;
  yardGlow.intensity = 0.5 + Math.sin(t * 1.7) * 0.12 + Math.sin(t * 4.1) * 0.06;
  candle.intensity = 0.85 + Math.sin(t * 9) * 0.06 + Math.sin(t * 23) * 0.04;
  hallFill.intensity = powerOn ? 0.45 + Math.sin(t * 1.7) * 0.1 + Math.sin(t * 4.1) * 0.05 : 0.04;
  if (cardTimer > 0 && (cardTimer -= dt) <= 0 && !finished) card.mesh.visible = false;
  if (fade.dir) {
    fade.t = THREE.MathUtils.clamp(fade.t + fade.dir * dt / (fade.dir > 0 ? 0.35 : 1.2), 0, 1);
    fader.material.opacity = fade.t;
    if (fade.dir > 0 && fade.t >= 1) { const then = fade.then; fade = { t: 1, dir: 0, then: null }; setTimeout(() => then?.(), 900); }
    else if (fade.dir < 0 && fade.t <= 0) fade.dir = 0;
  }
  renderer.render(scene, camera);
});

// Loading screen away, title card up
document.getElementById('loader')?.classList.add('done');
setTimeout(introCard, 200);

// Handles for automated tests and debugging
window.__lift = {
  night, reader, deskHand, desktopClick, deskDrop, player, camera, scene, items, hands,
  get typing() { return typing; },
  renderer,
  setView(x, z, y, p, h) { player.position.set(x, h ?? standAt(x, z, player.position.y) ?? 0, z); yaw = y; pitch = p; camera.rotation.set(p, y, 0, 'YXZ'); },
  walk,
};
