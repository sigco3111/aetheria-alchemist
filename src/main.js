import * as THREE from 'three';
import { makeSigil, updateSigils } from './sigil.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const VERSION = 'v0.4.5';
const $ = (id) => document.getElementById(id);
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const qs = new URLSearchParams(location.search);

// ---------------------------------------------------------------- config
const R = 13, SPACING = 36;
const ISLANDS = [
  { name: '1. 초원 하늘섬', sub: '튜토리얼 · 이끼 낀 초원', ground: 0x6d7385, rim: 0x59d2ff, crystal: 0x4cc8ff, value: 4, sky: 'day', fog: 0x2a3f66, light: 0xdfeaff, meteor: 0 },
  { name: '2. 서리 하늘섬', sub: '미끄러운 빙판 · 낙석 주의', ground: 0xa9d3e8, rim: 0xbff0ff, crystal: 0x9ff3ff, value: 9, sky: 'day', fog: 0x16304a, light: 0xe8f6ff, meteor: 7 },
  { name: '3. 화염 하늘섬', sub: '고가 수정 · 낙석 빈번', ground: 0x5a3b36, rim: 0xff6a2a, crystal: 0xff5a3a, value: 20, sky: 'day', fog: 0x4a2a30, light: 0xffd2b0, meteor: 5.5 },
  { name: '4. 요정 하늘섬', sub: '발광 포자 · 골렘 효율 UP', ground: 0x3b5a55, rim: 0xb86bff, crystal: 0xc36bff, value: 42, sky: 'day', fog: 0x2a1f4a, light: 0xe6d0ff, meteor: 4.3, robotBonus: 1.5 },
  { name: '5. 비행선 부두', sub: '비행선을 띄우세요', ground: 0x7a7f8f, rim: 0xffd04a, crystal: 0xffdc4a, value: 90, sky: 'day', fog: 0x2a3550, light: 0xfff2d8, meteor: 3.4 },
];
const BRIDGE_COST = [150, 600, 2000, 5500];
const ROCKET_COST = 14000;
const BASE_CAP = 10, CAP_STEP = 6, CAP_MAX_LV = 8;
const BASE_SPEED = 5.2, SPEED_STEP = 0.55, SPEED_MAX_LV = 5;
const MAX_ROBOTS_PER_ISLAND = 4;
const costCap = (lv) => Math.round(50 * Math.pow(1.9, lv));
const costSpeed = (lv) => Math.round(90 * Math.pow(2.1, lv));
const costRobot = (n) => Math.round(70 * Math.pow(1.75, n));
const CRYSTALS_PER_ISLAND = 16, RESPAWN = 6;

// ---------------------------------------------------------------- state
const SAVE_KEY = 'moondust-outpost.v1';
const fresh = () => ({ money: 0, capLv: 0, speedLv: 0, robots: [0, 0, 0, 0, 0], bridges: [false, false, false, false], rocketPaid: false, time: 0, mined: 0, sold: 0, earned: 0, contracts: 0, hits: 0, island: 0, done: false, tree: {}, story: {} });
let S = fresh();
function loadSave() { try { const j = JSON.parse(localStorage.getItem(SAVE_KEY)); if (j && j.v === 1) { S = Object.assign(fresh(), j.s); return true; } } catch (e) {} return false; }
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, s: S })); } catch (e) {} }
addEventListener('pagehide', () => saveGame()); document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
const cap = () => BASE_CAP + S.capLv * CAP_STEP;
const speed = () => BASE_SPEED + S.speedLv * SPEED_STEP;
const META_KEY = 'aeth.meta';
let META = { voyages: 0, shards: 0 };
try { const m = JSON.parse(localStorage.getItem(META_KEY)); if (m) META = Object.assign(META, m); } catch (e) {}
const saveMeta = () => { try { localStorage.setItem(META_KEY, JSON.stringify(META)); } catch (e) {} };
const T = (id) => (S.tree && S.tree[id]) || 0;
const gm = () => (1 + 0.08 * T('market')) * (1 + 0.1 * META.shards);
const costScale = () => 1 + 0.25 * META.voyages;

// ---------------------------------------------------------------- renderer
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' });
let pixelRatio = Math.min(devicePixelRatio || 1, isTouch ? 1.5 : 1.5);
if (qs.get('q') === 'low') pixelRatio = 1;
renderer.setPixelRatio(pixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
{ const u = qs.get('ui') || 'a'; if (u && u !== 'none') document.body.classList.add('ui-' + u); }
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 220);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.6, 0.82);
composer.addPass(bloom);
composer.addPass(new OutputPass());
let bloomOn = qs.get('bloom') === '1' || (qs.get('bloom') !== '0' && !isTouch);

const hemi = new THREE.HemisphereLight(0xbcd6ff, 0x1a1c2e, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xdfeaff, 2.4);
sun.position.set(-12, 22, 10);
sun.castShadow = true;
const sm = isTouch ? 1024 : 1536;
sun.shadow.mapSize.set(sm, sm);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(pixelRatio); composer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 56 : 42;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- assets
const loader = new GLTFLoader();
const models = {};
const ANIM_FILES = ['Rig_Medium_General', 'Rig_Medium_MovementBasic'];
const animClips = {};
const MODEL_LIST = ['Mage', 'witch/Potionstation_decorated', 'witch/Cauldron', 'hex/building_shrine_blue', 'Engineer', 'SkeletonGolem', 'ShipLarge', 'Astronaut', 'Mech', 'RobotExpressive', 'Base_Large', 'Geodesic_Dome', 'Building_L', 'House_Pod', 'Solar_Panel', 'Roof_Antenna', 'Rock_Large', 'Rock', 'Spaceship', 'Plant', 'Tree_Spikes', 'Tree_Light', 'Tree_Lava', 'Rover', 'Pickup_Crate', 'Planet', 'Solar_Panel_Ground', 'Round_Rover'];
const SKIES = ['dark', 'day', 'galaxy', 'nebula', 'band'];
const skyTex = {};
async function loadAll() {
  let done = 0; const total = MODEL_LIST.length + SKIES.length + 3;
  const tick = () => { done++; $('loadbar').style.width = (done / total * 100) + '%'; };
  await Promise.all([
    ...MODEL_LIST.map((n) => new Promise((res) => loader.load(`assets/models/${n}${n.includes('/') ? '.gltf' : '.glb'}?v=0.4.1`, (g) => { models[n] = g; tick(); res(); }, undefined, () => { tick(); res(); }))),
    ...ANIM_FILES.map((n) => new Promise((res) => loader.load(`assets/anim/${n}.glb?v=0.3.1`, (g) => { for (const c of g.animations) animClips[c.name] = c; res(); }, undefined, () => res()))),
    ...SKIES.map((n) => new Promise((res) => new THREE.TextureLoader().load(`assets/sky/${n}.jpg`, (t) => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; skyTex[n] = t; tick(); res(); }, undefined, () => { tick(); res(); }))),
  ]);
}
function cloneModel(name, targetH, opts = {}) {
  const g = models[name]; if (!g) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, targetH, 1), new THREE.MeshStandardMaterial({ color: 0x888888 })); const o = new THREE.Group(); o.add(m); m.position.y = targetH / 2; return { obj: o, anims: {}, mixer: null }; }
  if ((name === 'Engineer' || name === 'SkeletonGolem' || name === 'Mage') && !g.animations.length) { const mp = { Idle_A: 'Idle', Walking_B: 'Walk', Running_A: 'Run' }; for (const k in mp) if (animClips[k]) { const c = animClips[k].clone(); c.name = mp[k]; g.animations.push(c); } }
  const root = SkeletonUtils.clone(g.scene);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  { let sb = null; root.traverse((o) => { if (o.isSkinnedMesh && o.computeBoundingBox) { o.skeleton.update(); o.computeBoundingBox(); const b = o.boundingBox.clone().applyMatrix4(o.matrixWorld); sb = sb ? sb.union(b) : b; } }); if (sb && isFinite(sb.max.y - sb.min.y) && sb.max.y - sb.min.y > 0) { box.copy(sb); } }
  const h = box.max.y - box.min.y || 1;
  const k = targetH / h;
  const wrap = new THREE.Group();
  root.scale.multiplyScalar(k);
  root.position.y = -box.min.y * k;
  wrap.add(root);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = opts.noShadow ? false : true; o.receiveShadow = true; if (o.material) { o.material = o.material.clone(); o.material.envMapIntensity = 0.7; } } });
  let mixer = null; const anims = {};
  if (g.animations && g.animations.length) {
    mixer = new THREE.AnimationMixer(root);
    for (const c of g.animations) { anims[c.name.replace(/^.*\|/, '')] = mixer.clipAction(c); }
  }
  return { obj: wrap, anims, mixer, inner: root, baseY: root.position.y };
}
// static rigs (no clips): simple bob and lean
function bobModel(m, t, moving) {
  if (!m || !m.inner || m.mixer) return;
  const f = moving ? 11 : 2.2, a = moving ? 0.07 : 0.025;
  m.inner.position.y = m.baseY + Math.abs(Math.sin(t * f)) * a * (moving ? 1 : 0.6);
  m.inner.rotation.z = moving ? Math.sin(t * f) * 0.07 : 0;
  m.inner.rotation.x = moving ? 0.08 : 0;
}
function makeAirship(h) {
  const s = cloneModel('ShipLarge', h); const g = new THREE.Group(); s.inner.rotation.y = -Math.PI / 2; g.add(s.obj);
  const bb = new THREE.Box3().setFromObject(s.obj); const L = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
  const bal = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.6 })); bal.scale.set(L * 0.42, L * 0.34, L * 0.3); bal.position.y = h + L * 0.38; bal.castShadow = true; g.add(bal);
  const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 28), new THREE.MeshStandardMaterial({ color: 0xf3e2b0 })); band.rotation.x = Math.PI / 2; band.scale.set(L * 0.42, L * 0.3, L * 0.34); band.position.y = bal.position.y; g.add(band);
  const rope = new THREE.MeshStandardMaterial({ color: 0x6b4a2a });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const a = new THREE.Vector3(x * L * 0.1, h * 0.7, z * L * 0.08), b = new THREE.Vector3(x * L * 0.25, bal.position.y - L * 0.2, z * L * 0.17); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, a.distanceTo(b), 4), rope); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(c); }
  const prop = new THREE.Group(); for (let k = 0; k < 3; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.06, L * 0.2, 0.12), new THREE.MeshStandardMaterial({ color: 0xb08a4a })); bl.rotation.x = k * 2.094; bl.position.y = 0; prop.add(bl); } prop.rotation.z = Math.PI / 2; prop.position.set(-L * 0.52, h * 0.35, 0); g.add(prop);
  return { obj: g, prop, L, h };
}

// ---------------------------------------------------------------- helpers
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const islandCx = (i) => i * SPACING;
function islandAt(x) { return clamp(Math.round(x / SPACING), 0, 4); }
const fmt = (n) => Math.floor(n).toLocaleString('en-US');

// ---------------------------------------------------------------- audio
let actx = null, muted = localStorage.getItem('moondust.mute') === '1';
function unlockAudio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (actx && actx.state === 'suspended') actx.resume(); }
function tone(f, d = 0.12, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (!actx || muted) return; const t = actx.currentTime + delay;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(isFinite(f) ? f : 440, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02);
}
function noiseBurst(d = 0.4, vol = 0.2, lp = 800) {
  if (!actx || muted) return; const t = actx.currentTime;
  const b = actx.createBuffer(1, actx.sampleRate * d, actx.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
  const s = actx.createBufferSource(); s.buffer = b; const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp;
  const g = actx.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(actx.destination); s.start(t);
}
const sfx = {
  mine: (n) => tone(520 + Math.min(n, 30) * 22, 0.09, 'triangle', 0.1),
  sell: () => { tone(880, 0.08, 'square', 0.05); tone(1320, 0.12, 'square', 0.05, 0, 0.06); },
  pay: () => tone(300 + Math.random() * 60, 0.05, 'square', 0.03),
  done: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, 0, i * 0.08)); },
  warn: () => tone(220, 0.5, 'sawtooth', 0.04, 440),
  boom: () => { noiseBurst(0.6, 0.35, 600); tone(70, 0.4, 'sine', 0.25, -40); },
  hit: () => { tone(180, 0.25, 'sawtooth', 0.12, -120); },
  robot: () => tone(660, 0.1, 'sine', 0.08, 220),
  launch: () => noiseBurst(4, 0.3, 500),
};

// ---------------------------------------------------------------- particles (single Points)
const MAXP = 600;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 3);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pMat = new THREE.PointsMaterial({ size: 0.28, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
const points = new THREE.Points(pGeo, pMat); points.frustumCulled = false; scene.add(points);
const parts = [];
function burst(pos, color, n = 10, spd = 4, up = 3, life = 0.7) {
  const c = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    if (parts.length >= MAXP) parts.shift();
    parts.push({ p: pos.clone(), v: V(rand(-1, 1) * spd, rand(0.2, 1) * up, rand(-1, 1) * spd), l: life * rand(0.6, 1), m: life, c });
  }
}
function updateParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.l -= dt; if (q.l <= 0) { parts.splice(i, 1); continue; } q.v.y -= 7 * dt; q.p.addScaledVector(q.v, dt); }
  for (let i = 0; i < MAXP; i++) {
    const q = parts[i];
    if (q) { pPos[i * 3] = q.p.x; pPos[i * 3 + 1] = q.p.y; pPos[i * 3 + 2] = q.p.z; const a = q.l / q.m; pCol[i * 3] = q.c.r * a; pCol[i * 3 + 1] = q.c.g * a; pCol[i * 3 + 2] = q.c.b * a; }
    else { pPos[i * 3 + 1] = -999; pCol[i * 3] = pCol[i * 3 + 1] = pCol[i * 3 + 2] = 0; }
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}

// flying items (crystals to back, coins to ring)
const flyGeo = new THREE.OctahedronGeometry(0.22, 0);
const flyers = [];
function fly(from, getTo, color, dur = 0.3, cb, arc = 1.2) {
  const m = new THREE.Mesh(flyGeo, new THREE.MeshBasicMaterial({ color })); m.scale.y = 1.6; scene.add(m);
  flyers.push({ m, from: from.clone(), getTo, t: 0, dur, cb, arc });
}
function updateFlyers(dt) {
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.t += dt; const k = Math.min(1, f.t / f.dur); const to = f.getTo();
    f.m.position.lerpVectors(f.from, to, k); f.m.position.y += Math.sin(k * Math.PI) * f.arc; f.m.rotation.y += dt * 8;
    if (k >= 1) { scene.remove(f.m); f.m.material.dispose(); flyers.splice(i, 1); if (f.cb) f.cb(); }
  }
}

// ---------------------------------------------------------------- DOM labels
const labelsEl = $('labels');
function floatText(worldPos, text, cls = '') {
  const el = document.createElement('div'); el.className = 'float ' + cls; el.textContent = text; labelsEl.appendChild(el);
  const p = worldPos.clone().project(camera); el.style.left = ((p.x * 0.5 + 0.5) * innerWidth) + 'px'; el.style.top = ((-p.y * 0.5 + 0.5) * innerHeight) + 'px';
  setTimeout(() => el.remove(), 1000);
}
let toastT = 0;
function toast(msg, sec = 2.4) { const t = $('toast'); t.textContent = msg; { const hb = $('hud-tl').getBoundingClientRect().bottom; t.style.top = innerWidth <= 640 ? `${Math.round(hb + 8)}px` : ''; } t.classList.add('on'); toastT = sec; }

// ---------------------------------------------------------------- world build
const world = new THREE.Group(); scene.add(world);
const islands = []; // runtime
const rings = [];
const robots = [];
const bridgesObj = [];

const noiseTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#ccc'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) { const v = 150 + Math.random() * 100 | 0; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.5})`; const r = Math.random() * 5 + 1; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, r, 0, 7); g.fill(); }
  for (let i = 0; i < 30; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = Math.random() * 18 + 6; const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r); gr.addColorStop(0, 'rgba(60,60,70,.55)'); gr.addColorStop(0.8, 'rgba(60,60,70,.25)'); gr.addColorStop(1, 'rgba(255,255,255,.35)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const crystalNorm = new THREE.TextureLoader().load('assets/models/crystal_norm.jpg');
crystalNorm.wrapS = crystalNorm.wrapT = THREE.RepeatWrapping;

function addProp(name, h, x, z, ry, parent, opts) {
  const m = cloneModel(name, h, opts); m.obj.position.set(x, 0, z); m.obj.rotation.y = ry; parent.add(m.obj); return m;
}

function makeCrystal(color) {
  const mat = new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 1.1, roughness: 0.12, metalness: 0.1, iridescence: 0.55, iridescenceIOR: 1.5, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.93, flatShading: true, normalMap: crystalNorm, normalScale: new THREE.Vector2(0.6, 0.6) });
  const g = new THREE.Group();
  const geo = new THREE.OctahedronGeometry(0.5, 0);
  const defs = [[0, 0, 0, 1.0, 2.4, 1.0, 0], [0.45, 0, 0.15, 0.6, 1.5, 0.6, 0.35], [-0.4, 0, 0.2, 0.55, 1.2, 0.55, -0.4], [0.1, 0, -0.45, 0.5, 1.0, 0.5, 0.2]];
  for (const d of defs) { const m = new THREE.Mesh(geo, mat); m.position.set(d[0], d[4] * 0.5 * 0.5 + 0.05, d[2]); m.scale.set(d[3], d[4], d[5]); m.rotation.z = d[6]; m.rotation.y = d[0] * 3; m.castShadow = true; g.add(m); }
  return g;
}

const SKYC = [['#5fb3ff','#ffe9c2'],['#7fc4e8','#e8f6ff'],['#e8806a','#ffd9a0'],['#6a5acd','#f2b6ff'],['#4a78c8','#ffe2a0']];
const skyCache = {};
function skyGrad(i) { if (skyCache[i]) return skyCache[i]; const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, SKYC[i][0]); gr.addColorStop(1, SKYC[i][1]); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (skyCache[i] = t); }
function buildIsland(i) {
  const th = ISLANDS[i]; const cx = islandCx(i);
  const g = new THREE.Group(); g.position.set(cx, 0, 0); world.add(g);
  // body
  const SHAPE = qs.get('shape') || 'blob'; const FANT = qs.get('fantasy') !== '0';
  const ground = FANT ? [0x4f9a3f, 0x9fd0e0, 0xd9693a, 0x3fa58a, 0xc9a45a][i] : th.ground;
  const seg = SHAPE === 'hex' ? 6 : 64;
  const fr = (a) => SHAPE === 'hex' ? 1 : 1 + 0.10 * Math.sin(3 * a + i) + 0.06 * Math.sin(5 * a + 2 * i + 1) + 0.03 * Math.sin(9 * a + i * 3);
  const shape = (geo, k) => { const pos = geo.attributes.position; for (let v = 0; v < pos.count; v++) { const x = pos.getX(v), z = pos.getZ(v); const a = Math.atan2(z, x); const f = SHAPE === 'cliff' ? fr(a) * (1 + 0.04 * Math.sin(a * 17 + pos.getY(v) * 2)) : fr(a); pos.setX(v, x * f); pos.setZ(v, z * f); if (k === 'body' && SHAPE !== 'hex') pos.setY(v, pos.getY(v) + 0.9 * Math.sin(a * 7 + pos.getY(v)) * (pos.getY(v) < 3.9 ? 1 : 0)); } geo.computeVertexNormals(); return geo; };
  const top = new THREE.Mesh(shape(new THREE.CylinderGeometry(R, R * 0.97, 0.6, seg, 1), 'top'), new THREE.MeshStandardMaterial({ color: ground, map: noiseTex, roughness: 0.9, metalness: 0.05 }));
  top.position.y = -0.3; top.receiveShadow = true; g.add(top);
  const body = new THREE.Mesh(shape(new THREE.CylinderGeometry(R * 0.97, R * 0.25, 9, seg, 6), 'body'), new THREE.MeshStandardMaterial({ color: new THREE.Color(FANT ? 0x6b5a4a : ground).multiplyScalar(FANT ? 1 : 0.45), roughness: 1, flatShading: true }));
  body.position.y = -5.1; g.add(body);
  if (SHAPE === 'hex') { const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.2, R + 0.2, 0.25, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.8 })); rim.position.y = -0.1; g.add(rim); }
  // rocks at the edge
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2 + rand(-0.15, 0.15);
    if (i < 4 && Math.abs(a) < 0.3) continue; if (i > 0 && Math.abs(Math.abs(a) - Math.PI) < 0.3) continue;
    const m = addProp(Math.random() < 0.5 ? 'Rock_Large' : 'Rock', rand(1.0, 2.4), Math.cos(a) * (R - 0.9), Math.sin(a) * (R - 0.9), rand(0, 6), g);
    m.obj.traverse((o) => { if (o.isMesh) o.material.color.lerp(new THREE.Color(th.ground), 0.5); });
  }
  // decorations by theme
  const deco = i === 2 ? 'Tree_Lava' : i === 3 ? 'Tree_Spikes' : i === 1 ? 'Tree_Light' : 'Plant';
  for (let k = 0; k < (i === 0 ? 4 : 8); k++) { const a = rand(0, 6.28), d = rand(8.5, R - 2); if (Math.abs(a) < 0.35 || Math.abs(Math.abs(a) - Math.PI) < 0.35) continue; addProp(deco, rand(0.9, 1.7), Math.cos(a) * d, Math.sin(a) * d, rand(0, 6), g, { noShadow: false }); }
  // refinery + sell pad
  const ref = addProp('witch/Potionstation_decorated', 3.6, -7.2, -6.4, 0.5, g);
  addProp('hex/building_shrine_blue', 2.8, -3.2, -8.4, 0.2, g);
  addProp('witch/Cauldron', 1.5, -10.0, -3.4, 0.4, g);
  { const gl = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({ color: th.crystal })); gl.rotation.x = -Math.PI / 2; gl.position.set(-10.0, 1.05, -3.4); g.add(gl); }
  const pad = makePad(0x39ff8a, 2.5); pad.position.set(-7.2, 0.03, -1.6); g.add(pad);
  // shuttle pad
  const spad = makePad(0xffc24a, 2.3); spad.position.set(7, 0.03, -7); g.add(spad);
  const shuttle = makeAirship(1.6); shuttle.obj.position.set(7, 0.15, -7); shuttle.obj.rotation.y = -0.6; g.add(shuttle.obj);
  addProp('Pickup_Crate', 0.9, 9.6, -5.4, 0.3, g); addProp('Pickup_Crate', 0.9, 9.9, -6.5, 1.1, g);
  const isl = { i, cx, th, g, pad, spad, shuttle, crystals: [], padWorld: V(cx - 7.2, 0, -1.6), shuttleWorld: V(cx + 7, 0, -7), refWorld: V(cx - 7.2, 1.5, -6.4), cauldronWorld: V(cx - 10.0, 1.2, -3.4), spadMat: spad.userData.mat, padMat: pad.userData.mat };
  // crystals
  const reserved = [[-7.2, -1.6, 4], [7, -7, 4], [3.8, 5.0, 2.6], [-1.2, 7.0, 2.6], [10.5, 0, 3.2], [8, 0, 4], [-7.2, -6.4, 5]];
  for (let k = 0; k < CRYSTALS_PER_ISLAND; k++) {
    let x, z, ok = false, tries = 0;
    while (!ok && tries++ < 60) { const a = rand(0, 6.28), d = rand(3, R - 2.5); x = Math.cos(a) * d; z = Math.sin(a) * d; ok = reserved.every(([rx, rz, rr]) => Math.hypot(x - rx, z - rz) > rr) && isl.crystals.every((c) => Math.hypot(x - c.x, z - c.z) > 2.2); }
    const cm = makeCrystal(th.crystal); cm.position.set(x, 0, z); cm.rotation.y = rand(0, 6); g.add(cm);
    isl.crystals.push({ obj: cm, x, z, wx: cx + x, wz: z, alive: true, t: 0, s: 1 });
  }
  islands.push(isl);
  return isl;
}
const SIGIL_STYLES = ['arcane', 'holy'];
let padSeed = 0;
function makePad(color, r) {
  const g = new THREE.Group();
  const glow = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.10, depthWrite: false, blending: THREE.AdditiveBlending })); glow.rotation.x = -Math.PI / 2; g.add(glow);
  const sg = makeSigil({ radius: r, style: SIGIL_STYLES[padSeed % 2], color: new THREE.Color(color), intensity: 1.0, seed: 3 + padSeed * 7 }); padSeed++; g.add(sg.mesh);
  const base = sg.mat.uniforms.uCol.value.clone();
  const handle = { _o: 0.5, get opacity() { return this._o; }, set opacity(v) { this._o = v; sg.mat.uniforms.uCol.value.copy(base).multiplyScalar(0.55 + v * 1.1); } };
  g.userData.mat = handle; g.userData.mat2 = handle; g.userData.disc = new THREE.Object3D(); g.userData.inner = new THREE.Object3D(); return g;
}

// rings (payment points)
function addRing(i, x, z, kind, opts) {
  const isl = islands[i]; const color = opts.color || 0x59d2ff; const r = opts.r || 1.7;
  const pad = makePad(color, r); pad.position.set(x, 0.04, z); isl.g.add(pad);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(r * 0.96, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  fill.rotation.x = -Math.PI / 2; fill.position.set(x, 0.06, z); fill.scale.setScalar(0.001); isl.g.add(fill);
  const el = document.createElement('div'); el.className = 'lab'; labelsEl.appendChild(el);
  const ring = Object.assign({ i, kind, x, z, wx: isl.cx + x, wz: z, r, pad, fill, el, paid: 0, cost: 0, label: '', hidden: false, maxed: false }, opts);
  rings.push(ring); return ring;
}
function ringCost(rg) {
  switch (rg.kind) {
    case 'bridge': return Math.round(BRIDGE_COST[rg.i] * costScale());
    case 'rocket': return Math.round(ROCKET_COST * costScale());
    case 'cap': return costCap(S.capLv);
    case 'speed': return costSpeed(S.speedLv);
    case 'robot': return costRobot(S.robots.reduce((a, b) => a + b, 0));
  }
}
function ringState(rg) {
  switch (rg.kind) {
    case 'bridge': return S.bridges[rg.i] ? 'done' : (rg.i > 0 && !S.bridges[rg.i - 1] ? 'hidden' : 'open');
    case 'rocket': return S.rocketPaid ? 'done' : (S.bridges.every(Boolean) ? 'open' : 'hidden');
    case 'cap': return S.capLv >= CAP_MAX_LV ? 'done' : (rg.i > 0 && !S.bridges[rg.i - 1] ? 'hidden' : 'open');
    case 'speed': return S.speedLv >= SPEED_MAX_LV ? 'done' : (rg.i > 0 && !S.bridges[rg.i - 1] ? 'hidden' : 'open');
    case 'robot': return S.robots[rg.i] >= MAX_ROBOTS_PER_ISLAND ? 'done' : (rg.i > 0 && !S.bridges[rg.i - 1] ? 'hidden' : 'open');
  }
}
function ringTitle(rg) {
  switch (rg.kind) {
    case 'bridge': return `다리 건설 → ${ISLANDS[rg.i + 1].name.slice(3)}`;
    case 'rocket': return '비행선 출항';
    case 'cap': return `배낭 확장 Lv${S.capLv + 1} (+${CAP_STEP})`;
    case 'speed': return `부츠 강화 Lv${S.speedLv + 1}`;
    case 'robot': return `골렘 고용 (${S.robots[rg.i]}/${MAX_ROBOTS_PER_ISLAND})`;
  }
}
function ringFinish(rg) {
  fxPlay('power', rg.x !== undefined ? rg.x : player.pos.x, 0, rg.z !== undefined ? rg.z : player.pos.z);
  switch (rg.kind) {
    case 'bridge': S.bridges[rg.i] = true; buildBridge(rg.i); sfx.done(); toast(`다리 완성! ${ISLANDS[rg.i + 1].name} 해금`); if (rg.i === 0) storyOnce('b0'); break;
    case 'cap': S.capLv++; sfx.done(); toast(`배낭 용량 ${cap()}`); break;
    case 'speed': S.speedLv++; sfx.done(); toast('이동 속도 증가'); break;
    case 'robot': S.robots[rg.i]++; spawnRobot(rg.i); sfx.done(); toast('골렘 합류!'); break;
    case 'rocket': S.rocketPaid = true; storyOnce('rocket', () => startLaunch()); break;
  }
  rg.paid = 0; saveGame();
}

// bridges
function buildBridge(i) {
  if (bridgesObj[i]) return;
  const x0 = islandCx(i) + R - 0.3, x1 = islandCx(i + 1) - R + 0.3, len = x1 - x0;
  const g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 2.6), new THREE.MeshStandardMaterial({ color: 0x4a5266, metalness: 0.5, roughness: 0.5 }));
  deck.position.set((x0 + x1) / 2, -0.15, 0); deck.castShadow = deck.receiveShadow = true; g.add(deck);
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: ISLANDS[i + 1].rim })); rail.position.set((x0 + x1) / 2, 0.55, s * 1.2); g.add(rail);
    for (let k = 0; k <= 4; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.12), new THREE.MeshStandardMaterial({ color: 0x8892aa })); p.position.set(x0 + (len * k) / 4, 0.25, s * 1.2); g.add(p); }
  }
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.18), new THREE.MeshBasicMaterial({ color: ISLANDS[i + 1].rim, transparent: true, opacity: 0.8 })); stripe.rotation.x = -Math.PI / 2; stripe.position.set((x0 + x1) / 2, 0.01, 0); g.add(stripe);
  g.scale.set(0.001, 1, 1); g.position.x = x0; // grow from x0
  deck.position.x -= x0; g.children.forEach((c) => { if (c !== deck) c.position.x -= x0; });
  g.userData = { grow: 0 };
  world.add(g); bridgesObj[i] = g;
  if (!G.restoring) { g.userData.grow = 0.0001; } else { g.scale.x = 1; g.userData.grow = 1; }
}

// ---------------------------------------------------------------- player
const player = { pos: V(0, 0, 3), vel: V(), facing: 0, stack: 0, stun: 0, model: null, boost: 0, boostCd: 0 };
let stackGroup, stackMeshes = [];
function buildPlayer() {
  const m = cloneModel('Engineer', 3.0);
  player.model = m; player.anims = m.anims; scene.add(m.obj);
  if (m.mixer) { m.anims.Idle && m.anims.Idle.play(); player.cur = 'Idle'; }
  stackGroup = new THREE.Group(); m.obj.add(stackGroup);
  const geo = new THREE.OctahedronGeometry(0.16, 0);
  for (let k = 0; k < 24; k++) { const mt = new THREE.MeshStandardMaterial({ color: 0x4cc8ff, emissive: 0x4cc8ff, emissiveIntensity: 1.2, flatShading: true }); const me = new THREE.Mesh(geo, mt); me.scale.y = 1.7; me.visible = false; const col = k % 2, row = Math.floor(k / 2); me.position.set((col - 0.5) * 0.24, 0.75 + row * 0.22, -0.42); stackGroup.add(me); stackMeshes.push(me); }
}
function playAnim(who, name, fade = 0.15) {
  if (!who.anims) who.anims = who.m ? who.m.anims : {};
  if (!who.anims[name] || who.cur === name) return; const prev = who.anims[who.cur]; const nx = who.anims[name];
  nx.reset().play(); if (prev) prev.crossFadeTo(nx, fade, false); who.cur = name;
}
function refreshStack() {
  const th = ISLANDS[S.island].crystal; const n = Math.min(24, Math.ceil(player.stack * 24 / Math.max(1, cap()) * (cap() > 24 ? 1 : 1)));
  const shown = cap() <= 24 ? player.stack : Math.ceil(player.stack / cap() * 24);
  for (let k = 0; k < 24; k++) { stackMeshes[k].visible = k < shown; if (k < shown) { stackMeshes[k].material.color.set(th); stackMeshes[k].material.emissive.set(th); } }
}

// input
const keys = {}; const joy = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'KeyP' || e.code === 'Escape') togglePause(); if (e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', (e) => { keys[e.code] = false; });
let ctrlMode = localStorage.getItem('aeth.ctrl') === 'tap' ? 'tap' : 'joy';
const tap = { id: null, tx: 0, tz: 0, on: false };
const tapMark = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 28), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthTest: false })); tapMark.rotation.x = -Math.PI / 2; tapMark.visible = false; tapMark.renderOrder = 9; scene.add(tapMark);
const _rc = new THREE.Raycaster(), _nd = new THREE.Vector2(), _pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _hit = new THREE.Vector3();
function setTapTarget(e) { _nd.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); _rc.setFromCamera(_nd, camera); if (_rc.ray.intersectPlane(_pl, _hit)) { tap.tx = _hit.x; tap.tz = _hit.z; tap.on = true; tapMark.position.set(_hit.x, 0.08, _hit.z); tapMark.visible = true; } }
function setCtrl(m) { ctrlMode = m; localStorage.setItem('aeth.ctrl', m); tap.on = false; tapMark.visible = false; joy.x = joy.y = 0; $('stick').classList.remove('on'); const b = $('b-ctrl'); if (b) b.textContent = m === 'tap' ? '👆' : '🕹'; toast(m === 'tap' ? '조작: 터치한 곳으로 이동' : '조작: 화면 드래그 조이스틱', 2); }
canvas.addEventListener('pointerdown', (e) => { unlockAudio(); if (ctrlMode === 'tap') { if (e.pointerType === 'mouse' && e.button !== 0) return; tap.id = e.pointerId; setTapTarget(e); canvas.setPointerCapture(e.pointerId); return; } if (joy.id !== null) return; if (e.pointerType === 'mouse' && e.button !== 0) return; joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0; const s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.classList.add('on'); $('knob').style.transform = ''; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (ctrlMode === 'tap') { if (e.pointerId === tap.id) setTapTarget(e); return; } if (e.pointerId !== joy.id) return; let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy), m = 50; if (d > m) { dx = dx / d * m; dy = dy / d * m; } joy.x = dx / m; joy.y = dy / m; $('knob').style.transform = `translate(${dx}px,${dy}px)`; });
const endJoy = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; $('stick').classList.remove('on'); };
canvas.addEventListener('pointerup', (e) => { if (e.pointerId === tap.id) tap.id = null; }); canvas.addEventListener('pointerup', endJoy); canvas.addEventListener('pointercancel', endJoy);
$('boost').addEventListener('pointerdown', (e) => { e.stopPropagation(); keys.Boost = true; });
$('boost').addEventListener('pointerup', () => { keys.Boost = false; }); $('boost').addEventListener('pointercancel', () => { keys.Boost = false; });
function inputVec() {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), z = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (x || z) tap.on = false;
  if (tap.on && player.pos) { const dx = tap.tx - player.pos.x, dz = tap.tz - player.pos.z, d = Math.hypot(dx, dz); if (d < 0.35) { tap.on = false; tapMark.visible = false; } else { x += dx / d * Math.min(1, d / 1.2); z += dz / d * Math.min(1, d / 1.2); } }
  tapMark.scale.setScalar(1 + 0.12 * Math.sin(performance.now() / 160));
  x += joy.x; z += joy.y; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } return [x, z];
}

function walkable(x, z) {
  for (let i = 0; i < 5; i++) { if (Math.hypot(x - islandCx(i), z) < R - 0.6) return true; }
  for (let i = 0; i < 4; i++) { if (S.bridges[i] && x > islandCx(i) + R - 1.5 && x < islandCx(i + 1) - R + 1.5 && Math.abs(z) < 1.15) return true; }
  return false;
}
function moveEntity(pos, dx, dz) {
  if (walkable(pos.x + dx, pos.z + dz)) { pos.x += dx; pos.z += dz; }
  else if (walkable(pos.x + dx, pos.z)) pos.x += dx; else if (walkable(pos.x, pos.z + dz)) pos.z += dz;
}

// ---------------------------------------------------------------- robots
function spawnRobot(i) {
  const isl = islands[i]; const m = cloneModel('SkeletonGolem', 2.4);
  const r = { i, obj: m.obj, m, pos: V(isl.cx - 5 + rand(-1, 1), 0, -3 + rand(-1, 1)), state: 'seek', target: null, carry: 0, t: 0, cur: 'Idle', anims: m.anims, ph: rand(0, 6) };
  scene.add(r.obj); if (m.anims.Idle) m.anims.Idle.play(); robots.push(r);
  const b = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 6, 20), new THREE.MeshBasicMaterial({ color: 0x6dff9a })); b.rotation.x = Math.PI / 2; b.position.y = 0.05; r.obj.add(b);
  burst(r.pos.clone().setY(0.8), 0x6dff9a, 18, 3, 4);
}
function updateRobots(dt) {
  for (const r of robots) {
    if (r.ride) { r.obj.position.copy(r.ridePos); if (r.m.mixer) { playAnim(r, 'Idle'); r.m.mixer.update(dt); } continue; }
    if (r.stun > 0) { r.stun -= dt; if (r.kv) { r.pos.x += r.kv.x * dt; r.pos.z += r.kv.z * dt; r.kv.x *= 0.9; r.kv.z *= 0.9; } r.obj.position.copy(r.pos); r.obj.rotation.z = Math.sin(G.time * 30) * 0.15; if (r.m.mixer) { playAnim(r, 'Idle'); r.m.mixer.update(dt); } if (r.stun <= 0) { r.obj.rotation.z = 0; r.kv = null; } continue; }
    const isl = islands[r.i]; const sp = 3.4 * (ISLANDS[r.i].robotBonus || 1) * (1 + 0.04 * S.speedLv) * (1 + 0.15 * T('golem'));
    let goal = null;
    const rc = Math.min(6, 4 + S.capLv);
    if (r.state === 'seek') {
      if (!r.target || !r.target.alive) { let best = null, bd = 1e9; for (const c of isl.crystals) if (c.alive && !c.claimed) { const d = Math.hypot(c.wx - r.pos.x, c.wz - r.pos.z); if (d < bd) { bd = d; best = c; } } if (r.target) r.target.claimed = false; r.target = best; if (best) best.claimed = true; }
      if (r.target) { goal = V(r.target.wx, 0, r.target.wz); if (Math.hypot(goal.x - r.pos.x, goal.z - r.pos.z) < 0.7) { mineCrystal(r.target, null); r.target.claimed = false; r.target = null; r.carry++; if (r.carry >= rc) r.state = 'sell'; } }
      else if (r.carry > 0) r.state = 'sell';
    } else if (r.state === 'sell') {
      goal = isl.padWorld.clone();
      if (Math.hypot(goal.x - r.pos.x, goal.z - r.pos.z) < 1.2) { const gain = Math.round(r.carry * ISLANDS[r.i].value * gm()); S.money += gain; S.earned += gain; S.sold += r.carry; floatText(r.pos.clone().setY(2), '+' + fmt(gain)); fxPlay('heal', r.pos.x, 0, r.pos.z); sfxThrottle('sell'); burst(r.pos.clone().setY(1), 0xffe27a, 8, 2, 3); r.carry = 0; r.state = 'seek'; }
    }
    let moving = false;
    if (goal) { const dx = goal.x - r.pos.x, dz = goal.z - r.pos.z, d = Math.hypot(dx, dz) || 1; const st = Math.min(d, sp * dt); r.pos.x += dx / d * st; r.pos.z += dz / d * st; r.obj.rotation.y = Math.atan2(dx, dz); moving = true; }
    r.obj.position.copy(r.pos); r.obj.position.y = 0.05 + (moving ? Math.abs(Math.sin(r.ph += dt * 10)) * 0.04 : 0);
    if (r.m.mixer) { playAnim(r, moving ? 'Walk' : 'Idle'); r.m.mixer.update(dt); } else bobModel(r.m, G.time + r.ph, moving);
  }
}
const lastSfx = {};
function sfxThrottle(n, ms = 120) { const t = performance.now(); if (!lastSfx[n] || t - lastSfx[n] > ms) { lastSfx[n] = t; sfx[n](); } }

// ---------------------------------------------------------------- mining / selling / contracts
const fx = { ok: false, ctx: null, eff: {}, h: [] };
async function initFx() {
  try {
    const rt = window.effekseer; if (!rt || qs.get('fx') === '0') return; const gl = renderer.getContext();
    await new Promise((res, rej) => rt.initRuntime('fx/effekseer.wasm', res, rej));
    fx.ctx = rt.createContext(); fx.ctx.init(gl, { instanceMaxCount: 4000, squareMaxCount: 12000 });
    const load = (id, url, sc) => new Promise((res) => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const e = fx.ctx.loadEffect(url, sc, () => { fx.eff[id] = e; res(); }, () => res()); });
    await Promise.all([load('heal', 'fx/effects/nextsoft/MagicHeal2.efk', 0.22), load('power', 'fx/effects/nextsoft/PowerUp.efk', 0.3), load('hit', 'fx/effects/andrewfm/hit_eff.efk', 0.12)]);
    fx.ok = true;
  } catch (e) { console.warn('fx off', e && e.message); }
}
function fxPlay(id, x, y, z, sc = 1) { if (!fx.ok || !fx.eff[id]) return; const h = fx.ctx.play(fx.eff[id], x, y, z); if (sc !== 1) h.setScale(sc, sc, sc); }
function fxDraw(dt) { if (!fx.ok) return; fx.fa = (fx.fa || 0) + dt; fx.fn = (fx.fn || 0) + 1; if (fx.fa > 4) { if (fx.fn / fx.fa < 22 && G.started && !G.paused) { fx.low = (fx.low || 0) + 1; if (fx.low >= 2) { fx.ok = false; console.warn('fx auto-off (low fps)'); return; } } else fx.low = 0; fx.fa = 0; fx.fn = 0; } fx.ctx.update(Math.min(dt, 0.05) * 60); camera.updateMatrixWorld(); fx.ctx.setProjectionMatrix(camera.projectionMatrix.elements); fx.ctx.setCameraMatrix(camera.matrixWorldInverse.elements); renderer.getContext().useProgram(null); fx.ctx.draw(); renderer.resetState(); }
function mineCrystal(c, byPlayer) {
  fxPlay('hit', c.wx, 0.8, c.wz);
  c.alive = false; c.t = RESPAWN; c.obj.visible = false; const isl = islands[islandAt(c.wx)];
  const col = isl.th.crystal; burst(V(c.wx, 0.8, c.wz), col, 12, 3.5, 4.5);
  if (byPlayer) { S.mined++; player.stack++; sfxThrottle('mine', 50); sfx.mine(player.stack); const from = V(c.wx, 0.9, c.wz); fly(from, () => player.pos.clone().setY(1.0), col, 0.28, () => refreshStack()); }
}
let contract = null, contractCd = 12;
function newContract(i) {
  const th = ISLANDS[i]; const need = 6 + i * 3 + Math.floor(S.capLv * 1.5); const time = 55 + need * 3.2;
  contract = { i, need, got: 0, time, left: time, reward: Math.round(need * th.value * 2.6) };
  toast(`새 비행선 주문: 수정 ${need}개 → ${fmt(contract.reward)} 골드`, 3);
}
function updateContract(dt) {
  if (!contract) { contractCd -= dt; if (contractCd <= 0 && S.island === islandAt(player.pos.x)) { newContract(S.island); contractCd = 20; } return; }
  contract.left -= dt;
  if (contract.left <= 0) { toast('계약 기한 만료'); contract = null; contractCd = 25; }
}
function updatePads(dt) {
  const isl = islands[islandAt(player.pos.x)]; let on = false;
  // sell
  if (Math.hypot(player.pos.x - isl.padWorld.x, player.pos.z - isl.padWorld.z) < 2.5 && player.stack > 0) {
    player.sellT = (player.sellT || 0) + dt;
    if (player.sellT > 0.05) { player.sellT = 0; player.stack--; const v = Math.round(isl.th.value * gm()); S.money += v; S.earned += v; S.sold++; refreshStack(); floatText(player.pos.clone().setY(2.1), '+' + v); sfxThrottle('sell', 70); const from = player.pos.clone().setY(1.0); fly(from, () => isl.padWorld.clone().setY(1.6), isl.th.crystal, 0.22, null, 0.8); burst(isl.padWorld.clone().setY(0.6), 0xffe27a, 3, 1.5, 3); }
    on = true;
  }
  // contract delivery
  if (contract && contract.i === isl.i && Math.hypot(player.pos.x - isl.shuttleWorld.x, player.pos.z - isl.shuttleWorld.z) < 2.4 && player.stack > 0) {
    player.delT = (player.delT || 0) + dt;
    if (player.delT > 0.07) { player.delT = 0; player.stack--; contract.got++; refreshStack(); sfxThrottle('sell', 60); const from = player.pos.clone().setY(1.0); fly(from, () => isl.shuttleWorld.clone().setY(1.6), isl.th.crystal, 0.22, null, 0.8);
      if (contract.got >= contract.need) { S.money += contract.reward; S.earned += contract.reward; S.contracts++; floatText(player.pos.clone().setY(2.4), '+' + fmt(contract.reward) + ' 계약 완료!'); sfx.done(); toast('계약 완료! 보너스 지급'); burst(isl.shuttleWorld.clone().setY(1.2), 0xffd04a, 40, 5, 6, 1); contract = null; contractCd = 18; } }
  }
  for (const it of islands) { it.padMat.opacity = 0.35 + 0.1 * Math.sin(G.time * 3 + it.i) + (it === isl && on ? 0.3 : 0); for (const q of [it.pad, it.spad]) { q.userData.mat2.opacity = q.userData.mat.opacity; q.userData.disc.rotation.z = G.time * 0.25; q.userData.inner.rotation.z = -G.time * 0.5; } it.spadMat.opacity = contract && contract.i === it.i ? 0.35 + 0.12 * Math.sin(G.time * 4) : 0.12; }
}
function updateRings(dt) {
  for (const rg of rings) {
    const st = ringState(rg); rg.hidden = st === 'hidden'; rg.maxed = st === 'done';
    rg.pad.visible = !rg.hidden && !(rg.maxed && rg.kind !== 'bridge'); rg.fill.visible = rg.pad.visible && !rg.maxed;
    if (rg.kind === 'bridge' && rg.maxed) rg.pad.visible = false;
    rg.cost = rg.maxed ? 0 : ringCost(rg);
    if (!rg.pad.visible) continue;
    const d = Math.hypot(player.pos.x - rg.wx, player.pos.z - rg.wz);
    if (d < rg.r + 0.2 && S.money >= 1 && rg.cost > 0 && !G.launching) {
      const rate = Math.max(30, rg.cost * 0.9); const pay = Math.min(S.money, rg.cost - rg.paid, rate * dt);
      S.money -= pay; rg.paid += pay; rg.tick = (rg.tick || 0) + dt;
      if (rg.tick > 0.07) { rg.tick = 0; sfxThrottle('pay', 60); const from = player.pos.clone().setY(1.1); fly(from, () => V(rg.wx, 0.4, rg.wz), 0xffe27a, 0.25, null, 0.7); }
      if (rg.paid >= rg.cost - 0.01) ringFinish(rg);
    } else if (rg.paid > 0 && d > rg.r + 1.2) { // refund when leaving (keeps progress, no loss)
    }
    rg.fill.scale.setScalar(Math.max(0.001, rg.cost ? rg.paid / rg.cost : 0));
    { const o = 0.5 + 0.12 * Math.sin(G.time * 3 + rg.x) + (d < rg.r + 0.2 ? 0.3 : 0); rg.pad.userData.mat.opacity = o; rg.pad.userData.mat2.opacity = o; rg.pad.userData.disc.rotation.z = G.time * 0.25; rg.pad.userData.inner.rotation.z = -G.time * 0.5; }
  }
}
function updateLabels() {
  const cur = islandAt(player.pos.x);
  for (const rg of rings) {
    const show = rg.pad.visible && Math.abs(rg.i - cur) <= 0;
    rg.el.style.display = show ? '' : 'none'; if (!show) continue;
    const p = V(rg.wx, 2.2, rg.wz).project(camera); if (p.z > 1) { rg.el.style.display = 'none'; continue; }
    rg.el.style.left = ((p.x * 0.5 + 0.5) * innerWidth) + 'px'; rg.el.style.top = ((-p.y * 0.5 + 0.5) * innerHeight) + 'px';
    const afford = S.money >= rg.cost - rg.paid; rg.el.className = 'lab' + (rg.maxed ? ' ok' : '');
    rg.el.innerHTML = rg.maxed ? `${ringTitle(rg)}` : `${ringTitle(rg)}<br><b>${fmt(rg.paid)} / ${fmt(rg.cost)}</b>`;
  }
}

// ---------------------------------------------------------------- meteors
const meteors = [];
let meteorT = 6;
function updateMeteors(dt) {
  const ci = islandAt(player.pos.x); const th = ISLANDS[ci];
  if (th.meteor > 0 && !G.launching && (ci > 0)) { meteorT -= dt; if (meteorT <= 0) { meteorT = th.meteor * rand(0.7, 1.3) / (G.meteorScale || 1); spawnMeteor(ci); } }
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i]; m.t += dt;
    if (m.t < m.warn) { m.ring.material.opacity = 0.3 + 0.4 * Math.abs(Math.sin(m.t * 10)); m.ring.scale.setScalar(1 - 0.15 * (m.t / m.warn)); if (!m.sirened) { m.sirened = true; sfx.warn(); } }
    else if (!m.hit) {
      const k = (m.t - m.warn) / 0.35; m.rock.visible = true; m.rock.position.set(m.x + 6 * (1 - k), 0.4 + 26 * (1 - k) * (1 - k), m.z); m.rock.rotation.x += dt * 5;
      if (k >= 1) { m.hit = true; m.rock.visible = false; sfx.boom(); burst(V(m.x, 0.5, m.z), 0xffa04a, 40, 7, 8, 0.9); burst(V(m.x, 0.3, m.z), 0x888899, 24, 4, 3, 1.2); G.shake = 0.6;
        if (Math.hypot(player.pos.x - m.x, player.pos.z - m.z) < 2.3 && player.stun <= 0) { const lost = Math.ceil(player.stack * (1 - 0.2 * T('guard'))); player.stack -= lost; S.hits++; player.stun = 0.7 * (1 - 0.25 * T('guard')); refreshStack(); sfx.hit(); floatText(player.pos.clone().setY(2), lost ? `-${lost} 수정` : '충돌!', 'bad'); const dx = player.pos.x - m.x, dz = player.pos.z - m.z, d = Math.hypot(dx, dz) || 1; player.vel.set(dx / d * 9, 0, dz / d * 9); for (let k = 0; k < Math.min(lost, 6); k++) burst(player.pos.clone().setY(1), ISLANDS[ci].crystal, 4, 5, 6); }
        for (const r of robots) { if (r.ride || r.i !== ci || r.stun > 0 || Math.hypot(r.pos.x - m.x, r.pos.z - m.z) >= 2.3) continue; const l = Math.ceil(r.carry * (1 - 0.2 * T('guard'))); r.carry -= l; r.stun = 1.6 * (1 - 0.25 * T('guard')); r.target = null; r.state = 'seek'; const dx = r.pos.x - m.x, dz = r.pos.z - m.z, d = Math.hypot(dx, dz) || 1; r.kv = { x: dx / d * 8, z: dz / d * 8 }; sfx.hit(); floatText(r.pos.clone().setY(2), l ? `골렘 -${l}` : '골렘 충돌!', 'bad'); burst(r.pos.clone().setY(1), 0xffd04a, 8, 5, 6); }
        m.scorch.visible = true; m.scorch.material.opacity = 0.6; m.ring.visible = false; }
    } else { m.scorch.material.opacity -= dt * 0.12; if (m.scorch.material.opacity <= 0) { world.remove(m.ring, m.scorch, m.rock); meteors.splice(i, 1); } }
  }
}
const meteorRingGeo = new THREE.RingGeometry(1.7, 2.3, 32), scorchGeo = new THREE.CircleGeometry(2, 20), rockGeo = new THREE.IcosahedronGeometry(0.9, 0);
function spawnMeteor(ci) {
  const cx = islandCx(ci); let x, z; const a = rand(0, 6.28); const near = Math.random() < 0.6;
  if (near) { x = player.pos.x + rand(-3.5, 3.5); z = player.pos.z + rand(-3.5, 3.5); } else { x = cx + Math.cos(a) * rand(2, R - 3); z = Math.sin(a) * rand(2, R - 3); }
  if (Math.hypot(x - cx, z) > R - 2) { x = cx + (x - cx) * 0.6; z *= 0.6; }
  const ring = new THREE.Mesh(meteorRingGeo, new THREE.MeshBasicMaterial({ color: 0xff3a3a, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.08, z);
  const scorch = new THREE.Mesh(scorchGeo, new THREE.MeshBasicMaterial({ color: 0x111118, transparent: true, opacity: 0.6, depthWrite: false })); scorch.rotation.x = -Math.PI / 2; scorch.position.set(x, 0.06, z); scorch.visible = false;
  const rock = new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({ color: 0x6a4a3a, emissive: 0xff5a1a, emissiveIntensity: 1.6, flatShading: true })); rock.visible = false;
  world.add(ring, scorch, rock); meteors.push({ x, z, t: 0, warn: 1.5, ring, scorch, rock });
}

// ---------------------------------------------------------------- rocket launch
let launch = null;
function startLaunch() {
  G.launching = true; sfx.launch(); fxPlay('power', islands[4].cx + 8, 0, 0, 2.5);
  const isl = islands[4]; const sh = makeAirship(4.0); sh.obj.position.set(isl.cx + 8, 0.1, 0); sh.obj.rotation.y = 0; scene.add(sh.obj);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.2, 12), new THREE.MeshBasicMaterial({ color: 0xffb84a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })); flame.rotation.z = Math.PI / 2; flame.position.set(-sh.L * 0.5, sh.h * 0.35, 0); sh.obj.add(flame);
  launch = { sh, flame, t: 0, riders: [] };
  { const deck = (k) => [V(0, 1.4, 0), V(-1.0, 1.4, 0.7), V(-1.0, 1.4, -0.7), V(0.9, 1.4, 0.8), V(0.9, 1.4, -0.8)][k]; let k = 1; launch.riders.push({ pos: player.pos, obj: null, off: deck(0), from: player.pos.clone(), pl: true }); for (const r of robots) if (r.i === 4 && k < 5) { r.ride = true; launch.riders.push({ pos: r.ridePos = r.pos.clone(), obj: r, off: deck(k++), from: r.pos.clone() }); } } toast('출항 준비…', 3);
}
function updateLaunch(dt) {
  if (!launch) return; launch.t += dt; const t = launch.t;
  if (t < 3) { G.shake = 0.1 + t * 0.1; launch.flame.scale.setScalar(0.3 + t * 0.2); }
  else { const k = t - 3; launch.sh.obj.position.x += (k * 6 + 3) * dt; launch.sh.obj.position.y += (k * k * 3.2) * dt; launch.flame.scale.set(1.4, 1 + Math.sin(t * 40) * 0.2, 1); G.shake = 0.15; burst(launch.sh.obj.position.clone().add(V(-3, 0, 0)), 0xffb84a, 4, 2, 1, 1); }
  { const sp = launch.sh.obj.position, a = Math.min(1, t / 1.6), e = a * a * (3 - 2 * a); for (const rd of launch.riders) { const tx = sp.x + rd.off.x, ty = sp.y + rd.off.y, tz = sp.z + rd.off.z; rd.pos.set(rd.from.x + (tx - rd.from.x) * e, rd.from.y + (ty - rd.from.y) * e + Math.sin(a * Math.PI) * 0.8, rd.from.z + (tz - rd.from.z) * e); if (rd.pl) { player.facing = Math.PI / 2; player.vel.set(0, 0, 0); } else { rd.obj.obj.rotation.y = Math.PI / 2; } } }
  launch.sh.prop.rotation.x += dt * 25; launch.flame.material.opacity = 0.7 + 0.3 * Math.sin(t * 30);
  G.camTarget = launch.sh.obj.position.clone();
  if (t > 8 && !S.done) { S.done = true; saveGame(); showWin(); }
}
function showWin() {
  const m = Math.floor(S.time / 60), s = Math.floor(S.time % 60);
  $('wintxt').innerHTML = `플레이 시간 ${m}분 ${s}초<br>채굴 ${fmt(S.mined)}개 · 판매 ${fmt(S.sold)}개 · 계약 ${S.contracts}건<br>골렘 ${S.robots.reduce((a, b) => a + b, 0)}대 · 낙석 피격 ${S.hits}회`;
  const sh = shardsFor(); $('wintxt').innerHTML += `<br><b>별조각 +${sh}</b> (누적 ${META.shards}) · 항로 ${META.voyages + 1}<br><i>에테르: 해냈구나! 수평선 너머엔 더 먼 항로가 기다리고 있어.</i>`;
  $('win').classList.remove('hidden'); G.paused = true;
}
function shardsFor() { return 1 + (S.time < 1200 ? 1 : 0) + (S.time < 720 ? 1 : 0); }

// ---------------------------------------------------------------- game loop
const G = { time: 0, paused: true, started: false, shake: 0, launching: false, restoring: false, camTarget: null, fpsAcc: 0, fpsN: 0, lowFpsT: 0, version: VERSION };
let camPos = V(0, 16, 14), camLook = V(0, 0, 0);
function setIsland(i, silent) {
  if (G.curIsland === i && !silent) return; G.curIsland = i; S.island = i;
  const th = ISLANDS[i]; scene.background = skyGrad(i); scene.environment = skyTex[th.sky] || null; scene.environmentIntensity = 0.35;
  scene.backgroundIntensity = 1;
  scene.fog = new THREE.Fog(th.fog, 55, 140); sun.color.set(th.light); hemi.color.set(th.light);
  $('islname').textContent = th.name; $('islsub').textContent = th.sub; if (!silent) toast(`${th.name} · ${th.sub}`);
  refreshStack();
}
function update(dt) {
  G.time += dt; S.time += dt;
  const [ix, iz] = inputVec();
  player.stun = Math.max(0, player.stun - dt);
  const boosting = (keys.ShiftLeft || keys.ShiftRight || keys.Boost) && player.boostCd <= 0 && player.boost > 0;
  if ((keys.ShiftLeft || keys.ShiftRight || keys.Boost)) { if (player.boost > 0) player.boost = Math.max(0, player.boost - dt); if (player.boost <= 0 && player.boostCd <= 0) player.boostCd = 1.2 * (1 - 0.2 * T('boost')); } else player.boost = Math.min(1.6, player.boost + dt * 0.5);
  if (player.boostCd > 0) { player.boostCd -= dt; if (player.boostCd <= 0) player.boost = 0.6; }
  const sp = speed() * (boosting ? 1.6 : 1) * (islandAt(player.pos.x) === 1 && false ? 1 : 1);
  const ice = ISLANDS[islandAt(player.pos.x)] === ISLANDS[1] && Math.hypot(player.pos.x - islandCx(1), player.pos.z) < R - 0.6;
  const tx = player.stun > 0 || G.launching ? 0 : ix * sp, tz = player.stun > 0 || G.launching ? 0 : iz * sp;
  const k = ice ? 1.6 : 12; player.vel.x += (tx - player.vel.x) * Math.min(1, k * dt); player.vel.z += (tz - player.vel.z) * Math.min(1, k * dt);
  moveEntity(player.pos, player.vel.x * dt, player.vel.z * dt);
  const speedNow = Math.hypot(player.vel.x, player.vel.z);
  if (speedNow > 0.4) { const ang = Math.atan2(player.vel.x, player.vel.z); let d = ang - player.facing; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; player.facing += d * Math.min(1, 14 * dt); }
  const mo = player.model; mo.obj.position.copy(player.pos); mo.obj.rotation.y = player.facing;
  if (mo.mixer) { playAnim(player, speedNow > 5.5 ? 'Run' : speedNow > 0.6 ? 'Walk' : 'Idle'); if (player.anims === undefined) player.anims = mo.anims; mo.mixer.update(dt * (speedNow > 0.6 ? clamp(speedNow / 4.5, 0.8, 1.6) : 1)); }
  bobModel(mo, G.time, speedNow > 0.6); if (npc && npc.mixer) npc.mixer.update(dt); if (npc) npc.obj.visible = Math.abs(npc.obj.position.x - player.pos.x) < 40;
  if (boosting && speedNow > 2) burst(player.pos.clone().setY(0.2), 0x7fe8ff, 1, 0.5, 0.5, 0.4);
  // island change
  const ci = islandAt(player.pos.x); if (Math.hypot(player.pos.x - islandCx(ci), player.pos.z) < R - 0.8) setIsland(ci);
  // mining
  if (!G.launching) for (const isl of islands) { if (Math.abs(isl.cx - player.pos.x) > R + 4) continue; for (const c of isl.crystals) { if (!c.alive) { c.t -= dt; if (c.t <= 0 && !c.claimed) { c.alive = true; c.obj.visible = true; c.s = 0.01; c.obj.scale.setScalar(0.01); } continue; } if (c.s < 1) { c.s = Math.min(1, c.s + dt * 3); c.obj.scale.setScalar(c.s); } if (player.stack < cap() && Math.hypot(c.wx - player.pos.x, c.wz - player.pos.z) < 1.25 + 0.35 * T('reach')) mineCrystal(c, true); } }
  // crystal alive state for far islands (respawn timers)
  for (const isl of islands) { if (Math.abs(isl.cx - player.pos.x) <= R + 4) continue; for (const c of isl.crystals) { if (!c.alive) { c.t -= dt; if (c.t <= 0 && !c.claimed) { c.alive = true; c.obj.visible = true; c.obj.scale.setScalar(1); c.s = 1; } } } }
  for (const isl of islands) for (const c of isl.crystals) if (c.alive) { c.obj.rotation.y += dt * 0.4; c.obj.position.y = 0.06 + Math.sin(G.time * 1.8 + c.x * 1.7 + c.z) * 0.07; }
  { const ci = islands[islandAt(player.pos.x)]; G.cauT = (G.cauT || 0) - dt; if (ci && G.cauT <= 0) { G.cauT = 0.5; burst(ci.cauldronWorld.clone().add(V(rand(-0.2, 0.2), 0, rand(-0.2, 0.2))), ci.th.crystal, 2, 0.8, 2.2, 1.1); } }
  updateSigils(G.time); { const cur = islandAt(player.pos.x); for (const it of islands) { const v = qs.get('sig') !== '0' && Math.abs(it.i - cur) <= 1; it.pad.visible = v; it.spad.visible = v; it.g.visible = Math.abs(it.i - cur) <= 1; } for (const rg of rings) rg.pad.visible = qs.get('sig') !== '0' && Math.abs(rg.i - cur) <= 1; } updatePads(dt); updateRings(dt); updateRobots(dt); updateContract(dt); updateMeteors(dt); updateLaunch(dt);
  for (let i = 0; i < 4; i++) { const b = bridgesObj[i]; if (b && b.userData.grow < 1) { b.userData.grow = Math.min(1, b.userData.grow + dt * 0.7); b.scale.x = Math.max(0.001, b.userData.grow); } }
  updateFlyers(dt); updateParticles(dt);
  // camera
  const portrait = innerWidth / innerHeight < 0.8; const off = portrait ? V(0, 27, 16) : V(0, 20, 15);
  const focus = G.camTarget ? G.camTarget : player.pos; const want = focus.clone().add(off); if (G.camTarget) want.add(V(-4, 2, 5));
  camPos.lerp(want, 1 - Math.exp(-5 * dt)); camLook.lerp(focus.clone().add(V(0, 0.5, G.camTarget ? 0 : -1)), 1 - Math.exp(-8 * dt));
  const sh = G.shake; G.shake = Math.max(0, G.shake - dt * 2);
  camera.position.copy(camPos).add(V(rand(-sh, sh), rand(-sh, sh), rand(-sh, sh)) ); camera.lookAt(camLook);
  sun.position.set(player.pos.x - 12, 22, player.pos.z + 10); sun.target.position.set(player.pos.x, 0, player.pos.z); sun.target.updateMatrixWorld();
  // HUD
  $('money').textContent = fmt(S.money); $('packtxt').textContent = `${player.stack}/${cap()}`; $('packbar').style.width = (player.stack / cap() * 100) + '%'; $('packbar').classList.toggle('full', player.stack >= cap());
  if (contract) { $('cbody').innerHTML = `${ISLANDS[contract.i].name.slice(3)}: 수정 ${contract.got}/${contract.need} 납품<br>보상 ${fmt(contract.reward)} · ${Math.ceil(contract.left)}초`; $('cbar').style.width = (contract.got / contract.need * 100) + '%'; }
  else { $('cbody').innerHTML = '대기 중… 곧 새 계약'; $('cbar').style.width = '0'; }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  updateLabels();
  G.saveT = (G.saveT || 0) + dt; if (G.saveT > 5) { G.saveT = 0; saveGame(); }
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.started && !G.paused) {
    update(dt * (G.speedup || 1)); if (G.speedup > 1) for (let i = 1; i < G.speedup; i++) update(dt);
  }
  // adaptive quality
  if (dt > 0) { G.fpsAcc += dt; G.fpsN++; if (G.fpsAcc > 2) { const fps = G.fpsN / G.fpsAcc; G.fps = fps; if (fps < 40 && pixelRatio > 0.75) { pixelRatio = Math.max(0.75, pixelRatio - 0.25); composer.setPixelRatio(pixelRatio); renderer.setPixelRatio(pixelRatio); resize(); } else if (fps < 34 && bloomOn) { bloomOn = false; } G.fpsAcc = 0; G.fpsN = 0; } }
  bloom.enabled = bloomOn; if (bloomOn) composer.render(); else renderer.render(scene, camera); fxDraw(dt);
}

// ---------------------------------------------------------------- UI wiring
function togglePause() { if (!G.started || $('win').classList.contains('hidden') === false) return; G.paused = !G.paused; $('pause').classList.toggle('hidden', !G.paused); }
$('b-ctrl').onclick = () => setCtrl(ctrlMode === 'tap' ? 'joy' : 'tap'); $('b-ctrl').textContent = ctrlMode === 'tap' ? '👆' : '🕹';
$('b-pause').onclick = () => togglePause(); $('resume').onclick = () => togglePause();
$('b-sound').onclick = () => { muted = !muted; localStorage.setItem('moondust.mute', muted ? '1' : '0'); $('b-sound').textContent = muted ? '🔇' : '🔊'; unlockAudio(); };
$('b-sound').textContent = muted ? '🔇' : '🔊';
$('play').onclick = () => { unlockAudio(); startGame(); };
$('reset').onclick = () => { localStorage.removeItem(SAVE_KEY); location.reload(); };
$('again').onclick = () => { localStorage.removeItem(SAVE_KEY); location.reload(); };
$('keep').onclick = () => { $('win').classList.add('hidden'); if (launch) { scene.remove(launch.sh.obj); launch = null; } for (const r of robots) { if (r.ride) { r.ride = false; r.pos.set(islandCx(4) - 5 + rand(-1, 1), 0, -3 + rand(-1, 1)); r.state = 'seek'; } } player.pos.set(islandCx(4) + 1.5, 0, 3); G.launching = false; G.camTarget = null; G.paused = false; };
document.addEventListener('visibilitychange', () => { if (document.hidden && G.started && !G.paused && !G.launching) togglePause(); });

function startGame() {
  $('title').classList.add('hidden'); $('hud').classList.remove('hidden'); if (isTouch) $('boost').classList.remove('hidden');
  G.started = true; G.paused = false;
  if (S.done) { G.launching = false; }
  updateBadge();
  if (!S.story || !S.story.intro) setTimeout(() => storyOnce('intro'), 1400);
  else if (META.voyages > 0 && !S.story.voyage) setTimeout(() => { S.story.voyage = true; saveGame(); showDialog([`@g항로 ${META.voyages + 1}이다. 바람이 더 거세졌어, 비용도 올랐고.`, `@h대신 별조각 ${META.shards}개가 도와줄 거야. 판매 골드 +${META.shards * 10}%!`], () => toast(`항로 ${META.voyages + 1} 시작 · 판매 골드 +${META.shards * 10}%`, 4)); }, 1400);
}

// ---------------------------------------------------------------- upgrade tree (연금술 노트)
const TREE = [
  { id: 'reach', name: '채굴 범위', desc: '수정을 더 멀리서 채굴 (+0.35)', max: 3, base: 400, mul: 2.3, req: null },
  { id: 'market', name: '시장 거래', desc: '판매 골드 +8%', max: 5, base: 300, mul: 2.0, req: null },
  { id: 'boost', name: '비약 정제', desc: '부스트 쿨다운 -20%', max: 3, base: 700, mul: 2.4, req: 'reach' },
  { id: 'golem', name: '골렘 태엽', desc: '골렘 이동 +15%', max: 3, base: 800, mul: 2.4, req: 'market' },
  { id: 'guard', name: '마력 방패', desc: '낙석: 수정 손실 -20%p, 기절 -25% (골렘도)', max: 3, base: 1500, mul: 2.6, req: 'boost' },
];
const treeCost = (n) => Math.round(n.base * Math.pow(n.mul, T(n.id)) * costScale());
function renderTree() {
  const box = $('treelist'); box.innerHTML = ''; $('treegold').textContent = fmt(S.money);
  for (const n of TREE) {
    const lv = T(n.id), locked = n.req && T(n.req) < 1, maxed = lv >= n.max, cost = treeCost(n);
    const d = document.createElement('button'); d.className = 'tnode' + (locked ? ' locked' : '') + (maxed ? ' maxed' : '');
    const par = n.req ? '<span class="tpar">└ ' + TREE.find((x) => x.id === n.req).name + ' 필요</span>' : '';
    d.innerHTML = `<b>${n.name}</b> <span class="tlv">Lv ${lv}/${n.max}</span>${par}<br><span class="tdesc">${n.desc}</span><span class="tcost">${maxed ? '최대' : locked ? '잠김' : fmt(cost) + ' G'}</span>`;
    d.onclick = () => { if (locked || maxed || S.money < cost) { if (!locked && !maxed) toast('골드가 부족해요', 1.4); return; } S.money -= cost; S.tree[n.id] = lv + 1; sfx.done(); saveGame(); renderTree(); };
    box.appendChild(d);
  }
}
function openTree() { if (!G.started || G.dialog || !$('win').classList.contains('hidden')) return; G.treeWasPaused = G.paused; G.paused = true; renderTree(); $('tree').classList.remove('hidden'); }
function closeTree() { $('tree').classList.add('hidden'); G.paused = !!G.treeWasPaused; }
$('b-tree').onclick = () => ($('tree').classList.contains('hidden') ? openTree() : closeTree()); $('treeclose').onclick = closeTree;

// ---------------------------------------------------------------- story (연금술사 에테르)
const STORY = {
  intro: ['@h어서 와, 견습생! 나는 연금술사 에테르야.', '하늘섬의 수정은 마나가 굳은 거야. 위를 걸으면 배낭에 담기지.', '@s빛나는 마법진에 서서 골드를 내면 다리를 놓고 골렘을 부릴 수 있어.', '@h목표는 다섯 번째 섬 부두에서 비행선을 띄우는 거야. 바람이 좋을 때 떠나자!'],
  b0: ['@h첫 다리가 놓였네! 다음은 서리 하늘섬이야. 바닥이 미끄러우니 조심해.', '@s아, 아래쪽 📜 버튼이 내 연금술 노트야. 골드로 새 기술을 익혀 봐.'],
  rocket: ['@h비행선이 준비됐어! 이 섬들과도 잠시 작별이네.', '@g마지막 수정까지 챙겼지? 자, 출항이다!'],
};
let dlg = null;
const PORTRAITS = ['n', 's', 'h', 'g'];
function setLine(t) { let ex = 'n'; const m = /^@([nshg])/.exec(t); if (m) { ex = m[1]; t = t.slice(2); } $('dlgtext').textContent = t; const im = $('dport'); const src = `assets/portraits/aether-${ex}.webp`; if (im.getAttribute('src') !== src) im.setAttribute('src', src); im.classList.remove('pop'); void im.offsetWidth; im.classList.add('pop'); }
function showDialog(lines, done) { if (!lines || !lines.length) { done && done(); return; } dlg = { lines, i: 0, done, was: G.paused }; G.dialog = true; G.paused = true; $('dlg').classList.remove('hidden'); setLine(lines[0]); $('dlgnext').textContent = lines.length > 1 ? '다음' : '확인'; }
function nextDialog() { if (!dlg) return; dlg.i++; if (dlg.i >= dlg.lines.length) { $('dlg').classList.add('hidden'); const d = dlg; dlg = null; G.dialog = false; G.paused = d.was; d.done && d.done(); return; } setLine(dlg.lines[dlg.i]); $('dlgnext').textContent = dlg.i === dlg.lines.length - 1 ? '확인' : '다음'; }
$('dlgnext').onclick = nextDialog; $('dlg').addEventListener('pointerdown', (e) => { if (e.target.id !== 'dlgnext') nextDialog(); });
function storyOnce(id, done) { if (S.story && S.story[id]) { done && done(); return; } S.story = S.story || {}; S.story[id] = true; saveGame(); showDialog(STORY[id], done); }
let npc = null;
function buildNpc() { const m = cloneModel('Mage', 2.9); m.obj.position.set(-4.4, 0, 3.4); m.obj.rotation.y = Math.PI / 2.3; scene.add(m.obj); npc = m; if (m.mixer && m.anims.Idle) m.anims.Idle.play(); }

// ---------------------------------------------------------------- prestige + share card
function bonusText(v, sh) { const nsh = META.shards + sh, nv = META.voyages + 1; return `판매 골드 +${nsh * 10}% · 다리/로켓/노트 비용 x${(1 + 0.25 * nv).toFixed(2)}`; }
$('voyage').onclick = () => { const sh = shardsFor(); $('vsumtxt').innerHTML = `<b>항로 ${META.voyages + 2} 출발!</b><br>별조각 +${sh} (누적 ${META.shards + sh})<br>${bonusText(0, sh)}<br><br><span class="vreset">초기화: 골드, 다리, 골렘, 배낭/부츠, 연금술 노트<br>유지: 별조각, 항로 기록</span>`; $('win').classList.add('hidden'); $('vsum').classList.remove('hidden'); };
$('vcancel').onclick = () => { $('vsum').classList.add('hidden'); $('win').classList.remove('hidden'); };
$('vgo').onclick = () => { const sh = shardsFor(); META.voyages++; META.shards += sh; saveMeta(); S = fresh(); S.story = { intro: true }; saveGame(); location.reload(); };
function updateBadge() { const b = $('vbadge'); if (META.voyages > 0 || META.shards > 0) { b.classList.remove('hidden'); b.textContent = `항로 ${META.voyages + 1} ★${META.shards}`; } }
$('vbadge').onclick = () => toast(`항로 ${META.voyages + 1} · 별조각 ${META.shards} · 판매 골드 +${META.shards * 10}% · 비용 x${(1 + 0.25 * META.voyages).toFixed(2)}`, 4);
function metaLine() { return META.voyages || META.shards ? `항로 ${META.voyages + 1} · 별조각 ${META.shards} (골드 +${META.shards * 10}%)` : ''; }
function makeCard() {
  const W = 900, H = 1200, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5fb3ff'); gr.addColorStop(0.6, '#b9d8ff'); gr.addColorStop(1, '#ffe9c2'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#6b4a2a'; g.fillRect(60, 120, W - 120, H - 240); g.fillStyle = '#a8743b'; g.fillRect(76, 136, W - 152, H - 272);
  g.textAlign = 'center'; g.fillStyle = '#ffd24a'; g.font = '34px Jua, sans-serif'; g.fillText('AETHERIA ALCHEMIST', W / 2, 205);
  g.fillStyle = '#fff3d6'; g.font = '84px Jua, sans-serif'; g.fillText('출항 성공!', W / 2, 310);
  const m = Math.floor(S.time / 60), sec = Math.floor(S.time % 60), stars = S.time < 720 ? 3 : S.time < 1200 ? 2 : 1;
  g.font = '110px sans-serif'; g.fillStyle = '#ffd24a'; g.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), W / 2, 450);
  g.fillStyle = '#fff3d6'; g.font = '58px Jua, sans-serif';
  const rows = [`클리어 ${m}분 ${sec}초`, `채굴 ${fmt(S.mined)} · 판매 ${fmt(S.sold)}`, `계약 ${S.contracts}건 · 골렘 ${S.robots.reduce((a, b) => a + b, 0)}대`, `낙석 피격 ${S.hits}회`, `항로 ${META.voyages + 1} · 별조각 ${META.shards + shardsFor()}`];
  rows.forEach((t, i) => g.fillText(t, W / 2, 570 + i * 90));
  g.font = '34px Jua, sans-serif'; g.fillStyle = '#3b220d'; g.fillText('sigco3111.github.io/aetheria-alchemist', W / 2, H - 170);
  return c;
}
async function shareCard() {
  const c = makeCard(); const blob = await new Promise((r) => c.toBlob(r, 'image/png')); const file = new File([blob], 'aetheria-record.png', { type: 'image/png' });
  const text = `에테리아 연금술사 ${Math.floor(S.time / 60)}분 ${Math.floor(S.time % 60)}초 클리어! https://sigco3111.github.io/aetheria-alchemist/`;
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  $('cardimg').src = c.toDataURL('image/png'); $('cardwrap').classList.remove('hidden');
}
$('share').onclick = shareCard; $('cardclose').onclick = () => $('cardwrap').classList.add('hidden');
$('cardsave').onclick = () => { const a = document.createElement('a'); a.href = $('cardimg').src; a.download = 'aetheria-record.png'; a.click(); };

async function init() {
  const has = loadSave();
  await loadAll();
  for (let i = 0; i < 5; i++) buildIsland(i);
  for (let i = 0; i < 5; i++) {
    const th = ISLANDS[i];
    addRing(i, 3.8, 5.0, 'robot', { color: 0x6dff9a });
    addRing(i, -1.2, 7.0, i % 2 ? 'speed' : 'cap', { color: i % 2 ? 0xffb84a : 0x59d2ff });
    if (i < 4) addRing(i, 10.6, 0, 'bridge', { color: th.rim, r: 2.0 });
    else addRing(i, 8.5, 0, 'rocket', { color: 0xffd04a, r: 2.6 });
  }
  G.restoring = true; S.bridges.forEach((b, i) => { if (b) buildBridge(i); }); G.restoring = false;
  for (let i = 0; i < 5; i++) for (let k = 0; k < S.robots[i]; k++) spawnRobot(i);
  buildPlayer(); buildNpc();
  const si = clamp(S.island, 0, 4); player.pos.set(islandCx(si) + 1.5, 0, 3); camPos.set(player.pos.x, 16, player.pos.z + 14); camLook.copy(player.pos);
  setIsland(si, true);
  $('loading').classList.add('hidden');
  if (metaLine()) $('title').querySelector('.card h1').insertAdjacentHTML('afterend', `<div class="metaline">${metaLine()}</div>`);
  if (has && S.money + S.mined > 0) { $('reset').classList.remove('hidden'); $('play').textContent = '이어하기'; }
  requestAnimationFrame(frame);
  // debug / test hooks
  initFx();
window.__g = { toast, spawnMeteor, meteors, META, showDialog, openTree, shardsFor, showWin, makeCard, spawnRobot, startLaunch, renderer, camera, scene, setCtrl, tap, S, G, player, islands, rings, robots, contract: () => contract, addMoney: (n) => { S.money += n; }, tp: (i) => { player.pos.set(islandCx(i) + 2, 0, 2); }, start: startGame, buildBridge, ringFinish, toast, cap, speed, setIsland, mineAll: () => { for (const c of islands[islandAt(player.pos.x)].crystals) if (c.alive && player.stack < cap()) mineCrystal(c, true); }, version: VERSION };
  if (qs.get('auto') === '1') { startGame(); }
}
init();
