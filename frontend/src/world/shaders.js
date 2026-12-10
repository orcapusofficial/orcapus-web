/**
 * Particle and edge shaders.
 *
 * Points, vertex: every particle has a position in the aFrom shape and in the
 * aTo shape. Each side is placed by its own shape kind and that shape's
 * effect (uFromFx / uToFx), then the two are mixed with per-particle eased
 * timing (offset by aRand, so transitions ripple). Effects belong to shapes,
 * not to sides, so switching pairs at a chapter boundary is seamless and
 * scrubbing backwards is exact.
 *
 *   kind 1 earth    spin + tilt (style.w = 1), rim light on the left limb
 *   kind 2 boom     ".com" letters, copies and the chart line. fx.x burst
 *                   (shatter + gravity; the remnant stays as the dot),
 *                   fx.y chart spike, fx.z crash, fx.w chart fade
 *   kind 3 brain    fx.x dissolve: nodes drift away and fade, the held core
 *                   stays; fx.y frenzy shimmer; fx.z sparkles pop in.
 *                   style.w = node hash, or 2 + order for a sparkle
 *   kind 4 quantum  style.w 2..4 = orbital ring (each rotates on its own);
 *                   fx.x superposition: flicker between aTo and aToAlt;
 *                   fx.y breathing
 *   kind 5 logo     fx.x fade (the crisp logo.png takes over)
 *
 * Then divergence-free flow drift (ABC flow) × uNoise, size attenuation.
 * Fragment: soft round dot, white → #09B264.
 */

const DISSOLVE = /* glsl */ `
// Mesh dissolve: a node drifts out and up, slowly, and fades. h = node hash.
vec3 dissolveOffset(vec3 local, float h, float amount, out float fade) {
  float k = clamp((amount - h * 0.45) / 0.55, 0.0, 1.0);
  fade = 1.0 - smoothstep(0.15, 0.85, k);
  vec3 dir = normalize(local + vec3(1e-4));
  return (dir * (0.7 + h * 1.2) + vec3(0.0, 0.25 + h * 0.35, 0.0)) * (k * k) * 1.4;
}
`;

export const vertexShader = /* glsl */ `
attribute vec3 aFrom;
attribute vec3 aTo;
attribute vec3 aFromAlt;
attribute vec3 aToAlt;
attribute vec4 aStyleFrom;
attribute vec4 aStyleTo;
attribute float aRand;

uniform float uMix;
uniform float uStagger;
uniform float uTime;
uniform float uNoise;
uniform float uSize;
uniform float uPixelRatio;
uniform mat3 uSpin;
uniform mat3 uMeshRot;
uniform mat3 uRing0;
uniform mat3 uRing1;
uniform mat3 uRing2;
uniform float uFromKind;
uniform float uToKind;
uniform vec4 uFromFx;
uniform vec4 uToFx;
uniform vec3 uFromScale;
uniform vec3 uToScale;
uniform vec3 uFromOffset;
uniform vec3 uToOffset;
uniform float uRemnant;
uniform float uHold;
uniform float uGravity;
uniform vec3 uDot;

varying float vAlpha;
varying float vColorMix;

${DISSOLVE}

float easeInOutCubic(float t) {
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
}

vec3 ringRot(float tag, vec3 p) {
  if (tag < 2.5) return uRing0 * p;
  if (tag < 3.5) return uRing1 * p;
  return uRing2 * p;
}

void placeSide(float kind, vec3 p, vec3 alt, vec4 st, vec4 fx, vec3 scale, vec3 offset,
               out vec3 outP, out float alpha, out float green) {
  alpha = st.y;
  green = st.x;

  if (kind > 0.5 && kind < 1.5) {
    // Earth
    if (st.w > 0.5) p = uSpin * p;
    outP = p * scale + offset;
    return;
  }

  if (kind > 1.5 && kind < 2.5) {
    // Dot-com boom: chart line (style.w = 2 + u), letters and copies (w = 0)
    if (st.w > 1.5) {
      float u = st.w - 2.0;
      // 55–70%: the run-up's last stretch spikes to its peak.
      p.y += fx.y * 0.55 * smoothstep(0.5, 0.8, min(u, 0.8));
      float vis = 1.0;
      if (u > 0.8) {
        // The crash: particles waiting at the peak draw the plunge, in order.
        float cu = (u - 0.8) / 0.2;
        float k = clamp((fx.z - cu * 0.6) / 0.4, 0.0, 1.0);
        vec3 tgt = alt;
        tgt.y += fx.y * 0.55 * max(0.0, 1.0 - cu * 3.0);
        p = mix(p, tgt, k);
        vis = mix(0.12, 1.0, k);
      }
      alpha *= vis * (1.0 - fx.w);
      outP = p * scale + offset;
      return;
    }
    vec3 w = p * scale + offset;
    if (fx.x > 0.0) {
      // The burst: letters shatter and fall. The remnant stays as the dot.
      vec3 c = offset;
      vec3 d = w - c;
      if (aRand < uRemnant) {
        float k = smoothstep(0.0, 1.0, fx.x);
        vec3 dc = uDot * scale + offset;
        w = mix(w, dc + (w - dc) * 0.75, k);
        alpha *= mix(1.0, 0.45, k);
      } else {
        vec3 h = vec3(fract(aRand * 13.13), fract(aRand * 7.77), fract(aRand * 3.31)) - 0.5;
        vec3 dir = normalize(d + h * 0.9 + vec3(0.0, 0.2, 0.0));
        float bt = clamp((fx.x - fract(aRand * 5.37) * 0.22) / 0.78, 0.0, 1.0);
        float speed = 1.6 + fract(aRand * 17.71) * 3.2;
        w += dir * speed * bt - vec3(0.0, uGravity * bt * bt, 0.0);
        alpha *= 1.0 - smoothstep(0.2, 0.95, bt);
      }
    }
    outP = w;
    return;
  }

  if (kind > 2.5 && kind < 3.5) {
    // AI brain network (style.w = node hash) and sparkles (style.w = 2 + order)
    if (st.w > 1.5) {
      float o = st.w - 2.0;
      float a = clamp((fx.z - o * 0.85) / 0.15, 0.0, 1.0);
      float pop = a * (1.0 + 0.35 * sin(a * 3.14159));
      vec3 q = alt + (p - alt) * pop;
      outP = q * scale + offset;
      alpha *= a * (1.0 - smoothstep(0.0, 0.3, fx.x)) * (0.75 + 0.25 * sin(uTime * 5.0 + o * 40.0));
      return;
    }
    p = uMeshRot * p;
    vec3 w = p * scale + offset;
    alpha *= 1.0 + fx.y * 0.7 * sin(uTime * (12.0 + st.w * 18.0) + st.w * 60.0);
    if (fx.x > 0.0 && aRand >= uHold) {
      float fade;
      w += dissolveOffset(p, st.w, fx.x, fade) * scale.x;
      alpha *= fade;
    }
    outP = w;
    return;
  }

  if (kind > 4.5) {
    // Logo (u, v in the crop box; scale/offset map it onto the <img> box)
    alpha *= 1.0 - fx.x;
    outP = p * scale + offset;
    return;
  }

  if (kind > 3.5) {
    // Quantum cloud, with superposition
    if (st.w > 1.5) {
      p = ringRot(st.w, p);
      alt = ringRot(st.w, alt);
    }
    if (fx.x > 0.0) {
      float wave = 0.5 + 0.5 * sin(uTime * (0.9 + aRand * 2.2) + aRand * 61.0);
      float sel = smoothstep(0.47, 0.53, wave);
      float spike = (1.0 - smoothstep(0.0, 0.09, abs(wave - 0.5))) * fx.x;
      p = mix(p, alt, sel * fx.x);
      green = clamp(green + spike * 0.9, 0.0, 1.0);
      alpha *= mix(1.0, 1.8, spike) * (1.0 - 0.3 * fx.x * step(0.5, fract(uTime * 6.0 + aRand * 13.0)));
    }
    p *= 1.0 + fx.y * 0.05 * sin(uTime * 0.9 + length(p) * 2.5);
    outP = p * scale + offset;
    return;
  }

  outP = p * scale + offset;
}

void main() {
  // Per-particle timing: each particle starts a little later than the last.
  float t = clamp((uMix - aRand * uStagger) / (1.0 - uStagger), 0.0, 1.0);
  float e = easeInOutCubic(t);

  vec3 a; float alphaA; float greenA;
  vec3 b; float alphaB; float greenB;
  placeSide(uFromKind, aFrom, aFromAlt, aStyleFrom, uFromFx, uFromScale, uFromOffset, a, alphaA, greenA);
  placeSide(uToKind, aTo, aToAlt, aStyleTo, uToFx, uToScale, uToOffset, b, alphaB, greenB);
  vec3 p = mix(a, b, e);
  float alpha = mix(alphaA, alphaB, e);
  float green = mix(greenA, greenB, e);
  float size = mix(aStyleFrom.z, aStyleTo.z, e);

  // Earth lighting: rim on the left limb, dim back hemisphere.
  float earthA = (uFromKind > 0.5 && uFromKind < 1.5) ? aStyleFrom.w : 0.0;
  float earthB = (uToKind > 0.5 && uToKind < 1.5) ? aStyleTo.w : 0.0;
  float earthW = earthA * (1.0 - e) + earthB * e;
  vec3 ls = uSpin * (earthB > 0.5 ? aTo : aFrom);
  float rim = smoothstep(0.55, 0.97, -ls.x) * smoothstep(-0.45, 0.2, ls.z) * earthW;
  float facing = mix(1.0, mix(0.16, 1.0, smoothstep(-0.55, 0.45, ls.z)), earthW);

  // Flow drift (ABC flow, divergence-free) + overheating jitter.
  vec3 q = p * 1.6 + aRand * 6.2831;
  vec3 flow = vec3(sin(q.y + uTime * 0.55), sin(q.z + uTime * 0.47), sin(q.x + uTime * 0.61));
  float inFlight = sin(3.14159 * e);
  p += flow * (0.008 + uNoise * 0.022 + inFlight * 0.28);
  vec3 jitter = vec3(sin(uTime * 23.0 + aRand * 91.0), sin(uTime * 19.0 + aRand * 57.0), sin(uTime * 29.0 + aRand * 13.0));
  p += jitter * uNoise * 0.006;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.0, uSize * size * uPixelRatio * (4.0 / -mv.z) * (1.0 + rim * 0.35));

  vAlpha = max(0.0, alpha) * facing * (1.0 + rim * 1.4);
  vColorMix = clamp(green + rim * 0.9, 0.0, 1.0);
}
`;

export const fragmentShader = /* glsl */ `
varying float vAlpha;
varying float vColorMix;

void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = pow(1.0 - d * 2.0, 1.6);
  vec3 col = mix(vec3(1.0), vec3(0.035, 0.698, 0.392), vColorMix);
  gl_FragColor = vec4(col, a * vAlpha);
}
`;

/**
 * Mesh edges (one LineSegments). Each edge has a fixed random aEdge (pulse
 * timing). During the dissolve an edge snaps, with a brief flash, the moment
 * the first of its two nodes starts to drift (aHash / aHash2 = the two node
 * hashes), so edges cut one by one and never stretch. Core edges (both ends
 * in the held network) never snap.
 */
export const edgeVertexShader = /* glsl */ `
attribute float aT;
attribute float aEdge;
attribute float aCore;
attribute float aHash;
attribute float aHash2;

uniform mat3 uMeshRot;
uniform vec3 uScale;
uniform vec3 uOffset;
uniform float uDissolve;
uniform float uAlphaCore;
uniform float uAlphaAll;
uniform float uPresence;

varying float vT;
varying float vEdge;
varying float vAlpha;
varying float vFlash;

${DISSOLVE}

void main() {
  vec3 p = uMeshRot * position;
  vec3 w = p * uScale + uOffset;
  float alpha = uAlphaAll;
  float flash = 0.0;
  if (aCore > 0.5) {
    alpha = max(uAlphaCore, uAlphaAll);
  } else {
    if (uDissolve > 0.0) {
      float fade;
      w += dissolveOffset(p, aHash, uDissolve, fade) * uScale.x;
    }
    float on = step(0.0001, uDissolve);
    float snapAt = min(aHash, aHash2) * 0.45 + aEdge * 0.03;
    float cut = step(snapAt, uDissolve) * on;
    flash = smoothstep(snapAt - 0.035, snapAt, uDissolve) * (1.0 - cut) * on;
    alpha *= 1.0 - cut;
  }
  vT = aT;
  vEdge = aEdge;
  vFlash = flash;
  vAlpha = alpha * uPresence;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.0);
}
`;

export const edgeFragmentShader = /* glsl */ `
uniform float uPulsePhase;
uniform float uFrenzy;

varying float vT;
varying float vEdge;
varying float vAlpha;
varying float vFlash;

void main() {
  float ph = fract(uPulsePhase * (0.5 + vEdge * 0.9) + vEdge * 17.0);
  float pulse = 1.0 - smoothstep(0.0, 0.07, abs(vT - ph));
  float ph2 = fract(ph + 0.5);
  pulse = max(pulse, (1.0 - smoothstep(0.0, 0.07, abs(vT - ph2))) * uFrenzy);
  float a = vAlpha * (0.08 + pulse * 0.5 + vFlash * 0.7);
  vec3 col = mix(vec3(1.0), vec3(0.035, 0.698, 0.392), clamp(pulse * 0.85 + vFlash, 0.0, 1.0));
  gl_FragColor = vec4(col, a);
}
`;
