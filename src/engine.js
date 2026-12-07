// The records engine: an amber screen and a brass keyboard on the key room desk.
// Type a name, an account number or a day; pick a record with the arrows; OPEN to read it.
// Every key is loud.
import * as THREE from 'three';
import { lit, makeScreen, box, wrapText } from './util.js';
import { register } from './interact.js';
import { noise, tone } from './audio.js';
import { search } from './records.js';

const SW = 1024, SH = 700;          // screen canvas
const ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

export function buildEngine({ parent, x, y, z, mats, found, onKey }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const body = lit({ color: 0x2a2620 });
  // the screen housing
  box(g, 0.66, 0.48, 0.32, 0, 0.3, -0.16, body);
  box(g, 0.7, 0.04, 0.36, 0, 0.04, -0.16, mats.trim);
  const scr = makeScreen(0.56, 0.383, SW, SH);
  scr.mesh.position.set(0, 0.31, 0.002);
  g.add(scr.mesh);
  const glow = new THREE.PointLight(0xffa040, 0.9, 3.2, 1.6);
  glow.position.set(0, 0.35, 0.3);
  g.add(glow);

  // ---- the keyboard, tilted towards you ----
  const kb = new THREE.Group();
  kb.position.set(0, 0.02, 0.19);
  kb.rotation.x = 0.18;
  g.add(kb);
  box(kb, 0.5, 0.025, 0.24, 0, 0, 0, body);
  const keyMat = lit({ color: 0x7a5a26, emissive: 0x140c02 });
  const capMat = (txt, w) => {
    const c = document.createElement('canvas'); c.width = Math.round(64 * w / 0.034); c.height = 64;
    const k = c.getContext('2d');
    k.fillStyle = '#d8c8a0'; k.fillRect(0, 0, c.width, 64);
    k.strokeStyle = '#7a5a26'; k.lineWidth = 6; k.strokeRect(3, 3, c.width - 6, 58);
    k.fillStyle = '#1a1006'; k.font = `bold ${txt.length > 2 ? 22 : 34}px monospace`; k.textAlign = 'center'; k.textBaseline = 'middle';
    k.fillText(txt, c.width / 2, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: t });
  };
  const keys = [];
  const P = 0.04;
  function addKey(id, txt, kx, kz, w = 0.034) {
    const k = new THREE.Group();
    k.position.set(kx, 0.02, kz);
    kb.add(k);
    box(k, w, 0.014, 0.034, 0, 0, 0, keyMat);
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.004, 0.03).rotateX(-Math.PI / 2), capMat(txt, w));
    cap.position.y = 0.0075;
    k.add(cap);
    const pressPoint = new THREE.Object3D(); pressPoint.position.y = 0.012; k.add(pressPoint);
    const it = register({
      obj: k, hint: `Key: ${txt}`, clickMeshes: [cap], pressPoint, pressReach: 0.022, engineKey: true,
      press() { k.position.y = 0.012; press(id); },
      unpress() { k.position.y = 0.02; },
    });
    keys.push({ id, k, it });
  }
  ROWS.forEach((row, r) => {
    const off = [0, 0.004, 0.014, 0.03][r];
    [...row].forEach((ch, i) => addKey(ch, ch, -0.18 + off + i * P, -0.085 + r * P));
  });
  addKey('BACK', 'DEL', 0.205, -0.005, 0.06);
  addKey(' ', 'SPACE', -0.03, 0.075, 0.16);
  addKey('UP', '▲', 0.11, 0.075);
  addKey('DOWN', '▼', 0.15, 0.075);
  addKey('ENTER', 'OPEN', 0.205, 0.035, 0.06);
  addKey('ESC', 'BACK', 0.205, 0.075, 0.06);

  // the screen itself is clickable: pick a result line, or focus the keyboard on desktop
  const screenIt = register({ obj: scr.mesh, hint: 'Records engine (click to type)', clickMeshes: [scr.mesh], screen: true });

  // ---- state ----
  const S = { power: true, mode: 'search', query: '', results: [], sel: 0, rec: null, scroll: 0, searches: [] };
  function press(id) {
    if (!S.power) { tone(90, 0.05, 0.04, 'square'); return; }
    // loud: a clack, and the Burned hear it
    noise(2600 + Math.random() * 800, 0.04, 0.35, 3); tone(140, 0.05, 0.08, 'square');
    onKey?.(id);
    if (S.mode === 'search') {
      if (id === 'BACK') S.query = S.query.slice(0, -1);
      else if (id === 'UP') S.sel = Math.max(0, S.sel - 1);
      else if (id === 'DOWN') S.sel = Math.min(S.results.length - 1, S.sel + 1);
      else if (id === 'ENTER') { if (S.results[S.sel]) openRecord(S.results[S.sel]); }
      else if (id === 'ESC') { S.query = ''; }
      else if (id.length === 1 && S.query.length < 28) S.query += id;
      if (['UP', 'DOWN', 'ENTER'].indexOf(id) < 0) { S.results = search(S.query); S.sel = 0; if (S.query.trim()) S.searches.push(S.query); }
    } else {
      if (id === 'UP') S.scroll = Math.max(0, S.scroll - 3);
      else if (id === 'DOWN') S.scroll = Math.min(Math.max(0, recLines().length - LINES), S.scroll + 3);
      else if (id === 'ESC' || id === 'BACK') { S.mode = 'search'; }
    }
    draw();
  }
  function openRecord(r) { S.mode = 'record'; S.rec = r; S.scroll = 0; found.add(r.id); }
  const LINES = 15;
  let wrapped = null;
  function recLines() {
    if (wrapped && wrapped.rec === S.rec) return wrapped.lines;
    const c = scr.ctx; c.font = '30px "Courier New", monospace';
    wrapped = { rec: S.rec, lines: wrapText(c, S.rec.body, SW - 100) };
    return wrapped.lines;
  }

  let blink = 0;
  function draw() {
    const c = scr.ctx;
    if (!S.power) { c.fillStyle = '#040302'; c.fillRect(0, 0, SW, SH); scr.refresh(); return; }
    c.fillStyle = '#120a04'; c.fillRect(0, 0, SW, SH);
    c.fillStyle = '#ffb040'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    c.font = 'bold 26px "Courier New", monospace';
    c.fillText('CONCORDAT RECORDS ENGINE · LIFT HEAD R9', 40, 48);
    c.fillStyle = '#6a4418'; c.fillRect(40, 62, SW - 80, 3);
    if (S.mode === 'search') {
      c.fillStyle = '#ffd890'; c.font = 'bold 40px "Courier New", monospace';
      c.fillText(`SEARCH: ${S.query}${blink < 0.5 ? '_' : ' '}`, 40, 122);
      c.font = '28px "Courier New", monospace';
      if (!S.query.trim()) {
        c.fillStyle = '#c88a30';
        ['TYPE A NAME, AN ACCOUNT NUMBER OR A DAY.', '', '▲ ▼ TO PICK A RECORD, OPEN TO READ IT.', 'DEL TO RUB OUT. BACK TO CLEAR.', '', `RECORDS READ: ${found.size}`].forEach((l, i) => c.fillText(l, 40, 190 + i * 40));
      } else if (!S.results.length) {
        c.fillStyle = '#c88a30'; c.fillText('NO RECORDS MATCH.', 40, 190);
      } else {
        c.fillStyle = '#c88a30'; c.fillText(`${S.results.length} RECORD${S.results.length > 1 ? 'S' : ''}`, 40, 176);
        S.results.slice(0, 11).forEach((r, i) => {
          const yy = 222 + i * 42;
          if (i === S.sel) { c.fillStyle = '#ffb040'; c.fillRect(32, yy - 30, SW - 64, 40); c.fillStyle = '#120a04'; } else c.fillStyle = found.has(r.id) ? '#c88a30' : '#ffd890';
          c.fillText(`${r.kind} · ${r.title}`.slice(0, 60), 44, yy);
        });
      }
    } else {
      const r = S.rec;
      c.fillStyle = '#ffd890'; c.font = 'bold 32px "Courier New", monospace';
      c.fillText(`${r.kind} · ${r.title}`.slice(0, 54), 40, 110);
      c.font = '30px "Courier New", monospace'; c.fillStyle = '#ffc060';
      const lines = recLines();
      lines.slice(S.scroll, S.scroll + LINES).forEach((l, i) => c.fillText(l, 40, 162 + i * 34));
      c.fillStyle = '#c88a30'; c.font = '22px "Courier New", monospace';
      c.fillText(`${lines.length > LINES ? '▲ ▼ TO SCROLL · ' : ''}BACK TO RETURN TO THE SEARCH`, 40, SH - 24);
    }
    for (let yy = 0; yy < SH; yy += 4) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, yy, SW, 2); }
    scr.refresh();
  }
  draw();

  // pointing at a result line opens it
  function clickAt(uv) {
    if (!uv || !S.power) return;
    if (S.mode !== 'search' || !S.results.length) return;
    const py = (1 - uv.y) * SH, i = Math.floor((py - 192) / 42);
    if (i >= 0 && i < Math.min(11, S.results.length)) {
      noise(2600, 0.04, 0.3, 3); onKey?.('CLICK');
      if (S.sel === i) openRecord(S.results[i]); else S.sel = i;
      draw();
    }
  }
  screenIt.clickAt = clickAt;

  return {
    group: g, screenIt, state: S, press, draw,
    keyFromKeyboard(e) {
      const k = e.key;
      if (k === 'Backspace') press('BACK');
      else if (k === 'Enter') press('ENTER');
      else if (k === 'ArrowUp') press('UP');
      else if (k === 'ArrowDown') press('DOWN');
      else if (k === ' ') press(' ');
      else if (/^[a-z0-9]$/i.test(k)) press(k.toUpperCase());
      else return false;
      return true;
    },
    setPower(on) { S.power = on; glow.visible = on; draw(); },
    reset() { S.power = true; glow.visible = true; S.mode = 'search'; S.query = ''; S.results = []; S.sel = 0; S.rec = null; draw(); },
    update(dt) { const was = blink < 0.5; blink = (blink + dt) % 1; if (was !== (blink < 0.5) && S.mode === 'search') draw(); if (S.power) glow.intensity = 0.85 + Math.random() * 0.06; },
  };
}
