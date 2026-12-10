/**
 * World
 * One fixed full-screen canvas behind the page with one THREE.Points cloud
 * (plus one LineSegments for the AI-era mesh edges). Every chapter reuses the
 * same particles: each shape is uploaded once, and the render loop binds the
 * current pair as aFrom / aTo whenever worldState.from / worldState.to change.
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
import {
  buildDust,
  buildEarth,
  buildBubble,
  buildMesh,
  buildQuantum,
  buildSphere,
  BUBBLE,
  MESH,
  QUANTUM,
} from './shapes';

const FOV = 35;
const TAN_HALF = Math.tan(((FOV / 2) * Math.PI) / 180);
const TILT_Z = (18 * Math.PI) / 180;
const TILT_X = (9 * Math.PI) / 180;
const REV_SECONDS = 60;
const MESH_REV_SECONDS = 90;
const REMNANT = 0.035;

/** Shader kind per shape (see shaders.js). */
const KIND = { dust: 0, earth: 1, bubble: 2, mesh: 3, quantum: 4, sphere: 0 };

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
      bubble: new Vector3(0, -1.3, 0),
      bubbleScale: 1,
      // Mesh, quantum cloud and calm sphere: right of centre, below the copy.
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
    bubble: new Vector3(0, -visH * 0.3, 0),
    bubbleScale: 0.72,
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
      if (aRand[i] < REMNANT) remnantCount++;
      if (aRand[i] < MESH.hold) holdCount++;
    }

    // Shapes: built once, uploaded once.
    const rand = mulberry32(20260101);
    const dust = buildDust(count, rand);
    const mesh = buildMesh(count, rand, aRand, mobile ? { nodes: 300, maxEdges: 1000 } : { nodes: 520, maxEdges: 2000 });
    const shapes = {
      dust,
      earth: buildEarth(count, rand, dust),
      bubble: buildBubble(count, rand),
      mesh,
      quantum: buildQuantum(count, rand),
      sphere: buildSphere(count, rand),
    };
    const attrs = {};
    Object.entries(shapes).forEach(([name, s]) => {
      const position = new BufferAttribute(s.position, 3);
      attrs[name] = {
        position,
        alt: s.alt ? new BufferAttribute(s.alt, 3) : position,
        style: new BufferAttribute(s.style, 4),
      };
    });

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', attrs.earth.position); // draw count only
    geometry.setAttribute('aRand', new BufferAttribute(aRand, 1));

    let bound = { from: null, to: null };
    const bind = (from, to) => {
      if (bound.from === from && bound.to === to) return;
      geometry.setAttribute('aFrom', attrs[from].position);
      geometry.setAttribute('aFromAlt', attrs[from].alt);
      geometry.setAttribute('aStyleFrom', attrs[from].style);
      geometry.setAttribute('aTo', attrs[to].position);
      geometry.setAttribute('aToAlt', attrs[to].alt);
      geometry.setAttribute('aStyleTo', attrs[to].style);
      bound = { from, to };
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
      uRemnant: { value: REMNANT },
      uHold: { value: MESH.hold },
      uGravity: { value: worldState.gravity },
      uBurstY: { value: BUBBLE.burstCenterY },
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

    // Mesh edges: one LineSegments, drawn only while the mesh is on screen.
    const eg = new BufferGeometry();
    eg.setAttribute('position', new BufferAttribute(mesh.edges.position, 3));
    eg.setAttribute('aT', new BufferAttribute(mesh.edges.t, 1));
    eg.setAttribute('aEdge', new BufferAttribute(mesh.edges.rand, 1));
    eg.setAttribute('aCore', new BufferAttribute(mesh.edges.core, 1));
    eg.setAttribute('aHash', new BufferAttribute(mesh.edges.hash, 1));
    eg.setAttribute('aHash2', new BufferAttribute(mesh.edges.hash2, 1));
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
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      lay = layout(w, h);
    };
    resize();
    window.addEventListener('resize', resize);

    // Upload every shape now (nothing drawn), so no chapter hitches on first use.
    geometry.setDrawRange(0, 0);
    const names = Object.keys(shapes);
    for (let k = 0; k < names.length; k += 2) {
      bind(names[k], names[Math.min(k + 1, names.length - 1)]);
      renderer.render(scene, camera);
    }
    geometry.setDrawRange(0, Infinity);
    bind(worldState.from, worldState.to);

    // Per-shape placement and effect for the current state.
    const scaleOf = (name, out) => {
      const s = worldState;
      if (name === 'bubble') {
        const k = s.bubbleSwell * lay.bubbleScale;
        return out.set(k, k * s.bubbleRise, k);
      }
      if (name === 'mesh') return out.setScalar(lay.centerScale * s.meshScale);
      if (name === 'quantum' || name === 'sphere') return out.setScalar(lay.centerScale);
      return out.set(1, 1, 1);
    };
    const offsetOf = (name, out) => {
      if (name === 'earth') return out.copy(lay.earth);
      if (name === 'bubble') return out.copy(lay.bubble);
      if (name === 'mesh' || name === 'quantum' || name === 'sphere') return out.copy(lay.center);
      return out.set(0, 0, 0);
    };
    const fxOf = (name, out) => {
      const s = worldState;
      if (name === 'bubble') return out.set(s.burst, 0, 0, 0);
      if (name === 'mesh') return out.set(s.dissolve, s.frenzy, 0, 0);
      if (name === 'quantum') return out.set(s.superpos, s.breath, 0, 0);
      return out.set(0, 0, 0, 0);
    };
    // How many particles have joined the shape's structure right now.
    const joinedOf = (name) => {
      const s = worldState;
      if (name === 'dust') return 0;
      if (name === 'earth') return shapes.earth.joined;
      if (name === 'bubble') return count + (remnantCount - count) * Math.min(1, Math.pow(s.burst, 0.7));
      if (name === 'mesh') return count + (holdCount - count) * Math.min(1, Math.pow(s.dissolve, 0.8));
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
    const tilt4 = new Matrix4().makeRotationZ(-TILT_Z).multiply(new Matrix4().makeRotationX(TILT_X));
    let spinAngle = 0;
    let meshAngle = 0;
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

      bind(s.from, s.to);
      const mix = s.from === 'dust' ? s.gather : s.mix;

      spinAngle += dt * ((Math.PI * 2) / REV_SECONDS) * s.spinSpeed;
      uniforms.uSpin.value.setFromMatrix4(m4.makeRotationY(spinAngle).premultiply(tilt4));
      meshAngle += dt * ((Math.PI * 2) / MESH_REV_SECONDS);
      uniforms.uMeshRot.value.setFromMatrix4(m4.makeRotationY(meshAngle));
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

      // Edges: only while the mesh is one side of the pair.
      let presence = 0;
      if (s.to === 'mesh') presence = 1;
      else if (s.from === 'mesh') presence = 1 - Math.min(1, mix / 0.15);
      edges.visible = presence > 0 && (s.edgesCore > 0 || s.edgesAll > 0);
      if (edges.visible) {
        pulsePhase += dt * (0.25 + s.frenzy * 1.6);
        scaleOf('mesh', edgeUniforms.uScale.value);
        offsetOf('mesh', edgeUniforms.uOffset.value);
        edgeUniforms.uPresence.value = presence;
        edgeUniforms.uAlphaCore.value = s.edgesCore;
        edgeUniforms.uAlphaAll.value = s.edgesAll;
        edgeUniforms.uDissolve.value = s.dissolve;
        edgeUniforms.uFrenzy.value = s.frenzy;
        edgeUniforms.uPulsePhase.value = pulsePhase;
      }

      // Camera: scroll-driven dolly and look height, plus a slow breath.
      const z = lay.baseZ * s.camDolly + Math.sin(t * 0.35) * 0.06;
      camera.position.set(0, s.camLookY + Math.sin(t * 0.27) * 0.03, z);
      camera.lookAt(0, s.camLookY, 0);

      renderer.render(scene, camera);

      const joinedFrom = joinedOf(s.from);
      const joinedTo = joinedOf(s.to);
      emitFrame(Math.round(joinedFrom + (joinedTo - joinedFrom) * mix), count);

      fpsFrames++;
      if (now - fpsSince >= 500) {
        const fps = (fpsFrames * 1000) / (now - fpsSince);
        fpsLog.push(fps);
        if (fpsLog.length > 120) fpsLog.shift();
        const avg = fpsLog.reduce((a, b) => a + b, 0) / fpsLog.length;
        window.__orcapusFps = { now: fps, avg, samples: fpsLog.length };
        if (fpsEl) {
          fpsEl.textContent = `${fps.toFixed(0)} FPS · AVG ${avg.toFixed(0)} · ${count.toLocaleString('en-US')} PTS · ${mesh.edges.count} EDGES · DPR ${pixelRatio}`;
        }
        fpsFrames = 0;
        fpsSince = now;
      }
    };
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', resize);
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
