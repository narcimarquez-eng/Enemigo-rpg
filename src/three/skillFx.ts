import * as THREE from 'three';

/**
 * Efectos de habilidad especial.
 *
 * Una habilidad es una lista de capas (onda, chorro, púas, lluvia...) con su ventana de tiempo.
 * Todo depende solo del progreso `u` (0..1), así que se puede pausar, repetir o rebobinar.
 * Mirada del enemigo = +Z, suelo = y 0, unidades en metros.
 */

export type SkillPose = 'roar' | 'slam' | 'cast' | 'charge' | 'spin' | 'leap';
export type SolidShape = 'rock' | 'ice' | 'root' | 'bone' | 'leaf' | 'bubble' | 'gem' | 'feather';

export interface SkillLayer {
  k: 'ring' | 'disc' | 'jet' | 'burst' | 'rain' | 'spikes' | 'orbit' | 'vortex' | 'beam' | 'bolt' | 'dome' | 'wave';
  /** Ventana dentro de la habilidad. El impacto ocurre en u = HIT. */
  t: [number, number];
  c: string;
  c2?: string;
  n?: number;
  /** Alcance o radio final. */
  r?: number;
  /** Altura. */
  h?: number;
  /** Anchura, apertura o grosor. */
  w?: number;
  shape?: SolidShape;
  lay?: 'line' | 'circle' | 'fan';
  /** Dibujo del suelo en `disc`. */
  art?: 'rune' | 'pool' | 'crack';
}

export interface SkillSpec {
  name: string;
  desc: string;
  pose: SkillPose;
  seconds: number;
  layers: SkillLayer[];
}

/** Momento del impacto, común a la pose, los efectos y el daño. */
export const SKILL_HIT = 0.42;

const rnd = (i: number, s: number) => {
  const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const sat = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - (1 - sat(v)) ** 3;
const bell = (v: number, inn = 0.15, out = 0.35) => sat(v / inn) * sat((1 - v) / out);

type Step = (v: number) => void;

function solidGeometry(s: SolidShape): THREE.BufferGeometry {
  // Las que brotan del suelo tienen la base en y = 0 y altura 1
  if (s === 'ice') return new THREE.ConeGeometry(0.2, 1, 5).translate(0, 0.5, 0);
  if (s === 'bone') return new THREE.ConeGeometry(0.14, 1, 8, 4).translate(0, 0.5, 0);
  if (s === 'gem') return new THREE.OctahedronGeometry(0.5).scale(0.5, 1, 0.5).translate(0, 0.5, 0);
  if (s === 'rock') {
    const g = new THREE.IcosahedronGeometry(0.5, 1), p = g.getAttribute('position'); // canto irregular
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getX(i) * 90) + Math.round(p.getY(i) * 90) * 7 + Math.round(p.getZ(i) * 90) * 13, f = 0.72 + 0.5 * rnd(k, 3);
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 1.25, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    return g.translate(0, 0.35, 0);
  }
  if (s === 'bubble') return new THREE.SphereGeometry(0.5, 16, 12);
  if (s === 'leaf') return new THREE.OctahedronGeometry(0.5).scale(0.45, 1, 0.1);
  if (s === 'feather') return new THREE.ConeGeometry(0.16, 1.2, 4).scale(1, 1, 0.25).rotateX(Math.PI);
  const g = new THREE.ConeGeometry(0.17, 1, 7, 8).translate(0, 0.5, 0); // raíz retorcida
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) + Math.sin(y * 5) * 0.1 * y);
    p.setZ(i, p.getZ(i) + y * y * 0.25);
  }
  g.computeVertexNormals();
  return g;
}

/** Degradado de borde para ondas: radial (anillos planos) o vertical (cortinas). */
function fadeTexture(radial: boolean): THREE.DataTexture {
  const S = 128, d = new Uint8Array(S * S * 4).fill(255);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const q = radial ? sat((Math.hypot(x / (S - 1) - 0.5, y / (S - 1) - 0.5) * 2 - 0.72) / 0.28) : 1 - y / (S - 1);
      d[(y * S + x) * 4 + 3] = 255 * (radial ? q * q * sat((1 - q) * 9 + 0.35) : q * q * 0.7);
    }
  const t = new THREE.DataTexture(d, S, S);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function groundTexture(art: 'rune' | 'pool' | 'crack'): THREE.CanvasTexture {
  const S = 512, H = S / 2, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d')!;
  x.strokeStyle = x.fillStyle = '#fff';
  x.lineCap = 'round';
  if (art === 'rune') {
    const g = x.createRadialGradient(H, H, 30, H, H, H);
    g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    for (const [r, w] of [[0.94, 8], [0.84, 3], [0.5, 5]]) { x.lineWidth = w; x.beginPath(); x.arc(H, H, H * r, 0, 7); x.stroke(); }
    x.lineWidth = 4;
    for (let k = 0; k < 2; k++) {
      x.beginPath();
      for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI * 2 + k * Math.PI; x.lineTo(H + Math.cos(a) * H * 0.84, H + Math.sin(a) * H * 0.84); }
      x.stroke();
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      x.beginPath(); x.moveTo(H + Math.cos(a) * H * 0.86, H + Math.sin(a) * H * 0.86);
      x.lineTo(H + Math.cos(a + rnd(i, 1) * 0.12) * H * 0.92, H + Math.sin(a + rnd(i, 1) * 0.12) * H * 0.92); x.stroke();
    }
  } else if (art === 'pool') {
    const g = x.createRadialGradient(H, H, 0, H, H, H * 0.95);
    g.addColorStop(0, '#fff'); g.addColorStop(0.75, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,.95)');
    x.fillStyle = g; x.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2, r = H * (0.8 + 0.09 * Math.sin(a * 5) + 0.06 * Math.sin(a * 11 + 1));
      x.lineTo(H + Math.cos(a) * r, H + Math.sin(a) * r);
    }
    x.fill();
  } else {
    for (let i = 0; i < 15; i++) {
      let a = (i / 15) * Math.PI * 2 + rnd(i, 2) * 0.3, r = 12;
      const end = H * (0.6 + rnd(i, 3) * 0.36);
      x.beginPath(); x.moveTo(H, H);
      for (let k = 0; r < end; k++) { r += 22; a += (rnd(i * 9 + k, 4) - 0.5) * 0.4; x.lineWidth = 11 * (1 - r / H) + 2; x.lineTo(H + Math.cos(a) * r, H + Math.sin(a) * r); x.stroke(); x.beginPath(); x.moveTo(H + Math.cos(a) * r, H + Math.sin(a) * r); }
    }
  }
  return new THREE.CanvasTexture(c);
}

const VERT = `attribute float size; attribute vec4 tint; uniform float halfH; varying vec4 vT;
void main(){ vT=tint; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m;
gl_PointSize=size*projectionMatrix[1][1]*halfH/max(.1,-m.z); }`;
const FRAG = `varying vec4 vT; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard;
float a=pow(1.-d,1.7)*vT.a; gl_FragColor=vec4(vT.rgb*(1.+.35*(1.-d)),1.);
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*.75);
}`;

export class SkillFx {
  readonly group = new THREE.Group();
  private steps: Array<{ layer: SkillLayer; run: Step; obj: THREE.Object3D }> = [];
  private trash: Array<{ dispose: () => void }> = [];

  /** @param mouth punto del que salen chorros y rayos, en el espacio del enemigo */
  constructor(readonly spec: SkillSpec, private mouth: THREE.Vector3) {
    this.group.name = 'SkillFx';
    for (const layer of spec.layers) {
      const obj = new THREE.Group();
      this.group.add(obj);
      this.steps.push({ layer, run: this.build(layer, obj), obj });
    }
    this.update(-1);
  }

  update(u: number) {
    for (const { layer, run, obj } of this.steps) {
      const v = (u - layer.t[0]) / (layer.t[1] - layer.t[0]);
      obj.visible = v > 0 && v < 1;
      if (obj.visible) run(v);
    }
  }

  dispose() {
    this.group.removeFromParent();
    for (const t of this.trash) t.dispose();
    this.trash = [];
  }

  private keep<T extends { dispose: () => void }>(o: T): T { this.trash.push(o); return o; }

  private glow(c: string, map: THREE.Texture | null = null) {
    return this.keep(new THREE.MeshBasicMaterial({ color: c, map, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: map ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false }));
  }

  /** Nube de partículas suaves: `at(i)` escribe posición, tamaño, color y opacidad. */
  private cloud(n: number, parent: THREE.Object3D) {
    const g = this.keep(new THREE.BufferGeometry());
    const pos = new Float32Array(n * 3), size = new Float32Array(n), tint = new Float32Array(n * 4);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    g.setAttribute('tint', new THREE.BufferAttribute(tint, 4));
    const m = this.keep(new THREE.ShaderMaterial({ uniforms: { halfH: { value: 400 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, premultipliedAlpha: true }));
    const pts = new THREE.Points(g, m), view = new THREE.Vector4();
    pts.onBeforeRender = (gl) => { m.uniforms.halfH.value = gl.getCurrentViewport(view).w / 2; m.uniformsNeedUpdate = true; };
    pts.frustumCulled = false;
    parent.add(pts);
    return {
      put: (i: number, x: number, y: number, z: number, s: number, c: THREE.Color, a: number) => {
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; size[i] = s;
        tint[i * 4] = c.r; tint[i * 4 + 1] = c.g; tint[i * 4 + 2] = c.b; tint[i * 4 + 3] = a;
      },
      flush: () => { for (const k of ['position', 'size', 'tint']) g.getAttribute(k).needsUpdate = true; },
    };
  }

  private solids(L: SkillLayer, n: number, parent: THREE.Object3D) {
    const shape = L.shape ?? 'rock';
    const glassy = shape === 'ice' || shape === 'gem' || shape === 'bubble';
    const mat = this.keep(new THREE.MeshStandardMaterial({
      color: L.c, emissive: L.c2 ?? L.c, emissiveIntensity: glassy ? 0.55 : L.c2 ? 0.45 : 0.08, roughness: glassy ? 0.12 : 0.8,
      flatShading: shape !== 'bubble', transparent: glassy, opacity: glassy ? 0.82 : 1,
    }));
    const mesh = this.keep(new THREE.InstancedMesh(this.keep(solidGeometry(shape)), mat, n));
    mesh.frustumCulled = false;
    mesh.castShadow = !glassy;
    parent.add(mesh);
    const d = new THREE.Object3D();
    return {
      put: (i: number, p: [number, number, number], rot: [number, number, number], s: [number, number, number]) => {
        d.position.set(...p); d.rotation.set(...rot); d.scale.set(Math.max(1e-4, s[0]), Math.max(1e-4, s[1]), Math.max(1e-4, s[2]));
        d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
      },
      flush: () => { mesh.instanceMatrix.needsUpdate = true; },
    };
  }

  private build(L: SkillLayer, G: THREE.Object3D): Step {
    const r = L.r ?? 3, h = L.h ?? 2, w = L.w ?? 0.5;
    const A = new THREE.Color(L.c), B = new THREE.Color(L.c2 ?? L.c), K = new THREE.Color();
    const M = this.mouth;

    if (L.k === 'ring') {
      const n = L.n ?? 2;
      const geo = this.keep(new THREE.RingGeometry(0.8, 1, 72).rotateX(-Math.PI / 2));
      const wall = this.keep(new THREE.CylinderGeometry(1, 0.94, 1, 72, 1, true).translate(0, 0.5, 0));
      const flat = this.keep(fadeTexture(true)), curtain = this.keep(fadeTexture(false));
      const set = Array.from({ length: n }, (_, i) => {
        const c = i % 2 ? L.c2 ?? L.c : L.c, mat = this.glow(c, flat), side = this.glow(c, curtain);
        const a = new THREE.Mesh(geo, mat), b = new THREE.Mesh(wall, side);
        a.position.y = 0.05; G.add(a, b);
        return { a, b, mat, side };
      });
      return (v) => set.forEach(({ a, b, mat, side }, i) => {
        const q = sat(v * 1.35 - (i / n) * 0.35), s = Math.max(0.01, ease(q) * r);
        a.scale.set(s, 1, s); b.scale.set(s, Math.max(0.01, w * (1 - q)), s);
        mat.opacity = side.opacity = q > 0 ? (1 - q) * 0.9 : 0;
      });
    }
    if (L.k === 'disc') {
      const tex = this.keep(groundTexture(L.art ?? 'rune'));
      const mat = this.keep(new THREE.MeshBasicMaterial({ map: tex, color: L.c, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, blending: L.art === 'pool' ? THREE.NormalBlending : THREE.AdditiveBlending }));
      const m = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), mat);
      m.position.set(0, 0.03, h === 2 ? 0 : h); G.add(m);
      return (v) => {
        m.scale.setScalar(Math.max(0.01, r * ease(v * 2.6)));
        if (L.art !== 'crack') m.rotation.y = v * (L.art === 'pool' ? 0.2 : 1.6);
        mat.opacity = bell(v, 0.12, 0.4) * 0.9;
      };
    }
    if (L.k === 'jet') {
      const n = L.n ?? 260, c = this.cloud(n, G);
      return (v) => {
        for (let i = 0; i < n; i++) {
          const born = Math.floor(v * 4 - i / n) + i / n; // cuatro tandas solapadas
          const age = v * 4 - born, p = sat(age / 1.1);
          const a = rnd(i, 1) * 6.283 + age * 2, q = Math.sqrt(rnd(i, 2)) * w * p;
          const alive = born >= 0 && born < 3 ? 1 : 0;
          K.copy(A).lerp(B, sat(p * 1.3));
          c.put(i, M.x + Math.cos(a) * q, M.y * (1 - p * 0.55) + Math.sin(a) * q * 0.7 + 0.1, M.z + Math.pow(p, 0.8) * r, 0.12 + p * w * 0.75, K, alive * (1 - p) * 0.75);
        }
        c.flush();
      };
    }
    if (L.k === 'burst') {
      const n = L.n ?? 160, c = this.cloud(n, G);
      return (v) => {
        for (let i = 0; i < n; i++) {
          const a = rnd(i, 1) * 6.283, q = ease(v) * r * (0.35 + 0.65 * rnd(i, 2));
          const y = 0.15 + Math.max(0, h * rnd(i, 3) * Math.sin(Math.min(1, v * 1.15) * Math.PI));
          K.copy(A).lerp(B, rnd(i, 4));
          c.put(i, Math.cos(a) * q, y, Math.sin(a) * q, (0.08 + 0.22 * rnd(i, 5)) * (w * 2), K, (1 - v) * 0.9);
        }
        c.flush();
      };
    }
    if (L.k === 'vortex') {
      const n = L.n ?? 320, c = this.cloud(n, G);
      return (v) => {
        const fade = bell(v, 0.15, 0.25);
        for (let i = 0; i < n; i++) {
          const q = (rnd(i, 1) + v * 1.6) % 1, a = rnd(i, 2) * 6.283 + v * 22 * (1.3 - q);
          const R = w * (0.25 + 0.9 * q) * (0.85 + 0.3 * rnd(i, 3));
          K.copy(A).lerp(B, rnd(i, 4));
          c.put(i, Math.cos(a) * R, q * h, Math.sin(a) * R + r * sat(v * 1.2 - 0.1), 0.12 + 0.2 * rnd(i, 5), K, fade * (1 - q * 0.6) * 0.8);
        }
        c.flush();
      };
    }
    if (L.k === 'beam') {
      const geo = this.keep(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5));
      const outer = this.glow(L.c), core = this.glow(L.c2 ?? '#ffffff');
      const a = new THREE.Mesh(geo, outer), b = new THREE.Mesh(geo, core);
      const pivot = new THREE.Group();
      pivot.position.copy(M); pivot.rotation.x = Math.atan2(M.y * 0.55, r); pivot.add(a, b); G.add(pivot);
      const n = 90, c = this.cloud(n, G);
      return (v) => {
        const on = bell(v, 0.08, 0.2), len = Math.max(0.01, r * ease(v * 5)), pulse = 1 + 0.18 * Math.sin(v * 90);
        a.scale.set(w * on * pulse + 0.001, w * on * pulse + 0.001, len); b.scale.set(w * 0.42 * on + 0.001, w * 0.42 * on + 0.001, len);
        outer.opacity = 0.5 * on; core.opacity = 0.95 * on;
        for (let i = 0; i < n; i++) {
          const q = (rnd(i, 1) + v * 3) % 1, g = rnd(i, 2) * 6.283 + v * 14, R = w * (1.1 + 0.6 * rnd(i, 3));
          c.put(i, M.x + Math.cos(g) * R, M.y * (1 - 0.55 * q) + Math.sin(g) * R, M.z + q * len, 0.16, A, on * 0.8);
        }
        c.flush();
      };
    }
    if (L.k === 'bolt') {
      // n descargas: del cielo si h > 0.. y si no, arcos que saltan alrededor del cuerpo
      const n = L.n ?? 5, S = 9;
      const geo = this.keep(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5));
      const mat = this.glow(L.c), mesh = this.keep(new THREE.InstancedMesh(geo, mat, n * S));
      mesh.frustumCulled = false; G.add(mesh);
      const c = this.cloud(n, G);
      const p = new THREE.Vector3(), q = new THREE.Vector3(), o = new THREE.Object3D();
      return (v) => {
        const tick = Math.floor(v * 26);
        for (let i = 0; i < n; i++) {
          const t0 = (i / n) * 0.6, life = sat((v - t0) / 0.4), on = life > 0 && life < 1 && rnd(tick + i * 7, 9) > 0.2;
          const a = L.lay === 'line' ? 0 : (i / n) * 6.283 + rnd(i, 3), R = L.lay === 'line' ? ((i + 1) / n) * r : r * (0.45 + 0.55 * rnd(i, 4));
          const ex = L.lay === 'line' ? (rnd(i, 5) - 0.5) * 0.8 : Math.sin(a) * R, ez = Math.cos(a) * R;
          const sx = L.lay ? ex + (rnd(i, 6) - 0.5) : M.x, sy = L.lay ? h : M.y, sz = L.lay ? ez : M.z * 0.4;
          p.set(sx, sy, sz);
          for (let k = 0; k < S; k++) {
            const f = (k + 1) / S, j = k === S - 1 ? 0 : 0.3;
            q.set(sx + (ex - sx) * f + (rnd(k + i * 11, tick + 1) - 0.5) * j * 2, sy + (0.02 - sy) * f + (rnd(k + i * 13, tick + 2) - 0.5) * j, sz + (ez - sz) * f + (rnd(k + i * 17, tick + 3) - 0.5) * j * 2);
            o.position.copy(p); o.lookAt(q); const e = on ? w * 0.1 * (1.2 - f * 0.5) : 1e-4;
            o.scale.set(e, e, p.distanceTo(q)); o.updateMatrix(); mesh.setMatrixAt(i * S + k, o.matrix); p.copy(q);
          }
          c.put(i, ex, 0.2, ez, on ? 1.5 : 0, B, 0.8);
        }
        mat.opacity = 1; mesh.instanceMatrix.needsUpdate = true; c.flush();
      };
    }
    if (L.k === 'dome') {
      const mat = this.keep(new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: A }, o: { value: 0 } },
        vertexShader: 'varying float f; varying vec3 q; void main(){ q=position; vec4 m=modelViewMatrix*vec4(position,1.); f=1.-abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz))); gl_Position=projectionMatrix*m; }',
        fragmentShader: 'uniform vec3 c; uniform float o; varying float f; varying vec3 q; void main(){ float b=.5+.5*sin(q.y*26.+o*20.); gl_FragColor=vec4(c,(pow(f,2.2)*.9+b*.07+.05)*o);\n#include <colorspace_fragment>\n}',
      }));
      const m = new THREE.Mesh(this.keep(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2)), mat);
      G.add(m);
      return (v) => { m.scale.setScalar(Math.max(0.01, r * ease(v * 3))); mat.uniforms.o.value = bell(v, 0.1, 0.35); };
    }
    if (L.k === 'wave') {
      const flat = this.keep(fadeTexture(true));
      const n = L.n ?? 3, geo = this.keep(new THREE.RingGeometry(0.72, 1, 40, 1, Math.PI * 0.18, Math.PI * 0.64).translate(0, -0.8, 0));
      const set = Array.from({ length: n }, (_, i) => { const mat = this.glow(i % 2 ? L.c2 ?? L.c : L.c, flat); const m = new THREE.Mesh(geo, mat); G.add(m); return { m, mat }; });
      return (v) => set.forEach(({ m, mat }, i) => {
        const q = sat(v * 1.5 - (i / n) * 0.5), lean = n > 1 ? (i / (n - 1) - 0.5) * 1.1 : 0;
        m.position.set(Math.sin(lean) * q * r, h * 0.5, 0.4 + Math.cos(lean) * q * r); m.rotation.set(-Math.PI / 2 + 0.25, 0, -lean, 'YXZ'); m.rotation.y = lean; m.rotation.z = 0;
        m.scale.setScalar(w * (1 + q * 1.4)); mat.opacity = q > 0 ? bell(q, 0.1, 0.4) * 0.9 : 0;
      });
    }
    if (L.k === 'spikes') {
      const n = L.n ?? 18, s = this.solids(L, n, G), lay = L.lay ?? 'circle';
      const dust = this.cloud(n, G);
      const place = Array.from({ length: n }, (_, i) => {
        const f = (i + 0.5) / n;
        if (lay === 'line') return [(rnd(i, 1) - 0.5) * w * 2, 0.7 + f * (r - 0.7), f];
        if (lay === 'fan') { const row = Math.sqrt(f), a = (rnd(i, 1) - 0.5) * 1.5; return [Math.sin(a) * row * r, 0.5 + Math.cos(a) * row * (r - 0.5), row]; }
        const row = i % 2 ? 0.62 : 1, a = (i / n) * Math.PI * 2; return [Math.sin(a) * r * row, Math.cos(a) * r * row, row * 0.6];
      });
      return (v) => {
        place.forEach(([x, z, f], i) => {
          const q = sat((v - f * 0.45) / 0.55), up = ease(q * 4) * sat((1 - q) * 4), H = h * (0.6 + 0.55 * rnd(i, 2)), a = Math.atan2(x, z);
          s.put(i, [x, -0.05 - (1 - up) * 0.3, z], [Math.cos(a) * 0.3, rnd(i, 3) * 6, -Math.sin(a) * 0.3], [H * 0.8 * up, H * up, H * 0.8 * up]);
          dust.put(i, x, 0.25 + q * 0.5, z, q > 0 ? 0.5 + q * 0.9 : 0, B, (1 - q) * 0.35);
        });
        s.flush(); dust.flush();
      };
    }
    if (L.k === 'rain') {
      const n = L.n ?? 14, s = this.solids(L, n, G), light = this.cloud(n * 6, G), soft = L.shape === 'feather' || L.shape === 'leaf' || L.shape === 'bubble';
      return (v) => {
        for (let i = 0; i < n; i++) {
          const t0 = rnd(i, 1) * 0.55, q = (v - t0) / 0.42, a = rnd(i, 2) * 6.283, R = Math.sqrt(rnd(i, 3)) * r;
          const x = Math.sin(a) * R, z = Math.cos(a) * R + (L.lay === 'fan' ? r * 0.9 : 0), fall = sat(q / 0.6), y = h * (1 - fall * fall) + 0.12, S = w * (0.6 + 0.7 * rnd(i, 4));
          const live = q > 0 && q < 1 ? 1 : 0, out = q > 0.6 ? 1 - (q - 0.6) / 0.4 : 1;
          s.put(i, [x + (soft ? Math.sin(q * 9 + i) * 0.2 : 0), y, z], L.shape === 'feather' ? [0, i, 0.1] : [q * 6 + i, i, q * 4], [S * live * out, S * live * out, S * live * out]);
          for (let k = 0; k < 6; k++) {
            const j = i * 6 + k, hit = sat((q - 0.6) / 0.4), g = (k / 6) * 6.283;
            if (q < 0.6) light.put(j, x, y + 0.2 + k * 0.16, z, live * S * (0.9 - k * 0.12), K.copy(A).lerp(B, k / 5), 0.55);
            else light.put(j, x + Math.cos(g) * hit * 0.8, 0.12 + Math.sin(hit * 3.1) * 0.4, z + Math.sin(g) * hit * 0.8, live * 0.4, B, 1 - hit);
          }
        }
        s.flush(); light.flush();
      };
    }
    // orbit: gira alrededor del cuerpo y sale disparado
    const n = L.n ?? 6, s = this.solids(L, n, G), trail = this.cloud(n * 7, G);
    return (v) => {
      const go = sat((v - 0.5) / 0.5);
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 7; k++) {
          const vv = v - k * 0.012, g2 = ease(sat((vv - 0.5) / 0.5)), a = (i / n) * Math.PI * 2 + Math.min(vv, 0.5) * 11;
          const R0 = 0.95 * ease(vv * 4), spread = L.lay === 'line' ? ((i / Math.max(1, n - 1)) - 0.5) * 1.2 : a, R = R0 + g2 * r;
          const x = L.lay === 'line' ? Math.sin(a) * R0 * (1 - g2) + Math.sin(spread) * g2 * r : Math.sin(a) * R;
          const z = L.lay === 'line' ? Math.cos(a) * R0 * (1 - g2) + Math.cos(spread) * g2 * r : Math.cos(a) * R;
          const y = h * 0.55 + Math.sin(a * 2) * 0.15 - g2 * h * 0.25, S = w * sat(v * 6) * sat((1 - v) * 7);
          if (!k) s.put(i, [x, y, z], [v * 16 + i, v * 12, go * 5], [S, S, S]);
          trail.put(i * 7 + k, x, y, z, S * (2.1 - k * 0.24), K.copy(A).lerp(B, k / 6), 0.5 - k * 0.06);
        }
      s.flush(); trail.flush();
    };
  }
}

/** Curva de la pose, 0 → preparar (−1) → golpe (+1) → reposo (0). */
export function skillPhase(u: number): { wind: number; hit: number } {
  const s = (a: number, b: number) => { const t = sat((u - a) / (b - a)); return t * t * (3 - 2 * t); };
  return { wind: s(0, 0.22) * (1 - s(SKILL_HIT - 0.08, SKILL_HIT)), hit: s(SKILL_HIT - 0.08, SKILL_HIT + 0.02) * (1 - s(0.78, 0.97)) };
}
