# Eight Nights in Calder

A VR horror game for Meta Quest, playable in the browser with WebXR. It's a prequel to **Scrap Ledger**.

Calder is foreclosing on itself. You are **Wren Callow**, the night operator of the Lift Head relay house at the top of the Works shaft. Every night the Ledger holds the crew's orders until you find an authorisation code somewhere in the station's records. You send the code from the relay monitor beside the records engine, then go up to bed. The night only ends when you sleep.

Outside are the Burned, survivors of the Long Burn whose marks were burned away. Without marks they can't show an account at any gate, so they take other people's. They come to the yard door after dark. They won't go near a light.

The full design is in the *Eight Nights in Calder — Concept* doc. It covers eight nights, from Ledger day 1,797 to day 1,804.

## What's built: night one (Ledger day 1,797)

A night runs from 20:00 to 06:00, about twelve minutes of play.

- **Find four codes.** The desk under the key room window has two monitors. The second one, the **relay monitor**, holds four orders for the Works and shows them one at a time, with a lamp for each that's gone through. Each order is released by its own five-figure code:
  1. **Rations:** the account number of the foreman of Works crew 7.
  2. **Burial release:** the account number of the next of kin of T. Marrow, who died in the shaft.
  3. **Water:** the serial number of the pump fitted at the Works on day 1,795.
  4. **Shift roster:** the account number of the man who replaced J. Kessler on crew 7.
  - Search the **records engine** for shift logs, indenture files, maintenance reports, transfer notices and more. Each code takes two records: one to find out who or what the order means, and one for the number.
  - Every order has a trap: an old acting foreman and a Hask with a similar number, a Marrow with nearly the same name, the old pump's serial, a cousin with nearly the same account.
  - A wind-up **desk clock** shows the hour. It keeps going when the power cuts out.
- **Send them.** Key each code into the relay monitor's keypad and press SEND. The crew answer down the telegraph, then the next order comes up.
  - Three wrong codes lock the line for a minute.
- **Go to sleep.** The night ends when you lie down in the bed in the **bedroom upstairs**.
  - You can't sleep until all four orders have gone.
  - The Burned keep coming until you're asleep, and they'll follow you up the stairs.
- **Keep the house.**
  - **They come to the window first.** The Burned scratch, knock and whisper at the yard door. You can see them behind the hall's frosted glass, and the relay monitor shows the yard door's status.
  - **Light sends them away.** Light the **lantern** and hang it on the hook by the hall window and they leave. The lantern has about five minutes of oil, so put it out between visits.
  - **The bar holds for a while.** If there's no light, they prise at the **drop bar** across the door. Lift it out and drop it back in its brackets to reset their progress. Leave the bar off and the door opens in seconds.
  - **Inside, it hunts you.** If one gets in, it walks the house towards you, upstairs too. Hold the lit lantern up to it and it flees. If it reaches you, it takes your skin.
  - **Every key is loud.** Each keystroke on the records engine brings the next visit sooner.
  - **The power trips.** Work the records engine hard enough and the house circuit trips, up to three times a night. Both monitors go dark (so you also lose the door warning), and the house lights drop to almost nothing. The visit timer also jumps forward.
    - The breaker box is in the **utility closet under the stairs**.
    - To reset it, open the closet door, swing open the box's cover, and push the main breaker up.
    - You can't see the breaker without the lit lantern.
- **The Burned.** Starved to the bone, their skin gone ash-grey, bruised and veined, with a few burns still smouldering. They've torn their own chests and bellies open to the ribs and guts. The eyes are huge, bloodshot and never close; the lips are gone, leaving a wide grimace of long teeth. Long lank hair, fingers too long with the tips torn away, and one forearm wearing a stolen patch of someone's skin with their marks on it. They twitch, breathe fast and shallow, and their fingers never stop moving.
- **Something is always watching.**
  - **The Ledger's eyes.** Brass cameras with red lenses on wall brackets, high in the key room (above the window, facing the desk), the hall, the landing and the bedroom. They turn to follow you while you're in the room and sweep when you're not, with a small servo whine. When the power cuts out they go dark.
  - **The Commissioner.** A portrait in the hall whose eyes follow you.
  - **Faces at the window.** Out of the corner of your eye, someone stands at the key room window, the bedroom window, or behind the hall's frosted glass. If you turn to look, it drops out of sight.
  - **Eyes in the dark.** A pair of pale eyes in a dark corner, a doorway or under the stairs, more often when the power is off. They blink and are gone when you look at them or bring the lantern near.
  - **The house.** Footsteps overhead when you're downstairs and below when you're upstairs, knocks inside the walls, a creak on the stairs, the pendant lamp swaying by itself, a hall sconce that stutters, and now and then a whisper of your name.
  - **Evidence.** Pale handprints appear one at a time on the outside of the key room window as the night goes on. When one of the Burned gets in, it leaves ash footprints wherever it walks.
- **The house is lived in, and left behind.** Stains, soot and cobwebs. Ledger shelves and an open filing cabinet with files spilled out. A wall calendar crossed off up to day 1,797. A coat and scarf by the door, a cold mug on the desk. Readable things: the hall notice board, with missing-person posters and a child's drawing, and the tally marks scratched into the bedroom wall by whoever slept here before. In the bedroom: a mirror under a sheet, a photo turned face down, and a wardrobe left ajar onto black. Fog, drifting dust and a dark vignette close the rooms in.
- **Dying restarts the night**, and so does reaching dawn before you're asleep, whether or not the code went. The records you've read stay marked as read.

## Controls

**Quest (WebXR)**

- **Grip (squeeze):** grab what your hand is touching, such as the lantern, the bar or the door. A small dot on your hand lights when something is in reach.
- **Trigger:** press what you touch, such as engine or relay keys. Point at something and pull the trigger to read it, use it, or pick a line on the engine screen.
- **Trigger while holding the lantern:** light it or put it out.
- **Left stick:** walk. **Right stick:** snap turn.

**Desktop (for testing)**

- **Drag:** look around. **WASD or arrow keys:** walk.
- **Click:** use or read something, or pick up something you can carry. When you're carrying something, click where it goes or press **Q** to put it down.
- **Click the records engine:** type with your real keyboard. The arrows pick a record, Enter opens it, Backspace rubs out or goes back, and Esc stops typing.
- **F:** light or put out the lantern, when you're holding it or near it.
- **Click the relay keypad** to key the code, and **click the bed** to sleep.
- **P:** show or hide the frame rate. Add `?fps` to the address to show it from the start, including in the headset.

**Performance.** In the headset, rendering runs at 0.9 resolution with foveation on. On desktop, the resolution drops automatically when the frame rate falls below 45 and comes back when there's room. Lights are dimmed rather than switched off, so a power cut doesn't make every material recompile.

## Running it

There's no build step. It's plain ES modules, and three.js loads from a CDN.

- **Locally:** serve the folder with any static server, for example `npx serve .` or `python3 -m http.server`, then open `index.html`.
- **On a Quest:** WebXR needs HTTPS. Host the folder on GitHub Pages or any HTTPS host, open the page in the Quest Browser, and press **ENTER VR**. Headphones help: the Burned are heard before they're seen.

## Code

| File | What it does |
| --- | --- |
| `src/main.js` | Renderer, VR hands and desktop controls, walking (including stairs), typing focus, cards, death fade, main loop |
| `src/house.js` | The relay house: key room, hall and stairs, utility closet under the stairs, bedroom upstairs; where you can stand and where things rest |
| `src/night1.js` | Night one: desk, desk clock, operator's note, lantern and oil, yard door and drop bar, closet door and breaker box, power cuts, the bed, clock, dawn and restart |
| `src/engine.js` | The records engine: screen, brass keyboard, search and reading views |
| `src/records.js` | The station's records and the search rule; night one's code |
| `src/relay.js` | The relay monitor: tonight's order, the hour, the yard door, a keypad, faults and lockout |
| `src/figure.js` | What the Burned look like: starved grey bodies torn open to the ribs, staring lidless eyes, a lipless grimace, long fingers with torn tips, smouldering cracks, embers and smoke; animated and merged into few draw calls |
| `src/burned.js` | The Burned: visits at the door, prising the bar, hunting through the house, fleeing light, ash footprints |
| `src/dressing.js` | Set dressing for every room: decals, furniture, clutter, readable notices and tally marks, handprints on the window |
| `src/watchers.js` | Things that watch you: the Ledger's cameras, the portrait, faces at the windows, eyes in the dark, house sounds and events |
| `src/city.js` | Calder through the window: layered skyline, fire glow, smoke, embers |
| `src/interact.js` | Interactions: carry, snap points, drawers, hinged doors, pressables, ray picking |
| `src/reader.js` | Readable paper: page drawing and the reading view |
| `src/audio.js` | All sound, synthesised with WebAudio (no audio files) |
| `src/util.js` | Small helpers: materials, canvas textures, screens, labels |

`window.__lift` exposes the game's state for automated tests.

## Status

- Night one has been tested end to end in headless Chromium with desktop controls. The test covered:
  - searching and reading records
  - climbing the stairs to the bedroom
  - a wrong code, then the right code
  - a visit driven off by the lantern
  - a forced door, being caught, and the restart
  - a power cut, and resetting the breaker by lantern light
  - sleeping to end the night, being refused sleep before the code is sent, and dawn arriving before sleep
  - the watchers: every camera's lens aimed at you, a window face ducking when looked at and smashing through when ignored, eyes in the dark, handprints and footprints
- It has not been tested on a headset yet.
- Nights two to eight are not built.
