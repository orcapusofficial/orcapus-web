/**
 * World
 * One fixed full-screen canvas behind the page with one THREE.Points cloud.
 * Every chapter reuses the same particles: each shape is uploaded once as a
 * pair of attributes, and the render loop binds the current pair as
 * aFrom / aTo whenever worldState.from / worldState.to change.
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
  Matrix3,
  Matrix4,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';
import { gsap } from '../motion/gsap';
import { vertexShader, fragmentShader } from './shaders';
import { worldState } from './worldState';
import { emitFrame } from './frameBus';
import { mulberry32 } from './rng';
import { buildDust, buildEarth, buildBubble, BUBBLE } from './shapes';

const FOV = 35;
const TAN_HALF = Math.tan(((FOV / 2) * Math.PI) / 180);
const TILT_Z = (18 * Math.PI) / 180;
const TILT_X = (9 * Math.PI) / 180;
const REV_SECONDS = 60;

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

    // Shapes: built once, uploaded once.
    const rand = mulberry32(20260101);
    const dust = buildDust(count, rand);
    const shapes = {
      dust,
      earth: buildEarth(count, rand, dust),
      bubble: buildBubble(count, rand),
    };
    const attrs = {};
    Object.entries(shapes).forEach(([name, s]) => {
      attrs[name] = {
        position: new BufferAttribute(s.position, 3),
        style: new BufferAttribute(s.style, 4),
        joined: s.joined,
      };
    });

    const aRand = new Float32Array(count);
    for (let i = 0; i < count; i++) aRand[i] = rand();

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', attrs.earth.position); // draw count only
    geometry.setAttribute('aRand', new BufferAttribute(aRand, 1));

    let bound = { from: null, to: null };
    const bind = (from, to) => {
      if (bound.from === from && bound.to === to) return;
      geometry.setAttribute('aFrom', attrs[from].position);
      geometry.setAttribute('aStyleFrom', attrs[from].style);
      geometry.setAttribute('aTo', attrs[to].position);
      geometry.setAttribute('aStyleTo', attrs[to].style);
      bound = { from, to };
    };
    bind(worldState.from, worldState.to);

    const uniforms = {
      uMix: { value: 0 },
      uStagger: { value: worldState.stagger },
      uTime: { value: 0 },
      uNoise: { value: 0 },
      uSize: { value: mobile ? 2.3 : 2.0 },
      uPixelRatio: { value: pixelRatio },
      uSpin: { value: new Matrix3() },
      uFromScale: { value: new Vector3(1, 1, 1) },
      uToScale: { value: new Vector3(1, 1, 1) },
      uFromOffset: { value: new Vector3() },
      uToOffset: { value: new Vector3() },
      uBurst: { value: 0 },
      uRemnant: { value: worldState.remnant },
      uGravity: { value: worldState.gravity },
      uBurstCenter: { value: new Vector3() },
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

    // Per-shape placement for the current state.
    const scaleOf = (name, out) => {
      if (name === 'bubble') {
        const s = worldState.bubbleSwell * lay.bubbleScale;
        return out.set(s, s * worldState.bubbleRise, s);
      }
      return out.set(1, 1, 1);
    };
    const offsetOf = (name, out) => {
      if (name === 'earth') return out.copy(lay.earth);
      if (name === 'bubble') return out.copy(lay.bubble);
      return out.set(0, 0, 0);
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

    const spin4 = new Matrix4();
    const tilt4 = new Matrix4().makeRotationZ(-TILT_Z).multiply(new Matrix4().makeRotationX(TILT_X));
    let spinAngle = 0;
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
      spin4.makeRotationY(spinAngle).premultiply(tilt4);
      uniforms.uSpin.value.setFromMatrix4(spin4);

      uniforms.uMix.value = mix;
      uniforms.uStagger.value = s.stagger;
      uniforms.uTime.value = t;
      uniforms.uNoise.value = s.noise;
      uniforms.uBurst.value = s.burst;
      uniforms.uRemnant.value = s.remnant;
      uniforms.uGravity.value = s.gravity;
      scaleOf(s.from, uniforms.uFromScale.value);
      scaleOf(s.to, uniforms.uToScale.value);
      offsetOf(s.from, uniforms.uFromOffset.value);
      offsetOf(s.to, uniforms.uToOffset.value);
      uniforms.uBurstCenter.value
        .copy(lay.bubble)
        .add({ x: 0, y: BUBBLE.burstCenterY * s.bubbleRise * s.bubbleSwell * lay.bubbleScale, z: 0 });

      // Camera: scroll-driven dolly and look height, plus a slow breath.
      const z = lay.baseZ * s.camDolly + Math.sin(t * 0.35) * 0.06;
      camera.position.set(0, s.camLookY + Math.sin(t * 0.27) * 0.03, z);
      camera.lookAt(0, s.camLookY, 0);

      renderer.render(scene, camera);

      // Particle counter: how many have joined the current structure.
      const joinedFrom = attrs[s.from].joined;
      const joinedTo = attrs[s.to].joined;
      let joined = joinedFrom + (joinedTo - joinedFrom) * mix;
      if (s.burst > 0) {
        const remnant = count * s.remnant;
        joined += (remnant - joined) * Math.min(1, Math.pow(s.burst, 0.7));
      }
      emitFrame(Math.round(joined), count);

      fpsFrames++;
      if (now - fpsSince >= 500) {
        const fps = (fpsFrames * 1000) / (now - fpsSince);
        fpsLog.push(fps);
        if (fpsLog.length > 120) fpsLog.shift();
        if (fpsEl) {
          const avg = fpsLog.reduce((a, b) => a + b, 0) / fpsLog.length;
          fpsEl.textContent = `${fps.toFixed(0)} FPS · AVG ${avg.toFixed(0)} · ${count.toLocaleString('en-US')} PTS · DPR ${pixelRatio}`;
          window.__orcapusFps = { now: fps, avg, samples: fpsLog.length };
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
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="world" aria-hidden="true" />;
};

export default World;
