import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const P = { stab: 1.5, f: 1.0, G: 1.0, k: 0.5, speed: 1.0, many: true, vec: true, playing: true };
const $ = id => document.getElementById(id);
const hAt = x => 1.6 * Math.exp(-((x / 0.9) ** 2));
const dhAt = x => hAt(x) * (-2 * x / 0.81);
const Y_HALF = 5, X_WALL = -0.15;

// ---- scene
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(devicePixelRatio);
$("view").appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4f7fb);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
camera.up.set(0, 0, 1); camera.position.set(3, -17, 13);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(2.5, 0, 0.5); controls.update();
scene.add(new THREE.AmbientLight(0xffffff, 0.75));
const sun = new THREE.DirectionalLight(0xffffff, 0.8); sun.position.set(-5, -8, 12); scene.add(sun);

// ground + mountain
const geo = new THREE.PlaneGeometry(14, 14, 140, 140); geo.translate(4, 0, 0);
const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), y = pos.getY(i);
  const h = hAt(x) / (1 + Math.exp((Math.abs(y) - Y_HALF) * 2.5));
  pos.setZ(i, h);
  const t = Math.min(h / 1.6, 1), c = new THREE.Color().lerpColors(new THREE.Color(0x8fd48f), new THREE.Color(0x7a5a45), t);
  col.set([c.r, c.g, c.b], i * 3);
}
geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })));

function label(text, color = "#000", size = 64) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 128;
  const g = c.getContext("2d"); g.font = `bold ${size}px sans-serif`; g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(3, 0.75, 1); return s;
}
const L = (t, x, y, z, c) => { const s = label(t, c); s.position.set(x, y, z); scene.add(s); return s; };
L("High", 9, 5.5, 0.4); L("Low", 9, -5.5, 0.4); L("山地 (mountain)", 0, 6, 2.2, "#6b4a33");
L("← 西 West", 0.5, -6.6, 0.1, "#555"); L("東 East →", 8, -6.6, 0.1, "#555");

// isobars
for (const y0 of [4.2, 0, -4.2]) {
  const pts = [];
  for (let x = -3; x <= 11; x += 0.1) {
    const y = y0 - 1.3 * Math.exp(-(((x - 0.8) / 1.2) ** 2)) + 0.8 * Math.sin(1.4 * (x + 3)) * Math.exp(-((x / 2.5) ** 2)) / (1 + Math.exp((x - 0.2) * 4));
    pts.push(new THREE.Vector3(x, y, 0.06 + (x > -0.9 && x < 0.9 ? hAt(x) : 0)));
  }
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x1a237e })));
}

// ---- parcels
const N = 70, parcels = [];
const eqU = () => -P.G / (P.f + P.k * P.k / P.f), eqV = () => P.k * eqU() / P.f;
function spawn(p, focus) {
  p.x = focus ? 7 : 4 + Math.random() * 6; p.y = focus ? 3.6 : -4 + Math.random() * 8;
  p.u = eqU(); p.v = eqV(); p.trail = []; p.age = 0;
}
for (let i = 0; i < N; i++) {
  const p = { focus: i === 0 }; spawn(p, p.focus);
  p.mesh = new THREE.Mesh(new THREE.SphereGeometry(p.focus ? 0.22 : 0.09, 16, 12), new THREE.MeshBasicMaterial({ color: p.focus ? 0x000000 : 0x2a6fd6 }));
  scene.add(p.mesh); parcels.push(p);
}
const TMAX=600, tbuf=new Float32Array(TMAX*3), tgeo=new THREE.BufferGeometry(); tgeo.setAttribute('position',new THREE.BufferAttribute(tbuf,3)); tgeo.setAttribute('lineDistance',new THREE.BufferAttribute(new Float32Array(TMAX),1));
const trailLine = new THREE.Line(tgeo, new THREE.LineDashedMaterial({ color: 0, dashSize: .25, gapSize: .15 })); scene.add(trailLine);

const zOf = x => 0.12 + hAt(x) / (1 + P.stab);
const arrows = {};
const defs = { V: 0x000000, PGF: 0xd62728, Co: 0x1f77b4, friction: 0x2ca02c };
for (const [n, c] of Object.entries(defs)) {
  const a = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, c, 0.3, 0.2);
  scene.add(a); const s = label(n, "#" + c.toString(16).padStart(6, "0"), 70); s.scale.set(1.6, 0.4, 1); scene.add(s); arrows[n] = { a, s };
}

// pile-up columns (mass accumulation -> pressure rise)
const BINS = 20, cols = [];
for (let i = 0; i < BINS; i++) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 1), new THREE.MeshLambertMaterial({ color: 0xe0562b, transparent: true, opacity: 0.55 }));
  m.position.set(0.55, -5 + (i + 0.5) * 0.5, 0.1); scene.add(m); cols.push(m);
}
const cnt = new Array(BINS).fill(0);

// ---- physics
function step(p, dt) {
  const { f, G, k, stab } = P;
  let ax = f * p.v - k * p.u, ay = -G - f * p.u - k * p.v;
  if (p.x > 0 && p.x < 3) ax += stab * 2.6 * Math.max(0, -dhAt(p.x)) * Math.max(0, -p.u) * 3; // upslope deceleration (stable layer)
  p.u += ax * dt; p.v += ay * dt; p.x += p.u * dt; p.y += p.v * dt;
  if (stab > 0.3 && Math.abs(p.y) < Y_HALF && p.x < X_WALL) { p.x = X_WALL; p.u = Math.max(p.u, 0) * 0.3; } // cannot go over the mountain
  p.age += dt;
  if (p.x > 12 || p.x < -4 || p.y < -6.5 || p.y > 6.5 || p.age > 60) spawn(p, p.focus);
}
function updateVis() {
  cnt.fill(0);
  for (const p of parcels) {
    p.mesh.position.set(p.x, p.y, zOf(p.x));
    if (!p.focus) p.mesh.visible = P.many;
    if (p.x < 2 && Math.abs(p.y) < Y_HALF) { const b = Math.floor((p.y + 5) / 0.5); if (b >= 0 && b < BINS) cnt[b]++; }
  }
  cols.forEach((m, i) => { const h = Math.max(0.02, cnt[i] * 0.25); m.scale.z = h; m.position.z = hAt(0.55) * 0.55 + h / 2 - 0.05; m.visible = P.many; });
  const f = parcels[0], z = zOf(f.x), o = new THREE.Vector3(f.x, f.y, z + 0.1);
  f.trail.push(o.clone()); if (f.trail.length > TMAX) f.trail.shift();
  f.trail.forEach((v,i)=>{tbuf[i*3]=v.x;tbuf[i*3+1]=v.y;tbuf[i*3+2]=v.z; if(i)tgeo.attributes.lineDistance.array[i]=tgeo.attributes.lineDistance.array[i-1]+v.distanceTo(f.trail[i-1]);});
  tgeo.attributes.position.needsUpdate=true; tgeo.attributes.lineDistance.needsUpdate=true; tgeo.setDrawRange(0,f.trail.length);
  const F = { V: [f.u, f.v], PGF: [0, -P.G], Co: [P.f * f.v, -P.f * f.u], friction: [-P.k * f.u, -P.k * f.v] };
  const sc = { V: 1.6, PGF: 1.6, Co: 1.6, friction: 1.6 };
  for (const n in F) {
    const [x, y] = F[n], len = Math.min(Math.hypot(x, y) * sc[n], 3.2), A = arrows[n];
    const show = P.vec && len > 0.03; A.a.visible = A.s.visible = show;
    if (show) { A.a.position.copy(o); A.a.setDirection(new THREE.Vector3(x, y, 0).normalize()); A.a.setLength(len, 0.3, 0.2); A.a.line.material.linewidth = 3;
      A.s.position.set(o.x + x / Math.hypot(x, y) * (len + 0.5), o.y + y / Math.hypot(x, y) * (len + 0.5), o.z + 0.3); }
  }
  const spd = Math.hypot(f.u, f.v), ph = f.x > 2.5 && spd > 0.8 * Math.hypot(eqU(), eqV()) ? "① 地衡風平衡（山の手前・東側）" : (f.v < -0.15 ? "③ 南向きに転向 → 山地斜面にトラップ" : "② 斜面で西向き運動量が減少 → コリオリ力↓、南向きPGFが優勢");
  $("phase").textContent = ph;
  $("stat").textContent = `u(東西) = ${f.u.toFixed(2)}   v(南北) = ${f.v.toFixed(2)}   斜面付近の気塊数 = ${cnt.reduce((a, b) => a + b, 0)}`;
}

// ---- UI
const bind = (id, key, fmt = v => v.toFixed(2)) => { const e = $(id); const upd = () => { P[key] = +e.value; $(id + "v").textContent = fmt(P[key]); }; e.oninput = upd; upd(); };
bind("stab", "stab"); bind("f", "f"); bind("G", "G"); bind("k", "k"); bind("speed", "speed", v => v.toFixed(1) + "x");
$("many").onchange = e => P.many = e.target.checked; $("vec").onchange = e => P.vec = e.target.checked;
$("play").onclick = () => { P.playing = !P.playing; $("play").textContent = P.playing ? "⏸ 一時停止" : "▶ 再生"; };
$("reset").onclick = () => parcels.forEach(p => spawn(p, p.focus));
$("view1").onclick = () => { camera.position.set(3, -17, 13); controls.target.set(2.5, 0, .5); };
$("viewTop").onclick = () => { camera.position.set(3.5, -0.1, 22); controls.target.set(3.5, 0, 0); };
$("viewSide").onclick = () => { camera.position.set(3.5, -20, 2); controls.target.set(3.5, 0, 1); };
const presets = { neutral: { stab: 0 }, stable: { stab: 1.5 }, vstable: { stab: 3 } };
$("pre").onchange = e => { Object.assign(P, presets[e.target.value]); $("stab").value = P.stab; $("stabv").textContent = P.stab.toFixed(2); };

function resize() { const w = $("view").clientWidth, h = $("view").clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener("resize", resize); resize();
let last = performance.now();
(function loop(t) {
  const dt = Math.min((t - last) / 1000, 0.05); last = t;
  if (P.playing) { const n = 4, h = dt * P.speed * 2 / n; for (let i = 0; i < n; i++) parcels.forEach(p => (p.focus || P.many) && step(p, h)); }
  updateVis(); controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop);
})(last);
