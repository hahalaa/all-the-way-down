// Takes the approval pictures: the chosen look beside the two strongest ones that were rejected.
// The rejected looks live only here. Run `npm run dev -- --port 5199` first, then `node scripts/looks.mjs [look]`.
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const LOOKS = {
  chosen: () => {},

  /** A plate from an engraved encyclopedia: ink outlines and hatching over a thin wash. White ink on dark paper at night. */
  'drawn-plate': () => {
    const { post } = window.director.stage, m = post.finalPass, finish = post.finish.bind(post);
    for (const k of ['tDepth', 'uNear', 'uFar']) m.uniforms[k] = { value: null };
    post.finish = (cam, focus, o) => {
      Object.assign(m.uniforms.tDepth, { value: post.a.depthTexture });
      m.uniforms.uNear.value = cam.near;
      m.uniforms.uFar.value = cam.far;
      finish(cam, focus, { ...o, blur: 0, ao: 0.6 });
    };
    m.fragmentShader = `varying vec2 vUv;
      uniform sampler2D tHdr, tBlur, tBloom, tDepth; uniform float uNear, uFar, uBlur, uBloom, uExposure, uDay, uTime; uniform vec2 uCentre; uniform vec3 uHaze;
      float z(vec2 uv){ float d = texture2D(tDepth, uv).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
      vec3 tone(vec2 uv){ vec3 c = texture2D(tHdr, uv).rgb * uExposure * mix(1.5, 1.05, uDay); return pow(c / (c + .75), vec3(1. / 2.2)); }
      float grey(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float hatch(vec2 p, float a, float gap, float w){ p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p; p.y += noise(p * .02) * 3.; return smoothstep(w + .7, w, abs(fract(p.y / gap) - .5) * gap); }
      void main(){
        vec2 px = 1. / vec2(textureSize(tHdr, 0)), p = gl_FragCoord.xy;
        // A hand is never quite steady.
        vec2 uv = vUv + (vec2(noise(p * .03), noise(p * .03 + 40.)) - .5) * px * 1.2;
        vec2 mid = (floor(uv / px) + .5) * px;
        float c0 = z(mid), e = 0., g = 0.;
        for (int i = 0; i < 4; i++) {
          vec2 o = (i == 0 ? vec2(1, 0) : i == 1 ? vec2(0, 1) : i == 2 ? vec2(1, 1) : vec2(1, -1)) * px;
          // One over depth changes evenly across a flat surface, so only real edges are left.
          e = max(e, abs(c0 / z(mid + o) + c0 / z(mid - o) - 2.));
          g = max(g, abs(grey(tone(uv + o)) - grey(tone(uv - o))));
        }
        float far = smoothstep(.45, .2, c0 / uFar);
        float line = max(smoothstep(.003, .012, e) * far, smoothstep(.10, .34, g) * .28);
        vec3 c = tone(uv);
        float l = grey(c), dark = mix(l, 1. - l, uDay);
        float shade = max(hatch(p, .7, 6., .55) * smoothstep(.36, .62, dark), hatch(p, -.75, 6., .5) * smoothstep(.55, .82, dark));
        float red = smoothstep(.16, .34, c.r - max(c.g, c.b));
        vec3 paper = mix(vec3(.040, .062, .098), vec3(.935, .868, .735), uDay) * (.95 + .07 * noise(p * .6) + .05 * noise(p * .01));
        vec3 ink = mix(vec3(.80, .88, .97), vec3(.24, .13, .07), uDay);
        vec3 wash = mix(paper + c * c * .42, paper * mix(vec3(1.), c * 1.35, .55), uDay);
        // Lettering on the cards is set in solid ink.
        float solid = mix(smoothstep(.62, .84, l), smoothstep(.42, .2, l) * .75, uDay);
        vec3 col = mix(wash, ink, clamp(line * .95 + max(shade * .42, solid), 0., 1.));
        col = mix(col, mix(vec3(1., .26, .40), vec3(.77, .07, .24), uDay), red * .85);
        col *= mix(1., smoothstep(1.2, .3, length(vUv - uCentre)), .25);
        gl_FragColor = vec4(col, 1.);
      }`;
    m.needsUpdate = true;
  },

  /** Everything becomes clear glass, so the whole machine is visible at once, lit only along its edges. */
  'x-ray': () => {
    const { director: d, look } = window, words = new Set();
    for (const part of [d.system, d.heap, d.lens]) part.group.traverse((o) => o.material?.map && words.add(o.material));
    const seen = new Set();
    for (const world of Object.values(d.worlds)) world.scene.traverse((o) => {
      for (const m of [o.material ?? []].flat()) {
        if (seen.has(m) || words.has(m) || !m.isMeshStandardMaterial || (o.isInstancedMesh && world === d.worlds.switch)) continue;
        seen.add(m);
        const before = m.onBeforeCompile, key = m.customProgramCacheKey();
        const day = { value: 0 };
        look.onTheme((t) => {
          day.value = t;
          // Glass adds light at night and takes it away in the afternoon.
          m.blending = t < 0.5 ? 2 : 1;
        });
        Object.assign(m, { transparent: true, depthWrite: false, side: 2 });
        m.onBeforeCompile = (s, r) => {
          before.call(m, s, r);
          s.uniforms.uXDay = day;
          s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uXDay;\nvoid main() {').replace('#include <opaque_fragment>', `
            float rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 1.6);
            vec3 tint = diffuseColor.rgb / max(.12, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)));
            vec3 glow = totalEmissiveRadiance * .5;
            gl_FragColor = uXDay < .5
              ? vec4(mix(vec3(.30, .52, .95), tint, .45) * (.006 + rim * .15) + outgoingLight * .035 + glow, 1.)
              : vec4(mix(vec3(.45, .27, .13), tint * .5, .5) + glow, .13 + rim * .8);`);
        };
        m.customProgramCacheKey = () => `${key}x`;
        m.needsUpdate = true;
      }
    });
  },
};

const only = process.argv[2];
await mkdir('docs/looks', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
await Promise.all(Object.entries(LOOKS).filter(([name]) => !only || only === name).map(async ([name, apply]) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => console.log(name, e.message));
  page.on('console', (m) => m.type() === 'error' && console.log(name, m.text().slice(0, 600)));
  // Without its web socket the dev server cannot reload the page between pictures.
  await page.routeWebSocket(/./, () => {});
  await page.goto('http://localhost:5199/');
  await page.waitForSelector('html[data-ready]');
  await page.waitForTimeout(5000);
  await page.evaluate(() => window.begin('k'));
  await page.evaluate(apply);
  for (const theme of ['night', 'afternoon']) for (const [name, stop, time] of [['open-computer', 'computer', 3], ['software-lens', 'lens', 9], ['transistor', 'transistor', 13]]) {
    await page.evaluate(([theme, stop, time]) => {
      const { director, travel, here, showTheme, look } = window;
      here.theme = theme;
      showTheme();
      look.setThemeMix(theme === 'night' ? 0 : 1);
      travel(stop, { cut: true });
      for (let i = 0; i < 40; i++) director.frame(0.05);
      director.time = time;
    }, [theme, stop, time]);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `docs/looks/${name}-${stop}-${theme}.jpg`, type: 'jpeg', quality: 86 });
  }
}));
await browser.close();
