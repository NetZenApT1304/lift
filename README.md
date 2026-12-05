# Lift Head

A VR puzzle game for Meta Quest, playable in the browser with WebXR. It's a prequel to **Scrap Ledger**.

Calder is foreclosing on itself. You are **Wren Callow**, the operator of the Lift Head relay house at the top of the Works shaft. You're the only line between the city and the crew of the Tithe Reclamation Works below. The Ledger has sealed the station. Each night you have to get the line working again with your own hands. On the last night, the message you get through dooms the crew.

The full design is in the *Lift Head — Prequel Concept* doc. It covers eight nights, from Ledger day 1,797 to day 1,804.

## What's built: night one (Ledger day 1,797)

The key room of the relay house, and a complete puzzle chain:

1. **The lantern** hangs by the yard door. You can carry it to light your way.
2. **The desk drawer** holds the *Relay House Standing Orders*. It explains what to do when the mains fail.
3. **The cell cabinet** has a three-wheel combination lock. The manual says it's set to *our line, our relay, and the Ledger we serve*:
   - The brass plate by the door gives the line and the relay.
   - The badge under the Ledger terminal gives the Ledger.
4. **The emergency cell** goes in the cradle under the junction panel.
5. **The junction panel** has two cell leads and four circuits: KEY, PRINTER, LAMP and LEDGER. The cell can carry only two of them.
   - Patching the Ledger's circuit wakes the terminal, and the Ledger records an irregularity.
6. **The printer** prints the night's orders on its tape. The tape ends with the relay group, **QS**.
7. **The telegraph key**: tap Q (– – · –) and S (· · ·) from the code card. The sounder dial shows what the line heard.
8. **The reply**: the Works answer on the printer, the crew sign off, and the night ends with a summary card.

The game never shows the whole city. You see Calder through the window: the Stacks still burning, smoke, and embers blowing past the glass.

## Controls

**Quest (WebXR)**

- **Grip (squeeze):** grab the thing your hand is touching. A small dot on your hand lights up when something is in reach.
- **Trigger:** press what you're touching, such as the telegraph key or a lock wheel. You can also point at something and pull the trigger to read it, press it or use it.
- **Trigger while holding the manual:** turn the page.
- **Left stick:** walk. **Right stick:** snap turn.

**Desktop (for testing)**

- **Drag:** look around. **WASD or arrow keys:** walk.
- **Click:** use, open or read something.
- **Click something you can carry:** pick it up. Then click where it goes, or press **Q** to put it down.
- **Hold the mouse on the telegraph key, or hold Space:** tap the key. A short press is a dot and a long press is a dash.

## Running it

There's no build step. It's plain ES modules, and three.js loads from a CDN.

- **Locally:** serve the folder with any static server, for example `npx serve .` or `python3 -m http.server`, then open `index.html`.
- **On a Quest:** WebXR needs HTTPS. Host the folder on GitHub Pages or any HTTPS host, open the page in the Quest Browser, and press **ENTER VR**.

## Code

| File | What it does |
| --- | --- |
| `src/main.js` | Renderer, VR hands and desktop controls, movement, the title and summary cards, main loop |
| `src/room.js` | The key room: walls, window, sealed doors, plate, poster, lamp; walkable area and surfaces |
| `src/city.js` | Calder through the window: layered skyline, fire glow, smoke, embers |
| `src/interact.js` | Interactions: carry, snap points, drawers, hinged doors, pressables, ray picking |
| `src/night1.js` | Night one's props and puzzle logic: drawer, manual, lock, cell, panel, leads, printer, key, Ledger terminal |
| `src/reader.js` | Readable paper: page drawing and the reading view |
| `src/content.js` | The words: standing orders, tape, Morse table, the night's solution |
| `src/audio.js` | All sound, synthesised with WebAudio (no audio files) |
| `src/util.js` | Small helpers: materials, canvas textures, screens, labels |

`window.__lift` exposes the game's state for automated tests.

## Status

- Night one has been tested end to end in headless Chromium, using desktop clicks and simulated VR hands. It has not been tested on a headset yet.
- Nights two to eight are not built.
