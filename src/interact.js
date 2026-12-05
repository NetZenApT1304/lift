// Hands-on interaction: things you carry, slide, swing, press and read.
//
// Every interactable ("it") can offer any of:
//   grabPoint + canGrab/grab/drag/release   squeeze in VR (reach it with your hand), click on desktop
//   press/unpress                            trigger in VR (touch or point), mouse button on desktop
//   click                                    a single press with no hold
//   trigger(hand)                            trigger while you are holding it (turn a page)
//   clickMeshes                              what the pointer / mouse ray can hit
//   hint                                     words shown when you point at it
import * as THREE from 'three';
import { surfaceAt, ROOM } from './room.js';
import { sfx } from './audio.js';

export const items = [];
export const snaps = [];
let scene = null;
export function initInteract(s) { scene = s; }

export function register(it) {
  it.reach ??= 0.14;
  for (const m of it.clickMeshes ?? []) m.userData.it = it;
  items.push(it);
  return it;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();

// ---------- Snap points: sockets, cradles, hooks ----------
export function makeSnap({ anchor, accepts, onSnap, onUnsnap, clickMeshes = [], hint, radius = 0.15 }) {
  const s = { anchor, accepts, onSnap, onUnsnap, occupant: null, clickMeshes, hint, radius };
  for (const m of clickMeshes) m.userData.snap = s;
  snaps.push(s);
  return s;
}

// ---------- Carry: pick it up, put it down, or seat it in a snap ----------
export function makeCarry({ obj, grabPoint = obj, hint, snapsFor = () => snaps, restHeight = 0, deskPose, onPickup, onDrop, returnHome = null, clickMeshes, canGrab = () => true, trigger }) {
  const it = {
    obj, grabPoint, hint, restHeight, placed: null, holder: null, falling: false, fallV: 0, trigger,
    clickMeshes: clickMeshes ?? meshesOf(obj),
    canGrab: () => !it.holder && canGrab(),
    grab(hand) {
      if (it.placed) { const p = it.placed; p.occupant = null; it.placed = null; p.onUnsnap?.(it); }
      it.holder = hand; it.falling = false;
      hand.grip.attach(obj);
      if (hand.isDesk) {
        obj.position.copy(deskPose?.pos ?? new THREE.Vector3());
        obj.quaternion.copy(deskPose?.quat ?? new THREE.Quaternion());
      }
      sfx.pick();
      onPickup?.(it, hand);
    },
    drag() {},
    release(hand) {
      it.holder = null;
      // seat it in the closest free snap that will take it
      let best = null, bestD = Infinity;
      obj.getWorldPosition(_a);
      for (const s of snapsFor()) {
        if (s.occupant || !s.accepts(it)) continue;
        const d = s.anchor.getWorldPosition(_b).distanceTo(_a);
        if (d < s.radius && d < bestD) { best = s; bestD = d; }
      }
      if (best) { it.snapTo(best); return; }
      if (returnHome) { it.snapTo(returnHome()); return; }
      it.drop();
      onDrop?.(it, hand);
    },
    snapTo(s) {
      if (it.holder) { it.holder.held = null; it.holder = null; }
      if (it.placed && it.placed !== s) { const p = it.placed; p.occupant = null; p.onUnsnap?.(it); }
      it.falling = false;
      s.anchor.add(obj);
      obj.position.set(0, 0, 0); obj.quaternion.identity();
      s.occupant = it; it.placed = s;
      s.onSnap?.(it);
    },
    // let go in mid air: stand upright (keep the heading) and fall onto whatever is below
    drop() {
      scene.attach(obj);
      const e = new THREE.Euler().setFromQuaternion(obj.quaternion, 'YXZ');
      obj.rotation.set(0, e.y, 0);
      obj.position.x = THREE.MathUtils.clamp(obj.position.x, ROOM.x0 + 0.15, ROOM.x1 - 0.15);
      obj.position.z = THREE.MathUtils.clamp(obj.position.z, ROOM.z0 + 0.15, ROOM.z1 - 0.15);
      it.falling = true; it.fallV = 0;
    },
    update(dt) {
      if (!it.falling) return;
      const floor = surfaceAt(obj.position.x, obj.position.z) + it.restHeight;
      it.fallV += 9.8 * dt;
      obj.position.y -= it.fallV * dt;
      if (obj.position.y <= floor) { obj.position.y = floor; it.falling = false; if (it.fallV > 1.5) sfx.thud(); }
    },
  };
  return it;
}

// ---------- Slide: a drawer that follows your hand along one axis ----------
export function makeSlide({ obj, axis = new THREE.Vector3(0, 0, 1), min = 0, max = 0.35, handle, hint, onChange, canGrab = () => true }) {
  const base = obj.position.clone();
  const it = {
    obj, grabPoint: handle, hint, t: 0, grabOff: 0, target: null,
    clickMeshes: meshesOf(handle),
    canGrab,
    along(hand) { hand.grip.getWorldPosition(_a); obj.parent.worldToLocal(_a); return _a.sub(base).dot(axis); },
    grab(hand) { it.grabOff = it.along(hand) - it.t; it.target = null; },
    drag(hand) { it.set(THREE.MathUtils.clamp(it.along(hand) - it.grabOff, min, max)); },
    release() {},
    click() { if (!canGrab()) { sfx.buzz(); return; } it.target = it.t > (min + max) / 2 ? min : max; sfx.slide(); },
    set(t) { const was = it.t; it.t = t; obj.position.copy(base).addScaledVector(axis, t); if (Math.abs(was - t) > 1e-4) onChange?.(t); },
    update(dt) { if (it.target === null) return; const d = it.target - it.t, s = Math.sign(d) * Math.min(Math.abs(d), dt * 0.9); it.set(it.t + s); if (Math.abs(d) < 1e-3) it.target = null; },
    get open() { return it.t > (min + max) / 2; },
  };
  return it;
}

// ---------- Hinge: a door you swing open by its handle ----------
// The pivot group rotates about its local Y. closedDir is the direction (in the pivot's
// parent frame, XZ) from the hinge to the handle when the door is shut. The angle runs
// from 0 (shut) to `open` (fully open; negative to swing the other way).
export function makeHinge({ pivot, open: openAt = 1.9, closedDir = new THREE.Vector3(1, 0, 0), handle, hint, canGrab = () => true, onChange, lockedHint }) {
  const lo = Math.min(0, openAt), hi = Math.max(0, openAt), base = pivot.rotation.y;
  const it = {
    obj: pivot, grabPoint: handle, angle: 0, grabOff: 0, target: null,
    clickMeshes: meshesOf(handle),
    get hint() { return canGrab() ? hint : (lockedHint ?? hint); },
    canGrab,
    handAngle(hand) {
      hand.grip.getWorldPosition(_a);
      pivot.parent.worldToLocal(_a);
      _a.sub(pivot.position);
      const c = closedDir;
      return Math.atan2(c.z * _a.x - c.x * _a.z, c.x * _a.x + c.z * _a.z);
    },
    grab(hand) { it.grabOff = it.handAngle(hand) - it.angle; it.target = null; },
    drag(hand) {
      let a = it.handAngle(hand) - it.grabOff;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      it.set(THREE.MathUtils.clamp(a, lo, hi));
    },
    release() {},
    click() { if (!canGrab()) { sfx.buzz(); return; } it.target = it.open ? 0 : openAt; sfx.creak(); },
    set(a) { it.angle = a; pivot.rotation.y = base + a; onChange?.(a); },
    update(dt) { if (it.target === null) return; const d = it.target - it.angle, s = Math.sign(d) * Math.min(Math.abs(d), dt * 3); it.set(it.angle + s); if (Math.abs(d) < 1e-3) it.target = null; },
    get open() { return Math.abs(it.angle) > Math.abs(openAt) * 0.5; },
  };
  return it;
}

export function meshesOf(obj) {
  const out = [];
  obj.traverse((o) => { if (o.isMesh) out.push(o); });
  return out;
}

// Find what a ray hits among interactables and snaps.
const raycaster = new THREE.Raycaster();
export function rayPick(origin, dir, far, { heldIt = null } = {}) {
  raycaster.set(origin, dir); raycaster.far = far;
  const targets = [];
  for (const it of items) if (it !== heldIt && isShown(it.obj ?? it.clickMeshes[0])) for (const m of it.clickMeshes) if (isShown(m)) targets.push(m);
  if (heldIt) for (const s of snaps) if (!s.occupant && s.accepts(heldIt)) for (const m of s.clickMeshes) if (isShown(m)) targets.push(m);
  const hit = raycaster.intersectObjects(targets, false)[0];
  if (!hit) return null;
  return { it: hit.object.userData.it ?? null, snap: hit.object.userData.snap ?? null, point: hit.point, distance: hit.distance };
}
export function isShown(o) { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }

export function nearestGrab(pos) {
  let best = null, bestD = Infinity;
  for (const it of items) {
    if (!it.grab || !it.grabPoint || !it.canGrab()) continue;
    const d = it.grabPoint.getWorldPosition(_a).distanceTo(pos);
    if (d < it.reach && d < bestD) { best = it; bestD = d; }
  }
  return best;
}
export function nearestPress(pos) {
  let best = null, bestD = Infinity;
  for (const it of items) {
    if (!it.press || !it.pressPoint) continue;
    const d = it.pressPoint.getWorldPosition(_a).distanceTo(pos);
    if (d < (it.pressReach ?? 0.08) && d < bestD) { best = it; bestD = d; }
  }
  return best;
}
void _q; void _m;
