/** From rendered worlds to the final picture: soft contact shadows, depth of field, bloom and the film response. */
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DEPTH = `
uniform sampler2D tDepth; uniform float uNear, uFar;
float depthAt(vec2 uv){ float z = texture2D(tDepth, uv).x; return uNear * uFar / (uFar - z * (uFar - uNear)); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

const pass = (frag: string, uniforms: Record<string, unknown>) =>
  new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: `varying vec2 vUv;\n${frag}`, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
  });

const LEVELS = 6;

export class Post {
  readonly a: THREE.WebGLRenderTarget;
  readonly b: THREE.WebGLRenderTarget;
  private hdr: THREE.WebGLRenderTarget;
  private ao: THREE.WebGLRenderTarget;
  private blur: THREE.WebGLRenderTarget;
  private bloom: THREE.WebGLRenderTarget[] = [];
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  readonly aoPass = pass(`${DEPTH}
    uniform vec2 uTan; uniform float uRadius; uniform vec2 uShift;
    // Read depth at pixel centres: halfway between two pixels, rounding flips from row to row and shows up as bands.
    vec3 at(vec2 uv){ vec2 n = vec2(textureSize(tDepth, 0)); uv = (floor(uv * n) + .5) / n; float z = depthAt(uv); return vec3(((uv * 2. - 1.) + uShift) * uTan * z, z); }
    void main(){
      vec2 px = 1. / vec2(textureSize(tDepth, 0)), uv = (floor(vUv / px + .01) + .5) * px;
      vec3 p = at(uv);
      if (p.z > uFar * .9) { gl_FragColor = vec4(1.); return; }
      vec3 l = p - at(uv - vec2(px.x,0.)), r = at(uv + vec2(px.x,0.)) - p;
      vec3 d = p - at(uv - vec2(0.,px.y)), u = at(uv + vec2(0.,px.y)) - p;
      vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));
      if (n.z > 0.) n = -n;
      float turn = ign(gl_FragCoord.xy) * 6.2832, sum = 0.;
      for (int i = 0; i < 8; i++) {
        float f = (float(i) + .5) / 8.;
        float a = turn + float(i) * 2.39996;
        vec2 o = vec2(cos(a), sin(a)) * f * uRadius / (p.z * uTan) * .5;
        vec3 v = at(uv + o) - p;
        float len = length(v);
        sum += max(0., dot(v / max(len, 1e-9), n) - .1) * smoothstep(1.6, .4, len / uRadius);
      }
      gl_FragColor = vec4(vec3(clamp(1. - sum / 8. * 2.5 * smoothstep(30., 12., p.z / uRadius / 2.), 0., 1.)), 1.);
    }`, { tDepth: null, uNear: 1, uFar: 2, uTan: new THREE.Vector2(), uShift: new THREE.Vector2(), uRadius: 0.3 });

  /** The alpha channel carries how far out of focus each point is: negative in front of the subject, positive behind. */
  readonly joinPass = pass(`${DEPTH}
    uniform sampler2D tA, tB, tAo; uniform float uMix, uAo, uFocus, uAperture; uniform vec2 uAoPx;
    void main(){
      vec3 a = min(texture2D(tA, vUv).rgb, 60.);
      if (uAo > 0.) {
        float o = texture2D(tAo, vUv + uAoPx).x + texture2D(tAo, vUv - uAoPx).x + texture2D(tAo, vUv + uAoPx * vec2(1., -1.)).x + texture2D(tAo, vUv + uAoPx * vec2(-1., 1.)).x;
        a *= mix(1., mix(o * .25, 1., smoothstep(1.2, 5., max(a.r, max(a.g, a.b)))), uAo);
      }
      if (uMix > 0.) a = mix(a, min(texture2D(tB, vUv).rgb, 60.), uMix);
      float c = 0.;
      if (uAperture > 0.) { c = depthAt(vUv); c = (c - uFocus) / c; c = clamp(sign(c) * max(abs(c) - .035, 0.) * uAperture * 1.25, -1., 1.); }
      gl_FragColor = vec4(a, c);
    }`, { tDepth: null, uNear: 1, uFar: 2, uFocus: 1, uAperture: 1, tA: null, tB: null, tAo: null, uMix: 0, uAo: 1, uAoPx: new THREE.Vector2() });

  readonly blurPass = pass(`
    uniform sampler2D tHdr; uniform float uAspect;
    float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main(){
      vec4 mid = texture2D(tHdr, vUv);
      float c = mid.a; vec4 sum = vec4(mid.rgb, 1.);
      float turn = ign(gl_FragCoord.xy) * 6.2832, near = 0.;
      for (int i = 0; i < 16; i++) {
        float r = sqrt((float(i) + .5) / 16.);
        float a = turn + float(i) * 2.39996;
        vec2 uv = vUv + vec2(cos(a) / uAspect, sin(a)) * r * .018;
        vec4 at = texture2D(tHdr, uv);
        float s = at.a;
        // A sample spreads here if it is blurred at least this far, and sharp foregrounds do not smear over it.
        float w = smoothstep(r - .15, r + .05, min(abs(s), s < 0. ? 1. : abs(c) + .02));
        near = max(near, s < 0. ? w * -s : 0.);
        sum += vec4(min(at.rgb, 3.), 1.) * w;
      }
      gl_FragColor = vec4(sum.rgb / sum.a, clamp(max(abs(c) * 3., near * 2.), 0., 1.));
    }`, { tHdr: null, uAspect: 1 });

  private downPass = pass(`uniform sampler2D t; uniform vec2 px; uniform float uFirst;
    vec3 s(float x, float y){ vec3 c = texture2D(t, vUv + vec2(x, y) * px).rgb; if (uFirst > 0.) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(.75, 2.4, m) * min(1., 14. / max(m, 1e-4)); } return c; }
    void main(){ gl_FragColor = vec4(s(0.,0.) * .25 + (s(-1.,-1.) + s(1.,-1.) + s(-1.,1.) + s(1.,1.)) * .125 + (s(-2.,0.) + s(2.,0.) + s(0.,-2.) + s(0.,2.)) * .0625, 1.); }`,
    { t: null, px: new THREE.Vector2(), uFirst: 0 });

  private upPass = pass(`uniform sampler2D t; uniform vec2 px;
    vec3 s(float x, float y){ return texture2D(t, vUv + vec2(x, y) * px).rgb; }
    void main(){ gl_FragColor = vec4((s(-1.,-1.) + s(1.,-1.) + s(-1.,1.) + s(1.,1.) + 2. * (s(-1.,0.) + s(1.,0.) + s(0.,-1.) + s(0.,1.)) + 4. * s(0.,0.)) / 16., 1.); }`,
    { t: null, px: new THREE.Vector2() });

  readonly finalPass = pass(`
    uniform sampler2D tHdr, tBlur, tBloom; uniform float uBlur, uBloom, uExposure, uDay, uTime; uniform vec2 uCentre; uniform vec3 uHaze;
    float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    // The ACES film response, as fitted by Stephen Hill (MIT licence).
    vec3 film(vec3 c){
      c = mat3(.59719,.07600,.02840, .35458,.90834,.13383, .04823,.01566,.83777) * c;
      c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081);
      return clamp(mat3(1.60475,-.10208,-.00327, -.53108,1.10813,-.07276, -.07367,-.00605,1.07602) * c, 0., 1.);
    }
    void main(){
      vec3 c = texture2D(tHdr, vUv).rgb;
      if (uBlur > 0.) { vec4 b = texture2D(tBlur, vUv); c = mix(c, b.rgb, b.a * uBlur); }
      vec3 bloom = texture2D(tBloom, vUv).rgb;
      c = c + bloom * uBloom + uHaze * (.4 + .6 * vUv.y);
      vec2 v = (vUv - uCentre) * vec2(1.05, 1.);
      c *= mix(1., smoothstep(1.15, .15, length(v)), mix(.62, .34, uDay));
      c = film(c * uExposure);
      c = pow(c, vec3(1. / 2.2));
      // Shadows lean blue at night and umber in the afternoon.
      float l = dot(c, vec3(.299, .587, .114));
      c += mix(vec3(-.006, .002, .018), vec3(.022, .008, -.012), uDay) * (1. - l) * (1. - l);
      c += (ign(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * mix(.018, .012, uDay);
      gl_FragColor = vec4(c, 1.);
    }`, { tHdr: null, tBlur: null, tBloom: null, uBlur: 0, uBloom: 0.1, uExposure: 1, uDay: 0, uTime: 0, uCentre: new THREE.Vector2(0.5, 0.5), uHaze: new THREE.Color(0) });

  constructor(private renderer: THREE.WebGLRenderer, samples: number) {
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    // Half the memory traffic of the full format, for passes that need no alpha.
    const light = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, depthBuffer: false };
    const world = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(1, 1) });
    this.a = world();
    this.b = world();
    this.hdr = new THREE.WebGLRenderTarget(1, 1, o);
    this.ao = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.blur = new THREE.WebGLRenderTarget(1, 1, o);
    for (let i = 0; i < LEVELS; i++) this.bloom.push(new THREE.WebGLRenderTarget(1, 1, light));
    this.quad.frustumCulled = false;
  }

  /** Compile every pass, then draw each once. `settle` waits for the graphics chip in between. */
  async prepare(settle: () => Promise<void>): Promise<void> {
    const { aoPass, joinPass, blurPass, downPass, upPass, finalPass } = this;
    const passes = [[aoPass, this.ao], [joinPass, this.hdr], [blurPass, this.blur], [downPass, this.bloom[0]], [upPass, this.bloom[0]], [finalPass, null]] as const;
    await Promise.all(passes.map(([m, to]) => {
      this.quad.material = m;
      this.renderer.setRenderTarget(to);
      return this.renderer.compileAsync(this.quad, this.cam);
    }));
    for (const [m, to] of passes) {
      this.draw(m, to);
      await settle();
    }
  }

  resize(w: number, h: number): void {
    for (const t of [this.a, this.b, this.hdr]) t.setSize(w, h);
    this.ao.setSize(w >> 1, h >> 1);
    this.blur.setSize(w >> 1, h >> 1);
    this.bloom.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
  }

  private draw(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, clear = true): void {
    this.quad.material = m;
    this.renderer.autoClear = clear;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.quad, this.cam);
    this.renderer.autoClear = true;
  }

  /** `cam` is the camera that rendered target `a`, focused at `focus`. */
  finish(cam: THREE.PerspectiveCamera, focus: number, o: { mix: number; ao: number; blur: number; aperture: number; second: THREE.Texture | null }): void {
    const { aoPass, joinPass, blurPass, downPass, upPass, finalPass } = this;
    const tan = Math.tan((cam.fov * Math.PI) / 360) / cam.zoom;
    const depth = { tDepth: this.a.depthTexture, uNear: cam.near, uFar: cam.far };
    const set = (m: THREE.ShaderMaterial, v: Record<string, unknown>) => {
      for (const k in v) m.uniforms[k].value = v[k];
    };
    if (o.ao > 0) {
      set(aoPass, { ...depth, uRadius: focus * 0.045 });
      aoPass.uniforms.uTan.value.set(tan * cam.aspect, tan);
      const p = cam.projectionMatrix.elements;
      aoPass.uniforms.uShift.value.set(p[8], p[9]);
      this.draw(aoPass, this.ao);
    }
    set(joinPass, { ...depth, uFocus: focus, uAperture: o.blur > 0 ? o.aperture : 0, tA: this.a.texture, tB: o.second, tAo: this.ao.texture, uMix: o.second ? o.mix : 0, uAo: o.ao });
    joinPass.uniforms.uAoPx.value.set(1 / this.ao.width, 1 / this.ao.height);
    this.draw(joinPass, this.hdr);
    if (o.blur > 0) {
      set(blurPass, { tHdr: this.hdr.texture, uAspect: cam.aspect });
      this.draw(blurPass, this.blur);
    }
    let from: THREE.WebGLRenderTarget = this.hdr;
    this.bloom.forEach((t, i) => {
      set(downPass, { t: from.texture, uFirst: i ? 0 : 1 });
      downPass.uniforms.px.value.set(1 / from.width, 1 / from.height);
      this.draw(downPass, t);
      from = t;
    });
    upPass.blending = THREE.AdditiveBlending;
    for (let i = LEVELS - 1; i > 0; i--) {
      set(upPass, { t: this.bloom[i].texture });
      upPass.uniforms.px.value.set(1 / this.bloom[i].width, 1 / this.bloom[i].height);
      this.draw(upPass, this.bloom[i - 1], false);
    }
    set(finalPass, { tHdr: this.hdr.texture, tBlur: this.blur.texture, tBloom: this.bloom[0].texture, uBlur: o.blur });
    this.draw(finalPass, null);
  }
}
