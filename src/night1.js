// Night one, Ledger day 1,797: the foreclosure lock has cut the station's power.
// Find the standing orders, open the cell cabinet, seat the cell, patch two circuits,
// read the tape, and tap the relay group down to the Works.
import * as THREE from 'three';
import { lit, makeScreen, box, cyl, label, canvasTexture } from './util.js';
import { block, surfaces, mats } from './room.js';
import { register, makeCarry, makeSlide, makeHinge, makeSnap, meshesOf } from './interact.js';
import { sfx, tone, sounderOn, sounderOff, chatter, setHum } from './audio.js';
import { MORSE, FROM_MORSE, NIGHT1, MANUAL, TAPE_ORDER, TAPE_REPLY } from './content.js';
import { drawPaper, pageScreen, PAGE_W, PAGE_H, RES } from './reader.js';

export function buildNight1({ scene, camera, reader, lamp, onComplete, speak }) {
  const S = {
    started: performance.now(),
    cellSeated: false,
    sockets: {},              // circuit name -> plug item
    powered: { KEY: false, PRINTER: false, LAMP: false, LEDGER: false },
    irregularities: 0,
    combo: [0, 0, 0],
    unlocked: false,
    printed: 0,               // lines of tape printed so far
    printQueue: 0,            // lines waiting to print
    sent: '',                 // letters of the group sent so far
    current: '',              // dots and dashes of the letter being keyed
    heard: '',                // what the sounder dial last decoded
    groupSent: false,
    replyDone: false,
    complete: false,
  };
  const root = new THREE.Group();
  scene.add(root);
  const wood = lit({ color: 0x3a2618 });
  const woodDark = lit({ color: 0x24170e });
  const brass = mats.brass;
  const iron = mats.iron;
  const blackMat = lit({ color: 0x141210 });

  // ======================================================================
  // The desk under the window
  // ======================================================================
  const desk = new THREE.Group();
  desk.position.set(0, 0, -1.45);
  root.add(desk);
  const TOP = 0.78;
  box(desk, 1.7, 0.05, 0.62, 0, TOP - 0.025, 0, wood);                       // top
  box(desk, 0.05, TOP - 0.05, 0.58, -0.82, (TOP - 0.05) / 2, 0, woodDark);    // left side
  box(desk, 0.05, TOP - 0.05, 0.58, 0.82, (TOP - 0.05) / 2, 0, woodDark);     // right side
  box(desk, 1.6, 0.5, 0.03, 0, 0.45, -0.28, woodDark);                        // back panel
  box(desk, 0.05, 0.62, 0.58, 0.18, 0.38, 0, woodDark);                       // drawer pedestal wall
  box(desk, 0.6, 0.02, 0.56, 0.5, 0.52, 0, woodDark);                         // drawer runner shelf
  surfaces.push({ x0: -0.85, z0: -1.76, x1: 0.85, z1: -1.14, y: TOP });
  block(-0.85, -1.8, 0.85, -1.14);

  // ---- Drawer, holding the standing orders ----
  const drawer = new THREE.Group();
  drawer.position.set(0.5, 0.62, 0.0);
  desk.add(drawer);
  box(drawer, 0.56, 0.015, 0.5, 0, -0.05, 0, woodDark);                       // floor
  box(drawer, 0.015, 0.1, 0.5, -0.27, 0, 0, woodDark);
  box(drawer, 0.015, 0.1, 0.5, 0.27, 0, 0, woodDark);
  box(drawer, 0.56, 0.1, 0.015, 0, 0, -0.25, woodDark);
  box(drawer, 0.6, 0.13, 0.025, 0, 0, 0.27, wood);                            // front
  const drawerHandle = new THREE.Group();
  drawerHandle.position.set(0, 0, 0.3);
  drawer.add(drawerHandle);
  box(drawerHandle, 0.14, 0.022, 0.022, 0, 0, 0.012, brass);
  box(drawerHandle, 0.2, 0.08, 0.06, 0, 0, 0.0, new THREE.MeshBasicMaterial({ visible: false }));   // easier to hit
  const drawerIt = register(makeSlide({ obj: drawer, axis: new THREE.Vector3(0, 0, 1), min: 0, max: 0.36, handle: drawerHandle, hint: 'Desk drawer' }));

  // ---- The standing orders (a book) ----
  const book = new THREE.Group();
  const coverTex = canvasTexture(256, 360, (g, w, h) => {
    g.fillStyle = '#2a3a2a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c8a860'; g.lineWidth = 5; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#d8b870'; g.textAlign = 'center';
    g.font = 'bold 30px Georgia'; g.fillText(MANUAL.cover[0], w / 2, 120); g.fillText(MANUAL.cover[1], w / 2, 160);
    g.font = 'italic 20px Georgia'; g.fillText(MANUAL.cover[2], w / 2, 220);
    g.font = 'bold 16px monospace'; g.fillText('CONCORDAT TELEGRAPH', w / 2, 320);
  });
  const bookBody = box(book, 0.16, 0.03, 0.22, 0, 0.015, 0, [lit({ color: 0x2a3a2a }), lit({ color: 0x2a3a2a }), lit({ map: coverTex }), lit({ color: 0x2a3a2a }), lit({ color: 0xe8dcc0 }), lit({ color: 0x2a3a2a })]);
  bookBody.material[2].map.rotation = 0;
  // pages shown on the book while you hold it in VR
  const bookPage = pageScreen(0.26);
  bookPage.mesh.visible = false;
  scene.add(bookPage.mesh);
  let bookIdx = 0;
  const manualDoc = { pages: MANUAL.pages };
  function drawBookPage() {
    drawPaper(bookPage.ctx, MANUAL.pages[bookIdx], { index: bookIdx, count: MANUAL.pages.length, footer: `PAGE ${bookIdx + 1} OF ${MANUAL.pages.length}  ·  TRIGGER: NEXT PAGE` });
    bookPage.refresh();
  }
  book.position.set(-0.08, -0.042, 0.02);
  book.rotation.y = 0.2;
  drawer.add(book);
  const bookIt = register(makeCarry({
    obj: book, hint: 'Standing orders (read)', restHeight: 0,
    canGrab: () => drawerIt.t > 0.2 || book.parent !== drawer,
    deskPose: { pos: new THREE.Vector3(0, 0, 0) },
    onPickup: (it, hand) => { if (!hand.isDesk) { drawBookPage(); bookPage.mesh.visible = true; } },
    onDrop: () => { bookPage.mesh.visible = false; },
    trigger: () => { bookIdx = (bookIdx + 1) % MANUAL.pages.length; drawBookPage(); sfx.slide(); },
  }));
  bookIt.read = () => manualDoc;      // desktop: clicking it opens the reading view instead of carrying it
  const _bp = new THREE.Vector3(), _cp = new THREE.Vector3();
  function updateBook() {
    if (!bookPage.mesh.visible) return;
    if (!bookIt.holder || bookIt.holder.isDesk) { bookPage.mesh.visible = false; return; }
    book.getWorldPosition(_bp);
    camera.getWorldPosition(_cp);
    bookPage.mesh.position.copy(_bp).add(new THREE.Vector3(0, 0.16, 0));
    bookPage.mesh.lookAt(_cp);
  }

  // ---- Telegraph key ----
  const keyBase = new THREE.Group();
  keyBase.position.set(0.12, TOP, 0.06);
  desk.add(keyBase);
  box(keyBase, 0.12, 0.018, 0.2, 0, 0.009, 0, woodDark);
  box(keyBase, 0.03, 0.03, 0.03, 0, 0.033, 0.03, brass);                      // pivot block
  const lever = new THREE.Group();
  lever.position.set(0, 0.045, 0.03);
  keyBase.add(lever);
  box(lever, 0.014, 0.01, 0.16, 0, 0, 0.04, brass);
  const knob = cyl(lever, 0.022, 0.014, 0, 0.012, 0.11, blackMat, 18);
  cyl(lever, 0.006, 0.02, 0, -0.012, -0.05, brass, 8);                         // spring post
  box(keyBase, 0.02, 0.008, 0.02, 0, 0.022, 0.15, brass);                       // contact
  const keyPress = new THREE.Object3D();
  keyPress.position.set(0, 0.02, 0.11);
  lever.add(keyPress);
  const keyHit = box(keyBase, 0.09, 0.07, 0.1, 0, 0.05, 0.12, new THREE.MeshBasicMaterial({ visible: false }));

  // The sounder dial: what the line heard
  const dial = makeScreen(0.22, 0.11, 512, 256);
  dial.mesh.position.set(0.12, TOP + 0.09, -0.12);
  dial.mesh.rotation.x = -0.5;
  desk.add(dial.mesh);
  box(desk, 0.24, 0.13, 0.02, 0.12, TOP + 0.09 - 0.006, -0.135, woodDark).rotation.x = -0.5;
  box(desk, 0.02, 0.06, 0.02, 0.12, TOP + 0.03, -0.15, brass);
  function drawDial() {
    const g = dial.ctx, w = 512, h = 256;
    const live = S.powered.KEY;
    g.fillStyle = live ? '#1a1206' : '#0a0806'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6a5020'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!live) { g.fillStyle = '#3a2a14'; g.font = 'bold 34px monospace'; g.fillText('LINE DEAD', w / 2, h / 2); dial.refresh(); return; }
    g.fillStyle = '#c89a40'; g.font = 'bold 24px monospace'; g.fillText('SOUNDER · LINE 2 TO THE WORKS', w / 2, 36);
    if (S.groupSent) {
      g.fillStyle = '#ffd890'; g.font = 'bold 40px monospace'; g.fillText(`SENT: ${NIGHT1.group}`, w / 2, 112);
      g.fillStyle = '#c89a40'; g.font = 'bold 24px monospace'; g.fillText(S.replyDone ? 'THE WORKS HAVE ANSWERED' : 'WAIT FOR THE REPLY ON THE PRINTER', w / 2, 190);
    } else {
      g.fillStyle = '#ffd890'; g.font = 'bold 64px monospace';
      g.fillText(S.current.replace(/\./g, '·').replace(/-/g, '–') || ' ', w / 2, 110);
      g.font = 'bold 28px monospace'; g.fillStyle = '#c89a40';
      g.fillText(`HEARD: ${S.heard || '—'}    SENT: ${S.sent || '—'}`, w / 2, 190);
    }
    dial.refresh();
  }

  const keyIt = register({
    obj: keyBase, hint: 'Telegraph key (hold to tap)', clickMeshes: [keyHit, ...meshesOf(lever)],
    pressPoint: keyPress, pressReach: 0.07,
    down: false, t0: 0, lastUp: 0,
    press() {
      if (this.down) return;
      this.down = true; this.t0 = performance.now();
      lever.rotation.x = 0.08; sfx.click();
      if (S.powered.KEY && !S.groupSent) sounderOn();
    },
    unpress() {
      if (!this.down) return;
      this.down = false; lever.rotation.x = 0; sfx.click(); sounderOff();
      if (!S.powered.KEY || S.groupSent) return;
      const dur = performance.now() - this.t0;
      S.current += dur < 240 ? '.' : '-';
      if (S.current.length > 5) S.current = S.current.slice(-5);
      this.lastUp = performance.now();
      drawDial();
    },
    update() {
      if (this.down || !S.current || !S.powered.KEY || S.groupSent) return;
      if (performance.now() - this.lastUp > 800) letterDone();
    },
  });
  function letterDone() {
    const letter = FROM_MORSE[S.current] ?? '?';
    S.heard = letter; S.current = '';
    const want = NIGHT1.group[S.sent.length];
    if (letter === want) {
      S.sent += letter; tone(880, 0.08, 0.05);
      if (S.sent === NIGHT1.group) groupSent();
    } else {
      S.sent = ''; sfx.buzz();
    }
    drawDial();
  }
  function groupSent() {
    S.groupSent = true; sounderOff();
    sfx.good();
    setTimeout(() => { S.printQueue += TAPE_REPLY.length; }, 2500);
  }

  // ---- Code card, standing on the desk ----
  const CODE_DOC = {
    pages: [{}],
    draw(g, _i, footer) {
      g.setTransform(RES, 0, 0, RES, 0, 0);
      g.fillStyle = '#e8dcbc'; g.fillRect(0, 0, PAGE_W, PAGE_H);
      g.fillStyle = '#1a140e'; g.textAlign = 'center'; g.font = 'bold 30px Georgia'; g.fillText('CONCORDAT CODE CARD', PAGE_W / 2, 60);
      g.font = 'italic 18px Georgia'; g.fillText('short press ·   long press –', PAGE_W / 2, 92);
      g.textAlign = 'left';
      const keys = Object.keys(MORSE);
      keys.forEach((k, i) => {
        const col = i < 13 ? 0 : 1, row = i % 13;
        const x = 60 + col * 280, y = 150 + row * 44;
        g.font = 'bold 30px "Courier New", monospace'; g.fillStyle = '#7a1a10'; g.fillText(k, x, y);
        g.font = 'bold 30px "Courier New", monospace'; g.fillStyle = '#1a140e'; g.fillText(MORSE[k].replace(/\./g, '·').replace(/-/g, '–'), x + 50, y);
      });
      g.textAlign = 'center'; g.fillStyle = 'rgba(40,30,20,0.6)'; g.font = 'bold 15px monospace'; g.fillText(footer ?? '', PAGE_W / 2, PAGE_H - 22);
      g.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
  const card = pageScreen(0.2);
  CODE_DOC.draw(card.ctx, 0, ''); card.refresh();
  card.mesh.material = lit({ map: card.tex, side: THREE.DoubleSide });
  const cardGroup = new THREE.Group();
  cardGroup.position.set(0.5, TOP, -0.1);
  desk.add(cardGroup);
  card.mesh.position.set(0, 0.13, 0);
  card.mesh.rotation.x = -0.25;
  cardGroup.add(card.mesh);
  box(cardGroup, 0.2, 0.02, 0.05, 0, 0.01, 0.03, woodDark);                     // little stand
  cardGroup.rotation.y = -0.25;
  register({ obj: cardGroup, hint: 'Code card (read)', clickMeshes: [card.mesh], read: () => CODE_DOC });

  // ---- Tape printer ----
  const printer = new THREE.Group();
  printer.position.set(-0.45, TOP, -0.08);
  printer.rotation.y = 0.15;
  desk.add(printer);
  box(printer, 0.26, 0.14, 0.2, 0, 0.07, 0, iron);
  box(printer, 0.27, 0.02, 0.21, 0, 0.145, 0, brass);
  box(printer, 0.1, 0.012, 0.02, 0, 0.155, 0.03, blackMat);                      // slot
  cyl(printer, 0.04, 0.03, -0.1, 0.17, -0.04, brass, 16).rotation.z = Math.PI / 2; // paper roll
  const printerLamp = new THREE.MeshBasicMaterial({ color: 0x301008 });
  cyl(printer, 0.012, 0.01, 0.09, 0.07, 0.101, printerLamp, 10).rotation.x = Math.PI / 2;
  const recv = label(0.12, 0.03, 256, (g, w, h) => { g.fillStyle = '#c8a860'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1006'; g.font = 'bold 34px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RECEIVER', w / 2, h / 2); }, { basic: false });
  recv.position.set(-0.04, 0.08, 0.101);
  printer.add(recv);
  // the tape: rises out of the slot on a wire guide, revealed a line at a time
  const TAPE_LINES = TAPE_ORDER.concat(TAPE_REPLY);
  const LINE_H = 0.0145, TAPE_W = 0.11, MAXL = TAPE_LINES.length;
  const tapeCanvas = document.createElement('canvas');
  tapeCanvas.width = 420; tapeCanvas.height = Math.round(420 * (MAXL * LINE_H + 0.02) / TAPE_W);
  const tapeTex = new THREE.CanvasTexture(tapeCanvas); tapeTex.colorSpace = THREE.SRGBColorSpace; tapeTex.anisotropy = 4;
  {
    const g = tapeCanvas.getContext('2d'), w = tapeCanvas.width, h = tapeCanvas.height;
    g.fillStyle = '#efe8d4'; g.fillRect(0, 0, w, h);
    const lh = (h - 40) / MAXL;
    g.fillStyle = '#16120e'; g.font = `bold ${Math.min(Math.round(lh * 0.66), 33)}px "Courier New", monospace`; g.textBaseline = 'middle';
    TAPE_LINES.forEach((l, i) => g.fillText(l, 14, 20 + lh * (i + 0.5)));
    tapeTex.needsUpdate = true;
  }
  const TAPE_FULL = MAXL * LINE_H + 0.02;
  const tapeGeo = new THREE.PlaneGeometry(TAPE_W, TAPE_FULL).translate(0, TAPE_FULL / 2, 0);
  const tapeMesh = new THREE.Mesh(tapeGeo, lit({ map: tapeTex, side: THREE.DoubleSide }));
  tapeMesh.position.set(0, 0.155, 0.03);
  tapeMesh.rotation.x = -0.12;
  printer.add(tapeMesh);
  function setTape(lines) {
    const p = Math.max(0.0001, (lines * LINE_H + (lines ? 0.02 : 0)) / TAPE_FULL);
    tapeMesh.scale.y = p;
    tapeTex.repeat.set(1, p); tapeTex.offset.set(0, 1 - p);
    tapeMesh.visible = lines > 0;
  }
  setTape(0);
  const TAPE_DOC = {
    pages: [{}],
    draw(g, _i, footer) {
      g.setTransform(RES, 0, 0, RES, 0, 0);
      g.fillStyle = '#3a3028'; g.fillRect(0, 0, PAGE_W, PAGE_H);
      g.fillStyle = '#efe8d4'; g.fillRect(110, 20, PAGE_W - 220, PAGE_H - 80);
      g.fillStyle = '#16120e'; g.font = 'bold 26px "Courier New", monospace'; g.textAlign = 'left'; g.textBaseline = 'middle';
      TAPE_LINES.slice(0, S.printed).forEach((l, i) => g.fillText(l, 130, 50 + i * 38));
      if (!S.printed) { g.textAlign = 'center'; g.fillText('(blank)', PAGE_W / 2, 200); }
      g.textAlign = 'center'; g.fillStyle = 'rgba(240,230,210,0.7)'; g.font = 'bold 15px monospace'; g.fillText(footer ?? '', PAGE_W / 2, PAGE_H - 22);
      g.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
  register({ obj: tapeMesh, hint: 'Printer tape (read)', clickMeshes: [tapeMesh], read: () => TAPE_DOC });
  let printT = 0;
  function updatePrinter(dt) {
    if (!S.powered.PRINTER || S.printQueue <= 0) return;
    printT += dt;
    if (printT > 0.35) {
      printT = 0;
      S.printed++; S.printQueue--;
      setTape(S.printed);
      chatter(0.3);
      if (S.printQueue === 0 && S.printed >= TAPE_LINES.length && !S.replyDone) replyPrinted();
    }
  }
  function replyPrinted() {
    S.replyDone = true; drawDial();
    setTimeout(() => { S.complete = true; speak?.('Relay recorded. Thank you, Wren Callow.'); onComplete?.(S); }, 3000);
  }

  // ======================================================================
  // The Ledger terminal on the left wall
  // ======================================================================
  const term = new THREE.Group();
  term.position.set(-2.5, 0, -0.85);
  term.rotation.y = Math.PI / 2;
  root.add(term);
  box(term, 0.62, 0.5, 0.34, 0, 1.45, 0.17, lit({ color: 0x2a2620 }));          // housing
  box(term, 0.7, 0.06, 0.4, 0, 1.17, 0.2, woodDark);                            // shelf
  box(term, 0.06, 0.3, 0.06, 0, 1.0, 0.1, iron);
  const tscr = makeScreen(0.5, 0.36, 640, 460);
  tscr.mesh.position.set(0, 1.46, 0.345);
  term.add(tscr.mesh);
  const badge = label(0.24, 0.06, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h); grad.addColorStop(0, '#b8924a'); grad.addColorStop(1, '#8a6a30');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a1c08'; g.font = 'bold 64px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LEDGER  VII', w / 2, h / 2 + 4);
  }, { basic: false });
  badge.position.set(0, 1.235, 0.345);
  term.add(badge);
  block(-2.5, -1.15, -2.1, -0.55);
  function drawTerminal() {
    const g = tscr.ctx, w = 640, h = 460;
    g.fillStyle = S.powered.LEDGER ? '#120a04' : '#080706'; g.fillRect(0, 0, w, h);
    if (!S.powered.LEDGER) {
      g.fillStyle = '#1a1612'; g.font = 'bold 26px monospace'; g.textAlign = 'center'; g.fillText('LEDGER VII', w / 2, h / 2 - 10);
      g.font = '18px monospace'; g.fillText('(no power)', w / 2, h / 2 + 24);
      tscr.refresh(); return;
    }
    g.textAlign = 'left'; g.fillStyle = '#ffb040'; g.font = 'bold 26px monospace';
    const lines = ['LEDGER VII  //  RELAY HOUSE 9', '', 'FORECLOSURE LOCK IN FORCE', 'STATION POWER: SUSPENDED', '', 'UNAUTHORISED DRAW ON', 'EMERGENCY CELL DETECTED.', '', `IRREGULARITIES RECORDED: ${S.irregularities}`, '', 'THE LEDGER THANKS YOU', 'FOR YOUR CANDOUR.'];
    lines.forEach((l, i) => { g.fillStyle = i === 8 ? '#ff5a30' : '#ffb040'; g.fillText(l, 36, 52 + i * 33); });
    for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, w, 2); }
    tscr.refresh();
  }
  register({ obj: badge, hint: 'Ledger terminal', clickMeshes: [badge, tscr.mesh], read: () => ({ pages: [{ heading: 'Ledger terminal', typed: true, body: 'A brass badge under the dark screen reads:\n\nLEDGER  VII\n\nThe Ledger this relay serves.' }] }) });

  // ======================================================================
  // Junction panel and cell cradle on the right wall
  // ======================================================================
  const panel = new THREE.Group();
  panel.position.set(2.5, 0, -0.55);
  panel.rotation.y = -Math.PI / 2;
  root.add(panel);
  const PW = 0.62, PH = 0.78, PY = 1.0, PD = 0.14;
  box(panel, PW, PH, 0.02, 0, PY + PH / 2, 0.01, iron);                          // back
  box(panel, 0.02, PH, PD, -PW / 2, PY + PH / 2, PD / 2, iron);
  box(panel, 0.02, PH, PD, PW / 2, PY + PH / 2, PD / 2, iron);
  box(panel, PW, 0.02, PD, 0, PY + PH, PD / 2, iron);
  box(panel, PW, 0.02, PD, 0, PY, PD / 2, iron);
  const face = label(PW - 0.04, PH - 0.04, 512, (g, w, h) => {
    g.fillStyle = '#2e2c28'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8a860'; g.font = 'bold 30px monospace'; g.textAlign = 'center';
    g.fillText('JUNCTION PANEL B', w / 2, 46);
    g.font = '18px monospace'; g.fillStyle = '#a89070'; g.fillText('EMERGENCY CELL CIRCUITS', w / 2, 74);
    g.fillStyle = '#e0d0b0'; g.font = 'bold 22px monospace';
    ['KEY', 'PRINTER', 'LAMP', 'LEDGER'].forEach((n, i) => g.fillText(n, w * (0.17 + i * 0.22), h * 0.27));
    g.fillStyle = '#a89070'; g.font = '18px monospace'; g.fillText('CELL LEADS', w / 2, h * 0.67);
    g.fillText('CELL', w * 0.86, h * 0.9);
    g.strokeStyle = '#6a5a40'; g.lineWidth = 2; g.strokeRect(14, 100, w - 28, h * 0.23);
  }, { basic: false });
  face.position.set(0, PY + PH / 2, 0.022);
  panel.add(face);
  // indicator: lit when the cell is seated
  const cellLampMat = new THREE.MeshBasicMaterial({ color: 0x1a1006 });
  cyl(panel, 0.014, 0.012, PW * 0.36, PY + 0.12, 0.03, cellLampMat, 12).rotation.x = Math.PI / 2;
  // sockets
  const SOCKETS = ['KEY', 'PRINTER', 'LAMP', 'LEDGER'];
  const socketSnaps = SOCKETS.map((name, i) => {
    const x = -PW / 2 + 0.02 + (PW - 0.04) * (0.17 + i * 0.22);
    const y = PY + PH - 0.02 - (PH - 0.04) * 0.36;
    const ring = cyl(panel, 0.03, 0.02, x, y, 0.03, brass, 16); ring.rotation.x = Math.PI / 2;
    cyl(panel, 0.016, 0.022, x, y, 0.032, blackMat, 12).rotation.x = Math.PI / 2;
    const anchor = new THREE.Object3D(); anchor.position.set(x, y, 0.05); panel.add(anchor);
    const hit = box(panel, 0.09, 0.09, 0.04, x, y, 0.05, new THREE.MeshBasicMaterial({ visible: false }));
    return makeSnap({
      anchor, clickMeshes: [hit], hint: `${name} socket`, radius: 0.09,
      accepts: (it) => it.kind === 'plug',
      onSnap: (it) => { S.sockets[name] = it; sfx.plug(); if (S.cellSeated) sfx.spark(); refresh(); },
      onUnsnap: () => { delete S.sockets[name]; sfx.plug(); refresh(); },
    });
  });

  // panel door, hinged on its left edge
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-PW / 2, PY + PH / 2, PD + 0.005);
  panel.add(doorPivot);
  const doorTex = canvasTexture(256, 320, (g, w, h) => {
    g.fillStyle = '#3a3834'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#26241f'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#d8c020'; g.beginPath(); g.moveTo(w / 2, 70); g.lineTo(w / 2 + 50, 160); g.lineTo(w / 2 - 50, 160); g.closePath(); g.fill();
    g.fillStyle = '#1a1406'; g.font = 'bold 60px Georgia'; g.textAlign = 'center'; g.fillText('!', w / 2, 152);
    g.fillStyle = '#c8b890'; g.font = 'bold 22px monospace'; g.fillText('JUNCTION B', w / 2, 210); g.font = '16px monospace'; g.fillText('OPERATOR ACCESS', w / 2, 240);
  });
  box(doorPivot, PW, PH, 0.015, PW / 2, 0, 0, [iron, iron, iron, iron, lit({ map: doorTex }), iron]);
  const panelHandle = new THREE.Group();
  panelHandle.position.set(PW - 0.05, 0, 0.02);
  doorPivot.add(panelHandle);
  box(panelHandle, 0.025, 0.12, 0.025, 0, 0, 0, brass);
  box(panelHandle, 0.08, 0.2, 0.06, 0, 0, 0, new THREE.MeshBasicMaterial({ visible: false }));
  const panelDoor = register(makeHinge({ pivot: doorPivot, open: -1.9, handle: panelHandle, hint: 'Junction panel door' }));

  // the two cell leads, hanging on hooks at the bottom of the panel
  const leads = [0xb02018, 0x1a1a1a].map((color, i) => {
    const rootPt = new THREE.Object3D(); rootPt.position.set(-0.12 + i * 0.24, PY + 0.04, 0.04); panel.add(rootPt);
    const hookPt = new THREE.Object3D(); hookPt.position.set(-0.12 + i * 0.24, PY + 0.2, 0.06); hookPt.rotation.x = Math.PI / 2; panel.add(hookPt);
    box(panel, 0.03, 0.012, 0.04, hookPt.position.x, hookPt.position.y - 0.035, 0.04, brass);
    const plug = new THREE.Group();
    const pm = lit({ color });
    cyl(plug, 0.016, 0.06, 0, 0, 0.03, pm, 12).rotation.x = Math.PI / 2;
    cyl(plug, 0.007, 0.03, 0, 0, -0.012, brass, 8).rotation.x = Math.PI / 2;
    cyl(plug, 0.022, 0.012, 0, 0, 0.058, pm, 12).rotation.x = Math.PI / 2;
    const hook = makeSnap({ anchor: hookPt, accepts: (it) => it === plugIt, radius: 0.06 });
    const plugIt = register(makeCarry({
      obj: plug, hint: `Cell lead (${i ? 'black' : 'red'})`,
      canGrab: () => panelDoor.open,
      snapsFor: () => [...socketSnaps, hook],
      returnHome: () => hook,
      deskPose: { pos: new THREE.Vector3(0, 0.02, 0), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 0, 0)) },
    }));
    plugIt.kind = 'plug';
    plugIt.snapTo(hook);
    // the cable itself: a tube from the root to the plug, rebuilt when the plug moves
    const cableMat = lit({ color });
    const cable = new THREE.Mesh(new THREE.BufferGeometry(), cableMat);
    root.add(cable);
    return { plugIt, rootPt, cable, last: new THREE.Vector3(1e9, 0, 0) };
  });
  const _r = new THREE.Vector3(), _pp = new THREE.Vector3(), _back = new THREE.Vector3();
  function updateLeads() {
    for (const L of leads) {
      L.plugIt.obj.getWorldPosition(_pp);
      if (_pp.distanceToSquared(L.last) < 1e-6) continue;
      L.last.copy(_pp);
      L.rootPt.getWorldPosition(_r);
      _back.set(0, 0, 0.07).applyQuaternion(L.plugIt.obj.getWorldQuaternion(new THREE.Quaternion())).add(_pp);
      const sag = Math.min(0.25, _r.distanceTo(_pp) * 0.3);
      const mid = _r.clone().lerp(_back, 0.5); mid.y -= sag;
      const curve = new THREE.CatmullRomCurve3([_r.clone(), _r.clone().lerp(mid, 0.5).setY(Math.min(_r.y, mid.y)), mid, _back.clone()]);
      L.cable.geometry.dispose();
      L.cable.geometry = new THREE.TubeGeometry(curve, 24, 0.006, 6, false);
    }
  }

  // the cradle under the panel
  const cradle = new THREE.Group();
  cradle.position.set(0.0, 0.55, 0.16);
  panel.add(cradle);
  box(cradle, 0.34, 0.025, 0.24, 0, -0.012, 0, iron);
  box(cradle, 0.02, 0.04, 0.24, -0.16, 0.02, 0, iron);
  box(cradle, 0.02, 0.04, 0.24, 0.16, 0.02, 0, iron);
  for (const x of [-0.13, 0.13]) { box(panel, 0.03, 0.03, 0.18, x, 0.53, 0.07, iron); }
  cyl(panel, 0.008, 0.45, 0.14, 0.78, 0.04, lit({ color: 0x1a1a1a }), 6);       // conduit up into the panel
  const cradleHit = box(cradle, 0.34, 0.2, 0.26, 0, 0.1, 0, new THREE.MeshBasicMaterial({ visible: false }));
  const cradleSnap = makeSnap({
    anchor: cradle, clickMeshes: [cradleHit], hint: 'Cell cradle', radius: 0.2,
    accepts: (it) => it.kind === 'cell',
    onSnap: () => { S.cellSeated = true; sfx.clunk(); refresh(); },
    onUnsnap: () => { S.cellSeated = false; refresh(); },
  });
  surfaces.push({ x0: 2.18, z0: -0.72, x1: 2.5, z1: -0.38, y: 0.55 });
  block(2.2, -0.85, 2.5, -0.25);

  // ======================================================================
  // The cell cabinet, with a three-wheel combination lock
  // ======================================================================
  const cab = new THREE.Group();
  cab.position.set(1.45, 0, 1.98);
  cab.rotation.y = Math.PI;
  root.add(cab);
  const CW = 0.8, CH = 0.85, CD = 0.45;
  const cabMat = lit({ color: 0x3a4a3a });
  box(cab, CW, CH, 0.02, 0, CH / 2, 0.01, cabMat);
  box(cab, 0.02, CH, CD, -CW / 2, CH / 2, CD / 2, cabMat);
  box(cab, 0.02, CH, CD, CW / 2, CH / 2, CD / 2, cabMat);
  box(cab, CW, 0.02, CD, 0, CH, CD / 2, cabMat);
  box(cab, CW, 0.02, CD, 0, 0.05, CD / 2, cabMat);
  box(cab, CW - 0.04, 0.015, CD - 0.04, 0, 0.36, CD / 2, cabMat);               // shelf
  const stencil = label(0.5, 0.1, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(220,200,150,0.85)'; g.font = 'bold 54px Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EMERGENCY CELL', w / 2, h / 2); }, { basic: false, transparent: true });
  stencil.position.set(0, CH - 0.11, CD + 0.03);
  surfaces.push({ x0: 1.05, z0: 1.53, x1: 1.85, z1: 2.0, y: CH + 0.01 });
  block(1.03, 1.5, 1.87, 2.0);

  const cabPivot = new THREE.Group();
  cabPivot.position.set(-CW / 2 + 0.01, CH / 2 + 0.03, CD + 0.01);
  cab.add(cabPivot);
  box(cabPivot, CW - 0.02, CH - 0.1, 0.02, (CW - 0.02) / 2, 0, 0, cabMat);
  cabPivot.add(stencil); stencil.position.set((CW - 0.02) / 2, CH / 2 - 0.15, 0.012);
  const cabHandle = new THREE.Group();
  cabHandle.position.set(CW - 0.08, 0.0, 0.02);
  cabPivot.add(cabHandle);
  box(cabHandle, 0.025, 0.14, 0.025, 0, 0, 0.01, brass);
  box(cabHandle, 0.08, 0.22, 0.07, 0, 0, 0.01, new THREE.MeshBasicMaterial({ visible: false }));
  const cabDoor = register(makeHinge({
    pivot: cabPivot, open: -1.8, handle: cabHandle, hint: 'Cell cabinet door', lockedHint: 'Cell cabinet (locked)',
    canGrab: () => S.unlocked,
  }));

  // combination lock: three wheels on a brass body, on the door next to the handle
  const lock = new THREE.Group();
  lock.position.set(CW - 0.2, 0.0, 0.03);
  cabPivot.add(lock);
  box(lock, 0.14, 0.09, 0.03, 0, 0, 0, brass);
  const shackle = new THREE.Group();
  lock.add(shackle);
  const sh = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.007, 8, 20, Math.PI), iron);
  sh.position.set(0, 0.045, 0);
  shackle.add(sh);
  // each wheel: a knurled drum that spins, with its digit showing in a little window above it
  const wheels = [0, 1, 2].map((i) => {
    const x = -0.04 + i * 0.04;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.028, 12), lit({ color: 0x6a5226 }));
    drum.rotation.z = Math.PI / 2;
    drum.position.set(x, -0.022, 0.02);
    lock.add(drum);
    const win = makeScreen(0.03, 0.03, 64, 64);
    win.mesh.position.set(x, 0.018, 0.0155);
    lock.add(win.mesh);
    const hit = box(lock, 0.036, 0.09, 0.03, x, 0, 0.03, new THREE.MeshBasicMaterial({ visible: false }));
    const pressPoint = new THREE.Object3D(); pressPoint.position.set(x, -0.022, 0.04); lock.add(pressPoint);
    register({
      obj: lock, hint: `Lock wheel ${i + 1}`, clickMeshes: [hit], pressPoint, pressReach: 0.03,
      press() { if (S.unlocked) return; S.combo[i] = (S.combo[i] + 1) % 10; drawWheel(i); sfx.click(); checkCombo(); },
      unpress() {},
    });
    return { drum, win };
  });
  function drawWheel(i) {
    const { drum, win } = wheels[i], g = win.ctx;
    g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#1a1410'; g.font = 'bold 50px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(S.combo[i]), 32, 35);
    win.refresh();
    drum.rotation.x = S.combo[i] * 0.628;
  }
  [0, 1, 2].forEach(drawWheel);
  function checkCombo() {
    if (S.combo.every((d, i) => d === NIGHT1.combination[i])) {
      S.unlocked = true; sfx.latch();
      shackle.position.y = 0.03;
    }
  }

  // ---- The cell ----
  const cell = new THREE.Group();
  const cellBody = lit({ color: 0x2a2a30 });
  box(cell, 0.24, 0.2, 0.16, 0, 0.1, 0, cellBody);
  box(cell, 0.25, 0.02, 0.17, 0, 0.2, 0, lit({ color: 0x4a3a20 }));
  cyl(cell, 0.014, 0.03, -0.07, 0.225, 0, lit({ color: 0xb02018 }), 10);
  cyl(cell, 0.014, 0.03, 0.07, 0.225, 0, lit({ color: 0x1a1a1a }), 10);
  box(cell, 0.03, 0.04, 0.12, 0, 0.24, 0, iron);                                  // carry handle
  const cellLabel = label(0.18, 0.08, 256, (g, w, h) => { g.fillStyle = '#c8b890'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1410'; g.font = 'bold 24px monospace'; g.textAlign = 'center'; g.fillText('EMERGENCY CELL', w / 2, 40); g.font = '20px monospace'; g.fillText('24 V · 2 CIRCUITS', w / 2, 76); }, { basic: false });
  cellLabel.position.set(0, 0.1, 0.081);
  cell.add(cellLabel);
  const cellHome = new THREE.Object3D();
  cellHome.position.set(0, 0.37, CD / 2);
  cab.add(cellHome);
  const cellIt = register(makeCarry({
    obj: cell, hint: 'Emergency cell', restHeight: 0,
    canGrab: () => cabDoor.open || cell.parent !== cellHome,
    snapsFor: () => [cradleSnap],
    deskPose: { pos: new THREE.Vector3(0, -0.12, 0.05), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, -0.4, 0)) },
  }));
  cellIt.kind = 'cell';
  cellIt.reach = 0.2;
  cellHome.add(cell);
  cellIt.grabPoint = cell;

  // ======================================================================
  // The lantern by the door
  // ======================================================================
  const lantern = new THREE.Group();
  const lanternLight = new THREE.PointLight(0xffa850, 2.2, 5, 1.6);
  lanternLight.position.y = 0.12;
  lantern.add(lanternLight);
  box(lantern, 0.12, 0.02, 0.12, 0, 0.02, 0, iron);
  box(lantern, 0.12, 0.02, 0.12, 0, 0.2, 0, iron);
  for (const [x, z] of [[-0.055, -0.055], [0.055, -0.055], [-0.055, 0.055], [0.055, 0.055]]) box(lantern, 0.01, 0.18, 0.01, x, 0.11, z, iron);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc070 });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), flameMat);
  flame.scale.y = 1.6; flame.position.y = 0.1;
  lantern.add(flame);
  const glassM = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
  glassM.position.y = 0.11;
  lantern.add(glassM);
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.004, 6, 16, Math.PI), iron);
  bail.position.y = 0.21;
  lantern.add(bail);
  const lanternHookPt = new THREE.Object3D();
  lanternHookPt.position.set(-0.3, 1.5, 1.92);
  root.add(lanternHookPt);
  box(root, 0.01, 0.06, 0.04, -0.3, 1.74, 1.95, iron);                           // hook
  const lanternHook = makeSnap({ anchor: lanternHookPt, accepts: (it) => it === lanternIt, radius: 0.18 });
  const lanternIt = register(makeCarry({
    obj: lantern, hint: 'Lantern', restHeight: 0,
    snapsFor: () => [lanternHook],
    deskPose: { pos: new THREE.Vector3(-0.42, -0.08, 0.05) },
  }));
  lanternIt.snapTo(lanternHook);

  // ======================================================================
  // Circuits
  // ======================================================================
  function refresh() {
    cellLampMat.color.set(S.cellSeated ? 0xffb030 : 0x1a1006);
    const was = { ...S.powered };
    for (const n of SOCKETS) S.powered[n] = S.cellSeated && !!S.sockets[n];
    // the printer starts the night's tape the first time it has power
    if (S.powered.PRINTER && !was.PRINTER && S.printed === 0 && S.printQueue === 0) S.printQueue = TAPE_ORDER.length;
    if (S.powered.LEDGER && !was.LEDGER) {
      S.irregularities++;
      speak?.('Unauthorised draw on the emergency cell. Irregularity recorded.');
      tone(180, 0.6, 0.06, 'sawtooth', 120);
    }
    if (!S.powered.KEY && was.KEY) { S.current = ''; sounderOff(); }
    printerLamp.color.set(S.powered.PRINTER ? 0x50ff60 : 0x301008);
    lamp.bulbMat.color.set(S.powered.LAMP ? 0xffe8b0 : 0x3a3020);
    lamp.light.intensity = S.powered.LAMP ? 3.2 : 0;
    setHum(Object.values(S.powered).some(Boolean));
    drawDial(); drawTerminal();
  }
  refresh();

  let flick = 0;
  return {
    state: S,
    update(dt, t) {
      updateBook();
      updateLeads();
      updatePrinter(dt);
      keyIt.update();
      flick += dt;
      lanternLight.intensity = 2.0 + Math.sin(t * 13) * 0.12 + Math.sin(t * 31) * 0.08;
      flame.scale.y = 1.5 + Math.sin(t * 17) * 0.15;
    },
    // test hooks
    parts: { drawerIt, bookIt, keyIt, cabDoor, wheels, cellIt, cradleSnap, panelDoor, leads, socketSnaps, lanternIt, SOCKETS },
  };
}
