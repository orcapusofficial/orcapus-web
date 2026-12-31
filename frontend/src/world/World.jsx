/**
 * World
 * One fixed full-screen canvas behind the page with one THREE.Points cloud
 * (plus one LineSegments for the AI chapter's links: the brain's and the
 * knowledge graph's, within one edge budget). Every chapter reuses the same
 * particles: each shape is uploaded once, and the render loop binds the
 * current pair as aFrom / aTo whenever worldState.from / worldState.to change.
 *
 * Shapes that need the web font (".com") or logo.png are built as soon as
 * those load; everything else is built at start-up.
 *
 * Screen-anchored placement (mapped through the current camera onto z = 0):
 *   Chapter I    the ".com" scene fits the space below the Chapter I copy
 *   Chapter IV   the Earth and particle logo sit on the logo <img>'s box
 *
 * Our Products: the Earth turns each product's impact site to the
 * camera (slerp toward a facing rotation), the crater and its glow are drawn
 * by the particle shader (uImp* uniforms), the asteroid is one small Points
 * object reused for every product, and the camera dives into the crater.
 * Each crater's on-screen point is published through impactView.js for the
 * DOM badges (ProductImpact.jsx).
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
  Euler,
  LineSegments,
  Matrix3,
  Matrix4,
  PerspectiveCamera,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three';
import { isPhone, isSideways, storyHeight } from '../motion/viewport';
import { gsap } from '../motion/gsap';
import {
  vertexShader,
  fragmentShader,
  edgeVertexShader,
  edgeFragmentShader,
  asteroidVertexShader,
  asteroidFragmentShader,
} from './shaders';
import { impactProducts, MAX_IMPACTS } from '../data/products';
import { impactView } from './impactView';
import { worldState } from './worldState';
import { emitFrame } from './frameBus';
import { mulberry32 } from './rng';
import { loadLogoSamples } from './logoSamples';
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
  sampleText,
  BRAIN,
  DOTCOM,
  GRID,
  QUANTUM,
} from './shapes';

const FOV = 35;
const TAN_HALF = Math.tan(((FOV / 2) * Math.PI) / 180);
const TILT_Z = (18 * Math.PI) / 180;
const TILT_X = (9 * Math.PI) / 180;
const REV_SECONDS = 60;
const CRATER_R = 0.17; // crater radius in radians (as in shaders.js)
const DIVE_VIEW = (20 * Math.PI) / 180; // the dive's viewing angle off the surface normal
const DIVE_DROP = 0.08; // the crater sits this far (of the viewport's height) below its centre
const RIM_N = 48; // rim samples for the crater's on-screen ellipse
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// The purple floor's visible edge (the badge colour fades out past the rim),
// in crater radii: measured from the rendered pixels at the reveal.
// The purple floor's outer edge: where the shader's badge colour is still
// >= 75% (1 - smoothstep(1.02 R0, 1.6 R0) = 0.75), in crater radii; checked
// against the purple's visible extent in the rendered pixels.
const PURPLE_EDGE = 1.02 + 0.58 * 0.326;
// Our Products' framing: clear space between the title and the globe (px).
const titleGap = (h) => Math.max(28, h * 0.045);
const edgeGap = (h) => Math.max(20, h * 0.03);

/** Shader kind per shape (see shaders.js). */
const KIND = {
  dust: 0,
  earth: 1,
  earthFull: 1,
  globe: 1,
  dotcom: 0,
  boom: 2,
  brain: 3,
  graph: 6,
  quantum: 4,
  sphere: 0,
  oring: 5,
  logo: 5,
  grid: 11,
  rings: 7,
  converge: 8,
};

// Chapter I scene bounds in its local units (".com", copies, chart incl. spike).
const STAGE1 = { x0: -2.95, x1: 2.95, y0: -1.68, y1: 1.5 };

export function particleBudget() {
  const weak = (navigator.hardwareConcurrency || 8) <= 4;
  return isPhone() || weak ? 18000 : 60000;
}

/** Where things sit for a given viewport. `header` = the header's height on a
 * phone held sideways (the Opening's Earth stays clear of it), else 0. */
function layout(w, h, header) {
  const aspect = w / h;
  if (aspect >= 1) {
    const baseZ = 4.6;
    const visH = 2 * baseZ * TAN_HALF;
    const visW = visH * aspect;
    let earthY = 0.05;
    let earthScale = 1;
    if (header) {
      const perPx = visH / h;
      const gap = 10;
      const r = 1 / Math.sqrt(1 - 1 / (baseZ * baseZ)) / perPx; // the sphere's on-screen radius
      earthScale = Math.min(1, (h - header - gap * 2) / (2 * r));
      earthY = Math.min(earthY, (h / 2 - header - gap - r * earthScale) * perPx);
    }
    return {
      portrait: false,
      baseZ,
      earth: new Vector3(Math.min(visW * 0.2, 1.45), earthY, 0),
      earthScale,
      // Brain, graph, quantum cloud, calm sphere and Principles' focus point:
      // right of centre, below the copy.
      center: new Vector3(Math.min(visW * 0.2, 1.4), -0.5, 0),
      centerScale: 0.9,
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
    earthScale: 1,
    center: new Vector3(0, -visH * 0.17, 0),
    centerScale: 0.75,
  };
}

/** A product's impact site as a unit vector in the Earth's own frame
 * (shapes/earth.js: lon 0 faces +z). */
function siteDir([latDeg, lonDeg]) {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
}

const World = () => {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const mobile = isPhone();
    // The canvas's own CSS size (fixed, inset 0: it excludes a classic
    // scrollbar, which window.innerWidth includes). Every projection to px
    // uses it, so the DOM badges sit exactly on what the canvas shows.
    let viewW = host.clientWidth || window.innerWidth;
    // On touch screens the story is laid out in a height the address bar can't
    // change (motion/viewport.js); the canvas is taller (bufH) and shows more
    // of the same view below it, so there is never a gap when the bar hides.
    let bufH = host.clientHeight || window.innerHeight;
    let viewH = storyHeight() ?? bufH;
    // One budget for everything: the asteroid is its own small Points, so the
    // main Points gets the rest.
    const budget = particleBudget();
    const AST = mobile ? { head: 90, trail: 140, spark: 20 } : { head: 220, trail: 330, spark: 50 };
    const astN = AST.head + AST.trail + AST.spark;
    const count = budget - astN;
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
      // The full Earth, with a dense detail patch around each impact site.
      earthFull: buildEarth(
        count,
        mulberry32(20260102),
        dust,
        1,
        // Three nested caps (same particle size and style): the densest right
        // behind the mark, so the colour reads evenly there.
        impactProducts.flatMap((prod) => {
          const dir = siteDir(prod.impactLatLon);
          const n = (x) => Math.floor(x / impactProducts.length);
          return [
            { dir, count: n(mobile ? 1000 : 3500), cap: mobile ? 0.3 : 0.4 },
            { dir, count: n(mobile ? 900 : 3000), cap: 0.26 },
            { dir, count: n(mobile ? 3600 : 6000), cap: 0.19 }, // the whole crater, to the rim
          ];
        })
      ),
      grid: buildGrid(count, mulberry32(8)),
      rings: buildRings(count, mulberry32(9)),
      converge: buildConverge(count, mulberry32(10)),
    };
    let dotcomGiant = 0;
    let logoInfo = null;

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
    const uniforms = {
      uMix: { value: 0 },
      uStagger: { value: worldState.lag },
      uTime: { value: 0 },
      uNoise: { value: 0 },
      uSize: { value: mobile ? 2.3 : 2.0 },
      uPixelRatio: { value: pixelRatio },
      uSoft: { value: new Vector2(1, 1) }, // see resize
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
      uImpDir: { value: Array.from({ length: MAX_IMPACTS }, () => new Vector3(0, 0, 1)) },
      uImpColor: { value: Array.from({ length: MAX_IMPACTS }, () => new Vector3(1, 1, 1)) },
      uImpA: { value: Array.from({ length: MAX_IMPACTS }, () => new Vector4()) },
      uImpB: { value: Array.from({ length: MAX_IMPACTS }, () => new Vector2()) },
      uDive: { value: 0 },
      uMinDepth: { value: 0 },
    };

    // Product impacts: the site (unit vector in the Earth's own frame, as in
    // shapes/earth.js: lon 0 faces +z), the rotation that turns it to face
    // the camera slightly up and right of the globe's centre, the colour.
    const DEG = Math.PI / 180;
    const FACE_LON = 22 * DEG;
    const FACE_LAT = 16 * DEG;
    const rgb = (hex) => new Vector3(parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255);
    const impacts = impactProducts.map((prod, i) => {
      const [lat, lon] = prod.impactLatLon.map((v) => v * DEG);
      const dir = new Vector3(...siteDir(prod.impactLatLon));
      const face = new Matrix4()
        .makeRotationY(FACE_LON)
        .multiply(new Matrix4().makeRotationX(lat - FACE_LAT))
        .multiply(new Matrix4().makeRotationY(-lon));
      uniforms.uImpDir.value[i].copy(dir);
      uniforms.uImpColor.value[i].copy(rgb(prod.brandColor));
      return { dir, face: new Quaternion().setFromRotationMatrix(face), color: rgb(prod.brandColor), world: new Vector3(), normal: new Vector3() };
    });
    // A fixed sample of each crater's actual purple floor particles (~300,
    // chosen once from the full Earth's targets: 200 across the floor, 100 in
    // its outer band up to the edge), projected each frame of the reveal to
    // find the floor's on-screen extent. [x, y, z (unit sphere), u = angle / R0].
    const purpleSamples = impacts.map((im) => {
      const pos = shapes.earthFull.position;
      const edge = PURPLE_EDGE * CRATER_R;
      const inner = [];
      const band = [];
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i];
        const y = pos[i + 1];
        const z = pos[i + 2];
        const len = Math.hypot(x, y, z);
        if (Math.abs(len - 1) > 0.02) continue;
        const ang = Math.acos(Math.min(1, (x * im.dir.x + y * im.dir.y + z * im.dir.z) / len));
        if (ang > edge) continue;
        (ang < edge * 0.85 ? inner : band).push(x / len, y / len, z / len, ang / CRATER_R);
      }
      const pick = (arr, n) => {
        const m = arr.length / 4;
        const out = [];
        for (let j = 0; j < Math.min(n, m); j++) {
          const i = Math.floor((j * m) / Math.min(n, m)) * 4;
          out.push(arr[i], arr[i + 1], arr[i + 2], arr[i + 3]);
        }
        return out;
      };
      return new Float32Array([...pick(inner, 200), ...pick(band, 100)]);
    });
    impactView.items = impacts.map(() => ({ x: 0, y: 0, diameter: 0, normal: [0, 0, 1], facing: -1, inView: false }));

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

    // The asteroid: head, tapering trail, sparks (reused for every product).
    const astRand = mulberry32(21);
    const aSeed = new Float32Array(astN * 4);
    const aRole = new Float32Array(astN);
    for (let i = 0; i < astN; i++) {
      for (let c = 0; c < 3; c++) aSeed[i * 4 + c] = astRand() - 0.5;
      aSeed[i * 4 + 3] = astRand();
      aRole[i] = i < AST.head ? 0 : i < AST.head + AST.trail ? 1 : 2;
    }
    const ag = new BufferGeometry();
    ag.setAttribute('position', new BufferAttribute(new Float32Array(astN * 3), 3));
    ag.setAttribute('aSeed', new BufferAttribute(aSeed, 4));
    ag.setAttribute('aRole', new BufferAttribute(aRole, 1));
    const astUniforms = {
      uStart: { value: new Vector3() },
      uEnd: { value: new Vector3() },
      uN: { value: new Vector3(0, 0, 1) },
      uT1: { value: new Vector3(1, 0, 0) },
      uT2: { value: new Vector3(0, 1, 0) },
      uFly: { value: 0 },
      uSpark: { value: 0 },
      uHeadR: { value: 0.05 },
      uEarthR: { value: 1 },
      uSize: uniforms.uSize,
      uPixelRatio: uniforms.uPixelRatio,
      uColor: { value: new Vector3(1, 1, 1) },
      uDim: uniforms.uDim,
    };
    const astMaterial = new ShaderMaterial({
      vertexShader: asteroidVertexShader,
      fragmentShader: asteroidFragmentShader,
      uniforms: astUniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    });
    const asteroid = new Points(ag, astMaterial);
    asteroid.frustumCulled = false;
    asteroid.visible = false;
    scene.add(asteroid);

    const hoverE = impactProducts.map(() => 0);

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
    let headerH = 0; // the header's height on a phone held sideways, else 0
    const readHeader = () => {
      headerH = isSideways() ? document.querySelector('.site-header')?.offsetHeight || 0 : 0;
    };
    readHeader();
    let lay = layout(viewW, viewH, headerH);
    let anchor = null; // logo <img> wrapper box
    let stage1Px = null; // Chapter I: where the scene's top-centre sits, and px per unit
    let titleBox = null; // Our Products' heading: its text's box (px), for the framing
    const readAnchors = () => {
      const th = document.querySelector('[data-world-anchor="products-title"]');
      const tt = th?.querySelector('.ln-inner');
      if (th && tt) {
        const hb = boxOf(th);
        const r = document.createRange();
        r.selectNodeContents(tt);
        const tw = r.getBoundingClientRect().width; // the text's width (translate only moves it vertically)
        titleBox = { left: hb.left, top: hb.top, right: hb.left + tw, bottom: hb.bottom };
      } else titleBox = null;
      const el = document.querySelector('[data-world-anchor="logo"]');
      anchor = el ? boxOf(el) : null;
      const era = document.querySelector('[data-world-anchor="era-1"]');
      const w = viewW;
      const h = viewH;
      const pad = Math.max(12, Math.min(32, w * 0.04));
      // Below the copy; on a phone held sideways, to the right of it.
      const side = isSideways();
      const left = side ? w * 0.5 : pad;
      const top = side ? headerH + 12 : (era ? boxOf(era).bottom : h * 0.3) + 16;
      const bottom = side ? h - 12 : h - 60;
      const regionW = w - pad - left;
      const regionH = Math.max(80, bottom - top);
      const scale = Math.min(regionW / (STAGE1.x1 - STAGE1.x0), regionH / (STAGE1.y1 - STAGE1.y0));
      stage1Px = {
        cx: left + regionW / 2 - ((STAGE1.x0 + STAGE1.x1) / 2) * scale,
        top: top + (regionH - (STAGE1.y1 - STAGE1.y0) * scale) / 2,
        scale,
      };
    };
    const resize = () => {
      viewW = host.clientWidth || window.innerWidth;
      bufH = host.clientHeight || window.innerHeight;
      viewH = storyHeight() ?? bufH;
      const w = viewW;
      const h = viewH;
      renderer.setSize(w, bufH, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      readHeader();
      lay = layout(w, h, headerH);
      // Sideways the scene shrinks with the height but its points don't, so they
      // overlap by its square: tone the coloured ones down by as much.
      if (isSideways()) uniforms.uSoft.value.set(0.8, Math.min(1, 0.5 * (h / 340) ** 2));
      else uniforms.uSoft.value.set(1, 1);
      readAnchors();
    };
    resize();
    // Resizing the canvas clears it, so on touch screens only a real change does.
    const onResize = () => {
      if (storyHeight() !== null && (host.clientWidth || window.innerWidth) === viewW && storyHeight() === viewH) return;
      resize();
    };
    window.addEventListener('resize', onResize);
    // A scrollbar appearing or going changes the canvas's width without a
    // window resize.
    const hostRo = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      if (host.clientWidth !== viewW || host.clientHeight !== bufH) resize();
    }) : null;
    hostRo?.observe(host);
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
    // Our Products' centred globe: the full Earth's targets, own placement.
    attrs.globe = attrs.earthFull;
    shapes.globe = shapes.earthFull;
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
    })().catch((err) => console.warn('Particle shapes could not be built.', err));

    // Screen px → world point on the z = 0 plane, through the current camera.
    const view = { halfH: 1, halfW: 1, perPx: 1 };
    const toWorld = (px, py, out) => {
      out.x = camera.position.x + ((px / viewW) * 2 - 1) * view.halfW;
      out.y = camera.position.y + (1 - (py / viewH) * 2) * view.halfH;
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
    let globeR = 1;
    const globeOffset = new Vector3();
    const place = () => {
      view.halfH = camera.position.z * TAN_HALF;
      view.halfW = view.halfH * camera.aspect;
      view.perPx = (2 * view.halfH) / viewH;
      // Our Products' globe: centred, sized from the base view (not the
      // current camera, so the dive doesn't change it).
      const h0 = lay.baseZ * TAN_HALF;
      globeR = Math.min(h0 * 0.6, h0 * camera.aspect * 0.8);
      // Framed below (and a little right of) the "Our Products" heading:
      // scaled down and shifted down where the window is short, never under
      // the title. Perspective makes the sphere ~3% larger than its radius.
      globeOffset.set(0, 0, 0);
      if (titleBox) {
        const W = viewW;
        const H = viewH;
        const perPx = (2 * h0) / H;
        // Sideways: beside the heading, not under it.
        const side = isSideways();
        const top = side ? headerH + edgeGap(H) / 2 : titleBox.bottom + titleGap(H);
        const bottom = H - edgeGap(H);
        const P = 1.03;
        globeR = Math.min(globeR, ((bottom - top) / 2 / P) * perPx);
        const rPx = (globeR / perPx) * P;
        const cy = Math.min(Math.max(H / 2, top + rPx), bottom - rPx);
        const cx = side ? W * 0.68 : lay.portrait ? W / 2 : Math.min(W / 2 + W * 0.06, W - edgeGap(H) - rPx);
        globeOffset.set((cx - W / 2) * perPx, (H / 2 - cy) * perPx, 0);
      }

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
      // Docked (end of Chapter IV on): the particle logo sits on the crisp
      // logo's flight box, in the header, so Our Products' Earth forms out of it.
      let box = anchor;
      if (worldState.logoDock > 0) {
        const fl = document.querySelector('.logo-flight');
        const r = fl && fl.getBoundingClientRect();
        if (r && r.width > 0) {
          const k = worldState.logoDock;
          box = {
            left: anchor.left + (r.left - anchor.left) * k,
            top: anchor.top + (r.top - anchor.top) * k,
            right: anchor.right + (r.right - anchor.right) * k,
            bottom: anchor.bottom + (r.bottom - anchor.bottom) * k,
          };
        }
      }
      toWorld(box.left, box.top, logoOffset);
      toWorld(box.right, box.bottom, logoCorner);
      logoScale.set(logoCorner.x - logoOffset.x, logoCorner.y - logoOffset.y, 1);
      oCenter.set(logoOffset.x + logoInfo.center[0] * logoScale.x, logoOffset.y + logoInfo.center[1] * logoScale.y, 0);
      oRadius = logoInfo.rCres * logoScale.x;
    };

    // Per-shape placement and effect for the current state.
    const scaleOf = (name, out) => {
      const s = worldState;
      switch (name) {
        case 'earth':
          return out.setScalar(lay.earthScale);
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
          return out.setScalar(Math.max(view.halfW / GRID.halfW, (view.halfH * Math.max(1, (2 * bufH) / viewH - 1)) / GRID.halfH) * 1.04);
        case 'rings':
          return out.setScalar(Math.hypot(view.halfW, view.halfH) * 1.6);
        case 'converge':
          return out.setScalar(lay.portrait ? 0.8 : 1);
        case 'globe':
          return out.setScalar(globeR);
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
          return out.set(camera.position.x, camera.position.y, 0);
        case 'globe':
          return out.copy(globeOffset);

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
        default:
          return count;
      }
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
    const rot4 = new Matrix4();
    const qSpin = new Quaternion();
    const qEarth = new Quaternion();
    const v3 = new Vector3();
    const v3b = new Vector3();
    const look = new Vector3();
    const rimT1 = new Vector3();
    const rimT2 = new Vector3();
    const rimPx = impactProducts.map(() => new Float32Array(RIM_N * 2));
    /*
     * The dive's framing: the camera DIVE_VIEW off the crater's normal, the
     * crater DIVE_DROP below the viewport's centre, unless the globe's
     * silhouette would then reach the "Our Products" heading: then the crater
     * moves down and right (least change first), and only if no position
     * fits is the crater made smaller. Cached: it changes only with the site,
     * the Earth's placement, the viewport and the heading.
     */
    const frameCam = new PerspectiveCamera(FOV, 1, 0.1, 100);
    const frameOut = { cam: new Vector3(), look: new Vector3() };
    const fA = new Vector3();
    const fB = new Vector3();
    const fC = new Vector3();
    let frameKey = '';
    const toPx = (v, out) => {
      v.project(frameCam);
      out[0] = (v.x * 0.5 + 0.5) * viewW;
      out[1] = (0.5 - v.y * 0.5) * viewH;
      return out;
    };
    const diveFrame = (im, earthR, dist0) => {
      const W = viewW;
      const H = viewH;
      const N = im.normal;
      const key = [W, H, N.x.toFixed(3), N.y.toFixed(3), N.z.toFixed(3), earthR.toFixed(3), earthOffset.x.toFixed(3), earthOffset.y.toFixed(3), titleBox ? `${titleBox.right | 0},${titleBox.bottom | 0}` : '-'].join('|');
      if (key === frameKey) return frameOut;
      frameKey = key;
      frameCam.aspect = camera.aspect;
      frameCam.updateProjectionMatrix();
      // The tangent pointing down the screen at the crater.
      const down = fA.copy(UP).addScaledVector(N, -N.dot(UP)).negate();
      if (down.lengthSq() < 1e-6) down.copy(FRONT);
      down.normalize();
      const dy0 = DIVE_DROP * H;
      const m = edgeGap(H);
      const g = titleGap(H);
      const T = titleBox;
      const px = [0, 0];
      let best = null;
      for (let k = 1; k >= 0.5 && !best; k -= 0.05) {
        const dist = dist0 / k;
        frameCam.position.copy(N).multiplyScalar(Math.cos(DIVE_VIEW)).addScaledVector(down, Math.sin(DIVE_VIEW)).multiplyScalar(dist).add(im.world);
        frameCam.up.set(0, 1, 0);
        frameCam.lookAt(im.world);
        frameCam.updateMatrixWorld();
        const [c0, c1] = toPx(fB.copy(im.world), px);
        // The silhouette as a circle around the crater (conservative radius).
        const V = fC.copy(frameCam.position).sub(earthOffset);
        const d = V.length();
        V.divideScalar(d);
        const q = fB.copy(earthOffset).addScaledVector(V, (earthR * earthR) / d);
        const rho = earthR * Math.sqrt(Math.max(0, 1 - (earthR * earthR) / (d * d)));
        const t1 = new Vector3().crossVectors(Math.abs(V.y) < 0.9 ? UP : FRONT, V).normalize();
        const t2 = new Vector3().crossVectors(V, t1);
        const pts = [];
        let sx = 0;
        let sy = 0;
        for (let j = 0; j < 32; j++) {
          const a = (j / 32) * Math.PI * 2;
          const p = toPx(q.clone().addScaledVector(t1, rho * Math.cos(a)).addScaledVector(t2, rho * Math.sin(a)), [0, 0]);
          pts.push(p);
          sx += p[0];
          sy += p[1];
        }
        const ox = sx / 32 - c0;
        const oy = sy / 32 - c1;
        let rad = 0;
        pts.forEach((p) => (rad = Math.max(rad, Math.hypot(p[0] - c0 - ox, p[1] - c1 - oy))));
        rad *= 1.02;
        // The crater's half extent on screen (its rim), with a margin.
        const half = ((Math.sin(CRATER_R) * earthR) / (dist * TAN_HALF)) * (H / 2) * 1.08;
        for (let dy = dy0; dy <= H / 2 - half - m; dy += 8) {
          for (let dx = 0; dx <= W / 2 - half - m; dx += 8) {
            const cx = W / 2 + dx;
            const cy = H / 2 + dy;
            if (cy - half < m) continue;
            let ok = true;
            if (T) {
              const ex = Math.max(T.left - g - (cx + ox), 0, cx + ox - (T.right + g));
              const ey = Math.max(T.top - g - (cy + oy), 0, cy + oy - (T.bottom + g));
              ok = Math.hypot(ex, ey) > rad;
            }
            if (!ok) continue;
            const cost = (dx / W) ** 2 + ((dy - dy0) / H) ** 2;
            if (!best || cost < best.cost) best = { cost, dx, dy, dist };
          }
        }
      }
      if (!best) best = { dx: 0, dy: dy0, dist: dist0 / 0.5 };
      // Camera goal and the look point that puts the crater at (dx, dy).
      frameOut.cam.copy(N).multiplyScalar(Math.cos(DIVE_VIEW)).addScaledVector(down, Math.sin(DIVE_VIEW)).multiplyScalar(best.dist).add(im.world);
      frameCam.position.copy(frameOut.cam);
      frameCam.up.set(0, 1, 0);
      frameCam.lookAt(im.world);
      frameCam.updateMatrixWorld();
      const right = fB.setFromMatrixColumn(frameCam.matrixWorld, 0);
      const upv = fC.setFromMatrixColumn(frameCam.matrixWorld, 1);
      const wpp = (2 * best.dist * TAN_HALF) / H;
      frameOut.look.copy(im.world).addScaledVector(right, -best.dx * wpp).addScaledVector(upv, best.dy * wpp);
      return frameOut;
    };
    const UP = new Vector3(0, 1, 0);
    const FRONT = new Vector3(0, 0, 1);
    // The asteroid comes from deep space at the top right: along this
    // direction (plus a little of the surface normal, so its path never
    // crosses the globe), starting just outside the viewport's corner.
    const ASTEROID_FROM = new Vector3(0.8, 0.45, -0.3);
    const astDir = new Vector3();
    const astProbe = new Vector3();
    const EARTHS = new Set(['earth', 'earthFull', 'globe']);
    const ease3 = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    // Where the Earth is now (offset, radius): its side of the pair, or
    // between both sides while one Earth placement moves to another.
    const earthOffset = new Vector3();
    let lastEarthR = 0; // for the dev checks
    const earthPlace = (mix) => {
      const s = worldState;
      const a = EARTHS.has(s.from);
      const b = EARTHS.has(s.to);
      if (!a && !b) return 0;
      if (a && b) {
        const e = ease3(mix);
        offsetOf(s.from, earthOffset);
        const ra = scaleOf(s.from, v3).x;
        offsetOf(s.to, v3b);
        const rb = scaleOf(s.to, v3).x;
        earthOffset.lerp(v3b, e);
        return ra + (rb - ra) * e;
      }
      offsetOf(a ? s.from : s.to, earthOffset);
      return scaleOf(a ? s.from : s.to, v3).x;
    };
    // Camera shake at contact: under 2px, only in the shockwave's first moments.
    const shakeOf = (shock) => (shock > 0 && shock < 0.3 ? 2 * (1 - shock / 0.3) * Math.sin(shock * 140) : 0);
    const tilt4 = new Matrix4();
    const tiltX4 = new Matrix4();
    let spinAngle = 0;
    let carryK = -1; // the impact whose facing rotation the spin carries on from
    let carryAngle = 0;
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
      look.set(lookX, lookY, 0);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      place();

      const ok = bind(s.from, s.to);
      const mix = s.from === 'dust' && s.to === 'earth' ? s.gather : s.mix;

      // Earth spin; `lock` unwinds it to face the camera, upright and still.
      spinAngle += dt * ((Math.PI * 2) / REV_SECONDS) * s.spinSpeed;
      const unlock = 1 - s.lock;
      const wrapped = Math.atan2(Math.sin(spinAngle), Math.cos(spinAngle));
      tilt4.makeRotationZ(-TILT_Z * unlock).multiply(tiltX4.makeRotationX(TILT_X * unlock));
      rot4.makeRotationY(wrapped * unlock).premultiply(tilt4);
      // Our Products: the Earth turns the current impact site to the camera.
      let faceK = -1;
      s.impacts.forEach((st, k) => {
        if (st.face > 0 && (faceK < 0 || st.face > s.impacts[faceK].face)) faceK = k;
      });
      // After the first strike the Earth turns on from the last facing
      // rotation (about its own axis), so each crater stays in view and then
      // turns slowly away, instead of jumping back to the clock's spin.
      if (s.impacts.some((st) => st.fly > 0)) {
        if (faceK >= 0 && s.impacts[faceK].face >= 0.999) {
          carryK = faceK;
          carryAngle = 0;
        } else {
          if (carryK < 0 || !(s.impacts[carryK].fly > 0)) {
            carryK = s.impacts.reduce((m, st, k) => (st.fly > 0 ? k : m), 0);
            carryAngle = 0;
          }
          carryAngle = (carryAngle + dt * ((Math.PI * 2) / REV_SECONDS) * s.spinSpeed) % (Math.PI * 2);
        }
        qSpin.setFromAxisAngle(UP, carryAngle).premultiply(impacts[carryK].face);
      } else {
        carryK = -1;
        qSpin.setFromRotationMatrix(rot4);
      }
      if (faceK >= 0) qEarth.slerpQuaternions(qSpin, impacts[faceK].face, Math.min(1, s.impacts[faceK].face));
      else qEarth.copy(qSpin);
      rot4.makeRotationFromQuaternion(qEarth);
      uniforms.uSpin.value.setFromMatrix4(rot4);

      // Impacts: shader state, each crater's world point and normal.
      const earthR = earthPlace(mix);
      lastEarthR = earthR;
      let diveK = -1;
      let astK = -1;
      let shake = 0;
      impacts.forEach((im, k) => {
        const st = s.impacts[k];
        uniforms.uImpA.value[k].set(st.crater, st.shock, st.glow, st.bloom);
        im.normal.copy(im.dir).applyMatrix4(rot4);
        im.world.copy(im.normal).multiplyScalar(earthR * (1 - 0.045 * st.crater)).add(earthOffset);
        if (st.dive > 0 && (diveK < 0 || st.dive > s.impacts[diveK].dive)) diveK = k;
        if (astK < 0 && st.fly > 0 && st.spark < 1) astK = k;
        shake += shakeOf(st.shock);
      });

      // The dive: the camera moves toward the crater and looks into it at
      // DIVE_VIEW off the surface normal (from the screen's bottom side, so
      // the crater is a slightly foreshortened ellipse), stopping when the
      // crater is ~40% of the viewport's height (at most 70% of its width,
      // 45% on portrait screens), the crater DIVE_DROP below the viewport's
      // centre so the globe's curve shows above it.
      const diveE = diveK >= 0 ? s.impacts[diveK].dive : 0;
      if (diveK >= 0 && earthR > 0) {
        const im = impacts[diveK];
        const craterW = 2 * CRATER_R * earthR;
        // The crater fills ~40% of the height (at most 70% of the width, 45% on
        // portrait screens), so the globe's curve stays in view around it.
        const maxW = camera.aspect < 1 ? 0.45 : 0.7;
        const dist0 = Math.max(craterW / (0.4 * 2 * TAN_HALF), craterW / (maxW * 2 * TAN_HALF * camera.aspect));
        const fr = diveFrame(im, earthR, dist0);
        camera.position.lerp(fr.cam, diveE);
        look.lerp(fr.look, diveE);
      }
      // Point sizes stay as fine as at normal globe distance while diving.
      uniforms.uDive.value = diveE;
      uniforms.uMinDepth.value = diveE * Math.max(0.1, lay.baseZ - earthR);
      if (shake) {
        v3.set(shake * view.perPx, shake * 0.6 * view.perPx, 0);
        camera.position.add(v3);
        look.add(v3);
      }
      if (diveK >= 0 || shake) {
        camera.lookAt(look);
        camera.updateMatrixWorld();
      }

      // The asteroid for the impact in flight (or sparking).
      asteroid.visible = astK >= 0 && earthR > 0;
      if (asteroid.visible) {
        const im = impacts[astK];
        const st = s.impacts[astK];
        const N = im.normal;
        v3.copy(N).multiplyScalar(earthR).add(earthOffset); // the surface point
        astUniforms.uEnd.value.copy(v3);
        astDir.copy(N).multiplyScalar(0.35).add(ASTEROID_FROM).normalize();
        if (astDir.dot(N) < 0.1) astDir.addScaledVector(N, 0.1 - astDir.dot(N)).normalize();
        let lo = earthR * 0.3;
        let hi = earthR * 30;
        for (let it = 0; it < 14; it++) {
          const mid = (lo + hi) / 2;
          astProbe.copy(astDir).multiplyScalar(mid).add(v3).project(camera);
          if (Math.max(Math.abs(astProbe.x), Math.abs(astProbe.y)) > 1.12 || astProbe.z > 1) hi = mid;
          else lo = mid;
        }
        astUniforms.uStart.value.copy(astDir).multiplyScalar(hi).add(v3);
        astUniforms.uN.value.copy(N);
        const t1 = astUniforms.uT1.value.crossVectors(N, UP);
        if (t1.lengthSq() < 1e-6) t1.set(1, 0, 0);
        t1.normalize();
        astUniforms.uT2.value.crossVectors(N, t1).normalize();
        astUniforms.uFly.value = st.fly;
        astUniforms.uSpark.value = st.spark;
        astUniforms.uHeadR.value = earthR * 0.075;
        astUniforms.uEarthR.value = earthR;
        astUniforms.uColor.value.copy(im.color);
      }

      // The badge: the globe's own particles behind the mark (shader).
      s.impacts.forEach((st, k) => {
        hoverE[k] += ((impactView.hover === k ? 1 : 0) - hoverE[k]) * Math.min(1, dt * 7);
        uniforms.uImpB.value[k].set(st.reveal, hoverE[k]);
      });

      // Each crater's on-screen point, diameter and surface normal (camera
      // space), for the badges.
      impacts.forEach((im, k) => {
        const out = impactView.items[k];
        // The crater's visual centre: the centre of the ellipse its rim makes
        // on screen (the bounding box of a projected circle is centred on the
        // ellipse), not the projected impact point.
        const N = im.normal;
        rimT1.crossVectors(N, UP);
        if (rimT1.lengthSq() < 1e-6) rimT1.set(1, 0, 0);
        rimT1.normalize();
        rimT2.crossVectors(N, rimT1);
        const rr = earthR * (1 + 0.04 * s.impacts[k].crater);
        let x0 = Infinity;
        let x1 = -Infinity;
        let y0 = Infinity;
        let y1 = -Infinity;
        let behind = false;
        for (let j = 0; j < RIM_N; j++) {
          const a = (j / RIM_N) * Math.PI * 2;
          v3.copy(N).multiplyScalar(Math.cos(CRATER_R));
          v3.addScaledVector(rimT1, Math.sin(CRATER_R) * Math.cos(a)).addScaledVector(rimT2, Math.sin(CRATER_R) * Math.sin(a));
          v3.multiplyScalar(rr).add(earthOffset).project(camera);
          if (v3.z > 1) behind = true;
          const px = (v3.x * 0.5 + 0.5) * viewW;
          const py = (0.5 - v3.y * 0.5) * viewH;
          rimPx[k][j * 2] = px;
          rimPx[k][j * 2 + 1] = py;
          x0 = Math.min(x0, px);
          x1 = Math.max(x1, px);
          y0 = Math.min(y0, py);
          y1 = Math.max(y1, py);
        }
        out.x = (x0 + x1) / 2;
        out.y = (y0 + y1) / 2;
        out.inView = earthR > 0 && !behind && out.x > -0.05 * viewW && out.x < 1.05 * viewW && out.y > -0.05 * viewH && out.y < 1.05 * viewH;
        v3b.copy(camera.position).sub(im.world).normalize();
        out.facing = v3b.dot(N);
        // The rim ellipse's major axis (its unforeshortened diameter).
        out.diameter = Math.max(x1 - x0, y1 - y0);
        out.height = y1 - y0; // the rim ellipse's on-screen height
        // The purple floor's on-screen horizontal extent, from its sampled
        // particles placed as the shader places them (the Earth's rotation,
        // the crater's raised rim and sunken floor, the Earth's placement)
        // and projected with the renderer's camera into the canvas's CSS px
        // (= canvas buffer px / pixel ratio). The mark and name centre on the
        // middle of its leftmost and rightmost particles.
        const cr = s.impacts[k].crater;
        if (s.impacts[k].reveal > 0.001 && earthR > 0) {
          const ps = purpleSamples[k];
          let p0 = Infinity;
          let p1 = -Infinity;
          for (let j = 0; j < ps.length; j += 4) {
            const u = ps[j + 3];
            const lift = 1 + cr * (0.04 * Math.exp(-(((u - 1) / 0.2) ** 2)) - 0.045 * (1 - smooth(0.6, 0.95, u)));
            v3.set(ps[j], ps[j + 1], ps[j + 2]).applyMatrix4(rot4).multiplyScalar(earthR * lift).add(earthOffset).project(camera);
            if (v3.z > 1) continue;
            const px = (v3.x * 0.5 + 0.5) * viewW;
            p0 = Math.min(p0, px);
            p1 = Math.max(p1, px);
          }
          out.purpleX = p1 >= p0 ? (p0 + p1) / 2 : out.x;
          out.purpleSpan = [p0, p1];
        } else out.purpleX = out.x;
        v3b.copy(im.normal).transformDirection(camera.matrixWorldInverse);
        out.normal[0] = v3b.x;
        out.normal[1] = v3b.y;
        out.normal[2] = v3b.z;
      });
      uniforms.uMeshRot.value.setFromMatrix4(m4.makeRotationY(Math.sin(t * 0.18) * 0.22));
      QUANTUM.rings.forEach((r, i) => {
        ringAngles[i] += dt * r.speed * s.ringSpeed;
        uniforms[`uRing${i}`].value.setFromMatrix4(m4.makeRotationY(ringAngles[i]).premultiply(ringTilts[i]));
      });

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

      if (bufH !== viewH) camera.setViewOffset(viewW, viewH, 0, 0, viewW, bufH);
      renderer.render(scene, camera);
      if (bufH !== viewH) camera.clearViewOffset();
      impactView.listeners.forEach((fn) => fn());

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
      window.__world = { rimPx, earthOffset, get earthR() { return lastEarthR; }, camera, view, get stage1Px() { return stage1Px; }, get stage1Scale() { return stage1Scale; }, stage1Offset, logoOffset, logoScale, asteroid, astUniforms };
    }

    return () => {
      disposed = true;
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', onResize);
      hostRo?.disconnect();
      ro?.disconnect();
      fpsEl?.remove();
      geometry.dispose();
      eg.dispose();
      ag.dispose();
      astMaterial.dispose();
      material.dispose();
      edgeMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="world" aria-hidden="true" />;
};

export default World;
