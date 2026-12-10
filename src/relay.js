// The relay monitor: the second screen on the key room desk, with its own brass keypad.
// It shows the Ledger's orders for the night one at a time, the hour and the yard door,
// and takes the five-figure code that releases each order down the line to the Works.
// Three wrong codes and the line locks you out for a minute.
import * as THREE from 'three';
import { lit, makeScreen, box, label } from './util.js';
import { register } from './interact.js';
import { noise, tone, chatter, sfx } from './audio.js';

const SW = 760, SH = 620;

export function buildRelay({ parent, x, y, z, ry, mats, orders, onOrder, onSent, onFault, onKey, info }) {
  const g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = ry;
  parent.add(g);
  const body = lit({ color: 0x2a2620 });
  box(g, 0.46, 0.4, 0.28, 0, 0.26, -0.16, body);
  box(g, 0.5, 0.04, 0.32, 0, 0.04, -0.16, mats.trim);
  const scr = makeScreen(0.39, 0.318, SW, SH);
  scr.mesh.position.set(0, 0.27, -0.019);
  g.add(scr.mesh);
  const badge = label(0.2, 0.035, 512, (c, w, h) => {
    c.fillStyle = '#9a7a3a'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1c08'; c.font = 'bold 64px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RELAY  R9', w / 2, h / 2 + 4);
  }, { basic: false });
  badge.position.set(0, 0.085, -0.019); g.add(badge);
  // (no light of its own: the records engine's glow lights this screen's face too)


  // the keypad in front of it
  const pad = new THREE.Group();
  pad.position.set(0, 0.02, 0.12); pad.rotation.x = 0.2;
  g.add(pad);
  box(pad, 0.16, 0.022, 0.2, 0, 0, 0, body);
  const keyMat = lit({ color: 0x7a5a26, emissive: 0x140c02 });
  const capMat = (txt, bg = '#d8c8a0') => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const k = c.getContext('2d');
    k.fillStyle = bg; k.fillRect(0, 0, 64, 64); k.strokeStyle = '#7a5a26'; k.lineWidth = 6; k.strokeRect(3, 3, 58, 58);
    k.fillStyle = '#1a1006'; k.font = `bold ${txt.length > 1 ? 18 : 34}px monospace`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(txt, 32, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: t });
  };
  const LAYOUT = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['CLR', '0', 'SEND']];
  const keys = {};
  LAYOUT.forEach((row, r) => row.forEach((id, c) => {
    const k = new THREE.Group(); k.position.set(-0.048 + c * 0.048, 0.016, -0.072 + r * 0.048); pad.add(k);
    box(k, 0.038, 0.012, 0.038, 0, 0, 0, keyMat);
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(0.034, 0.034).rotateX(-Math.PI / 2), capMat(id, id === 'SEND' ? '#c8a050' : id === 'CLR' ? '#c87a60' : '#d8c8a0'));
    cap.position.y = 0.0065; k.add(cap);
    const pp = new THREE.Object3D(); pp.position.y = 0.01; k.add(pp);
    keys[id] = register({
      obj: k, hint: id === 'SEND' ? 'Relay: send the code' : id === 'CLR' ? 'Relay: clear' : `Relay key ${id}`,
      clickMeshes: [cap], pressPoint: pp, pressReach: 0.022,
      press() { k.position.y = 0.01; key(id); },
      unpress() { k.position.y = 0.016; },
    });
  }));

  const R = { power: true, entered: '', faults: 0, lockout: 0, sent: false, sending: false, message: '', index: 0 };
  function key(id) {
    if (!R.power) { tone(90, 0.05, 0.04, 'square'); return; }
    noise(2400 + Math.random() * 600, 0.035, 0.3, 3); tone(160, 0.04, 0.06, 'square');
    onKey?.(id);
    if (R.sent || R.sending) return;
    if (R.lockout > 0) { sfx.buzz(); return; }
    if (id === 'CLR') { R.entered = ''; R.message = ''; }
    else if (id === 'SEND') {
      if (R.entered.length < 5) { R.message = 'FIVE FIGURES REQUIRED'; sfx.buzz(); }
      else submit();
    } else if (R.entered.length < 5) { R.entered += id; R.message = ''; }
    draw();
  }
  function submit() {
    if (R.entered === orders[R.index].code) {
      R.sending = true;
      R.message = 'SENDING DOWN THE LINE…';
      chatter(2.6);
      const sentAt = R.index;
      setTimeout(() => {
        if (R.index !== sentAt || !R.sending) return;   // the night was reset meanwhile
        sfx.good();
        R.message = `RCVD. ${orders[sentAt].name} RELEASED. — CREW 7`;
        const last = sentAt === orders.length - 1;
        if (last) { R.sending = false; R.sent = true; draw(); onSent?.(); return; }
        draw(); onOrder?.(sentAt + 1, orders.length);
        // a moment to read the reply, then the next order comes up
        setTimeout(() => { if (R.index !== sentAt) return; R.sending = false; R.index++; R.entered = ''; R.faults = 0; draw(); }, 2200);
      }, 2700);
    } else {
      R.faults++;
      R.message = 'AUTHORISATION REFUSED';
      tone(160, 0.4, 0.1, 'sawtooth');
      onFault?.(R.faults, R.entered);
      if (R.faults >= 3) { R.lockout = 60; R.faults = 0; R.message = 'LINE LOCKED'; }
      R.entered = '';
    }
  }

  function draw() {
    const c = scr.ctx, w = SW, h = SH;
    if (!R.power) { c.fillStyle = '#040302'; c.fillRect(0, 0, w, h); scr.refresh(); return; }
    const I = info();
    c.fillStyle = '#120a04'; c.fillRect(0, 0, w, h);
    c.textAlign = 'left'; c.fillStyle = '#ffb040'; c.font = 'bold 26px "Courier New", monospace';
    c.fillText('LEDGER VII · RELAY R9 → THE WORKS', 28, 44);
    c.fillText(`DAY 1,797 · ${I.clock}`, 28, 78);
    c.fillStyle = '#6a4418'; c.fillRect(28, 92, w - 56, 3);
    c.font = '23px "Courier New", monospace'; c.fillStyle = '#ffc060';
    const lines = R.sent ? ['ALL FOUR ORDERS RELEASED TO THE WORKS.', 'THE LEDGER THANKS YOU, WREN CALLOW.', 'GET SOME SLEEP. YOU ARE WANTED FIT.'] : orders[R.index].lines;
    lines.forEach((l, i) => c.fillText(l, 28, 130 + i * 30));
    // how many are through: a lamp per order
    for (let i = 0; i < orders.length; i++) {
      const done = R.sent || i < R.index || (i === R.index && R.sending && R.message.startsWith('RCVD'));
      const cx = w - 52 - (orders.length - 1 - i) * 34, cy = 66;
      c.beginPath(); c.arc(cx, cy, 11, 0, Math.PI * 2);
      c.fillStyle = done ? '#ffd890' : i === R.index ? '#7a4a18' : '#2a1808'; c.fill();
      c.strokeStyle = '#c88a30'; c.lineWidth = 2; c.stroke();
    }
    // five figure windows
    for (let i = 0; i < 5; i++) {
      const bx = 84 + i * 122;
      c.fillStyle = '#2a1808'; c.fillRect(bx, 262, 96, 116);
      c.fillStyle = '#ffd890'; c.font = 'bold 86px "Courier New", monospace'; c.textAlign = 'center';
      c.fillText(R.entered[i] ?? (R.sent ? '' : '_'), bx + 48, 352);
    }
    c.textAlign = 'left'; c.font = 'bold 25px "Courier New", monospace';
    if (R.lockout > 0) { c.fillStyle = '#ff5a30'; c.fillText(`LINE LOCKED · ${Math.ceil(R.lockout)} S`, 28, 424); }
    else if (R.message) { c.fillStyle = R.sent || R.sending ? '#ffd890' : '#ff5a30'; c.fillText(R.message, 28, 424); }
    if (!R.sent) { c.fillStyle = '#c88a30'; c.font = '21px "Courier New", monospace'; c.fillText(`KEY THE CODE, THEN SEND · FAULTS: ${R.faults} OF 3`, 28, 462); }
    c.fillStyle = '#6a4418'; c.fillRect(28, 500, w - 56, 3);
    const alarm = I.status !== 'QUIET';
    c.fillStyle = alarm ? (I.flash ? '#ff5a30' : '#a02a10') : '#c88a30';
    c.font = `bold ${alarm ? 26 : 23}px "Courier New", monospace`;
    c.fillText(`YARD DOOR: ${I.status}`, 28, 548);
    for (let yy = 0; yy < h; yy += 4) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, yy, w, 2); }
    scr.refresh();
  }
  draw();

  return {
    group: g, screen: scr.mesh, badge, state: R, keys, key, draw,
    setPower(on) { R.power = on; draw(); },
    reset() { R.power = true; R.entered = ''; R.faults = 0; R.lockout = 0; R.sent = false; R.sending = false; R.message = ''; R.index = 0; draw(); },
    update(dt) {
      if (R.lockout > 0) { R.lockout -= dt; if (R.lockout <= 0) { R.lockout = 0; R.message = ''; } }
    },
  };
}
