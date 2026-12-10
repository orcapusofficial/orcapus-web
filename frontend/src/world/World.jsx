/**
 * World
 * One fixed full-screen canvas behind the page with one THREE.Points cloud
 * (plus one LineSegments for the AI brain's links). Every chapter reuses the
 * same particles: each shape is uploaded once, and the render loop binds the
 * current pair as aFrom / aTo whenever worldState.from / worldState.to change.
 *
 * Shapes that need the web font (".com") or logo.png are built as soon as
 * those load; everything else is built at start-up.
 *
 * Chapter IV places the Earth and the particle logo from the on-screen box of
 * the logo <img> ([data-world-anchor="logo"]), mapped onto the z = 0 plane
 * through the current camera, so the particle logo and logo.png coincide.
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
import { mulberry32 } from './rng';
import { loadLogoSamples } from './logoSamples';
import {
  buildDust,
  buildEarth,
  buildDotcom,
  buildBrain,
  buildQuantum,
  buildSphere,
  buildLogo,
  sampleText,
  BRAIN,
  DOTCOM,
  QUANTUM,
} from './shapes';

const FOV = 35;
const TAN_HALF = Math.tan(((FOV / 2) * Math.PI) / 180);
const TILT_Z = (18 * Math.PI) / 180;
const TILT_X = (9 * Math.PI) / 180;
const REV_SECONDS = 60;

/** Shader kind per shape (see shaders.js). */
const KIND = { dust: 0, earth: 1, earthFull: 1, dotcom: 0, boom: 2, brain: 3, quantum: 4, sphere: 0, oring: 5, logo: 5 };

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
      baseZ,
      earth: new Vector3(Math.min(visW * 0.2, 1.45), 0.05, 0),
      // Chapter I: the ".com" scene
      stage1: new Vector3(0.1, -0.2, 0),
      stage1Scale: 1,
      // Brain, quantum cloud and calm sphere: right of centre, below the copy.
      center: new Vector3(Math.min(visW * 0.2, 1.4), -0.5, 0),
      centerScale: 0.9,
    };
  }
  // Portrait: Earth ~78% of the width, in the upper part of the screen.
  const visW = 2 / 0.78;
  const visH = visW / aspect;
  const baseZ = visH / 2 / TAN_HALF;
  return {
    baseZ,
    earth: new Vector3(0, visH * 0.17, 0),
    stage1: new Vector3(0, -visH * 0.1, 0),
    stage1Scale: 0.52,
    center: new Vector3(0, -visH * 0.17, 0),
    centerScale: 0.75,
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

    // Shapes built now (each with its own seed).
    const dust = buildDust(count, mulberry32(20260101));
    const brain = buildBrain(
      count,
      mulberry32(3),
      aRand,
      mobile ? { nodes: 300, maxEdges: 1000, sparkles: 16 } : { nodes: 520, maxEdges: 2000, sparkles: 28 }
    );
    const shapes = {
      dust,
      earth: buildEarth(count, mulberry32(20260102), dust),
      brain,
      quantum: buildQuantum(count, mulberry32(5)),
      sphere: buildSphere(count, mulberry32(6)),
      earthFull: buildEarth(count, mulberry32(20260102), dust, 1),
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

    // Brain links: one LineSegments, drawn only while the brain is on screen.
    const eg = new BufferGeometry();
    eg.setAttribute('position', new BufferAttribute(brain.edges.position, 3));
    eg.setAttribute('aT', new BufferAttribute(brain.edges.t, 1));
    eg.setAttribute('aEdge', new BufferAttribute(brain.edges.rand, 1));
    eg.setAttribute('aCore', new BufferAttribute(brain.edges.core, 1));
    eg.setAttribute('aHash', new BufferAttribute(brain.edges.hash, 1));
    eg.setAttribute('aHash2', new BufferAttribute(brain.edges.hash2, 1));
    const edgeUniforms = {
      uMeshRot: uniforms.uMeshRot,
      uScale: { value: new Vector3(1, 1, 1) },
      uOffset: { value: new Vector3() },
      uDissolve: { value: 0 },
      uAlphaCore: { value: 0 },
      uAlphaAll: { value: 0 },
      uPresence: { value: 0 },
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

    let lay = layout(window.innerWidth, window.innerHeight);
    let anchor = null; // on-screen box of the logo <img> wrapper
    const readAnchor = () => {
      const el = document.querySelector('[data-world-anchor="logo"]');
      anchor = el ? el.getBoundingClientRect() : null;
    };
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      lay = layout(w, h);
      readAnchor();
    };
    resize();
    window.addEventListener('resize', resize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(readAnchor) : null;
    const observeAnchor = () => {
      const el = document.querySelector('[data-world-anchor="logo"]');
      if (el && ro) ro.observe(el);
      readAnchor();
    };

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
    bound = { from: null, to: null };

    // Shapes that wait for the font and the logo image.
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
      observeAnchor();
    })().catch((err) => console.warn('Particle shapes could not be built.', err));

    // Screen px → world point on the z = 0 plane, through the current camera.
    const toWorld = (px, py, out) => {
      const halfH = camera.position.z * TAN_HALF;
      const halfW = halfH * camera.aspect;
      out.x = ((px / window.innerWidth) * 2 - 1) * halfW;
      out.y = camera.position.y + (1 - (py / window.innerHeight) * 2) * halfH;
      out.z = 0;
      return out;
    };
    const logoOffset = new Vector3();
    const logoScale = new Vector3(1, -1, 1);
    const logoCorner = new Vector3();
    const oCenter = new Vector3();
    let oRadius = 1;
    const placeLogo = () => {
      if (!anchor) readAnchor();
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
      if (name === 'dotcom' || name === 'boom') return out.setScalar(lay.stage1Scale);
      if (name === 'brain') return out.setScalar(lay.centerScale * 0.82 * s.meshScale);
      if (name === 'quantum' || name === 'sphere') return out.setScalar(lay.centerScale);
      if (name === 'earthFull') return out.setScalar(oRadius * s.earthScale);
      if (name === 'oring' || name === 'logo') return out.copy(logoScale);
      return out.set(1, 1, 1);
    };
    const offsetOf = (name, out) => {
      if (name === 'earth') return out.copy(lay.earth);
      if (name === 'dotcom' || name === 'boom') return out.copy(lay.stage1);
      if (name === 'brain' || name === 'quantum' || name === 'sphere') return out.copy(lay.center);
      if (name === 'earthFull') return out.copy(oCenter);
      if (name === 'oring' || name === 'logo') return out.copy(logoOffset);
      return out.set(0, 0, 0);
    };
    const fxOf = (name, out) => {
      const s = worldState;
      if (name === 'boom') return out.set(s.burst, s.spike, s.crash, s.chartFade);
      if (name === 'brain') return out.set(s.dissolve, s.frenzy, s.sparkle, 0);
      if (name === 'quantum') return out.set(s.superpos, s.breath, 0, 0);
      if (name === 'oring' || name === 'logo') return out.set(s.logoFade, 0, 0, 0);
      return out.set(0, 0, 0, 0);
    };
    // How many particles have joined the shape's structure right now.
    const joinedOf = (name) => {
      const s = worldState;
      if (name === 'dust') return 0;
      if (name === 'earth') return shapes.earth.joined;
      if (name === 'dotcom') return dotcomGiant;
      if (name === 'boom') return count + (remnantCount - count) * Math.min(1, Math.pow(s.burst, 0.7));
      if (name === 'brain') {
        const base = count - brain.sparkleN * (1 - Math.min(1, s.sparkle));
        return base + (holdCount - base) * Math.min(1, Math.pow(s.dissolve, 0.8));
      }
      return count;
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

      // Camera: scroll-driven dolly and look height, plus a slow breath.
      const z = lay.baseZ * s.camDolly + Math.sin(t * 0.35) * 0.06 * s.camBreath;
      camera.position.set(0, s.camLookY + Math.sin(t * 0.27) * 0.03 * s.camBreath, z);
      camera.lookAt(0, s.camLookY, 0);
      placeLogo();

      const ok = bind(s.from, s.to);
      const mix = s.from === 'dust' ? s.gather : s.mix;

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

      uniforms.uMix.value = mix;
      uniforms.uStagger.value = s.lag;
      uniforms.uTime.value = t;
      uniforms.uNoise.value = s.noise;
      uniforms.uGravity.value = s.gravity;
      uniforms.uFromKind.value = KIND[s.from];
      uniforms.uToKind.value = KIND[s.to];
      fxOf(s.from, uniforms.uFromFx.value);
      fxOf(s.to, uniforms.uToFx.value);
      scaleOf(s.from, uniforms.uFromScale.value);
      scaleOf(s.to, uniforms.uToScale.value);
      offsetOf(s.from, uniforms.uFromOffset.value);
      offsetOf(s.to, uniforms.uToOffset.value);
      points.visible = ok;

      // Links: only while the brain is one side of the pair.
      let presence = 0;
      if (s.to === 'brain') presence = 1;
      else if (s.from === 'brain') presence = 1 - Math.min(1, mix / 0.15);
      edges.visible = ok && presence > 0 && (s.edgesCore > 0 || s.edgesAll > 0);
      if (edges.visible) {
        pulsePhase += dt * (0.25 + s.frenzy * 1.6);
        scaleOf('brain', edgeUniforms.uScale.value);
        offsetOf('brain', edgeUniforms.uOffset.value);
        edgeUniforms.uPresence.value = presence;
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
          fpsEl.textContent = `${fps.toFixed(0)} FPS · AVG ${avg.toFixed(0)} · ${count.toLocaleString('en-US')} PTS · ${brain.edges.count} LINKS · DPR ${pixelRatio}`;
        }
        fpsFrames = 0;
        fpsSince = now;
      }
    };
    gsap.ticker.add(tick);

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
