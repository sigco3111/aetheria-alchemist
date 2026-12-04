import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
window.render = async (url) => {
  const gltf = await new GLTFLoader().loadAsync(url);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xbfdcf5);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(3, 5, 4); scene.add(d);
  const o = gltf.scene; scene.add(o); o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  { let bb = null; o.traverse((m) => { if (m.isSkinnedMesh) { m.skeleton.update(); const b2 = new THREE.Box3(); m.skeleton.bones.forEach((bn) => { b2.expandByPoint(new THREE.Vector3().setFromMatrixPosition(bn.matrixWorld)); }); bb = bb ? bb.union(b2) : b2; } });
    if (bb && isFinite(bb.max.y - bb.min.y)) { const sz = bb.getSize(new THREE.Vector3()); const e = Math.max(sz.x, sz.y, sz.z) * 0.22; bb.expandByScalar(e); box.copy(bb); } }
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()); const r = Math.max(s.x, s.y, s.z);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 1000); cam.position.copy(c).add(new THREE.Vector3(0.9, 0.55, 1.2).multiplyScalar(r * 1.9)); cam.lookAt(c);
  const R = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true }); R.setSize(360, 360); R.render(scene, cam);
  return [s.x, s.y, s.z].map((v) => +v.toFixed(2));
};
