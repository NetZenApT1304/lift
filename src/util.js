// Small shared helpers: cheap materials, canvas textures, in-world screens, text wrapping.
import * as THREE from 'three';

// Lambert shading is much cheaper than physically based materials on a standalone headset.
export function lit(params = {}) {
  const { roughness, metalness, ...rest } = params;
  return new THREE.MeshLambertMaterial(rest);
}

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// A flat panel whose canvas can be redrawn (terminal screens, labels, paper).
export function makeScreen(w, h, cw, ch, { basic = true, transparent = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = cw; canvas.height = ch;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = basic ? new THREE.MeshBasicMaterial({ map: tex, transparent, fog: false }) : lit({ map: tex, transparent });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  return { mesh, canvas, ctx: canvas.getContext('2d'), tex, refresh() { tex.needsUpdate = true; } };
}

export function wrapText(g, text, maxWidth) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (g.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

export function speckle(g, w, h, n, colors) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[i % colors.length];
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Box / cylinder helpers that add straight to a parent.
export function box(parent, w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
export function cyl(parent, r, len, x, y, z, mat, seg = 16, r2 = r) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, len, seg), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// A label painted on a plane: plates, stencils, signs.
export function label(w, h, cw, draw, opts) {
  const s = makeScreen(w, h, cw, Math.round(cw * h / w), opts);
  draw(s.ctx, s.canvas.width, s.canvas.height);
  s.refresh();
  return s.mesh;
}
