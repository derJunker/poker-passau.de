import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CHIP_R, CHIP_H, makeChipTextures, createChip, paletteFrom } from '../js/chip.js';

// ───────────────────────────── CONFIG ─────────────────────────────
// Denominations: base = chip colour, insert = edge stripes + ring, ink = print (defaults to insert).
// inlay/inlayHi are derived from base; set them explicitly to override (see ivory).
const DENOMS = {
  ivory: { base: '#e9e1d1', insert: '#b8121d', ink: '#8f0d16', inlay: '#ddd3bf', inlayHi: '#efe8db' },
  red:   { base: '#b8121d', insert: '#f1ebdf' },
  black: { base: '#1c1b1b', insert: '#f1ebdf' },
  gold:  { base: '#b88a3e', insert: '#1c1b1b' },
};

// Rows from back to front. Each group = one denomination, stacks = chip count per stack.
// offset shifts a row sideways (in chip radii).
const LAYOUT = {
  rows: [
    { offset: 0, groups: [{ denom: 'ivory', stacks: [26, 22, 28] }, { denom: 'red', stacks: [24, 29] }] },
    { offset: 0.8, groups: [{ denom: 'black', stacks: [14, 11] }, { denom: 'gold', stacks: [12, 16, 10] }] },
  ],
  stackGap: 0.04,   // between stacks of a group (radii)
  groupGap: 0.7,    // between groups (radii)
  rowGap: 0.35,     // between rows (radii)
  chipJitter: 0.035, // per-chip x/z wobble (radii)
  stackJitter: 0.1, // per-stack z offset (radii)
  slipChance: 0.25, // chance a stack has a slightly shifted upper part
  slip: 0.09,       // size of that shift (radii)
};

const SEED = 7;
const TEX = 1024;      // stack chip textures
const HERO_TEX = 2048; // hero chip texture
const HERO_PALETTE = 'red';
const SHADOW_OPACITY = 0.38;

const DEFAULTS = {
  stack: { yaw: 20, pitch: 22, roll: 0, fov: 24, pad: 2, light: 0, shadow: true, seed: SEED },
  hero: { yaw: 0, pitch: 8, roll: 0, fov: 24, pad: 2, light: 0, shadow: false, tiltX: 10, tiltY: -24, spin: 0 },
};
// ──────────────────────────────────────────────────────────────────

const DEG = Math.PI / 180;
const MEASURE = 640;
const KEY_OFFSET = new THREE.Vector3(-3, 8, 6);

await Promise.race([
  document.fonts.load('700 1em "Inter Tight"'),
  new Promise((resolve) => setTimeout(resolve, 2500)),
]);

const view = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const gl = renderer.getContext();

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);

const key = new THREE.DirectionalLight(0xfff1e0, 2.2);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
key.shadow.radius = 6;
const rim = new THREE.DirectionalLight(0xff6a5a, 1.4);
rim.position.set(-4, 3, -6);
const fill = new THREE.DirectionalLight(0x9fb4ff, 0.35);
fill.position.set(5, -2, 4);
scene.add(key, key.target, rim, fill);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new THREE.ShadowMaterial({ opacity: SHADOW_OPACITY }),
);
ground.receiveShadow = true;
scene.add(ground);

const turntable = new THREE.Group();
scene.add(turntable);

const anisotropy = renderer.capabilities.getMaxAnisotropy();

function shade(o, receive) {
  o.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = receive;
    }
  });
  return o;
}

const templates = {};
function template(denom) {
  if (templates[denom]) return templates[denom];
  const d = DENOMS[denom];
  const tex = makeChipTextures({ ...paletteFrom(d), ...d }, TEX, anisotropy);
  return (templates[denom] = shade(createChip(tex), true));
}

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildStack(seed) {
  const rand = mulberry32(seed);
  const spread = (s) => (rand() * 2 - 1) * s * CHIP_R;
  const D = CHIP_R * 2;
  const root = new THREE.Group();
  LAYOUT.rows.forEach((row, ri) => {
    const z = ri * (D + LAYOUT.rowGap * CHIP_R);
    const widths = row.groups.map((g) => g.stacks.length * D + (g.stacks.length - 1) * LAYOUT.stackGap * CHIP_R);
    const total = widths.reduce((a, b) => a + b, 0) + (row.groups.length - 1) * LAYOUT.groupGap * CHIP_R;
    let x = -total / 2 + row.offset * CHIP_R;
    row.groups.forEach((g, gi) => {
      g.stacks.forEach((count, si) => {
        const cx = x + CHIP_R + si * (D + LAYOUT.stackGap * CHIP_R);
        const cz = z + spread(LAYOUT.stackJitter);
        const slipAt = rand() < LAYOUT.slipChance ? Math.floor(count * (0.3 + rand() * 0.5)) : Infinity;
        const slipAngle = rand() * Math.PI * 2;
        const slip = LAYOUT.slip * CHIP_R * (0.5 + rand() * 0.5);
        for (let i = 0; i < count; i++) {
          const chip = template(g.denom).clone();
          const s = i >= slipAt ? slip : 0;
          chip.position.set(
            cx + spread(LAYOUT.chipJitter) + Math.cos(slipAngle) * s,
            CHIP_H * (i + 0.5),
            cz + spread(LAYOUT.chipJitter) + Math.sin(slipAngle) * s,
          );
          chip.rotation.y = rand() * Math.PI * 2;
          root.add(chip);
        }
      });
      x += widths[gi] + LAYOUT.groupGap * CHIP_R;
    });
  });
  const box = new THREE.Box3().setFromObject(root);
  const c = box.getCenter(new THREE.Vector3());
  root.position.set(-c.x, 0, -c.z);
  const wrap = new THREE.Group();
  wrap.add(root);
  return wrap;
}

const spin = new THREE.Group();
spin.add(shade(createChip(makeChipTextures(HERO_PALETTE, HERO_TEX, anisotropy)), false));
const upright = new THREE.Group();
upright.rotation.x = Math.PI / 2;
upright.add(spin);
const hero = new THREE.Group();
hero.rotation.order = 'YXZ';
hero.add(upright);

let stack = null;
let stackSeed = null;

const ui = Object.fromEntries(
  ['scene', 'yaw', 'pitch', 'roll', 'fov', 'pad', 'light', 'tiltX', 'tiltY', 'spin', 'seed', 'reroll', 'shadow', 'size', 'export', 'status']
    .map((id) => [id, document.getElementById(id)]),
);
const state = structuredClone(DEFAULTS);
let current = 'stack';
const SLIDERS = ['yaw', 'pitch', 'roll', 'fov', 'pad', 'light', 'tiltX', 'tiltY', 'spin'];
const UNITS = { pad: '%', fov: '°' };

function syncInputs() {
  const s = state[current];
  document.body.dataset.scene = current;
  for (const id of SLIDERS) {
    if (s[id] === undefined) continue;
    ui[id].value = s[id];
    ui[id].previousElementSibling.querySelector('output').textContent = `${Math.round(s[id] * 10) / 10}${UNITS[id] ?? '°'}`;
  }
  ui.shadow.checked = s.shadow;
  if (s.seed !== undefined) ui.seed.value = s.seed;
}

const box = new THREE.Box3();
const sphere = new THREE.Sphere();
let crop = { x: 0, y: 0, w: MEASURE, h: MEASURE };

function layout() {
  const s = state[current];
  turntable.clear();
  if (current === 'stack') {
    if (stackSeed !== s.seed) {
      stack = buildStack(s.seed);
      stackSeed = s.seed;
    }
    turntable.add(stack);
  } else {
    hero.rotation.set(s.tiltX * DEG, s.tiltY * DEG, 0);
    spin.rotation.y = s.spin * DEG;
    turntable.add(hero);
  }
  turntable.rotation.y = s.yaw * DEG;
  turntable.updateMatrixWorld(true);

  box.setFromObject(turntable);
  box.getBoundingSphere(sphere);
  const r = sphere.radius;
  const c = sphere.center;

  ground.visible = s.shadow;
  ground.position.set(c.x, box.min.y, c.z);
  ground.scale.setScalar(r * 30);
  key.castShadow = s.shadow;
  key.position.copy(KEY_OFFSET).applyAxisAngle(THREE.Object3D.DEFAULT_UP, s.light * DEG).setLength(r * 4).add(c);
  key.target.position.copy(c);
  key.target.updateMatrixWorld();
  Object.assign(key.shadow.camera, { left: -r * 2, right: r * 2, top: r * 2, bottom: -r * 2, near: 0.1, far: r * 10 });
  key.shadow.camera.updateProjectionMatrix();

  const half = (s.fov / 2) * DEG;
  const dist = (r / Math.sin(half)) * 1.05;
  const p = s.pitch * DEG;
  camera.fov = s.fov;
  camera.position.set(c.x, c.y + Math.sin(p) * dist, c.z + Math.cos(p) * dist);
  camera.up.set(0, 1, 0);
  camera.lookAt(c);
  camera.rotateZ(s.roll * DEG);
  camera.near = Math.max(0.01, dist - r * 1.5);
  camera.far = dist + r * 40;
}

const pixels = new Uint8Array(MEASURE * MEASURE * 4);
function measure() {
  camera.clearViewOffset();
  camera.aspect = 1;
  camera.updateProjectionMatrix();
  renderer.setSize(MEASURE, MEASURE, false);
  renderer.render(scene, camera);
  gl.readPixels(0, 0, MEASURE, MEASURE, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  let x0 = MEASURE, y0 = MEASURE, x1 = -1, y1 = -1;
  for (let y = 0; y < MEASURE; y++) {
    for (let x = 0; x < MEASURE; x++) {
      if (pixels[(y * MEASURE + x) * 4 + 3] > 3) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return { x: 0, y: 0, w: MEASURE, h: MEASURE };
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const pad = Math.max(w, h) * (state[current].pad / 100) + 1;
  return { x: x0 - pad, y: MEASURE - 1 - y1 - pad, w: w + pad * 2, h: h + pad * 2 };
}

function renderAt(w, h) {
  camera.setViewOffset(MEASURE, MEASURE, crop.x, crop.y, crop.w, crop.h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  renderer.render(scene, camera);
}

function preview() {
  const main = view.parentElement;
  const cs = getComputedStyle(main);
  const availW = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const availH = main.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const k = Math.min(availW / crop.w, availH / crop.h);
  const cssW = Math.max(1, Math.floor(crop.w * k));
  const cssH = Math.max(1, Math.floor(crop.h * k));
  view.style.width = `${cssW}px`;
  view.style.height = `${cssH}px`;
  const dpr = Math.min(window.devicePixelRatio, 2);
  renderAt(Math.round(cssW * dpr), Math.round(cssH * dpr));
}

let queued = false;
function update() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    layout();
    crop = measure();
    preview();
  });
}

for (const id of SLIDERS) {
  ui[id].addEventListener('input', () => {
    state[current][id] = Number(ui[id].value);
    syncInputs();
    update();
  });
}
ui.scene.addEventListener('change', () => {
  current = ui.scene.value;
  syncInputs();
  update();
});
ui.shadow.addEventListener('change', () => {
  state[current].shadow = ui.shadow.checked;
  update();
});
ui.seed.addEventListener('change', () => {
  state.stack.seed = Math.trunc(Number(ui.seed.value)) || 0;
  update();
});
ui.reroll.addEventListener('click', () => {
  state.stack.seed = Math.floor(Math.random() * 1e6);
  syncInputs();
  update();
});
window.addEventListener('resize', update);

let drag = null;
view.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY };
  view.setPointerCapture(e.pointerId);
});
view.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const s = state[current];
  s.yaw = (((s.yaw + (e.clientX - drag.x) * 0.4) % 360) + 360) % 360;
  s.pitch = THREE.MathUtils.clamp(s.pitch + (e.clientY - drag.y) * 0.3, 0, 89);
  drag = { x: e.clientX, y: e.clientY };
  syncInputs();
  update();
});
view.addEventListener('pointerup', () => { drag = null; });
view.addEventListener('pointercancel', () => { drag = null; });

ui.export.addEventListener('click', async () => {
  ui.export.disabled = true;
  ui.status.textContent = 'Rendere …';
  await new Promise((resolve) => requestAnimationFrame(resolve));
  layout();
  crop = measure();
  const size = Number(ui.size.value);
  const k = size / Math.max(crop.w, crop.h);
  const w = Math.round(crop.w * k);
  const h = Math.round(crop.h * k);
  renderAt(w, h);
  const got = `${gl.drawingBufferWidth}×${gl.drawingBufferHeight}`;
  const blob = await new Promise((resolve) => view.toBlob(resolve, 'image/png'));
  preview();
  ui.export.disabled = false;
  if (!blob) {
    ui.status.textContent = 'Export fehlgeschlagen.';
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = current === 'stack' ? 'poster-stack.png' : 'poster-chip.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  ui.status.textContent = got === `${w}×${h}` ? `${w}×${h} px exportiert.` : `Browser-Limit: ${got} statt ${w}×${h} px.`;
});

syncInputs();
update();
