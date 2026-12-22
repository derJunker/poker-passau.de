import * as THREE from 'three';

export const CHIP_R = 1;
export const CHIP_H = 0.2;

const BEVEL = 0.05;
const INSERTS = 8;
const INSERT_ANGLE = 0.26; // angular width of an edge insert, radians
const TAU = Math.PI * 2;

const PALETTES = {
  red:   { base: '#b8121d', insert: '#f1ebdf', inlay: '#8f0d16', inlayHi: '#a8111b', ink: '#f1ebdf' },
  black: { base: '#1c1b1b', insert: '#efe8db', inlay: '#121212', inlayHi: '#252424', ink: '#efe8db' },
  blue:  { base: '#21468f', insert: '#efe8db', inlay: '#183466', inlayHi: '#1f4080', ink: '#efe8db' },
  green: { base: '#17623e', insert: '#efe8db', inlay: '#0f462b', inlayHi: '#155a38', ink: '#efe8db' },
  ivory: { base: '#e9e1d1', insert: '#b8121d', inlay: '#ddd3bf', inlayHi: '#efe8db', ink: '#8f0d16' },
};

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function paletteFrom({ base, insert, ink = insert }) {
  return { base, insert, ink, inlay: shade(base, 0.75), inlayHi: shade(base, 0.9) };
}

export function drawSpade(g, x, y, s, color) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  g.moveTo(0, -1);
  g.bezierCurveTo(0.28, -0.6, 0.95, -0.32, 0.95, 0.14);
  g.bezierCurveTo(0.95, 0.52, 0.5, 0.7, 0.14, 0.44);
  g.quadraticCurveTo(0.2, 0.82, 0.46, 1);
  g.lineTo(-0.46, 1);
  g.quadraticCurveTo(-0.2, 0.82, -0.14, 0.44);
  g.bezierCurveTo(-0.5, 0.7, -0.95, 0.52, -0.95, 0.14);
  g.bezierCurveTo(-0.95, -0.32, -0.28, -0.6, 0, -1);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.restore();
}

// Random numbers are drawn once and reused from a random offset per row: Math.random() per pixel is slow at startup
const NOISE = Float32Array.from({ length: 65536 }, () => Math.random() - 0.5);

export function grain(g, w, h, amount, top = 0) {
  const img = g.getImageData(0, top, w, h);
  const d = img.data;
  for (let y = 0, i = 0; y < h; y++) {
    let k = Math.floor(Math.random() * NOISE.length);
    for (let x = 0; x < w; x++, i += 4) {
      const n = NOISE[k++ & 65535] * amount;
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n;
    }
  }
  g.putImageData(img, 0, top);
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Text centred on the top (reading clockwise) or bottom (reading counter-clockwise) of a circle.
function arcText(g, text, cx, cy, r, top, font, spacing, color) {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const chars = [...text];
  const widths = chars.map((ch) => g.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  const dir = top ? 1 : -1;
  let angle = (top ? -Math.PI / 2 : Math.PI / 2) - dir * (total / 2) / r;
  chars.forEach((ch, i) => {
    const a = angle + dir * (widths[i] / 2) / r;
    g.save();
    g.translate(cx + r * Math.cos(a), cy + r * Math.sin(a));
    g.rotate(a + dir * Math.PI / 2);
    g.fillText(ch, 0, 0);
    g.restore();
    angle += dir * (widths[i] + spacing) / r;
  });
}

function drawFace(p, S) {
  const c = canvas(S, S);
  const g = c.getContext('2d', { willReadFrequently: true });
  const C = S / 2;
  const R = S / 2;

  g.fillStyle = p.base;
  g.fillRect(0, 0, S, S);

  g.fillStyle = p.insert;
  const half = R * Math.tan(INSERT_ANGLE / 2);
  for (let i = 0; i < INSERTS; i++) {
    g.save();
    g.translate(C, C);
    g.rotate((i + 0.5) * TAU / INSERTS);
    g.fillRect(R * 0.78, -half, R * 0.3, half * 2);
    g.restore();
  }

  g.lineWidth = S * 0.008;
  g.strokeStyle = p.insert;
  g.beginPath();
  g.arc(C, C, R * 0.72, 0, TAU);
  g.stroke();

  const inlay = g.createRadialGradient(C, C * 0.85, R * 0.05, C, C, R * 0.66);
  inlay.addColorStop(0, p.inlayHi);
  inlay.addColorStop(1, p.inlay);
  g.fillStyle = inlay;
  g.beginPath();
  g.arc(C, C, R * 0.66, 0, TAU);
  g.fill();

  g.save();
  g.globalAlpha = 0.55;
  g.setLineDash([S * 0.012, S * 0.012]);
  g.lineWidth = S * 0.004;
  g.strokeStyle = p.ink;
  g.beginPath();
  g.arc(C, C, R * 0.6, 0, TAU);
  g.stroke();
  g.restore();

  const font = `700 ${Math.round(S * 0.062)}px "Inter Tight", system-ui, sans-serif`;
  arcText(g, 'ALL-INN', C, C, R * 0.47, true, font, S * 0.02, p.ink);
  arcText(g, 'PASSAU', C, C, R * 0.47, false, font, S * 0.02, p.ink);

  g.fillStyle = p.ink;
  for (const x of [C - R * 0.47, C + R * 0.47]) {
    g.beginPath();
    g.arc(x, C, S * 0.01, 0, TAU);
    g.fill();
  }

  drawSpade(g, C, C, R * 0.2, p.ink);
  grain(g, S, S, 10);
  return c;
}

// Stripes at u = (k + 0.5) / 8 line up with the face inserts at 22.5° + k·45°.
function drawEdge(p, S) {
  const W = S;
  const H = Math.max(32, S / 16);
  const c = canvas(W, H);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = p.base;
  g.fillRect(0, 0, W, H);
  g.fillStyle = p.insert;
  const w = W * (INSERT_ANGLE / TAU);
  for (let i = 0; i < INSERTS; i++) {
    const x = ((i + 0.5) / INSERTS) * W;
    g.fillRect(x - w / 2, 0, w, H);
  }
  grain(g, W, H, 14);
  return c;
}

function toTexture(c, anisotropy) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  return t;
}

export function makeChipTextures(name, size, anisotropy = 1) {
  const p = typeof name === 'string' ? PALETTES[name] : name;
  return {
    face: toTexture(drawFace(p, size), anisotropy),
    edge: toTexture(drawEdge(p, size), anisotropy),
  };
}

let geometry;
function getGeometry() {
  if (geometry) return geometry;
  const r0 = CHIP_R - BEVEL;
  const h2 = CHIP_H / 2;
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r0 + BEVEL * Math.cos(a), -h2 + BEVEL + BEVEL * Math.sin(a)));
  }
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r0 + BEVEL * Math.cos(a), h2 - BEVEL + BEVEL * Math.sin(a)));
  }
  geometry = {
    rim: new THREE.LatheGeometry(pts, 160),
    top: new THREE.CircleGeometry(r0, 160).rotateX(-Math.PI / 2).translate(0, h2, 0),
    bottom: new THREE.CircleGeometry(r0, 160).rotateX(Math.PI / 2).translate(0, -h2, 0),
  };
  return geometry;
}

export function createChip(tex) {
  const geo = getGeometry();
  const surface = { roughness: 0.46, clearcoat: 0.3, clearcoatRoughness: 0.32 };
  const faceMat = new THREE.MeshPhysicalMaterial({ map: tex.face, ...surface });
  const edgeMat = new THREE.MeshPhysicalMaterial({ map: tex.edge, ...surface, roughness: 0.5 });
  const chip = new THREE.Group();
  chip.add(
    new THREE.Mesh(geo.rim, edgeMat),
    new THREE.Mesh(geo.top, faceMat),
    new THREE.Mesh(geo.bottom, faceMat),
  );
  return chip;
}
