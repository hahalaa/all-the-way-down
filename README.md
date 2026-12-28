# All the Way Down

What happens between pressing a key and seeing the letter appear on screen? Press one and follow it through a whole computer in 3D, down to a single transistor and back up to one dot of light.

**Try it here → https://hahalaa.github.io/all-the-way-down/**

| ![The open computer in the afternoon](public/stills/computer-afternoon.jpg) | ![One instruction inside the processor at night](public/stills/processor-night.jpg) |
| --- | --- |

To run it, you need Node 22 or later: `npm ci`, then `npm run dev`. `npm run build` makes the site, and `npm test` runs every check, some of them in Chrome. How it all fits together is in [docs/requirements.md](docs/requirements.md).

---

Built with [three.js](https://threejs.org) (MIT). Type set in [Alegreya, Alegreya Sans](https://github.com/huertatipografica/Alegreya) and [Sometype Mono](https://github.com/googlefonts/sometype-mono) (SIL Open Font License). The film response uses Stephen Hill's [ACES fit](https://github.com/TheRealMJP/BakingLab/blob/master/BakingLab/ACES.hlsl) (MIT). The model processor is checked with the official [RISC-V tests](https://github.com/riscv-software-src/riscv-tests) (BSD). Every fact on the site links to its source, and they are all listed in [src/content/claims.ts](src/content/claims.ts).
