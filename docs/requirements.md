# Requirements

[VISION.md](../VISION.md) says what the finished site must be. This file records what exists, the smaller choices made so far, and what comes next. Decisions that are hard to undo are in [adr/](adr/).

## Where things stand

The thin first journey is built: eleven stops, from pressing a key to the lit pixel, at night and in the afternoon. The look is waiting for Harry's approval. Until he approves it, only work that would survive a change of look should continue: the working models, research and checks.

## The look

The night and afternoon worlds have their own colours, materials, sky and light; they share only geometry. The visitor's letter is madder red everywhere. Data is cold blue at night and honey in the afternoon. Words sit on solid square-cornered plates, like the label beside a museum exhibit. The depth gauge, ruler and clock are always on screen because scale and time are the two things that are hardest to feel.

Two other looks were built over the same scenes and rejected. The pictures are in [looks/](looks/).

| Look | Strength | Why it lost |
| --- | --- | --- |
| Drawn plate: ink outlines and hatching on paper | Most distinctive in a still. Shapes read at a glance | Metal, glass, silicon and paper all look the same, so the visitor cannot tell what a part is made of. Fine wiring turns to noise as the camera moves |
| X-ray: every part is clear glass | Shows everything at once, and suits the night | Hides which part is in front. In the afternoon it goes muddy. VISION.md already lists it as a control for later |

## What is a working model

These respond to the chosen letter and are covered by tests: the notes app's RISC-V instructions, registers and memory, the heap, the page table, the mapping from physical address to memory chip, the scheduler, the switch model and the adder made of NAND gates. The scenes read their numbers from the models.

The heap's allocator and the operating system's services run in TypeScript, outside the model processor. Everything else is illustration.

## Choices

- Only the letters a to z start the journey.
- The note is exactly 16 characters, so its 16-byte block is full and one more letter forces a bigger one.
- The memory is two 16 GB sticks of eight chips each. Chips, sticks and banks are chosen by a simple mapping; real controllers scramble it further.
- All words live in `src/content/stops.ts` and are used by the page, screen readers and the version without 3D.
- Every claim has an entry in `src/content/claims.ts`. A test fails if a claim is missing or unused.
- Quality adapts. If more than one frame in ten is late, sharpness drops first, then soft shadows and focus blur.
- Without 3D, or without a graphics chip, the site becomes one illustrated page. `scripts/stills.mjs` takes its pictures.
- No linter plugins: TypeScript in strict mode and oxlint cover what the project needs.

## Speed

Measured on 26 December 2026 at every stop of the night journey, with `npm run dev`. The budget is 95% of frames within 17 ms on a laptop and 34 ms on a phone.

| Device | Screen | 95% of frames within | Longest frame |
| --- | --- | --- | --- |
| Real laptop (Apple M3), headless Chrome | 1440 x 900 at 2x | 16.8 ms at every stop, 33.4 ms in the first seconds while the quality settles | 200 ms, once, at the first key press |
| Simulated phone (the same laptop) | 390 x 844 at 3x | 16.8 ms | 50 ms, once, at the first key press |

The simulated phone only checks the layout and the smaller picture. It says nothing about a phone's graphics chip.

## Next

1. Harry's answer on the look.
2. Run the official RISC-V tests against the model processor, and complete RV64I.
3. The parts of VISION.md the thin journey leaves out: free exploration and search, the exploded view, three depths of text, sound, more keys, pause and rewind, atoms inside the silicon, the graphics card, the drive, the caches and the stack.
4. Measure speed on a real mid-range phone.
