import * as THREE from 'three';

/**
 * Núcleo de escultura orgánica.
 *
 * Un cuerpo se describe como una lista de volúmenes (cápsulas y elipsoides) que se funden entre sí
 * mediante campos de distancia. El resultado se convierte en UNA sola piel continua (surface nets),
 * con relieve, oclusión pintada en los vértices, UVs por proyección de caja y pesos de esqueleto.
 */

export type V3 = [number, number, number];

export interface Prim {
  a: V3; // centro del elipsoide o inicio de la cápsula
  b?: V3; // fin de la cápsula
  ra: number | V3; // radio inicial, o semiejes del elipsoide
  rb?: number;
  rot?: V3; // Euler XYZ, solo elipsoides
  k: number; // radio de fusión con lo ya esculpido
  bone: string;
  reg: number; // zona de color
  sub?: boolean; // resta en vez de sumar
  form?: 'box' | 'cyl'; // caja o cilindro vertical de semiejes `ra`, en vez de elipsoide
  round?: number; // radio de los cantos de la caja o el cilindro
  taper?: number; // cuánto se estrecha hacia arriba (0 = recto); negativo, hacia abajo
  bulge?: number; // panza a media altura, como un barril
}

interface CompiledPrim {
  ell: boolean;
  ax: number; ay: number; az: number;
  bx: number; by: number; bz: number;
  r0: number; r1: number; r2: number;
  inv: number;
  m: number[] | null;
  k: number;
  bone: number;
  reg: number;
  sub: boolean;
  form: 0 | 1 | 2; round: number; taper: number; bulge: number;
}

export interface FineZone {
  c: V3;
  r: number;
  voxel: number;
}

export type ReliefFn = (x: number, y: number, z: number, reg: Float32Array) => number;

export interface PaintInput {
  x: number; y: number; z: number;
  nx: number; ny: number; nz: number;
  ao: number; // 0 (hueco) .. 1 (expuesto)
  relief: number;
  reg: Float32Array;
}
export type PaintFn = (v: PaintInput, out: THREE.Color) => void;

export interface SculptSpec {
  prims: Prim[];
  bones: string[];
  regions: number;
  voxel: number;
  fine?: FineZone[];
  relief?: ReliefFn;
  /** Relieve milimétrico (poros, arrugas, hebras): no cabe en la malla y solo se usa al hornear texturas. */
  detail?: ReliefFn;
  /** Suavidad de la transición de pesos entre huesos (metros). */
  skinSoftness?: number;
  /** Repeticiones por metro de la textura de microdetalle. */
  uvScale?: number;
}

// ------------------------------------------------------------------ ruido

function hash3(x: number, y: number, z: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Ruido de valor suave, 0..1 */
export function noise3(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  w = w * w * (3 - 2 * w);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(
    l(l(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), l(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
    l(l(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), l(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v),
    w
  );
}

export function fbm3(x: number, y: number, z: number, oct = 3): number {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x, y, z);
    n += a;
    a *= 0.5;
    x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3;
  }
  return s / n;
}

const _cell: [number, number, number] = [0, 0, 0];
/** Ruido celular: [distancia al centro más próximo, al segundo, identificador 0..1]. Reutiliza el array. */
export function cell3(x: number, y: number, z: number): [number, number, number] {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let f1 = 9, f2 = 9, id = 0;
  for (let k = -1; k <= 1; k++)
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const cx = xi + i, cy = yi + j, cz = zi + k;
        const h = hash3(cx, cy, cz);
        const dx = cx + 0.15 + 0.7 * h - x;
        const dy = cy + 0.15 + 0.7 * hash3(cx + 91, cy, cz) - y;
        const dz = cz + 0.15 + 0.7 * hash3(cx, cy + 57, cz) - z;
        const d = dx * dx + dy * dy + dz * dz;
        if (d < f1) { f2 = f1; f1 = d; id = h; } else if (d < f2) f2 = d;
      }
  _cell[0] = Math.sqrt(f1); _cell[1] = Math.sqrt(f2); _cell[2] = id;
  return _cell;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Duplica un volumen al otro lado del cuerpo (x → -x) cambiando el hueso `_L` por `_R`. */
export function mirrored(list: Prim[]): Prim[] {
  const out: Prim[] = [];
  for (const p of list) {
    out.push(p, {
      ...p,
      a: [-p.a[0], p.a[1], p.a[2]],
      b: p.b ? [-p.b[0], p.b[1], p.b[2]] : undefined,
      rot: p.rot ? [p.rot[0], -p.rot[1], -p.rot[2]] : undefined,
      bone: p.bone.replace(/_L$/, '_R'),
    });
  }
  return out;
}

// ------------------------------------------------------------------ campo de distancia

function primDist(p: CompiledPrim, x: number, y: number, z: number): number {
  if (p.ell) {
    let dx = x - p.ax, dy = y - p.ay, dz = z - p.az;
    if (p.m) {
      const m = p.m;
      const tx = m[0] * dx + m[1] * dy + m[2] * dz;
      const ty = m[3] * dx + m[4] * dy + m[5] * dz;
      const tz = m[6] * dx + m[7] * dy + m[8] * dz;
      dx = tx; dy = ty; dz = tz;
    }
    if (p.form) {
      const h = Math.max(-1, Math.min(1, dy / p.r1)), w = 1 - p.taper * h + p.bulge * (1 - h * h), q = p.round;
      const ey = Math.abs(dy) - p.r1 + q;
      if (p.form === 2) {
        const e = p.r2 / p.r0, er = Math.hypot(dx, dz / e) - p.r0 * w + q;
        return Math.min(Math.max(er, ey), 0) + Math.hypot(Math.max(er, 0), Math.max(ey, 0)) - q;
      }
      const ex = Math.abs(dx) - p.r0 * w + q, ez = Math.abs(dz) - p.r2 * w + q;
      return Math.min(Math.max(ex, ey, ez), 0) + Math.hypot(Math.max(ex, 0), Math.max(ey, 0), Math.max(ez, 0)) - q;
    }
    const ux = dx / p.r0, uy = dy / p.r1, uz = dz / p.r2;
    const k0 = Math.sqrt(ux * ux + uy * uy + uz * uz);
    if (k0 < 1e-4) return -Math.min(p.r0, p.r1, p.r2);
    const vx = ux / p.r0, vy = uy / p.r1, vz = uz / p.r2;
    return (k0 * (k0 - 1)) / Math.sqrt(vx * vx + vy * vy + vz * vz);
  }
  const px = x - p.ax, py = y - p.ay, pz = z - p.az;
  let h = (px * p.bx + py * p.by + pz * p.bz) * p.inv;
  h = h < 0 ? 0 : h > 1 ? 1 : h;
  const qx = px - p.bx * h, qy = py - p.by * h, qz = pz - p.bz * h;
  return Math.sqrt(qx * qx + qy * qy + qz * qz) - (p.r0 + (p.r1 - p.r0) * h);
}

function fieldDist(list: CompiledPrim[], x: number, y: number, z: number): number {
  let d = 10;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    let e = primDist(p, x, y, z);
    if (p.sub) {
      e = -e;
      const h = Math.max(p.k - Math.abs(d - e), 0);
      d = Math.max(d, e) + (p.k > 0 ? (h * h) / (4 * p.k) : 0);
    } else {
      const h = Math.max(p.k - Math.abs(d - e), 0);
      d = Math.min(d, e) - (p.k > 0 ? (h * h) / (4 * p.k) : 0);
    }
  }
  return d;
}

export interface SkinPoint {
  idx: [number, number, number, number];
  w: [number, number, number, number];
}

/** Proyecta un rayo sobre volúmenes aún sin esculpir (para trazar bocas, costuras, correas...). */
export function castOnPrims(prims: Prim[], from: V3, dir: V3): V3 {
  const list = prims.map((p) => compilePrim(p, 0));
  return march(list, from, dir, 3).toArray() as V3;
}

function march(list: CompiledPrim[], from: V3, dir: V3, max: number): THREE.Vector3 {
  const d = new THREE.Vector3(...dir).normalize();
  let t = 0;
  for (let i = 0; i < 160 && t < max; i++) {
    const s = fieldDist(list, from[0] + d.x * t, from[1] + d.y * t, from[2] + d.z * t);
    if (s < 0.0008) break;
    t += s * 0.7;
  }
  return new THREE.Vector3(...from).addScaledVector(d, t);
}

function compilePrim(p: Prim, bone: number): CompiledPrim {
  const ell = !p.b;
  const r = typeof p.ra === 'number' ? [p.ra, p.ra, p.ra] : p.ra;
  let m: number[] | null = null;
  if (p.rot) {
    const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot)).elements;
    m = [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]]; // inversa = traspuesta
  }
  const b = p.b ? [p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]] : [0, 0, 0];
  return {
    ell, ax: p.a[0], ay: p.a[1], az: p.a[2], bx: b[0], by: b[1], bz: b[2],
    r0: r[0], r1: ell ? r[1] : p.rb ?? r[0], r2: r[2],
    inv: 1 / Math.max(1e-9, b[0] * b[0] + b[1] * b[1] + b[2] * b[2]),
    m, k: p.k, bone, reg: p.reg, sub: !!p.sub,
    form: p.form === 'box' ? 1 : p.form === 'cyl' ? 2 : 0, round: p.round ?? 0.05, taper: p.taper ?? 0, bulge: p.bulge ?? 0,
  };
}

/** Escultura de la que salió cada malla, para poder hornear su superficie exacta en texturas. */
export const SCULPT_OF = new WeakMap<THREE.BufferGeometry, SculptedBody>();
/** Lleva un punto a la piel real; escribe allí su normal y su color. Devuelve false si queda lejos. */
export type SurfaceProbe = (p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color) => boolean;

interface Chunk {
  pos: Float32Array;
  tri: Uint32Array;
}

export class SculptedBody {
  readonly geometry: THREE.BufferGeometry;
  private prims: CompiledPrim[];
  private boneIds: Map<string, number>;
  private softness: number;
  private regions: number;
  private relief?: ReliefFn;
  private detail?: ReliefFn;
  private painter?: PaintFn;
  // Datos por vértice conservados para poder repintar sin volver a esculpir
  private vReg: Float32Array;
  private vAo: Float32Array;
  private vRelief: Float32Array;

  constructor(spec: SculptSpec) {
    this.boneIds = new Map(spec.bones.map((b, i) => [b, i]));
    this.softness = spec.skinSoftness ?? 0.035;
    this.regions = spec.regions;
    this.relief = spec.relief;
    this.detail = spec.detail;
    this.prims = spec.prims.map((p) => this.compile(p));

    const chunks: Chunk[] = [this.polygonize(spec.voxel, undefined, spec.fine ?? [])];
    for (const f of spec.fine ?? []) chunks.push(this.polygonize(f.voxel, f, []));

    let nv = 0, ni = 0;
    for (const c of chunks) { nv += c.pos.length / 3; ni += c.tri.length; }
    const pos = new Float32Array(nv * 3);
    const tri = new Uint32Array(ni);
    let vo = 0, io = 0;
    for (const c of chunks) {
      pos.set(c.pos, vo * 3);
      for (let i = 0; i < c.tri.length; i++) tri[io + i] = c.tri[i] + vo;
      vo += c.pos.length / 3;
      io += c.tri.length;
    }

    // Proyección sobre la superficie real con relieve + normales analíticas
    const nrm = new Float32Array(nv * 3);
    this.vReg = new Float32Array(nv * this.regions);
    this.vAo = new Float32Array(nv);
    this.vRelief = new Float32Array(nv);
    const reg = new Float32Array(this.regions);
    const n: V3 = [0, 0, 0];
    for (let i = 0; i < nv; i++) {
      let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      const near = this.nearby(x, y, z, 0.06);
      this.regionWeights(near, x, y, z, reg);
      this.vReg.set(reg, i * this.regions);
      for (let it = 0; it < 2; it++) {
        const f = this.grad(near, reg, x, y, z, 0.003, n);
        const s = Math.max(-0.03, Math.min(0.03, f));
        x -= n[0] * s; y -= n[1] * s; z -= n[2] * s;
      }
      this.grad(near, reg, x, y, z, 0.0022, n);
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      nrm[i * 3] = n[0]; nrm[i * 3 + 1] = n[1]; nrm[i * 3 + 2] = n[2];
      this.vRelief[i] = this.relief ? this.relief(x, y, z, reg) : 0;
      let ao = 1;
      for (const [h, w] of [[0.015, 0.5], [0.05, 0.45], [0.13, 0.4]]) {
        const d = fieldDist(this.prims, x + n[0] * h, y + n[1] * h, z + n[2] * h);
        ao -= w * clamp01(1 - d / h);
      }
      this.vAo[i] = clamp01(ao);
    }
    this.geometry = this.assemble(pos, nrm, tri, spec.uvScale ?? 3);
    SCULPT_OF.set(this.geometry, this);
  }

  private compile(p: Prim): CompiledPrim {
    const bone = this.boneIds.get(p.bone);
    if (bone === undefined) throw new Error(`Hueso desconocido en la escultura: ${p.bone}`);
    return compilePrim(p, bone);
  }

  private nearby(x: number, y: number, z: number, R: number): CompiledPrim[] {
    let best = 10;
    const ds: number[] = [];
    for (const p of this.prims) {
      const d = primDist(p, x, y, z);
      ds.push(d);
      if (!p.sub && d < best) best = d;
    }
    const lim = Math.max(best, 0) + 2 * R;
    return this.prims.filter((p, i) => ds[i] < lim + p.k);
  }

  private field(near: CompiledPrim[], reg: Float32Array, x: number, y: number, z: number): number {
    const d = fieldDist(near, x, y, z);
    return this.relief ? d - this.relief(x, y, z, reg) : d;
  }

  private grad(near: CompiledPrim[], reg: Float32Array, x: number, y: number, z: number, e: number, n: V3): number {
    const a = this.field(near, reg, x + e, y - e, z - e);
    const b = this.field(near, reg, x - e, y - e, z + e);
    const c = this.field(near, reg, x - e, y + e, z - e);
    const d = this.field(near, reg, x + e, y + e, z + e);
    n[0] = a - b - c + d; n[1] = -a - b + c + d; n[2] = -a + b - c + d;
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n[0] /= l; n[1] /= l; n[2] /= l;
    return (a + b + c + d) / 4;
  }

  private regionWeights(near: CompiledPrim[], x: number, y: number, z: number, out: Float32Array) {
    out.fill(0);
    let best = 10;
    const ds: number[] = [];
    for (const p of near) {
      const d = p.sub ? 10 : primDist(p, x, y, z);
      ds.push(d);
      if (d < best) best = d;
    }
    let sum = 0;
    for (let i = 0; i < near.length; i++) {
      const w = Math.exp(-(ds[i] - best) / 0.012);
      out[near[i].reg] += w;
      sum += w;
    }
    for (let r = 0; r < out.length; r++) out[r] /= sum;
  }

  /** Prepara el muestreo de la piel alrededor de un punto. */
  probe(x: number, y: number, z: number, radius: number): SurfaceProbe {
    const near = this.nearby(x, y, z, radius + 0.03), wide = this.nearby(x, y, z, radius + 0.09);
    const reg = new Float32Array(this.regions), g: V3 = [0, 0, 0], detail = this.detail, relief = this.relief;
    const v: PaintInput = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, ao: 1, relief: 0, reg };
    const fine = (a: number, b: number, c: number) => fieldDist(near, a, b, c) - (relief?.(a, b, c, reg) ?? 0) - (detail?.(a, b, c, reg) ?? 0);
    return (p, n, c) => {
      const ox = p.x, oy = p.y, oz = p.z;
      this.regionWeights(near, p.x, p.y, p.z, reg);
      for (let i = 0; i < 3; i++) {
        const f = Math.max(-0.03, Math.min(0.03, this.grad(near, reg, p.x, p.y, p.z, 0.003, g)));
        p.x -= g[0] * f; p.y -= g[1] * f; p.z -= g[2] * f;
      }
      if (Math.hypot(p.x - ox, p.y - oy, p.z - oz) > 0.07) return false;
      let ao = 1;
      for (const [h, w] of [[0.015, 0.5], [0.05, 0.45], [0.13, 0.4]]) ao -= w * clamp01(1 - fieldDist(wide, p.x + g[0] * h, p.y + g[1] * h, p.z + g[2] * h) / h);
      const e = 0.0014, a = fine(p.x + e, p.y - e, p.z - e), b = fine(p.x - e, p.y - e, p.z + e), d = fine(p.x - e, p.y + e, p.z - e), q = fine(p.x + e, p.y + e, p.z + e);
      n.set(a - b - d + q, -a - b + d + q, -a + b - d + q).normalize();
      v.x = p.x; v.y = p.y; v.z = p.z; v.nx = g[0]; v.ny = g[1]; v.nz = g[2]; v.ao = clamp01(ao);
      v.relief = (relief?.(p.x, p.y, p.z, reg) ?? 0) + (detail?.(p.x, p.y, p.z, reg) ?? 0) * 2;
      c.setRGB(1, 1, 1); this.painter?.(v, c);
      c.multiplyScalar(0.12 + 0.88 * smooth(0.06, 0.5, v.ao)); // fondo de bocas y pliegues
      return true;
    };
  }

  /** Pesos de esqueleto en un punto: transición suave según la distancia a los volúmenes de cada hueso. */
  skinAt(x: number, y: number, z: number): SkinPoint {
    const db = new Float32Array(this.boneIds.size).fill(10);
    let best = 10;
    for (const p of this.prims) {
      if (p.sub) continue;
      const d = primDist(p, x, y, z);
      if (d < db[p.bone]) db[p.bone] = d;
      if (d < best) best = d;
    }
    const list: Array<[number, number]> = [];
    for (let b = 0; b < db.length; b++) list.push([b, Math.exp(-(db[b] - best) / this.softness)]);
    list.sort((p, q) => q[1] - p[1]);
    const idx: SkinPoint['idx'] = [0, 0, 0, 0];
    const w: SkinPoint['w'] = [0, 0, 0, 0];
    let s = 0;
    for (let i = 0; i < 4 && i < list.length; i++) {
      const v = list[i][1] > 0.02 ? list[i][1] : 0;
      idx[i] = v > 0 ? list[i][0] : 0;
      w[i] = v;
      s += v;
    }
    for (let i = 0; i < 4; i++) w[i] /= s;
    return { idx, w };
  }

  rigid(bone: string): SkinPoint {
    return { idx: [this.boneIds.get(bone) ?? 0, 0, 0, 0], w: [1, 0, 0, 0] };
  }

  /** Lanza un rayo hacia el cuerpo y devuelve el punto de la piel. */
  cast(from: V3, dir: V3, max = 3): THREE.Vector3 {
    return march(this.prims, from, dir, max);
  }

  private polygonize(h: number, zone: FineZone | undefined, holes: FineZone[]): Chunk {
    const lo = [9, 9, 9], hi = [-9, -9, -9];
    for (const p of this.prims) {
      if (p.sub) continue;
      const r = p.form ? Math.hypot(p.r0, p.r1, p.r2) * (1 + Math.abs(p.taper) + p.bulge) : p.ell ? Math.max(p.r0, p.r1, p.r2) : Math.max(p.r0, p.r1);
      const A = [p.ax, p.ay, p.az], B = [p.ax + p.bx, p.ay + p.by, p.az + p.bz];
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], A[i] - r, B[i] - r);
        hi[i] = Math.max(hi[i], A[i] + r, B[i] + r);
      }
    }
    for (let i = 0; i < 3; i++) {
      lo[i] -= 0.06; hi[i] += 0.06;
      if (zone) {
        lo[i] = Math.max(lo[i], zone.c[i] - zone.r - 2 * h);
        hi[i] = Math.min(hi[i], zone.c[i] + zone.r + 2 * h);
      }
    }
    const BL = 6;
    const nb = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h / BL));
    const nx = nb[0] * BL + 1, ny = nb[1] * BL + 1, nz = nb[2] * BL + 1;
    const g = new Float32Array(nx * ny * nz).fill(1);
    const R = ((BL * h) / 2) * 1.75;
    for (let bz = 0; bz < nb[2]; bz++)
      for (let by = 0; by < nb[1]; by++)
        for (let bx = 0; bx < nb[0]; bx++) {
          const cx = lo[0] + (bx + 0.5) * BL * h;
          const cy = lo[1] + (by + 0.5) * BL * h;
          const cz = lo[2] + (bz + 0.5) * BL * h;
          const dc = fieldDist(this.prims, cx, cy, cz);
          const skip = Math.abs(dc) > R * 1.6;
          const near = skip ? this.prims : this.nearby(cx, cy, cz, R);
          for (let k = 0; k <= BL; k++)
            for (let j = 0; j <= BL; j++) {
              let o = (bz * BL + k) * ny * nx + (by * BL + j) * nx + bx * BL;
              for (let i = 0; i <= BL; i++, o++) {
                if (skip) { if (dc < 0 && g[o] === 1) g[o] = -1; }
                else g[o] = fieldDist(near, lo[0] + (bx * BL + i) * h, lo[1] + (by * BL + j) * h, lo[2] + (bz * BL + k) * h);
              }
            }
        }

    const ids = new Int32Array(nx * ny * nz).fill(-1);
    const pos: number[] = [];
    const sx = 1, sy = nx, sz = nx * ny;
    const corner = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
    const edges = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
    for (let z = 0; z < nz - 1; z++)
      for (let y = 0; y < ny - 1; y++)
        for (let x = 0; x < nx - 1; x++) {
          const o = z * sz + y * sy + x;
          let mask = 0;
          for (let c = 0; c < 8; c++) if (g[o + corner[c]] < 0) mask |= 1 << c;
          if (mask === 0 || mask === 255) continue;
          let px = 0, py = 0, pz = 0, cnt = 0;
          for (let e = 0; e < 24; e += 2) {
            const c0 = edges[e], c1 = edges[e + 1];
            const v0 = g[o + corner[c0]], v1 = g[o + corner[c1]];
            if (v0 < 0 === v1 < 0) continue;
            const t = v0 / (v0 - v1);
            px += (c0 & 1) + ((c1 & 1) - (c0 & 1)) * t;
            py += ((c0 >> 1) & 1) + (((c1 >> 1) & 1) - ((c0 >> 1) & 1)) * t;
            pz += ((c0 >> 2) & 1) + (((c1 >> 2) & 1) - ((c0 >> 2) & 1)) * t;
            cnt++;
          }
          ids[o] = pos.length / 3;
          pos.push(lo[0] + (x + px / cnt) * h, lo[1] + (y + py / cnt) * h, lo[2] + (z + pz / cnt) * h);
        }

    const keep = new Uint8Array(pos.length / 3).fill(1);
    for (let i = 0; i < keep.length; i++) {
      const at = (f: FineZone) => Math.hypot(pos[i * 3] - f.c[0], pos[i * 3 + 1] - f.c[1], pos[i * 3 + 2] - f.c[2]);
      if (zone && at(zone) > zone.r) keep[i] = 0;
      for (const f of holes) if (at(f) < f.r - h * 1.1) keep[i] = 0;
    }

    const tri: number[] = [];
    const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (!keep[a] && !keep[b] && !keep[c] && !keep[d]) return;
      if (flip) tri.push(a, c, b, a, d, c);
      else tri.push(a, b, c, a, c, d);
    };
    for (let z = 1; z < nz - 1; z++)
      for (let y = 1; y < ny - 1; y++)
        for (let x = 1; x < nx - 1; x++) {
          const o = z * sz + y * sy + x;
          const s = g[o] < 0;
          if (s !== g[o + sx] < 0) quad(ids[o - sy - sz], ids[o - sz], ids[o], ids[o - sy], !s);
          if (s !== g[o + sy] < 0) quad(ids[o - sx - sz], ids[o - sx], ids[o], ids[o - sz], !s);
          if (s !== g[o + sz] < 0) quad(ids[o - sx - sy], ids[o - sy], ids[o], ids[o - sx], !s);
        }

    // Compacta los vértices usados
    const remap = new Int32Array(pos.length / 3).fill(-1);
    const outPos: number[] = [];
    const outTri = new Uint32Array(tri.length);
    for (let i = 0; i < tri.length; i++) {
      const v = tri[i];
      if (remap[v] < 0) {
        remap[v] = outPos.length / 3;
        outPos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
      }
      outTri[i] = remap[v];
    }
    return { pos: new Float32Array(outPos), tri: outTri };
  }

  /** Separa vértices en las costuras de la proyección de caja y monta la BufferGeometry final. */
  private assemble(pos: Float32Array, nrm: Float32Array, tri: Uint32Array, uvs: number): THREE.BufferGeometry {
    const map = new Map<number, number>();
    const src: number[] = [];
    const axis: number[] = [];
    const index = new Uint32Array(tri.length);
    for (let t = 0; t < tri.length; t += 3) {
      let ax = 0, ay = 0, az = 0;
      for (let k = 0; k < 3; k++) {
        const v = tri[t + k] * 3;
        ax += nrm[v]; ay += nrm[v + 1]; az += nrm[v + 2];
      }
      ax = Math.abs(ax); ay = Math.abs(ay); az = Math.abs(az);
      const dom = ax > ay && ax > az ? 0 : ay > az ? 1 : 2;
      for (let k = 0; k < 3; k++) {
        const key = tri[t + k] * 3 + dom;
        let id = map.get(key);
        if (id === undefined) {
          id = src.length;
          map.set(key, id);
          src.push(tri[t + k]);
          axis.push(dom);
        }
        index[t + k] = id;
      }
    }
    const n = src.length;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
    const SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
    const Rg = new Float32Array(n * this.regions), Ao = new Float32Array(n), Rl = new Float32Array(n);
    const skins: Array<SkinPoint | undefined> = new Array(pos.length / 3);
    for (let i = 0; i < n; i++) {
      const v = src[i];
      const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
      N[i * 3] = nrm[v * 3]; N[i * 3 + 1] = nrm[v * 3 + 1]; N[i * 3 + 2] = nrm[v * 3 + 2];
      U[i * 2] = (axis[i] === 0 ? z : x) * uvs;
      U[i * 2 + 1] = (axis[i] === 1 ? z : y) * uvs;
      const sk = (skins[v] ??= this.skinAt(x, y, z));
      SI.set(sk.idx, i * 4);
      SW.set(sk.w, i * 4);
      for (let r = 0; r < this.regions; r++) Rg[i * this.regions + r] = this.vReg[v * this.regions + r];
      Ao[i] = this.vAo[v];
      Rl[i] = this.vRelief[v];
    }
    this.vReg = Rg; this.vAo = Ao; this.vRelief = Rl;
    const geo = new THREE.BufferGeometry();
    geo.setIndex(new THREE.BufferAttribute(index, 1));
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    return geo;
  }

  paint(fn: PaintFn, geo: THREE.BufferGeometry = this.geometry) {
    this.painter = fn;
    const P = geo.getAttribute('position'), N = geo.getAttribute('normal');
    const C = geo.getAttribute('color') as THREE.BufferAttribute;
    const col = new THREE.Color();
    const R = this.regions;
    const v: PaintInput = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, ao: 1, relief: 0, reg: new Float32Array(R) };
    for (let i = 0; i < P.count; i++) {
      v.x = P.getX(i); v.y = P.getY(i); v.z = P.getZ(i);
      v.nx = N.getX(i); v.ny = N.getY(i); v.nz = N.getZ(i);
      v.ao = this.vAo[i]; v.relief = this.vRelief[i];
      for (let r = 0; r < R; r++) v.reg[r] = this.vReg[i * R + r];
      fn(v, col);
      C.setXYZ(i, col.r, col.g, col.b);
    }
    C.needsUpdate = true;
  }

  /** Reparte puntos sobre la piel con separación mínima, para pelo, espinas, verrugas, hojas... */
  scatter(minDist: number, seed: number, accept: (v: PaintInput) => boolean): Array<{ p: THREE.Vector3; n: THREE.Vector3 }> {
    const P = this.geometry.getAttribute('position'), N = this.geometry.getAttribute('normal');
    const order = Array.from({ length: P.count }, (_, i) => i);
    const rnd = rng(seed);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const grid = new Map<string, THREE.Vector3[]>();
    const out: Array<{ p: THREE.Vector3; n: THREE.Vector3 }> = [];
    const R = this.regions;
    const v: PaintInput = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, ao: 1, relief: 0, reg: new Float32Array(R) };
    next: for (const i of order) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const gx = Math.floor(x / minDist), gy = Math.floor(y / minDist), gz = Math.floor(z / minDist);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        for (const q of grid.get(`${gx + a},${gy + b},${gz + c}`) ?? [])
          if ((q.x - x) ** 2 + (q.y - y) ** 2 + (q.z - z) ** 2 < minDist * minDist) continue next;
      }
      v.x = x; v.y = y; v.z = z;
      v.nx = N.getX(i); v.ny = N.getY(i); v.nz = N.getZ(i);
      v.ao = this.vAo[i]; v.relief = this.vRelief[i];
      for (let r = 0; r < R; r++) v.reg[r] = this.vReg[i * R + r];
      if (!accept(v)) continue;
      const p = new THREE.Vector3(x, y, z);
      const key = `${gx},${gy},${gz}`;
      const cell = grid.get(key);
      if (cell) cell.push(p); else grid.set(key, [p]);
      out.push({ p, n: new THREE.Vector3(v.nx, v.ny, v.nz) });
    }
    return out;
  }
}

// ------------------------------------------------------------------ piezas añadidas (dientes, garras, cuernos, pelo)

export interface SweepOptions {
  pts: THREE.Vector3[];
  r: (t: number) => number;
  color: (t: number, ang: number) => THREE.Color;
  skin: SkinPoint | ((p: THREE.Vector3) => SkinPoint);
  segs?: number;
  rings?: number;
  /** Relieve radial multiplicativo (estrías de cuernos, etc.) */
  bump?: (t: number, ang: number) => number;
  /** Achatamiento de la sección (1 = circular). */
  flat?: number;
  /** Dirección hacia la que mira la cara ancha cuando flat < 1. */
  up?: THREE.Vector3;
}

/** Acumula tubos afilados y mallas sueltas en una sola geometría con piel. */
export class PartBuffer {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private u: number[] = [];
  private si: number[] = []; private sw: number[] = []; private ix: number[] = [];

  get empty() { return this.ix.length === 0; }

  sweep(o: SweepOptions) {
    const segs = o.segs ?? 8, rings = o.rings ?? 8, flat = o.flat ?? 1;
    const curve = o.pts.length > 2 ? new THREE.CatmullRomCurve3(o.pts) : new THREE.LineCurve3(o.pts[0], o.pts[1]);
    const base = this.p.length / 3;
    const T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), C = new THREE.Vector3(), Q = new THREE.Vector3();
    Y.copy(o.up ?? new THREE.Vector3(0.13, 0.97, 0.21));
    curve.getTangent(0, T);
    if (Math.abs(T.dot(Y)) > 0.95) Y.set(0.2, 0.1, 0.97);
    const verts: THREE.Vector3[] = [];
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      curve.getPoint(t, C);
      curve.getTangent(Math.min(t, 0.999), T);
      X.crossVectors(Y, T).normalize();
      Y.crossVectors(T, X).normalize();
      const sk = typeof o.skin === 'function' ? o.skin(C) : o.skin;
      for (let j = 0; j <= segs; j++) {
        const a = (j / segs) * Math.PI * 2;
        const r = Math.max(0.0002, o.r(t) * (o.bump ? o.bump(t, a) : 1));
        Q.copy(C).addScaledVector(X, Math.cos(a) * r).addScaledVector(Y, Math.sin(a) * r * flat);
        verts.push(Q.clone());
        this.p.push(Q.x, Q.y, Q.z);
        this.n.push(0, 0, 0);
        this.u.push(j / segs, t * 2);
        const col = o.color(t, a);
        this.c.push(col.r, col.g, col.b);
        this.si.push(...sk.idx); this.sw.push(...sk.w);
      }
    }
    const w = segs + 1;
    const fn = verts.map(() => new THREE.Vector3());
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < segs; j++) {
        const a = i * w + j, b = a + 1, c = a + w, d = c + 1;
        for (const [q, r, s] of [[a, b, c], [b, d, c]]) {
          this.ix.push(base + q, base + r, base + s);
          e1.subVectors(verts[r], verts[q]);
          e2.subVectors(verts[s], verts[q]);
          e1.cross(e2);
          fn[q].add(e1); fn[r].add(e1); fn[s].add(e1);
        }
      }
    for (let i = 0; i <= rings; i++) {
      fn[i * w].add(fn[i * w + segs]);
      fn[i * w + segs].copy(fn[i * w]);
    }
    fn.forEach((f, i) => { f.normalize(); this.n.splice((base + i) * 3, 3, f.x, f.y, f.z); });
  }

  /** Añade una geometría ya hecha. */
  mesh(geo: THREE.BufferGeometry, m: THREE.Matrix4, color: THREE.Color, skin: SkinPoint | ((p: THREE.Vector3) => SkinPoint)) {
    const g = geo.clone().applyMatrix4(m);
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv');
    const base = this.p.length / 3;
    const q = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      q.fromBufferAttribute(P as THREE.BufferAttribute, i);
      const sk = typeof skin === 'function' ? skin(q) : skin;
      this.p.push(q.x, q.y, q.z);
      this.n.push(N.getX(i), N.getY(i), N.getZ(i));
      this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      this.c.push(color.r, color.g, color.b);
      this.si.push(...sk.idx); this.sw.push(...sk.w);
    }
    const I = g.getIndex();
    const cnt = I ? I.count : P.count;
    for (let i = 0; i < cnt; i++) this.ix.push(base + (I ? I.getX(i) : i));
    g.dispose();
    geo.dispose();
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.ix), 1));
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.computeBoundingSphere();
    return g;
  }
}

// ------------------------------------------------------------------ ojos y microdetalle

export interface EyeLook {
  sclera: string;
  scleraEdge: string;
  iris: string;
  irisInner: string;
  irisR: number; // 0..1 respecto al radio visible
  pupil: 'round' | 'slit';
  pupilR: number;
  veins?: number;
  sparkle?: boolean; // brillo dibujado, estilo animación
}

/** Ojo con el iris mirando a +Z. UV planas para que la textura no se deforme. */
export function eyeGeometry(r: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, 36, 24);
  const P = g.getAttribute('position'), U = g.getAttribute('uv');
  for (let i = 0; i < P.count; i++) {
    const back = P.getZ(i) < 0;
    const x = P.getX(i) / r, y = P.getY(i) / r;
    const s = back ? 1 / Math.max(0.001, Math.hypot(x, y)) : 1;
    U.setXY(i, 0.5 + x * s * 0.49, 0.5 + y * s * 0.49);
  }
  return g;
}

export function eyeTexture(o: EyeLook, seed = 3): THREE.CanvasTexture {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d')!;
  const rnd = rng(seed), H = S / 2;
  let g = x.createRadialGradient(H, H, S * 0.12, H, H, H);
  g.addColorStop(0, o.sclera); g.addColorStop(0.7, o.sclera); g.addColorStop(1, o.scleraEdge);
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  for (let i = 0; i < (o.veins ?? 0); i++) {
    let a = rnd() * 6.28, r = H * 0.98;
    x.strokeStyle = `rgba(150,24,16,${0.2 + rnd() * 0.4})`;
    x.lineWidth = 0.8 + rnd() * 1.6;
    x.beginPath(); x.moveTo(H + Math.cos(a) * r, H + Math.sin(a) * r);
    while (r > H * (o.irisR + 0.06 + rnd() * 0.12)) { a += (rnd() - 0.5) * 0.18; r -= 9; x.lineTo(H + Math.cos(a) * r, H + Math.sin(a) * r); }
    x.stroke();
  }
  const R = H * o.irisR;
  g = x.createRadialGradient(H, H, R * 0.1, H, H, R);
  g.addColorStop(0, o.irisInner); g.addColorStop(0.45, o.irisInner); g.addColorStop(0.85, o.iris); g.addColorStop(1, '#0c0705');
  x.fillStyle = g; x.beginPath(); x.arc(H, H, R, 0, 7); x.fill();
  for (let i = 0; i < 150; i++) {
    const a = rnd() * 6.28, r0 = R * (0.3 + rnd() * 0.2), r1 = R * (0.65 + rnd() * 0.27);
    x.strokeStyle = rnd() > 0.5 ? 'rgba(255,240,190,0.16)' : 'rgba(10,5,0,0.2)';
    x.lineWidth = 1 + rnd() * 2;
    x.beginPath(); x.moveTo(H + Math.cos(a) * r0, H + Math.sin(a) * r0); x.lineTo(H + Math.cos(a) * r1, H + Math.sin(a) * r1); x.stroke();
  }
  x.fillStyle = '#050304'; x.beginPath();
  if (o.pupil === 'slit') x.ellipse(H, H, R * o.pupilR * 0.34, R * 0.82, 0, 0, 7);
  else x.arc(H, H, R * o.pupilR, 0, 7);
  x.fill();
  if (o.sparkle) {
    x.fillStyle = 'rgba(255,255,255,0.96)';
    x.beginPath(); x.ellipse(H - R * 0.34, H - R * 0.42, R * 0.25, R * 0.3, -0.5, 0, 7); x.fill();
    x.beginPath(); x.arc(H + R * 0.4, H + R * 0.42, R * 0.12, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Normal map repetible a partir de una función de altura periódica en 0..1. */
export function detailNormalMap(height: (u: number, v: number) => number, strength: number, S = 256): THREE.CanvasTexture {
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] = height(x / S, y / S);
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d')!;
  const im = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = (h[y * S + ((x + 1) % S)] - h[y * S + ((x + S - 1) % S)]) * strength;
      const dy = (h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x]) * strength;
      const l = Math.hypot(dx, dy, 1), o = (y * S + x) * 4;
      im.data[o] = (-dx / l) * 127 + 128;
      im.data[o + 1] = (dy / l) * 127 + 128;
      im.data[o + 2] = (1 / l) * 127 + 128;
      im.data[o + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Celdas periódicas (poros, escamas, cuero): devuelve [borde 0..1, id]. */
export function tiledCells(u: number, v: number, n: number, jitter = 0.8): [number, number] {
  const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y);
  let f1 = 9, f2 = 9, id = 0;
  const m = (a: number) => ((a % n) + n) % n;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const h = hash3(m(xi + i), m(yi + j), n), h2 = hash3(m(yi + j), m(xi + i), n + 7);
      const dx = xi + i + 0.5 + (h - 0.5) * jitter - x, dy = yi + j + 0.5 + (h2 - 0.5) * jitter - y;
      const d = dx * dx + dy * dy;
      if (d < f1) { f2 = f1; f1 = d; id = h; } else if (d < f2) f2 = d;
    }
  return [clamp01(Math.sqrt(f2) - Math.sqrt(f1)), id];
}
