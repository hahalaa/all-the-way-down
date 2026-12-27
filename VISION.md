# Build "All the Way Down"

Working title. This file is `VISION.md` in the project's repo. It describes the finished result; how to get there is up to you.

Each session starts with a goal that says how far to go. If that goal names an earlier stopping point than section 10, stop there.

---

## 1. The idea in one breath

A computer sits on a desk. You can open it, pick up every part, look inside each one, and keep going until you reach the electrons. At any moment you can also switch on the software and see what it is doing inside that hardware: where a program lives, what happens in memory, who is talking to whom.

By the end, a computer stops being a magic box. You know what every part looks like, what it does, how it works inside, and how software and hardware combine to turn a key press into a letter on the screen.

**The feeling to aim for:** the first minute of a great science documentary, followed by the best museum exhibit you have ever been allowed to take apart.

**Who it is for:** Harry, first. He is curious, comfortable with code, and wants to finally see how software and hardware come together as one thing. If he would not lose an evening to it and then send it to his friends, it is not finished. Assume an intelligent reader who may never have opened a computer.

**The second test:** a hardware engineer uses it and finds nothing false.

### The rule that shapes everything

**One great explanation for each unique thing.** A computer has billions of transistors, and they are nearly all the same idea. So the visitor meets *one* transistor and truly understands it. The same goes for one memory cell, one processor core, one capacitor and one key.

Repetition is scenery. When the camera pulls back from that one transistor and billions more blur into a shimmering surface, it should be breathtaking, and one line says how many there are. None of them needs its own level, label or simulation. Spend the effort on understanding each part and how the parts work together.

## 2. The two halves

### The hardware: every part, opened up

The computer is a modern desktop with a glass side, a monitor, a keyboard and a mouse. A desktop is used because each part is separate, visible and easy to pick up. It is a general modern computer, with no brand and no specific model.

This is the full map. In the finished piece, every part exists in 3D, can be picked up, turned round and opened, and has its own explanation. Section 10 says which of them the first release must finish.

| Area | Parts |
|---|---|
| On the desk | Monitor, keyboard, mouse, speakers |
| The base | Case, motherboard, processor socket, slots and connectors, copper traces, chipset, firmware chip, clock crystal, coin battery |
| Thinking | Processor: its lid, its silicon, one core, and inside it the fetch and decode stages, registers, arithmetic unit, branch predictor, caches and memory controller |
| Remembering | Memory stick, one memory chip, its rows and columns, one memory cell. Solid-state drive, its controller, one flash chip, one flash cell |
| Drawing | Graphics card, graphics chip, one group of its many small cores, video memory, display output |
| Power and heat | Power supply, voltage regulators, processor cooler, heat pipes, fans |
| Connecting | USB, network and Wi-Fi hardware |
| Small parts | One resistor, one capacitor, one inductor, one diode |
| The foundations | One logic gate, one adder, one circuit that holds a bit, one transistor, silicon, electrons |

For every part, the visitor can find out:

1. **What does it look like?** A beautiful, believable model at its true size relative to everything else.
2. **What is it for?** One sentence anyone would understand.
3. **How does it work inside?** Open it and watch it work.
4. **Who does it talk to?** Its connections light up, showing what travels along them.
5. **What does software use it for?**
6. **What if it were missing?** Take it out and see what happens.

### The software: what is really going on in there

Software gets the same care as hardware. Each idea below becomes something visible, moving and touchable:

- **From code to action:** how a line of code becomes instructions, and how the processor carries them out.
- **Starting up:** power button, firmware, operating system, desktop.
- **The operating system:** what the kernel is, and how programs ask it for things.
- **Processes and threads:** many programs sharing a few cores and taking turns.
- **A program in memory:** its code, its global data, its stack and its heap, laid out as a place you can visit.
- **The stack:** function calls stacking up and vanishing as they return.
- **The heap:** asking for memory, getting a block, using it, giving it back. Then the interesting failures: gaps that are too small to use, a leak that slowly fills everything, and use of a block after it was given back.
- **Virtual memory:** each program believes it has the whole memory to itself, while its pages are really scattered across the physical chips.
- **Caches:** why some data arrives at once and some takes an age.
- **Interrupts and drivers:** how hardware gets the attention of software.
- **Files:** what happens when something is saved, and why it survives when the power goes off.
- **Processor and graphics together:** who does what, how work is handed over, and why thousands of simple cores suit pictures and AI.
- **Networks:** a message leaving the machine and a reply coming back.

### The Software Lens: where the two halves meet

This is the signature feature. Switch it on at any time and the software appears **inside the hardware, in the place where it physically is**.

- Look at the memory sticks and see which chips hold the program, its stack and its heap.
- Select a block on the heap and watch a thread of light lead from the line of code that asked for it, to the program's own view of memory, through the page table, to the real cells holding its bits.
- Look at the processor and see which program each core is running right now.
- Look at the drive and see a file as the pieces it is really stored in.
- Look at the graphics card and see the picture it is building.

It also works the other way: select any piece of hardware and see which software is using it, and why.

The visitor should come away knowing that software is always somewhere. Every bit of it is a physical state in a real part, such as a stored charge in memory or a voltage on a wire.

## 3. The guided story: one key press

A story of about 8 to 10 minutes gives the first visit a spine. A small notes app is open on the screen. You press a letter. Time freezes, and you follow that letter through the whole machine and back.

The app does this:

```
wait for a key
if it is a lowercase letter:
    letter = letter - 32          (makes it a capital)
if the note is full:
    ask the heap for a bigger block, copy the note across, give back the old one
add the letter to the note
draw the note
```

It is tiny, yet it touches nearly everything. The story also makes sure the note is full at the moment you press the key, so you see the heap at work. The visitor's own letter is followed throughout.

**1. The desk.** An inviting room and a blinking cursor. Press a letter. The room holds its breath and the camera begins to move.

**2. The key.** The key falls in slow motion and makes contact. The keyboard's small controller works out which key it was and has a key number ready when the computer next asks for news, which it does many times a second.

**3. Inside the computer.** The glass opens and the machine is revealed in full for the first time. The motherboard lies below like a map, and each main part is introduced as the signal passes: what it is, what it does, how it connects. This is a showpiece and should make people stop and stare.

**4. The operating system.** The key number has arrived, and the USB hardware interrupts the processor to say so. The operating system responds, its driver works out which letter it is, and it wakes the notes app, which had been waiting among dozens of other programs.

**5. The code.** The app's code runs. One line unfolds into instructions, and one instruction unfolds into bits.

**6. The processor.** Lift the lid and enter one core. Follow that single instruction as it is fetched, understood and carried out. The letter waits in a register, the arithmetic unit changes it, and the result goes back.

**7. One switch.** The deepest point, visited once and done superbly. From the arithmetic unit, down into one adder, one gate and one transistor.

- See the transistor as a physical object: source, drain, gate, insulator, silicon. Begin with the simple flat shape, then fold it into the wrapped shape used in modern chips.
- Learn its one job: a small voltage in one place decides whether current can flow in another. It is a switch with no moving parts, controlled by electricity.
- See why that matters. A few switches make a gate that can make a decision. A few gates can add. A loop of gates can remember. Everything else is built from that.
- Go inside: silicon atoms, electrons jittering, the field drawing them together until a path forms.
- Then pull back, and back, and back, as one switch becomes billions.

**8. The memory.** The new letter needs a home. The app's block on the heap is full, so it asks for a bigger one. Watch the space being found, the note copied across and the old block returned. Then switch on the Software Lens and follow the letter into a real memory stick, a chip, a row, and one cell holding a tiny charge.

**9. The graphics card.** The processor hands over the job of drawing. Thousands of small cores work side by side and the picture forms in video memory.

**10. The screen.** The finished frame travels up the cable. One pixel changes, and its red, green and blue light reaches your eye. Pull back: it is one dot in your letter, on the monitor, on the desk.

**11. The return.** Time restarts and the letter simply appears. One line says how little time it really took. Then: "Now take it apart yourself."

**A small gift along the way.** Turning any lowercase letter from `a` to `z` into a capital flips exactly one bit. For example, `a` is `0110 0001` and `A` is `0100 0001`. Show it where it lands best. In the RISC-V instruction set, the instruction that does it can be `addi a0, a0, -32`, encoded as `0xFE050513`.

## 4. Taking it apart yourself

Free exploration is where most time will be spent, so it matters as much as the story. It opens after the story, or at once for anyone who skips it.

**Exploring**

- Move continuously from the whole desk down to an electron and back, by scrolling or pinching.
- Click any part to pick it up, turn it, open it and learn about it.
- One control pulls the entire computer apart into a perfect floating exploded view, and puts it back together.
- Turn the Software Lens on or off anywhere.
- Search for any term, such as "heap", "capacitor" or "cache", and fly there.
- Pause, slow or rewind time.
- Share a link that restores the exact place, moment and theme.

**"What happens when..."** Short interactive scenes of a minute or two. Each one crosses software and hardware, and lets the visitor change something and see the effect:

- ...I press the power button?
- ...I open an app?
- ...my program asks for memory, and never gives it back?
- ...one function calls another, and another, and never stops?
- ...I save a file and pull the plug?
- ...twenty programs run at once?
- ...a game draws one frame?
- ...data is in the cache, and when it is not?
- ...I load a web page?
- ...a program crashes?

**A memory playground.** A small space where the visitor calls functions, creates objects, frees them and forgets to free them. The stack and heap respond live, beside the real code that does it. This should become the link people send to friends learning about memory for the first time.

**Explanations come in three depths**, chosen by the visitor and remembered. Curious is the default:

- **Simple:** one or two plain sentences, no jargon.
- **Curious:** a short paragraph with the reason behind it.
- **Expert:** precise terms, real numbers, sources, and what was simplified.

Everything is told through short on-screen text, with no voiceover. The words are warm and concrete, say the interesting thing first, and never fill a panel just because the panel is there.

A small **ruler** is always visible and shows the current scale against something familiar. Where a scene is in slow motion, a line beneath it says so in plain words, such as "Slow motion: 200 times slower than real life". Other scenes have no such line.

## 5. How it looks

There are two complete worlds. Neither is a recolour of the other. Switching between them is itself a moment worth showing a friend: light sweeps through the scene, shadows swing round, and lamps come on or go out, at whatever depth the visitor happens to be.

### Night: the glowing city

- The desk sits by a window in a dark room, with a city outside, soft rain perhaps, and one lamp. The computer glows softly through its glass side.
- The inside of the computer feels like a city after dark. The motherboard is the ground plan, the parts are districts, and the copper traces are streets catching the light. Closer in, the processor is a city of its own.
- Light is meaning. It shows data moving, electricity flowing or a part at work. Nothing glows for decoration.
- Restrained colour: a small palette, one accent for the visitor's letter that follows it through the whole journey, and real darkness around it.
- Depth, haze, soft reflections and gentle bloom. Think of a long-exposure photograph more than a neon poster.

### Afternoon: the warm café

- The desk is in a cosy, café-like corner on an autumn afternoon. Low golden sun comes through a window, leaves drift outside, a cup steams, and dust floats in the light. A small season switch turns autumn to spring, with blossom, fresher greens and clearer light.
- The same city becomes a beautifully made object in the sun. Real materials seen up close: brushed metal, copper, glass, ceramic and matte circuit board, with paper and pale wood for the diagrams, and long soft shadows.
- Data and electricity move as honey-coloured light, readable in full daylight.
- Cream, amber, rust, sage and soft brown. Never plain white.
- It should make someone want to stay for an hour.

### Both

- **Parts look real.** Every component is modelled in 3D with believable proportions, materials and small details: solder joints, printed labels, pins, screws, fan blades. Proportions follow published standards and real measurements. Someone who has seen the site should be able to open a real computer and name what they see.
- **Parts open beautifully.** Lids lift, layers separate and casings turn to glass, always showing how the pieces fit together.
- **3D and 2D belong together.** Objects unfold into diagrams and diagrams fold back into objects. The visitor always sees that they are the same thing.
- **Transitions carry meaning.** Moving down a level always looks like entering the thing you were looking at. The next world is visibly waiting inside the last one. There are no cuts and no fades to black between levels.
- **Motion has weight.** The camera eases like a real one. Nothing snaps or bounces without reason, and nothing makes people feel sick.
- **Typography** is confident and quiet, and as considered as a good printed book. Labels are crisp at every zoom, never overlap, and appear only when useful.
- **Every frame is worth a screenshot.** Pause anywhere and it should be well composed, with a clear subject.
- **It has its own identity.** Avoid the usual signs of generated design: purple gradients, floating glass cards, generic icons, emoji, stock sci-fi interface clutter.

### Sound

Off until the visitor turns it on, and never needed to understand anything. Each depth has its own atmosphere, from room tone and rain or café murmur down to something almost silent at the electrons. Signals make soft, musical sounds tied to real activity. The visitor's letter has its own single note, which returns when the pixel lights. All of it is generated by the page or freely licensed.

## 6. It must be true

This matters as much as the beauty.

**Faithful to a modern computer.** The parts, how they connect, and how software uses them match how current mainstream computers generally work. Where real designs differ, show the common approach and say in the Expert text what varies. Use no brand names, product names or lookalike designs in the experience. Sources may name them.

**Real behaviour where behaviour is the lesson.** These respond correctly to whatever the visitor does, and are never fixed animations:

- The notes app's code, its instructions, and the processor's registers and memory as they run. The model is a simple 64-bit processor that follows a real, published instruction set. RISC-V RV64I is a good fit, because its specification and tests are open. Name it only in the Expert text and About page.
- The stack, the heap, virtual memory and the caches.
- The operating system sharing the processor between programs.
- One adder, one gate, one bit of storage and one transistor.

Everything else can be a faithful illustration or a scripted scene. There is no need to simulate the whole processor in gates or to produce a real chip layout.

**The Software Lens never lies.** When it says a piece of data is in a certain place, that agrees with the code, the program's own view of memory, the page table and the physical location shown.

**Say what is simplified.** A real memory system spreads data across chips in complicated ways, and a real core handles many instructions at once and out of order. Show the clear version, then tell the visitor honestly what a real one adds. An About page explains what is a working model and what is illustrated.

**Common myths to avoid**

- Electrons do not race along wires at nearly the speed of light. The electric field travels quickly, and the electrons themselves drift slowly.
- A 1 is a voltage range or a stored charge. No electron is "a 1".
- Transistors in a chip do not click like mechanical switches.
- Current is not used up as it flows.
- The stack and the heap are not separate chips or special kinds of memory. They are areas of the same memory, used in different ways.
- Freeing memory does not normally erase it.
- Memory and storage are different things.
- Pressing a key does not send a letter straight to the app.
- More cores do not make a single task faster by themselves.
- Chip process names such as "3 nm" are not the measured size of any one part of a transistor.

**Every claim has a source.** Keep a public ledger of every factual claim on the site, with its source, a link and the date checked. A reader can get from any claim to its source.

- Prefer primary sources: official specifications, manufacturer documents, operating system documentation, university course material, standard textbooks and peer-reviewed papers.
- One primary source is enough. Without one, a claim needs two independent sources that agree. Numbers measured from the working model are marked as such.
- If a claim cannot be verified, remove it. If sources disagree, say so or leave it out.
- The same applies to looks. Keep references for the shape, size and layout of each part.
- The Expert view links to the sources.

**Borrow nothing silently.** Similar projects exist, including processor simulators, 3D chip explorers and memory visualisers. Copy no code, text, models or design. Credit anything open source that is used, and follow its licence.

**Room to grow.** The desktop comes first and must be finished on its own. A laptop follows as a second machine, using the "Laptop pass" at the end of this file. Build nothing for it now. The only requirement is that adding it later should not mean rewriting an explanation or a software scene.

## 7. It must work for everyone, for free

**Cost and hosting**

- A fully static site on GitHub Pages. No server, account, API key, paid service, paid asset or tracking.
- It makes no requests to other domains. Once everything has loaded, it works offline.
- GitHub Pages cannot set custom response headers, and has a soft limit of 100 GB of traffic a month and a 1 GB site limit. Design for this. Aim for under 15 MB for a full visit, which allows roughly 6,600 full visits a month. Show something beautiful within 2 seconds on a 10 Mbps connection, and let the rest arrive unnoticed.
- It works from a project path such as `username.github.io/repo-name/`.

**Speed**

- Smooth throughout the story, transitions included: 95% of frames within 17 ms on an ordinary recent laptop, and within 34 ms on a mid-range phone. Say which devices were real and which were simulated.
- Quality adapts quietly to the device. The story and the truth stay complete at every quality level.
- It stays cool when idle or in a hidden tab, and runs for 30 minutes without slowing down or growing in memory.

**Devices and people**

- Laptop first, and a genuinely good phone experience: portrait layout, touch gestures, an on-screen way to press a letter, and text readable without zooming.
- Current versions of Chrome, Safari, Firefox and Edge.
- The whole journey can be completed with only a keyboard, and with a screen reader through real text descriptions of each stop.
- Meaning is never carried by colour alone.
- Reduced motion replaces the flights with calm dissolves and loses no content.
- Text meets WCAG AA contrast in both themes, including over the 3D scene.
- Without 3D support, the visitor gets a complete illustrated version, never a blank page.

## 8. Details that make it special

These come after the first release:

- **Your letter, your journey.** The accent colour, the bits and the final shareable image belong to the letter the visitor pressed.
- **Build it back.** Start with an empty case and put the computer together. Each part explains why it is needed as it goes in, and the machine only starts when everything required is there.
- **How long is a tick?** Stretch one processor tick to one second and show how long everything else would take: reading the cache, memory, the drive, a reply from across the world.
- **X-ray everything.** One control turns every casing to glass.
- **Photo mode.** Hide the interface, frame a shot, and save it.
- **Small discoveries** hidden in each part for people who linger, all of them true.

Leave out accounts, scores, badges, chat, AI features and anything else that pulls attention from the machine.

## 9. What the work itself must achieve

Tools, structure, order and methods are yours to choose. Use a swarm of subagents freely wherever work is independent. Whatever you choose, these must be true along the way:

- **The riskiest things are proven first.** The earliest version on the live site is one thin, complete journey in both themes: a key press, the open computer, the operating system, the processor, one transistor, the heap, real memory cells, and the lit pixel. It shows that the look, the speed and the working models can all live together before anything is widened.
- **Harry approves the look before it spreads.** Show him that journey, along with the strongest alternative looks you rejected. Until he answers, continue only with work that would survive a change of look, such as the working models, research and checks. This is the one planned pause.
- **One taste runs through everything.** However many agents contribute, it should feel made by one person.
- **Judges are never makers.** Facts, looks and correctness are judged by fresh agents that did not build the thing, using the running site, real screenshots and recordings, and reference photos.
- **Finished things stay finished.** Later work never quietly makes an earlier part worse in looks, truth or speed. Something automatic notices if it does.
- **Anyone can pick it up.** A new session can continue from the repo alone, with decisions, progress and next steps written down. Commits are small, with one-line Conventional Commits subjects and no AI attribution.
- **Decisions keep moving.** Make reasonable choices and record them. Beyond the planned pause, ask only if something needs installing on Harry's computer outside the project, would cost money, would break a rule in sections 6 or 7, or cannot be undone.
- **Quality beats scope.** Fewer parts at full quality always win over more parts at average quality.

## 10. Definition of done

**The first release contains:**

- The complete guided story.
- These, finished to full depth: the open computer and motherboard, the processor, the memory stick, the graphics card, the transistor and electrons, the stack and heap, and the Software Lens.
- The memory playground.
- Three "What happens when..." scenes, chosen for how much they teach.
- Every other part on the map, visible in its right place with its name and one true sentence. It does not pretend to open.

Everything else on the map, and all of section 8, comes afterwards through the passes at the end of this file.

Each item below is shown with evidence. A claim without evidence counts as not done.

**True**

- [ ] The processor model passes the official tests for the instruction set it follows.
- [ ] The heap and stack behave correctly through at least 10,000 random sequences of calls, allocations and frees: no two live blocks overlap, and leaks, gaps and overflows appear exactly when they should.
- [ ] An automatic check confirms that the code, the program's view of memory, the page table and the Software Lens always agree on where data is.
- [ ] The story works for all 26 letters and at least 20 other keys.
- [ ] Every factual claim is in the ledger. A fresh fact checker has tried to prove each one wrong, and every dispute is resolved.
- [ ] A fresh reviewer has compared every visible part's look, size and connections with references, and found nothing outdated, misplaced or copied from one brand.

**Beautiful**

- [ ] The full story has been recorded in both themes on laptop and phone sizes and watched from start to finish by fresh reviewers, who found no jarring cut, overlapping label, empty frame or unreadable text.
- [ ] Random screenshots from anywhere, at least 40 of them, look deliberately composed.
- [ ] Shown each finished part with its label removed, a fresh reviewer can match it to a photo of the real thing.
- [ ] Neither theme looks like a filtered version of the other.
- [ ] Harry has seen it and is proud to send it to a friend.

**Clear**

- [ ] For every finished part, a fresh reader using the default text can say what it is for, how it works, and what software uses it for.
- [ ] A fresh reader can also answer: How did my key press reach the app? How does code become something hardware can do? What is the difference between the stack and the heap, and where are they physically? What is a transistor for? Why have both a processor and a graphics card?
- [ ] No idea is explained twice in full. No term is used before it is explained, or it can be opened on the spot.

**Built well**

- [ ] A fresh clone runs, tests and builds with one documented command each.
- [ ] Every push is checked automatically, and a failing check never reaches the live site.
- [ ] A new part, with its model, explanations and sources, can be added without editing any unrelated part. Prove it by adding one and removing it again.
- [ ] Each explanation is written once and used everywhere it appears, including for screen readers and the version without 3D.
- [ ] A fresh engineer, given only the repo, can explain how a key press travels through the code and find where to change any named part.
- [ ] The code is as simple as the result allows: no dead code, no machinery for features that do not exist yet, and a written reason for every dependency.
- [ ] Every bug found along the way has a check that would catch it again.

**Solid**

- [ ] It is live on GitHub Pages and works from the project path.
- [ ] Speed, size, offline, accessibility and browser targets in section 7 are measured and met. Any that could not be tested on real hardware are listed plainly.
- [ ] Ten minutes of random clicking, zooming, resizing, theme switching and time scrubbing causes no error and no stuck state.
- [ ] Old or damaged share links, failed downloads and a lost 3D view all recover to something useful.
- [ ] The README shows the piece at its best and credits every source and library.

Finish with an honest report: what is excellent, what is merely good, what is missing, and the one thing you would improve next.

---

# After the first run

No single run will reach the ideal, so expect to run these in fresh sessions. They are often where the magic comes from.

**Next parts pass** (repeat until every part is finished)

> Read VISION.md and the project notes. List every part, software idea and scene with its state: finished, basic or missing. Take the three whose absence hurts understanding most and finish them to the standard of the best one already there.

**Laptop pass** (only once every part on the desktop's map is finished)

> Read VISION.md and the project notes. Add a general modern laptop as a second machine, to the same standard as the desktop, with no brand. The desktop must not change in looks or behaviour.
>
> One control switches between the two at any time. The change is a showpiece: the desktop's parts lift out, shrink, flatten, merge or disappear, and settle into the laptop. The visitor sees where every part went, and can reverse it. Switching while looking at a part leads to its equivalent in the other machine. If it has none, one sentence says why.
>
> Reuse every explanation that is true for both, such as the transistor, the memory cell, the stack and heap, and the operating system. Write new ones only where the laptop truly differs: the battery and charging, the built-in screen, keyboard and trackpad, thin cooling, graphics that often share a chip and memory with the processor, memory that is often soldered down, sleep, and slowing down to stay cool or save power. Check which of these are common and which vary, and say so.
>
> Add a side-by-side view that answers one question for each part: why did the designers choose differently here? Cover size, heat, power, speed, repair and upgrades. Update the guided story so it is true on both machines, including the different path the picture takes when graphics share memory with the processor. Apply sections 5, 6, 7 and 10 to everything new.

**Beauty pass**

> Read VISION.md and the project notes. Record the full story and every finished part in both themes on laptop and phone. Rank them from most to least impressive. Improve the bottom three until a fresh reviewer can no longer pick them out as the weakest. Change no facts.

**Truth pass**

> Read VISION.md. You did not build this and you suspect it is wrong. Try to disprove every claim, model and visual on the site using primary sources and reference photos. Fix what you disprove, and add a check so it cannot return.

**Wonder pass**

> Read VISION.md. Use the site as a curious 20-year-old who writes code and has never understood the hardware, then as a hardware engineer. Write down each moment of boredom, confusion or doubt. Fix the five worst. Then add one true, surprising detail to each finished part that makes someone say "wait, really?"
