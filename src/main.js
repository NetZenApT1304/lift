// Lift Head: a VR puzzle prequel to Scrap Ledger. Night one.
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { buildRoom, canStand } from './room.js';
import { buildCity } from './city.js';
import { buildNight1 } from './night1.js';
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

const player = new THREE.Group();
player.position.set(0.3, 0, 0.75);
scene.add(player);
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.03, 300);
camera.position.set(0, 1.6, 0);
player.add(camera);

// Light: cold night from above, the city's fire through the window, and the lantern
scene.add(new THREE.HemisphereLight(0x4a5070, 0x24140c, 1.05));
const fireLight = new THREE.DirectionalLight(0xff7a3a, 0.7);
fireLight.position.set(-4, 3, -8);
scene.add(fireLight);
const windowFill = new THREE.PointLight(0xff6a30, 1.2, 6, 1.5);
windowFill.position.set(-0.6, 1.9, -1.6);
scene.add(windowFill);
// faint spill of firelight across the back of the room, so the corners aren't black
const backFill = new THREE.PointLight(0xffa070, 0.9, 6, 1.2);
backFill.position.set(0.6, 2.5, 0.9);
scene.add(backFill);

initInteract(scene);
const { lamp } = buildRoom(scene);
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
    ['Lift Head Relay House · Ledger day 1,797'],
    ['The foreclosure lock has cut the station’s power. The Works are waiting for tonight’s orders. Get the line working.'],
    ['', 'small'],
    [renderer.xr.isPresenting ? 'Squeeze to grab · trigger to press or read · left stick to walk' : 'Click to use · hold on the key or Space to tap · WASD to walk · drag to look', 'small'],
  ], 9);
}

let finished = false;
const night = buildNight1({
  scene, camera, reader, lamp, speak,
  onComplete: (S) => {
    finished = true;
    const secs = Math.round((performance.now() - S.started) / 1000);
    showCard([
      ['NIGHT ONE COMPLETE', 'title'],
      [`Relay ${'QS'} sent to the Works. The crew signed off.`],
      [`Irregularities the Ledger recorded: ${S.irregularities}   ·   Time: ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
      ['Night two (day 1,798) is not built yet.', 'small'],
      ['Reload the page to play again.', 'small'],
    ]);
  },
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
  hand.hover = hit?.it && (hit.it.press || hit.it.read || hit.it.click) ? hit.it : null;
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
  const nx = _cw.x + _st.x, nz = _cw.z + _st.z;
  if (canStand(nx, nz)) player.position.add(_st);
  else if (canStand(nx, _cw.z)) player.position.x += _st.x;
  else if (canStand(_cw.x, nz)) player.position.z += _st.z;
}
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
let yaw = 0, pitch = -0.12, dragging = false, moved = 0, lx = 0, ly = 0, deskPressing = null;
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
  if (hit?.it?.press && hit.it.pressPoint && !deskHand.held) { deskPressing = hit.it; hit.it.press(null); }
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
  dismissIntro();
  if (reader.open) { reader.next(); return; }
  const hit = deskPick(cx, cy);
  const held = deskHand.held;
  if (held) {
    // holding something: click where it should go
    if (hit?.snap && hit.snap.accepts(held)) { deskHand.held = null; held.snapTo(hit.snap); return; }
    sfx.buzz();
    return;
  }
  const it = hit?.it;
  if (!it) return;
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
    it.obj.position.copy(p).addScaledVector(f, 0.5); it.obj.position.y = 1.0;
    it.obj.rotation.set(0, yaw, 0);
    it.release({ isDesk: true, grip: scene });
  }
}
function updateHint(cx, cy) {
  if (!hintEl) return;
  if (reader.open) { hintEl.textContent = 'Click for the next page · Esc to close'; return; }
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
  keys.add(k);
  if (e.key === 'Escape') reader.close();
  if (k === 'q') deskDrop();
  if (k === ' ' && !e.repeat) { e.preventDefault(); audio(); night.parts.keyIt.press(null); }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === ' ') night.parts.keyIt.unpress(null);
});
function desktopMove(dt) {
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
  if (!renderer.xr.isPresenting) desktopMove(dt);
  for (const h of hands) updateHand(h, dt);
  for (const it of items) it.update?.(dt);
  night.update(dt, t);
  city.update(dt, t);
  windowFill.intensity = 1.1 + Math.sin(t * 2.1) * 0.15 + Math.sin(t * 5.3) * 0.08;
  if (cardTimer > 0 && (cardTimer -= dt) <= 0 && !finished) card.mesh.visible = false;
  renderer.render(scene, camera);
});

// Loading screen away, title card up
document.getElementById('loader')?.classList.add('done');
setTimeout(introCard, 200);

// Handles for automated tests and debugging
window.__lift = { night, reader, deskHand, desktopClick, deskDrop, player, camera, scene, items, setView(x, z, y, p) { player.position.set(x, 0, z); yaw = y; pitch = p; camera.rotation.set(p, y, 0, 'YXZ'); } };
