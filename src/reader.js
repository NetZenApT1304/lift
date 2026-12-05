// Paper you can read: pages drawn on a canvas, shown on a book in your hand,
// or in a reading view in front of you (desktop click, or point and pull the trigger in VR).
import * as THREE from 'three';
import { makeScreen, wrapText } from './util.js';

export const PAGE_W = 600, PAGE_H = 780, RES = 2;

// Draw a page of writing: { heading, body, typed, sign }
export function drawPaper(g, page, { index = 0, count = 1, footer = '' } = {}) {
  g.setTransform(RES, 0, 0, RES, 0, 0);
  const face = page.typed ? '"Courier New", monospace' : 'Georgia, "Times New Roman", serif';
  g.fillStyle = page.typed ? '#efe6d0' : '#f2ead6';
  g.fillRect(0, 0, PAGE_W, PAGE_H);
  for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(120,90,40,${Math.random() * 0.04})`; g.fillRect(Math.random() * PAGE_W, Math.random() * PAGE_H, 2 + Math.random() * 5, 2 + Math.random() * 5); }
  const L = 56, TW = PAGE_W - L - 40;
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#1a140e'; g.font = `bold ${page.typed ? 30 : 34}px ${face}`;
  let y = 84;
  for (const l of wrapText(g, page.heading ?? '', TW)) { g.fillText(l, L, y); y += 38; }
  g.fillStyle = 'rgba(26,20,14,0.5)'; g.fillRect(L, y - 18, TW, 2);
  y += 22;
  const size = page.typed ? 24 : 27, lh = Math.round(size * 1.42);
  g.font = `${page.typed ? '' : 'italic '}${size}px ${face}`;
  g.fillStyle = page.typed ? '#16161c' : '#1c2440';
  for (const l of wrapText(g, page.body ?? '', TW)) { g.fillText(l, L, y); y += l ? lh : lh * 0.55; }
  if (page.sign) { g.font = `italic ${size}px ${face}`; g.textAlign = 'right'; g.fillText(page.sign, PAGE_W - 40, y + lh * 0.4); }
  g.textAlign = 'center'; g.fillStyle = 'rgba(40,30,20,0.6)'; g.font = 'bold 15px monospace';
  g.fillText(footer || (count > 1 ? `PAGE ${index + 1} OF ${count}` : ''), PAGE_W / 2, PAGE_H - 22);
  g.setTransform(1, 0, 0, 1, 0, 0);
}

// A page-sized screen you can redraw
export function pageScreen(w = 0.3) {
  const s = makeScreen(w, w * PAGE_H / PAGE_W, PAGE_W * RES, PAGE_H * RES);
  s.mesh.material.side = THREE.DoubleSide;
  return s;
}

// The reading view: one page floating in front of you.
// A "doc" is { pages: [...], draw?(g, i) } — draw overrides drawPaper for odd things (code card, tape).
export function makeReader(camera, scene) {
  const scr = pageScreen(0.34);
  scr.mesh.visible = false;
  scr.mesh.renderOrder = 10;
  scr.mesh.material.depthTest = false;
  scene.add(scr.mesh);
  const st = { doc: null, page: 0, onClose: null };
  const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _f = new THREE.Vector3();
  function draw() {
    const d = st.doc, n = d.pages.length, last = st.page >= n - 1;
    const footer = `${n > 1 ? `PAGE ${st.page + 1} OF ${n}  ·  ` : ''}CLICK / TRIGGER ${last ? 'TO CLOSE' : 'FOR NEXT PAGE'}`;
    if (d.draw) d.draw(scr.ctx, st.page, footer); else drawPaper(scr.ctx, d.pages[st.page], { index: st.page, count: n, footer });
    scr.refresh();
  }
  return {
    get open() { return !!st.doc; },
    get doc() { return st.doc; },
    get page() { return st.page; },
    show(doc, onClose) {
      st.doc = doc; st.page = 0; st.onClose = onClose ?? null;
      draw();
      // place it 0.45 m in front of your eyes, level, facing you
      camera.getWorldPosition(_p); camera.getWorldQuaternion(_q);
      _f.set(0, 0, -1).applyQuaternion(_q); _f.y = Math.max(-0.5, Math.min(0.3, _f.y)); _f.normalize();
      scr.mesh.position.copy(_p).addScaledVector(_f, 0.45);
      scr.mesh.lookAt(_p);
      scr.mesh.visible = true;
    },
    next() {
      if (!st.doc) return;
      if (st.page < st.doc.pages.length - 1) { st.page++; draw(); return; }
      this.close();
    },
    close() { if (!st.doc) return; st.doc = null; scr.mesh.visible = false; st.onClose?.(); },
    mesh: scr.mesh,
  };
}
