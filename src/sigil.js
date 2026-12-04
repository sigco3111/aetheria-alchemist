// Animated sigil (magic circle) shader.
// Adapted from Ultra Elements by Humpalumps (MIT), src/vfx/Sigils.js, as used in sigco3111/swallow-the-world (MIT).
// Copyright (c) 2026 Humpalumps. See CREDITS.md. The SDF pattern code below is that project's; the material wrapper is new.
import * as THREE from 'three';
const COMMON = `
#define PI 3.14159265359
float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec4 hash41(float p) { vec4 p4 = fract(vec4(p) * vec4(0.1031, 0.1030, 0.0973, 0.1099)); p4 += dot(p4, p4.wzxy + 33.33); return fract((p4.xxyz + p4.yzzw) * p4.zywx); }
`;
const SIGIL_GLSL = /* glsl */`
float sgSat(float x) { return clamp(x, 0.0, 1.0); }
float sgSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
float sgCircle(vec2 p, vec2 c, float r) { return abs(length(p - c) - r); }
// arc of radius r about c, from angle a0 (radians, from +x towards +y) over da
float sgArc(vec2 p, vec2 c, float r, float a0, float da) {
  vec2 q = p - c;
  if (mod(atan(q.y, q.x) - a0, 2.0 * PI) < da) return abs(length(q) - r);
  return min(length(q - r * vec2(cos(a0), sin(a0))), length(q - r * vec2(cos(a0 + da), sin(a0 + da))));
}
// 12 runes (futhark-like, own shapes). Cell x in [-0.5, 0.5], y in [-1, 1]; distance to the strokes.
float sigilGlyph(int id, vec2 p) {
  float d = 1e3;
#define S(ax, ay, bx, by) d = min(d, sgSeg(p, vec2(ax, ay), vec2(bx, by)))
  switch (id) {
    case 0: S(-0.25, -0.9, -0.25, 0.9); S(-0.25, 0.15, 0.35, 0.6); S(-0.25, -0.35, 0.35, 0.1); break;
    case 1: S(0.0, -0.9, 0.0, 0.9); S(0.0, 0.9, -0.38, 0.45); S(0.0, 0.9, 0.38, 0.45); break;
    case 2: S(0.0, 0.85, 0.4, 0.0); S(0.4, 0.0, 0.0, -0.85); S(0.0, -0.85, -0.4, 0.0); S(-0.4, 0.0, 0.0, 0.85); break;
    case 3: S(0.0, -0.9, 0.0, 0.9); d = min(d, sgCircle(p, vec2(0.0, 0.3), 0.28)); break;
    case 4: S(-0.3, 0.85, 0.3, 0.3); S(0.3, 0.3, -0.3, -0.3); S(-0.3, -0.3, 0.3, -0.85); break;
    case 5: S(0.0, -0.9, 0.0, 0.9); S(0.0, 0.2, -0.4, 0.8); S(0.0, 0.2, 0.4, 0.8); break;
    case 6: d = sgArc(p, vec2(0.12, 0.0), 0.55, 0.5 * PI, PI); d = min(d, sgCircle(p, vec2(0.12, 0.0), 0.08)); break;
    case 7: S(-0.35, -0.9, -0.35, 0.9); S(0.35, -0.9, 0.35, 0.9); S(-0.35, 0.3, 0.35, -0.3); break;
    case 8: S(-0.4, -0.8, -0.4, 0.8); S(0.4, -0.8, 0.4, 0.8); S(-0.4, 0.8, 0.4, -0.8); S(-0.4, -0.8, 0.4, 0.8); break;
    case 9: d = sgCircle(p, vec2(0.0), 0.42); S(0.0, -0.8, 0.0, 0.8); S(-0.42, 0.0, 0.42, 0.0); break;
    case 10: S(0.0, 0.85, 0.38, 0.35); S(0.38, 0.35, 0.0, -0.15); S(0.0, -0.15, -0.38, 0.35); S(-0.38, 0.35, 0.0, 0.85);
             S(-0.25, 0.18, 0.35, -0.9); S(0.25, 0.18, -0.35, -0.9); break;
    default: S(0.35, 0.8, -0.3, 0.0); S(-0.3, 0.0, 0.35, -0.8); S(0.05, 0.0, 0.42, 0.0); break;
  }
#undef S
  return d;
}

float gSgPx;     // pixel footprint for the helpers below
float gSgCore;   // set by sigilPattern: white-hot inner filament coverage (energy-normalised)
float gSgDist;   // set by sigilPattern: distance to the nearest revealed stroke (plane units)
// smooth periodic value noise: period in cells
float sgNoise(float x, float period) {
  float i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(hash11(mod(i, period) + 0.37), hash11(mod(i + 1.0, period) + 0.37), f);
}
// add one stroke: d distance, w half width, k brightness (0 = not revealed). acc.z: the inner 35%
// of the stroke, the incandescent core (also never thinner than ~0.5 px, energy-scaled instead)
void sgLine(float d, float w, float k, inout vec3 acc) {
  if (k <= 0.0) return;
  float we = max(w, gSgPx * 0.6);
  acc.x = max(acc.x, sgSat((we - d) / gSgPx + 0.5) * (w / we) * k);
  acc.y = min(acc.y, d);
  float wc = 0.35 * w, wce = max(wc, gSgPx * 0.5);
  acc.z = max(acc.z, sgSat((wce - d) / gSgPx + 0.5) * (wc / wce) * k);
}
// grinder sparks thrown off the outer ring: one per angular slot and cycle (~30% of slots fire),
// born on the ring, flying out (dir 1) or in (dir -1), slanted along the spin, as short streaks
float sgSparks(float r, float cw, float time, float seed, float dir) {
  const float n = 96.0;
  float a = cw * n, cell = floor(a);
  vec4 h = hash41(cell * 1.618 + seed * 7.31);
  float t = time / (0.3 + 0.45 * h.x) + h.y * 17.0;
  float ph = fract(t);
  if (hash11(floor(t) * 3.17 + cell * 0.71 + seed) > 0.3) return 0.0;
  float v = (r - 1.0) * dir - 0.004 - ph * (0.03 + 0.07 * h.z);    // radial: 0 at the spark head
  float u = (fract(a) - 0.5 - (h.w - 0.5) * 0.5) * 6.2832 * r / n + v * 0.6;   // tangential, slanted
  float len = 0.012 + 0.03 * ph;                                    // the streak grows as it speeds up
  float d = length(vec2(u, max(v, 0.0) + max(-v - len, 0.0)));
  float w = 0.0022, we = max(w, gSgPx * 0.6);
  float k = 1.0 - ph;
  return sgSat((we - d) / gSgPx + 0.5) * (w / we) * k * k * 2.5;
}
// clockwise sweep mask: visible where cw < p (p >= 1: whole ring, no seam)
float sgSweep(float p, float cw, float r) { return p >= 1.0 ? 1.0 : sgSat((p - cw) * 6.2832 * r / gSgPx + 0.5); }
vec2 sgPolar(float r, float cw) { float a = cw * 6.2832; return r * vec2(sin(a), -cos(a)); }
float sgPen(vec2 q, float r, float p) {
  if (p <= 0.0 || p >= 1.0) return 0.0;
  vec2 e = q - sgPolar(r, p);
  return exp(-dot(e, e) * 2500.0);
}
// ring drawn clockwise from north up to p: a true arc SDF (round caps, seamless halo)
void sgRing(vec2 q, float r, float cw, float R, float w, float p, float k, inout vec3 acc, inout float front) {
  if (p <= 0.0) return;
  float d = p >= 1.0 || cw <= p ? abs(r - R) : min(length(q - vec2(0.0, -R)), length(q - sgPolar(R, p)));
  sgLine(d, w, k, acc);
  front += sgPen(q, R, p);
}
// rune band: n cells centred on radius rc, half height hh; rotates with rot (radians)
void sgRunes(float r, float cw, float rot, float n, float rc, float hh, float seed, float p, float time, float glitch, inout vec3 acc) {
  if (abs(r - rc) > hh * 1.3) return;
  float a = fract(cw + rot / 6.2832) * n;
  float cell = floor(a);
  vec2 g = vec2((fract(a) - 0.5) * (6.2832 * rc / n) / hh, (r - rc) / hh);
  int id = int(hash11(cell * 7.31 + seed * 13.7) * 12.0);
  float at = (cell + 0.5) / n;                   // where the pen passes this rune
  float on = sgSat((p - at) * n * 2.0 + 0.5);
  float flash = 1.0 + 1.5 * exp(-max(p - at, 0.0) * n * 1.2) * on;
  float pulse = 0.75 + 0.5 * pow(0.5 + 0.5 * sin(time * 2.2 - cell * 0.9), 6.0);
  if (glitch > 0.0) pulse *= step(0.12, hash11(cell + floor(time * 9.0) * 3.1));   // void: runes drop out
  sgLine(sigilGlyph(id, g) * hh, 0.07 * hh, on * flash * pulse, acc);
}
// star polygon {n/k} on radius R, g closed strokes, each drawn chord after chord as p goes 0 -> 1
void sgStar(vec2 q, float R, int n, int k, int g, float rot, float p, float w, inout vec3 acc, inout float front) {
  if (p <= 0.0 || dot(q, q) > (R + 0.03) * (R + 0.03)) return;
  int per = n / g;
  float st = 6.2832 * float(k) / float(n);
  mat2 step_ = mat2(cos(st), sin(st), -sin(st), cos(st));   // one chord further round
  for (int s = 0; s < g; s++) {
    float a0 = rot + 6.2832 * float(s) / float(n);
    vec2 A = R * vec2(sin(a0), -cos(a0));
    for (int m = 0; m < per; m++) {
      float cp = sgSat(p * float(per) - float(m));
      if (cp <= 0.0) break;
      vec2 B = step_ * A;
      vec2 E = mix(A, B, cp);
      sgLine(sgSeg(q, A, E), w, 1.0, acc);
      if (cp < 1.0) front += exp(-dot(q - E, q - E) * 2500.0);
      A = B;
    }
  }
}
// n radial strokes from r0 to r1 (every major-th one longer by ext)
void sgSpokes(float r, float cw, float rot, float n, float r0, float r1, float major, float ext, float w, float k, inout vec3 acc) {
  float a = fract(cw + rot / 6.2832) * n;
  float i = floor(a + 0.5);
  float lo = mod(i, major) < 0.5 ? r0 - ext : r0;
  float t = (a - i) * 6.2832 * r / n;
  sgLine(length(vec2(t, max(max(lo - r, r - r1), 0.0))), w, k, acc);
}

vec3 sigilPattern(vec2 q, float px, int style, float reveal, float rot, float seed, float time) {
  gSgPx = max(px, 1e-4);
  float r = length(q);
  float cw = fract(atan(q.x, -q.y) / 6.2832);   // 0 at "north", clockwise seen from the normal side
  float pO = sgSat(reveal / 0.35), pR = sgSat((reveal - 0.12) / 0.45), pI = sgSat((reveal - 0.3) / 0.35);
  float pS = sgSat((reveal - 0.42) / 0.4), pC = sgSat((reveal - 0.7) / 0.3);
  vec3 acc = vec3(0.0, 1e3, 0.0);
  float front = 0.0;
  if (style == 2 ? (r > 0.86 && r < 1.01) : r > 0.99) front += sgSparks(r, cw, time, seed, style == 2 ? -1.0 : 1.0) * pO;
  // energy running round the rings
  float shimmer = 0.85 + 0.3 * sin(cw * 56.5 + r * 30.0 - time * 3.0) * sin(cw * 31.4 - time * 1.7);
  if (style == 0) {          // holy: double ring, runes, ticks, hexagram, sunburst
    sgRing(q, r, cw, 1.0, 0.010, pO, shimmer, acc, front);
    sgRing(q, r, cw, 0.965, 0.0035, pO, 1.0, acc, front);
    sgRing(q, r, cw, 0.82, 0.004, pR, 1.0, acc, front);
    sgRunes(r, cw, rot, 16.0, 0.89, 0.042, seed, pR, time, 0.0, acc);
    if (r > 0.77 && r < 0.815) sgSpokes(r, cw, rot, 72.0, 0.79, 0.81, 6.0, 0.012, 0.0022, sgSweep(pR, cw, 0.8), acc);
    sgRing(q, r, cw, 0.76, 0.003, pI, 1.0, acc, front);
    sgStar(q, 0.76, 6, 2, 2, -rot * 0.6, pS, 0.0045, acc, front);
    sgRing(q, r, cw, 0.38, 0.004, pI, 1.0, acc, front);
    if (r < 0.36) sgSpokes(r, cw, -rot * 0.6, 24.0, 0.17, 0.33, 2.0, -0.06, 0.003, pC, acc);
    sgRing(q, r, cw, 0.12, 0.006, pC, 1.0, acc, front);
    sgLine(max(r - 0.03, 0.0), 0.006, pC, acc);
  } else if (style == 1) {   // arcane: dashed counter ring, two rune bands, heptagram
    sgRing(q, r, cw, 1.0, 0.009, pO, shimmer, acc, front);
    float dash = step(fract(cw * 48.0 - time * 0.12), 0.6);
    sgLine(abs(r - 0.972), 0.0035, sgSweep(pO, cw, 0.972) * dash, acc);
    sgRing(q, r, cw, 0.94, 0.003, pR, 1.0, acc, front);
    sgRing(q, r, cw, 0.83, 0.004, pR, 1.0, acc, front);
    sgRunes(r, cw, rot, 20.0, 0.885, 0.038, seed, pR, time, 0.0, acc);
    sgRing(q, r, cw, 0.8, 0.003, pI, 1.0, acc, front);
    sgStar(q, 0.8, 7, 2, 1, -rot * 0.5, pS, 0.004, acc, front);
    sgRing(q, r, cw, 0.5, 0.004, pI, 1.0, acc, front);
    sgRing(q, r, cw, 0.42, 0.0025, pC, 1.0, acc, front);
    sgRunes(r, cw, -rot * 1.4, 8.0, 0.36, 0.05, seed + 3.0, pC, time, 0.0, acc);
    sgRing(q, r, cw, 0.3, 0.0025, pC, 1.0, acc, front);
    sgStar(q, 0.2, 4, 1, 1, rot, pC, 0.004, acc, front);
    sgLine(max(r - 0.025, 0.0), 0.006, pC, acc);
  } else {                   // void: broken ring, glitching runes, octagram, inward spiral arms
    float gap = step(sin(cw * 31.4159 + rot * 3.0), 0.82);
    sgLine(abs(r - 1.0), 0.011, sgSweep(pO, cw, 1.0) * gap * shimmer, acc);
    front += sgPen(q, 1.0, pO);
    sgRing(q, r, cw, 0.95, 0.003, pO, 1.0, acc, front);
    sgRing(q, r, cw, 0.81, 0.004, pR, 1.0, acc, front);
    sgRunes(r, cw, rot, 12.0, 0.88, 0.046, seed, pR, time, 1.0, acc);
    sgStar(q, 0.78, 8, 3, 1, -rot * 0.4, pS, 0.004, acc, front);
    if (r > 0.1 && r < 0.66) {
      // 5 logarithmic arms (theta = 2.2 ln r), turning inwards; distance across the arm
      float arms = 5.0, k = 2.2;
      float ph = fract(cw - k * log(r) / 6.2832 + time * 0.08 + rot / 6.2832) * arms;
      float d = abs(fract(ph) - 0.5) * 6.2832 * r / arms / sqrt(1.0 + k * k);
      sgLine(d, 0.0035 * smoothstep(0.1, 0.25, r) * smoothstep(0.66, 0.45, r), pI, acc);
    }
    sgRing(q, r, cw, 0.3, 0.003, pI, 1.0, acc, front);
    sgRing(q, r, cw, 0.1, 0.008, pC, 1.4, acc, front);
  }
  // hot knots of energy streaming round the circle (two periodic octaves along the angle, drifting
  // opposite ways) and a slow whole-sigil flicker: the strokes burn unevenly, never a flat colour
  float flow = sgNoise(cw * 24.0 - time * 1.7 + seed, 24.0) * 0.65 + sgNoise(cw * 80.0 + time * 4.1 + r * 13.0 + seed, 80.0) * 0.35;
  float energy = (0.45 + 1.15 * flow * flow) * (0.9 + 0.2 * sgNoise(time * 7.0 + seed * 3.0, 4096.0));
  gSgCore = acc.z * energy;
  gSgDist = acc.y;
  // halo from the union distance + a wide glow hugging the outer ring + faint inner fill
  float halo = (exp(-acc.y / 0.012) * 0.3 + exp(-acc.y / 0.05) * 0.07) * step(acc.y, 1e2);
  halo += 0.12 * exp(-abs(r - 1.0) / 0.04) * pO;
  return vec3(acc.x * mix(1.0, energy, 0.75), halo * mix(1.0, energy, 0.5), front);
}
`;

const VERT = `
out vec2 vQ;
void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `
in vec2 vQ;
out vec4 fragColor;
uniform float uTime; uniform vec3 uCol; uniform float uReveal; uniform float uStyle; uniform float uRot; uniform float uSeed;
void main() {
  float r = length(vQ);
  if (r > 1.1) discard;
  float px = length(fwidth(vQ)) * 0.7071;
  vec3 s = sigilPattern(vQ, px, int(uStyle + 0.5), uReveal, uRot, uSeed, uTime);
  if (s.x + s.y + s.z < 0.003) discard;
  vec3 c = uCol; float peak = max(c.r, max(c.g, c.b));
  vec3 deep = c * c / max(peak, 1e-4);
  vec3 disp = exp(min(gSgDist, 0.15) / 0.04 * vec3(0.3, 0.0, -0.3));
  vec3 col = vec3(peak) * gSgCore * 2.2 + mix(c, vec3(peak), 0.12) * s.x * 1.1 + mix(c, deep, 0.45) * s.y * disp + vec3(peak) * s.z * 1.5;
  fragColor = vec4(col, 1.0);
}`;
const STYLES = { holy: 0, arcane: 1, void: 2 };
const mats = [];
export function updateSigils(time) { for (const m of mats) { m.uniforms.uTime.value = time; m.uniforms.uRot.value = time * 0.3; } }
/** Plane of radius r (metres) lying flat; returns { mesh, mat } where mat.uniforms.uReveal/uCol can be animated. */
export function makeSigil({ radius = 1.5, style = 'arcane', color = new THREE.Color('#8fe6ff'), intensity = 1.2, seed = 1 } = {}) {
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { uTime: { value: 0 }, uCol: { value: new THREE.Vector3(color.r * intensity, color.g * intensity, color.b * intensity) }, uReveal: { value: 1 }, uStyle: { value: STYLES[style] ?? 1 }, uRot: { value: 0 }, uSeed: { value: seed } },
    vertexShader: VERT, fragmentShader: COMMON + SIGIL_GLSL + FRAG,
    transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  mats.push(mat);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), mat); mesh.scale.setScalar(radius);
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.04;
  return { mesh, mat };
}
