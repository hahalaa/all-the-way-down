# 1. Everything in the scenes is drawn by code

**Decision.** Every shape and texture is generated in the browser. There are no downloaded models, photos or texture files.

**Why.** Models of real products carry licences and brand details that VISION.md rules out. Generated wiring can also keep revealing detail during a dive, which a fixed image cannot. The whole site stays under 1 MB as it is sent, compressed, not counting the pictures for the version without 3D.

**Cost.** Each new part has to be modelled in code, which is slower than importing one, and organic shapes are hard to do well.
