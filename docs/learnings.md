# Learnings

- Vite reloads the page whenever a source file or a file in `public/` changes, sometimes seconds later. A script that takes pictures from the dev server must block its web socket, or some pictures come out in the wrong theme or without the scene.
- A half-size pass samples the full-size depth texture exactly on pixel edges, and rounding flips from row to row. Flat surfaces showed faint bands until the shader snapped to a pixel centre once and stepped from there.
- `renderer.compileAsync` depends on the current render target. Set the off-screen target first, or every shader compiles again on first use.
- Text drawn in 3D at a font size below one unit disappears. `Card` takes a `unit` so it can be laid out in millimetres.
- `requestAnimationFrame` timings mean little on a busy machine. Check the load average first and use `EXT_disjoint_timer_query_webgl2` for GPU time.
- Replacing the caption removes the button that had keyboard focus. Focus moves to the new heading, which also makes screen readers announce the stop.
- three.js 0.188 deprecates `PCFSoftShadowMap` and names the thin-film range `iridescenceThicknessMinimum` and `iridescenceThicknessMaximum`.
- Linux runners on GitHub have no graphics chip, so each 3D frame is drawn in software and takes seconds. The browser tests run on `macos-latest`, which has one. That machine can queue for over ten minutes, so publishing does not wait for it: run `npm test` before every push.
- `--use-angle=swiftshader` hides the missing chip from `failIfMajorPerformanceCaveat`. Use `--disable-gpu --enable-unsafe-swiftshader` to see what a computer without one shows.
- A transparent surface that writes depth hides whatever is drawn after it. The thin oxide under the gate hid every electron in the channel until it stopped writing depth.
- Ink colours are mixed in linear light, where a 20% tint over a dark card is already bright. At night `printed` makes faint ink fainter, or white words on a tinted band drop to 2:1 contrast.
- To find edges from depth, compare one over depth. It changes evenly across a flat surface, while depth itself bends and draws false lines on distant floors.
- Every scene needs its own clock. With one shared clock, the scene being left was given the next scene's negative time and jumped back to its first frame on the way out.
