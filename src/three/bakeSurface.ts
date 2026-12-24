import * as THREE from 'three';
import type { Welded } from './gamePack';
import { type SculptedBody, noise3 } from './sculptCore';

/**
 * Hornea la piel esculpida en dos texturas (color y relieve) sobre una malla ligera: despliega la malla
 * en retales, los empaqueta en un cuadrado y pregunta a la escultura original por cada píxel.
 */
interface Chart { tris: number[]; uv: Map<number, [number, number]>; w: number; h: number; x: number; y: number; k: number }
export type Baked = Welded & { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture; };

const PAD = 3;

/** Retales de caras vecinas que miran más o menos al mismo sitio. */
function unwrap(w: Welded, ix: Uint32Array, focus?: THREE.Vector3): Chart[] {
  const T = ix.length / 3, P = w.p, at = (i: number, o = new THREE.Vector3()) => o.fromArray(P, i * 3);
  const normal: THREE.Vector3[] = [], area = new Float32Array(T), edges = new Map<string, number[]>(), ids = new Map<string, number>();
  const point = (i: number) => { const k = `${P[i * 3]},${P[i * 3 + 1]},${P[i * 3 + 2]}`; let j = ids.get(k); if (j === undefined) ids.set(k, (j = ids.size)); return j; };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), links: number[][] = Array.from({ length: T }, () => []);
  for (let t = 0; t < T; t++) {
    at(ix[t * 3], a); at(ix[t * 3 + 1], b).sub(a); at(ix[t * 3 + 2], c).sub(a);
    const n = new THREE.Vector3().crossVectors(b, c); area[t] = n.length() / 2; normal.push(n.normalize());
    const q = [0, 1, 2].map((k) => point(ix[t * 3 + k]));
    for (let k = 0; k < 3; k++) { const e = [q[k], q[(k + 1) % 3]].sort((x, y) => x - y).join(), l = edges.get(e); if (l) { for (const o of l) { links[o].push(t); links[t].push(o); } l.push(t); } else edges.set(e, [t]); }
  }
  const owner = new Int32Array(T).fill(-1), charts: Chart[] = [], order = Array.from({ length: T }, (_, i) => i).sort((x, y) => area[y] - area[x]);
  for (const seed of order) {
    if (owner[seed] >= 0) continue;
    const tris = [seed], sum = normal[seed].clone().multiplyScalar(area[seed]), dir = normal[seed].clone(); owner[seed] = charts.length;
    for (let i = 0; i < tris.length; i++) for (const o of links[tris[i]]) {
      if (owner[o] >= 0 || normal[o].dot(dir) < 0.55 || normal[o].dot(normal[seed]) < 0.3) continue;
      owner[o] = charts.length; tris.push(o); dir.copy(sum.addScaledVector(normal[o], area[o])).normalize();
    }
    // Se proyecta en su plano medio, girado para ocupar el menor rectángulo
    const X = new THREE.Vector3(Math.abs(dir.y) > 0.9 ? 1 : 0, Math.abs(dir.y) > 0.9 ? 0 : 1, 0).cross(dir).normalize(), Y = new THREE.Vector3().crossVectors(dir, X), verts = new Set(tris.flatMap((t) => [ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]]));
    let best: Chart | null = null;
    const mid = new THREE.Vector3(); for (const v of verts) mid.add(at(v, a)); mid.divideScalar(verts.size);
    const k = focus ? 1 + 0.9 * (1 - THREE.MathUtils.smoothstep(mid.distanceTo(focus), 0.2, 0.42)) : 1;
    for (let r = 0; r < 9; r++) {
      const s = Math.sin((r * Math.PI) / 18), q = Math.cos((r * Math.PI) / 18), uv = new Map<number, [number, number]>(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const v of verts) { at(v, a); const x = a.dot(X), y = a.dot(Y), u = x * q - y * s, o = x * s + y * q; uv.set(v, [u, o]); x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, o); y1 = Math.max(y1, o); }
      if (best && (x1 - x0) * (y1 - y0) >= best.w * best.h) continue;
      const turn = y1 - y0 > x1 - x0;
      for (const [v, [u, o]] of uv) uv.set(v, turn ? [o - y0, x1 - u] : [u - x0, o - y0]);
      best = { tris, uv, w: turn ? y1 - y0 : x1 - x0, h: turn ? x1 - x0 : y1 - y0, x: 0, y: 0, k };
    }
    charts.push(best!);
  }
  return charts;
}

/** Coloca los retales por perfil de alturas; devuelve si caben a esa escala (píxeles por metro). */
function pack(charts: Chart[], scale: number, S: number): boolean {
  const cell = 4, N = S / cell, sky = new Int32Array(N);
  for (const c of charts) {
    const w = Math.ceil((c.w * c.k * scale + PAD * 2) / cell), h = Math.ceil((c.h * c.k * scale + PAD * 2) / cell);
    let bx = -1, by = N + 1;
    for (let x = 0; x + w <= N; x++) { let y = 0; for (let i = x; i < x + w && y < by; i++) y = Math.max(y, sky[i]); if (y < by) { by = y; bx = x; } }
    if (bx < 0 || by + h > N) return false;
    sky.fill(by + h, bx, bx + w); c.x = bx * cell + PAD; c.y = by * cell + PAD;
  }
  return true;
}

const canvas = (S: number, data: Uint8ClampedArray<ArrayBuffer>, srgb: boolean) => {
  const c = document.createElement('canvas'); c.width = c.height = S;
  c.getContext('2d')!.putImageData(new ImageData(data, S, S), 0, 0);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.userData.mimeType = 'image/jpeg';
  return t;
};

export async function bakeSurface(w: Welded, ix: Uint32Array, body: SculptedBody, S: number, focus?: THREE.Vector3): Promise<Baked> {
  const charts = unwrap(w, ix, focus).sort((a, b) => b.h * b.k - a.h * a.k);
  let lo = 1, hi = S * 4;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (pack(charts, m, S)) lo = m; else hi = m; }
  if (!pack(charts, lo, S)) throw new Error('No cabe la piel en la textura.');

  // Vértices nuevos: uno por retal y vértice
  const from: number[] = [], U: number[] = [], out: number[] = [];
  const color = new Uint8ClampedArray(S * S * 4), relief = new Uint8ClampedArray(S * S * 4), done = new Uint8Array(S * S);
  const V = [0, 1, 2].map(() => new THREE.Vector3()), M = [0, 1, 2].map(() => new THREE.Vector3()), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  const N = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3(), tan = new THREE.Vector3(), bit = new THREE.Vector3(), mid = new THREE.Vector3(), c = new THREE.Color(), dye = new THREE.Color(), basis = new THREE.Matrix3();
  let clock = performance.now();
  for (const ch of charts) {
    const map = new Map<number, number>(), k = ch.k * lo;
    for (const t of ch.tris) {
      const v = [ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]], q = v.map((i) => { const [a, b] = ch.uv.get(i)!; return [ch.x + a * k, ch.y + b * k]; });
      v.forEach((i, j) => {
        let o = map.get(i); if (o === undefined) { map.set(i, (o = from.length)); from.push(i); U.push(q[j][0] / S, q[j][1] / S); }
        out.push(o); V[j].fromArray(w.p, i * 3); M[j].fromArray(w.n, i * 3);
      });
      const [A, B, C] = q, det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      if (Math.abs(det) < 1e-6) continue;
      e1.subVectors(V[1], V[0]); e2.subVectors(V[2], V[0]);
      mid.copy(V[0]).add(V[1]).add(V[2]).divideScalar(3);
      const probe = body.probe(mid.x, mid.y, mid.z, Math.max(...V.map((x) => x.distanceTo(mid)))), sg = Math.sign(det);
      const x0 = Math.floor(Math.min(A[0], B[0], C[0]) - 1.5), x1 = Math.ceil(Math.max(A[0], B[0], C[0]) + 1.5), y0 = Math.floor(Math.min(A[1], B[1], C[1]) - 1.5), y1 = Math.ceil(Math.max(A[1], B[1], C[1]) + 1.5), grow = 1.5 / Math.sqrt(Math.abs(det));
      for (let y = Math.max(0, y0); y < Math.min(S, y1); y++) for (let x = Math.max(0, x0); x < Math.min(S, x1); x++) {
        const o = y * S + x; if (done[o] === 2) continue;
        const px = x + 0.5 - A[0], py = y + 0.5 - A[1];
        let b = (px * (C[1] - A[1]) - (C[0] - A[0]) * py) / det, d = ((B[0] - A[0]) * py - px * (B[1] - A[1])) / det, a = 1 - b - d;
        const inside = a >= 0 && b >= 0 && d >= 0;
        if (!inside) { if (done[o] || Math.min(a, b, d) < -Math.max(grow, 0.05)) continue; a = Math.max(0, a); b = Math.max(0, b); d = Math.max(0, d); const s = a + b + d; a /= s; b /= s; d /= s; }
        p.set(0, 0, 0).addScaledVector(V[0], a).addScaledVector(V[1], b).addScaledVector(V[2], d);
        N.set(0, 0, 0).addScaledVector(M[0], a).addScaledVector(M[1], b).addScaledVector(M[2], d).normalize();
        const mix = (l: Float32Array, i: number, s = 1) => l[v[0] * s + i] * a + l[v[1] * s + i] * b + l[v[2] * s + i] * d;
        const ok = probe(p, n, c); dye.setRGB(mix(w.c, 0, 3), mix(w.c, 1, 3), mix(w.c, 2, 3));
        if (ok) { const h = mix(w.dye, 0); if (h > 0.01) { const lum = 0.75 + 0.5 * (noise3(p.x * 150, p.y * 24, p.z * 90) - 0.5) + 0.5 * Math.min(1, (c.r + c.g + c.b) / Math.max(0.03, dye.r + dye.g + dye.b)) * 0.5; c.lerp(dye.multiplyScalar(lum), h); } } else c.copy(dye);
        if (!ok || n.dot(N) < 0.1) n.copy(N);
        // Misma base tangente que calcula el visor a partir de las UV; el verde apunta hacia arriba en la imagen
        t1.crossVectors(e2, N); t2.crossVectors(N, e1);
        tan.copy(t1).multiplyScalar((B[0] - A[0]) * sg).addScaledVector(t2, (C[0] - A[0]) * sg);
        bit.copy(t1).multiplyScalar(-(B[1] - A[1]) * sg).addScaledVector(t2, -(C[1] - A[1]) * sg);
        const l = 1 / Math.sqrt(Math.max(tan.lengthSq(), bit.lengthSq(), 1e-12)); tan.multiplyScalar(l); bit.multiplyScalar(l);
        basis.set(tan.x, bit.x, N.x, tan.y, bit.y, N.y, tan.z, bit.z, N.z).invert(); n.applyMatrix3(basis).normalize(); if (!(n.z > 0.05)) n.set(0, 0, 1);
        c.r = Math.min(1, Math.max(0, c.r)); c.g = Math.min(1, Math.max(0, c.g)); c.b = Math.min(1, Math.max(0, c.b)); c.convertLinearToSRGB();
        color.set([c.r * 255, c.g * 255, c.b * 255, 255], o * 4); relief.set([n.x * 127.5 + 127.5, n.y * 127.5 + 127.5, n.z * 127.5 + 127.5, 255], o * 4);
        done[o] = inside ? 2 : 1;
      }
    }
    if (performance.now() - clock > 120) { await new Promise((r) => setTimeout(r)); clock = performance.now(); }
  }
  // Rellena alrededor de los retales para que no asome el fondo al alejarse
  let sum = [0, 0, 0], cnt = 0;
  for (let o = 0; o < S * S; o++) if (done[o]) { for (let i = 0; i < 3; i++) sum[i] += color[o * 4 + i]; cnt++; }
  sum = sum.map((x) => x / Math.max(1, cnt));
  let front: number[] = []; for (let o = 0; o < S * S; o++) if (done[o]) front.push(o);
  for (let pass = 0; pass < 8; pass++) { const next: number[] = []; for (const o of front) { const x = o % S; for (const q of [x ? o - 1 : -1, x < S - 1 ? o + 1 : -1, o - S, o + S]) if (q >= 0 && q < S * S && !done[q]) { done[q] = 1; color.copyWithin(q * 4, o * 4, o * 4 + 4); relief.copyWithin(q * 4, o * 4, o * 4 + 4); next.push(q); } } front = next; }
  for (let o = 0; o < S * S; o++) if (!done[o]) { color.set([sum[0], sum[1], sum[2], 255], o * 4); relief.set([128, 128, 255, 255], o * 4); }

  const take = (a: Float32Array, s: number) => { const r = new Float32Array(from.length * s); from.forEach((i, j) => { for (let q = 0; q < s; q++) r[j * s + q] = a[i * s + q]; }); return r; };
  return { p: take(w.p, 3), n: take(w.n, 3), c: take(w.c, 3), u: Float32Array.from(U), si: take(w.si, 4), sw: take(w.sw, 4), skin: take(w.skin, 1), dye: take(w.dye, 1), cover: take(w.cover, 1), ix: Uint32Array.from(out), map: canvas(S, color, true), normalMap: canvas(S, relief, false) };
}
