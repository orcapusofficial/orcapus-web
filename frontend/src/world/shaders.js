/**
 * Particle shaders.
 *
 * Vertex: moves each particle from its aFrom shape to its aTo shape with its
 * own eased timing (offset by aRand, so transitions ripple), applies the
 * Earth's spin to Earth particles, adds divergence-free flow drift (ABC flow)
 * scaled by uNoise, adds the burst (radial flight + gravity + fade, with a
 * small remnant that stays), and scales point size by distance.
 * Fragment: soft round dot, white → #09B264 by vColorMix.
 */

export const vertexShader = /* glsl */ `
attribute vec3 aFrom;
attribute vec3 aTo;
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
uniform vec3 uFromScale;
uniform vec3 uToScale;
uniform vec3 uFromOffset;
uniform vec3 uToOffset;
uniform float uBurst;
uniform float uRemnant;
uniform float uGravity;
uniform vec3 uBurstCenter;

varying float vAlpha;
varying float vColorMix;

float easeInOutCubic(float t) {
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
}

vec3 place(vec3 p, vec4 st, vec3 scale, vec3 offset) {
  if (st.w > 0.5) p = uSpin * p;
  return p * scale + offset;
}

void main() {
  // Per-particle timing: each particle starts a little later than the last.
  float t = clamp((uMix - aRand * uStagger) / (1.0 - uStagger), 0.0, 1.0);
  float e = easeInOutCubic(t);

  vec3 a = place(aFrom, aStyleFrom, uFromScale, uFromOffset);
  vec3 b = place(aTo, aStyleTo, uToScale, uToOffset);
  vec3 p = mix(a, b, e);
  vec4 st = mix(aStyleFrom, aStyleTo, e);

  // Earth lighting: rim on the left limb, dim back hemisphere.
  float earthFrom = aStyleFrom.w * (1.0 - e);
  float earthTo = aStyleTo.w * e;
  float earthW = earthFrom + earthTo;
  vec3 ls = uSpin * (aStyleTo.w > 0.5 ? aTo : aFrom);
  float rim = smoothstep(0.55, 0.97, -ls.x) * smoothstep(-0.45, 0.2, ls.z) * earthW;
  float facing = mix(1.0, mix(0.16, 1.0, smoothstep(-0.55, 0.45, ls.z)), earthW);

  // Flow drift (ABC flow, divergence-free) + overheating jitter.
  vec3 q = p * 1.6 + aRand * 6.2831;
  vec3 flow = vec3(sin(q.y + uTime * 0.55), sin(q.z + uTime * 0.47), sin(q.x + uTime * 0.61));
  float inFlight = sin(3.14159 * e);
  p += flow * (0.008 + uNoise * 0.022 + inFlight * 0.28);
  vec3 jitter = vec3(sin(uTime * 23.0 + aRand * 91.0), sin(uTime * 19.0 + aRand * 57.0), sin(uTime * 29.0 + aRand * 13.0));
  p += jitter * uNoise * 0.006;

  // Burst: fly out radially, fall, fade. A small remnant gathers and stays.
  float alphaMul = 1.0;
  if (uBurst > 0.0) {
    vec3 d = p - uBurstCenter;
    if (aRand < uRemnant) {
      float k = smoothstep(0.0, 1.0, uBurst);
      p = mix(p, uBurstCenter + d * 0.16 + vec3(0.0, -0.35, 0.0), k);
      alphaMul = mix(1.0, 0.6, k);
    } else {
      vec3 h = vec3(fract(aRand * 13.13), fract(aRand * 7.77), fract(aRand * 3.31)) - 0.5;
      vec3 dir = normalize(d + h * 0.6 + vec3(0.0, 0.25, 0.0));
      float bt = clamp((uBurst - fract(aRand * 5.37) * 0.22) / 0.78, 0.0, 1.0);
      float speed = 2.4 + fract(aRand * 17.71) * 4.0;
      p += dir * speed * bt - vec3(0.0, uGravity * bt * bt, 0.0);
      alphaMul = 1.0 - smoothstep(0.2, 0.95, bt);
    }
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.0, uSize * st.z * uPixelRatio * (4.0 / -mv.z) * (1.0 + rim * 0.35));

  vAlpha = st.y * facing * alphaMul * (1.0 + rim * 1.4);
  vColorMix = clamp(st.x + rim * 0.9, 0.0, 1.0);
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
