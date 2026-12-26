# 2. Very small places are separate worlds

**Decision.** The desk, the transistor and the memory cells are three scenes, each in its own units. A small scene has an anchor that says where it sits in the desk scene and at what scale. One camera path runs through all of them, and the renderer blends from one scene to the next as the camera closes in.

**Why.** The journey covers seven powers of ten. Graphics hardware works in 32-bit numbers, which run out of precision long before that: a transistor placed directly on the desk would shake and tear. Positions are kept in 64-bit numbers and made relative to the camera before drawing.

**Cost.** Two scenes are drawn during a blend, and light does not pass between them.
