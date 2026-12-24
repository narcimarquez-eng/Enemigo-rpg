import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { bakeSurface } from './bakeSurface';
import { SCULPT_OF } from './sculptCore';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

/** Versiones ligeras de las esculturas para usarlas dentro de un juego. */
export type GameLevel = 'alto' | 'medio' | 'movil';
export interface GameLevelSpec { label: string; use: string; tris: number; eye: number; skin: number; suffix: string }
export const GAME_LEVELS: Record<GameLevel, GameLevelSpec> = {
  alto: { label: 'Alto', use: 'PC y consola, protagonistas y jefes', tris: 20000, eye: 256, skin: 2048, suffix: 'LOD0' },
  medio: { label: 'Medio', use: 'Uso general, varios enemigos en pantalla', tris: 10000, eye: 128, skin: 1024, suffix: 'LOD1' },
  movil: { label: 'Móvil', use: 'Teléfonos, grupos grandes o enemigos lejanos', tris: 3000, eye: 64, skin: 512, suffix: 'LOD2' },
};

export interface GameSource {
  name: string;
  /** Modelo recién construido y en reposo. */
  root: THREE.Object3D;
  /** Mallas que entran en el paquete: con piel, o rígidas colgadas de un hueso. */
  meshes: THREE.Mesh[];
  bones: THREE.Object3D[];
  boneInverses: THREE.Matrix4[];
  clips: THREE.AnimationClip[];
  /** Guarda poros, arrugas y escamas de la piel en texturas de color y relieve. */
  bake?: boolean;
  /** Centro de la cabeza: recibe más resolución. */
  focus?: THREE.Vector3;
}
export interface GamePack { scene: THREE.Group; clips: THREE.AnimationClip[]; triangles: number; vertices: number; draws: number; dispose: () => void }

type Std = THREE.MeshStandardMaterial;
interface Batch { mat: Std; p: number[]; n: number[]; c: number[]; u: number[]; si: number[]; sw: number[]; ix: number[]; rough: number; body: THREE.BufferGeometry | null; skin: number[]; cover: number[] }

const isEye = (m: Std) => !!m.map && !m.vertexColors;
const batchKey = (m: Std) => (isEye(m) ? 'ojos' : m.transparent ? 'transparente' : m.emissiveIntensity > 0 && m.emissive?.getHex() ? 'brillo' : m.metalness > 0.5 ? 'metal' : 'cuerpo');

/** Junta las mallas por material para que el enemigo se pinte en tres o cuatro llamadas. */
function collect(src: GameSource): Map<string, Batch> {
  const out = new Map<string, Batch>(), rootInv = src.root.matrixWorld.clone().invert();
  const v = new THREE.Vector3(), white = new THREE.Color(1, 1, 1);
  for (const mesh of src.meshes) {
    const mat = mesh.material as Std, key = batchKey(mat), g = mesh.geometry;
    let b = out.get(key);
    if (!b) out.set(key, (b = { mat, p: [], n: [], c: [], u: [], si: [], sw: [], ix: [], rough: 0, body: null, skin: [], cover: [] }));
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv');
    const col = mat.vertexColors ? g.getAttribute('color') : undefined, tint = isEye(mat) ? white : mat.color ?? white;
    const skinned = (mesh as THREE.SkinnedMesh).isSkinnedMesh, SI = g.getAttribute('skinIndex'), SW = g.getAttribute('skinWeight');
    let at = -1, m: THREE.Matrix4 | null = null, flip = false;
    if (!skinned) {
      for (let o: THREE.Object3D | null = mesh; o && at < 0; o = o.parent) at = src.bones.indexOf(o);
      if (at < 0) continue;
      // De la pose de reposo a la de esculpir, donde vive el resto de la piel
      m = src.boneInverses[at].clone().invert().multiply(src.bones[at].matrixWorld.clone().invert()).multiply(mesh.matrixWorld);
      if (!Number.isFinite(m.determinant())) m = rootInv.clone().multiply(mesh.matrixWorld);
      flip = m.determinant() < 0;
    }
    const isSkin = !!src.bake && SCULPT_OF.has(g);
    if (isSkin) b.body = g;
    const over = !src.bake ? 0 : /_Soft$/.test(mesh.name) ? 1 : /_Metal$/.test(mesh.name) ? 2 : 0;
    const nm = m && new THREE.Matrix3().getNormalMatrix(m), base = b.p.length / 3;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); if (m) v.applyMatrix4(m); b.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i); if (nm) v.applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z);
      b.skin.push(isSkin ? 1 : 0); b.cover.push(over);
      b.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      b.c.push(tint.r * (col ? col.getX(i) : 1), tint.g * (col ? col.getY(i) : 1), tint.b * (col ? col.getZ(i) : 1));
      for (let k = 0; k < 4; k++) { b.si.push(skinned ? SI.getComponent(i, k) : k ? 0 : at); b.sw.push(skinned ? SW.getComponent(i, k) : k ? 0 : 1); }
    }
    const I = g.getIndex(), n = I ? I.count : P.count, id = (i: number) => base + (I ? I.getX(i) : i);
    for (let i = 0; i < n; i += 3) b.ix.push(id(i), id(i + (flip ? 2 : 1)), id(i + (flip ? 1 : 2)));
    b.rough += (n / 3) * (mat.roughness ?? 0.6);
  }
  return out;
}

/** Une los vértices repetidos en las costuras; sin esto la malla no se puede simplificar bien. */
function weld(b: Batch, uv: boolean) {
  const seen = new Map<string, number>(), map = new Uint32Array(b.p.length / 3), keep: number[] = [];
  for (let i = 0; i < map.length; i++) {
    const q = (a: number[], s: number, n: number, k: number) => { let r = ''; for (let j = 0; j < n; j++) r += Math.round(a[i * s + j] * k) + ','; return r; };
    const key = q(b.p, 3, 3, 2e4) + q(b.n, 3, 3, 12) + q(b.c, 3, 3, 60) + (uv ? q(b.u, 2, 2, 2e3) : '') + b.si[i * 4] + ',' + b.skin[i] + b.cover[i];
    let at = seen.get(key);
    if (at === undefined) { seen.set(key, (at = keep.length)); keep.push(i); }
    map[i] = at;
  }
  const take = (a: number[], s: number) => { const r = new Float32Array(keep.length * s); keep.forEach((i, j) => { for (let k = 0; k < s; k++) r[j * s + k] = a[i * s + k]; }); return r; };
  const ix: number[] = [];
  for (let i = 0; i < b.ix.length; i += 3) { const x = map[b.ix[i]], y = map[b.ix[i + 1]], z = map[b.ix[i + 2]]; if (x !== y && y !== z && z !== x) ix.push(x, y, z); }
  return { p: take(b.p, 3), n: take(b.n, 3), c: take(b.c, 3), u: take(b.u, 2), si: take(b.si, 4), sw: take(b.sw, 4), skin: take(b.skin, 1), cover: take(b.cover, 1), dye: new Float32Array(keep.length), ix: new Uint32Array(ix) };
}
export type Welded = Omit<ReturnType<typeof weld>, 'ix'> & { ix: Uint32Array };

function simplify(w: Welded, tris: number, uv: boolean, shape = false, border = false) {
  const target = Math.min(w.ix.length, Math.max(12, Math.round(tris)) * 3);
  if (target >= w.ix.length) return w.ix;
  const n = w.p.length / 3, S = uv ? 5 : 6, at = new Float32Array(n * S);
  for (let i = 0; i < n; i++) {
    at.set(w.n.subarray(i * 3, i * 3 + 3), i * S);
    if (uv) at.set(w.u.subarray(i * 2, i * 2 + 2), i * S + 3); else at.set(w.c.subarray(i * 3, i * 3 + 3), i * S + 3);
  }
  const weights = uv ? [0.3, 0.3, 0.3, 1, 1] : shape ? [0.3, 0.3, 0.3, 0.12, 0.12, 0.12] : [0.22, 0.22, 0.22, 0.9, 0.9, 0.9]; // con textura, el color ya no pide triángulos
  let ix = MeshoptSimplifier.simplifyWithAttributes(w.ix, w.p, 3, at, S, weights, null, target, 1, border ? ['LockBorder'] : [])[0];
  // Las costuras pueden atascar la primera pasada: la segunda se permite cruzarlas y soltar piezas sueltas
  if (!border && ix.length > target * 1.12) ix = MeshoptSimplifier.simplifyWithAttributes(ix, w.p, 3, at, S, weights, null, target, 1, ['Prune', 'Permissive'])[0];
  return ix;
}

/** Hunde un poco la piel que queda bajo la ropa o la armadura, para que no asome al perder triángulos. */
function tuckSkin(parts: Array<{ w: Welded; solid: Uint32Array }>, focus?: THREE.Vector3) {
  const cell = 0.06, grid = new Map<string, number[]>(), key = (x: number, y: number, z: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (const { w, solid } of parts) for (const i of new Set(solid)) if (w.cover[i]) { const k = key(w.p[i * 3], w.p[i * 3 + 1], w.p[i * 3 + 2]), l = grid.get(k); if (l) l.push(w.p[i * 3], w.p[i * 3 + 1], w.p[i * 3 + 2]); else grid.set(k, [w.p[i * 3], w.p[i * 3 + 1], w.p[i * 3 + 2]]); }
  if (!grid.size) return;
  for (const { w, solid } of parts) for (const i of new Set(solid)) {
    if (!w.skin[i]) continue;
    const [x, y, z] = [w.p[i * 3], w.p[i * 3 + 1], w.p[i * 3 + 2]], [nx, ny, nz] = [w.n[i * 3], w.n[i * 3 + 1], w.n[i * 3 + 2]];
    if (focus && Math.hypot(x - focus.x, y - focus.y, z - focus.z) < 0.26) continue;
    let under = 0;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) {
      const l = grid.get(key(x + a * cell, y + b * cell, z + c * cell)); if (!l) continue;
      for (let k = 0; k < l.length; k += 3) { const dx = l[k] - x, dy = l[k + 1] - y, dz = l[k + 2] - z, up = dx * nx + dy * ny + dz * nz; if (up > 0.002 && up < 0.075 && dx * dx + dy * dy + dz * dz < 0.0042 + up * up) under++; }
    }
    if (under > 2) for (let k = 0; k < 3; k++) w.p[i * 3 + k] -= w.n[i * 3 + k] * 0.016;
  }
}

/** La cabeza se reduce aparte y con más triángulos: es donde se mira. El borde común queda intacto. */
function simplifySkin(w: Welded, ix: number[], tris: number, focus?: THREE.Vector3): Uint32Array<ArrayBuffer> {
  if (!focus) return new Uint32Array(simplify({ ...w, ix: Uint32Array.from(ix) }, tris, false, true));
  const head: number[] = [], rest: number[] = [], p = new THREE.Vector3();
  for (let i = 0; i < ix.length; i += 3) (p.fromArray(w.p, ix[i] * 3).distanceTo(focus) < 0.3 ? head : rest).push(ix[i], ix[i + 1], ix[i + 2]);
  if (head.length < 900 || !rest.length) return new Uint32Array(simplify({ ...w, ix: Uint32Array.from(ix) }, tris, false, true));
  const a = simplify({ ...w, ix: Uint32Array.from(head) }, tris * 0.4, false, true, true), b = simplify({ ...w, ix: Uint32Array.from(rest) }, tris - a.length / 3, false, true, true);
  const out = new Uint32Array(a.length + b.length); out.set(a); out.set(b, a.length);
  return out;
}

/**
 * El pelaje son miles de mechones iguales: simplificarlos como superficie los borra a parches. Se
 * queda con una muestra repartida y la engorda para que cubra lo mismo. Devuelve el resto de la malla aparte.
 */
function thinFur(w: Welded, budget: number, each: number, baked = false): { solid: Uint32Array; fur: Uint32Array } {
  const n = w.p.length / 3, up = new Int32Array(n), spot = new Map<string, number>();
  const root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map((c) => Math.round(w.p[i * 3 + c] * 2e4)).join(); const o = spot.get(k); up[i] = o ?? i; if (o === undefined) spot.set(k, i); }
  for (let i = 0; i < w.ix.length; i += 3) { const a = root(w.ix[i]); up[root(w.ix[i + 1])] = a; up[root(w.ix[i + 2])] = a; }
  const pieces = new Map<number, number[]>();
  for (let i = 0; i < w.ix.length; i += 3) { const a = root(w.ix[i]); let l = pieces.get(a); if (!l) pieces.set(a, (l = [])); l.push(i); }
  const kinds = new Map<number, number[][]>();
  for (const l of pieces.values()) { const k = kinds.get(l.length); if (k) k.push(l); else kinds.set(l.length, [l]); }
  let tufts = [...kinds].filter(([t, l]) => t < 260 && l.length >= 150).flatMap(([, l]) => l), isTuft = new Set(tufts);
  const tri = (l: number[][]) => Uint32Array.from(l.flatMap((t) => t.flatMap((i) => [w.ix[i], w.ix[i + 1], w.ix[i + 2]])));
  const solid = tri([...pieces.values()].filter((l) => !isTuft.has(l)));
  if (!tufts.length) return { solid, fur: new Uint32Array() };
  const all = tufts;
  if (baked) {
    // Con textura, el pelo corto ya va dibujado en la piel: las piezas se guardan para melenas, plumas y barbas
    const long = tufts.filter((l) => { let d = 0; for (const i of l) for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) d = Math.max(d, Math.abs(w.p[w.ix[i + k] * 3 + j] - w.p[w.ix[l[0]] * 3 + j])); return d > 0.105; });
    if (tufts.length > (budget / each) * 1.6) tufts = long;
  }
  const count = Math.min(tufts.length, Math.max(1, Math.floor(budget / each))), fat = Math.min(2.2, Math.sqrt(tufts.length / count)), pick: number[][] = [];
  for (let i = 0; i < count; i++) pick.push(tufts[Math.floor(((i + 0.5) / count) * tufts.length)]);
  const c = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), at = (v: THREE.Vector3, i: number) => v.fromArray(w.p, i * 3);
  if (fat > 1.02) for (const l of pick) {
    const ids = [...new Set(l.flatMap((i) => [w.ix[i], w.ix[i + 1], w.ix[i + 2]]))];
    c.set(0, 0, 0); for (const i of ids) c.add(at(q, i)); c.divideScalar(ids.length);
    const far = (from: THREE.Vector3, to: THREE.Vector3) => { let d = -1; for (const i of ids) { const e = at(q, i).distanceToSquared(from); if (e > d) { d = e; to.copy(q); } } };
    far(c, a); far(a, b); b.sub(a).normalize(); // eje del mechón
    for (const i of ids) { at(q, i).sub(a); const t = q.dot(b); q.addScaledVector(b, -t).multiplyScalar(fat).addScaledVector(b, t).add(a); q.toArray(w.p, i * 3); }
  }
  blendFur(w, baked ? 0.6 : 0, [...pieces.values()].reduce((x, y) => (y.length > x.length ? y : x)), all);
  return { solid, fur: tri(pick) };
}

/** El cuerpo toma el color del pelo que lo cubría, y cada mechón la luz del cuerpo que tiene debajo. */
function blendFur(w: Welded, blend: number, body: number[], tufts: number[][]) {
  const cell = 0.075, grid = new Map<string, Float64Array>(), key = (i: number, dx = 0, dy = 0, dz = 0) => `${Math.floor(w.p[i * 3] / cell) + dx},${Math.floor(w.p[i * 3 + 1] / cell) + dy},${Math.floor(w.p[i * 3 + 2] / cell) + dz}`;
  const verts = (l: number[]) => new Set(l.flatMap((i) => [w.ix[i], w.ix[i + 1], w.ix[i + 2]]));
  const add = (i: number, at: number, v: ArrayLike<number>) => { const k = key(i); let g = grid.get(k); if (!g) grid.set(k, (g = new Float64Array(8))); for (let c = 0; c < 3; c++) g[at + c] += v[c]; g[at + 3]++; };
  const near = (i: number, at: number) => { const r = [0, 0, 0, 0]; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const g = grid.get(key(i, x, y, z)); if (g) for (let c = 0; c < 4; c++) r[c] += g[at + c]; } return r; };
  const skin = verts(body);
  for (const i of skin) add(i, 4, w.n.subarray(i * 3, i * 3 + 3));
  const tuft = tufts.map((l) => { const ids = [...verts(l)], m = [0, 0, 0]; for (const i of ids) for (let c = 0; c < 3; c++) m[c] += w.c[i * 3 + c] / ids.length; for (const i of ids) add(i, 0, m); return { ids, m }; });
  for (const i of skin) { const g = near(i, 0), k = 0.85 * THREE.MathUtils.smoothstep(g[3], 12, 70); w.dye[i] = k; if (k > 0) for (let c = 0; c < 3; c++) w.c[i * 3 + c] += (g[c] / g[3] - w.c[i * 3 + c]) * k; }
  const n = new THREE.Vector3();
  for (const { ids, m } of tuft) {
   if (blend) { const l = near(ids[0], 0); if (l[3]) for (let c = 0; c < 3; c++) m[c] += (l[c] / l[3] - m[c]) * blend; } // ningún mechón desentona del pelaje
   const lum = ids.map((i) => w.c[i * 3] + w.c[i * 3 + 1] + w.c[i * 3 + 2]), box = new THREE.Box3().setFromPoints(ids.map((i) => new THREE.Vector3().fromArray(w.p, i * 3)));
   const even = Math.max(...lum) - Math.min(...lum) > 0.9 && box.getSize(n).length() > 0.26 ? 0.1 : 0.7; // las púas largas a rayas conservan sus rayas
   for (const i of ids) {
    for (let c = 0; c < 3; c++) w.c[i * 3 + c] += (m[c] - w.c[i * 3 + c]) * even;
    const g = near(i, 4); if (!g[3]) continue;
    n.set(g[0], g[1], g[2]).normalize().multiplyScalar(2.2); n.x += w.n[i * 3]; n.y += w.n[i * 3 + 1]; n.z += w.n[i * 3 + 2]; n.normalize().toArray(w.n, i * 3);
   }
  }
}

/** Pone cada cara mirando hacia donde apunta su luz, para que ningún mechón se vea por el revés. */
function faceOut(w: Welded, ix: Uint32Array) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < ix.length; i += 3) {
    a.fromArray(w.p, ix[i] * 3); b.fromArray(w.p, ix[i + 1] * 3).sub(a); c.fromArray(w.p, ix[i + 2] * 3).sub(a); b.cross(c);
    n.set(0, 0, 0); for (let k = 0; k < 3; k++) n.add(a.fromArray(w.n, ix[i + k] * 3));
    if (b.dot(n) < 0) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  }
  return ix;
}

/** Se queda solo con los vértices usados, en formatos compactos que cualquier motor entiende. */
function geometry(w: Welded, ix: Uint32Array, uv: boolean, boneAt: (old: number) => number): THREE.BufferGeometry {
  const map = new Map<number, number>(), keep: number[] = [];
  const idx = Array.from(ix, (i) => { let j = map.get(i); if (j === undefined) { map.set(i, (j = keep.length)); keep.push(i); } return j; });
  const n = keep.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), J = new Uint8Array(n * 4), W = new Float32Array(n * 4), U = new Float32Array(n * 2), Cc = new Uint16Array(n * 4);
  keep.forEach((o, j) => {
    P.set(w.p.subarray(o * 3, o * 3 + 3), j * 3); N.set(w.n.subarray(o * 3, o * 3 + 3), j * 3); U.set(w.u.subarray(o * 2, o * 2 + 2), j * 2);
    for (let k = 0; k < 3; k++) Cc[j * 4 + k] = Math.round(THREE.MathUtils.clamp(w.c[o * 3 + k], 0, 1) * 65535);
    Cc[j * 4 + 3] = 65535;
    // Pesos en bytes que suman exactamente 255
    const s = w.sw[o * 4] + w.sw[o * 4 + 1] + w.sw[o * 4 + 2] + w.sw[o * 4 + 3] || 1;
    let left = 255, top = 0;
    for (let k = 0; k < 4; k++) { const q = Math.round((w.sw[o * 4 + k] / s) * 255); W[j * 4 + k] = q; left -= q; if (q > W[j * 4 + top]) top = k; }
    W[j * 4 + top] += left;
    for (let k = 0; k < 4; k++) J[j * 4 + k] = W[j * 4 + k] > 0 ? boneAt(w.si[o * 4 + k]) : 0;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); else g.setAttribute('color', new THREE.BufferAttribute(Cc, 4, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(W), 4, true));
  g.setIndex(new THREE.BufferAttribute(n < 65535 ? new Uint16Array(idx) : new Uint32Array(idx), 1));
  return g;
}

function smallTexture(t: THREE.Texture, size: number): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high';
  x.drawImage(t.image as CanvasImageSource, 0, 0, size, size);
  const r = new THREE.CanvasTexture(c); r.colorSpace = THREE.SRGBColorSpace; r.wrapS = t.wrapS; r.wrapT = t.wrapT; r.flipY = t.flipY;
  r.userData.mimeType = 'image/jpeg';
  return r;
}

/** Quita pistas que no se mueven y claves que una interpolación lineal ya da. */
function slimClip(clip: THREE.AnimationClip, scene: THREE.Object3D): THREE.AnimationClip {
  const tracks: THREE.KeyframeTrack[] = [];
  for (const t of clip.tracks) {
    const dot = t.name.lastIndexOf('.'), node = scene.getObjectByName(t.name.slice(0, dot)), prop = t.name.slice(dot + 1);
    if (!node || !['position', 'quaternion', 'scale'].includes(prop)) continue;
    const S = t.getValueSize(), V = t.values, T = t.times, rest = (node as unknown as Record<string, { toArray(): number[] }>)[prop].toArray(), eps = prop === 'quaternion' ? 8e-4 : 6e-4;
    if (Array.from(V).every((x, i) => Math.abs(x - rest[i % S]) < eps)) continue;
    const ks = [0]; let from = 0;
    for (let i = 2; i < T.length; i++) {
      let ok = true;
      for (let j = from + 1; ok && j < i; j++) { const u = (T[j] - T[from]) / (T[i] - T[from]); for (let k = 0; ok && k < S; k++) ok = Math.abs(V[from * S + k] + (V[i * S + k] - V[from * S + k]) * u - V[j * S + k]) < eps; }
      if (!ok) { ks.push(i - 1); from = i - 1; }
    }
    if (T.length > 1) ks.push(T.length - 1);
    const Track = t.constructor as new (n: string, a: Float32Array, b: Float32Array) => THREE.KeyframeTrack;
    tracks.push(new Track(t.name, Float32Array.from(ks, (k) => T[k]), Float32Array.from(ks.flatMap((k) => Array.from(V.slice(k * S, k * S + S))))));
  }
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

export async function packForGame(src: GameSource, level: GameLevel): Promise<GamePack> {
  await MeshoptSimplifier.ready;
  const spec = GAME_LEVELS[level];
  src.root.updateMatrixWorld(true);
  const batches = [...collect(src)].map(([key, b]) => ({ key, b, uv: key === 'ojos', w: weld(b, key === 'ojos') }));

  // Los ojos tienen su cupo: es donde mira el jugador
  const eyeTris = Math.round(spec.tris * 0.05), rest = batches.filter((x) => !x.uv), total = rest.reduce((a, x) => a + Math.pow(x.w.ix.length, 0.75), 0);
  const parts = batches.map((x) => {
    const share = x.uv ? 0 : ((spec.tris - eyeTris) * Math.pow(x.w.ix.length, 0.75)) / total;
    return { ...x, share, ...(x.uv ? { solid: new Uint32Array(), fur: new Uint32Array() } : thinFur(x.w, share * 0.55, level === 'alto' ? 6 : 4, !!src.bake)) };
  });
  if (src.bake) tuckSkin(parts, src.focus);
  const cut = parts.map(({ solid, fur, share, ...x }) => {
    if (x.uv) return { ...x, ix: simplify(x.w, eyeTris, true), skin: new Uint32Array(), tufts: new Uint32Array() };
    const hair = fur.length ? faceOut(x.w, simplify({ ...x.w, ix: fur }, share * 0.55, false)) : fur, room = share - hair.length / 3;
    let skin = new Uint32Array(), other = solid, tufts = new Uint32Array();
    if (x.b.body) {
      // La piel va aparte, con sus texturas; el resto sigue pintado por vértice
      const mine: number[] = [], rest2: number[] = [];
      for (let i = 0; i < solid.length; i += 3) (x.w.skin[solid[i]] ? mine : rest2).push(solid[i], solid[i + 1], solid[i + 2]);
      const a = Math.pow(mine.length, 0.75), b = Math.pow(rest2.length, 0.75), forSkin = Math.max(room * 0.4, (room * a) / (a + b));
      skin = simplifySkin(x.w, mine, forSkin, src.focus); other = Uint32Array.from(rest2);
    }
    const base = simplify({ ...x.w, ix: other }, room - skin.length / 3, false);
    if (x.b.body) { tufts = Uint32Array.from(hair); return { ...x, ix: base, skin, tufts }; } // el pelo va aparte: sus caras traseras no se pintan
    const ix = new Uint32Array(base.length + hair.length);
    ix.set(base); ix.set(hair, base.length);
    return { ...x, ix, skin, tufts };
  }).filter((x) => x.ix.length || x.skin.length || x.tufts.length);

  // Esqueleto: solo los huesos que mueven algo, y los nodos que los sostienen
  const used = new Set<number>();
  for (const x of cut) for (const i of [...x.ix, ...x.skin, ...x.tufts]) for (let k = 0; k < 4; k++) if (x.w.sw[i * 4 + k] > 0) used.add(x.w.si[i * 4 + k]);
  const order = [...used].sort((a, b) => a - b), clones = new Map<THREE.Object3D, THREE.Object3D>();
  const wanted = new Set(order.map((i) => src.bones[i]));
  const copy = (o: THREE.Object3D): THREE.Object3D | null => {
    const kids = o.children.map(copy).filter((c): c is THREE.Object3D => !!c);
    if (!kids.length && !wanted.has(o)) return null;
    const c = o === src.root ? new THREE.Group() : new THREE.Bone();
    c.name = o.name; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale);
    if (kids.length) c.add(...kids);
    clones.set(o, c);
    return c;
  };
  const scene = copy(src.root) as THREE.Group;
  scene.name = src.name;
  scene.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(order.map((i) => clones.get(src.bones[i]) as THREE.Bone), order.map((i) => src.boneInverses[i].clone()));

  const trash: Array<{ dispose(): void }> = [skeleton];
  let triangles = 0, vertices = 0, draws = 0;
  const add = (g: THREE.BufferGeometry, mat: THREE.MeshStandardMaterial, name: string) => {
    const mesh = new THREE.SkinnedMesh(g, mat);
    mat.name = mesh.name = `${src.name}_${name}`;
    mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(skeleton, new THREE.Matrix4());
    trash.push(g, mat); for (const t of [mat.map, mat.normalMap]) if (t) trash.push(t);
    triangles += g.getIndex()!.count / 3; vertices += g.getAttribute('position').count; draws++;
  };
  for (const { key, b, w, ix: all, uv, skin, tufts } of cut) {
    let ix: Uint32Array = all;
    if (skin.length) {
      const baked = await bakeSurface(w, skin, SCULPT_OF.get(b.body!)!, spec.skin, src.focus);
      add(geometry(baked, baked.ix, true, (i) => order.indexOf(i)), new THREE.MeshStandardMaterial({ map: baked.map, normalMap: baked.normalMap, normalScale: new THREE.Vector2(1, -1), roughness: b.mat.roughness, metalness: 0 }), 'piel');
    }
    if (tufts.length) add(geometry(w, tufts, false, (i) => order.indexOf(i)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), 'pelo');
    if (skin.length || tufts.length) {
      // Tela y cuero son mates; hueso, dientes y lengua, no
      const cloth: number[] = [], rest: number[] = [];
      for (let i = 0; i < ix.length; i += 3) (w.cover[ix[i]] === 1 ? cloth : rest).push(ix[i], ix[i + 1], ix[i + 2]);
      if (cloth.length > 90) { add(geometry(w, Uint32Array.from(cloth), false, (i) => order.indexOf(i)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide }), 'tela'); ix = Uint32Array.from(rest); }
    }
    if (!ix.length) continue;
    const m = b.mat, g = geometry(w, ix, uv, (i) => order.indexOf(i));
    const mat = new THREE.MeshStandardMaterial({ name: `${src.name}_${key}`, vertexColors: !uv, roughness: b.rough / (b.ix.length / 3), metalness: key === 'metal' ? m.metalness : 0, side: uv ? THREE.FrontSide : THREE.DoubleSide });
    if (uv) mat.map = smallTexture(m.map!, spec.eye);
    if (key === 'brillo' || (uv && m.emissiveMap)) { mat.emissive.copy(m.emissive).multiplyScalar(Math.min(1, m.emissiveIntensity)); if (uv) mat.emissiveMap = mat.map; }
    if (key === 'transparente') { mat.transparent = true; mat.opacity = m.opacity; mat.depthWrite = m.depthWrite; mat.emissive.copy(m.emissive).multiplyScalar(Math.min(1, m.emissiveIntensity)); }
    add(g, mat, key);
  }
  return { scene, clips: src.clips.map((c) => slimClip(c, scene)), triangles, vertices, draws, dispose: () => trash.forEach((t) => t.dispose()) };
}

export async function gamePackToGLB(pack: GamePack): Promise<ArrayBuffer> {
  return (await new GLTFExporter().parseAsync(pack.scene, { binary: true, trs: true, animations: pack.clips })) as ArrayBuffer;
}
