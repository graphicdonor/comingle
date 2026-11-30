import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// The landing page's 3D world: a low-poly valley with a Bodhi tree and its
// shrine on the central hill, a stupa with prayer flags on a side hill, a
// lotus pond and a stone stairway, ringed by misty mountains. Everything is
// made in code (no models or textures to download).
//
// One number drives it all: progress through the day, 0 (dawn) to 1 (night),
// in five chapters. Each chapter is a camera stop (the camera eases to rest
// at each one) and a time of day (sky, sun, light, fog, lamps, stars).

const N = 5;
type Keys = readonly [number, number, number, number, number];
type ColorKeys = readonly [string, string, string, string, string];

/** Eases from one chapter to the next, resting at each. */
function seg(p: number) {
  const t = Math.min(1, Math.max(0, p)) * (N - 1);
  const i = Math.min(N - 2, Math.floor(t));
  const f = t - i;
  return { i, e: f * f * (3 - 2 * f) };
}
const at = (k: Keys, p: number) => {
  const { i, e } = seg(p);
  return k[i] + (k[i + 1] - k[i]) * e;
};
const ramp = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const colorCache = new Map<string, THREE.Color>();
const col = (s: string) => {
  let c = colorCache.get(s);
  if (!c) colorCache.set(s, (c = new THREE.Color(s)));
  return c;
};
function colorAt(k: ColorKeys, p: number, out: THREE.Color) {
  const { i, e } = seg(p);
  return out.copy(col(k[i])).lerp(col(k[i + 1]), e);
}

// ── Time of day ─────────────────────────────────────────────────────────
const LIGHT = {
  skyTop: ["#2b3263", "#6d8fd3", "#6aa7e6", "#3a2d63", "#070b26"] as ColorKeys,
  horizon: ["#f3ab8b", "#ffd5a3", "#d8ecf6", "#f59a6c", "#1f2a5c"] as ColorKeys,
  sun: ["#ff9466", "#ffd189", "#fff3df", "#ff874f", "#000000"] as ColorKeys,
  sunPower: [0.7, 1.7, 2.5, 1.2, 0] as Keys,
  hemiSky: ["#b8a6dc", "#ffe1c2", "#e8f2ff", "#e3a291", "#33407c"] as ColorKeys,
  hemiGround: ["#4b3b40", "#6b5a3e", "#6c6845", "#5a3a3a", "#0e1020"] as ColorKeys,
  hemiPower: [0.95, 1.1, 1.15, 0.9, 0.55] as Keys,
  sunElevation: [-2, 14, 58, 5, -30] as Keys,
  sunAzimuth: [-24, -14, 12, 58, 80] as Keys,
  fogFar: [230, 320, 380, 280, 260] as Keys,
  stars: [0.35, 0, 0, 0.2, 1] as Keys,
  mist: [0.75, 0.45, 0, 0.12, 0.3] as Keys,
  exposure: [1.12, 1.08, 1.08, 1.02, 1.1] as Keys,
};

// ── The land ────────────────────────────────────────────────────────────
const TREE = { x: 0, z: -10 };
const STUPA = { x: -17, z: -21 };
const POND = { x: 6, z: 15, r: 6.2 };
const g2 = (x: number, z: number, cx: number, cz: number, s: number) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * s * s));

function hash(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x: number, z: number) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi);
  const b = hash(xi + 1, zi);
  const c = hash(xi, zi + 1);
  const d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Ground height at (x, z). */
export function height(x: number, z: number) {
  const r = Math.hypot(x, z + 10);
  let h = 7.2 * g2(x, z, TREE.x, TREE.z, 8.5) + 4.6 * g2(x, z, STUPA.x, STUPA.z, 7) + 5.5 * g2(x, z, 23, -13, 10) + 3 * g2(x, z, -30, 8, 12);
  // The valley rises towards its rim.
  if (r > 48) h += Math.min(26, Math.pow((r - 48) * 0.22, 1.35));
  // The pond.
  h -= 1.6 * g2(x, z, POND.x, POND.z, 4.6);
  h += (noise(x * 0.12, z * 0.12) - 0.5) * 1.6 + (noise(x * 0.4, z * 0.4) - 0.5) * 0.35;
  // Flat summit for the tree and shrine.
  const s = g2(x, z, TREE.x, TREE.z - 0.5, 4.2);
  return h * (1 - s) + (7.2 + 0.2) * s;
}

const rand = (() => {
  let s = 7;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
})();

function flat(geo: THREE.BufferGeometry) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  return g;
}

function paint(geo: THREE.BufferGeometry, fn: (x: number, y: number, z: number) => THREE.Color) {
  const pos = geo.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  // One colour per face (flat, low-poly look).
  for (let i = 0; i < pos.count; i += 3) {
    const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const c = fn(x, y, z);
    for (let k = 0; k < 3; k++) colors.set([c.r, c.g, c.b], (i + k) * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

/** A soft round glow, drawn once on a canvas. */
function glowTexture(inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, "0.45)"));
  g.addColorStop(1, outer);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── Camera stops ────────────────────────────────────────────────────────
const SUMMIT = 7.4;
const CAM = {
  x: [2, -5, 15, 6.2, -7] as Keys,
  y: [4.6, 6.2, 4.4, SUMMIT + 3.3, 15] as Keys,
  z: [42, 22, 25, 2.6, 36] as Keys,
  lx: [0, -16, 3, 0.2, -4] as Keys,
  ly: [6, 7, 4, SUMMIT + 2.0, 12] as Keys,
  lz: [-8, -21, 5, -9.5, -18] as Keys,
};

export interface Valley {
  setProgress(q: number): void;
  setStill(still: boolean): void;
  resize(width: number, height: number): void;
  setPointer(x: number, y: number): void;
  start(): void;
  stop(): void;
  dispose(): void;
}

export function createValley(canvas: HTMLCanvasElement, onFirstFrame: () => void): Valley {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 1.5, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xffffff, 40, 300);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  // ── Sky ──
  const skyUniforms = {
    top: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    sunDir: { value: new THREE.Vector3(0, 0.2, -1) },
    sunColor: { value: new THREE.Color() },
    sunPower: { value: 1 },
  };
  const sky = new THREE.Mesh(
    keep(new THREE.SphereGeometry(500, 32, 16)),
    keep(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: skyUniforms,
        vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunColor; uniform float sunPower; varying vec3 vDir;
          void main(){
            float h = vDir.y;
            vec3 c = mix(horizon, top, pow(clamp(h,0.0,1.0), 0.55));
            if (h < 0.0) c = horizon * (1.0 + h * 0.6);
            float d = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
            c += sunColor * (pow(d, 900.0) * 3.0 + pow(d, 60.0) * 0.45 + pow(d, 8.0) * 0.22) * sunPower;
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    ),
  );
  sky.renderOrder = -1;
  scene.add(sky);

  // Stars
  const starGeo = keep(new THREE.BufferGeometry());
  const starPos: number[] = [];
  for (let i = 0; i < 1400; i++) {
    const az = rand() * Math.PI * 2;
    const el = Math.asin(0.06 + rand() * 0.94);
    starPos.push(Math.cos(el) * Math.sin(az) * 450, Math.sin(el) * 450, -Math.cos(el) * Math.cos(az) * 450);
  }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  const starMat = keep(new THREE.PointsMaterial({ color: 0xfff6e0, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  scene.add(new THREE.Points(starGeo, starMat));

  // Moon
  const moonDir = new THREE.Vector3(Math.sin(-0.38) * Math.cos(0.31), Math.sin(0.31), -Math.cos(-0.38) * Math.cos(0.31)).normalize();
  const moon = new THREE.Mesh(keep(new THREE.SphereGeometry(9, 24, 16)), keep(new THREE.MeshBasicMaterial({ color: 0xfff4d6, fog: false, transparent: true })));
  moon.position.copy(moonDir).multiplyScalar(420);
  scene.add(moon);
  const glowTex = keep(glowTexture());
  const moonGlow = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex, color: 0xbfd0ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  moonGlow.scale.setScalar(90);
  moonGlow.position.copy(moon.position);
  scene.add(moonGlow);

  // ── Light ──
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  scene.add(sun);
  const moonLight = new THREE.DirectionalLight(0x9fb2ff, 0);
  moonLight.position.copy(moonDir).multiplyScalar(100);
  scene.add(moonLight);

  // ── Terrain ──
  const tg = new THREE.PlaneGeometry(220, 220, 150, 150);
  tg.rotateX(-Math.PI / 2);
  const tp = tg.getAttribute("position");
  for (let i = 0; i < tp.count; i++) tp.setY(i, height(tp.getX(i), tp.getZ(i)));
  const terrainGeo = keep(flat(tg));
  tg.dispose();
  const grass = [col("#6f8f4e"), col("#7f9c56"), col("#91a95e"), col("#a6b46a"), col("#5f8247")];
  const tmp = new THREE.Color();
  paint(terrainGeo, (x, y, z) => {
    const pond = Math.hypot(x - POND.x, z - POND.z);
    if (pond < POND.r + 1.2) return tmp.set("#8d8160");
    const k = Math.floor(hash(Math.floor(x * 0.6), Math.floor(z * 0.6)) * grass.length);
    tmp.copy(grass[k]);
    if (y > 9) tmp.lerp(col("#b9ad7a"), Math.min(1, (y - 9) / 10));
    if (Math.hypot(x, z + 10) > 58) tmp.lerp(col("#8a8f6a"), 0.35);
    return tmp;
  });
  const lambertVC = keep(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  scene.add(new THREE.Mesh(terrainGeo, lambertVC));
  const farGround = new THREE.Mesh(keep(new THREE.CircleGeometry(700, 32)), keep(new THREE.MeshLambertMaterial({ color: 0x5d7a48 })));
  farGround.rotation.x = -Math.PI / 2;
  farGround.position.y = 24;
  scene.add(farGround);

  // Reused while building and animating.
  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const e3 = new THREE.Euler();
  const UP = new THREE.Vector3(0, 1, 0);
  /** A copy of `geo` moved into place, for merging into one mesh. */
  const placedGeo = (geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
    geo.clone().applyMatrix4(m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(rx, ry, rz)), s3.set(sx, sy, sz)));
  /** Static parts that share a material are merged, so each draws in one call. */
  const merged = (parts: THREE.BufferGeometry[]) => {
    const g = keep(mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))));
    parts.forEach((p) => p.dispose());
    return g;
  };

  // ── Mountains (one mesh) ──
  const mountainParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rand() * 0.2;
    const d = 195 + rand() * 80;
    const hgt = 24 + rand() * 30;
    const mg = new THREE.ConeGeometry(30 + rand() * 40, hgt, 7, 4);
    const mp = mg.getAttribute("position");
    for (let k = 0; k < mp.count; k++) {
      if (mp.getY(k) < hgt / 2 - 0.1) {
        mp.setX(k, mp.getX(k) * (0.85 + rand() * 0.3));
        mp.setZ(k, mp.getZ(k) * (0.85 + rand() * 0.3));
        mp.setY(k, mp.getY(k) + (rand() - 0.5) * 4);
      }
    }
    const geo = flat(mg);
    paint(geo, (_x, y) => {
      const t = (y + hgt / 2) / hgt;
      tmp.set("#6d7c96").lerp(col("#a3adc6"), t);
      if (hgt > 44 && t > 0.7) tmp.set("#f3f1f6");
      return tmp;
    });
    mountainParts.push(placedGeo(geo, Math.sin(a) * d, hgt / 2 + 12, -Math.cos(a) * d - 10, 0, rand() * Math.PI));
    geo.dispose();
    mg.dispose();
  }
  scene.add(new THREE.Mesh(merged(mountainParts), lambertVC));

  // ── Trees around the valley ──
  const treeCount = 170;
  const trunks = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.12, 0.2, 1.6, 5)), keep(new THREE.MeshLambertMaterial({ color: 0x6b4a35, flatShading: true })), treeCount);
  const crowns = new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(1, 0)), keep(new THREE.MeshLambertMaterial({ flatShading: true })), treeCount);
  const crownColors = ["#3f6b39", "#4d7b3f", "#5b8a45", "#36602f", "#7f8f3c", "#b0883a"];
  let placed = 0;
  for (let tries = 0; placed < treeCount && tries < 4000; tries++) {
    const x = (rand() - 0.5) * 150;
    const z = (rand() - 0.5) * 150 - 10;
    if (Math.hypot(x - TREE.x, z - TREE.z) < 9 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 3 || Math.hypot(x - STUPA.x, z - STUPA.z) < 7) continue;
    if (Math.abs(x - 2.5) < 3.5 && z > -6 && z < 34) continue; // the stairway
    if (Math.hypot(x, z - 40) < 12) continue; // keep the first view open
    const y = height(x, z);
    const sc = 0.9 + rand() * 1.1;
    m4.compose(v3.set(x, y + 0.8 * sc, z), q4.identity(), s3.set(sc, sc, sc));
    trunks.setMatrixAt(placed, m4);
    m4.compose(v3.set(x, y + 2.2 * sc, z), q4.setFromAxisAngle(UP, rand() * 3), s3.set(sc * 1.15, sc * 1.5, sc * 1.15));
    crowns.setMatrixAt(placed, m4);
    crowns.setColorAt(placed, tmp.set(crownColors[Math.floor(rand() * crownColors.length)]));
    placed++;
  }
  trunks.count = crowns.count = placed;
  scene.add(trunks, crowns);

  // ── The Bodhi tree, its shrine and lamps ──
  const bodhi = new THREE.Group();
  bodhi.position.set(TREE.x, SUMMIT, TREE.z);
  scene.add(bodhi);
  const barkMat = keep(new THREE.MeshLambertMaterial({ color: 0x6e4f3a, flatShading: true }));
  const barkParts = [placedGeo(new THREE.CylinderGeometry(0.55, 1.0, 5.2, 7), 0, 2.6, 0)];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    barkParts.push(placedGeo(new THREE.CylinderGeometry(0.16, 0.34, 3.6, 5), Math.cos(a) * 1.1, 5.6, Math.sin(a) * 1.1, Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75));
  }
  for (let i = 0; i < 5; i++) {
    const a = rand() * Math.PI * 2;
    barkParts.push(placedGeo(new THREE.CylinderGeometry(0.05, 0.08, 3, 4), Math.cos(a) * 2.6, 3.6, Math.sin(a) * 2.6)); // aerial roots
  }
  bodhi.add(new THREE.Mesh(merged(barkParts), barkMat));
  const canopyColors = ["#2f5c2c", "#3a6b33", "#477a3b", "#55893f", "#3f7036"];
  const blobGeo = keep(new THREE.IcosahedronGeometry(1, 1));
  const canopy = new THREE.InstancedMesh(blobGeo, keep(new THREE.MeshLambertMaterial({ flatShading: true })), 26);
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 5.6;
    const sc = 1.7 + rand() * 1.4;
    canopy.setMatrixAt(i, m4.compose(v3.set(Math.cos(a) * r, 7.6 + (1 - r / 5.6) * 1.8 + rand() * 1.1, Math.sin(a) * r), q4.identity(), s3.set(sc * 1.2, sc * 0.9, sc * 1.2)));
    canopy.setColorAt(i, tmp.set(canopyColors[i % canopyColors.length]));
  }
  bodhi.add(canopy);
  // Shrine in front of the tree
  const stone = keep(new THREE.MeshLambertMaterial({ color: 0xd9cbb0, flatShading: true }));
  bodhi.add(new THREE.Mesh(merged([placedGeo(new THREE.BoxGeometry(5, 0.55, 3), 0, 0.27, 2.4), placedGeo(new THREE.BoxGeometry(3.4, 0.28, 0.8), 0, 0.14, 4.25)]), stone));
  // A round meditation cushion on the seat.
  const seat = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.62, 0.68, 0.26, 12)), keep(new THREE.MeshLambertMaterial({ color: 0x8a2c2e, flatShading: true })));
  seat.position.set(0, 0.68, 2.0);
  bodhi.add(seat);
  const goldMat = keep(new THREE.MeshLambertMaterial({ color: 0xd9a441, emissive: 0x3a2400, flatShading: true }));
  const bowl = new THREE.Mesh(keep(new THREE.SphereGeometry(0.22, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), goldMat);
  bowl.rotation.x = Math.PI;
  bowl.position.set(0.95, 0.78, 3.1);
  bodhi.add(bowl);
  // Lamps along the front of the shrine: clay cups, flames and glows, one batch each.
  const LAMPS = 9;
  const lampX = (i: number) => -2.1 + (i / (LAMPS - 1)) * 4.2;
  const lampZ = 3.75;
  const cups = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.13, 0.08, 0.1, 7)), keep(new THREE.MeshLambertMaterial({ color: 0xa5532c, flatShading: true })), LAMPS);
  const flames = new THREE.InstancedMesh(keep(new THREE.ConeGeometry(0.05, 0.16, 5)), keep(new THREE.MeshBasicMaterial({ color: 0xffd27a })), LAMPS);
  for (let i = 0; i < LAMPS; i++) cups.setMatrixAt(i, m4.makeTranslation(lampX(i), 0.6, lampZ));
  bodhi.add(cups, flames);
  const lampGlowGeo = keep(new THREE.BufferGeometry());
  const lampGlowPos = new Float32Array(LAMPS * 3);
  const lampGlowColor = new Float32Array(LAMPS * 3);
  for (let i = 0; i < LAMPS; i++) lampGlowPos.set([lampX(i), 0.76, lampZ], i * 3);
  lampGlowGeo.setAttribute("position", new THREE.BufferAttribute(lampGlowPos, 3));
  lampGlowGeo.setAttribute("color", new THREE.BufferAttribute(lampGlowColor, 3));
  const glowTex2 = glowTex;
  bodhi.add(new THREE.Points(lampGlowGeo, keep(new THREE.PointsMaterial({ size: 1.4, map: glowTex2, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))));
  const lampAt = Array.from({ length: LAMPS }, (_, i) => 0.62 + ((i * 5) % LAMPS) * 0.012);
  const shrineLight = new THREE.PointLight(0xffa64a, 0, 16, 1.6);
  shrineLight.position.set(0, 1.4, 4.3);
  bodhi.add(shrineLight);
  // Falling leaves (one batch)
  const leafColors = ["#6f9a3f", "#a9b54a", "#d4a73e"];
  const LEAVES = 26;
  const leafMesh = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(0.22, 0.28)), keep(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), LEAVES);
  const leaves = Array.from({ length: LEAVES }, (_, i) => {
    leafMesh.setColorAt(i, tmp.set(leafColors[i % 3]));
    return { phase: rand() * 10, a: rand() * Math.PI * 2, r: 1 + rand() * 5, speed: 0.5 + rand() * 0.4 };
  });
  bodhi.add(leafMesh);

  // ── Stairway from the pond up to the tree ──
  const stairPath = new THREE.CatmullRomCurve3([new THREE.Vector3(3.5, 0, 26), new THREE.Vector3(3.2, 0, 16), new THREE.Vector3(1.6, 0, 6), new THREE.Vector3(0.3, 0, -1), new THREE.Vector3(0, 0, -4.8)]);
  const stairCount = 46;
  const stairs = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1.7, 0.22, 0.7)), stone, stairCount);
  for (let i = 0; i < stairCount; i++) {
    const p = stairPath.getPointAt(i / (stairCount - 1));
    const tan = stairPath.getTangentAt(i / (stairCount - 1));
    stairs.setMatrixAt(i, m4.compose(v3.set(p.x, height(p.x, p.z) + 0.05, p.z), q4.setFromAxisAngle(UP, Math.atan2(tan.x, tan.z)), s3.set(1, 1, 1)));
  }
  scene.add(stairs);

  // ── The stupa and prayer flags ──
  const sy = height(STUPA.x, STUPA.z) - 0.2;
  const white = keep(new THREE.MeshLambertMaterial({ color: 0xf4efe6, flatShading: true }));
  const whiteParts: THREE.BufferGeometry[] = [];
  let ty = 0;
  for (const [r, hgt] of [
    [4.6, 0.8],
    [3.9, 0.7],
    [3.3, 0.6],
  ]) {
    whiteParts.push(placedGeo(new THREE.CylinderGeometry(r, r, hgt, 10), STUPA.x, sy + ty + hgt / 2, STUPA.z));
    ty += hgt;
  }
  whiteParts.push(placedGeo(new THREE.SphereGeometry(3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), STUPA.x, sy + ty, STUPA.z));
  whiteParts.push(placedGeo(new THREE.BoxGeometry(1.4, 0.9, 1.4), STUPA.x, sy + ty + 3.3, STUPA.z));
  scene.add(new THREE.Mesh(merged(whiteParts), white));
  const goldParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) goldParts.push(placedGeo(new THREE.CylinderGeometry(0.55 - i * 0.06, 0.6 - i * 0.06, 0.28, 8), STUPA.x, sy + ty + 3.9 + i * 0.34, STUPA.z));
  goldParts.push(placedGeo(new THREE.ConeGeometry(0.22, 1.1, 6), STUPA.x, sy + ty + 6.7, STUPA.z));
  scene.add(new THREE.Mesh(merged(goldParts), goldMat));
  const spireTop = new THREE.Vector3(STUPA.x, sy + ty + 6.4, STUPA.z);
  const flagColors = ["#2e63b8", "#f4f1ea", "#c8312e", "#2f8a4b", "#e8b830"];
  const flagGeo = keep(new THREE.PlaneGeometry(0.42, 0.3));
  flagGeo.translate(0, -0.15, 0);
  const FLAG_STRINGS = 8;
  const PER_STRING = 13;
  const flagMesh = new THREE.InstancedMesh(flagGeo, keep(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), FLAG_STRINGS * PER_STRING);
  const flags: { pos: THREE.Vector3; base: number; phase: number }[] = [];
  const linePoints: THREE.Vector3[] = [];
  for (let s = 0; s < FLAG_STRINGS; s++) {
    const a = (s / FLAG_STRINGS) * Math.PI * 2;
    const end = new THREE.Vector3(STUPA.x + Math.cos(a) * 9, 0, STUPA.z + Math.sin(a) * 9);
    end.y = height(end.x, end.z) + 0.6;
    const mid = spireTop.clone().lerp(end, 0.5);
    mid.y -= 1.1;
    const curve = new THREE.QuadraticBezierCurve3(spireTop, mid, end);
    const pts = curve.getPoints(16);
    for (let k = 0; k < pts.length - 1; k++) linePoints.push(pts[k], pts[k + 1]);
    for (let f = 1; f <= PER_STRING; f++) {
      flagMesh.setColorAt(flags.length, tmp.set(flagColors[f % 5]));
      flags.push({ pos: curve.getPoint(f / (PER_STRING + 1)), base: -a + Math.PI / 2, phase: rand() * 6 });
    }
  }
  scene.add(new THREE.LineSegments(keep(new THREE.BufferGeometry().setFromPoints(linePoints)), keep(new THREE.LineBasicMaterial({ color: 0x6b5b4a }))));
  scene.add(flagMesh);
  const placeFlags = (t: number) => {
    flags.forEach((f, i) => flagMesh.setMatrixAt(i, m4.compose(f.pos, q4.setFromAxisAngle(UP, f.base + Math.sin(t * 3.2 + f.phase) * 0.35), s3.set(1, 1, 1))));
    flagMesh.instanceMatrix.needsUpdate = true;
  };
  placeFlags(0);

  // ── The lotus pond ──
  const waterMat = keep(new THREE.MeshPhongMaterial({ color: 0x4f7d8c, shininess: 90, specular: 0x9fc4d0, transparent: true, opacity: 0.92, flatShading: true }));
  const water = new THREE.Mesh(keep(new THREE.CircleGeometry(POND.r, 24)), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(POND.x, height(POND.x, POND.z) + 0.9, POND.z);
  scene.add(water);
  const padParts: THREE.BufferGeometry[] = [];
  const petalParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2;
    const r = 1 + rand() * (POND.r - 1.6);
    const px = POND.x + Math.cos(a) * r;
    const pz = POND.z + Math.sin(a) * r;
    const py = water.position.y + 0.03;
    padParts.push(placedGeo(new THREE.CylinderGeometry(0.45 + rand() * 0.3, 0.45, 0.04, 8), px, py, pz));
    if (i % 3 === 0)
      for (let k = 0; k < 7; k++) {
        const pa = (k / 7) * Math.PI * 2;
        petalParts.push(placedGeo(new THREE.ConeGeometry(0.11, 0.42, 4), px + Math.cos(pa) * 0.12, py + 0.18, pz + Math.sin(pa) * 0.12, Math.sin(pa) * 0.5, 0, -Math.cos(pa) * 0.5));
      }
  }
  scene.add(new THREE.Mesh(merged(padParts), keep(new THREE.MeshLambertMaterial({ color: 0x3f7a3a, flatShading: true }))));
  scene.add(new THREE.Mesh(merged(petalParts), keep(new THREE.MeshLambertMaterial({ color: 0xf2a0b8, emissive: 0x3a0f1a, flatShading: true }))));

  // ── Clouds (one batch) ──
  const cloudMat = keep(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0.95 }));
  const CLOUDS = 9;
  const PUFFS = 5;
  const cloudMesh = new THREE.InstancedMesh(blobGeo, cloudMat, CLOUDS * PUFFS);
  const clouds = Array.from({ length: CLOUDS }, (_, i) => {
    const a = -1.2 + (i / CLOUDS) * 2.4 + rand() * 0.2;
    const puffs = Array.from({ length: PUFFS }, (_, k) => ({ offset: new THREE.Vector3(k * 5 - 10 + rand() * 2, rand() * 2, rand() * 3), scale: new THREE.Vector3(5 + rand() * 4, 3 + rand() * 2, 4 + rand() * 3) }));
    return { centre: new THREE.Vector3(Math.sin(a) * 160, 55 + rand() * 25, -Math.cos(a) * 160 - 20), puffs };
  });
  const placeClouds = () => {
    clouds.forEach((c, i) => c.puffs.forEach((p, k) => cloudMesh.setMatrixAt(i * PUFFS + k, m4.compose(v3.copy(c.centre).add(p.offset), q4.identity(), p.scale))));
    cloudMesh.instanceMatrix.needsUpdate = true;
  };
  placeClouds();
  scene.add(cloudMesh);

  // ── Mist ──
  const mistMat = keep(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Sprite(mistMat);
    const x = (rand() - 0.5) * 120;
    const z = -40 + rand() * 70;
    m.position.set(x, height(x, z) + 2.5, z);
    m.scale.set(45 + rand() * 30, 9, 1);
    scene.add(m);
  }

  // ── Birds (one batch of wings) ──
  const BIRDS = 9;
  const birdMat = keep(new THREE.MeshBasicMaterial({ color: 0x2a2430, side: THREE.DoubleSide, transparent: true }));
  const wingGeo = keep(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(1.1, 0, -0.2), new THREE.Vector3(0, 0, -0.55)]));
  const wings = new THREE.InstancedMesh(wingGeo, birdMat, BIRDS * 2);
  wings.frustumCulled = false;
  scene.add(wings);
  const birds = Array.from({ length: BIRDS }, (_, i) => ({ phase: i * 0.7, radius: 26 + i * 2.2, h: 22 + (i % 3) * 2 }));
  const birdQ = new THREE.Quaternion();
  const wingQ = new THREE.Quaternion();
  const Z = new THREE.Vector3(0, 0, 1);

  // ── Fireflies ──
  const flyCount = 160;
  const flyBase = new Float32Array(flyCount * 3);
  for (let i = 0; i < flyCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 3 + rand() * 30;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r - 2;
    flyBase.set([x, height(x, z) + 0.6 + rand() * 2.8, z], i * 3);
  }
  const flyGeo = keep(new THREE.BufferGeometry());
  const flyPos = new Float32Array(flyBase);
  flyGeo.setAttribute("position", new THREE.BufferAttribute(flyPos, 3));
  const flyMat = keep(new THREE.PointsMaterial({ color: 0xffe08a, size: 0.32, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, map: glowTex }));
  scene.add(new THREE.Points(flyGeo, flyMat));

  // ── Each frame ──
  let target = 0;
  let q = 0;
  let still = false;
  let running = false;
  let raf = 0;
  let first = true;
  const pointer = new THREE.Vector2();
  const pointerEased = new THREE.Vector2();
  const clock = new THREE.Clock();
  const c1 = new THREE.Color();
  const look = new THREE.Vector3();
  const lampColor = new THREE.Color(0xffb54a);
  let w = 1;
  let h = 1;

  function frame() {
    const t = clock.getElapsedTime();
    q += (target - q) * (still ? 1 : 0.09);
    if (Math.abs(target - q) < 1e-4) q = target;
    // In reduced motion, the camera rests at the nearest chapter.
    const cq = still ? Math.round(q * (N - 1)) / (N - 1) : q;

    // Camera, framed so the subject sits clear of the words.
    pointerEased.lerp(pointer, still ? 1 : 0.05);
    camera.position.set(at(CAM.x, cq) + pointerEased.x * 0.8, at(CAM.y, cq) + pointerEased.y * 0.4 + (still ? 0 : Math.sin(t * 0.3) * 0.08), at(CAM.z, cq));
    look.set(at(CAM.lx, cq), at(CAM.ly, cq), at(CAM.lz, cq));
    camera.lookAt(look);

    // Time of day
    const el = THREE.MathUtils.degToRad(at(LIGHT.sunElevation, q));
    const az = THREE.MathUtils.degToRad(at(LIGHT.sunAzimuth, q));
    const sunDir = skyUniforms.sunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    colorAt(LIGHT.skyTop, q, skyUniforms.top.value);
    colorAt(LIGHT.horizon, q, skyUniforms.horizon.value);
    colorAt(LIGHT.sun, q, skyUniforms.sunColor.value);
    skyUniforms.sunPower.value = at(LIGHT.sunPower, q) * (el > -0.05 ? 1 : 0.4);
    sun.position.copy(sunDir).multiplyScalar(100);
    sun.color.copy(skyUniforms.sunColor.value);
    sun.intensity = at(LIGHT.sunPower, q) * Math.max(0, Math.min(1, (el + 0.05) * 6)) * 1.6;
    colorAt(LIGHT.hemiSky, q, hemi.color);
    colorAt(LIGHT.hemiGround, q, hemi.groundColor);
    hemi.intensity = at(LIGHT.hemiPower, q) * 1.6;
    const night = ramp(q, 0.78, 0.98);
    moonLight.intensity = night * 0.9;
    (moon.material as THREE.MeshBasicMaterial).opacity = night;
    (moonGlow.material as THREE.SpriteMaterial).opacity = night * 0.55;
    moon.visible = moonGlow.visible = night > 0.01;
    const fog = scene.fog as THREE.Fog;
    fog.color.copy(skyUniforms.horizon.value);
    fog.far = at(LIGHT.fogFar, q);
    fog.near = fog.far * 0.12;
    starMat.opacity = at(LIGHT.stars, q) * (still ? 1 : 0.85 + Math.sin(t * 2) * 0.15);
    mistMat.opacity = at(LIGHT.mist, q) * 0.5;
    mistMat.color.copy(c1.copy(skyUniforms.horizon.value).lerp(col("#ffffff"), 0.4));
    cloudMat.color.copy(c1.copy(hemi.color).lerp(skyUniforms.horizon.value, 0.35));
    renderer.toneMappingExposure = at(LIGHT.exposure, q);

    // Lamps light one by one at dusk
    let lit = 0;
    for (let i = 0; i < LAMPS; i++) {
      const on = ramp(q, lampAt[i], lampAt[i] + 0.03);
      const flicker = still ? 1 : 0.85 + Math.sin(t * 9 + lampAt[i] * 400) * 0.08 + Math.sin(t * 23 + lampAt[i] * 90) * 0.07;
      flames.setMatrixAt(i, m4.compose(v3.set(lampX(i), 0.72, lampZ), q4.identity(), s3.set(on, on * (0.8 + flicker * 0.3), on)));
      c1.copy(lampColor).multiplyScalar(on * flicker * 0.9);
      lampGlowColor.set([c1.r, c1.g, c1.b], i * 3);
      lit += on;
    }
    flames.instanceMatrix.needsUpdate = true;
    lampGlowGeo.attributes.color.needsUpdate = true;
    shrineLight.intensity = (lit / LAMPS) * 14;

    if (!still) {
      // Leaves drift down from the canopy.
      leaves.forEach((l, i) => {
        const life = (t * l.speed * 0.25 + l.phase) % 1;
        leafMesh.setMatrixAt(
          i,
          m4.compose(
            v3.set(Math.cos(l.a + life * 3) * l.r, 9 - life * 9, Math.sin(l.a + life * 3) * l.r + Math.sin(t + l.phase) * 0.4),
            q4.setFromEuler(e3.set(t * 2 + l.phase, t * 1.3, l.phase)),
            s3.set(1, 1, 1),
          ),
        );
      });
      leafMesh.instanceMatrix.needsUpdate = true;
      placeFlags(t);
      for (const c of clouds) c.centre.x += Math.sin(c.centre.y) * 0.004 + 0.01;
      placeClouds();
    }
    // Birds fly in the day.
    const birdsOn = ramp(q, 0.12, 0.2) * (1 - ramp(q, 0.48, 0.58));
    birdMat.opacity = birdsOn;
    wings.visible = birdsOn > 0.02;
    if (wings.visible) {
      birds.forEach((b, i) => {
        const a = t * 0.12 + b.phase;
        v3.set(Math.cos(a) * b.radius - 4, b.h + Math.sin(t + b.phase) * 0.6, Math.sin(a) * b.radius * 0.6 - 4);
        birdQ.setFromAxisAngle(UP, -a);
        const flap = still ? 0.2 : Math.sin(t * 8 + b.phase * 3) * 0.55;
        wings.setMatrixAt(i * 2, m4.compose(v3, wingQ.copy(birdQ).multiply(q4.setFromAxisAngle(Z, flap)), s3.set(0.9, 0.9, 0.9)));
        wings.setMatrixAt(i * 2 + 1, m4.compose(v3, wingQ.copy(birdQ).multiply(q4.setFromAxisAngle(Z, -flap)), s3.set(-0.9, 0.9, 0.9)));
      });
      wings.instanceMatrix.needsUpdate = true;
    }
    // Fireflies at dusk and night.
    flyMat.opacity = ramp(q, 0.66, 0.9);
    if (flyMat.opacity > 0.01 && !still) {
      for (let i = 0; i < flyCount; i++) {
        flyPos[i * 3] = flyBase[i * 3] + Math.sin(t * 0.6 + i) * 0.7;
        flyPos[i * 3 + 1] = flyBase[i * 3 + 1] + Math.sin(t * 0.9 + i * 1.7) * 0.35;
        flyPos[i * 3 + 2] = flyBase[i * 3 + 2] + Math.cos(t * 0.5 + i * 0.6) * 0.7;
      }
      flyGeo.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);
    if (first) {
      first = false;
      onFirstFrame();
    }
    if (running) raf = requestAnimationFrame(frame);
  }

  return {
    setProgress(v) {
      target = v;
      if (!running) frame();
    },
    setStill(v) {
      still = v;
    },
    resize(width, height) {
      w = Math.max(1, width);
      h = Math.max(1, height);
      renderer.setSize(w, h, false);
      const portrait = w / h < 1;
      camera.aspect = w / h;
      camera.fov = portrait ? 64 : 48;
      // Desktop words sit on the left, phone words at the bottom: shift the
      // view so the subject is on the right, or higher up.
      camera.setViewOffset(w, h, portrait ? 0 : -w * 0.16, portrait ? h * 0.27 : 0, w, h);
      camera.updateProjectionMatrix();
      if (!running) frame();
    },
    setPointer(x, y) {
      pointer.set(x, y);
    },
    start() {
      if (running) return;
      running = true;
      clock.start();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
