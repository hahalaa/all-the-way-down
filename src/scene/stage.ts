/** Renders the worlds: one camera path runs from the desk to a transistor, and each world draws its own part of it. */
import * as THREE from 'three';
import { mix, onTheme, sweep, theme } from './look';
import { breathe, clamp, groupBy, ramp } from './kit';
import { Post } from './post';
import { FOV, HALF_VIEW, type Free } from '../content/desk';


/** A place at its own scale. The anchor says where it sits inside the desk world, and how small it is there. */
export type World = {
  scene: THREE.Scene;
  anchor: { at: THREE.Vector3; turn: THREE.Quaternion; scale: number };
  /** Distance (in this world's own units) at which it starts to appear, and at which it has fully arrived. */
  near: [number, number];
  /** The small world it lies inside, if it is not the desk's. */
  within?: string;
  /** Only there on a flight that starts or ends in it. Other flights pass through its place without it. */
  aside?: boolean;
};

/** Where to look from. The camera backs off until a `w` by `h` frame fits the free part of the window. */
export type Shot = {
  world: string;
  at: THREE.Vector3;
  yaw: number;
  pitch: number;
  w: number;
  h: number;
  aperture?: number;
};

type Pose = { at: THREE.Vector3; turn: THREE.Quaternion; dist: number; aperture: number };

/** `pixels` is the most device pixels to draw for each CSS pixel; `fine` adds contact shadows and focus. */
export type Quality = { pixels: number; fine: boolean };

/** Where things wait while the stage gets ready: seen by no camera, only by the lights, or only by the camera that draws newcomers once. */
const HIDDEN = 1, SHADOW = 2, FIRST = 3;
/** Seconds the camera takes to leave the still behind. */
const EASE = 2.4;
// Shadows end where their map ends. Fade them out there, or a hard edge sweeps across the walls as the camera flies.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('return mix( 1.0, shadow, shadowIntensity );',
  'vec2 rim = abs( shadowCoord.xy * 2. - 1. ); return mix( 1.0, shadow, shadowIntensity * ( 1. - smoothstep( .75, 1., max( rim.x, rim.y ) ) ) );');
type Program = { isReady(): boolean };

/** Light for reflections, painted as a simple room of glowing panels. */
class Surroundings {
  private scene = new THREE.Scene();
  private target: THREE.WebGLRenderTarget | undefined;
  private done = -1;
  private pmrem: THREE.PMREMGenerator;
  constructor(private renderer: THREE.WebGLRenderer, private worlds: Record<string, World>) {
    this.pmrem = new THREE.PMREMGenerator(renderer);
    const panel = (night: [string, number], day: [string, number], at: [number, number, number], size: [number, number, number], side: THREE.Side = THREE.FrontSide) => {
      const m = new THREE.MeshBasicMaterial({ side });
      const o = new THREE.Mesh(new THREE.BoxGeometry(...size), m);
      o.position.set(...at);
      this.scene.add(o);
      const a = new THREE.Color(night[0]).multiplyScalar(night[1]), b = new THREE.Color(day[0]).multiplyScalar(day[1]);
      onTheme((t) => m.color.copy(a).lerp(b, t));
    };
    panel(['#1a2436', 1.1], ['#8d7a62', 0.85], [0, 0, 0], [20, 14, 20], THREE.BackSide);
    panel(['#10141d', 0.9], ['#7d6046', 0.6], [0, -6.8, 0], [20, 0.2, 20]);
    panel(['#6f97dc', 6], ['#ffd9a0', 9], [-9.6, 2.5, -4], [0.2, 5, 7]);
    panel(['#4f72ad', 3.2], ['#f4ecd8', 5], [-3, 3, -9.8], [6, 4.5, 0.2]);
    panel(['#ffb066', 14], ['#ffdca4', 1.2], [-6, 1.5, 6], [1.6, 1.2, 1.6]);
    panel(['#9db6de', 5.5], ['#f3f0e4', 4.2], [3, 6.8, 3], [7, 0.2, 2.2]);
    panel(['#3f5a86', 3.2], ['#dfe2cf', 2.4], [9.8, 1, 3], [0.2, 7, 2.2]);
  }
  /**
   * The generator waits for each of its shaders in turn. Run it once with drawing swapped for compiling, and they compile side by side.
   * The empty result stands in for the real one, so the shaders that will use it can be compiled at the same time.
   */
  async rehearse(settle: () => Promise<void>): Promise<void> {
    const { renderer } = this, draw = renderer.render, ready: Promise<unknown>[] = [], first = new Map<unknown, () => void>();
    renderer.render = (s, c) => {
      const { material } = s as unknown as THREE.Mesh;
      ready.push(renderer.compileAsync(s, c));
      first.set(material, () => {
        Object.assign(s, { material });
        renderer.render(s, c);
      });
    };
    try {
      this.paint();
    } finally {
      renderer.render = draw;
    }
    await Promise.all(ready);
    const spare = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    for (const once of first.values()) {
      renderer.setRenderTarget(spare);
      once();
      await settle();
    }
    spare.dispose();
    this.refresh();
  }
  /** Light a world that arrived later. */
  light(w: World): void {
    w.scene.environment = this.target!.texture;
  }
  private paint(): void {
    const old = this.target;
    this.target = this.pmrem.fromScene(this.scene, 0.02);
    for (const w of Object.values(this.worlds)) w.scene.environment = this.target.texture;
    old?.dispose();
  }
  /** Repainting the reflections costs a few milliseconds, so it happens in steps while the light changes. */
  refresh(): void {
    const step = Math.round(theme.t * 12) / 12;
    if (step === this.done) return;
    this.done = step;
    this.paint();
  }
}

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  readonly key = new THREE.DirectionalLight();
  private child = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  private post: Post;
  private around: Surroundings;
  private from: Pose | undefined;
  private to: Pose | undefined;
  private pose: Pose = { at: new THREE.Vector3(), turn: new THREE.Quaternion(), dist: 1, aperture: 1 };
  private clock = 0;
  private length = 0;
  private shot: Shot | undefined;
  /** The worlds this flight starts and ends in, and where the camera changes from a world that stands aside to the one inside it. */
  private ends = new Set<string>();
  private change: [number, number] | undefined;
  private free: Free = { x: 0, y: 0, w: 1, h: 1 };
  /** How far the visitor has turned the view by hand. */
  readonly look = { yaw: 0, pitch: 0, zoom: 0 };
  private eased = { yaw: 0, pitch: 0, zoom: 0 };
  /** Reduced motion: hold the old picture and dissolve to the new one. */
  private dissolve = 0;
  /** The difference between this camera and the one that took the still, easing away once the live picture has replaced it. */
  private carry = { stretch: 1, dist: 1, x: 0, y: 0, left: 0 };
  /** How fast the still was moving when it was replaced, each second. The camera keeps that speed and loses it gently. */
  private drift = { zoom: 0, x: 0, y: 0 };
  private w = 1;
  private h = 1;
  scaleOf = 1;
  /** How far the eye has adjusted to a dim corner, from 0 to 1. */
  adjusted = 0;
  /** Set when nothing that casts a shadow is moving, so the shadows can be kept. */
  still = false;
  private lightAt = -1;
  /** Whether this frame draws the shadows, and whether they have fallen behind since they were drawn. */
  private moving = false;
  private owed = true;
  private queued: WebGLSync[] = [];
  private centre = new THREE.Vector2();
  private gl: WebGL2RenderingContext;

  constructor(canvas: HTMLCanvasElement, private worlds: Record<string, World>, private quality: Quality) {
    // Without a working graphics chip this fails, and the visitor gets the illustrated page instead of a slideshow.
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, failIfMajorPerformanceCaveat: true });
    this.gl = this.renderer.getContext() as WebGL2RenderingContext;
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.post = new Post(this.renderer, 4);
    this.around = new Surroundings(this.renderer, worlds);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(quality.fine ? 2048 : 1024, quality.fine ? 2048 : 1024);
    this.key.shadow.bias = -0.0012;
    this.key.shadow.radius = 3;
    worlds.desk.scene.add(this.key, this.key.target);
    const sun = new THREE.Color('#ffd09a').multiplyScalar(5), moon = new THREE.Color('#8fb2f0').multiplyScalar(1.5);
    // Spring light is clearer: less amber, and a little stronger.
    const fresh = new THREE.Color('#ffe6c4').multiplyScalar(5.3), day = new THREE.Color();
    onTheme((t) => this.key.color.copy(moon).lerp(day.copy(sun).lerp(fresh, theme.spring), t));
  }

  /** Fit the picture to the window. When only the words changed size, it glides to its new place. Returns whether it moved at once. */
  resize(w: number, h: number, free: Free): boolean {
    const cut = w !== this.w || h !== this.h;
    this.free = free;
    const ratio = Math.min(window.devicePixelRatio, this.quality.pixels);
    if (w !== this.w || h !== this.h || ratio !== this.renderer.getPixelRatio()) {
      this.w = w;
      this.h = h;
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(w, h, false);
      // This empties the canvas, so the next frame has to be drawn even if the graphics chip is behind.
      for (const q of this.queued.splice(0)) this.gl.deleteSync(q);
      const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
      this.post.resize(size.x, size.y);
      sweep.uWide.value = size.x;
    }
    if (cut) this.centre = this.middle();
    this.aim();
    if (this.shot) this.to = this.solve(this.shot);
    if (cut && !this.length && this.to) this.pose = this.to;
    return cut;
  }

  /** The middle of the clear part of the window. */
  private middle(): THREE.Vector2 {
    const { x, y, w, h } = this.free;
    return new THREE.Vector2(x + w / 2, y + h / 2);
  }

  private aim(): void {
    const { w, h, centre, carry, drift } = this, k = ramp(carry.left, 0, 1), on = this.coast();
    for (const c of [this.camera, this.child]) {
      c.aspect = w / h;
      c.setViewOffset(w, h, (0.5 - centre.x) * w - carry.x * k - drift.x * on, (0.5 - centre.y) * h - carry.y * k - drift.y * on, w, h);
    }
    this.post.finalPass.uniforms.uCentre.value.set(centre.x, 1 - centre.y);
  }
  /** Seconds of drift still in the camera: starts at full speed, ends at rest where it would have been without any. */
  private coast(): number {
    const { left } = this.carry;
    return EASE * Math.max(0, 1 - left) * left * left;
  }

  /**
   * Stand exactly where the still picture was taken from, so the live picture can replace it unseen.
   * `from` is that camera's distance, `unit` the size of 10 cm in CSS pixels now, and `x` and `y` how far the middle has moved.
   * Called for every frame while the picture fades, `dt` seconds apart, so that both move as one.
   */
  replaceStill(from: number, unit: number, x: number, y: number, dt: number): void {
    const was = this.carry, dist = this.h / (2 * HALF_VIEW * unit);
    this.drift = dt ? { zoom: Math.log(dist / was.dist) / dt, x: (x - was.x) / dt, y: (y - was.y) / dt } : { zoom: 0, x: 0, y: 0 };
    this.pose = this.to = { ...this.pose, dist };
    this.centre = this.middle();
    // The coming frame takes `dt` off again.
    this.carry = { stretch: from / dist, dist, x, y, left: 1 + dt / EASE };
  }

  /**
   * Whether the graphics chip still has three frames to finish. A longer queue shows everything later,
   * and `soften` would have to wait for all of it.
   */
  get behind(): boolean {
    const { gl, queued } = this;
    while (queued.length && gl.getSyncParameter(queued[0], gl.SYNC_STATUS) !== gl.UNSIGNALED) gl.deleteSync(queued.shift()!);
    return queued.length > 2;
  }

  /** Draw at a lower resolution when the device cannot keep up. */
  soften(): void {
    const q = this.quality, pixels = Math.min(q.pixels, window.devicePixelRatio);
    // A little sharpness first; then contact shadows and focus, which are more of the look; then sharpness again.
    if (pixels <= 0.85 && q.fine) q.fine = false;
    else q.pixels = Math.max(pixels > 1 ? 1 : 0.7, pixels * 0.85);
    this.resize(this.w, this.h, this.free);
  }

  private solve(s: Shot): Pose {
    const { at, turn, scale } = this.worlds[s.world].anchor;
    const dist = Math.max(s.h / (2 * HALF_VIEW * this.free.h), s.w / (2 * HALF_VIEW * (this.w / this.h) * this.free.w));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-s.pitch, s.yaw, 0, 'YXZ'));
    return {
      at: s.at.clone().multiplyScalar(scale).applyQuaternion(turn).add(at),
      turn: turn.clone().multiply(q), dist: dist * scale, aperture: s.aperture ?? 1,
    };
  }

  /** Keep this picture and dissolve from it into whatever is drawn next. */
  hold(): void {
    this.draw(this.pose, this.post.b);
    this.dissolve = 1;
  }

  /** Fly to a shot. `seconds` of 0 cuts there at once; `calm` dissolves instead of moving. Returns the flight time. */
  go(s: Shot, seconds: number, calm = false): number {
    const was = this.shot, to = this.solve(s), outer = this.worlds[s.world].aside ? s : was, inner = outer === s ? was : s;
    if (!this.length) this.ends = new Set([was?.world ?? 'desk']);
    this.ends.add(s.world);
    // Halfway between the two, whatever the shape of the window makes of their distances.
    if (outer && inner && this.worlds[outer.world].aside && inner.world !== outer.world) {
      // A world inside the inner one starts to appear only once that one has fully arrived.
      const { near, within, anchor } = this.worlds[inner.world];
      this.change = [this.solve(outer).dist * 0.8, within ? near[0] * anchor.scale : this.solve(inner).dist * 1.2];
    }
    this.shot = s;
    this.look.yaw = this.look.pitch = this.look.zoom = 0;
    this.dissolve = 0;
    if (seconds && calm) this.hold();
    if (!seconds || calm) {
      // Nothing flies, so the kept shadows have to be drawn again, and in the very next frame.
      this.lightAt = -1;
      this.moving = false;
      Object.assign(this.eased, this.look);
      this.pose = this.to = to;
      this.centre = this.middle();
      this.aim();
      this.length = 0;
      this.ends = new Set([s.world]);
      return calm && seconds ? 0.7 : 0;
    }
    this.from = this.pose;
    this.to = to;
    this.clock = 0;
    // Deep dives take longer, so the eye can follow.
    this.length = seconds + Math.abs(Math.log(to.dist / this.from.dist)) * 0.22;
    return this.length;
  }

  /** Until the graphics chip and then the page have caught up. Otherwise work piles up and the page stops answering. */
  settle(): Promise<void> {
    const { gl } = this, mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!;
    gl.flush();
    return new Promise((done) => {
      const look = () => {
        if (gl.clientWaitSync(mark, 0, 0) === gl.TIMEOUT_EXPIRED) return void setTimeout(look, 1);
        gl.deleteSync(mark);
        // The page draws nothing in a hidden tab, so there is nothing to wait for.
        if (document.hidden) done();
        else requestAnimationFrame(() => done());
      };
      look();
    });
  }

  /**
   * Compile every shader side by side, then draw everything once into a single pixel, one shader at a time.
   * The first draw with a shader costs far more than the rest, and this is where a stall can be spread out.
   */
  async prepare(): Promise<void> {
    const { renderer, post, camera } = this, undo: (() => void)[] = [];
    post.a.scissor.set(0, 0, 1, 1);
    post.a.scissorTest = true;
    const draw = async (scene: THREE.Scene, list: THREE.Object3D[], layer: number) => {
      for (const o of list) o.layers.set(layer);
      renderer.setRenderTarget(post.a);
      renderer.render(scene, camera);
      for (const o of list) o.layers.set(HIDDEN);
      await this.settle();
    };
    const scenes = Object.values(this.worlds).map(({ scene }) => {
      const all: (THREE.Mesh | THREE.Points)[] = [], lights: THREE.LightShadow[] = [];
      scene.traverse((o) => {
        const { visible, frustumCulled } = o;
        undo.push(() => Object.assign(o, { visible, frustumCulled }));
        o.visible = true;
        o.frustumCulled = false;
        if (o instanceof THREE.SpotLight || o instanceof THREE.DirectionalLight) lights.push(o.shadow);
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
        all.push(o);
        o.layers.set(HIDDEN);
        undo.push(() => o.layers.set(0));
      });
      for (const l of lights) {
        l.camera.layers.set(SHADOW);
        undo.push(() => {
          l.camera.layers.set(0);
          l.needsUpdate = true;
        });
      }
      return { scene, all, lights };
    });
    // Shadows first, while nothing else is waiting to compile.
    for (const { scene, all, lights } of scenes) {
      const casters = groupBy(all.filter((o) => o.castShadow), (o) => {
        const { side, map, alphaMap } = o.material as THREE.MeshStandardMaterial;
        return [o instanceof THREE.InstancedMesh, side, !!map, !!alphaMap].join();
      });
      // three.js draws shadows with a material of its own and compiles it on first use, with the page waiting. An equal one compiled now is shared.
      await Promise.all([...casters.values()].map(([o]) => {
        const own = o.material as THREE.MeshStandardMaterial, { map, alphaMap, alphaTest } = own;
        renderer.setRenderTarget(post.a);
        o.material = new THREE.MeshDepthMaterial({ map, alphaMap, alphaTest, side: [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide][own.side] });
        const ready = renderer.compileAsync(o, camera, scene);
        o.material = own;
        return ready;
      }));
      for (const kind of casters.values()) for (let i = 0; i < kind.length; i += 60) {
        const list = kind.slice(i, i + 60);
        renderer.shadowMap.needsUpdate = true;
        for (const l of lights) l.needsUpdate = true;
        await draw(scene, list, SHADOW);
      }
    }
    // Surfaces are compiled for a room with reflections, so that room has to exist first.
    const reflections = this.around.rehearse(() => this.settle());
    const batches: { scene: THREE.Scene; program: Program; list: THREE.Object3D[] }[] = [];
    let since = performance.now();
    for (const { scene, all } of scenes) {
      const by = new Map<Program, THREE.Object3D[]>();
      for (const o of all) {
        renderer.setRenderTarget(post.a);
        renderer.compile(o, camera, scene);
        const { currentProgram: program } = renderer.properties.get(o.material) as { currentProgram: Program };
        if (!by.has(program)) batches.push({ scene, program, list: by.set(program, []).get(program)! });
        by.get(program)!.push(o);
        // The browser needs shaders of its own to draw the page, and a long queue here would hold them up for a second.
        while (batches.filter((b) => !b.program.isReady()).length > 3) await breathe();
        if (performance.now() - since < 12) continue;
        await breathe();
        since = performance.now();
      }
    }
    await reflections;
    await this.settle();
    for (const { scene, program, list } of batches) {
      while (!program.isReady()) await breathe();
      await draw(scene, list, 0);
    }
    for (const f of undo) f();
    post.a.scissorTest = false;
    await post.prepare(() => this.settle());
    this.frame(0, 0);
    await this.settle();
    // Start at a sharpness this device can keep up with.
    const { gl } = this;
    for (let tries = 0; tries < 8; tries++) {
      let best = Infinity;
      for (let i = 0; i < 8; i++) {
        const from = performance.now();
        this.still = false;
        this.frame(0, 0);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        best = Math.min(best, performance.now() - from);
        await breathe();
      }
      // A frame has 16.7 ms. Leave some of it for everything else the device is doing.
      if (best < 14) break;
      this.soften();
    }
  }

  /** Add a small world to the others. */
  enter(name: string, w: World): void {
    this.worlds[name] = w;
    this.around.light(w);
  }

  /**
   * Get something new ready while the live picture carries on: compile what it needs, then draw each piece once into a single pixel.
   * It works between frames and waits out every flight, so that no frame is late because of it.
   */
  async adopt(scene: THREE.Scene, root: THREE.Object3D): Promise<void> {
    const { renderer, post, camera } = this, list: THREE.Object3D[] = [], eye = camera.clone();
    eye.layers.set(FIRST);
    scene.traverse((o) => {
      if (o instanceof THREE.Light) o.layers.enable(FIRST);
    });
    root.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) list.push(o);
    });
    const pause = async () => {
      do await this.settle();
      while (this.flying);
    };
    for (const o of list) {
      await pause();
      renderer.setRenderTarget(post.a);
      renderer.compile(o, camera, scene);
      const { currentProgram: program } = renderer.properties.get((o as THREE.Mesh).material) as { currentProgram: Program };
      while (!program.isReady()) await breathe();
      await pause();
      // Everything above it has to be visible for a moment, or it would not be drawn.
      const undo: (() => void)[] = [];
      for (let p: THREE.Object3D | null = o; p; p = p.parent) {
        const { visible } = p, at = p;
        undo.push(() => (at.visible = visible));
        p.visible = true;
      }
      const { frustumCulled } = o;
      o.frustumCulled = false;
      o.layers.enable(FIRST);
      post.a.scissor.set(0, 0, 1, 1);
      post.a.scissorTest = true;
      renderer.setRenderTarget(post.a);
      renderer.render(scene, eye);
      post.a.scissorTest = false;
      o.layers.disable(FIRST);
      o.frustumCulled = frustumCulled;
      for (const f of undo) f();
    }
  }

  get flying(): boolean {
    return this.length > 0;
  }
  /** How long the flight takes, and how far along it is, from 0 to 1. */
  get duration(): number {
    return this.length;
  }
  get along(): number {
    return this.length && this.clock / this.length;
  }
  /** Give up on a flight that has been wound back to its start, and stay with the shot it started from. */
  turnBack(s: Shot): void {
    this.shot = s;
    this.pose = this.to = this.solve(s);
    this.length = 0;
    this.ends = new Set([s.world]);
  }

  /** `dt` moves the flight, and may run backwards. `real` is the time since the last frame. */
  private advance(dt: number, real: number): void {
    for (const k of ['yaw', 'pitch', 'zoom'] as const) this.eased[k] += (this.look[k] - this.eased[k]) * (1 - Math.exp(-real * 9));
    if (this.carry.left > 0) {
      this.carry.left = Math.max(0, this.carry.left - real / EASE);
      this.aim();
    }
    if (this.dissolve > 0) this.dissolve = Math.max(0, this.dissolve - real / 0.7);
    const glide = 1 - Math.exp(-real * 5), middle = this.middle();
    if (!this.centre.equals(middle)) {
      this.centre.lerp(middle, this.centre.distanceTo(middle) < 1e-4 ? 1 : glide);
      this.aim();
    }
    if (!this.to) return;
    if (!this.length) this.pose = { ...this.to, dist: this.pose.dist * (this.to.dist / this.pose.dist) ** glide };
    if (!this.length || !this.from) return;
    this.clock = clamp(this.clock + dt, 0, this.length);
    const x = this.clock / this.length;
    // Slow at both ends with a long middle, like a camera on a heavy arm.
    const e = x * x * x * (x * (x * 6 - 15) + 10);
    const { from: a, to: b } = this;
    // Two dives in one flight need to come up for air in between.
    const apart = a.at.distanceTo(b.at);
    const lift = Math.max(0, Math.log((apart * 1.6) / Math.max(a.dist, b.dist)));
    const dist = Math.exp(mix(Math.log(a.dist), Math.log(b.dist), e) + lift * Math.sin(Math.PI * e) ** 2);
    // Moving the target in step with the zoom keeps the destination steady on screen.
    let f = 1 - e;
    const ratio = Math.log(a.dist / b.dist);
    if (Math.abs(ratio) > 0.05 && lift === 0) {
      f = (dist - b.dist) / (a.dist - b.dist);
      // On a deep dive to something outside the picture, bring it into the picture first. Otherwise the camera comes down over whatever lies beside it.
      if (ratio > 3.7) f **= 1 + ramp(apart / (a.dist * HALF_VIEW), 0.8, 1);
    }
    else if (lift > 0) {
      const top = 0.5;
      f = 1 - clamp((e - top + 0.24) / 0.48);
      f = f * f * (3 - 2 * f);
    }
    this.pose = {
      at: b.at.clone().add(a.at.clone().sub(b.at).multiplyScalar(f)),
      // Turn only while there is room to: a small world is entered and left along a straight line.
      turn: a.turn.clone().slerp(b.turn, ramp(e, a.dist < 1e-3 ? 0.4 : 0, b.dist < 1e-3 ? 0.6 : 1)), dist, aperture: mix(a.aperture, b.aperture, e),
    };
    if (x >= 1) {
      this.length = 0;
      this.pose = b;
      this.ends = new Set([this.shot!.world]);
    }
  }

  /** How much further away the camera is than its pose says. */
  private nudge(): number {
    return Math.exp(this.eased.zoom + this.drift.zoom * this.coast());
  }

  private place(cam: THREE.PerspectiveCamera, p: Pose, w: World): number {
    const { at, turn, scale } = w.anchor;
    const swing = new THREE.Quaternion().setFromEuler(new THREE.Euler(-this.eased.pitch, this.eased.yaw, 0, 'YXZ'));
    const back = p.turn.clone().multiply(swing);
    // From further away through a longer lens, the subject keeps its size.
    cam.zoom = 1 + (this.carry.stretch - 1) * ramp(this.carry.left, 0, 1);
    const dist = p.dist * this.nudge() * cam.zoom;
    const undo = turn.clone().invert();
    cam.quaternion.copy(undo).multiply(back);
    // Subtract the anchor first: at this depth the difference is all that matters.
    cam.position.copy(p.at).sub(at).applyQuaternion(undo).divideScalar(scale);
    const d = dist / scale;
    cam.position.add(new THREE.Vector3(0, 0, d).applyQuaternion(cam.quaternion));
    // Seen from further away than its fog reaches, a small world would be one flat colour. So its air clears as the camera draws back.
    const { fog, userData } = w.scene;
    if (fog instanceof THREE.Fog && userData.fog) {
      const [near, far] = userData.fog, clear = Math.max(1, (d * 1.6) / far);
      [fog.near, fog.far] = [near * clear, far * clear];
    }
    cam.near = Math.min(d * 0.06, 0.4);
    cam.far = Math.max(d * 40, w === this.worlds.desk ? 90 : 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    return d;
  }

  private shine(target: THREE.Vector3, dist: number): void {
    // The sun comes from the window on the left; at night the moon stands higher and further back.
    const t = theme.t;
    const dir = new THREE.Vector3(mix(-0.35, -0.78, t), mix(0.9, 0.5, t), mix(0.35, 0.42, t)).normalize();
    const reach = clamp(dist * 0.7, 0.35, 11);
    this.key.target.position.copy(target);
    this.key.position.copy(target).addScaledVector(dir, 22);
    const c = this.key.shadow.camera;
    c.left = c.bottom = -reach;
    c.right = c.top = reach;
    c.near = 1;
    c.far = 44;
    c.updateProjectionMatrix();
    this.key.shadow.normalBias = reach * 0.006;
  }

  /** The small worlds on the way, from the outside in. */
  private path(): Set<World> {
    const all = new Set<World>();
    for (const end of this.ends) {
      const chain: World[] = [];
      for (let name: string | undefined = end; name && name !== 'desk'; name = this.worlds[name].within) if (!this.worlds[name].aside || this.ends.has(name)) chain.unshift(this.worlds[name]);
      for (const w of chain) all.add(w);
    }
    // The flight may start in the inner one of two.
    return new Set([...all].sort((a, b) => Number(!!b.aside) - Number(!!a.aside)));
  }

  private draw(p: Pose, to: THREE.WebGLRenderTarget): { cam: THREE.PerspectiveCamera; focus: number; mix: number; effects: number; second: THREE.Texture | null } {
    const { desk } = this.worlds;
    let main = desk, blend = 0, effects = 1, inner: World | undefined, outer: World | undefined;
    for (const w of this.path()) {
      const d = (p.at.distanceTo(w.anchor.at) + p.dist) / w.anchor.scale;
      const [far, near] = outer?.aside && this.change ? this.change.map((x) => x / w.anchor.scale) : w.near;
      const k = clamp((Math.log(d) - Math.log(far)) / (Math.log(near) - Math.log(far)));
      if (k <= 0) continue;
      // Contact shadows and focus blur fade out with the outer world and back in once the inner one has the picture.
      if (k < 1) {
        [inner, blend] = [w, k];
        effects *= 1 - k;
        break;
      }
      main = outer = w;
      effects = clamp(Math.log(near / d) / Math.log(3));
    }
    let second: THREE.Texture | null = null;
    const paint = (w: World, cam: THREE.PerspectiveCamera, target: THREE.WebGLRenderTarget) => {
      const d = this.place(cam, p, w);
      if (w === desk) this.shine(p.at, p.dist);
      // Asked for each world, because the first one drawn uses the request up.
      this.renderer.shadowMap.needsUpdate = this.moving;
      this.renderer.setRenderTarget(target);
      this.renderer.render(w.scene, cam);
      return d;
    };
    if (inner && to === this.post.a) {
      paint(inner, this.child, this.post.b);
      second = this.post.b.texture;
    }
    const focus = paint(main, this.camera, to);
    return { cam: this.camera, focus, mix: blend, effects, second };
  }

  frame(dt: number, time: number, real = dt): void {
    this.advance(dt, real);
    this.around.refresh();
    this.renderer.info.reset();
    // Every other frame is enough: a shadow one frame late cannot be seen, and drawing them takes a fifth of the graphics chip's time.
    this.owed ||= !this.still || this.flying || this.lightAt !== theme.t;
    this.moving = this.owed && !this.moving;
    if (this.moving) this.owed = false;
    this.lightAt = theme.t;
    const u = this.post.finalPass.uniforms;
    const r = this.draw(this.pose, this.post.a);
    if (this.dissolve > 0) Object.assign(r, { mix: this.dissolve, effects: 1 - this.dissolve, second: this.post.b.texture });
    this.scaleOf = (this.pose.dist * this.nudge() * 2 * HALF_VIEW) / this.h;
    u.uDay.value = theme.t;
    u.uTime.value = time;
    u.uExposure.value = mix(1.95, 0.84, theme.t) * mix(1, 1.6, this.adjusted);
    u.uBloom.value = mix(0.085, 0.045, theme.t);
    u.uHaze.value.setRGB(mix(0.0012, mix(0.012, 0.008, theme.spring), theme.t), mix(0.0018, 0.008, theme.t), mix(0.0035, mix(0.003, 0.006, theme.spring), theme.t));
    this.post.finish(r.cam, r.focus, {
      mix: r.mix, second: r.second,
      ao: this.quality.fine ? 0.85 * r.effects : 0,
      blur: this.quality.fine ? r.effects : 0,
      aperture: 0.9 * this.pose.aperture,
    });
    const done = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (done) this.queued.push(done);
  }

  /** Where a point in the current world lands in the window, in CSS pixels. Null when it is behind the camera. */
  project(p: THREE.Vector3): { x: number; y: number } | null {
    const v = p.clone().project(this.camera);
    return v.z > 1 ? null : { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }
  /** The line of sight through a point of the window, in the current world. */
  ray(x: number, y: number): THREE.Ray {
    const caster = new THREE.Raycaster();
    caster.setFromCamera(new THREE.Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.camera);
    return caster.ray;
  }
}
