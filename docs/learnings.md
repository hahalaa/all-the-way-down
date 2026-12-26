# Learnings

- Vite reloads the page whenever a file in `public/` changes. A script that takes pictures from the dev server must write them after the last one is taken, or the page falls back to its default theme.
- A half-size pass samples the full-size depth texture exactly on pixel edges, and rounding flips from row to row. Flat surfaces showed faint bands until the shader snapped to a pixel centre once and stepped from there.
- `renderer.compileAsync` depends on the current render target. Set the off-screen target first, or every shader compiles again on first use.
- Text drawn in 3D at a font size below one unit disappears. `Card` takes a `unit` so it can be laid out in millimetres.
- `requestAnimationFrame` timings mean little on a busy machine. Check the load average first and use `EXT_disjoint_timer_query_webgl2` for GPU time.
- Replacing the caption removes the button that had keyboard focus. Focus moves to the new heading, which also makes screen readers announce the stop.
- three.js 0.188 deprecates `PCFSoftShadowMap` and names the thin-film range `iridescenceThicknessMinimum` and `iridescenceThicknessMaximum`.
- Linux runners on GitHub have no graphics chip, so each 3D frame is drawn in software and takes seconds. The browser tests run on `macos-latest`, which has one. That machine can queue for over ten minutes, so publishing does not wait for it: run `npm test` before every push.
- `--use-angle=swiftshader` hides the missing chip from `failIfMajorPerformanceCaveat`. Use `--disable-gpu --enable-unsafe-swiftshader` to see what a computer without one shows.
