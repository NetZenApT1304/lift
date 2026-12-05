// Calder at night, seen through the key room's window: layered skyline cut-outs,
// the Stacks still burning on the left, smoke, and embers drifting past the glass.
import * as THREE from 'three';
import { canvasTexture } from './util.js';

function rand(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// One layer of skyline, drawn on a wide transparent canvas.
function skylineLayer({ seed, w = 2048, h = 512, base, minH, maxH, color, windows, chimneys, fireFrom = -1, fireTo = -1 }) {
  const r = rand(seed);
  return canvasTexture(w, h, (g) => {
    g.clearRect(0, 0, w, h);
    let x = 0;
    while (x < w) {
      const bw = 40 + r() * 110, bh = minH + r() * (maxH - minH);
      const top = h - base - bh;
      g.fillStyle = color;
      g.fillRect(x, top, bw, bh + base);
      // stepped roofs, gables and water towers
      const kind = r();
      if (kind < 0.25) { g.beginPath(); g.moveTo(x, top); g.lineTo(x + bw / 2, top - bw * 0.35); g.lineTo(x + bw, top); g.fill(); }
      else if (kind < 0.4) g.fillRect(x + bw * 0.2, top - 18, bw * 0.6, 18);
      else if (kind < 0.5) { g.fillRect(x + bw * 0.6, top - 34, 18, 34); g.fillRect(x + bw * 0.55, top - 40, 28, 8); }
      if (chimneys && r() < 0.45) g.fillRect(x + r() * bw * 0.8, top - 60 - r() * 90, 10 + r() * 8, 160);
      // lit windows: few now, the city is dying
      const burning = x > fireFrom && x < fireTo;
      for (let wy = top + 10; wy < h - base - 6; wy += 16) {
        for (let wx = x + 6; wx < x + bw - 8; wx += 13) {
          const p = r();
          if (burning && p < 0.35) { g.fillStyle = p < 0.12 ? '#ffd27a' : '#ff6a20'; g.fillRect(wx, wy, 6, 8); }
          else if (!burning && p < windows) { g.fillStyle = p < windows * 0.3 ? '#ffe2a0' : '#c8903a'; g.fillRect(wx, wy, 5, 7); }
        }
      }
      x += bw + r() * 6;
    }
  });
}

export function buildCity(scene) {
  const city = new THREE.Group();
  scene.add(city);

  // Sky: smoky dark at the top, fire-lit haze at the horizon
  const skyTex = canvasTexture(64, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#05060c'); grad.addColorStop(0.45, '#140b12'); grad.addColorStop(0.72, '#4a1a10'); grad.addColorStop(0.86, '#8a3410'); grad.addColorStop(1, '#2a0c06');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(260, 110), new THREE.MeshBasicMaterial({ map: skyTex, fog: false, depthWrite: false }));
  sky.position.set(0, 10, -120);
  city.add(sky);

  // Three skyline layers for parallax as you move about the room
  const layers = [
    { z: -100, w: 220, h: 55, y: 2, opts: { seed: 7, base: 30, minH: 90, maxH: 300, color: '#0e0a0e', windows: 0.03, chimneys: true, fireFrom: 200, fireTo: 820 } },
    { z: -60, w: 130, h: 32, y: -2, opts: { seed: 19, base: 20, minH: 60, maxH: 260, color: '#0a0709', windows: 0.05, chimneys: true, fireFrom: 350, fireTo: 760 } },
    { z: -30, w: 70, h: 17, y: -5, opts: { seed: 31, base: 10, minH: 40, maxH: 200, color: '#060405', windows: 0.08, chimneys: false } },
  ];
  for (const L of layers) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L.w, L.h), new THREE.MeshBasicMaterial({ map: skylineLayer(L.opts), transparent: true, fog: false, depthWrite: false }));
    m.position.set(0, L.y + L.h / 2 - 8, L.z);
    city.add(m);
  }

  // The fire over the Stacks: a big soft glow that flickers
  const glowTex = canvasTexture(256, 256, (g) => {
    const grad = g.createRadialGradient(128, 160, 0, 128, 160, 128);
    grad.addColorStop(0, 'rgba(255,150,60,0.9)'); grad.addColorStop(0.35, 'rgba(255,80,20,0.5)'); grad.addColorStop(1, 'rgba(120,20,0,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  });
  const glows = [];
  for (const [x, y, z, s] of [[-45, 0, -95, 60], [-30, -4, -58, 34], [-20, 4, -98, 40]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.7), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }));
    m.position.set(x, y, z - 1);
    city.add(m); glows.push(m);
  }

  // Smoke columns: dark billboards drifting upward
  const smokeTex = canvasTexture(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(30,16,14,0.75)'); grad.addColorStop(1, 'rgba(30,16,14,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  });
  const smoke = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: smokeTex, transparent: true, fog: false, depthWrite: false }));
    m.userData = { x: -50 + Math.random() * 40, z: -90 + Math.random() * 20, t: Math.random() };
    city.add(m); smoke.push(m);
  }

  // Embers blowing past the window
  const N = 160, pos = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) { pos.set([-12 + Math.random() * 24, -4 + Math.random() * 14, -4 - Math.random() * 20], i * 3); vel.push(0.5 + Math.random()); }
  const egeo = new THREE.BufferGeometry(); egeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const embers = new THREE.Points(egeo, new THREE.PointsMaterial({ color: 0xff8a30, size: 0.06, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  city.add(embers);

  return {
    update(dt, t) {
      glows.forEach((g, i) => { g.material.opacity = 0.7 + 0.2 * Math.sin(t * 2.3 + i * 2) + 0.1 * Math.sin(t * 7.1 + i); });
      for (const m of smoke) {
        const u = m.userData; u.t += dt * 0.025;
        if (u.t > 1) { u.t = 0; u.x = -50 + Math.random() * 40; }
        const s = 6 + u.t * 30;
        m.scale.set(s, s, 1);
        m.position.set(u.x + u.t * 18, -2 + u.t * 40, u.z);
        m.material.opacity = Math.sin(u.t * Math.PI) * 0.9;
      }
      for (let i = 0; i < N; i++) {
        pos[i * 3] += dt * (1.2 + vel[i]);
        pos[i * 3 + 1] += dt * (0.3 * vel[i] + Math.sin(t * 2 + i) * 0.2);
        if (pos[i * 3] > 12 || pos[i * 3 + 1] > 10) { pos[i * 3] = -12; pos[i * 3 + 1] = -4 + Math.random() * 8; }
      }
      egeo.attributes.position.needsUpdate = true;
    },
  };
}
