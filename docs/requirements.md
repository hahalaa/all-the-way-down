# Requirements

[VISION.md](../VISION.md) says what the finished site must be. This file records what exists, the smaller choices made so far, and what comes next. Decisions that are hard to undo are in [adr/](adr/).

## Where things stand

The whole story is built: sixteen stops, from pressing a key to the lit pixel and back, at night and in the afternoon. Harry approved the look of the first eleven and checked them in Safari and on his phone by 29 December 2026. The rest of the first release (VISION.md, section 10) has been added since: the stack and heap playground, free exploration, the code, the gates, the atoms, the graphics card and three "What happens when" scenes. Harry has not checked these yet, and they have not run on a real phone or in the installed Safari, Firefox or Edge.

## The look

The night and afternoon worlds have their own colours, materials, sky and light; they share only geometry. The visitor's letter is madder red everywhere. Data is cold blue at night and honey in the afternoon. Words sit on solid square-cornered plates, like the label beside a museum exhibit. The depth gauge and ruler are always on screen because scale is hard to feel. Where a scene is in slow motion, a line under the ruler says how many times slower than real life it runs. It appears on arrival, because the flight there runs at normal speed; elsewhere there is no line.

Two other looks were built over the same scenes and rejected. The pictures are in [looks/](looks/).

| Look | Strength | Why it lost |
| --- | --- | --- |
| Drawn plate: ink outlines and hatching on paper | Most distinctive in a still. Shapes read at a glance | Metal, glass, silicon and paper all look the same, so the visitor cannot tell what a part is made of. At night the fine wiring on the circuit boards almost disappears |
| X-ray: every part is clear glass | Shows everything at once, and suits the night | Hides which part is in front. In the afternoon it goes muddy. VISION.md already lists it as a control for later |

## What is a working model

These respond to the chosen key and are covered by tests: the notes app's RISC-V instructions, registers and memory, the heap, the page table, the mapping from physical address to memory chip, the scheduler, the switch model, thirteen NAND gates that add two bits and keep the answer, a small cache, the saving of a file, and twenty programs sharing up to eight cores. The scenes read their numbers from the models.

The model processor runs all of RV64I and passes its official tests, all but `fence_i`, which belongs to a separate extension.

The playground is a RISC-V program that keeps asking what to do next, so each call, return, new object and free is done by real instructions in its own memory. Its stack is one page and its heap 320 bytes. A test takes 10,000 random steps and checks every one against a second, independent account of the same memory.

`tests/lens.test.ts` walks the page table a second way, from the bytes in the chips alone. It checks every byte of the code, data, heap and stack, and what the Software Lens writes on its cards for every key.

The heap's allocator and the operating system's services run in TypeScript, outside the model processor. Everything else is illustration.

## Choices

- Forty-six keys start the journey: the letters a to z, the digits and ten signs. `/` opens the search instead. A digit or a sign has no capital, so for those keys the story follows the comparison that finds this out, and the note gets the key as it is.
- The code stop shows a few lines of made-up code beside the real instruction they become. The instruction and its bits come from the model processor.
- The gates stand on a drawn plate the size of a few hundred transistors. On a real chip they lie in rows and their wires run in layers above them. The plate is only there when the flight starts or ends at it; other flights go straight to the transistor.
- The atoms stop shows a few thousand silicon atoms in their real arrangement. It shows many more electrons than that area would have, or there would be only a handful to follow; the fine print says so.
- The graphics chip has 84 groups of 128 small cores, like a large card of 2025. Each group works on one tile of the picture at a time. On the way there the card slides out and its cooler comes off.
- The three "What happens when" scenes are data close by or far away, saving a file and pulling the plug, and twenty programs at once. Each is a diagram read from its own model, floating in front of the motherboard, with buttons on the page that lead to the parts it happens in. Its settings are in the link.
- When the plug is pulled, the lamps and fans in the computer stop and the light from the window stays.
- Sound is off at the start of every visit and is turned on in the menu. The page makes all of it from noise and sine waves in `src/sound.ts`: rain at night, a murmur of voices by day, fans inside the case, and less and less on the way down. How wide the view is decides what is heard.
- Every key has a note of its own. It sounds when the key makes contact and again when its pixel lights. The other notes come from the scenes: a tile that lights up or changes its character plays one, higher towards the right. They keep to a five-tone scale around the letter's note.
- The menu turns the afternoon from autumn to spring, with blossom, new leaves and clearer light. A link says `spring` in place of `afternoon`. The picture of the desk that shows first is always autumn, and the season turns once the live scene has taken over.
- Shadows are drawn every other frame, and in the crystal only when the light changes. The graphics chip was full there.
- The flash cell is cut open to show the electrons shut inside its insulator. It has a page and no stop in the story.
- The note is exactly 16 characters, so its 16-byte block is full and one more letter forces a bigger one.
- The memory is two 16 GB sticks of eight chips each. Chips, sticks and banks are chosen by a simple mapping; real controllers scramble it further.
- The words of the story live in `src/content/stops.ts` and those of each page beyond it in a file of its own. The page, screen readers and the version without 3D all use the same ones.
- Each part of the computer is one file in `src/parts/`. The file gives its box in the picture, its sentence, what it is connected to and its claims. Its page, its name in the picture, its place in the search and in the list all come from that file, so adding or removing a part changes nothing else.
- Scrolling leans in a little, then flies to the part under the pointer, or out to the thing this part belongs to. The visitor's scrolling moves the camera along the way, and back again. Let go, and it finishes in the direction it was last going. With reduced motion it dissolves there instead. Stops of the story only lean, so that nobody leaves the story by accident.
- Any part that comes away by itself can be taken out and turned. The cooler, for instance, comes away; a copper line does not, so its page has no such button.
- The Software Lens is a switch on every part's page. It changes each name in the picture from the part to what the software keeps there, and turns the list of parts into a list of what the software keeps, with the part that holds it.
- Lines of light join a part to those it exchanges data or power with, while the case is open.
- Every page has three depths: simple, curious (the default) and expert. Expert adds exact terms, what the picture leaves out, and the sources. The choice is remembered.
- Scenes with a beginning and an end can be paused, slowed, wound back and moved through. The camera always flies at its own speed.
- A link holds the place, the letter, the light and what the page itself needs, such as the steps taken in the playground. "Copy a link to this view" adds the moment and the way the picture is turned.
- Everything beyond the story is fetched and built after the first picture is live, a little at a time between frames, so it costs the first visit nothing.
- Every claim has an entry in `src/content/claims.ts`. A test fails if a claim is missing or unused.
- The first thing on screen is a picture of the desk, with real buttons over it. Pressing a letter moves the picture towards that key while the 3D scene gets ready behind it. The live scene follows the picture while it fades out, then carries on at the speed the picture was moving. `scripts/desk.mjs` takes these pictures; run it again whenever the desk changes, or the change to live 3D will show.
- A link to a later stop also opens on the desk, with that stop's words beside it, and flies there once the scene is live. The flight goes through the parts on the way: the processor for a transistor, the memory chip for its cells. From inside a chip to the graphics card or the pixel it passes the open computer.
- A letter pressed or a switch moved before the scene is live stays that way when it takes over.
- Nothing may appear or vanish in a single frame during a flight. `scripts/flights.mjs` flies all of them, both ways, and lists any frame that jumps. Electrons move at random, so near them it also lists single tiles that are nothing to fix. The letter stays on the monitor until the camera has left it, names fade in and out, and the picture glides to its new place when the words change size.
- Every stop is made ready before the live scene appears, so the first trip to a stop is as smooth as the next.
- Sharpness starts at 1.1 device pixels for each CSS pixel on a laptop and 1.5 on a phone, and drops before the live scene appears if a few hidden frames are too slow. If more than one frame in ten is late after that, sharpness drops a little, then soft shadows and focus blur go, then sharpness drops again.
- A name sits as close to its dot as it can without covering another name, a dot, a line, a card or a different part. `src/labels.ts` picks the place. Lines are drawn twice, light on dark, so they show on any background.
- The theme is saved under `all-the-way-down:theme`, and only `night` and `afternoon` are accepted. Every site on hahalaa.github.io shares the same storage.
- The layout has three shapes: a panel beside the picture on a laptop, a panel under it on an upright phone, and two halves in a window 560 pixels high or less, such as a phone on its side or a laptop zoomed to 200%. The button to the next stop always stays in view.
- Each stop is an entry in the browser's history, so its Back button returns to the last stop.
- On the way from the graphics card to the pixel, the camera passes back through the open computer and follows the video cable, because that is the way the picture goes.
- The capacitors are drawn short so that all eight fit in view, and the fine print says so.
- If a file for a later page does not arrive, that page says so and has a button that loads the site again at the same place. If the 3D scenes do not arrive, the visitor gets the illustrated page.
- Without 3D, or without a graphics chip, the site becomes one illustrated page. `scripts/stills.mjs` takes its pictures.
- No linter plugins: TypeScript in strict mode and oxlint cover what the project needs.

## Where things are

A pressed key goes through the code like this. `begin` in `src/main.ts` receives the letter and calls `takeJourney` in `src/model/app.ts`, which runs the notes app on the model processor and records every step. The result, a `Journey`, goes to the director in `src/scene/journey.ts`, which hands it to each scene, and to `src/content/stops.ts`, which writes the words around it.

- `src/model/`: the working models. They know nothing about the picture or the page.
- `src/content/`: the words and the list of sources.
- `src/scene/`: everything in 3D. `stage.ts` owns the camera and draws the worlds, `look.ts` holds the shared colours and materials in both themes, and `more.ts` builds the scenes beyond the first ones.
- `src/parts/`: one file for each part of the computer. A new file here is a new part, with its page and its place in the search and the list. It names the claims it relies on, from `src/content/claims.ts`, and the box in the picture where it can be seen, so a part that is not drawn yet has to be drawn there too.
- `src/main.ts` is the page itself: the link, the buttons, the menu and the flights. `explore.ts`, `playground.ts` and `what-if.ts` are the pages beyond the story, and arrive later through `rooms.ts`.

## Dependencies

Four packages reach the visitor: three.js, which draws the scenes, and the three typefaces. The fonts come from npm so that the site asks no other server for anything.

The rest are for building and checking.

| Package | Why it is needed |
| --- | --- |
| vite | Serves the site while working on it, and bundles it into small files that load when needed |
| typescript, @types/three, @types/node | Catch mistakes before anything runs. A misspelt part or claim fails the check |
| oxlint | Finds unused and suspicious code |
| vitest | Runs the tests of the models and the words |
| @playwright/test | Runs the site in a real Chrome with a graphics chip, and takes the still pictures |

## Speed

`scripts/speed.mjs` takes these measurements.

The budget is 95% of frames within 17 ms on a laptop and 34 ms on a phone, and no freeze over 100 ms. Nothing added later may be slower than the first journey (28 December 2026).

Measured on 29 December 2026 with both versions in turn, on mains power, with the built site, an empty cache, shaders the Mac had never compiled, and headless Chrome on an Apple M3. Another program was using a full processor core throughout.

| | First journey | First release |
| --- | --- | --- |
| Desk on screen | 0.07 to 0.08 s, or 0.22 s on a 10 Mbps connection | 0.06 to 0.13 s, or 0.28 s on a 10 Mbps connection |
| Live 3D takes over, behind the picture of the desk | 5.9 to 7.6 s | 5.9 to 6.4 s |
| Longest freeze while loading, laptop | 100 to 130 ms, median 119 ms | 72 to 77 ms, median 76 ms |
| Longest freeze while loading, phone size | 111 to 136 ms | 69 to 100 ms |
| 95% of live frames within | 17.4 to 18.4 ms | 17.5 to 18.7 ms |
| Longest live frame, laptop | 44 to 49 ms | 49 to 69 ms |
| Longest live frame, phone size | 38 to 41 ms | 43 to 45 ms |
| Frames later than 34 ms | 1 to 3 of about 3,200 | 2 to 6 of about 6,000, and 14 in one run |

The laptop's loading freezes are from seven loads of each version. The other rows are from two to eight full visits. The first release has twice as many flights, so it has more chances of a late frame. The longest came around the computer stop, while further scenes were still being built in the background.

On 28 December the first journey had 95% of its frames within 16.8 ms, and its longest live frame was 17 to 33 ms in four runs of five. Neither version reached that a day later, so the Mac was slower. Against the budget, both versions are 0.4 to 1.7 ms over for 95% of the frames on the laptop.

When other programs slow the graphics chip, frames come late for a second or two until the sharpness drops. With a second browser straining the chip on purpose, the longest gap was 33 to 67 ms under moderate strain and 167 to 200 ms under heavy strain.

The phone is the same laptop with a 390 x 844 window at 3x. That checks the layout and the smaller picture and says nothing about a phone's graphics chip.

## Next

1. Harry looks through the new parts and listens to the sound, in Safari and on a phone.
2. A speed check on a real mid-range phone.
3. Smaller steps when scenes are built in the background, so that no live frame takes longer than 34 ms.
