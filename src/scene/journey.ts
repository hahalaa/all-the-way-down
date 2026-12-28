/** The director: puts the worlds together and says what each stop looks like and what moves there. */
import * as THREE from 'three';
import { dataColor, glow, mats, mix, signal, theme } from './look';
import { breathe, clamp, corners, ramp, tube, type V3 } from './kit';
import { Stage, type Quality, type Shot, type World } from './stage';
import type { Exhibit, Label, Moves } from './exhibit';
import { buildComputer, CPU, STICK, STICKS } from './computer';
import { buildRoom, SCREEN } from './room';
import { BLOCKS, buildProcessor } from './processor';
import { buildHeap, buildLens, buildSystem } from './software';
import { buildTransistor } from './transistor';
import { buildCells } from './cells';
import { struck } from './paper';
import { takeJourney, type Journey } from '../model/app';
import { PARTS } from '../content/stops';
import { SUPPLY } from '../model/logic';
import { DESK, shapeOf, type Free } from '../content/desk';
import type { Part, Space } from '../parts';
import type { Atoms } from './atoms';
import type { Links } from './links';

const REST: Moves = { key: 0, door: 0, cooler: 0, lid: 0, turn: 0, rise: 0, system: 0, heap: 0, lens: 0, chip: 0, quiet: 0, apart: 0, ports: 0 };
const OPEN: Moves = { door: 1 };
const STATES: Record<string, Moves> = {
  desk: {}, key: { key: 1 }, computer: OPEN,
  system: { ...OPEN, cooler: 1, system: 1 },
  processor: { ...OPEN, cooler: 1, lid: 1, turn: 1, rise: 1 },
  transistor: { ...OPEN, cooler: 1, lid: 1, turn: 1, rise: 1 },
  heap: { ...OPEN, cooler: 1, heap: 1 },
  lens: { ...OPEN, cooler: 1, lens: 1 },
  cells: { ...OPEN, cooler: 1, lens: 1, chip: 1, quiet: 1 },
  pixel: {}, return: {},
  // For looking around: the bare chip, a memory stick on its own, one of its chips opened, and the whole computer taken apart.
  billions: { ...OPEN, cooler: 1, lid: 1, turn: 1 }, die: { ...OPEN, cooler: 1, lid: 1, turn: 1 }, stick: { ...OPEN, cooler: 1, lens: 1, quiet: 1 }, opened: { ...OPEN, cooler: 1, lens: 1, quiet: 1, chip: 1 },
  apart: { door: 1, apart: 1 },
};
/** How far each piece moves when the computer is taken apart, and how far through the move it starts. */
const APART: Record<string, [V3, number]> = {
  door: [[-0.2, 0, 1.2], 0], roof: [[0, 1.15, 0], 0.05], front: [[1.5, 0, 0], 0.1], fans: [[0.85, 0, 0.1], 0.15], rear: [[-0.9, 0, 0], 0.1], exhaust: [[-0.55, 0.05, 0.1], 0.15],
  shroud: [[0.5, 0, 1.25], 0.05], 'power-supply': [[-0.1, 0, 2.1], 0.25], cables: [[0, 0, -0.32], 0], 'graphics-card': [[0.1, -0.15, 1.9], 0.15], cooler: [[-0.1, 0.35, 1.5], 0.25],
  'memory-stick': [[0.35, 0.1, 1.15], 0.3], stick: [[0.1, 0.1, 0.85], 0.35], board: [[0, 0, 0.25], 0.4], cover: [[-0.45, 0.2, 0.9], 0.3], sinks: [[-0.05, 0.1, 0.62], 0.4],
  chipset: [[0.1, 0, 0.75], 0.4], ssd: [[-0.1, -0.05, 0.85], 0.4], plate: [[0.05, 0, 0.6], 0.4], battery: [[0.1, -0.1, 0.8], 0.45], processor: [[0, 0, 0.55], 0.4],
};
/** How many seconds each scene plays for. The rest have nothing that plays. */
const SPAN: Record<string, number> = { key: 2.8, system: 9.2, processor: 8.6, transistor: 12.2, heap: 11.8, lens: 6.2, cells: 5 };
const CASE_TURN = -0.6;
/** How a piece is held up at first, where its best side does not already face the visitor. */
const turnBy = (x: number, y: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, 0));
const HELD: Record<string, THREE.Quaternion> = { 'memory-stick': turnBy(0, 0), 'graphics-card': turnBy(-1.1, 0), cooler: turnBy(0.1, -0.7), fans: turnBy(0, -1.1) };

/** The box around a mesh, or around all its copies, in the space that `undo` leads to. */
function boxIn(m: THREE.Mesh, undo: THREE.Matrix4): THREE.Box3 {
  const own = m as THREE.InstancedMesh;
  if (own.isInstancedMesh) own.computeBoundingBox();
  else m.geometry.computeBoundingBox();
  return (own.isInstancedMesh ? own.boundingBox! : m.geometry.boundingBox!).clone().applyMatrix4(undo.clone().multiply(m.matrixWorld));
}

/** One step of a third of a second's fade, between 0 and 1. */
const fade = (v: number, on: boolean, dt: number) => clamp(v + (on ? dt : -dt) * 3);

/** Everything that takes time to build, one part at a time so the page can answer in between. */
async function buildParts() {
  const scene = new THREE.Scene(), clock = { value: 0 };
  const room = await buildRoom(scene, clock);
  await breathe();
  const pc = await buildComputer();
  await breathe();
  const cpu = buildProcessor(pc.inside, CPU);
  await breathe();
  const system = buildSystem(pc.inside), heap = buildHeap(pc.inside);
  await breathe();
  const lens = buildLens(pc.inside, clock);
  await breathe();
  const transistor = buildTransistor(clock);
  await breathe();
  const cells = buildCells();
  await breathe();
  return { scene, clock, room, pc, cpu, system, heap, lens, transistor, cells };
}
type Parts = Awaited<ReturnType<typeof buildParts>>;

export class Director {
  readonly stage: Stage;
  journey: Journey = takeJourney('a');
  /** The scene now showing, and the page that asked for it. Several pages can share a scene. */
  stop = 'desk';
  place = 'desk';
  /** The part in view, if the page is about one. */
  private focus: Part | undefined;
  /** Seconds since arriving at this stop. Negative while still on the way. */
  time = 0;
  /** While a scene is being wound back: how many times faster than it played. */
  private rewind = 0;
  /** When each scene the visitor has left began, so it stays as it was while it goes out of sight. */
  private left: Record<string, number> = {};
  /** Set by the visitor on the transistor stop; undefined lets the scene play by itself. */
  volts: number | undefined;
  fold: number | undefined;
  readonly now = { volts: 0, fold: 0 };
  /** What the switch is on its way to. */
  private want = { volts: 0, fold: 0 };
  private clock;
  private room;
  private pc;
  private cpu;
  private system;
  private heap;
  private lens;
  private transistor;
  private cells;
  private worlds: Record<string, World>;
  private from: Moves = { ...REST };
  private to: Moves = { ...REST };
  private moves: Moves = { ...REST };
  private moved = 0;
  private flight = 2.4;
  /** Leaving the chip or a world inside it: nothing may close until the camera has climbed out. */
  private deep = false;
  /** The stops still to pass on a longer flight. The last one is where it ends. */
  private route: string[] = [];
  /** The scenes that arrive after the first picture is live. */
  private exhibits = new Map<string, Exhibit>();
  /** The letter on the monitor. It stays there until the camera has left. */
  private typed = '';
  /** Whether the picture on its way to the monitor is seen to travel. */
  private sending = false;
  private toScreen;
  private landscape = true;
  private pixel = new THREE.Vector3();
  private lit: string | undefined;
  private spin = 0;
  /** 1 while the computer has power. */
  power = 1;
  /** What there is to hear in this frame, in steps above the letter's own note. */
  notes: number[] = [];
  /** How far the visitor's key is down, from 0 to 1. */
  private down = 0;
  private spark;
  private shade = new THREE.Vector3();
  private dim = 0;
  /** Everything that can be lifted away: where it rests, how far it has been taken out, and how the visitor has turned it. */
  private pieces = new Map<string, { o: THREE.Object3D; rest: THREE.Vector3; turn: THREE.Quaternion; middle: THREE.Vector3; size: THREE.Vector3; out: number }>();
  /** The piece the visitor has taken out. */
  held: string | undefined;
  readonly turned = { yaw: 0, pitch: 0 };
  private spun = { yaw: 0, pitch: 0 };
  /** A flight the visitor moves along by scrolling: how far along it should be, from 0 to 1. */
  private steer: { to: number; back: () => void } | undefined;

  static async build(canvas: HTMLCanvasElement, quality: Quality): Promise<Director> {
    return new Director(canvas, quality, await buildParts());
  }

  private constructor(canvas: HTMLCanvasElement, quality: Quality, parts: Parts) {
    const { scene } = parts;
    ({ clock: this.clock, room: this.room, pc: this.pc, cpu: this.cpu, system: this.system, heap: this.heap, lens: this.lens, transistor: this.transistor, cells: this.cells } = parts);
    this.pc.group.position.set(3.35, 1.37, -0.9);
    this.pc.group.rotation.y = CASE_TURN;
    scene.add(this.pc.group);
    // Cables from the back of the case: one to the keyboard, one to the monitor.
    this.pc.group.updateMatrixWorld();
    const back = (x: number, y: number, z: number): V3 => this.pc.group.localToWorld(new THREE.Vector3(x, y, z)).toArray();
    tube(scene, mats.cable, [back(-0.18, 2.6, 0.17), back(-0.5, 2.5, 0.17), back(-0.62, 1, 0.2), back(-0.6, -1.1, 0.3), [2.3, 0.04, -0.6], [1.2, 0.04, 0.2], [-0.2, 0.04, 0.5], [-0.9, 0.05, 0.85], [-1.0, 0.07, 1.2]], 0.028);
    const video: V3[] = [back(-0.18, 1.1, 0.7), back(-0.55, 1.0, 0.7), back(-0.7, 0, 0.5), back(-0.75, -1.2, 0.1), [1.6, 0.05, -2.3], [0, 0.05, -2.5], [-1.1, 0.3, -2.4], [-1.25, 1.6, -2.2], [-1.3, 2.3, -1.95]];
    tube(scene, mats.cable, video, 0.036);
    this.toScreen = tube(scene, signal(dataColor, 0.7, true), [back(1.6, 1.24, 0.9), back(0.3, 1.24, 0.9), back(-0.1, 1.1, 0.7), ...video], 0.042);
    this.toScreen.castShadow = this.toScreen.receiveShadow = false;
    this.system.group.position.set(1.12, 1.95, 1.25);
    this.heap.group.position.set(1.2, 1.95, 1.35);
    this.lens.group.position.set(1.2, 1.95, 1.35);
    // A close light over the chip, so its colours shift as the camera moves.
    const spark = new THREE.PointLight('#dfe9ff', 1, 1.2, 1.6);
    spark.position.set(CPU[0] - 0.16, CPU[1] + 0.2, 0.32);
    this.pc.inside.add(spark);
    this.spark = spark;
    const home = { at: new THREE.Vector3(), turn: new THREE.Quaternion(), scale: 1 };
    for (const [name, o] of Object.entries({ ...this.pc.pieces, door: this.pc.door, processor: this.cpu.group })) {
      const b = new THREE.Box3();
      // Measured in the case's own space, where nothing is turned.
      o.updateWorldMatrix(true, true);
      const undo = this.pc.inside.matrixWorld.clone().invert();
      o.traverse((m) => m instanceof THREE.Mesh && b.union(boxIn(m, undo)));
      this.pieces.set(name, { o, rest: o.position.clone(), turn: o.quaternion.clone(), middle: b.getCenter(new THREE.Vector3()), size: b.getSize(new THREE.Vector3()), out: 0 });
    }
    this.worlds = { desk: { scene, anchor: home, near: [1, 1] }, switch: this.transistor, cells: this.cells };
    this.stage = new Stage(canvas, this.worlds, quality);
    this.setJourney(takeJourney('a'));
  }

  /** Fetch and build the scenes beyond the first ones, a little at a time, while the visitor already looks around. `each` runs after every one. */
  async more(each: () => void): Promise<void> {
    const { buildMore } = await import('./more');
    for await (const e of buildMore({ inside: this.pc.inside, card: this.pc.pieces['graphics-card'], clock: this.clock, anchor: this.worlds.switch.anchor })) {
      const { journey } = this;
      e.prepare?.(journey);
      e.pose(1, 0, this.landscape, 0);
      e.root.visible = false;
      if (e.world) this.stage.enter(e.id, e.world);
      await this.stage.adopt((e.world ?? this.worlds.desk).scene, e.root);
      e.pose(0, 0, this.landscape, 0);
      REST[e.id] = this.from[e.id] = this.to[e.id] = this.moves[e.id] = 0;
      STATES[e.id] = { ...e.moves, [e.id]: 1 };
      this.exhibits.set(e.id, e);
      // Another key may have been pressed while the graphics card was getting this one ready.
      if (journey !== this.journey) e.prepare?.(this.journey);
      each();
    }
  }
  /** Whether this place is ready to be visited: whether every scene it shows has been built. */
  has(id: string): boolean {
    return id in STATES && Object.keys(STATES[id]).every((move) => move in REST);
  }
  exhibit<T extends Exhibit>(id: string): T | undefined {
    return this.exhibits.get(id) as T | undefined;
  }

  setJourney(journey: Journey): void {
    this.journey = journey;
    this.cpu.prepare(this.journey);
    this.system.prepare(this.journey);
    this.heap.prepare(this.journey);
    this.lens.prepare(this.journey);
    this.cells.prepare(this.journey);
    for (const e of this.exhibits.values()) e.prepare?.(this.journey);
    this.pixel = this.room.monitor.pixelOf(this.journey.capital);
    this.room.monitor.ring.position.copy(this.pixel).sub(SCREEN.at);
    this.lit = undefined;
  }

  resize(w: number, h: number, free: Free): void {
    const was = this.landscape;
    this.landscape = shapeOf(w, h, free) === 'wide';
    this.anchor();
    // Re-aim first: the arrangement itself depends on the window's shape.
    if ((this.stage.resize(w, h, free) || this.landscape !== was) && !this.stage.flying) this.stage.go(this.shot(), 0);
  }

  /** Fix where the two small worlds sit, with everything in the position it will have when the camera gets there. */
  private anchor(): void {
    const { cpu, lens, worlds } = this;
    const up = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    const pin = (o: THREE.Object3D, w: World) => {
      o.updateWorldMatrix(true, false);
      o.getWorldPosition(w.anchor.at);
      o.getWorldQuaternion(w.anchor.turn).multiply(up);
    };
    cpu.pose({ lid: 1, turn: 1, rise: 0 }, 0, this.landscape, 0);
    const target = new THREE.Object3D();
    target.position.set(...cpu.target);
    cpu.face.add(target);
    pin(target, worlds.switch);
    target.removeFromParent();
    lens.pose({ out: 1, lift: 0, quiet: 0 }, 0, this.landscape);
    pin(lens.open.face, worlds.cells);
    this.apply(0);
  }

  private onBoard(x: number, y: number, z: number): THREE.Vector3 {
    return this.pc.inside.localToWorld(new THREE.Vector3(x, y, z));
  }

  private shot(stop = this.stop): Shot {
    const L = this.landscape;
    if (this.focus && stop === this.stop) {
      const own = this.view(this.focus);
      if (own) return own;
    }
    this.pc.group.updateWorldMatrix(true, true);
    const board = (x: number, y: number, z: number, w: number, h: number, yaw = 0, pitch = 0, aperture = 1): Shot =>
      ({ world: 'desk', at: this.onBoard(x, y, z), yaw: CASE_TURN + yaw, pitch, w, h, aperture });
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    switch (stop) {
      case 'desk':
      case 'return':
        return L ? { world: 'desk', at: v(0.5, 2.25, -0.4), yaw: 0.05, pitch: 0.13, ...DESK.wide, aperture: 0.7 }
          : { world: 'desk', at: v(-1.35, 2.2, -0.4), yaw: 0.1, pitch: 0.16, ...DESK.tall, aperture: 0.7 };
      case 'key':
        return { world: 'desk', at: this.room.keyboard.where(this.journey.letter, 1).add(v(0, -0.12, 0)), yaw: 0.42, pitch: 0.2, w: 0.62, h: 0.58, aperture: 0.8 };
      case 'computer':
        return board(1.95, 1.12, 0.9, 4.7, L ? 4.95 : 5.2, 0.12, 0.14, 0.5);
      case 'system':
        return L ? board(1.12, 1.93, 1.25, 1.62, 1.16, 0.12, 0.04, 1.4) : board(1.12, 1.985, 1.25, 0.74, 0.88, 0.05, 0.03, 1.4);
      case 'processor': {
        const at = this.cpu.face.localToWorld(L ? v(-0.007, 0.0345, 0.006) : v(-0.0245, 0.0255, 0.005));
        return { world: 'desk', at, yaw: CASE_TURN + 0.16, pitch: 0.58, w: L ? 0.082 : 0.048, h: L ? 0.05 : 0.066, aperture: 0.75 };
      }
      case 'transistor':
        return { world: 'switch', at: v(0, L ? 0.3 : 1, 0), yaw: 0.78, pitch: 0.36, w: 13, h: L ? 14 : 16.5, aperture: 0.55 };
      case 'heap': {
        const [w, h] = this.heap.size(L);
        return board(1.2, 1.95, 1.35, w + 0.12, h + 0.1, L ? 0.14 : 0.08, L ? 0.2 : 0.1, 1.2);
      }
      case 'lens':
        return L ? board(1.2, 2.03, 1.35, 2.16, 1.64, 0.07, 0.04, 1.2) : board(1.2, 1.95, 1.35, 1.28, 1.1, 0.05, 0.02, 1.2);
      case 'billions':
      case 'die': {
        const at = this.cpu.face.localToWorld(v(0, 0, 0));
        return { world: 'desk', at, yaw: CASE_TURN + 0.16, pitch: 0.58, w: 0.19, h: 0.14, aperture: 0.75 };
      }
      case 'stick':
        return board(1.2, 1.43, 1.37, 1.95, 0.62, 0.25, 0.2, 0.8);
      case 'opened':
        return { world: 'desk', at: this.lens.open.group.getWorldPosition(v(0, 0, 0)), yaw: CASE_TURN + 0.2, pitch: 0.25, w: 0.24, h: 0.2, aperture: 0.6 };
      case 'apart':
        return board(1.85, 1.35, 1.6, L ? 8.4 : 6.6, L ? 6.3 : 7.6, 0.62, 0.2, 0.35);
      case 'cells':
        return { world: 'cells', at: v(0, 8.2, 0), yaw: 0.22, pitch: 0.24, w: 39, h: 25, aperture: 0.6 };
      case 'pixel': {
        const p = SCREEN.w / SCREEN.px;
        return { world: 'desk', at: this.pixel.clone(), yaw: 0.2, pitch: 0.12, w: p * 17, h: p * 13, aperture: 0.5 };
      }
      default: {
        const s = this.exhibits.get(stop)!.shot(L);
        // Exhibits give their place on the motherboard, and turn with the case.
        return s.world === 'desk' ? { ...s, at: this.pc.inside.localToWorld(s.at), yaw: CASE_TURN + s.yaw } : s;
      }
    }
  }

  private parts: ReadonlyMap<string, Part> = new Map();
  /** Make a page for each part possible: those without a scene of their own get one that opens what has to be open. */
  learn(parts: ReadonlyMap<string, Part>): void {
    if (this.parts === parts) return;
    this.parts = parts;
    for (const [id, p] of parts) if (!p.scene) STATES[`part-${id}`] = p.moves ?? (p.on === 'desk' ? {} : OPEN);
  }
  /** Where the space that a part is measured in stands. The two small worlds measure from their own middle. */
  private space(on: Space): THREE.Object3D | undefined {
    const known: Partial<Record<Space, THREE.Object3D>> = { desk: this.worlds.desk.scene, case: this.pc.inside, die: this.cpu.face, stick: this.lens.stick, chip: this.lens.open.group };
    return known[on] ?? this.exhibits.get(on)?.root;
  }
  /** The camera's place for a part, or undefined if its scene has its own. */
  private view(p: Part): Shot | undefined {
    const space = this.space(p.on), piece = this.held && this.pieces.get(this.held);
    if (!space || !p.look && !piece) return undefined;
    const [yaw, pitch] = piece ? [0.1, 0.12] : p.look!, size = piece ? piece.size : new THREE.Vector3(...p.size);
    const world = this.exhibits.get(p.on)?.world ? p.on : 'desk';
    space.updateWorldMatrix(true, false);
    const at = space.localToWorld(piece ? this.hand(piece) : new THREE.Vector3(...p.at));
    const across = Math.abs(Math.cos(yaw)) * size.x + Math.abs(Math.sin(yaw)) * size.z, up = Math.cos(pitch) * size.y + Math.abs(Math.sin(pitch)) * size.z;
    // Room around it for its name and its neighbours. A piece that is turned needs its longest side to fit.
    const most = piece ? Math.max(size.x, size.y, size.z) * 1.12 : 0, w = Math.max(across * 1.7, up * 1.1, most), h = Math.max(up * 1.7, across * 0.62, most * 0.8);
    return { world, at, yaw: (p.on === 'desk' || world !== 'desk' ? 0 : CASE_TURN) + yaw, pitch, w, h, aperture: 0.8 };
  }
  /** Where a piece is held: in front of the open computer, with nothing before it. */
  private hand({ middle, size }: { middle: THREE.Vector3; size: THREE.Vector3 }): THREE.Vector3 {
    return new THREE.Vector3(middle.x, Math.max(middle.y, size.length() / 2 - 1.1), 2.3 + size.length() / 2);
  }
  /** Whether this part comes away by itself. */
  loose(id: string): boolean {
    return this.pieces.has(id);
  }
  /** Take a piece out, or put back the one that is out. */
  hold(id: string | undefined, calm: boolean): void {
    this.held = id;
    this.connect();
    Object.assign(this.turned, { yaw: 0, pitch: 0 });
    this.stage.go(this.shot(), 1.4, calm);
  }

  /**
   * Start a flight that the visitor moves along by scrolling. `back` is called if they return to where it started.
   * Where the way is not one straight flight, it runs by itself.
   */
  dive(place: string, scene: string, focus: Part | undefined, back: () => void): void {
    const was = { stop: this.stop, place: this.place, focus: this.focus, moves: { ...this.to }, left: { ...this.left }, time: this.time };
    this.go(scene, { place, focus });
    if (this.route.length || !this.stage.flying) return;
    this.steer = { to: 0.02, back: () => {
      Object.assign(this, { stop: was.stop, place: was.place, focus: was.focus, moves: was.moves, to: was.moves, left: was.left, moved: 1, time: Math.max(0, was.time) });
      this.stage.turnBack(this.shot());
      back();
    } };
  }
  /** Scroll further along the flight, or back. Returns how far along it now is, or undefined when no flight is being steered. */
  push(by: number): number | undefined {
    if (!this.steer) return undefined;
    this.steer.to = clamp(this.steer.to + by, -0.02, 1);
    return this.steer.to;
  }

  /** Go to a stop. */
  go(stop: string, o: { cut?: boolean; calm?: boolean; place?: string; focus?: Part } = {}): void {
    const same = stop === this.stop && !this.held && !o.cut && !o.focus?.look && !this.focus?.look && !this.stage.flying;
    this.place = o.place ?? stop;
    this.focus = o.focus;
    this.held = this.steer = undefined;
    // Another part of the scene that is already here.
    if (same) return;
    // Between the memory chip and the screen the picture travels through the computer, and so does the camera. The graphics card needs room to come out.
    const screen = [[this.stop, stop], [stop, this.stop]].some(([a, b]) => a === 'pixel' && STATES[b].cooler || a === 'graphics' && (STATES[b].lid || STATES[b].chip));
    // A transistor can only be reached through an open processor, and a memory cell through its chip.
    const inside = STATES[stop].lid && stop !== 'processor' && stop !== 'die' && this.moves.lid < 1 ? 'processor' : stop === 'opened' && this.moves.lens < 1 ? 'stick' : stop === 'cells' && this.moves.lens < 1 ? 'lens' : undefined;
    this.route = [stop];
    if (!o.cut && !o.calm) {
      if (inside) this.route.unshift(inside);
      if (screen) this.route.unshift('computer');
    }
    this.sending = stop === 'pixel' && this.stop !== 'return';
    this.left[this.stop] = this.clock.value - this.time;
    this.rewind = 0;
    this.stop = stop;
    if (stop === 'transistor' || stop === 'atoms') this.volts = this.fold = undefined;
    // What comes next is posed before the length of the flight is known. It must not start from where the last scene had got to.
    this.time = o.cut ? 0 : -1;
    this.fly(this.route.shift()!, screen ? 1.7 : 2.6, o);
    // With reduced motion, each scene opens on its finished state.
    if (o.calm || o.cut) this.time = o.calm ? 60 : 0;
  }

  private fly(stop: string, seconds: number, o: { cut?: boolean; calm?: boolean } = {}): void {
    const target = { ...REST, ...STATES[stop] };
    // The cooler stays out of the way until the memory stick is back in its slot.
    if (this.route.length) target.cooler = 1;
    this.deep = !o.cut && !o.calm && this.stage.scaleOf < 4e-4;
    this.from = o.cut || o.calm ? target : { ...this.moves };
    this.to = target;
    this.moved = o.cut || o.calm ? 1 : 0;
    if (this.moved) this.typed = '';
    this.moves = { ...this.from };
    // Aim at things where they will be once they have moved.
    const keep = this.moves;
    this.moves = target;
    this.apply(0);
    const shot = this.shot(stop);
    this.moves = keep;
    this.apply(0);
    const length = this.stage.go(shot, o.cut ? 0 : seconds, o.calm && !o.cut);
    // With more flights to come, everything is in place when the next one starts, and the scene does not begin yet.
    this.flight = this.route.length ? length * 0.95 : Math.max(2.4, length * 0.95);
    this.time = this.route.length ? -length - 4 : -length * 0.72;
    if (!this.route.length) this.connect();
  }

  /** Get every stop ready out of sight, in small steps, so that nothing stalls once the picture is live. */
  async prepare(): Promise<void> {
    const { stop: was, moves, time } = this;
    for (const stop of Object.keys(STATES)) {
      // Some cards are only drawn when their stop is first set up.
      Object.assign(this, { stop, time: 60, moves: { ...REST, ...STATES[stop] } });
      this.apply(0);
      await breathe();
    }
    Object.assign(this, { stop: was, moves, time });
    this.apply(0);
    await this.stage.prepare();
  }

  /** The visitor works the switch. From then on it no longer plays by itself. */
  take(c: { volts?: number; fold?: number }): void {
    this.volts = c.volts ?? this.want.volts;
    this.fold = c.fold ?? Math.round(this.want.fold);
  }

  /** Seconds into a scene. One that has not been visited is finished. */
  private at(stop: string): number {
    return stop === this.stop ? this.time : this.clock.value - (this.left[stop] ?? -60);
  }

  /** Wind the scene back to its start and play it again. With reduced motion it dissolves there instead. */
  replay(calm: boolean): void {
    this.volts = this.fold = undefined;
    if (calm) {
      this.stage.hold();
      this.time = 0;
    } else {
      // Past its end a scene stands still, or repeats a last part that starts where the end is.
      const end = this.span!;
      if (this.time > end) this.time = this.stop === 'cells' ? end + ((this.time - end) % 7) : end;
      this.rewind = this.time / 0.9;
    }
  }

  /** How fast the scenes play: 1 is normal and 0 stands still. The camera always moves at its own speed. */
  pace = 1;
  /** Go to a moment of this scene, forwards or back. */
  scrub(time: number): void {
    this.rewind = 0;
    this.time = time;
    this.scrubbed = true;
  }
  private scrubbed = false;
  /** How long this stop plays for, or undefined if nothing here plays. */
  get span(): number | undefined {
    return this.exhibits.get(this.stop)?.span ?? SPAN[this.stop];
  }

  frame(step: number): void {
    let real = step;
    if (this.steer) {
      // Part of the way to where the scrolling has asked for, in either direction.
      const { to, back } = this.steer, gap = (to - this.stage.along) * this.stage.duration;
      real = Math.sign(gap) * Math.min(Math.abs(gap) * (1 - Math.exp(-step * 7)) + 0.0005, step * 3.5);
      if (to < 0 && this.stage.along <= 0.001) {
        this.steer = undefined;
        back();
        real = 0;
      } else if (this.stage.along + real / this.stage.duration >= 1) this.steer = undefined;
    }
    const dt = this.stage.flying || this.route.length || this.time < 0 ? real : real * this.pace;
    this.clock.value += Math.abs(dt);
    this.time += this.rewind ? -real * this.rewind : dt;
    if (this.rewind && this.time <= 0) this.time = this.rewind = 0;
    if (this.route.length && !this.stage.flying) this.fly(this.route.shift()!, 2);
    if (this.moved < 1) {
      this.moved = clamp(this.moved + real / this.flight);
      for (const k of Object.keys(REST)) {
        // Things leave in the first half of the flight and arrive in the second.
        const out = this.to[k] < this.from[k];
        // Out of a small world, the heap waits until the camera has passed the place where it stands.
        const late = this.deep && k === 'heap' ? 0.85 : k === 'system' || k === 'heap' || k === 'lens' || k === 'rise' || this.exhibits.has(k) ? 0.45 : k === 'turn' ? 0.35 : k === 'lid' ? 0.15 : 0;
        this.moves[k] = mix(this.from[k], this.to[k], out ? (this.deep ? ramp(this.moved, Math.max(0.68, 1 - 1.1 / this.flight), 1) : k === 'door' ? ramp(this.moved, 0.4, 0.9) : ramp(this.moved, 0, 0.5)) : ramp(this.moved, late, Math.min(1, late + 0.55)));
      }
    }
    this.apply(dt);
    this.stage.still = this.moved >= 1 && !this.scrubbed && !this.rewind && !this.exhibits.get(this.stop)?.busy?.() && ![...this.pieces.values()].some((p) => p.out) && (this.pace === 0 || this.time > Math.max(15, this.span ?? 0) || !this.span && !this.exhibits.has(this.stop));
    this.stage.frame(real, this.clock.value, step);
    this.scrubbed = false;
    // On the way there, only the letter's own note counts.
    this.notes = [...new Set(struck.splice(0))].filter((n) => !n || this.time >= 0 && !this.rewind);
  }

  private apply(dt: number): void {
    const { moves: m, time: t, stop, pc, room, journey: j } = this;
    const near = this.stage?.scaleOf ?? 1;
    // The lights go out at once, and the fans run down.
    const on = this.exhibits.get(stop)?.power?.() ?? true, was = this.power;
    this.power = clamp(was + (on ? 1 : -1) * Math.abs(dt) * 1.6);
    if (was !== this.power) pc.light(this.power ** 3);
    this.spin += dt * this.power;
    // Keyboard: the key drops, meets the contact, and is held.
    const down = ramp(this.at('key'), 0.6, 2.6) * m.key;
    room.keyboard.pose(j.letter, m.key, down);
    // The letter's own note: when its key makes contact, and when its pixel lights.
    if (dt && down > 0.8 && this.down <= 0.8) struck.push(0);
    this.down = down;
    const { monitor } = room, { ink } = monitor;
    if (stop === 'return' || (stop === 'pixel' && (this.typed || (!this.route.length && t > -2.6)))) {
      if (!this.typed) struck.push(0);
      this.typed = j.capital;
      ink.value = 1;
    } else if (this.typed && this.moved > 0.5) ink.value = fade(ink.value, false, dt);
    if (!ink.value) this.typed = '';
    if (!this.typed) ink.value = 1;
    const cursor = stop === 'desk' || stop === 'return' ? this.clock.value % 1.1 < 0.6 : true;
    monitor.frame.opacity = fade(monitor.frame.opacity, stop === 'pixel' && t > 1.2, dt);
    monitor.ring.visible = monitor.frame.opacity > 0;
    const night = theme.t < 0.5, state = `${this.typed}${cursor}${night}`;
    if (state !== this.lit) {
      this.lit = state;
      monitor.show(this.typed, cursor, night);
    }

    for (const { o, rest, turn } of this.pieces.values()) {
      o.position.copy(rest);
      o.quaternion.copy(turn);
    }
    pc.door.rotation.y = -1.95 * m.door;
    // Once it is open and the camera is among the parts, the glass would only be in the way.
    if (this.stage) pc.clearPane(this.stage.camera.position, 1 - ramp(m.door, 0.6, 1) * (1 - ramp(near, 0.003, 0.0055)));
    // The cooler comes straight off, then settles on the desk beside the case.
    const c = m.cooler, side = ramp(c, 0.3, 1);
    pc.cooler.position.set(mix(CPU[0], 3.75, side), mix(CPU[1], -1.33, ramp(c, 0.35, 1)), mix(0, 1.9, ramp(c, 0, 0.5)) + 1.6 * side);
    pc.cooler.rotation.set((-Math.PI / 2) * side, 0, 0.5 * side);
    for (const f of pc.fans) (f.userData.spin as THREE.Object3D).rotation.z = ['desk', 'computer', 'return'].includes(stop) ? this.spin * 9 : this.spin * 0.25;

    // How completely the camera has left the desk's scale, for things that should not hang in the way of a dive.
    const close = clamp((Math.log(3e-5) - Math.log(near)) / (Math.log(3e-5) - Math.log(4e-6)));
    this.cpu.pose({ lid: m.lid, turn: m.turn, rise: m.rise }, this.at('processor'), this.landscape, close, this.place === stop);
    this.spark.intensity = this.power * mix(0.55, 0.3, theme.t) * m.turn * (1 - 0.88 * close);
    this.spark.position.set(CPU[0] - 0.16, CPU[1] + 0.2, 0.32);
    // In the afternoon the board is in the shade of the case, so the same light goes along to a small part there, and the eye adjusts.
    const p = this.focus, dim = p?.on === 'case' && !this.held ? theme.t * clamp(Math.log(1.2e-3 / near) / Math.log(4)) : 0;
    this.dim += (dim - this.dim) * (1 - Math.exp(-Math.abs(dt) * 4));
    if (dim) this.shade.set(p!.at[0] - 0.12, p!.at[1] + 0.18, p!.at[2] + 0.3);
    if (this.dim > 0.01) {
      this.spark.position.copy(this.shade);
      this.spark.intensity += 0.3 * this.dim;
    }
    if (this.stage) this.stage.adjusted = this.dim;
    this.system.pose(m.system, this.at('system'), this.landscape);
    this.heap.pose(m.heap, this.at('heap'), this.landscape);
    this.lens.pose({ out: m.lens, lift: m.chip, quiet: m.quiet }, this.at('lens'), this.landscape);
    const { rim, frame } = this.lens.open;
    rim.opacity *= clamp(near / 6e-5 - 0.9);
    frame.visible = rim.opacity > 0;
    // The stick on show is the one from the slot.
    pc.sticks.forEach((s, i) => (s.group.position.z = STICK.z + (i === j.home.stick ? STICK.out * ramp(m.lens, 0, 0.5) : 0)));
    pc.sticks[j.home.stick].group.visible = m.lens < 0.5;
    // The cover over the sockets at the back lifts away when they are what the visitor came for.
    pc.pieces.cover.position.z += 1.4 * ramp(m.ports, 0, 1);
    pc.pieces.cover.position.y += 0.5 * ramp(m.ports, 0, 1);
    this.spread(m.apart, dt);
    const usb = stop === 'computer' && t > 0.5, irq = stop === 'system' && t > 1 && t < 9;
    this.pulse(this.toScreen, this.sending && t < 0, dt);
    this.pulse(pc.paths.usb, usb, dt);
    this.pulse(pc.paths.interrupt, irq, dt);

    // The transistor plays by itself until the visitor takes over: voltage on, voltage off, fold, voltage on.
    const s = this.at('transistor');
    const auto = stop === 'atoms' ? { volts: SUPPLY * (1 - ramp(t, 0, 1.5) + ramp(t, 2, 5)), fold: 1 } : { volts: SUPPLY * (ramp(s, 1.5, 3) - ramp(s, 5, 6) + ramp(s, 10.5, 12)), fold: ramp(s, 6.2, 9.8) };
    const want = this.want = { volts: this.volts ?? clamp(auto.volts, 0, SUPPLY), fold: this.fold ?? auto.fold };
    // On the way in it eases from however it was left, slowly at first, so that the names have gone before the parts move.
    const slide = this.volts === undefined && this.fold === undefined && !this.rewind && t >= 0 ? 1 : 1 - Math.exp(-dt * (t < 0 ? 12 * this.moved : 5));
    this.now.volts += (want.volts - this.now.volts) * slide;
    this.now.fold += (want.fold - this.now.fold) * slide;
    const atoms = this.exhibit<Atoms>('atoms');
    if (atoms) atoms.volts = this.now.volts;
    // On the way between the gates and one of their switches there is nothing else around it.
    const alone = m.gates || this.moved < 1 && (this.from.gates || this.to.gates);
    if (stop === 'transistor' || near < 1e-3) this.transistor.pose(this.now, dt, alone ? 1 : 1 - clamp((Math.log(near) - Math.log(this.landscape ? 4.5e-9 : 6.5e-9)) / Math.log(12)));
    this.cells.pose(this.at('cells'));
    for (const e of this.exhibits.values()) e.pose(m[e.id], this.at(e.id), this.landscape, dt);
  }

  /** Take every piece away from its place by as much as the computer is taken apart, and bring the one the visitor holds in front of the case. */
  private spread(apart: number, dt: number): void {
    for (const k of ['yaw', 'pitch'] as const) this.spun[k] += (this.turned[k] - this.spun[k]) * (1 - Math.exp(-Math.abs(dt) * 12));
    const spin = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.spun.pitch, this.spun.yaw, 0, 'YXZ'));
    for (const [name, p] of this.pieces) {
      const { o, middle, rest, turn } = p, [away, from] = APART[name];
      if (apart) o.position.addScaledVector(new THREE.Vector3(...away), ramp(apart, from, from + 0.55));
      p.out += Math.sign((name === this.held ? 1 : 0) - p.out) * Math.min(Math.abs(dt) / 1.3, Math.abs((name === this.held ? 1 : 0) - p.out));
      if (!p.out) continue;
      // Its middle travels, and it turns about its middle.
      const own = middle.clone().sub(rest).applyQuaternion(turn.clone().invert()), k = ramp(p.out, 0, 1);
      const at = own.clone().applyQuaternion(o.quaternion).add(o.position).lerp(this.hand(p), k);
      o.quaternion.slerp(spin.clone().multiply(HELD[name] ?? turn), k);
      o.position.copy(at).sub(own.applyQuaternion(o.quaternion));
    }
  }
  /** Lines of light from the part in view to the parts it talks to. */
  private connect(): void {
    const links = this.exhibit<Links>('links'), p = this.focus, { inside } = this.pc;
    if (!links) return;
    // Parts of a small world, or of a chip that lies face down, count as being where the processor or the memory is.
    const spot = (o: Part): THREE.Vector3 | undefined => {
      if (o.on === 'die' && !this.to.turn) return new THREE.Vector3(...CPU);
      const space = this.space(o.on);
      if (!space || (o.on === 'chip' || o.on === 'stick') && !this.to.lens) return undefined;
      return inside.worldToLocal(space.localToWorld(new THREE.Vector3(...o.at).add(new THREE.Vector3(0, 0, o.size[2] / 2))));
    };
    const from = p && !this.held && p.scene !== 'processor' && spot(p);
    links.join(from ? (p.talks ?? []).flatMap((id) => spot(this.parts.get(id)!) ?? []).map((to) => [from, to]) : [], this.shot().w);
  }
  private pulse(path: THREE.Mesh, on: boolean, dt: number): void {
    const m = path.material as THREE.MeshBasicMaterial;
    m.color.copy(dataColor.value).multiplyScalar(glow.value * (0.45 + 0.4 * Math.sin(this.clock.value * 5)));
    m.opacity = fade(m.opacity, on, dt);
    path.visible = m.opacity > 0;
  }

  /** What no name may cover, as the corners of boxes. */
  uncovered(): THREE.Vector3[][] {
    if (this.stop === 'processor') return this.cpu.words();
    const own = this.exhibits.get(this.stop)?.uncovered?.();
    if (own) return own;
    if (this.stop === 'computer') return this.pc.others.map((b) => corners(b, this.pc.inside));
    // The frame around one pixel is smaller than its name.
    return this.stop === 'pixel' ? [corners(new THREE.Box3().setFromObject(this.room.monitor.ring, true))] : [];
  }

  /** Where the box of a part is now, as corners in the world it is in. */
  outline(id: string): THREE.Vector3[] {
    const { at, size } = this.parts.get(id)!, middle = new THREE.Vector3(...at), half = new THREE.Vector3(...size).multiplyScalar(0.5);
    return this.placed(id, corners(new THREE.Box3(middle.clone().sub(half), middle.clone().add(half))));
  }
  /** Points on a part, from the space of what it sits on to the world. A piece that has been moved takes them along. */
  private placed(id: string, all: THREE.Vector3[]): THREE.Vector3[] {
    const space = this.space(this.parts.get(id)!.on), piece = this.pieces.get(id);
    if (piece) {
      const { o, rest, turn } = piece, undo = turn.clone().invert();
      for (const v of all) v.sub(rest).applyQuaternion(undo).applyQuaternion(o.quaternion).add(o.position);
    }
    return space ? all.map((v) => space.localToWorld(v)) : all;
  }
  /** Whether a part can be seen now: whether what it sits on is on show, and nothing that covers it is in the way. */
  private shown(id: string, p: Part): boolean {
    const { to: m, stop } = this;
    switch (p.on) {
      case 'desk': return !m.door && this.stage.scaleOf > 1e-3;
      case 'case': return !m.door ? id === 'case' && this.stage.scaleOf > 1e-3 : !m.lens && !m.turn && !m.graphics && (p.moves?.cooler ?? 1) >= m.cooler && (!p.moves?.ports || !!m.ports);
      case 'die': return !!m.turn && !m.gates && !m.atoms && stop !== 'transistor';
      case 'stick': case 'chip': return !!m.quiet && stop !== 'cells';
      case 'switch': return stop === 'transistor';
      default: return !!m[p.on] || stop === p.scene;
    }
  }
  /** The parts that can be named now, with how much of the window each one covers, in square pixels. */
  inView(): Map<string, number> {
    const sizes = new Map<string, number>();
    for (const [id, p] of this.parts) {
      if (this.stop === 'apart' ? !this.pieces.has(id) : !this.shown(id, p)) continue;
      const at = this.outline(id).map((v) => this.stage.project(v));
      if (at.some((v) => !v)) continue;
      const x = at.map((v) => v!.x), y = at.map((v) => v!.y);
      sizes.set(id, (Math.max(...x) - Math.min(...x)) * (Math.max(...y) - Math.min(...y)));
    }
    return sizes;
  }
  /** The part under a point of the window. Of several inside each other the smallest wins, unless something else is in front. */
  partAt(x: number, y: number): string | undefined {
    const ray = this.stage.ray(x, y), hits: { id: string; near: number; area: number }[] = [];
    for (const [id, area] of this.inView()) {
      const p = this.parts.get(id)!, piece = this.pieces.get(id), space = this.space(p.on), local = ray.clone();
      if (space) local.applyMatrix4(space.matrixWorld.clone().invert());
      if (piece) local.applyMatrix4(new THREE.Matrix4().compose(piece.o.position, piece.o.quaternion, piece.o.scale).multiply(new THREE.Matrix4().compose(piece.rest, piece.turn, piece.o.scale).invert()).invert());
      const half = new THREE.Vector3(...p.size).multiplyScalar(0.5), at = new THREE.Vector3(...p.at), hit = local.intersectBox(new THREE.Box3(at.clone().sub(half), at.clone().add(half)), new THREE.Vector3());
      if (hit) hits.push({ id, near: hit.distanceTo(local.origin), area });
    }
    const holds = (big: string, small: string): boolean => {
      const up = this.parts.get(small)?.inside;
      return !!up && (up === big || holds(big, up));
    };
    return hits.sort((a, b) => a.area - b.area).find((h) => hits.every((o) => o === h || o.near >= h.near - 0.02 || holds(o.id, h.id)))?.id;
  }
  /** Where in the window the middle of a part is, if nothing stands before it. The part that was asked for keeps its name in any case. */
  spot(id: string): { x: number; y: number } | undefined {
    const at = this.stage.project(this.nameOf(id, '').at);
    if (!at) return undefined;
    if (this.focus && this.focus === this.parts.get(id)) return at;
    for (let k = this.partAt(at.x, at.y); k; k = this.parts.get(k)?.inside) if (k === id) return at;
    return undefined;
  }
  /** A name for a part, pointing at the top of its box. */
  nameOf(id: string, text: string): Label {
    const box = this.outline(id), { pin } = this.parts.get(id)!, at = pin ? this.placed(id, [new THREE.Vector3(...pin)])[0] : box.reduce((sum, v) => sum.add(v), new THREE.Vector3()).divideScalar(8);
    return { id, text, at, part: [box] };
  }
  /** Names to show at this stop, with where each one points. */
  labels(): Label[] {
    const at = this.onBoard.bind(this);
    if (this.time < -0.2) return [];
    switch (this.stop) {
      case 'computer': {
        const spots: Record<(typeof PARTS)[number]['id'], THREE.Vector3> = {
          cooler: at(CPU[0], CPU[1] + 0.35, 1.55), memory: at(STICKS[0], STICK.y + 0.6, 0.38), graphics: at(1.0, 1.0, 1.32), drive: at(0.9, 0.265, 0.05),
          chipset: at(1.95, 0.5, 0.1), power: at(0.62, -0.8, 1.7), fans: at(3.84, 2.6, 1.4),
        };
        return PARTS.map((p) => ({ id: p.id, text: p.name, at: spots[p.id], part: this.pc.outlines[p.id].map((b) => corners(b, this.pc.inside)) }));
      }
      case 'processor':
        return this.time > 0.6 && this.stage.scaleOf > 1.5e-5 ? BLOCKS.slice(0, 5).map((b) => ({ id: b.name, text: b.name, at: this.cpu.blockAt(b.name), part: [this.cpu.outline(b.name)] })) : [];
      case 'transistor': {
        const p = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
        const f = this.now.fold, where = this.transistor.outlines();
        return [
          { id: 'gate', text: 'Gate', at: p(mix(-3.9, 0, f), mix(4.3, 7.4, f), 0), part: [corners(where.gate)] }, { id: 'source', text: 'Source', at: p(mix(-2.9, 0, f), mix(2.5, 6.1, f), -2.85), part: [corners(where.source)] },
          { id: 'drain', text: 'Drain', at: p(mix(-2.9, 0, f), mix(2.5, 6.1, f), 2.85), part: [corners(where.drain)] }, { id: 'silicon', text: 'Silicon', at: p(mix(3.6, 0, f), mix(-2.4, -3.4, f), 3.9), part: [corners(where.silicon)] },
        ];
      }
      case 'pixel':
        return this.time > 1.4 ? [{ id: 'pixel', text: 'One pixel', at: this.pixel.clone().add(new THREE.Vector3(0, 0.0015, 0)), part: [] }] : [];
      default:
        return this.exhibits.get(this.stop)?.labels?.(this.time) ?? [];
    }
  }
}
