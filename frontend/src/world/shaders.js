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
 *   kind 3 brain    fx.y frenzy shimmer. style.w = node hash
 *   kind 4 quantum  style.w 2..4 = orbital ring (each rotates on its own);
 *                   fx.x superposition: flicker between aTo and aToAlt;
 *                   fx.y breathing
 *   kind 5 logo     fx.x fade (the crisp logo.png takes over)
 *   kind 6 graph    knowledge graph. fx.y grow: each particle sprouts from
 *                   alt (its parent cluster) at its birth; fx.x dissolve
 *                   (nodes drift away, the held root stays); fx.z frenzy.
 *                   style.w = floor(birth × 1000) + node hash
 *   kind 7 rings    concentric rings expanding slowly outward on the clock
 *                   (style.w = ring phase; scale.x = outer radius)
 *   kind 8 converge streams toward one point (style.w 0 = the point,
 *                   1 = a stream particle starting at alt)
 *   kind 9 orbit    the O (w 0), a dim field in world units (w 1), product
 *                   moons (w 2 + i) placed at uMoon[i]; uMoonFx[i] = hover,
 *                   sweep, burst, depth fade
 *   kind 10 streams horizontal data streams (position.x = phase, style.w = speed)
 *
 * style.x is white → green (0..1), or 2 + i for product i's brand colour.
 * Then divergence-free flow drift (ABC flow) × uNoise, size attenuation, and
 * uDim (the whole world dims so the words lead in Chapter V).
 * Fragment: soft round dot in the particle's colour.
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
uniform float uDim;
uniform vec4 uMoon[4];
uniform vec4 uMoonFx[4];
uniform vec3 uMoonColor[4];

varying float vAlpha;
varying vec3 vColor;

const vec3 WHITE = vec3(1.0);
const vec3 GREEN = vec3(0.035, 0.698, 0.392);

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

  int k = int(kind + 0.5);

  if (k == 1) {
    // Earth
    if (st.w > 0.5) p = uSpin * p;
    outP = p * scale + offset;
    return;
  }

  if (k == 2) {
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

  if (k == 3) {
    // AI brain network (style.w = node hash)
    p = uMeshRot * p;
    alpha *= 1.0 + fx.y * 0.7 * sin(uTime * (12.0 + st.w * 18.0) + st.w * 60.0);
    outP = p * scale + offset;
    return;
  }

  if (k == 6) {
    // Knowledge graph: sprout at birth, pulse, dissolve.
    float birth = floor(st.w) / 1000.0;
    float h = fract(st.w);
    float g = smoothstep(0.0, 1.0, clamp((fx.y - birth) / 0.06, 0.0, 1.0));
    p = mix(alt, p, g);
    alpha *= g * (1.0 + fx.z * 0.6 * sin(uTime * (10.0 + h * 14.0) + h * 50.0));
    vec3 w = p * scale + offset;
    if (fx.x > 0.0 && aRand >= uHold) {
      float fade;
      w += dissolveOffset(p, h, fx.x, fade) * scale.x;
      alpha *= fade;
    }
    outP = w;
    return;
  }

  if (k == 7) {
    // Rings: each ring expands slowly outward, fading in at the centre and out at the edge.
    float ph = fract(st.w + uTime * 0.011);
    alpha *= smoothstep(0.0, 0.1, ph) * (1.0 - smoothstep(0.7, 1.0, ph));
    outP = vec3(p.xy * ph * scale.x, p.z) + offset;
    return;
  }

  if (k == 8) {
    // Converge: streams accelerate into one bright point.
    if (st.w < 0.5) {
      alpha *= 0.85 + 0.15 * sin(uTime * 2.0 + aRand * 30.0);
      outP = p * scale + offset;
      return;
    }
    float ph = fract(aRand * 13.7 + uTime * (0.045 + fract(aRand * 7.1) * 0.04));
    float kk = pow(ph, 1.6);
    alpha *= smoothstep(0.0, 0.12, ph) * (1.0 - smoothstep(0.9, 1.0, ph)) * (0.6 + kk);
    green = smoothstep(0.55, 1.0, kk);
    outP = mix(alt, p, kk) * scale + offset;
    return;
  }

  if (k == 9) {
    // Orbit: the O, the dim field, and the product moons.
    if (st.w < 0.5) {
      outP = p * scale + offset;
      return;
    }
    if (st.w < 1.5) {
      outP = p;
      return;
    }
    int i = int(st.w - 2.0 + 0.5);
    vec4 m = uMoon[i];
    vec4 f = uMoonFx[i];
    float hover = f.x;
    vec3 q = p * m.w * (1.0 + 0.4 * hover);
    // A light sweep across the mark while hovered (echoing the launch shine).
    float sw = p.x * 0.8 + p.y * 0.35;
    float band = 1.0 - smoothstep(0.0, 0.12, abs(sw - (f.y * 2.4 - 1.2)));
    alpha *= (1.0 + band * 2.2 * hover) * f.w;
    vec3 w = m.xyz + q + vec3(0.0, 0.0, hover * 0.6);
    if (f.z > 0.0) {
      // Click: burst outward and toward the camera, flooding the screen.
      float hh = fract(aRand * 37.3);
      vec3 dir = normalize(vec3(p.xy * 1.5 + (vec2(hh, fract(aRand * 11.9)) - 0.5) * 0.9, 0.0) + vec3(1e-4));
      float b = f.z;
      w += dir * b * b * 2.5 + (cameraPosition - w) * (0.9 * smoothstep(0.0, 1.0, b) * (0.75 + 0.2 * hh));
      alpha *= 1.0 + b * 1.5;
    }
    outP = w;
    return;
  }

  if (k == 10) {
    // Data streams: each lane flows slowly sideways and wraps.
    float x = fract(p.x + uTime * st.w);
    alpha *= smoothstep(0.0, 0.06, x) * (1.0 - smoothstep(0.94, 1.0, x));
    outP = vec3((x * 2.0 - 1.0) * scale.x, p.y * scale.y, p.z) + offset;
    return;
  }

  if (k == 5) {
    // Logo (u, v in the crop box; scale/offset map it onto the <img> box)
    alpha *= 1.0 - fx.x;
    outP = p * scale + offset;
    return;
  }

  if (k == 4) {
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
  vec3 colA = aStyleFrom.x > 1.5 ? uMoonColor[int(aStyleFrom.x - 2.0 + 0.5)] : mix(WHITE, GREEN, greenA);
  vec3 colB = aStyleTo.x > 1.5 ? uMoonColor[int(aStyleTo.x - 2.0 + 0.5)] : mix(WHITE, GREEN, greenB);
  vec3 col = mix(colA, colB, e);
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

  vAlpha = max(0.0, alpha) * facing * (1.0 + rim * 1.4) * uDim;
  vColor = mix(col, GREEN, clamp(rim * 0.9, 0.0, 1.0));
}
`;

export const fragmentShader = /* glsl */ `
varying float vAlpha;
varying vec3 vColor;

void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = pow(1.0 - d * 2.0, 1.6);
  gl_FragColor = vec4(vColor, a * vAlpha);
}
`;

/**
 * Links (one LineSegments holding two sets: aSet 0 = the brain, aSet 1 = the
 * knowledge graph; together within the edge budget). Each edge has a fixed
 * random aEdge (pulse timing). Graph links sprout from aOrigin at aBirth as
 * uGrow passes it. During the dissolve an edge snaps, with a brief flash, the
 * moment the first of its two nodes starts to drift (aHash / aHash2 = the two
 * node hashes), so edges cut one by one and never stretch. Core edges (both
 * ends in the held network) never snap.
 */
export const edgeVertexShader = /* glsl */ `
attribute float aT;
attribute float aEdge;
attribute float aCore;
attribute float aHash;
attribute float aHash2;
attribute float aSet;
attribute float aBirth;
attribute vec3 aOrigin;

uniform mat3 uMeshRot;
uniform vec3 uScale;
uniform vec3 uOffset;
uniform vec3 uGScale;
uniform vec3 uGOffset;
uniform float uGrow;
uniform float uDissolve;
uniform float uAlphaCore;
uniform float uAlphaAll;
uniform float uPresence;
uniform float uGPresence;

varying float vT;
varying float vEdge;
varying float vAlpha;
varying float vFlash;

${DISSOLVE}

void main() {
  bool graph = aSet > 0.5;
  float sprout = graph && aBirth > 0.0 ? smoothstep(0.0, 1.0, clamp((uGrow - aBirth) / 0.06, 0.0, 1.0)) : 1.0;
  vec3 p = graph ? mix(aOrigin, position, sprout) : uMeshRot * position;
  vec3 sc = graph ? uGScale : uScale;
  vec3 w = p * sc + (graph ? uGOffset : uOffset);
  float alpha = uAlphaAll;
  float flash = 0.0;
  if (aCore > 0.5) {
    alpha = max(uAlphaCore, uAlphaAll);
  } else {
    if (uDissolve > 0.0) {
      float fade;
      w += dissolveOffset(p, aHash, uDissolve, fade) * sc.x;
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
  vAlpha = alpha * sprout * (graph ? uGPresence : uPresence);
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
