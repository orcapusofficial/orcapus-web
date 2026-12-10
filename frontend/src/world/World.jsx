/**
 * World
 * One fixed full-screen canvas behind the page with one THREE.Points cloud
 * (plus one LineSegments for the AI chapter's links: the brain's and the
 * knowledge graph's, within one edge budget). Every chapter reuses the same
 * particles: each shape is uploaded once, and the render loop binds the
 * current pair as aFrom / aTo whenever worldState.from / worldState.to change.
 *
 * Shapes that need the web font (".com"), logo.png or the product marks are
 * built as soon as those load; everything else is built at start-up.
 *
 * Screen-anchored placement (mapped through the current camera onto z = 0):
 *   Chapter I    the ".com" scene fits the space below the Chapter I copy
 *   Chapter IV   the Earth and particle logo sit on the logo <img>'s box
 *   Chapter VI   each product moon reports its on-screen position (moons.js)
 *                so a real link can follow it
 *
 * Renders from gsap.ticker, so Lenis, ScrollTrigger and the world share one
 * requestAnimationFrame loop. Skips rendering while the tab is hidden.
 * ?fps shows an FPS readout.
 */

import React, { useEffect, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  LineSegments,
  Matrix3,
  Matrix4,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three';
import { gsap } from '../motion/gsap';
import { vertexShader, fragmentShader, edgeVertexShader, edgeFragmentShader } from './shaders';
import { worldState } from './worldState';
import { emitFrame } from './frameBus';
import { moon, emitMoons, BURST_MS } from './moons';
import { mulberry32 } from './rng';
import { loadLogoSamples } from './logoSamples';
import { sampleImage } from './imageSamples';
import { products } from '../data/products';
import {
  buildDust,
  buildEarth,
  buildDotcom,
  buildBrain,
  buildGraph,
  buildQuantum,
  buildSphere,
  buildLogo,
  buildGrid,
  buildRings,
  buildConverge,
  buildOrbit,
  buildStreams,
  sampleText,
  BRAIN,
  DOTCOM,
  GRID,
  ORBIT,
  QUANTUM,
} from './shapes';

const FOV = 35;
const TAN_HALF = Math.tan(((FOV / 2) * Math.PI) / 180);
const TILT_Z = (18 * Math.PI) / 180;
const TILT_X = (9 * Math.PI) / 180;
const REV_SECONDS = 60;

/** Shader kind per shape (see shaders.js). */
const KIND = {
  dust: 0,
  earth: 1,
  earthFull: 1,
  earthEnd: 1,
  dotcom: 0,
  boom: 2,
  brain: 3,
  graph: 6,
  quantum: 4,
  sphere: 0,
  oring: 5,
  logo: 5,
  grid: 0,
  rings: 7,
  converge: 8,
  orbit: 9,
  streams: 10,
};

// Chapter I scene bounds in its local units (".com", copies, chart incl. spike).
const STAGE1 = { x0: -2.95, x1: 2.95, y0: -1.68, y1: 1.5 };

export function particleBudget() {
  const small = window.innerWidth < 768;
  const weak = (navigator.hardwareConcurrency || 8) <= 4;
  return small || weak ? 18000 : 60000;
}

/** Where things sit for a given viewport. */
function layout(w, h) {
  const aspect = w / h;
  if (aspect >= 1) {
    const baseZ = 4.6;
    const visH = 2 * baseZ * TAN_HALF;
    const visW = visH * aspect;
    return {
      portrait: false,
      baseZ,
      earth: new Vector3(Math.min(visW * 0.2, 1.45), 0.05, 0),
      // Brain, graph, quantum cloud, calm sphere and Chapter V's focus point:
      // right of centre, below the copy.
      center: new Vector3(Math.min(visW * 0.2, 1.4), -0.5, 0),
      centerScale: 0.9,
      orbit: new Vector3(0.2, -0.2, 0),
      oRadius: 0.42,
      moonR: 1.35,
      moonSize: 0.34,
      endEarthScale: 0.42,
    };
  }
  // Portrait: Earth ~78% of the width, in the upper part of the screen.
  const visW = 2 / 0.78;
  const visH = visW / aspect;
  const baseZ = visH / 2 / TAN_HALF;
  return {
    portrait: true,
    baseZ,
    earth: new Vector3(0, visH * 0.17, 0),
    center: new Vector3(0, -visH * 0.17, 0),
    centerScale: 0.75,
    orbit: new Vector3(0, -visH * 0.08, 0),
    oRadius: 0.4,
    moonR: 0.88, // + the mark's half-size at 1.4x hover stays inside the half-width (1.28)
    moonSize: 0.32,
    endEarthScale: 0.5,
  };
}

const World = () => {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const mobile = window.innerWidth < 768;
    const count = particleBudget();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    let disposed = false;

    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
    } catch (err) {
      console.warn('WebGL unavailable; the particle world is disabled.', err);
      return undefined;
    }
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x050505, 1);
    renderer.domElement.className = 'world-canvas';
    host.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);

    // Per-particle random (its own seed, so the shapes stay reproducible).
    const randA = mulberry32(7);
    const aRand = new Float32Array(count);
    let remnantCount = 0;
    let holdCount = 0;
    for (let i = 0; i < count; i++) {
      aRand[i] = randA();
      if (aRand[i] < DOTCOM.remnant) remnantCount++;
      if (aRand[i] < BRAIN.hold) holdCount++;
    }

    // Shapes built now (each with its own seed). The brain and the graph share
    // the edge budget: 2,000 links on desktop, 1,000 on phones.
    const dust = buildDust(count, mulberry32(20260101));
    const brain = buildBrain(count, mulberry32(3), aRand, mobile ? { nodes: 300, maxEdges: 450 } : { nodes: 520, maxEdges: 900 });
    const graph = buildGraph(count, mulberry32(4), aRand, BRAIN.hold, mobile ? { clusters: 38, maxEdges: 550 } : { clusters: 66, maxEdges: 1100 });
    const shapes = {
      dust,
      earth: buildEarth(count, mulberry32(20260102), dust),
      brain,
      graph,
      quantum: buildQuantum(count, mulberry32(5)),
      sphere: buildSphere(count, mulberry32(6)),
      earthFull: buildEarth(count, mulberry32(20260102), dust, 1),
      grid: buildGrid(count, mulberry32(8)),
      rings: buildRings(count, mulberry32(9)),
      converge: buildConverge(count, mulberry32(10)),
      streams: buildStreams(count, mulberry32(12)),
    };
    let dotcomGiant = 0;
    let logoInfo = null;
    let orbitInfo = null;

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(shapes.earth.position, 3)); // draw count only
    geometry.setAttribute('aRand', new BufferAttribute(aRand, 1));

    const attrs = {};
    let bound = { from: null, to: null };
    const bind = (from, to) => {
      if (!attrs[from] || !attrs[to]) return false;
      if (bound.from === from && bound.to === to) return true;
      geometry.setAttribute('aFrom', attrs[from].position);
      geometry.setAttribute('aFromAlt', attrs[from].alt);
      geometry.setAttribute('aStyleFrom', attrs[from].style);
      geometry.setAttribute('aTo', attrs[to].position);
      geometry.setAttribute('aToAlt', attrs[to].alt);
      geometry.setAttribute('aStyleTo', attrs[to].style);
      bound = { from, to };
      return true;
    };

    const ringTilts = QUANTUM.rings.map((r) => new Matrix4().makeRotationFromEuler(new Euler(...r.tilt, 'YXZ')));
    const moonColors = Array.from({ length: ORBIT.maxMoons }, (_, i) => new Color(products[i]?.brandColor || '#ffffff'));
    const uniforms = {
      uMix: { value: 0 },
      uStagger: { value: worldState.lag },
      uTime: { value: 0 },
      uNoise: { value: 0 },
      uSize: { value: mobile ? 2.3 : 2.0 },
      uPixelRatio: { value: pixelRatio },
      uSpin: { value: new Matrix3() },
      uMeshRot: { value: new Matrix3() },
      uRing0: { value: new Matrix3() },
      uRing1: { value: new Matrix3() },
      uRing2: { value: new Matrix3() },
      uFromKind: { value: 0 },
      uToKind: { value: 0 },
      uFromFx: { value: new Vector4() },
      uToFx: { value: new Vector4() },
      uFromScale: { value: new Vector3(1, 1, 1) },
      uToScale: { value: new Vector3(1, 1, 1) },
      uFromOffset: { value: new Vector3() },
      uToOffset: { value: new Vector3() },
      uRemnant: { value: DOTCOM.remnant },
      uHold: { value: BRAIN.hold },
      uGravity: { value: worldState.gravity },
      uDot: { value: new Vector3() },
      uDim: { value: 1 },
      uMoon: { value: Array.from({ length: ORBIT.maxMoons }, () => new Vector4()) },
      uMoonFx: { value: Array.from({ length: ORBIT.maxMoons }, () => new Vector4(0, 0, 0, 1)) },
      uMoonColor: { value: moonColors.map((c) => new Vector3(c.r, c.g, c.b)) },
    };

    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    });
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);

    // Links: the brain's (set 0) and the graph's (set 1) in one LineSegments.
    const be = brain.edges;
    const ge = graph.edges;
    const EV = (be.count + ge.count) * 2;
    const cat = (a, b, size) => {
      const out = new Float32Array(EV * size);
      out.set(a, 0);
      out.set(b, a.length);
      return out;
    };
    const fill = (n, v) => new Float32Array(n).fill(v);
    const eg = new BufferGeometry();
    eg.setAttribute('position', new BufferAttribute(cat(be.position, ge.position, 3), 3));
    eg.setAttribute('aOrigin', new BufferAttribute(cat(be.position, ge.origin, 3), 3));
    eg.setAttribute('aBirth', new BufferAttribute(cat(fill(be.count * 2, 0), ge.birth, 1), 1));
    eg.setAttribute('aSet', new BufferAttribute(cat(fill(be.count * 2, 0), fill(ge.count * 2, 1), 1), 1));
    eg.setAttribute('aT', new BufferAttribute(cat(be.t, ge.t, 1), 1));
    eg.setAttribute('aEdge', new BufferAttribute(cat(be.rand, ge.rand, 1), 1));
    eg.setAttribute('aCore', new BufferAttribute(cat(be.core, ge.core, 1), 1));
    eg.setAttribute('aHash', new BufferAttribute(cat(be.hash, ge.hash, 1), 1));
    eg.setAttribute('aHash2', new BufferAttribute(cat(be.hash2, ge.hash2, 1), 1));
    const edgeUniforms = {
      uMeshRot: uniforms.uMeshRot,
      uScale: { value: new Vector3(1, 1, 1) },
      uOffset: { value: new Vector3() },
      uGScale: { value: new Vector3(1, 1, 1) },
      uGOffset: { value: new Vector3() },
      uGrow: { value: 0 },
      uDissolve: { value: 0 },
      uAlphaCore: { value: 0 },
      uAlphaAll: { value: 0 },
      uPresence: { value: 0 },
      uGPresence: { value: 0 },
      uPulsePhase: { value: 0 },
      uFrenzy: { value: 0 },
    };
    const edgeMaterial = new ShaderMaterial({
      vertexShader: edgeVertexShader,
      fragmentShader: edgeFragmentShader,
      uniforms: edgeUniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    });
    const edges = new LineSegments(eg, edgeMaterial);
    edges.frustumCulled = false;
    edges.visible = false;
    scene.add(edges);

    // DOM anchors, measured without transforms (offset geometry): the stage is
    // fixed at the viewport's top-left, so offsets are viewport px.
    const boxOf = (el) => {
      let x = 0;
      let y = 0;
      for (let n = el; n; n = n.offsetParent) {
        x += n.offsetLeft;
        y += n.offsetTop;
      }
      return { left: x, top: y, right: x + el.offsetWidth, bottom: y + el.offsetHeight };
    };
    let lay = layout(window.innerWidth, window.innerHeight);
    let anchor = null; // logo <img> wrapper box
    let stage1Px = null; // Chapter I: where the scene's top-centre sits, and px per unit
    const readAnchors = () => {
      const el = document.querySelector('[data-world-anchor="logo"]');
      anchor = el ? boxOf(el) : null;
      const era = document.querySelector('[data-world-anchor="era-1"]');
      const w = window.innerWidth;
      const h = window.innerHeight;
      const pad = Math.max(12, Math.min(32, w * 0.04));
      const top = (era ? boxOf(era).bottom : h * 0.3) + 16;
      const bottom = h - 60;
      const regionW = w - pad * 2;
      const regionH = Math.max(80, bottom - top);
      const scale = Math.min(regionW / (STAGE1.x1 - STAGE1.x0), regionH / (STAGE1.y1 - STAGE1.y0));
      stage1Px = {
        cx: w / 2 - ((STAGE1.x0 + STAGE1.x1) / 2) * scale,
        top: top + (regionH - (STAGE1.y1 - STAGE1.y0) * scale) / 2,
        scale,
      };
    };
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      lay = layout(w, h);
      readAnchors();
    };
    resize();
    window.addEventListener('resize', resize);
    // Fonts and timeline rebuilds can move the copy: re-measure on those too.
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(readAnchors) : null;
    const observeAnchors = () => {
      document.querySelectorAll('[data-world-anchor]').forEach((el) => ro?.observe(el));
      readAnchors();
    };
    observeAnchors();

    // Upload a shape now (nothing drawn), so no chapter hitches on first use.
    const addShape = (name, s) => {
      const position = new BufferAttribute(s.position, 3);
      attrs[name] = {
        position,
        alt: s.alt ? new BufferAttribute(s.alt, 3) : position,
        style: new BufferAttribute(s.style, 4),
      };
      shapes[name] = s;
      geometry.setDrawRange(0, 0);
      bind(name, name);
      renderer.render(scene, camera);
      geometry.setDrawRange(0, Infinity);
    };
    Object.entries(shapes).forEach(([name, s]) => addShape(name, s));
    attrs.earthEnd = attrs.earthFull; // the closing Earth: same targets, own placement
    shapes.earthEnd = shapes.earthFull;
    bound = { from: null, to: null };

    // Shapes that wait for the font, the logo image and the product marks.
    (async () => {
      try {
        await document.fonts.load('500 360px "General Sans"');
      } catch (e) {
        /* fall back to whatever font the canvas has */
      }
      if (disposed) return;
      const dc = buildDotcom(count, mulberry32(11), aRand, dust, sampleText('.com'));
      addShape('dotcom', dc.dotcom);
      addShape('boom', dc.boom);
      dotcomGiant = dc.dotcom.joined;
      uniforms.uDot.value.set(...dc.dotCenter);
      bound = { from: null, to: null };

      const samples = await loadLogoSamples();
      if (disposed) return;
      const lg = buildLogo(count, mulberry32(13), shapes.earthFull, samples);
      addShape('oring', lg.oring);
      addShape('logo', lg.logo);
      logoInfo = samples;
      bound = { from: null, to: null };
      observeAnchors();

      const marks = await Promise.all(products.slice(0, ORBIT.maxMoons).map((p) => sampleImage(p.logo.mark.src)));
      if (disposed) return;
      const ob = buildOrbit(count, mulberry32(14), dust, samples, marks);
      addShape('orbit', ob);
      orbitInfo = ob;
      bound = { from: null, to: null };
    })().catch((err) => console.warn('Particle shapes could not be built.', err));

    // Screen px → world point on the z = 0 plane, through the current camera.
    const view = { halfH: 1, halfW: 1, perPx: 1 };
    const toWorld = (px, py, out) => {
      out.x = camera.position.x + ((px / window.innerWidth) * 2 - 1) * view.halfW;
      out.y = camera.position.y + (1 - (py / window.innerHeight) * 2) * view.halfH;
      out.z = 0;
      return out;
    };
    const logoOffset = new Vector3();
    const logoScale = new Vector3(1, -1, 1);
    const logoCorner = new Vector3();
    const oCenter = new Vector3();
    let oRadius = 1;
    const stage1Offset = new Vector3();
    let stage1Scale = 1;
    const place = () => {
      view.halfH = camera.position.z * TAN_HALF;
      view.halfW = view.halfH * camera.aspect;
      view.perPx = (2 * view.halfH) / window.innerHeight;
      if (stage1Px) {
        toWorld(stage1Px.cx, stage1Px.top + STAGE1.y1 * stage1Px.scale, stage1Offset);
        stage1Scale = stage1Px.scale * view.perPx;
      }
      if (!anchor || !logoInfo) {
        logoOffset.copy(lay.center);
        logoScale.set(1, -1, 1);
        oCenter.copy(lay.center);
        oRadius = lay.centerScale;
        return;
      }
      toWorld(anchor.left, anchor.top, logoOffset);
      toWorld(anchor.right, anchor.bottom, logoCorner);
      logoScale.set(logoCorner.x - logoOffset.x, logoCorner.y - logoOffset.y, 1);
      oCenter.set(logoOffset.x + logoInfo.center[0] * logoScale.x, logoOffset.y + logoInfo.center[1] * logoScale.y, 0);
      oRadius = logoInfo.rCres * logoScale.x;
    };

    // Per-shape placement and effect for the current state.
    const scaleOf = (name, out) => {
      const s = worldState;
      switch (name) {
        case 'dotcom':
        case 'boom':
          return out.setScalar(stage1Scale);
        case 'brain':
          return out.setScalar(lay.centerScale * 0.82 * s.meshScale);
        case 'graph':
          return out.setScalar(lay.centerScale * 0.82);
        case 'quantum':
        case 'sphere':
          return out.setScalar(lay.centerScale);
        case 'earthFull':
          return out.setScalar(oRadius * s.earthScale);
        case 'oring':
        case 'logo':
          return out.copy(logoScale);
        case 'grid':
          return out.setScalar(Math.max(view.halfW / GRID.halfW, view.halfH / GRID.halfH) * 1.04);
        case 'rings':
          return out.setScalar(Math.hypot(view.halfW, view.halfH) * 1.6);
        case 'converge':
          return out.setScalar(lay.portrait ? 0.8 : 1);
        case 'orbit':
          return out.setScalar(lay.oRadius);
        case 'streams':
          return out.set(view.halfW * 1.08, view.halfH / 2.6, 1);
        case 'earthEnd':
          return out.setScalar(lay.endEarthScale);
        default:
          return out.set(1, 1, 1);
      }
    };
    const offsetOf = (name, out) => {
      switch (name) {
        case 'earth':
          return out.copy(lay.earth);
        case 'dotcom':
        case 'boom':
          return out.copy(stage1Offset);
        case 'brain':
        case 'graph':
        case 'quantum':
        case 'sphere':
        case 'rings':
        case 'converge':
          return out.copy(lay.center);
        case 'earthFull':
          return out.copy(oCenter);
        case 'oring':
        case 'logo':
          return out.copy(logoOffset);
        case 'grid':
        case 'streams':
          return out.set(camera.position.x, camera.position.y, 0);
        case 'orbit':
          return out.copy(lay.orbit);
        case 'earthEnd':
          return out.set(0, camera.position.y - view.halfH, 0); // half an Earth rising from the bottom edge
        default:
          return out.set(0, 0, 0);
      }
    };
    const fxOf = (name, out) => {
      const s = worldState;
      if (name === 'boom') return out.set(s.burst, s.spike, s.crash, s.chartFade);
      if (name === 'brain') return out.set(0, s.frenzy, 0, 0);
      if (name === 'graph') return out.set(s.dissolve, s.grow, s.frenzy, 0);
      if (name === 'quantum') return out.set(s.superpos, s.breath, 0, 0);
      if (name === 'oring' || name === 'logo') return out.set(s.logoFade, 0, 0, 0);
      return out.set(0, 0, 0, 0);
    };
    // How many particles have joined the shape's structure right now.
    const joinedOf = (name) => {
      const s = worldState;
      switch (name) {
        case 'dust':
          return 0;
        case 'earth':
          return shapes.earth.joined;
        case 'dotcom':
          return dotcomGiant;
        case 'boom':
          return count + (remnantCount - count) * Math.min(1, Math.pow(s.burst, 0.7));
        case 'graph': {
          const born = graph.bornBy(s.grow);
          return born + (holdCount - born) * Math.min(1, Math.pow(s.dissolve, 0.8));
        }
        case 'orbit':
          return orbitInfo ? orbitInfo.joined : count;
        default:
          return count;
      }
    };

    // Product moons: orbits on the clock, hover eases in, clicks burst.
    const moonAngle = products.map((_, i) => i * 2.1 + 0.6);
    const moonHover = products.map(() => 0);
    const mv = new Vector3();
    const mv2 = new Vector3();
    const updateMoons = (dt, t, now) => {
      const n = orbitInfo ? orbitInfo.moons : 0;
      for (let i = 0; i < n; i++) {
        const m = moon(i);
        moonHover[i] += ((m.hover ? 1 : 0) - moonHover[i]) * Math.min(1, dt * 7);
        moonAngle[i] += dt * (0.32 / (1 + i * 0.45)) * (1 - moonHover[i]);
        const R = lay.moonR * (1 + i * 0.32);
        const a = moonAngle[i];
        const lx = Math.cos(a) * R;
        const ly = Math.sin(a) * R * (0.22 + i * 0.06) + Math.cos(a) * R * 0.08;
        const lz = Math.sin(a) * R * 0.85;
        mv.set(lay.orbit.x + lx, lay.orbit.y + ly, lay.orbit.z + lz);
        const front = 0.5 + 0.5 * (lz / (R * 0.85));
        const burst = m.burstAt ? Math.min(1, (now - m.burstAt) / BURST_MS) : 0;
        uniforms.uMoon.value[i].set(mv.x, mv.y, mv.z, lay.moonSize);
        uniforms.uMoonFx.value[i].set(moonHover[i], (t * 0.7) % 1, burst, 0.55 + 0.45 * front);
        // On-screen position for the link and readout.
        mv2.copy(mv).project(camera);
        m.x = (mv2.x * 0.5 + 0.5) * window.innerWidth;
        m.y = (1 - (mv2.y * 0.5 + 0.5)) * window.innerHeight;
        mv2.set(mv.x + lay.moonSize * 0.6 * (1 + 0.4 * moonHover[i]), mv.y, mv.z + moonHover[i] * 0.6).project(camera);
        m.r = Math.abs((mv2.x * 0.5 + 0.5) * window.innerWidth - m.x);
        m.front = front;
      }
      emitMoons();
    };

    // FPS readout (?fps).
    const showFps = new URLSearchParams(window.location.search).has('fps');
    let fpsEl = null;
    if (showFps) {
      fpsEl = document.createElement('div');
      fpsEl.className = 'fps-readout';
      document.body.appendChild(fpsEl);
    }
    let fpsFrames = 0;
    let fpsSince = performance.now();
    const fpsLog = [];

    const m4 = new Matrix4();
    const tilt4 = new Matrix4();
    const tiltX4 = new Matrix4();
    let spinAngle = 0;
    let pulsePhase = 0;
    const ringAngles = [0, 0, 0];
    let last = performance.now();
    const start = last;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (document.hidden) return;

      const s = worldState;
      const t = (now - start) / 1000;

      // Camera: scroll-driven dolly, look point (eased toward the brain with
      // camFocus), plus a slow breath.
      const lookX = lay.center.x * s.camFocus;
      const lookY = s.camLookY + (lay.center.y - s.camLookY) * s.camFocus;
      const z = lay.baseZ * s.camDolly + Math.sin(t * 0.35) * 0.06 * s.camBreath;
      camera.position.set(lookX, lookY + Math.sin(t * 0.27) * 0.03 * s.camBreath, z);
      camera.lookAt(lookX, lookY, 0);
      camera.updateMatrixWorld();
      place();

      const ok = bind(s.from, s.to);
      const mix = s.from === 'dust' && s.to === 'earth' ? s.gather : s.mix;

      // Earth spin; `lock` unwinds it to face the camera, upright and still.
      spinAngle += dt * ((Math.PI * 2) / REV_SECONDS) * s.spinSpeed;
      const unlock = 1 - s.lock;
      const wrapped = Math.atan2(Math.sin(spinAngle), Math.cos(spinAngle));
      tilt4.makeRotationZ(-TILT_Z * unlock).multiply(tiltX4.makeRotationX(TILT_X * unlock));
      uniforms.uSpin.value.setFromMatrix4(m4.makeRotationY(wrapped * unlock).premultiply(tilt4));
      uniforms.uMeshRot.value.setFromMatrix4(m4.makeRotationY(Math.sin(t * 0.18) * 0.22));
      QUANTUM.rings.forEach((r, i) => {
        ringAngles[i] += dt * r.speed * s.ringSpeed;
        uniforms[`uRing${i}`].value.setFromMatrix4(m4.makeRotationY(ringAngles[i]).premultiply(ringTilts[i]));
      });
      updateMoons(dt, t, now);

      uniforms.uMix.value = mix;
      uniforms.uStagger.value = s.lag;
      uniforms.uTime.value = t;
      uniforms.uNoise.value = s.noise;
      uniforms.uGravity.value = s.gravity;
      uniforms.uDim.value = s.dim;
      uniforms.uFromKind.value = KIND[s.from];
      uniforms.uToKind.value = KIND[s.to];
      fxOf(s.from, uniforms.uFromFx.value);
      fxOf(s.to, uniforms.uToFx.value);
      scaleOf(s.from, uniforms.uFromScale.value);
      scaleOf(s.to, uniforms.uToScale.value);
      offsetOf(s.from, uniforms.uFromOffset.value);
      offsetOf(s.to, uniforms.uToOffset.value);
      points.visible = ok;

      // Links: while the brain or the graph is one side of the pair.
      const presenceOf = (name) => {
        const brainToGraph = s.from === 'brain' && s.to === 'graph';
        if (s.to === name) return brainToGraph ? Math.min(1, mix / 0.3) : 1;
        if (s.from === name) return 1 - Math.min(1, mix / (brainToGraph ? 0.3 : 0.15));
        return 0;
      };
      const pb = presenceOf('brain');
      const pg = presenceOf('graph');
      edges.visible = ok && pb + pg > 0 && (s.edgesCore > 0 || s.edgesAll > 0);
      if (edges.visible) {
        pulsePhase += dt * (0.25 + s.frenzy * 1.6);
        scaleOf('brain', edgeUniforms.uScale.value);
        offsetOf('brain', edgeUniforms.uOffset.value);
        scaleOf('graph', edgeUniforms.uGScale.value);
        offsetOf('graph', edgeUniforms.uGOffset.value);
        edgeUniforms.uPresence.value = pb;
        edgeUniforms.uGPresence.value = pg;
        edgeUniforms.uGrow.value = s.grow;
        edgeUniforms.uAlphaCore.value = s.edgesCore;
        edgeUniforms.uAlphaAll.value = s.edgesAll;
        edgeUniforms.uDissolve.value = s.dissolve;
        edgeUniforms.uFrenzy.value = s.frenzy;
        edgeUniforms.uPulsePhase.value = pulsePhase;
      }

      renderer.render(scene, camera);

      if (ok) {
        const joinedFrom = joinedOf(s.from);
        const joinedTo = joinedOf(s.to);
        emitFrame(Math.round(joinedFrom + (joinedTo - joinedFrom) * mix), count);
      }

      fpsFrames++;
      if (now - fpsSince >= 500) {
        const fps = (fpsFrames * 1000) / (now - fpsSince);
        fpsLog.push(fps);
        if (fpsLog.length > 120) fpsLog.shift();
        const avg = fpsLog.reduce((a, b) => a + b, 0) / fpsLog.length;
        window.__orcapusFps = { now: fps, avg, samples: fpsLog.length };
        if (fpsEl) {
          fpsEl.textContent = `${fps.toFixed(0)} FPS · AVG ${avg.toFixed(0)} · ${count.toLocaleString('en-US')} PTS · ${EV / 2} LINKS · DPR ${pixelRatio}`;
        }
        fpsFrames = 0;
        fpsSince = now;
      }
    };
    gsap.ticker.add(tick);
    if (import.meta.env.DEV) {
      // Inspection hook for development checks (not in production builds).
      window.__world = { camera, view, get stage1Px() { return stage1Px; }, get stage1Scale() { return stage1Scale; }, stage1Offset, logoOffset, logoScale };
    }

    return () => {
      disposed = true;
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', resize);
      ro?.disconnect();
      fpsEl?.remove();
      geometry.dispose();
      eg.dispose();
      material.dispose();
      edgeMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="world" aria-hidden="true" />;
};

export default World;
