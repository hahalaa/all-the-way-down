/** Renders the worlds: one camera path runs from the desk to a transistor, and each world draws its own part of it. */
import * as THREE from 'three';
import { mix, onTheme, theme } from './look';
import { clamp, ramp } from './kit';
import { Post } from './post';

type WorldName = 'desk' | 'switch' | 'cells';

/** A place at its own scale. The anchor says where it sits inside the desk world, and how small it is there. */
export type World = {
  scene: THREE.Scene;
  anchor: { at: THREE.Vector3; turn: THREE.Quaternion; scale: number };
  /** Distance (in this world's own units) at which it starts to appear, and at which it has fully arrived. */
  near: [number, number];
};

/** Where to look from. The camera backs off until a `w` by `h` frame fits the free part of the window. */
export type Shot = {
  world: WorldName;
  at: THREE.Vector3;
  yaw: number;
  pitch: number;
  w: number;
  h: number;
  aperture?: number;
};

/** The part of the window that no text covers, as fractions. */
export type Free = { x: number; y: number; w: number; h: number };
type Pose = { at: THREE.Vector3; turn: THREE.Quaternion; dist: number; aperture: number };

const FOV = 32;

/** Light for reflections, painted as a simple room of glowing panels. */
class Surroundings {
  private scene = new THREE.Scene();
  private target: THREE.WebGLRenderTarget | undefined;
  private done = -1;
  private pmrem: THREE.PMREMGenerator;
  constructor(renderer: THREE.WebGLRenderer, private worlds: World[]) {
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
  /** Repainting the reflections costs a few milliseconds, so it happens in steps while the light changes. */
  refresh(): void {
    const step = Math.round(theme.t * 12) / 12;
    if (step === this.done) return;
    this.done = step;
    const old = this.target;
    this.target = this.pmrem.fromScene(this.scene, 0.02);
    for (const w of this.worlds) w.scene.environment = this.target.texture;
    old?.dispose();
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
  private free: Free = { x: 0, y: 0, w: 1, h: 1 };
  /** How far the visitor has turned the view by hand. */
  readonly look = { yaw: 0, pitch: 0, zoom: 0 };
  private eased = { yaw: 0, pitch: 0, zoom: 0 };
  /** Reduced motion: hold the old picture and dissolve to the new one. */
  private dissolve = 0;
  private w = 1;
  private h = 1;
  scaleOf = 1;
  /** Set when nothing that casts a shadow is moving, so the shadows can be kept. */
  still = false;
  private lightAt = -1;

  constructor(canvas: HTMLCanvasElement, private worlds: Record<WorldName, World>, private quality: { pixels: number; fine: boolean }) {
    // Without a working graphics chip this fails, and the visitor gets the illustrated page instead of a slideshow.
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, failIfMajorPerformanceCaveat: true });
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.post = new Post(this.renderer, 4);
    this.around = new Surroundings(this.renderer, Object.values(worlds));
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(quality.fine ? 2048 : 1024, quality.fine ? 2048 : 1024);
    this.key.shadow.bias = -0.0012;
    this.key.shadow.radius = 3;
    worlds.desk.scene.add(this.key, this.key.target);
    const sun = new THREE.Color('#ffd09a').multiplyScalar(5), moon = new THREE.Color('#8fb2f0').multiplyScalar(1.5);
    onTheme((t) => this.key.color.copy(moon).lerp(sun, t));
  }

  resize(w: number, h: number, free: Free): void {
    this.free = free;
    const ratio = Math.min(window.devicePixelRatio, this.quality.pixels);
    if (w !== this.w || h !== this.h || ratio !== this.renderer.getPixelRatio()) {
      this.w = w;
      this.h = h;
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(w, h, false);
      const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
      this.post.resize(size.x, size.y);
    }
    for (const c of [this.camera, this.child]) {
      c.aspect = w / h;
      c.setViewOffset(w, h, (0.5 - (free.x + free.w / 2)) * w, (0.5 - (free.y + free.h / 2)) * h, w, h);
    }
    this.post.finalPass.uniforms.uCentre.value.set(free.x + free.w / 2, 1 - (free.y + free.h / 2));
    if (this.shot && !this.length) this.pose = this.solve(this.shot);
    else if (this.shot) this.to = this.solve(this.shot);
  }

  /** Draw at a lower resolution when the device cannot keep up. */
  soften(): void {
    const q = this.quality, pixels = Math.min(q.pixels, window.devicePixelRatio);
    // Sharpness first, down to one pixel per pixel; then contact shadows and focus; then sharpness again.
    if (pixels <= 1 && q.fine) q.fine = false;
    else q.pixels = Math.max(pixels > 1 ? 1 : 0.7, pixels * 0.85);
    this.resize(this.w, this.h, this.free);
  }

  private solve(s: Shot): Pose {
    const { at, turn, scale } = this.worlds[s.world].anchor;
    const tan = Math.tan((FOV * Math.PI) / 360);
    const dist = Math.max(s.h / (2 * tan * this.free.h), s.w / (2 * tan * (this.w / this.h) * this.free.w));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-s.pitch, s.yaw, 0, 'YXZ'));
    return {
      at: s.at.clone().multiplyScalar(scale).applyQuaternion(turn).add(at),
      turn: turn.clone().multiply(q), dist: dist * scale, aperture: s.aperture ?? 1,
    };
  }

  /** Fly to a shot. `seconds` of 0 cuts there at once; `calm` dissolves instead of moving. Returns the flight time. */
  go(s: Shot, seconds: number, calm = false): number {
    this.shot = s;
    this.look.yaw = this.look.pitch = this.look.zoom = 0;
    const to = this.solve(s);
    this.dissolve = 0;
    if (seconds && calm) {
      this.draw(this.pose, this.post.b);
      this.dissolve = 1;
    }
    if (!seconds || calm) {
      Object.assign(this.eased, this.look);
      this.pose = to;
      this.length = 0;
      return calm && seconds ? 0.7 : 0;
    }
    this.from = this.pose;
    this.to = to;
    this.clock = 0;
    // Deep dives take longer, so the eye can follow.
    this.length = seconds + Math.abs(Math.log(to.dist / this.from.dist)) * 0.22;
    return this.length;
  }

  /** Compile every shader in the background. */
  async compile(): Promise<void> {
    this.renderer.setRenderTarget(this.post.a);
    await Promise.all(Object.values(this.worlds).map((w) => this.renderer.compileAsync(w.scene, this.camera)));
  }

  /** Draw a shot out of sight, so its shaders and shapes are ready before anyone goes there. */
  warm(s: Shot): void {
    this.renderer.shadowMap.needsUpdate = true;
    this.draw(this.solve(s), this.post.b);
    this.still = false;
  }

  get flying(): boolean {
    return this.length > 0;
  }

  private advance(dt: number): void {
    for (const k of ['yaw', 'pitch', 'zoom'] as const) this.eased[k] += (this.look[k] - this.eased[k]) * (1 - Math.exp(-dt * 9));
    if (this.dissolve > 0) this.dissolve = Math.max(0, this.dissolve - dt / 0.7);
    if (!this.length || !this.from || !this.to) return;
    this.clock = Math.min(this.length, this.clock + dt);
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
    if (Math.abs(ratio) > 0.05 && lift === 0) f = (dist - b.dist) / (a.dist - b.dist);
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
    }
  }

  private place(cam: THREE.PerspectiveCamera, p: Pose, w: World): number {
    const { at, turn, scale } = w.anchor;
    const swing = new THREE.Quaternion().setFromEuler(new THREE.Euler(-this.eased.pitch, this.eased.yaw, 0, 'YXZ'));
    const back = p.turn.clone().multiply(swing);
    const dist = p.dist * Math.exp(this.eased.zoom);
    const undo = turn.clone().invert();
    cam.quaternion.copy(undo).multiply(back);
    // Subtract the anchor first: at this depth the difference is all that matters.
    cam.position.copy(p.at).sub(at).applyQuaternion(undo).divideScalar(scale);
    const d = dist / scale;
    cam.position.add(new THREE.Vector3(0, 0, d).applyQuaternion(cam.quaternion));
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

  private draw(p: Pose, to: THREE.WebGLRenderTarget): { cam: THREE.PerspectiveCamera; focus: number; mix: number; second: THREE.Texture | null } {
    const { desk } = this.worlds;
    let main = desk, blend = 0, inner: World | undefined;
    for (const w of [this.worlds.switch, this.worlds.cells]) {
      const d = p.at.distanceTo(w.anchor.at) / w.anchor.scale + p.dist / w.anchor.scale;
      const k = clamp((Math.log(d) - Math.log(w.near[0])) / (Math.log(w.near[1]) - Math.log(w.near[0])));
      if (k > 0) {
        inner = w;
        blend = k;
      }
    }
    let second: THREE.Texture | null = null;
    const paint = (w: World, cam: THREE.PerspectiveCamera, target: THREE.WebGLRenderTarget) => {
      const d = this.place(cam, p, w);
      if (w === desk) this.shine(p.at, p.dist);
      this.renderer.setRenderTarget(target);
      this.renderer.render(w.scene, cam);
      return d;
    };
    if (inner && blend >= 1) main = inner;
    else if (inner && to === this.post.a) {
      paint(inner, this.child, this.post.b);
      second = this.post.b.texture;
    }
    const focus = paint(main, this.camera, to);
    return { cam: this.camera, focus, mix: blend, second };
  }

  frame(dt: number, time: number): void {
    this.advance(dt);
    this.around.refresh();
    this.renderer.info.reset();
    this.renderer.shadowMap.needsUpdate = !this.still || this.flying || this.lightAt !== theme.t;
    this.lightAt = theme.t;
    const u = this.post.finalPass.uniforms;
    const r = this.draw(this.pose, this.post.a);
    if (this.dissolve > 0) Object.assign(r, { mix: this.dissolve, second: this.post.b.texture });
    this.scaleOf = (this.pose.dist * Math.exp(this.eased.zoom) * 2 * Math.tan((FOV * Math.PI) / 360)) / this.h;
    u.uDay.value = theme.t;
    u.uTime.value = time;
    u.uExposure.value = mix(1.95, 0.84, theme.t);
    u.uBloom.value = mix(0.085, 0.045, theme.t);
    u.uHaze.value.setRGB(mix(0.0012, 0.012, theme.t), mix(0.0018, 0.008, theme.t), mix(0.0035, 0.003, theme.t));
    this.post.finish(r.cam, r.focus, {
      mix: r.mix, second: r.second,
      ao: this.quality.fine ? 0.85 * (1 - (r.second ? r.mix : 0)) : 0,
      blur: this.quality.fine ? 1 - (r.second ? r.mix : 0) : 0,
      aperture: 0.9 * this.pose.aperture,
    });
  }

  /** Where a point in the current world lands in the window, in CSS pixels. Null when it is behind the camera. */
  project(p: THREE.Vector3): { x: number; y: number } | null {
    const v = p.clone().project(this.camera);
    return v.z > 1 ? null : { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }
}
