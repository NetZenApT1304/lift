// The relay terminal in the headframe room: a rotary dial and a five-figure window.
// Dial the night's code to release the Ledger's orders down the line to the Works.
// Three wrong codes and the line locks you out for a minute.
import * as THREE from 'three';
import { lit, makeScreen, box, cyl, label } from './util.js';
import { register } from './interact.js';
import { noise, tone, chatter, sfx } from './audio.js';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

export function buildRelay({ parent, x, y, z, ry, mats, check, onSent, onFault }) {
  const g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = ry;
  parent.add(g);
  const body = lit({ color: 0x2a2826 });
  box(g, 0.62, 1.3, 0.3, 0, 0.65, 0.15, body);                 // cabinet
  box(g, 0.66, 0.04, 0.34, 0, 1.32, 0.15, mats.trim);
  const scr = makeScreen(0.46, 0.25, 736, 400);
  scr.mesh.position.set(0, 1.48, 0.301);
  box(g, 0.54, 0.34, 0.04, 0, 1.48, 0.28, body);
  g.add(scr.mesh);
  const plate = label(0.5, 0.07, 512, (c, w, h) => {
    c.fillStyle = '#8a6a2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1006'; c.font = 'bold 34px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('RELAY  R9  →  THE WORKS', w / 2, h / 2 + 2);
  }, { basic: false });
  plate.position.set(0, 1.27, 0.302); g.add(plate);
  const glow = new THREE.PointLight(0xffa040, 0.5, 2.6, 1.5);
  glow.position.set(0, 1.4, 0.5); g.add(glow);

  // the dial, on a sloped face
  const face = new THREE.Group();
  face.position.set(0, 1.05, 0.31); face.rotation.x = -0.5;
  g.add(face);
  box(face, 0.4, 0.34, 0.03, 0, 0, 0, body);
  const dialBase = label(0.3, 0.3, 512, (c, w, h) => {
    c.fillStyle = '#d8ccb0'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1a1006'; c.font = 'bold 40px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
    DIGITS.forEach((d, i) => { const a = holeAngle(i); c.fillText(d, w / 2 + Math.cos(a) * w * 0.36, h / 2 - Math.sin(a) * h * 0.36); });
    c.font = 'bold 22px monospace'; c.fillText('LEDGER VII', w / 2, h / 2);
  }, { basic: false, transparent: true });
  dialBase.position.z = 0.016; face.add(dialBase);
  // the finger wheel spins back after each digit
  const wheel = new THREE.Group(); wheel.position.z = 0.02; face.add(wheel);
  const ringMat = lit({ color: 0x1a1816, transparent: true, opacity: 0.55 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.085, 0.145, 40), ringMat); wheel.add(ring);
  const stop = box(face, 0.012, 0.03, 0.02, Math.cos(-0.75) * 0.13, Math.sin(-0.75) * 0.13, 0.03, mats.brass); void stop;
  const holeMat = lit({ color: 0x7a5a26, emissive: 0x140c02 });
  const holes = DIGITS.map((d, i) => {
    const a = holeAngle(i);
    const h = new THREE.Group(); h.position.set(Math.cos(a) * 0.115, Math.sin(a) * 0.115, 0.03); face.add(h);
    const m = cyl(h, 0.017, 0.012, 0, 0, 0, holeMat, 14); m.rotation.x = Math.PI / 2;
    const pp = new THREE.Object3D(); pp.position.z = 0.01; h.add(pp);
    return register({
      obj: h, hint: `Dial ${d}`, clickMeshes: [m], pressPoint: pp, pressReach: 0.025,
      press() { m.position.z = -0.006; dial(d); },
      unpress() { m.position.z = 0; },
    });
  });
  function holeAngle(i) { return Math.PI * 0.62 - i * (Math.PI * 1.45 / 9); }

  // a CLEAR button
  const clr = new THREE.Group(); clr.position.set(0.15, -0.13, 0.025); face.add(clr);
  const clrM = cyl(clr, 0.02, 0.015, 0, 0, 0, lit({ color: 0x7a1a10, emissive: 0x200402 }), 14); clrM.rotation.x = Math.PI / 2;
  const clrPP = new THREE.Object3D(); clrPP.position.z = 0.01; clr.add(clrPP);
  register({ obj: clr, hint: 'Clear', clickMeshes: [clrM], pressPoint: clrPP, pressReach: 0.03, press() { clrM.position.z = -0.006; clear(); }, unpress() { clrM.position.z = 0; } });

  const R = { power: true, entered: '', faults: 0, lockout: 0, sent: false, spin: 0, busy: 0, message: '' };
  function clear() { if (R.sent || !R.power) return; R.entered = ''; R.message = ''; sfx.click(); draw(); }
  function dial(d) {
    if (!R.power) { noise(900, 0.15, 0.15, 2); return; }
    if (R.sent) { sfx.buzz(); return; }
    if (R.lockout > 0 || R.busy > 0) { sfx.buzz(); return; }
    // the wheel winds round and clicks back, one pulse per digit
    const pulses = d === '0' ? 10 : +d;
    R.spin = 0.25 + pulses * 0.12;
    R.busy = 0.15 + pulses * 0.07;
    noise(900, 0.15, 0.2, 2);
    for (let k = 0; k < pulses; k++) setTimeout(() => noise(3000, 0.015, 0.2, 5), 150 + k * 70);
    R.entered += d;
    R.message = '';
    if (R.entered.length === 5) setTimeout(submit, 200 + pulses * 70);
    draw();
  }
  function submit() {
    if (check(R.entered)) {
      R.sent = true;
      R.message = 'SENDING';
      chatter(2.6);
      setTimeout(() => { R.message = 'RCVD. ALL WELL BELOW. — CREW 7'; sfx.good(); draw(); onSent?.(); }, 2700);
    } else {
      R.faults++;
      R.message = 'AUTHORISATION REFUSED';
      tone(160, 0.4, 0.1, 'sawtooth');
      onFault?.(R.faults, R.entered);
      if (R.faults >= 3) { R.lockout = 60; R.faults = 0; R.message = 'LINE LOCKED'; }
      R.entered = '';
    }
    draw();
  }

  function draw() {
    const c = scr.ctx, w = 736, h = 400;
    if (!R.power) { c.fillStyle = '#040302'; c.fillRect(0, 0, w, h); scr.refresh(); return; }
    c.fillStyle = '#120a04'; c.fillRect(0, 0, w, h);
    c.textAlign = 'left'; c.fillStyle = '#ffb040'; c.font = 'bold 26px "Courier New", monospace';
    c.fillText('RELAY R9 → TITHE RECLAMATION WORKS', 28, 44);
    c.fillStyle = '#6a4418'; c.fillRect(28, 58, w - 56, 3);
    c.fillStyle = '#c88a30'; c.font = '24px "Courier New", monospace';
    c.fillText(R.sent ? 'ORDERS RELEASED.' : 'ORDERS HELD. DIAL AUTHORISATION:', 28, 104);
    // five figure windows
    for (let i = 0; i < 5; i++) {
      const bx = 70 + i * 122;
      c.fillStyle = '#2a1808'; c.fillRect(bx, 130, 96, 120);
      c.fillStyle = '#ffd890'; c.font = 'bold 88px "Courier New", monospace'; c.textAlign = 'center';
      c.fillText(R.entered[i] ?? (R.sent ? '' : '_'), bx + 48, 222);
    }
    c.textAlign = 'left'; c.font = 'bold 26px "Courier New", monospace';
    if (R.lockout > 0) { c.fillStyle = '#ff5a30'; c.fillText(`LINE LOCKED · ${Math.ceil(R.lockout)} S`, 28, 300); }
    else if (R.message) { c.fillStyle = R.sent ? '#ffd890' : '#ff5a30'; c.fillText(R.message, 28, 300); }
    if (!R.sent) { c.fillStyle = '#c88a30'; c.font = '22px "Courier New", monospace'; c.fillText(`FAULTS: ${R.faults} OF 3`, 28, 350); }
    for (let yy = 0; yy < h; yy += 4) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, yy, w, 2); }
    scr.refresh();
  }
  draw();

  return {
    group: g, state: R, holes, dial, clear,
    setPower(on) { R.power = on; glow.visible = on; draw(); },
    reset() { R.power = true; glow.visible = true; R.entered = ''; R.faults = 0; R.lockout = 0; R.sent = false; R.message = ''; R.busy = 0; draw(); },
    update(dt) {
      if (R.busy > 0) R.busy -= dt;
      if (R.spin > 0) { R.spin = Math.max(0, R.spin - dt); wheel.rotation.z = -Math.sin(Math.min(1, R.spin) * Math.PI) * 0.8; }
      if (R.lockout > 0) { const was = Math.ceil(R.lockout); R.lockout -= dt; if (Math.ceil(R.lockout) !== was) { if (R.lockout <= 0) { R.lockout = 0; R.message = ''; } draw(); } }
      glow.intensity = 0.45 + Math.random() * 0.05;
    },
  };
}
