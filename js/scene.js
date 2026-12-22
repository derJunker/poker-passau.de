import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap } from 'gsap';
import { CHIP_R, CHIP_H, makeChipTextures, createChip, grain } from './chip.js';

const TAU = Math.PI * 2;
const FOV = 32;
const CAM_Z = 12;

const STAGE_TILT = 0.5;
const STAGE_DROP = 0.25;
const STACK = ['black', 'blue', 'green', 'ivory', 'black', 'blue'];
const STACK_JITTER = [[0.02, -0.01], [-0.025, 0.015], [0.01, 0.025], [-0.015, -0.02], [0.03, 0.005], [-0.01, 0.01]];
const STACK_SCALE = 0.62;
const HOVER = 1.2;
const STAGE_DELAY = 3000; // ms, the intro is over by then

// overscroll at the bottom: chips drop onto side stacks next to the main one; [x, z, max chips]
const SIDE_SLOTS = [[-1.42, 0.12, 5], [1.4, 0.22, 5], [-0.8, -1.24, 4], [0.88, -1.16, 4], [0.45, 1.25, 3]];
const SIDE_COLORS = ['blue', 'black', 'green', 'ivory', 'black'];
const SIDE_ORDER = [];
for (let level = 0; level < 5; level++) {
  SIDE_SLOTS.forEach(([, , max], slot) => { if (level < max) SIDE_ORDER.push(slot); });
}
const OVERSCROLL_STEP = 110;
const DROP_GAP = 0.09;

const GRAVITY = 24;
const RESTITUTION = 0.3;
const KEY_OFFSET = new THREE.Vector3(-3, 8, 6);

const CHANNELS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'spin', 's'];
const HOLD_DRIFT = { y: -0.08, spin: 0.5 };

class Spring {
  constructor(value, stiffness, ratio) {
    this.x = value;
    this.v = 0;
    this.k = stiffness;
    this.c = 2 * Math.sqrt(stiffness) * ratio;
  }
  step(target, dt) {
    this.v += (this.k * (target - this.x) - this.c * this.v) * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

// a generator, like buildStage below: each yield ends one short slice of work
function* makeFeltTexture() {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  const grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grd.addColorStop(0, 'rgba(22, 96, 62, 1)');
  grd.addColorStop(0.45, 'rgba(15, 74, 47, 0.95)');
  grd.addColorStop(0.75, 'rgba(10, 52, 34, 0.5)');
  grd.addColorStop(1, 'rgba(8, 40, 26, 0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(214, 179, 115, 0.35)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(S / 2, S / 2, S * 0.3, 0, TAU);
  g.stroke();
  for (let y = 0; y < S; y += 128) {
    yield;
    grain(g, S, 128, 18, y);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const DUST_SPAN = 16;
const dustVertex = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aAlpha;
  attribute float aSpeed;
  attribute vec3 aColor;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec3 p = position;
    float depth = clamp((p.z + 12.0) / 19.5, 0.0, 1.0);
    float span = ${DUST_SPAN.toFixed(1)};
    p.y = mod(p.y + uScroll * (0.4 + depth * 1.4) + uTime * aSpeed + span * 0.5, span) - span * 0.5;
    p.x += sin(uTime * 0.3 + position.y) * 0.15;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (12.0 / -mv.z);
    vAlpha = aAlpha;
    vColor = aColor;
  }
`;
const dustFragment = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, a * a * vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function makeDust() {
  const COUNT = 260;
  const NEAR = 22;
  const rand = THREE.MathUtils.randFloat;
  const spread = THREE.MathUtils.randFloatSpread;
  const pos = new Float32Array(COUNT * 3);
  const size = new Float32Array(COUNT);
  const alpha = new Float32Array(COUNT);
  const speed = new Float32Array(COUNT);
  const color = new Float32Array(COUNT * 3);
  const warm = new THREE.Color('#f3e6cf');
  const red = new THREE.Color('#ff4a4a');
  const gold = new THREE.Color('#d6b373');
  for (let i = 0; i < COUNT; i++) {
    const near = i < NEAR;
    pos.set([spread(near ? 10 : 34), spread(DUST_SPAN), near ? rand(3, 7.5) : rand(-12, 2)], i * 3);
    size[i] = near ? rand(18, 40) : rand(1.2, 4.5);
    alpha[i] = near ? rand(0.04, 0.1) : rand(0.15, 0.6);
    speed[i] = rand(0.05, 0.25);
    const r = Math.random();
    const c = r < 0.15 ? red : r < 0.4 ? gold : warm;
    color.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
  const mat = new THREE.ShaderMaterial({
    vertexShader: dustVertex,
    fragmentShader: dustFragment,
    uniforms: { uTime: { value: 0 }, uScroll: { value: 0 }, uPixelRatio: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

export function createScene(canvas, { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);

  const key = new THREE.DirectionalLight(0xfff1e0, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 25 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(0xff6a5a, 1.4);
  rim.position.set(-4, 3, -6);
  const fill = new THREE.DirectionalLight(0x9fb4ff, 0.35);
  fill.position.set(5, -2, 4);
  scene.add(key, key.target, rim, fill);

  const anisotropy = renderer.capabilities.getMaxAnisotropy();

  // pivot (world pose) > wobble (landing tilt) > spin (own axis) > chip
  const pivot = new THREE.Group();
  pivot.rotation.order = 'YXZ';
  const wobble = new THREE.Group();
  const spin = new THREE.Group();
  const hero = createChip(makeChipTextures('red', 1024, anisotropy));
  hero.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  spin.add(hero);
  wobble.add(spin);
  pivot.add(wobble);
  scene.add(pivot);

  const stage = new THREE.Group();
  stage.rotation.x = STAGE_TILT;
  scene.add(stage);
  const stackTextures = {};

  // The stage is far below the fold, so it is built in idle time after the intro (or once scrolling starts),
  // and all at once if it comes into view before that (hash links)
  function* buildStage() {
    const felt = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 9),
      new THREE.MeshStandardMaterial({ map: yield* makeFeltTexture(), transparent: true, depthWrite: false, roughness: 1, metalness: 0 }),
    );
    felt.rotation.x = -Math.PI / 2;
    felt.receiveShadow = true;
    stage.add(felt);

    for (const [i, color] of STACK.entries()) {
      yield;
      stackTextures[color] ??= makeChipTextures(color, 512, anisotropy);
      const chip = createChip(stackTextures[color]);
      chip.scale.setScalar(STACK_SCALE);
      chip.position.set(STACK_JITTER[i][0], CHIP_H * STACK_SCALE * (i + 0.5), STACK_JITTER[i][1]);
      chip.rotation.y = i * 2.39;
      chip.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      stage.add(chip);
    }
  }
  const stageBuild = buildStage();
  const whenIdle = window.requestIdleCallback
    ? (fn) => window.requestIdleCallback(fn, { timeout: 200 })
    : (fn) => setTimeout(fn, 16); // Safari
  let stageStarted = false;
  let stageBuilt = false;
  function stepStage() {
    if (stageBuilt) return;
    stageBuilt = stageBuild.next().done;
    whenIdle(stepStage);
  }
  function startStage() {
    if (stageStarted) return;
    stageStarted = true;
    whenIdle(stepStage);
  }
  function finishStage() {
    while (!stageBuilt) stageBuilt = stageBuild.next().done;
  }
  setTimeout(startStage, STAGE_DELAY);

  const side = { chips: [], counts: SIDE_SLOTS.map(() => 0), placed: 0, acc: 0, last: 0, bottom: false };

  function sideChip(i) {
    if (side.chips[i]) return side.chips[i];
    const color = SIDE_COLORS[SIDE_ORDER[i]];
    stackTextures[color] ??= makeChipTextures(color, 512, anisotropy);
    const chip = createChip(stackTextures[color]);
    chip.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    chip.visible = false;
    stage.add(chip);
    side.chips[i] = chip;
    return chip;
  }

  function dropSideChip() {
    const i = side.placed;
    if (i >= SIDE_ORDER.length) return;
    const slot = SIDE_ORDER[i];
    const level = side.counts[slot]++;
    side.placed++;
    const chip = sideChip(i);
    const [x, z] = SIDE_SLOTS[slot];
    const y = CHIP_H * STACK_SCALE * (level + 0.5);
    const spread = THREE.MathUtils.randFloatSpread;
    gsap.killTweensOf([chip.position, chip.rotation, chip.scale]);
    chip.visible = true;
    chip.scale.setScalar(0.001);
    chip.position.set(x + spread(0.06), y - 0.12, z + spread(0.06));
    chip.rotation.set(spread(0.3), Math.random() * TAU, spread(0.3));
    gsap.to(chip.scale, { x: STACK_SCALE, y: STACK_SCALE, z: STACK_SCALE, duration: 0.32, ease: 'back.out(2.2)' });
    gsap.to(chip.position, { y, duration: 0.32, ease: 'back.out(1.6)' });
    gsap.to(chip.rotation, { x: 0, z: 0, y: chip.rotation.y + 0.8, duration: 0.4, ease: 'power2.out' });
  }

  function clearSideChips() {
    const chips = side.chips.slice(0, side.placed);
    side.placed = 0;
    side.acc = 0;
    side.counts.fill(0);
    chips.forEach((chip, i) => {
      gsap.killTweensOf([chip.position, chip.rotation, chip.scale]);
      const opts = { duration: 0.45, ease: 'power2.in', delay: i * 0.012 };
      gsap.to(chip.position, { x: chip.position.x * 1.7, y: chip.position.y + 2 + Math.random(), ...opts });
      gsap.to(chip.rotation, { x: THREE.MathUtils.randFloatSpread(3), y: chip.rotation.y + 3, ...opts });
      gsap.to(chip.scale, { x: 0.001, y: 0.001, z: 0.001, ...opts, onComplete: () => { chip.visible = false; } });
    });
  }

  if (!reduced) {
    const push = (amount) => { if (side.bottom && amount > 0) side.acc = Math.min(side.acc + amount, OVERSCROLL_STEP * 4); };
    let touchY = 0;
    window.addEventListener('wheel', (e) => push(e.deltaY * (e.deltaMode === 1 ? 16 : 1)), { passive: true });
    window.addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      const y = e.touches[0].clientY;
      push((touchY - y) * 1.5);
      touchY = y;
    }, { passive: true });
    window.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'PageDown', 'End', ' '].includes(e.key)) push(OVERSCROLL_STEP);
    });
  }

  const restY = CHIP_H * STACK_SCALE * (STACK.length + 0.5);
  const hoverY = restY + HOVER;

  // reduced motion: no drifting particles
  const dust = reduced ? null : makeDust();
  if (dust) scene.add(dust);

  const glow = document.querySelector('.glow');
  const dofEls = [...document.querySelectorAll('[data-dof]')];

  const view = { w: 1, h: 1, halfW: 1, halfH: 1, m: 1, max: 1, lift: 0, mobile: false };

  // the canvas spans the large viewport; the hero is centred in the small one (toolbar shown)
  const svh = document.createElement('div');
  svh.style.cssText = 'position:fixed;top:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  document.body.append(svh);
  let frames = [];
  let padDocY = 0;

  const toWorldY = (viewportY) => (0.5 - viewportY / view.h) * 2 * view.halfH;

  function centerOf(selector) {
    const r = document.querySelector(selector).getBoundingClientRect();
    return THREE.MathUtils.clamp(r.top + window.scrollY + r.height / 2 - view.h / 2, 0, view.max);
  }

  function buildFrames() {
    const vh = view.h;
    const mob = view.mobile;
    const pick = (desktop, mobile) => (mob ? mobile : desktop);
    return [
      {
        at: 0, hold: 0, drift: {},
        state: { x: 0, y: pick(-0.02, 0.04) + view.lift, z: 0, rx: 1.18, ry: -0.32, rz: 0.16, spin: 0, s: 1.12 },
      },
      {
        at: centerOf('#wir'), hold: vh * 0.2,
        state: { x: pick(0.5, 0.15), y: pick(-0.04, 0.5), z: 0, rx: 1.42, ry: -0.82, rz: 0.38, spin: 2.2, s: pick(0.95, 0.8) },
      },
      {
        at: centerOf('.marquee'), hold: vh * 0.08,
        state: { x: 0, y: 0, z: pick(2.6, 1.6), rx: 1.5 * Math.PI + 0.12, ry: 0.22, rz: -0.12, spin: 3.4, s: 1 },
      },
      {
        at: centerOf('#spielabende'), hold: vh * 0.2,
        state: { x: pick(-0.5, -0.15), y: pick(0.02, 0.5), z: 0, rx: TAU + 1.36, ry: 0.78, rz: -0.34, spin: 5, s: pick(0.95, 0.8) },
      },
      {
        at: centerOf('#faq'), hold: Math.max(vh * 0.2, (document.querySelector('#faq').offsetHeight - vh) / 2),
        state: { x: pick(0.5, 0.15), y: pick(-0.04, 0.5), z: 0, rx: TAU + 1.42, ry: TAU - 0.82, rz: 0.38, spin: 6.2, s: pick(0.95, 0.8) },
      },
      {
        at: view.max, hold: 0, drift: {}, live: true, eases: { y: 'power1.in' },
        state: { x: 0, y: 0, z: 0, rx: TAU + STAGE_TILT, ry: 2 * TAU, rz: 0, spin: 7.4, s: STACK_SCALE },
      },
    ].map((f) => {
      const drift = f.drift ?? HOLD_DRIFT;
      const ease = gsap.parseEase(f.ease ?? 'power2.inOut');
      const eases = {};
      for (const ch of CHANNELS) eases[ch] = f.eases?.[ch] ? gsap.parseEase(f.eases[ch]) : ease;
      return { ...f, drift, eases, a0: Math.max(0, f.at - f.hold), a1: Math.min(view.max, f.at + f.hold) };
    });
  }

  const sampled = {};
  function sample(s) {
    let i = 0;
    while (i < frames.length - 1 && s > frames[i].a1) {
      if (s < frames[i + 1].a0) {
        const from = frames[i];
        const to = frames[i + 1];
        const u = (s - from.a1) / (to.a0 - from.a1);
        for (const ch of CHANNELS) {
          const a = from.state[ch] + (from.drift[ch] ?? 0) / 2;
          const b = to.state[ch] - (to.drift[ch] ?? 0) / 2;
          sampled[ch] = a + (b - a) * to.eases[ch](u);
        }
        sampled.end = i + 1 === frames.length - 1 ? u : 0;
        return sampled;
      }
      i++;
    }
    const f = frames[i];
    const u = f.a1 > f.a0 ? (s - f.a0) / (f.a1 - f.a0) : 0.5;
    for (const ch of CHANNELS) sampled[ch] = f.state[ch] + (f.drift[ch] ?? 0) * (u - 0.5);
    sampled.end = i === frames.length - 1 ? 1 : 0;
    return sampled;
  }

  function layout() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w !== view.w || h !== view.h) {
      view.w = w;
      view.h = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    view.lift = 1 - svh.offsetHeight / view.h;
    view.halfH = CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    view.halfW = view.halfH * camera.aspect;
    view.m = THREE.MathUtils.clamp(view.halfW / 4.2, 0.55, 1);
    view.mobile = camera.aspect < 0.8;
    view.max = Math.max(1, document.documentElement.scrollHeight - view.h);
    const pad = document.querySelector('.pad').getBoundingClientRect();
    padDocY = pad.top + window.scrollY + pad.height / 2;
    stage.scale.setScalar(view.m);
    if (dust) dust.material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    frames = buildFrames();
    dirty = true;
  }

  const springs = {
    x: new Spring(0, 55, 0.72),
    y: new Spring(0, 55, 0.72),
    z: new Spring(0, 55, 0.72),
    rx: new Spring(0, 42, 0.78),
    ry: new Spring(0, 42, 0.78),
    rz: new Spring(0, 42, 0.78),
    spin: new Spring(0, 30, 0.9),
    s: new Spring(1, 60, 0.9),
  };
  const intro = { y: 0, rx: 0, spin: 0, blur: 0 };
  const land = { drop: 0, v: 0, amp: 0, phase: 0, settled: 0 };

  const up = new THREE.Vector3();
  const hover = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const projected = new THREE.Vector3();
  let time = 0;
  let lastScroll = window.scrollY;
  let scrollVel = 0;
  let spinDrift = 0;
  let lastBlur = -1;
  let lastDof = -1;
  let dirty = true;

  function snapToTarget() {
    const t = sample(window.scrollY);
    springs.x.x = t.x * view.halfW;
    springs.y.x = t.y * view.halfH;
    for (const ch of ['z', 'rx', 'ry', 'rz', 'spin', 's']) springs[ch].x = t[ch];
  }

  // reduced motion: the chip stays in the title's gap and scrolls away with the hero, like page content
  function placeStatic(scroll) {
    const f = frames[0].state;
    pivot.position.set(f.x * view.halfW, f.y * view.halfH + (scroll / view.h) * 2 * view.halfH, f.z);
    pivot.rotation.set(f.rx, f.ry, f.rz);
    spin.rotation.y = f.spin;
    pivot.scale.setScalar(f.s * view.m);
  }

  function tick(dt) {
    time += dt;
    const scroll = window.scrollY;
    if (reduced && !dirty && scroll === lastScroll) return;
    dirty = false;
    scrollVel += ((scroll - lastScroll) / dt - scrollVel) * Math.min(1, dt * 8);
    lastScroll = scroll;

    // stage follows its DOM anchor like page content
    const padViewportY = padDocY - scroll;
    const stageVisible = padViewportY < view.h * 1.8;
    if (stageVisible) finishStage();
    else if (scroll > 0) startStage();
    stage.visible = stageVisible;
    renderer.shadowMap.autoUpdate = stageVisible;
    stage.position.set(0, toWorldY(padViewportY) - STAGE_DROP * view.m, 0);
    stage.updateMatrixWorld();
    up.set(0, 1, 0).applyQuaternion(stage.quaternion);

    if (reduced) {
      placeStatic(scroll);
    } else {
      const last = frames[frames.length - 1];
      hover.set(0, hoverY, 0);
      stage.localToWorld(hover);
      last.state.x = hover.x / view.halfW;
      last.state.y = hover.y / view.halfH;
      last.state.z = hover.z;

      const t = sample(scroll);
      const calm = 1 - t.end;
      const atBottom = scroll >= view.max - 6;
      land.settled += ((atBottom ? 1 : 0) - land.settled) * Math.min(1, dt * 4);
      side.bottom = atBottom && land.settled > 0.8;
      if (!atBottom && side.placed) clearSideChips();
      if (!side.bottom) side.acc = 0;
      if (side.acc >= OVERSCROLL_STEP && time - side.last >= DROP_GAP) {
        side.acc -= OVERSCROLL_STEP;
        side.last = time;
        dropSideChip();
      }
      spinDrift += dt * 0.35 * (1 - land.settled);
      const flutter = THREE.MathUtils.clamp(scrollVel * 0.00012, -0.35, 0.35) * calm;

      springs.x.step(t.x * view.halfW, dt);
      springs.y.step(t.y * view.halfH + Math.sin(time * 1.1) * 0.07 * calm, dt);
      springs.z.step(t.z, dt);
      springs.rx.step(t.rx + flutter + Math.sin(time * 0.7) * 0.05 * calm, dt);
      springs.ry.step(t.ry + Math.sin(time * 0.5) * 0.06 * calm, dt);
      springs.rz.step(t.rz + flutter * 0.4 + Math.cos(time * 0.9) * 0.04 * calm, dt);
      springs.spin.step(t.spin + spinDrift, dt);
      springs.s.step(t.s, dt);

      // landing: 1-D drop along the stage's up axis, in stage-local units
      pos.set(springs.x.x, springs.y.x + intro.y * view.halfH, springs.z.x);
      const localY = projected.copy(pos).sub(stage.position).dot(up) / view.m;
      if (atBottom) {
        land.v += GRAVITY * dt;
      } else {
        land.v += (-60 * land.drop - 2 * Math.sqrt(60) * 0.95 * land.v) * dt;
      }
      land.drop += land.v * dt;
      const contact = restY + CHIP_R * STACK_SCALE * Math.sin(land.amp);
      if (localY - land.drop < contact) {
        land.drop = localY - contact;
        if (land.v > 0) {
          const impact = land.v;
          land.v = impact > 0.9 ? -impact * RESTITUTION : 0;
          if (impact > 1.5) land.amp = Math.max(land.amp, Math.min(0.26, impact * 0.03));
        }
      }

      // Euler-disk wobble: precessing tilt, decaying amplitude, rising frequency
      if (land.amp > 0.0005) {
        land.phase += Math.min(42, 2.6 / Math.sqrt(land.amp)) * dt;
        land.amp = atBottom
          ? Math.max(0, land.amp - dt * (0.03 + land.amp * 1.1))
          : land.amp * Math.exp(-dt * 6);
      } else {
        land.amp = 0;
      }
      wobble.rotation.set(land.amp * Math.cos(land.phase), 0, land.amp * Math.sin(land.phase));

      pivot.position.copy(pos).addScaledVector(up, -land.drop * view.m);
      pivot.rotation.set(springs.rx.x + intro.rx, springs.ry.x, springs.rz.x);
      spin.rotation.y = springs.spin.x + intro.spin;
      pivot.scale.setScalar(springs.s.x * view.m);
    }

    key.position.copy(stage.position).add(KEY_OFFSET);
    key.target.position.copy(stage.position);
    key.target.updateMatrixWorld();

    if (dust) {
      dust.material.uniforms.uTime.value = time;
      dust.material.uniforms.uScroll.value = (scroll / view.h) * 2 * view.halfH;
    }

    if (glow) {
      projected.copy(pivot.position).project(camera);
      const gx = (projected.x * 0.5 + 0.5) * view.w;
      const gy = (-projected.y * 0.5 + 0.5) * view.h;
      const gs = pivot.scale.x * (CAM_Z / (CAM_Z - pivot.position.z));
      glow.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0) scale(${gs.toFixed(3)})`;
      glow.style.opacity = '1';
    }

    if (reduced) {
      renderer.render(scene, camera);
      return;
    }

    const dof = Math.round(THREE.MathUtils.clamp((springs.z.x - 0.6) * 2.4, 0, 7) * 10) / 10;
    if (dof !== lastDof) {
      for (const el of dofEls) el.style.filter = dof > 0 ? `blur(${dof}px)` : '';
      lastDof = dof;
    }

    const speed = Math.hypot(springs.x.v, springs.y.v, springs.z.v);
    const blur = Math.round((intro.blur + THREE.MathUtils.clamp((speed - 3) * 0.35, 0, 2.5)) * 10) / 10;
    if (blur !== lastBlur) {
      canvas.style.filter = blur > 0 ? `blur(${blur}px)` : '';
      lastBlur = blur;
    }

    renderer.render(scene, camera);
  }

  function playIntro() {
    if (reduced) return gsap.timeline();
    Object.assign(intro, { y: 2.6, rx: -2.8, spin: -3.5, blur: 12 });
    return gsap.timeline()
      .to(intro, { y: 0, duration: 1.8, ease: 'back.out(1.2)' }, 0)
      .to(intro, { rx: 0, duration: 2.1, ease: 'power3.out' }, 0)
      .to(intro, { spin: 0, duration: 2.4, ease: 'power3.out' }, 0)
      .to(intro, { blur: 0, duration: 1.3, ease: 'power2.out' }, 0.1);
  }

  layout();
  snapToTarget();
  window.addEventListener('resize', layout);
  gsap.ticker.add((_, deltaTime) => tick(Math.min(Math.max(deltaTime, 1) / 1000, 1 / 30)));

  return { layout, playIntro };
}
